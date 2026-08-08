import React from 'react';
import { SyncStatus } from '../lib/api';

interface SyncStatusBadgeProps {
  status: SyncStatus;
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({ status }) => {
  if (status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span className="hidden sm:inline">Sincronizado</span>
      </span>
    );
  }

  if (status === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 shadow-xs">
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-spin"></span>
        <span className="hidden sm:inline">Sincronizando</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 shadow-xs">
      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
      <span className="hidden sm:inline">Sem conexão</span>
    </span>
  );
};
