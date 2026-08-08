import React, { useState } from 'react';
import { AppData, Equipment, EquipmentType, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV } from '../../lib/utils';

interface EquipmentViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const EquipmentView: React.FC<EquipmentViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Partial<Equipment> | null>(null);

  const equipments = data.equipments || [];
  const clients = data.clients || [];

  const equipmentTypes: EquipmentType[] = [
    'ECU',
    'BCM',
    'ABS',
    'EBCM',
    'TCM',
    'PCM',
    'Painel',
    'Inversor',
    'Conversor',
    'Placa eletrônica',
    'Fonte',
    'Controlador',
    'Sistema fotovoltaico',
    'Conversor de ar-condicionado',
    'Outros',
  ];

  const filteredEquipments = equipments.filter((eq) => {
    const q = search.toLowerCase();
    return (
      eq.type.toLowerCase().includes(q) ||
      eq.model.toLowerCase().includes(q) ||
      eq.serialNumber.toLowerCase().includes(q) ||
      eq.boardCode.toLowerCase().includes(q) ||
      eq.clientName.toLowerCase().includes(q) ||
      eq.manufacturer.toLowerCase().includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingEquipment({
      id: '',
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || '',
      type: 'ECU',
      manufacturer: '',
      model: '',
      serialNumber: '',
      code: '',
      boardCode: '',
      defect: '',
      physicalCondition: 'Bom estado',
      accessories: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (eq: Equipment) => {
    setEditingEquipment({ ...eq });
    setIsModalOpen(true);
  };

  const handleDelete = async (eq: Equipment) => {
    if (!confirm(`Excluir o equipamento ${eq.type} ${eq.model}?`)) return;

    const updated = equipments.filter((item) => item.id !== eq.id);
    const newData = { ...data, equipments: updated };

    await saveAppData(newData, {
      user: currentUser,
      entity: 'Equipamento',
      entityId: eq.id,
      action: 'Excluído',
      details: `Excluiu equipamento ${eq.type} ${eq.model}`,
    });
    onRefresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEquipment?.model || !editingEquipment?.manufacturer) {
      return alert('Fabricante e modelo são obrigatórios');
    }

    const selectedClient = clients.find((c) => c.id === editingEquipment.clientId);
    const clientName = selectedClient ? selectedClient.name : editingEquipment.clientName || 'Cliente não definido';

    const now = new Date().toISOString();
    let updatedList = [...equipments];
    const isNew = !editingEquipment.id;

    if (isNew) {
      const newEq: Equipment = {
        ...(editingEquipment as Equipment),
        clientName,
        id: `eq-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      updatedList.unshift(newEq);
    } else {
      updatedList = updatedList.map((eq) =>
        eq.id === editingEquipment.id
          ? { ...(editingEquipment as Equipment), clientName, updatedAt: now }
          : eq
      );
    }

    const newData = { ...data, equipments: updatedList };
    await saveAppData(newData, {
      user: currentUser,
      entity: 'Equipamento',
      entityId: editingEquipment.id || 'novo',
      action: isNew ? 'Criado' : 'Editado',
      details: `${isNew ? 'Cadastrou' : 'Editou'} equipamento ${editingEquipment.type} ${editingEquipment.model}`,
    });

    setIsModalOpen(false);
    setEditingEquipment(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">memory</span>
            Módulos e Equipamentos Eletrônicos
          </h2>
          <p className="text-xs text-[#44474c]">Total: {equipments.length} equipamento(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('equipamentos_eletronicos', equipments)}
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
            Novo Equipamento
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por tipo (ECU, ABS, BCM), modelo, nº de série, código da placa, cliente..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      {/* Equipments Table */}
      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Tipo / Fabricante / Modelo</th>
                <th className="p-3">N° Série / Cód. Placa</th>
                <th className="p-3">Cliente Proprietário</th>
                <th className="p-3">Defeito Reclamado</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredEquipments.length > 0 ? (
                filteredEquipments.map((eq) => (
                  <tr key={eq.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3">
                      <span className="font-bold text-xs px-2 py-0.5 rounded bg-[#cce5ff] text-[#001d31] border border-[#92ccff] inline-block mb-1">
                        {eq.type}
                      </span>
                      <p className="font-bold text-[#041627]">{eq.manufacturer} - {eq.model}</p>
                    </td>
                    <td className="p-3 font-mono">
                      <p>Sér: {eq.serialNumber || 'N/I'}</p>
                      <p className="text-[11px] text-[#74777d]">Placa: {eq.boardCode || 'N/I'}</p>
                    </td>
                    <td className="p-3 font-semibold text-[#006397]">
                      {eq.clientName}
                    </td>
                    <td className="p-3 text-[#44474c] max-w-xs truncate">
                      {eq.defect || 'Não informado'}
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button
                        onClick={() => handleEdit(eq)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg transition-colors cursor-pointer"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(eq)}
                        className="p-1.5 hover:bg-[#ffdad6] text-[#ba1a1a] rounded-lg transition-colors cursor-pointer"
                        title="Excluir"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#74777d]">
                    Nenhum equipamento eletrônico cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && editingEquipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">
                {editingEquipment.id ? 'Editar Equipamento' : 'Novo Equipamento Eletrônico'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Cliente Proprietário *</label>
                <select
                  required
                  value={editingEquipment.clientId || ''}
                  onChange={(e) => setEditingEquipment({ ...editingEquipment, clientId: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                >
                  <option value="">Selecione o Cliente...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.cpfCnpj || 'Sem CPF/CNPJ'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Tipo de Módulo / Equipamento *</label>
                  <select
                    value={editingEquipment.type || 'ECU'}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, type: e.target.value as EquipmentType })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    {equipmentTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Fabricante *</label>
                  <input
                    type="text"
                    required
                    placeholder="Bosch, Continental, Marelli"
                    value={editingEquipment.manufacturer || ''}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, manufacturer: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Modelo *</label>
                  <input
                    type="text"
                    required
                    placeholder="EDC17C50, ME7.5, Painel Digital"
                    value={editingEquipment.model || ''}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, model: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Número de Série</label>
                  <input
                    type="text"
                    value={editingEquipment.serialNumber || ''}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, serialNumber: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Código da Placa / Hardware</label>
                  <input
                    type="text"
                    value={editingEquipment.boardCode || ''}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, boardCode: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Estado Físico</label>
                  <input
                    type="text"
                    placeholder="Sem avarias, Com oxidação, Lacrado"
                    value={editingEquipment.physicalCondition || ''}
                    onChange={(e) => setEditingEquipment({ ...editingEquipment, physicalCondition: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Defeito Informado pelo Cliente</label>
                <textarea
                  rows={2}
                  value={editingEquipment.defect || ''}
                  onChange={(e) => setEditingEquipment({ ...editingEquipment, defect: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl p-2 focus:border-[#006397]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Acessórios Entregues Junto</label>
                <input
                  type="text"
                  placeholder="Com chicote, com chave, com sensor"
                  value={editingEquipment.accessories || ''}
                  onChange={(e) => setEditingEquipment({ ...editingEquipment, accessories: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium hover:bg-[#e9e7e9] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold hover:bg-[#1a2b3c] shadow-xs cursor-pointer"
                >
                  Salvar Equipamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
