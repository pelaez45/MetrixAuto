import React, { useState } from 'react';
import { AppData, Quote, OSItem, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { buildQuoteWhatsappMessage, exportToCSV, formatCurrency, formatDate, generateWhatsappLink } from '../../lib/utils';
import { OSDocumentPrint } from '../OSDocumentPrint';

interface QuotesViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const QuotesView: React.FC<QuotesViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Partial<Quote> | null>(null);
  const [printQuoteOS, setPrintQuoteOS] = useState<any | null>(null);

  const quotes = data.quotes || [];
  const clients = data.clients || [];
  const stockItems = data.stockItems || [];

  const filteredQuotes = quotes.filter((q) => {
    const query = search.toLowerCase();
    return (
      q.quoteNumber.toLowerCase().includes(query) ||
      q.clientName.toLowerCase().includes(query) ||
      q.vehicleOrEquipment.toLowerCase().includes(query) ||
      q.status.toLowerCase().includes(query)
    );
  });

  const getNextQuoteNumber = () => {
    if (!quotes.length) return 'ORC-000001';
    let max = 0;
    quotes.forEach((q) => {
      const match = q.quoteNumber.match(/\d+/);
      if (match) {
        const n = parseInt(match[0], 10);
        if (n > max) max = n;
      }
    });
    return `ORC-${(max + 1).toString().padStart(6, '0')}`;
  };

  const handleOpenNew = () => {
    const validDate = new Date(Date.now() + 10 * 86400000).toISOString().substring(0, 10);
    setEditingQuote({
      id: '',
      quoteNumber: getNextQuoteNumber(),
      createdAt: new Date().toISOString(),
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || '',
      clientPhone: clients[0]?.phone || '',
      clientWhatsapp: clients[0]?.whatsapp || '',
      vehicleOrEquipment: '',
      defectReported: '',
      items: [],
      totalServices: 0,
      totalParts: 0,
      discount: 0,
      totalAmount: 0,
      status: 'Pendente',
      validUntil: validDate,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (q: Quote) => {
    setEditingQuote({ ...q, items: q.items ? [...q.items] : [] });
    setIsModalOpen(true);
  };

  const handleDelete = async (q: Quote) => {
    if (!confirm(`Excluir o orçamento ${q.quoteNumber}?`)) return;

    const updated = quotes.filter((item) => item.id !== q.id);
    await saveAppData({ ...data, quotes: updated }, {
      user: currentUser,
      entity: 'Orçamento',
      entityId: q.quoteNumber,
      action: 'Excluído',
      details: `Excluiu orçamento ${q.quoteNumber}`,
    });
    onRefresh();
  };

  const handleConvertToOS = async (quote: Quote) => {
    if (!confirm(`Deseja converter o orçamento ${quote.quoteNumber} em uma nova Ordem de Serviço?`)) return;

    let maxNum = 0;
    (data.ordersOfService || []).forEach((o) => {
      const match = o.osNumber.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextOSNumber = `OS-${(maxNum + 1).toString().padStart(6, '0')}`;

    const newOS = {
      id: `os-${Date.now()}`,
      osNumber: nextOSNumber,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      clientId: quote.clientId,
      clientName: quote.clientName,
      clientPhone: quote.clientPhone,
      clientWhatsapp: quote.clientWhatsapp,
      targetType: 'vehicle' as const,
      targetName: quote.vehicleOrEquipment,
      plateOrSerial: 'N/I',
      km: '0',
      defectReported: quote.defectReported,
      diagnosis: 'Diagnóstico a partir do orçamento ' + quote.quoteNumber,
      servicePerformed: '',
      technicianId: currentUser.id,
      technicianName: currentUser.name,
      status: 'Aprovado' as const,
      laborCost: quote.totalServices,
      partsCost: quote.totalParts,
      discount: quote.discount,
      totalAmount: quote.totalAmount,
      paidAmount: 0,
      balance: quote.totalAmount,
      paymentMethod: 'PIX',
      warrantyDays: 90,
      deliveryDate: '',
      notes: quote.notes,
      items: quote.items || [],
      photos: [],
      historyLogs: [],
    };

    const updatedQuotes = quotes.map((q) =>
      q.id === quote.id ? { ...q, status: 'Convertido OS' as const, convertedOsId: newOS.id } : q
    );

    const updatedOSList = [newOS, ...(data.ordersOfService || [])];

    await saveAppData(
      { ...data, quotes: updatedQuotes, ordersOfService: updatedOSList },
      {
        user: currentUser,
        entity: 'Orçamento',
        entityId: quote.quoteNumber,
        action: 'Status Alterado',
        details: `Converteu orçamento ${quote.quoteNumber} para ${newOS.osNumber}`,
      }
    );
    alert(`Orçamento convertido com sucesso na ${newOS.osNumber}!`);
    onRefresh();
  };

  const handleAddItem = () => {
    if (!editingQuote) return;
    const currentItems = editingQuote.items || [];
    const newItem: OSItem = {
      id: `item-${Date.now()}`,
      type: 'service',
      code: 'SERV',
      description: 'Mão de obra / Serviço',
      qty: 1,
      unitPrice: 100,
      costPrice: 50,
      totalPrice: 100,
    };
    const items = [...currentItems, newItem];
    recalculate(items, editingQuote.discount || 0);
  };

  const handleUpdateItem = (itemId: string, field: keyof OSItem, val: any) => {
    if (!editingQuote) return;
    const items = (editingQuote.items || []).map((item) => {
      if (item.id === itemId) {
        const u = { ...item, [field]: val };
        u.totalPrice = (u.qty || 1) * (u.unitPrice || 0);
        return u;
      }
      return item;
    });
    recalculate(items, editingQuote.discount || 0);
  };

  const handleRemoveItem = (itemId: string) => {
    if (!editingQuote) return;
    const items = (editingQuote.items || []).filter((i) => i.id !== itemId);
    recalculate(items, editingQuote.discount || 0);
  };

  const recalculate = (items: OSItem[], discount: number) => {
    let serv = 0;
    let parts = 0;
    items.forEach((i) => {
      const tot = (i.qty || 1) * (i.unitPrice || 0);
      if (i.type === 'service') serv += tot;
      else parts += tot;
    });
    const total = Math.max(0, serv + parts - discount);
    setEditingQuote((prev) => ({
      ...prev,
      items,
      totalServices: serv,
      totalParts: parts,
      discount,
      totalAmount: total,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuote?.clientId) return alert('Selecione o cliente');

    const selectedClient = clients.find((c) => c.id === editingQuote.clientId);
    const clientName = selectedClient ? selectedClient.name : editingQuote.clientName || 'Cliente';
    const clientPhone = selectedClient ? selectedClient.phone : editingQuote.clientPhone || '';
    const clientWhatsapp = selectedClient ? selectedClient.whatsapp : editingQuote.clientWhatsapp || '';

    const isNew = !editingQuote.id;
    const finalQuote: Quote = {
      ...(editingQuote as Quote),
      id: editingQuote.id || `orc-${Date.now()}`,
      clientName,
      clientPhone,
      clientWhatsapp,
    };

    let updatedList = [...quotes];
    if (isNew) {
      updatedList.unshift(finalQuote);
    } else {
      updatedList = updatedList.map((q) => (q.id === finalQuote.id ? finalQuote : q));
    }

    await saveAppData(
      { ...data, quotes: updatedList },
      {
        user: currentUser,
        entity: 'Orçamento',
        entityId: finalQuote.quoteNumber,
        action: isNew ? 'Criado' : 'Editado',
        details: `${isNew ? 'Gerou' : 'Editou'} orçamento ${finalQuote.quoteNumber}`,
      }
    );

    setIsModalOpen(false);
    setEditingQuote(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">request_quote</span>
            Orçamentos
          </h2>
          <p className="text-xs text-[#44474c]">Total: {quotes.length} orçamento(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('orcamentos', quotes)}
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
            Novo Orçamento
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por N° do orçamento, cliente, veículo ou status..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      {/* Quotes Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredQuotes.length > 0 ? (
          filteredQuotes.map((q) => {
            const waMsg = buildQuoteWhatsappMessage(q, data.settings);
            const waUrl = generateWhatsappLink(q.clientWhatsapp || q.clientPhone, waMsg);

            return (
              <div
                key={q.id}
                className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs hover:border-[#006397] transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-bold text-[#041627] text-sm">{q.quoteNumber}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        q.status === 'Aprovado' || q.status === 'Convertido OS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : q.status === 'Recusado'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#1b1c1d] text-sm">{q.clientName}</h3>
                    <p className="text-xs text-[#74777d]">Ref: {q.vehicleOrEquipment || 'Não especificado'}</p>
                  </div>

                  <p className="text-xs text-[#44474c] bg-[#f5f3f4] p-2 rounded-lg line-clamp-2">
                    Defeito: {q.defectReported || 'Geral'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#c4c6cd] flex justify-between items-center text-xs">
                  <div>
                    <p className="text-[10px] text-[#74777d] uppercase font-bold">Total Estimado</p>
                    <p className="font-mono font-bold text-sm text-[#006397]">
                      {formatCurrency(q.totalAmount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg"
                      title="Enviar via WhatsApp"
                    >
                      <span className="material-symbols-outlined text-sm">chat</span>
                    </a>
                    {q.status !== 'Convertido OS' && (
                      <button
                        onClick={() => handleConvertToOS(q)}
                        className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-[10px] cursor-pointer"
                        title="Gerar Ordem de Serviço"
                      >
                        Gerar OS
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(q)}
                      className="p-1.5 bg-[#041627] text-white hover:bg-[#1a2b3c] rounded-lg cursor-pointer"
                      title="Editar"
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
            Nenhum orçamento encontrado.
          </div>
        )}
      </div>

      {/* Quote Modal */}
      {isModalOpen && editingQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-5 w-full max-w-3xl shadow-2xl relative max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-[#c4c6cd]">
              <span className="font-mono font-bold text-base text-[#041627]">
                {editingQuote.quoteNumber}
              </span>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1.5 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 py-3 text-xs pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Cliente *</label>
                  <select
                    required
                    value={editingQuote.clientId}
                    onChange={(e) => setEditingQuote({ ...editingQuote, clientId: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    <option value="">Selecione o Cliente...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Veículo / Equipamento Ref.</label>
                  <input
                    type="text"
                    placeholder="Ex: Hilux 2022 / ECU Bosch"
                    value={editingQuote.vehicleOrEquipment || ''}
                    onChange={(e) => setEditingQuote({ ...editingQuote, vehicleOrEquipment: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Validade do Orçamento</label>
                  <input
                    type="date"
                    value={editingQuote.validUntil || ''}
                    onChange={(e) => setEditingQuote({ ...editingQuote, validUntil: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Defeito Informado / Motivo do Orçamento</label>
                <input
                  type="text"
                  value={editingQuote.defectReported || ''}
                  onChange={(e) => setEditingQuote({ ...editingQuote, defectReported: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                />
              </div>

              {/* Items Table */}
              <div className="bg-white p-3 rounded-xl border border-[#c4c6cd] space-y-2">
                <div className="flex justify-between items-center pb-2 border-b border-[#c4c6cd]">
                  <h4 className="font-bold text-[#041627] text-xs uppercase">Serviços e Peças do Orçamento</h4>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-2.5 py-1 bg-[#041627] text-white rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">add</span> Adicionar Item
                  </button>
                </div>

                {editingQuote.items && editingQuote.items.length > 0 ? (
                  editingQuote.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 p-2 bg-[#f5f3f4] rounded-xl border border-[#c4c6cd]">
                      <select
                        value={item.type}
                        onChange={(e) => handleUpdateItem(item.id, 'type', e.target.value)}
                        className="bg-white border rounded px-2 py-1 text-xs font-bold"
                      >
                        <option value="service">Serviço</option>
                        <option value="part">Peça</option>
                      </select>

                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                        placeholder="Descrição do item..."
                        className="flex-1 bg-white border rounded px-2 py-1 text-xs"
                      />

                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) => handleUpdateItem(item.id, 'qty', parseInt(e.target.value) || 1)}
                        className="w-16 bg-white border rounded px-2 py-1 text-xs font-mono text-center"
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-24 bg-white border rounded px-2 py-1 text-xs font-mono text-right"
                      />

                      <span className="font-mono font-bold w-20 text-right">{formatCurrency(item.totalPrice)}</span>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded-lg"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-4 text-[#74777d]">Nenhum item adicionado ao orçamento.</p>
                )}
              </div>

              {/* Totals */}
              <div className="bg-[#041627] text-white p-4 rounded-xl flex justify-between items-center font-mono">
                <div>
                  <span className="text-[#8192a7] block text-[10px]">Serviços: {formatCurrency(editingQuote.totalServices || 0)} | Peças: {formatCurrency(editingQuote.totalParts || 0)}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#8192a7] block">TOTAL GERAL ESTIMADO</span>
                  <span className="text-lg font-bold text-[#5cb8fd]">{formatCurrency(editingQuote.totalAmount || 0)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-[#c4c6cd]">
                {editingQuote.id && (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingQuote as Quote)}
                    className="px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl"
                  >
                    Excluir
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                  >
                    Salvar Orçamento
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
