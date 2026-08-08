import React from 'react';
import { UserRole } from '../types';

export type NavTab =
  | 'dashboard'
  | 'clients'
  | 'vehicles'
  | 'equipments'
  | 'os'
  | 'quotes'
  | 'stock'
  | 'suppliers'
  | 'purchases'
  | 'financial'
  | 'reports'
  | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userRole: UserRole;
  userName: string;
  logoUrl?: string;
  isMobileOpen: boolean;
  onCloseMobileMenu: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  userName,
  logoUrl,
  isMobileOpen,
  onCloseMobileMenu,
  onLogout,
}) => {
  const navItems: { id: NavTab; label: string; icon: string; roles?: UserRole[] }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'os', label: 'Ordens de Serviço', icon: 'build' },
    { id: 'quotes', label: 'Orçamentos', icon: 'request_quote' },
    { id: 'clients', label: 'Clientes', icon: 'person' },
    { id: 'vehicles', label: 'Veículos', icon: 'directions_car' },
    { id: 'equipments', label: 'Equipamentos', icon: 'memory' },
    { id: 'stock', label: 'Estoque & Peças', icon: 'inventory_2' },
    { id: 'suppliers', label: 'Fornecedores', icon: 'store' },
    { id: 'purchases', label: 'Compras', icon: 'shopping_cart' },
    { id: 'financial', label: 'Financeiro', icon: 'payments', roles: ['ADMINISTRADOR', 'FINANCEIRO'] },
    { id: 'reports', label: 'Relatórios', icon: 'analytics' },
    { id: 'settings', label: 'Configurações', icon: 'settings', roles: ['ADMINISTRADOR'] },
  ];

  const filteredItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  const handleTabClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobileMenu();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#fbf9fa] border-r border-[#c4c6cd] py-4 w-80 shadow-xl print:hidden">
      {/* Sidebar Header */}
      <div className="px-5 pb-3 mb-2 border-b border-[#c4c6cd] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={logoUrl || '/logo.png'}
            alt="Metrix Auto Logo"
            className="w-10 h-10 object-contain rounded-lg bg-white p-0.5 border border-[#c4c6cd] shadow-2xs"
            referrerPolicy="no-referrer"
          />
          <div>
            <h2 className="font-extrabold text-[#041627] text-sm leading-tight tracking-tight">METRIX AUTO</h2>
            <p className="text-[10px] text-[#006397] font-bold uppercase tracking-wider">Control Integral</p>
          </div>
        </div>
        <button
          onClick={onCloseMobileMenu}
          className="md:hidden text-[#44474c] hover:bg-[#e9e7e9] p-1.5 rounded-full cursor-pointer"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {filteredItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#5cb8fd] text-[#00476e] font-bold shadow-xs'
                  : 'text-[#44474c] hover:bg-[#e9e7e9]'
              }`}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Badge & Logout */}
      <div className="px-4 pt-2 border-t border-[#c4c6cd] mt-auto">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-[#f0eeee] rounded-lg mb-2">
          <div className="w-7 h-7 rounded-full bg-[#1a2b3c] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            {userName ? userName.substring(0, 2).toUpperCase() : 'US'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#041627] truncate">{userName || 'Usuário'}</p>
            <p className="text-[10px] text-[#006397] font-semibold">{userRole}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-[#ba1a1a] hover:bg-[#ffdad6] rounded-xl transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">logout</span>
          <span>Trocar / Sair Usuário</span>
        </button>
        <p className="text-[10px] text-center text-[#74777d] mt-2 font-mono">Metrix Auto v2.5.0 (PWA)</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Drawer */}
      <aside className="hidden md:flex flex-col h-screen fixed left-0 top-0 z-50 w-80">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileMenu}
          />
          <div className="relative z-10 w-80 h-full animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
