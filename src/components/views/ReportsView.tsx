import React, { useState } from 'react';
import { AppData } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { DailyReportPrint } from '../DailyReportPrint';

interface ReportsViewProps {
  data: AppData;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ data }) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().substring(0, 10)
  );
  const [isDailyReportOpen, setIsDailyReportOpen] = useState(false);
  const [activeReportTab, setActiveReportTab] = useState<'daily' | 'billing' | 'services' | 'clients'>('daily');

  // Compute stats for selected date
  const osList = data.ordersOfService || [];
  const isSameDay = (dateStr?: string) => {
    if (!dateStr) return false;
    return dateStr.substring(0, 10) === selectedDate;
  };

  const dailyOS = osList.filter((os) => isSameDay(os.createdAt) || isSameDay(os.updatedAt));
  const dailyExpenses = (data.expenses || []).filter((e) => isSameDay(e.date));
  const dailyPurchases = (data.purchases || []).filter((p) => isSameDay(p.date));

  const totalBillingDay = dailyOS.reduce((acc, os) => acc + (os.paidAmount || 0), 0);
  const totalExpensesDay =
    dailyExpenses.reduce((acc, e) => acc + (e.amount || 0), 0) +
    dailyPurchases.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
  const dayNet = totalBillingDay - totalExpensesDay;

  // Top clients analytics
  const clientTotals: Record<string, { name: string; count: number; total: number }> = {};
  osList.forEach((os) => {
    if (!clientTotals[os.clientId]) {
      clientTotals[os.clientId] = { name: os.clientName, count: 0, total: 0 };
    }
    clientTotals[os.clientId].count += 1;
    clientTotals[os.clientId].total += os.totalAmount || 0;
  });

  const topClients = Object.values(clientTotals).sort((a, b) => b.total - a.total).slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">analytics</span>
            Relatórios e Inteligência da Oficina
          </h2>
          <p className="text-xs text-[#44474c]">Análise diária, faturamento e indicadores de desempenho.</p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono text-xs font-bold"
          />
          <button
            onClick={() => setIsDailyReportOpen(true)}
            className="px-4 py-2 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">print</span>
            Relatório Diário A4
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex gap-2 border-b border-[#c4c6cd] pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveReportTab('daily')}
          className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
            activeReportTab === 'daily' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
          }`}
        >
          Resumo Diário ({formatDate(selectedDate)})
        </button>
        <button
          onClick={() => setActiveReportTab('clients')}
          className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
            activeReportTab === 'clients' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
          }`}
        >
          Top Clientes
        </button>
      </div>

      {/* Daily Summary */}
      {activeReportTab === 'daily' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-[#c4c6cd] shadow-xs">
              <span className="text-[10px] uppercase text-[#74777d] font-bold">OS no Dia</span>
              <p className="text-xl font-mono font-bold text-[#041627]">{dailyOS.length}</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 shadow-xs">
              <span className="text-[10px] uppercase text-emerald-800 font-bold">Recebido no Dia</span>
              <p className="text-xl font-mono font-bold text-emerald-700">{formatCurrency(totalBillingDay)}</p>
            </div>
            <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200 shadow-xs">
              <span className="text-[10px] uppercase text-rose-800 font-bold">Despesas no Dia</span>
              <p className="text-xl font-mono font-bold text-rose-700">{formatCurrency(totalExpensesDay)}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200 shadow-xs">
              <span className="text-[10px] uppercase text-blue-800 font-bold">Resultado Líquido</span>
              <p className="text-xl font-mono font-bold text-blue-800">{formatCurrency(dayNet)}</p>
            </div>
          </div>

          <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden text-xs">
            <div className="p-3 bg-[#f5f3f4] border-b border-[#c4c6cd] font-bold text-[#041627]">
              Ordens de Serviço Registradas em {formatDate(selectedDate)}
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                  <th className="p-3">OS</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Veículo / Módulo</th>
                  <th className="p-3 text-right">Valor Total</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c4c6cd]">
                {dailyOS.length > 0 ? (
                  dailyOS.map((os) => (
                    <tr key={os.id}>
                      <td className="p-3 font-mono font-bold text-[#041627]">{os.osNumber}</td>
                      <td className="p-3 font-bold">{os.clientName}</td>
                      <td className="p-3">{os.targetName}</td>
                      <td className="p-3 text-right font-mono font-bold text-[#006397]">{formatCurrency(os.totalAmount)}</td>
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-[#e9e7e9] text-[10px] font-bold">
                          {os.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[#74777d]">
                      Nenhuma OS registrada nesta data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Clients */}
      {activeReportTab === 'clients' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-5 shadow-xs text-xs space-y-3">
          <h3 className="font-bold text-[#041627] text-sm">Ranking dos Maiores Clientes da Oficina</h3>
          <div className="space-y-2">
            {topClients.map((c, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 bg-[#f5f3f4] rounded-xl border border-[#c4c6cd]">
                <div>
                  <p className="font-bold text-[#041627]">{idx + 1}. {c.name}</p>
                  <p className="text-[11px] text-[#74777d]">{c.count} Ordem(ns) de Serviço</p>
                </div>
                <p className="font-mono font-bold text-emerald-700 text-sm">{formatCurrency(c.total)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Report Print Modal */}
      {isDailyReportOpen && (
        <DailyReportPrint
          selectedDate={selectedDate}
          data={data}
          onClose={() => setIsDailyReportOpen(false)}
        />
      )}
    </div>
  );
};
