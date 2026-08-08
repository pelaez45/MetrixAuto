import React, { useState } from 'react';
import { AppData, Client, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV, formatDate } from '../../lib/utils';

interface ClientsViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Partial<Client> | null>(null);

  const clients = data.clients || [];

  const filteredClients = clients.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.cpfCnpj.includes(q) ||
      c.phone.includes(q) ||
      c.whatsapp.includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingClient({
      id: '',
      name: '',
      cpfCnpj: '',
      phone: '',
      whatsapp: '',
      email: '',
      address: '',
      number: '',
      neighborhood: '',
      city: '',
      state: '',
      zipCode: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (client: Client) => {
    setEditingClient({ ...client });
    setIsModalOpen(true);
  };

  const handleDuplicate = (client: Client) => {
    setEditingClient({
      ...client,
      id: '',
      name: `${client.name} (Cópia)`,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (client: Client) => {
    if (!confirm(`Tem certeza que deseja excluir o cliente ${client.name}?`)) return;

    const updated = clients.filter((c) => c.id !== client.id);
    const newData = { ...data, clients: updated };

    await saveAppData(newData, {
      user: currentUser,
      entity: 'Cliente',
      entityId: client.id,
      action: 'Excluído',
      details: `Excluiu cliente ${client.name}`,
    });
    onRefresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient?.name) return alert('O nome do cliente é obrigatório');

    const now = new Date().toISOString();
    let updatedList = [...clients];
    const isNew = !editingClient.id;

    if (isNew) {
      const newClient: Client = {
        ...(editingClient as Client),
        id: `cli-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      updatedList.unshift(newClient);
    } else {
      updatedList = updatedList.map((c) =>
        c.id === editingClient.id
          ? { ...(editingClient as Client), updatedAt: now }
          : c
      );
    }

    const newData = { ...data, clients: updatedList };
    await saveAppData(newData, {
      user: currentUser,
      entity: 'Cliente',
      entityId: editingClient.id || 'novo',
      action: isNew ? 'Criado' : 'Editado',
      details: `${isNew ? 'Criou' : 'Editou'} cliente ${editingClient.name}`,
    });

    setIsModalOpen(false);
    setEditingClient(null);
    onRefresh();
  };

  const handleExport = () => {
    exportToCSV('clientes_oficina', clients);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">person</span>
            Cadastro de Clientes
          </h2>
          <p className="text-xs text-[#44474c]">Total: {clients.length} cliente(s) cadastrado(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handleExport}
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
            Novo Cliente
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
          placeholder="Pesquisar por nome, CPF/CNPJ, telefone ou e-mail..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      {/* Clients Table */}
      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Nome</th>
                <th className="p-3">CPF / CNPJ</th>
                <th className="p-3">Contato (Fone/Whats)</th>
                <th className="p-3">Cidade / UF</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3">
                      <p className="font-bold text-[#041627]">{client.name}</p>
                      <p className="text-[11px] text-[#74777d]">{client.email || 'Sem e-mail'}</p>
                    </td>
                    <td className="p-3 font-mono font-medium">{client.cpfCnpj || '-'}</td>
                    <td className="p-3">
                      <p className="font-mono">{client.phone || client.whatsapp || '-'}</p>
                    </td>
                    <td className="p-3">
                      {client.city ? `${client.city}/${client.state || ''}` : '-'}
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button
                        onClick={() => handleEdit(client)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg transition-colors cursor-pointer"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button
                        onClick={() => handleDuplicate(client)}
                        className="p-1.5 hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-lg transition-colors cursor-pointer"
                        title="Duplicar"
                      >
                        <span className="material-symbols-outlined text-sm">content_copy</span>
                      </button>
                      <button
                        onClick={() => handleDelete(client)}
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
                    Nenhum cliente cadastrado. Clique em "Novo Cliente" para começar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit/Create Client Modal */}
      {isModalOpen && editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">
                {editingClient.id ? 'Editar Cliente' : 'Novo Cliente'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Nome Completo / Razão Social *</label>
                <input
                  type="text"
                  required
                  value={editingClient.name || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">CPF ou CNPJ</label>
                  <input
                    type="text"
                    value={editingClient.cpfCnpj || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, cpfCnpj: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">E-mail</label>
                  <input
                    type="email"
                    value={editingClient.email || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Telefone Principal</label>
                  <input
                    type="text"
                    value={editingClient.phone || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={editingClient.whatsapp || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, whatsapp: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-[#44474c] mb-1">Endereço / Logradouro</label>
                  <input
                    type="text"
                    value={editingClient.address || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, address: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Número</label>
                  <input
                    type="text"
                    value={editingClient.number || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, number: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Bairro</label>
                  <input
                    type="text"
                    value={editingClient.neighborhood || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, neighborhood: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Cidade</label>
                  <input
                    type="text"
                    value={editingClient.city || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, city: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">UF / Estado</label>
                  <input
                    type="text"
                    value={editingClient.state || ''}
                    onChange={(e) => setEditingClient({ ...editingClient, state: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 uppercase focus:border-[#006397]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Observações Internas</label>
                <textarea
                  rows={2}
                  value={editingClient.notes || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, notes: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl p-2.5 focus:border-[#006397]"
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
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
