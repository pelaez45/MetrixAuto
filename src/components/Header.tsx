import React from 'react';
import { SyncStatusBadge } from './SyncStatusBadge';
import { SyncStatus } from '../lib/api';
import { User } from '../types';

interface HeaderProps {
  appName: string;
  logoUrl?: string;
  currentUser: User;
  syncStatus: SyncStatus;
  onOpenMobileMenu: () => void;
  onOpenGlobalSearch: () => void;
  onOpenUserModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  appName,
  logoUrl,
  currentUser,
  syncStatus,
  onOpenMobileMenu,
  onOpenGlobalSearch,
  onOpenUserModal,
}) => {
  return (
    <header className="fixed top-0 left-0 w-full md:left-80 md:w-[calc(100%-20rem)] z-40 bg-[#fbf9fa] border-b border-[#c4c6cd] flex justify-between items-center px-4 md:px-6 h-16 shadow-xs print:hidden">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          aria-label="Abrir Menu"
          className="md:hidden text-[#1b1c1d] hover:bg-[#efedef] transition-colors p-2 rounded-full cursor-pointer flex items-center justify-center"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>
        <div className="flex items-center gap-2.5">
          <img
            src={logoUrl || '/logo.png'}
            alt="Metrix Auto Logo"
            className="w-9 h-9 object-contain rounded-lg bg-white p-0.5 border border-[#c4c6cd] shadow-2xs"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="font-bold text-base md:text-lg text-[#041627] tracking-tight leading-tight">
              {appName || 'Metrix Auto'}
            </h1>
            <p className="text-[10px] text-[#006397] font-semibold uppercase tracking-wider leading-none hidden sm:block">
              Control Integral de Reparaciones
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <button
          onClick={onOpenGlobalSearch}
          className="flex items-center gap-2 bg-[#f5f3f4] hover:bg-[#e9e7e9] text-[#44474c] px-3 py-1.5 rounded-full text-sm border border-[#c4c6cd] transition-all cursor-pointer"
          title="Buscar em todo o sistema (OS, Cliente, Placa, etc)"
        >
          <span className="material-symbols-outlined text-lg">search</span>
          <span className="hidden lg:inline text-xs font-medium">Busca Global...</span>
        </button>

        <SyncStatusBadge status={syncStatus} />

        <button
          onClick={onOpenUserModal}
          className="flex items-center gap-2 p-1.5 hover:bg-[#efedef] rounded-full transition-colors cursor-pointer"
          title="Alternar Usuário / Perfil"
        >
          <div className="w-8 h-8 rounded-full bg-[#1a2b3c] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            {currentUser.name ? currentUser.name.substring(0, 2).toUpperCase() : 'US'}
          </div>
          <div className="hidden sm:flex flex-col text-left text-xs pr-1">
            <span className="font-semibold text-[#1b1c1d] leading-tight line-clamp-1">{currentUser.name}</span>
            <span className="text-[10px] text-[#006397] font-medium leading-none">{currentUser.role}</span>
          </div>
        </button>
      </div>
    </header>
  );
};
