import React, { useState } from 'react';
import { AppData, Vehicle, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV } from '../../lib/utils';

interface VehiclesViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const VehiclesView: React.FC<VehiclesViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Partial<Vehicle> | null>(null);

  const vehicles = data.vehicles || [];
  const clients = data.clients || [];

  const filteredVehicles = vehicles.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.model.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      v.plate.toLowerCase().includes(q) ||
      v.clientName.toLowerCase().includes(q) ||
      v.vin.toLowerCase().includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingVehicle({
      id: '',
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || '',
      brand: '',
      model: '',
      year: new Date().getFullYear().toString(),
      plate: '',
      vin: '',
      engine: '',
      fuel: 'Flex',
      km: '0',
      color: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (v: Vehicle) => {
    setEditingVehicle({ ...v });
    setIsModalOpen(true);
  };

  const handleDuplicate = (v: Vehicle) => {
    setEditingVehicle({
      ...v,
      id: '',
      plate: `${v.plate}-CP`,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (v: Vehicle) => {
    if (!confirm(`Excluir o veículo ${v.brand} ${v.model} (${v.plate})?`)) return;

    const updated = vehicles.filter((item) => item.id !== v.id);
    const newData = { ...data, vehicles: updated };

    await saveAppData(newData, {
      user: currentUser,
      entity: 'Veículo',
      entityId: v.id,
      action: 'Excluído',
      details: `Excluiu veículo ${v.model} - ${v.plate}`,
    });
    onRefresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle?.model || !editingVehicle?.brand) {
      return alert('Marca e modelo são obrigatórios');
    }

    const selectedClient = clients.find((c) => c.id === editingVehicle.clientId);
    const clientName = selectedClient ? selectedClient.name : editingVehicle.clientName || 'Cliente não definido';

    const now = new Date().toISOString();
    let updatedList = [...vehicles];
    const isNew = !editingVehicle.id;

    if (isNew) {
      const newVehicle: Vehicle = {
        ...(editingVehicle as Vehicle),
        clientName,
        id: `veh-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      updatedList.unshift(newVehicle);
    } else {
      updatedList = updatedList.map((v) =>
        v.id === editingVehicle.id
          ? { ...(editingVehicle as Vehicle), clientName, updatedAt: now }
          : v
      );
    }

    const newData = { ...data, vehicles: updatedList };
    await saveAppData(newData, {
      user: currentUser,
      entity: 'Veículo',
      entityId: editingVehicle.id || 'novo',
      action: isNew ? 'Criado' : 'Editado',
      details: `${isNew ? 'Cadastrou' : 'Editou'} veículo ${editingVehicle.brand} ${editingVehicle.model}`,
    });

    setIsModalOpen(false);
    setEditingVehicle(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">directions_car</span>
            Frota e Veículos dos Clientes
          </h2>
          <p className="text-xs text-[#44474c]">Total: {vehicles.length} veículo(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('veiculos_oficina', vehicles)}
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
            Novo Veículo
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
          placeholder="Pesquisar por placa, marca, modelo, cliente ou Chassi/VIN..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      {/* Vehicles Table */}
      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Veículo (Marca/Modelo)</th>
                <th className="p-3">Placa / Ano</th>
                <th className="p-3">Cliente Proprietário</th>
                <th className="p-3">KM / Combustível</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredVehicles.length > 0 ? (
                filteredVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3">
                      <p className="font-bold text-[#041627]">{v.brand} {v.model}</p>
                      <p className="text-[11px] text-[#74777d]">Cor: {v.color || 'N/I'} • Motor: {v.engine || 'N/I'}</p>
                    </td>
                    <td className="p-3">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[#e9e7e9] border border-[#c4c6cd]">
                        {v.plate || 'SEM PLACA'}
                      </span>
                      <p className="text-[11px] text-[#74777d] mt-1">Ano: {v.year}</p>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-[#006397]">{v.clientName}</p>
                    </td>
                    <td className="p-3 font-mono">
                      {v.km ? `${v.km} KM` : '-'} • {v.fuel}
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button
                        onClick={() => handleEdit(v)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg transition-colors cursor-pointer"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button
                        onClick={() => handleDuplicate(v)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-lg transition-colors cursor-pointer"
                        title="Duplicar"
                      >
                        <span className="material-symbols-outlined text-sm">content_copy</span>
                      </button>
                      <button
                        onClick={() => handleDelete(v)}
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
                    Nenhum veículo cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && editingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">
                {editingVehicle.id ? 'Editar Veículo' : 'Novo Veículo'}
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
                  value={editingVehicle.clientId || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, clientId: e.target.value })}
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
                  <label className="block font-semibold text-[#44474c] mb-1">Marca / Fabricante *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Chevrolet, Toyota, Scania"
                    value={editingVehicle.brand || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, brand: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Modelo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Hilux, Onix, FH540"
                    value={editingVehicle.model || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, model: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Placa</label>
                  <input
                    type="text"
                    placeholder="ABC1D23"
                    value={editingVehicle.plate || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, plate: e.target.value.toUpperCase() })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono uppercase focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Ano</label>
                  <input
                    type="text"
                    value={editingVehicle.year || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, year: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Cor</label>
                  <input
                    type="text"
                    value={editingVehicle.color || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, color: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Quilometragem (KM)</label>
                  <input
                    type="text"
                    value={editingVehicle.km || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, km: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Combustível</label>
                  <select
                    value={editingVehicle.fuel || 'Flex'}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, fuel: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    <option value="Flex">Flex</option>
                    <option value="Gasolina">Gasolina</option>
                    <option value="Etanol">Etanol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="GNV">GNV</option>
                    <option value="Híbrido / Elétrico">Híbrido / Elétrico</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Motor</label>
                  <input
                    type="text"
                    placeholder="2.8 Turbo Diesel"
                    value={editingVehicle.engine || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, engine: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Chassi / VIN</label>
                <input
                  type="text"
                  value={editingVehicle.vin || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, vin: e.target.value.toUpperCase() })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono uppercase focus:border-[#006397]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={editingVehicle.notes || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, notes: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl p-2 focus:border-[#006397]"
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
                  Salvar Veículo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
