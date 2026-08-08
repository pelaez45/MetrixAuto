import React, { useState } from 'react';
import { AppData } from '../../types';
import { exportToCSV, formatDateTime } from '../../lib/utils';

interface AuditViewProps {
  data: AppData;
}

export const AuditView: React.FC<AuditViewProps> = ({ data }) => {
  const [search, setSearch] = useState('');

  const logs = data.auditLogs || [];

  const filteredLogs = logs.filter((log) => {
    const q = search.toLowerCase();
    return (
      log.userName.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.entity.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.entityId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">history</span>
            Logs de Auditoria e Rastreabilidade
          </h2>
          <p className="text-xs text-[#44474c]">Histórico completo de alterações realizadas na oficina.</p>
        </div>

        <button
          onClick={() => exportToCSV('audit_logs_oficina', logs)}
          className="px-3 py-2 border border-[#c4c6cd] hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">download</span>
          Exportar Logs
        </button>
      </div>

      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por usuário, ação, módulo ou detalhes..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Data / Hora</th>
                <th className="p-3">Usuário</th>
                <th className="p-3">Módulo / Entidade</th>
                <th className="p-3">Ação</th>
                <th className="p-3">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3 font-mono text-[#74777d]">{formatDateTime(log.timestamp)}</td>
                    <td className="p-3 font-bold text-[#041627]">{log.userName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-[#e9e7e9] font-bold text-[10px]">
                        {log.entity} ({log.entityId})
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-[#006397]">{log.action}</td>
                    <td className="p-3 text-[#44474c]">{log.details}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#74777d]">
                    Nenhum log registrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
