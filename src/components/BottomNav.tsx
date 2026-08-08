import React, { useState } from 'react';
import { NavTab } from './Sidebar';
import { UserRole } from '../types';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userRole: UserRole;
  onOpenNewOS: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  onOpenNewOS,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const primaryTabs: { id: NavTab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Início', icon: 'dashboard' },
    { id: 'os', label: 'OS', icon: 'build' },
    { id: 'stock', label: 'Estoque', icon: 'inventory_2' },
  ];

  if (userRole === 'ADMINISTRADOR' || userRole === 'FINANCEIRO') {
    primaryTabs.push({ id: 'financial', label: 'Financeiro', icon: 'payments' });
  } else {
    primaryTabs.push({ id: 'quotes', label: 'Orçamentos', icon: 'request_quote' });
  }

  const moreItems: { id: NavTab; label: string; icon: string }[] = [
    { id: 'quotes', label: 'Orçamentos', icon: 'request_quote' },
    { id: 'clients', label: 'Clientes', icon: 'person' },
    { id: 'vehicles', label: 'Veículos', icon: 'directions_car' },
    { id: 'equipments', label: 'Equipamentos', icon: 'memory' },
    { id: 'suppliers', label: 'Fornecedores', icon: 'store' },
    { id: 'purchases', label: 'Compras', icon: 'shopping_cart' },
    { id: 'reports', label: 'Relatórios', icon: 'analytics' },
    ...(userRole === 'ADMINISTRADOR'
      ? [{ id: 'settings' as NavTab, label: 'Configurações', icon: 'settings' }]
      : []),
  ];

  return (
    <>
      {/* Floating Action Button (FAB) for Nova OS */}
      <button
        onClick={onOpenNewOS}
        aria-label="Nova Ordem de Serviço"
        className="fixed bottom-22 right-4 md:bottom-8 md:right-8 z-40 bg-[#041627] text-white w-14 h-14 rounded-2xl shadow-lg flex items-center justify-center hover:bg-[#1a2b3c] hover:scale-105 transition-all cursor-pointer border border-[#1a2b3c] print:hidden"
        title="Criar Nova Ordem de Serviço"
      >
        <span className="material-symbols-outlined text-3xl">add</span>
      </button>

      {/* Bottom Bar Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-40 flex justify-around items-center h-16 px-1 bg-[#fbf9fa] border-t border-[#c4c6cd] shadow-lg pb-safe print:hidden">
        {primaryTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                onSelectTab(tab.id);
                setIsMoreOpen(false);
              }}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#5cb8fd] text-[#00476e] font-bold scale-95 shadow-xs'
                  : 'text-[#44474c] hover:text-[#041627]'
              }`}
            >
              <span
                className="material-symbols-outlined text-2xl"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {tab.icon}
              </span>
              <span className="text-[11px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}

        <button
          onClick={() => setIsMoreOpen(!isMoreOpen)}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
            isMoreOpen ? 'bg-[#e9e7e9] text-[#041627] font-bold' : 'text-[#44474c]'
          }`}
        >
          <span className="material-symbols-outlined text-2xl">more_horiz</span>
          <span className="text-[11px] mt-0.5">Mais</span>
        </button>
      </nav>

      {/* More Sheet Modal for Mobile */}
      {isMoreOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end print:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setIsMoreOpen(false)}
          />
          <div className="relative z-10 bg-[#fbf9fa] rounded-t-2xl p-4 shadow-xl border-t border-[#c4c6cd] animate-in slide-in-from-bottom duration-200">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">Menu Completo</h3>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="text-[#44474c] p-1 rounded-full hover:bg-[#e9e7e9]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 max-h-[60vh] overflow-y-auto">
              {moreItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    setIsMoreOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl text-xs font-medium border border-[#c4c6cd] transition-all cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#5cb8fd] text-[#00476e] font-bold border-[#006397]'
                      : 'bg-[#ffffff] text-[#1b1c1d] hover:bg-[#f5f3f4]'
                  }`}
                >
                  <span className="material-symbols-outlined text-2xl mb-1 text-[#006397]">
                    {item.icon}
                  </span>
                  <span className="text-center text-[11px] leading-tight">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
