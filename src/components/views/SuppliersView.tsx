import React, { useState } from 'react';
import { AppData, Supplier, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV } from '../../lib/utils';

interface SuppliersViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Partial<Supplier> | null>(null);

  const suppliers = data.suppliers || [];

  const getSupName = (s: Supplier) => s.companyName || (s as any).name || '';
  const getSupCnpj = (s: Supplier) => s.cnpjCpf || (s as any).cpfCnpj || '';

  const filteredSuppliers = suppliers.filter((s) => {
    const q = search.toLowerCase();
    const supName = getSupName(s);
    return (
      supName.toLowerCase().includes(q) ||
      (s.tradeName || '').toLowerCase().includes(q) ||
      getSupCnpj(s).includes(q) ||
      (s.salesperson || '').toLowerCase().includes(q) ||
      (s.phone || '').includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingSupplier({
      id: '',
      companyName: '',
      tradeName: '',
      cnpjCpf: '',
      phone: '',
      whatsapp: '',
      email: '',
      salesperson: '',
      address: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (s: Supplier) => {
    setEditingSupplier({ ...s, companyName: getSupName(s), cnpjCpf: getSupCnpj(s) });
    setIsModalOpen(true);
  };

  const handleDelete = async (s: Supplier) => {
    const name = getSupName(s);
    if (!confirm(`Excluir o fornecedor ${name}?`)) return;

    const updated = suppliers.filter((i) => i.id !== s.id);
    await saveAppData({ ...data, suppliers: updated }, {
      user: currentUser,
      entity: 'Fornecedor',
      entityId: name,
      action: 'Excluído',
      details: `Excluiu fornecedor ${name}`,
    });
    onRefresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = editingSupplier?.companyName || (editingSupplier as any)?.name;
    if (!name) return alert('Razão Social / Nome é obrigatório');

    const isNew = !editingSupplier.id;
    const finalSupplier: Supplier = {
      ...(editingSupplier as Supplier),
      id: editingSupplier.id || `sup-${Date.now()}`,
      companyName: name,
    };

    let updatedList = [...suppliers];
    if (isNew) {
      updatedList.unshift(finalSupplier);
    } else {
      updatedList = updatedList.map((s) => (s.id === finalSupplier.id ? finalSupplier : s));
    }

    await saveAppData({ ...data, suppliers: updatedList }, {
      user: currentUser,
      entity: 'Fornecedor',
      entityId: name,
      action: isNew ? 'Criado' : 'Editado',
      details: `${isNew ? 'Cadastrou' : 'Editou'} fornecedor ${name}`,
    });

    setIsModalOpen(false);
    setEditingSupplier(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">local_shipping</span>
            Fornecedores
          </h2>
          <p className="text-xs text-[#44474c]">Total: {suppliers.length} fornecedor(es)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('fornecedores', suppliers)}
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
            Novo Fornecedor
          </button>
        </div>
      </div>

      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por Razão Social, CNPJ, vendedor ou fone..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Razão Social / Nome Fantasia</th>
                <th className="p-3">CNPJ / CPF</th>
                <th className="p-3">Contato / Vendedor</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredSuppliers.length > 0 ? (
                filteredSuppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3">
                      <p className="font-bold text-[#041627]">{getSupName(s)}</p>
                      <p className="text-[11px] text-[#74777d]">{s.tradeName || '-'}</p>
                    </td>
                    <td className="p-3 font-mono">{getSupCnpj(s) || '-'}</td>
                    <td className="p-3">
                      <p className="font-semibold">{s.phone || s.whatsapp || '-'}</p>
                      <p className="text-[11px] text-[#74777d]">Vendedor: {s.salesperson || 'N/I'}</p>
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button
                        onClick={() => handleEdit(s)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg cursor-pointer"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(s)}
                        className="p-1.5 hover:bg-[#ffdad6] text-[#ba1a1a] rounded-lg cursor-pointer"
                        title="Excluir"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-[#74777d]">
                    Nenhum fornecedor cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && editingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">
                {editingSupplier.id ? 'Editar Fornecedor' : 'Novo Fornecedor'}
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
                <label className="block font-semibold text-[#44474c] mb-1">Razão Social *</label>
                <input
                  type="text"
                  required
                  value={editingSupplier.companyName || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, companyName: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Nome Fantasia</label>
                  <input
                    type="text"
                    value={editingSupplier.tradeName || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, tradeName: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">CNPJ / CPF</label>
                  <input
                    type="text"
                    value={editingSupplier.cnpjCpf || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, cnpjCpf: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Telefone / Whats</label>
                  <input
                    type="text"
                    value={editingSupplier.phone || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Vendedor de Contato</label>
                  <input
                    type="text"
                    value={editingSupplier.salesperson || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, salesperson: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">E-mail</label>
                <input
                  type="email"
                  value={editingSupplier.email || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, email: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Endereço</label>
                <input
                  type="text"
                  value={editingSupplier.address || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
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
                  Salvar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
