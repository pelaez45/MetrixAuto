import React, { useState } from 'react';
import { AppData, User, UserRole, WorkshopSettings } from '../../types';
import { saveAppData } from '../../lib/api';

interface SettingsViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'workshop' | 'users' | 'backup'>('workshop');
  const [settings, setSettings] = useState<WorkshopSettings>(data.settings);

  // User Management state
  const [users, setUsers] = useState<User[]>(data.users || []);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);

  const handleSaveWorkshopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAppData(
      { ...data, settings },
      {
        user: currentUser,
        entity: 'Configurações',
        entityId: 'Oficina',
        action: 'Editado',
        details: 'Atualizou dados da oficina e cabeçalho de impressões',
      }
    );
    alert('Configurações salvas com sucesso!');
    onRefresh();
  };

  const handleOpenNewUser = () => {
    setEditingUser({
      id: '',
      name: '',
      email: '',
      role: 'Técnico',
      active: true,
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser?.name) return alert('Nome do usuário é obrigatório');

    const isNew = !editingUser.id;
    const finalUser: User = {
      ...(editingUser as User),
      id: editingUser.id || `usr-${Date.now()}`,
    };

    let updatedUsers = [...users];
    if (isNew) updatedUsers.push(finalUser);
    else updatedUsers = updatedUsers.map((u) => (u.id === finalUser.id ? finalUser : u));

    setUsers(updatedUsers);
    await saveAppData(
      { ...data, users: updatedUsers },
      {
        user: currentUser,
        entity: 'Usuários',
        entityId: finalUser.name,
        action: isNew ? 'Criado' : 'Editado',
        details: `${isNew ? 'Cadastrou' : 'Atualizou'} usuário ${finalUser.name}`,
      }
    );

    setIsUserModalOpen(false);
    setEditingUser(null);
    onRefresh();
  };

  const handleExportBackup = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_oficina_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const importedData = JSON.parse(evt.target?.result as string);
        if (confirm('Atenção: A importação substituirá todos os dados atuais. Deseja continuar?')) {
          await saveAppData(importedData, {
            user: currentUser,
            entity: 'Backup',
            entityId: 'Importação',
            action: 'Restaurado',
            details: 'Restaurou backup do banco de dados completo',
          });
          alert('Backup restaurado com sucesso!');
          onRefresh();
        }
      } catch (err) {
        alert('Arquivo JSON de backup inválido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Settings Navigation Tabs */}
      <div className="flex gap-2 border-b border-[#c4c6cd] pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('workshop')}
          className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'workshop' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
          }`}
        >
          Dados da Oficina & Impressão
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'users' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
          }`}
        >
          Equipe & Permissões
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'backup' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
          }`}
        >
          Backup & Dados
        </button>
      </div>

      {/* Workshop Form */}
      {activeTab === 'workshop' && (
        <form onSubmit={handleSaveWorkshopSettings} className="bg-white border border-[#c4c6cd] rounded-2xl p-6 shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-[#041627] text-sm pb-2 border-b border-[#c4c6cd]">
            Informações da Oficina (Impresso em Ordens de Serviço e Relatórios)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">Nome da Oficina / Razão Social *</label>
              <input
                type="text"
                required
                value={settings.name}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#44474c] mb-1">CNPJ / CPF</label>
              <input
                type="text"
                value={settings.cnpj}
                onChange={(e) => setSettings({ ...settings, cnpj: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">Telefone Principal</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">WhatsApp de Contato</label>
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">E-mail</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#44474c] mb-1">Endereço Completo</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">Chave PIX para Recebimentos</label>
              <input
                type="text"
                value={settings.pixKey}
                onChange={(e) => setSettings({ ...settings, pixKey: e.target.value })}
                className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#44474c] mb-1">Logotipo da Oficina</label>
              <div className="flex items-center gap-3">
                <img
                  src={settings.logoUrl || '/logo.png'}
                  alt="Metrix Auto Logo Preview"
                  className="w-12 h-12 object-contain rounded-xl bg-white p-1 border border-[#c4c6cd] shadow-2xs"
                  referrerPolicy="no-referrer"
                />
                <input
                  type="text"
                  placeholder="/logo.png ou URL da imagem"
                  value={settings.logoUrl || ''}
                  onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                  className="flex-1 bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#44474c] mb-1">Termo de Garantia Padrão (Impresso na OS)</label>
            <textarea
              rows={4}
              value={settings.warrantyTerm}
              onChange={(e) => setSettings({ ...settings, warrantyTerm: e.target.value })}
              className="w-full bg-white border border-[#c4c6cd] rounded-xl p-3"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#041627] text-white rounded-xl font-bold shadow-xs hover:bg-[#1a2b3c] cursor-pointer"
            >
              Salvar Alterações
            </button>
          </div>
        </form>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-6 shadow-xs space-y-4 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-[#c4c6cd]">
            <h3 className="font-bold text-[#041627] text-sm">Usuários e Níveis de Acesso</h3>
            <button
              onClick={handleOpenNewUser}
              className="px-4 py-2 bg-[#041627] text-white rounded-xl font-bold flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add</span> Novo Usuário
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {users.map((u) => (
              <div key={u.id} className="p-3 bg-[#f5f3f4] rounded-xl border border-[#c4c6cd] flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#041627]">{u.name}</p>
                  <p className="text-[11px] text-[#74777d]">{u.email || 'Sem e-mail'} • Nível: <strong>{u.role}</strong></p>
                </div>
                <button
                  onClick={() => {
                    setEditingUser({ ...u });
                    setIsUserModalOpen(true);
                  }}
                  className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">edit</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Backup Tab */}
      {activeTab === 'backup' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-6 shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-[#041627] text-sm pb-2 border-b border-[#c4c6cd]">
            Segurança de Dados e Exportação Completa
          </h3>

          <p className="text-[#44474c]">
            Todos os seus dados estão salvos em banco de dados persistente no servidor. Você também pode baixar uma cópia local de backup no seu computador ou celular a qualquer momento.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleExportBackup}
              className="px-5 py-2.5 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              Baixar Backup do Banco de Dados (.JSON)
            </button>

            <label className="px-5 py-2.5 border border-[#c4c6cd] hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-xl font-bold flex items-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-sm">upload</span>
              Restaurar Backup de Arquivo
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
            </label>
          </div>
        </div>
      )}

      {/* User Modal */}
      {isUserModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="font-bold text-[#041627] text-base mb-3">
              {editingUser.id ? 'Editar Usuário' : 'Novo Usuário'}
            </h3>

            <form onSubmit={handleSaveUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={editingUser.name || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Função / Função</label>
                <select
                  value={editingUser.role || 'Técnico'}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-bold"
                >
                  <option value="Administrador">Administrador</option>
                  <option value="Gerente">Gerente</option>
                  <option value="Técnico">Técnico</option>
                  <option value="Atendente">Atendente</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
