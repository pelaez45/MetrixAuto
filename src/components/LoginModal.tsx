import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface LoginModalProps {
  users: User[];
  currentUser: User;
  onSelectUser: (user: User) => void;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  users,
  currentUser,
  onSelectUser,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(currentUser.id);
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find((u) => u.id === selectedId);
    if (!user) {
      setError('Usuário não encontrado');
      return;
    }
    // Simulation allowing login for demo/operational convenience
    onSelectUser(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#c4c6cd]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397] text-2xl">account_circle</span>
            <h3 className="font-bold text-[#041627] text-lg">Alternar Perfil de Acesso</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#44474c] hover:bg-[#e9e7e9] p-1.5 rounded-full cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#44474c] uppercase tracking-wider mb-2">
              Selecione o Usuário
            </label>
            <div className="space-y-2">
              {users.map((u) => {
                const isSelected = selectedId === u.id;
                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      setSelectedId(u.id);
                      setError('');
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#006397] bg-[#5cb8fd]/10 font-medium'
                        : 'border-[#c4c6cd] bg-white hover:bg-[#f5f3f4]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#041627] text-white flex items-center justify-center font-bold text-xs">
                        {u.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1b1c1d]">{u.name}</p>
                        <p className="text-xs text-[#74777d]">{u.email}</p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        u.role === 'ADMINISTRADOR'
                          ? 'bg-[#1a2b3c] text-white'
                          : u.role === 'TÉCNICO'
                          ? 'bg-[#cce5ff] text-[#001d31]'
                          : 'bg-[#ffddb9] text-[#2b1700]'
                      }`}
                    >
                      {u.role}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44474c] uppercase tracking-wider mb-1">
              Senha de Acesso (Opcional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite a senha..."
              className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#006397]"
            />
          </div>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-[#c4c6cd] text-[#44474c] hover:bg-[#e9e7e9] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#041627] text-white hover:bg-[#1a2b3c] shadow-xs cursor-pointer"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
