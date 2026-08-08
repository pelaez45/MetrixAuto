import React, { useState } from 'react';
import {
  AppData,
  OrderOfService,
  OSItem,
  OSStatus,
  StockItem,
  User,
} from '../../types';
import { saveAppData } from '../../lib/api';
import {
  buildOSWhatsappMessage,
  exportToCSV,
  formatCurrency,
  formatDate,
  formatDateTime,
  generateWhatsappLink,
} from '../../lib/utils';
import { PhotoUploadModal } from '../PhotoUploadModal';
import { OSDocumentPrint } from '../OSDocumentPrint';

interface OSViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
  targetOsId?: string | null;
}

export const OSView: React.FC<OSViewProps> = ({
  data,
  currentUser,
  onRefresh,
  targetOsId,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('Abertas');
  const [search, setSearch] = useState<string>('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingOS, setEditingOS] = useState<Partial<OrderOfService> | null>(null);

  // Photo & Print Modals
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [printOS, setPrintOS] = useState<OrderOfService | null>(null);

  const orders = data.ordersOfService || [];
  const clients = data.clients || [];
  const vehicles = data.vehicles || [];
  const equipments = data.equipments || [];
  const stockItems = data.stockItems || [];
  const users = data.users || [];

  const allStatuses: OSStatus[] = [
    'Recebido',
    'Aguardando diagnóstico',
    'Em diagnóstico',
    'Orçamento preparado',
    'Aguardando aprovação',
    'Aprovado',
    'Aguardando peças',
    'Em reparação',
    'Em testes',
    'Pronto para entrega',
    'Entregue',
    'Finalizado',
    'Garantia',
  ];

  // Filtering
  const filteredOrders = orders.filter((os) => {
    // Filter status
    if (statusFilter === 'Abertas') {
      if (os.status === 'Finalizado' || os.status === 'Entregue') return false;
    } else if (statusFilter !== 'Todas') {
      if (os.status !== statusFilter) return false;
    }

    // Filter search
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      os.osNumber.toLowerCase().includes(q) ||
      os.clientName.toLowerCase().includes(q) ||
      os.targetName.toLowerCase().includes(q) ||
      os.plateOrSerial.toLowerCase().includes(q) ||
      os.status.toLowerCase().includes(q)
    );
  });

  // Generate next OS Number e.g. OS-000001
  const getNextOSNumber = (): string => {
    if (!orders.length) return 'OS-000001';
    let maxNum = 0;
    orders.forEach((o) => {
      const match = o.osNumber.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `OS-${(maxNum + 1).toString().padStart(6, '0')}`;
  };

  const handleOpenNew = () => {
    const nextNum = getNextOSNumber();
    setEditingOS({
      id: '',
      osNumber: nextNum,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || '',
      clientPhone: clients[0]?.phone || '',
      clientWhatsapp: clients[0]?.whatsapp || '',
      targetType: 'vehicle',
      vehicleId: vehicles[0]?.id || '',
      targetName: vehicles[0] ? `${vehicles[0].brand} ${vehicles[0].model}` : '',
      plateOrSerial: vehicles[0]?.plate || '',
      km: vehicles[0]?.km || '0',
      defectReported: '',
      diagnosis: '',
      servicePerformed: '',
      technicianId: currentUser.id,
      technicianName: currentUser.name,
      status: 'Recebido',
      laborCost: 0,
      partsCost: 0,
      discount: 0,
      totalAmount: 0,
      paidAmount: 0,
      balance: 0,
      paymentMethod: 'PIX',
      warrantyDays: 90,
      deliveryDate: '',
      notes: '',
      items: [],
      photos: [],
      historyLogs: [],
    });
    setIsEditorOpen(true);
  };

  const handleEdit = (os: OrderOfService) => {
    setEditingOS({ ...os, items: os.items ? [...os.items] : [], photos: os.photos ? [...os.photos] : [] });
    setIsEditorOpen(true);
  };

  const handleDuplicate = (os: OrderOfService) => {
    const nextNum = getNextOSNumber();
    setEditingOS({
      ...os,
      id: '',
      osNumber: nextNum,
      createdAt: new Date().toISOString(),
      paidAmount: 0,
      balance: os.totalAmount,
      status: 'Recebido',
      photos: [],
    });
    setIsEditorOpen(true);
  };

  const handleDelete = async (os: OrderOfService) => {
    if (!confirm(`Tem certeza que deseja excluir a Ordem de Serviço ${os.osNumber}?`)) return;

    const updated = orders.filter((o) => o.id !== os.id);
    const newData = { ...data, ordersOfService: updated };

    await saveAppData(newData, {
      user: currentUser,
      entity: 'Ordem de Serviço',
      entityId: os.id,
      action: 'Excluído',
      details: `Excluiu a OS ${os.osNumber}`,
    });
    onRefresh();
  };

  // Helper to add item to editing OS
  const handleAddItem = (type: 'service' | 'part', stockItem?: StockItem) => {
    if (!editingOS) return;
    const currentItems = editingOS.items || [];
    let newItem: OSItem;

    if (type === 'part' && stockItem) {
      newItem = {
        id: `item-${Date.now()}`,
        type: 'part',
        code: stockItem.code,
        description: stockItem.description,
        qty: 1,
        unitPrice: stockItem.salePrice,
        costPrice: stockItem.costPrice,
        totalPrice: stockItem.salePrice,
        stockItemId: stockItem.id,
      };
    } else {
      newItem = {
        id: `item-${Date.now()}`,
        type: type,
        code: type === 'service' ? 'SERV' : 'PECA',
        description: type === 'service' ? 'Mão de Obra / Serviço' : 'Componente / Peça',
        qty: 1,
        unitPrice: 100,
        costPrice: 50,
        totalPrice: 100,
      };
    }

    const updatedItems = [...currentItems, newItem];
    recalculateTotals(updatedItems, editingOS.discount || 0, editingOS.paidAmount || 0);
  };

  const handleRemoveItem = (itemId: string) => {
    if (!editingOS) return;
    const updatedItems = (editingOS.items || []).filter((i) => i.id !== itemId);
    recalculateTotals(updatedItems, editingOS.discount || 0, editingOS.paidAmount || 0);
  };

  const handleUpdateItem = (itemId: string, field: keyof OSItem, val: any) => {
    if (!editingOS) return;
    const updatedItems = (editingOS.items || []).map((item) => {
      if (item.id === itemId) {
        const updated = { ...item, [field]: val };
        updated.totalPrice = (updated.qty || 1) * (updated.unitPrice || 0);
        return updated;
      }
      return item;
    });
    recalculateTotals(updatedItems, editingOS.discount || 0, editingOS.paidAmount || 0);
  };

  const recalculateTotals = (items: OSItem[], discount: number, paidAmount: number) => {
    let labor = 0;
    let parts = 0;

    items.forEach((item) => {
      const itemTotal = (item.qty || 1) * (item.unitPrice || 0);
      if (item.type === 'service') labor += itemTotal;
      else parts += itemTotal;
    });

    const total = Math.max(0, labor + parts - discount);
    const balance = Math.max(0, total - paidAmount);

    setEditingOS((prev) => ({
      ...prev,
      items,
      laborCost: labor,
      partsCost: parts,
      discount,
      totalAmount: total,
      paidAmount,
      balance,
    }));
  };

  const handleSaveOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOS || !editingOS.clientId) return alert('Selecione o cliente');

    const selectedClient = clients.find((c) => c.id === editingOS.clientId);
    const clientName = selectedClient ? selectedClient.name : editingOS.clientName || 'Cliente';
    const clientPhone = selectedClient ? selectedClient.phone : editingOS.clientPhone || '';
    const clientWhatsapp = selectedClient ? selectedClient.whatsapp : editingOS.clientWhatsapp || '';

    let targetName = editingOS.targetName || '';
    let plateOrSerial = editingOS.plateOrSerial || '';

    if (editingOS.targetType === 'vehicle' && editingOS.vehicleId) {
      const veh = vehicles.find((v) => v.id === editingOS.vehicleId);
      if (veh) {
        targetName = `${veh.brand} ${veh.model}`;
        plateOrSerial = veh.plate;
      }
    } else if (editingOS.targetType === 'equipment' && editingOS.equipmentId) {
      const eq = equipments.find((e) => e.id === editingOS.equipmentId);
      if (eq) {
        targetName = `${eq.type} ${eq.manufacturer} ${eq.model}`;
        plateOrSerial = eq.serialNumber || eq.boardCode;
      }
    }

    const now = new Date().toISOString();
    let updatedList = [...orders];
    const isNew = !editingOS.id;

    // Check stock deductions if status is moving into 'Em reparação' / 'Aprovado' / 'Finalizado' or on item add
    let updatedStock = [...stockItems];
    let stockMovementsList = [...(data.stockMovements || [])];

    if (isNew) {
      // Deduct stock for parts used in OS
      (editingOS.items || []).forEach((item) => {
        if (item.type === 'part' && item.stockItemId) {
          const sIdx = updatedStock.findIndex((s) => s.id === item.stockItemId);
          if (sIdx !== -1) {
            updatedStock[sIdx] = {
              ...updatedStock[sIdx],
              qty: Math.max(0, updatedStock[sIdx].qty - item.qty),
            };
            stockMovementsList.unshift({
              id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              date: now,
              stockItemId: item.stockItemId,
              stockItemCode: item.code,
              stockItemName: item.description,
              type: 'Saída',
              reason: 'Utilização em OS',
              qty: item.qty,
              unitCost: item.costPrice || 0,
              osId: editingOS.id,
              notes: `Utilizado na ${editingOS.osNumber}`,
              userName: currentUser.name,
            });
          }
        }
      });
    }

    const finalOS: OrderOfService = {
      ...(editingOS as OrderOfService),
      id: editingOS.id || `os-${Date.now()}`,
      clientName,
      clientPhone,
      clientWhatsapp,
      targetName,
      plateOrSerial,
      updatedAt: now,
    };

    if (isNew) {
      updatedList.unshift(finalOS);
    } else {
      updatedList = updatedList.map((o) => (o.id === finalOS.id ? finalOS : o));
    }

    // Update Contas a Receber (Receivables) for OS
    let updatedReceivables = [...(data.receivables || [])];
    const recIdx = updatedReceivables.findIndex((r) => r.osId === finalOS.id);
    const recStatus =
      finalOS.balance <= 0 ? 'Pago' : finalOS.paidAmount > 0 ? 'Parcial' : 'Pendente';

    if (recIdx !== -1) {
      updatedReceivables[recIdx] = {
        ...updatedReceivables[recIdx],
        totalAmount: finalOS.totalAmount,
        paidAmount: finalOS.paidAmount,
        balance: finalOS.balance,
        status: recStatus,
      };
    } else {
      updatedReceivables.unshift({
        id: `rec-${Date.now()}`,
        osId: finalOS.id,
        osNumber: finalOS.osNumber,
        clientId: finalOS.clientId,
        clientName: finalOS.clientName,
        description: `OS ${finalOS.osNumber} - ${finalOS.targetName}`,
        totalAmount: finalOS.totalAmount,
        paidAmount: finalOS.paidAmount,
        balance: finalOS.balance,
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
        status: recStatus,
        payments: finalOS.paidAmount > 0 ? [{ id: `p-${Date.now()}`, date: now, amount: finalOS.paidAmount, paymentMethod: finalOS.paymentMethod }] : [],
        createdAt: now,
      });
    }

    const newData: AppData = {
      ...data,
      ordersOfService: updatedList,
      stockItems: updatedStock,
      stockMovements: stockMovementsList,
      receivables: updatedReceivables,
    };

    await saveAppData(newData, {
      user: currentUser,
      entity: 'Ordem de Serviço',
      entityId: finalOS.osNumber,
      action: isNew ? 'Criado' : 'Status Alterado',
      details: `${isNew ? 'Abriu' : 'Atualizou'} OS ${finalOS.osNumber} - Status: ${finalOS.status}`,
    });

    setIsEditorOpen(false);
    setEditingOS(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">build</span>
            Ordens de Serviço (OS)
          </h2>
          <p className="text-xs text-[#44474c]">
            Total: {orders.length} OS registradas ({filteredOrders.length} visíveis)
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('ordens_de_servico', orders)}
            className="px-3 py-2 border border-[#c4c6cd] hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Exportar
          </button>
          <button
            onClick={handleOpenNew}
            className="flex-1 sm:flex-initial px-4 py-2 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            Nova OS
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none text-xs">
          {['Abertas', 'Todas', ...allStatuses].map((st) => {
            const isActive = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#041627] text-white border-[#041627]'
                    : 'bg-white text-[#44474c] border-[#c4c6cd] hover:bg-[#e9e7e9]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por N° da OS, cliente, placa/série, veículo ou status..."
            className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
          />
        </div>
      </div>

      {/* OS Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((os) => {
            const waMsg = buildOSWhatsappMessage(os, data.settings);
            const waUrl = generateWhatsappLink(os.clientWhatsapp || os.clientPhone, waMsg);

            return (
              <div
                key={os.id}
                className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs hover:border-[#006397] transition-all flex flex-col justify-between relative overflow-hidden"
              >
                {/* Status Indicator Strip */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    os.status === 'Pronto para entrega' || os.status === 'Finalizado'
                      ? 'bg-emerald-500'
                      : os.status === 'Aguardando peças'
                      ? 'bg-rose-500'
                      : os.status === 'Em reparação' || os.status === 'Em diagnóstico'
                      ? 'bg-blue-500'
                      : 'bg-amber-500'
                  }`}
                />

                <div className="pl-2 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-bold text-[#041627] text-sm">{os.osNumber}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#f5f3f4] text-[#1b1c1d] border border-[#c4c6cd]">
                      {os.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#1b1c1d] text-sm">{os.targetName}</h3>
                    <p className="text-xs text-[#74777d] font-mono">
                      Ref: {os.plateOrSerial || 'N/I'} • Cliente: <strong>{os.clientName}</strong>
                    </p>
                  </div>

                  {os.defectReported && (
                    <p className="text-xs text-[#44474c] bg-[#f5f3f4] p-2 rounded-lg line-clamp-2">
                      🛠 {os.defectReported}
                    </p>
                  )}
                </div>

                <div className="pl-2 mt-4 pt-3 border-t border-[#c4c6cd] flex justify-between items-center text-xs">
                  <div>
                    <p className="text-[10px] text-[#74777d] uppercase font-bold">Total OS</p>
                    <p className="font-mono font-bold text-sm text-[#006397]">
                      {formatCurrency(os.totalAmount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition-colors"
                      title="Enviar via WhatsApp"
                    >
                      <span className="material-symbols-outlined text-sm">chat</span>
                    </a>
                    <button
                      onClick={() => setPrintOS(os)}
                      className="p-1.5 hover:bg-[#e9e7e9] text-[#041627] rounded-lg transition-colors cursor-pointer"
                      title="Imprimir OS / PDF"
                    >
                      <span className="material-symbols-outlined text-sm">print</span>
                    </button>
                    <button
                      onClick={() => handleEdit(os)}
                      className="p-1.5 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-lg transition-colors cursor-pointer"
                      title="Editar OS"
                    >
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full bg-white border border-[#c4c6cd] rounded-2xl p-8 text-center text-[#74777d]">
            <span className="material-symbols-outlined text-4xl mb-2 text-[#c4c6cd]">assignment_late</span>
            <p className="text-sm font-medium">Nenhuma Ordem de Serviço encontrada com os filtros atuais.</p>
          </div>
        )}
      </div>

      {/* Editor Modal */}
      {isEditorOpen && editingOS && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-4 md:p-6 w-full max-w-4xl shadow-2xl relative max-h-[92vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-[#c4c6cd]">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-lg text-[#041627] bg-[#5cb8fd]/30 px-3 py-1 rounded-xl">
                  {editingOS.osNumber}
                </span>
                <span className="text-xs text-[#74777d]">Data: {formatDate(editingOS.createdAt)}</span>
              </div>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1.5 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveOS} className="flex-1 overflow-y-auto space-y-4 py-4 text-xs pr-1">
              {/* Status and Technician Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-[#c4c6cd]">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Status da OS *</label>
                  <select
                    value={editingOS.status}
                    onChange={(e) => setEditingOS({ ...editingOS, status: e.target.value as OSStatus })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-bold focus:border-[#006397]"
                  >
                    {allStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Técnico Responsável *</label>
                  <select
                    value={editingOS.technicianId}
                    onChange={(e) => {
                      const u = users.find((usr) => usr.id === e.target.value);
                      setEditingOS({
                        ...editingOS,
                        technicianId: e.target.value,
                        technicianName: u ? u.name : editingOS.technicianName,
                      });
                    }}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Prazo / Entrega Estimada</label>
                  <input
                    type="date"
                    value={editingOS.deliveryDate || ''}
                    onChange={(e) => setEditingOS({ ...editingOS, deliveryDate: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              {/* Client & Item Target Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-3 rounded-xl border border-[#c4c6cd]">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Cliente *</label>
                  <select
                    required
                    value={editingOS.clientId}
                    onChange={(e) => setEditingOS({ ...editingOS, clientId: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    <option value="">Selecione o Cliente...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || c.cpfCnpj})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Tipo de Objeto a Reparar</label>
                  <div className="flex gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setEditingOS({ ...editingOS, targetType: 'vehicle' })}
                      className={`flex-1 py-1 px-3 rounded-xl border font-bold transition-all cursor-pointer ${
                        editingOS.targetType === 'vehicle'
                          ? 'bg-[#041627] text-white border-[#041627]'
                          : 'bg-white text-[#44474c] border-[#c4c6cd]'
                      }`}
                    >
                      Veículo
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingOS({ ...editingOS, targetType: 'equipment' })}
                      className={`flex-1 py-1 px-3 rounded-xl border font-bold transition-all cursor-pointer ${
                        editingOS.targetType === 'equipment'
                          ? 'bg-[#041627] text-white border-[#041627]'
                          : 'bg-white text-[#44474c] border-[#c4c6cd]'
                      }`}
                    >
                      Equipamento Eletrônico
                    </button>
                  </div>

                  {editingOS.targetType === 'vehicle' ? (
                    <select
                      value={editingOS.vehicleId || ''}
                      onChange={(e) => setEditingOS({ ...editingOS, vehicleId: e.target.value })}
                      className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-1.5 focus:border-[#006397]"
                    >
                      <option value="">Selecione o Veículo do Cliente...</option>
                      {vehicles
                        .filter((v) => !editingOS.clientId || v.clientId === editingOS.clientId)
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.brand} {v.model} - Placa: {v.plate}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <select
                      value={editingOS.equipmentId || ''}
                      onChange={(e) => setEditingOS({ ...editingOS, equipmentId: e.target.value })}
                      className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-1.5 focus:border-[#006397]"
                    >
                      <option value="">Selecione o Equipamento...</option>
                      {equipments
                        .filter((eq) => !editingOS.clientId || eq.clientId === editingOS.clientId)
                        .map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.type} {eq.manufacturer} {eq.model} (Sér: {eq.serialNumber})
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Defect & Diagnosis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Defeito Informado pelo Cliente</label>
                  <textarea
                    rows={2}
                    value={editingOS.defectReported || ''}
                    onChange={(e) => setEditingOS({ ...editingOS, defectReported: e.target.value })}
                    placeholder="Ex: Veículo não liga, luz de injeção acesa, painel piscando..."
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl p-2.5 focus:border-[#006397]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Diagnóstico Técnico</label>
                  <textarea
                    rows={2}
                    value={editingOS.diagnosis || ''}
                    onChange={(e) => setEditingOS({ ...editingOS, diagnosis: e.target.value })}
                    placeholder="Ex: Curto-circuito no CI regulador de tensão do módulo de injeção..."
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl p-2.5 focus:border-[#006397]"
                  />
                </div>
              </div>

              {/* Items Section (Services & Parts) */}
              <div className="bg-white p-3 rounded-xl border border-[#c4c6cd] space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-[#c4c6cd]">
                  <h4 className="font-bold text-[#041627] text-xs uppercase">Itens de Serviços e Peças Utilizadas</h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddItem('service')}
                      className="px-2.5 py-1 bg-[#e9e7e9] hover:bg-[#dbd9db] text-[#1b1c1d] rounded-lg font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">add</span> Serviço
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (stockItems.length > 0) {
                          handleAddItem('part', stockItems[0]);
                        } else {
                          handleAddItem('part');
                        }
                      }}
                      className="px-2.5 py-1 bg-[#5cb8fd]/30 hover:bg-[#5cb8fd]/50 text-[#00476e] rounded-lg font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">inventory_2</span> Peça do Estoque
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {editingOS.items && editingOS.items.length > 0 ? (
                    editingOS.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row items-center gap-2 p-2 bg-[#f5f3f4] rounded-xl border border-[#c4c6cd]"
                      >
                        <select
                          value={item.type}
                          onChange={(e) => handleUpdateItem(item.id, 'type', e.target.value)}
                          className="bg-white border border-[#c4c6cd] rounded-lg px-2 py-1 text-xs font-bold"
                        >
                          <option value="service">Serviço</option>
                          <option value="part">Peça</option>
                        </select>

                        {item.type === 'part' && stockItems.length > 0 && (
                          <select
                            value={item.stockItemId || ''}
                            onChange={(e) => {
                              const selectedStock = stockItems.find((s) => s.id === e.target.value);
                              if (selectedStock) {
                                handleUpdateItem(item.id, 'stockItemId', selectedStock.id);
                                handleUpdateItem(item.id, 'code', selectedStock.code);
                                handleUpdateItem(item.id, 'description', selectedStock.description);
                                handleUpdateItem(item.id, 'unitPrice', selectedStock.salePrice);
                                handleUpdateItem(item.id, 'costPrice', selectedStock.costPrice);
                              }
                            }}
                            className="bg-white border border-[#c4c6cd] rounded-lg px-2 py-1 text-xs font-mono max-w-xs"
                          >
                            <option value="">Selecione do Estoque...</option>
                            {stockItems.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.code} - {s.description} ({formatCurrency(s.salePrice)})
                              </option>
                            ))}
                          </select>
                        )}

                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                          placeholder="Descrição do item/serviço..."
                          className="flex-1 bg-white border border-[#c4c6cd] rounded-lg px-2 py-1 text-xs"
                        />

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <input
                            type="number"
                            min={1}
                            value={item.qty}
                            onChange={(e) => handleUpdateItem(item.id, 'qty', parseInt(e.target.value) || 1)}
                            className="w-16 bg-white border border-[#c4c6cd] rounded-lg px-2 py-1 text-xs font-mono text-center"
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) => handleUpdateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="w-24 bg-white border border-[#c4c6cd] rounded-lg px-2 py-1 text-xs font-mono text-right"
                          />
                          <span className="font-mono font-bold w-24 text-right">
                            {formatCurrency(item.totalPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded-lg"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-4 text-[#74777d] italic">
                      Nenhum item adicionado. Clique nos botões acima para incluir serviços ou peças.
                    </p>
                  )}
                </div>
              </div>

              {/* Photos Gallery */}
              <div className="bg-white p-3 rounded-xl border border-[#c4c6cd]">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-bold text-[#041627] text-xs uppercase flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm text-[#006397]">photo_camera</span>
                    Fotografias Anexadas ({editingOS.photos?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsPhotoModalOpen(true)}
                    className="px-2.5 py-1 bg-[#041627] text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">add_a_photo</span>
                    Tirar/Enviar Foto
                  </button>
                </div>

                {editingOS.photos && editingOS.photos.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {editingOS.photos.map((p, idx) => (
                      <div key={idx} className="relative rounded-lg overflow-hidden border border-[#c4c6cd] bg-black group">
                        <img src={p.url} alt={p.caption} className="w-full h-24 object-cover" />
                        <p className="p-1 bg-black/70 text-white text-[10px] truncate">{p.caption}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-3 text-[#74777d] italic">Nenhuma fotografia anexada.</p>
                )}
              </div>

              {/* Financial Totals & Payment Breakdown */}
              <div className="bg-[#041627] text-white p-4 rounded-xl space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[#8192a7] block">Mão de Obra:</span>
                    <span className="font-mono font-bold text-sm">{formatCurrency(editingOS.laborCost || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[#8192a7] block">Peças:</span>
                    <span className="font-mono font-bold text-sm">{formatCurrency(editingOS.partsCost || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[#8192a7] block">Desconto (R$):</span>
                    <input
                      type="number"
                      step="0.01"
                      value={editingOS.discount || 0}
                      onChange={(e) => {
                        const disc = parseFloat(e.target.value) || 0;
                        recalculateTotals(editingOS.items || [], disc, editingOS.paidAmount || 0);
                      }}
                      className="bg-[#1a2b3c] border border-[#8192a7] text-white rounded-lg px-2 py-1 font-mono w-24 text-right"
                    />
                  </div>
                  <div>
                    <span className="text-[#8192a7] block">TOTAL OS:</span>
                    <span className="font-mono font-bold text-base text-[#5cb8fd]">
                      {formatCurrency(editingOS.totalAmount || 0)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#1a2b3c] text-xs">
                  <div>
                    <span className="text-[#8192a7] block">Valor Pago (R$):</span>
                    <input
                      type="number"
                      step="0.01"
                      value={editingOS.paidAmount || 0}
                      onChange={(e) => {
                        const paid = parseFloat(e.target.value) || 0;
                        recalculateTotals(editingOS.items || [], editingOS.discount || 0, paid);
                      }}
                      className="bg-[#1a2b3c] border border-emerald-500 text-emerald-400 font-bold rounded-lg px-2 py-1 font-mono w-full text-right"
                    />
                  </div>
                  <div>
                    <span className="text-[#8192a7] block">Saldo Restante:</span>
                    <span className="font-mono font-bold text-sm text-rose-400 block mt-1">
                      {formatCurrency(editingOS.balance || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8192a7] block">Forma de Pagamento:</span>
                    <select
                      value={editingOS.paymentMethod || 'PIX'}
                      onChange={(e) => setEditingOS({ ...editingOS, paymentMethod: e.target.value })}
                      className="bg-[#1a2b3c] border border-[#8192a7] text-white rounded-lg px-2 py-1 w-full"
                    >
                      <option value="PIX">PIX</option>
                      <option value="Dinheiro">Dinheiro</option>
                      <option value="Cartão de Crédito">Cartão de Crédito</option>
                      <option value="Cartão de Débito">Cartão de Débito</option>
                      <option value="Boleto">Boleto</option>
                      <option value="Faturado">Faturado / Fiado</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#c4c6cd]">
                <div className="flex gap-1">
                  {editingOS.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(editingOS as OrderOfService)}
                        className="px-3 py-1.5 border border-[#c4c6cd] text-[#1b1c1d] hover:bg-[#e9e7e9] rounded-xl font-medium cursor-pointer"
                        title="Duplicar esta OS"
                      >
                        Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(editingOS as OrderOfService)}
                        className="px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl font-medium cursor-pointer"
                      >
                        Excluir
                      </button>
                    </>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium hover:bg-[#e9e7e9] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#041627] text-white rounded-xl font-bold hover:bg-[#1a2b3c] shadow-xs cursor-pointer"
                  >
                    Salvar Ordem de Serviço
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Upload Modal */}
      {isPhotoModalOpen && editingOS && (
        <PhotoUploadModal
          onClose={() => setIsPhotoModalOpen(false)}
          onAddPhoto={(url, caption) => {
            const currentPhotos = editingOS.photos || [];
            setEditingOS({
              ...editingOS,
              photos: [...currentPhotos, { id: `ph-${Date.now()}`, url, caption, createdAt: new Date().toISOString() }],
            });
          }}
        />
      )}

      {/* Document Printable Sheet Modal */}
      {printOS && (
        <OSDocumentPrint
          os={printOS}
          settings={data.settings}
          onClose={() => setPrintOS(null)}
        />
      )}
    </div>
  );
};
