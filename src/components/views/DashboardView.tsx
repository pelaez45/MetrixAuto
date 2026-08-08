import React from 'react';
import { AppData, OrderOfService, StockItem } from '../../types';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { NavTab } from '../Sidebar';

interface DashboardViewProps {
  data: AppData;
  onSelectTab: (tab: NavTab) => void;
  onOpenNewOS: () => void;
  onSelectOS: (osId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  onSelectTab,
  onOpenNewOS,
  onSelectOS,
}) => {
  const osList = data.ordersOfService || [];
  const openOSCount = osList.filter((os) => os.status !== 'Finalizado' && os.status !== 'Entregue').length;
  const waitingPartsCount = osList.filter((os) => os.status === 'Aguardando peças').length;
  const readyCount = osList.filter((os) => os.status === 'Pronto para entrega').length;
  const diagnosisCount = osList.filter((os) => os.status === 'Em diagnóstico' || os.status === 'Aguardando diagnóstico').length;

  // Financial summary
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthlyOS = osList.filter((os) => {
    const d = new Date(os.createdAt);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const totalBilling = monthlyOS.reduce((acc, os) => acc + (os.paidAmount || 0), 0);
  
  const monthlyExpenses = (data.expenses || []).filter((e) => {
    const d = new Date(e.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).reduce((acc, e) => acc + (e.amount || 0), 0);

  const monthlyPurchases = (data.purchases || []).filter((p) => {
    const d = new Date(p.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).reduce((acc, p) => acc + (p.totalAmount || 0), 0);

  const totalExpenses = monthlyExpenses + monthlyPurchases;
  const estimatedProfit = totalBilling - totalExpenses;

  const totalReceivables = (data.receivables || [])
    .filter((r) => r.status !== 'Pago')
    .reduce((acc, r) => acc + (r.balance || 0), 0);

  // Stock low items
  const lowStockItems = (data.stockItems || []).filter((item) => item.qty <= item.minQty);

  // Recent activity logs
  const recentLogs = (data.auditLogs || []).slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Global Search Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-4 md:p-6 shadow-xs">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-[#041627]">Resumo Operacional</h2>
          <p className="text-xs md:text-sm text-[#44474c] mt-0.5">
            Visão geral da oficina, fluxo de trabalho e saúde financeira.
          </p>
        </div>
        <button
          onClick={onOpenNewOS}
          className="bg-[#041627] hover:bg-[#1a2b3c] text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          NOVA ORDEM DE SERVIÇO
        </button>
      </div>

      {/* Operational Summary Cards Carousel */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
        <div
          onClick={() => onSelectTab('os')}
          className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#006397] transition-all"
        >
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#006397]"></div>
          <div className="flex justify-between items-start mb-2">
            <span className="material-symbols-outlined text-[#006397]">assignment</span>
            <span className="font-mono text-2xl font-bold text-[#1b1c1d]">{openOSCount}</span>
          </div>
          <p className="text-xs font-semibold text-[#44474c]">OS Abertas</p>
        </div>

        <div
          onClick={() => onSelectTab('os')}
          className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#f59e0b] transition-all"
        >
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#f59e0b]"></div>
          <div className="flex justify-between items-start mb-2">
            <span className="material-symbols-outlined text-[#f59e0b]">hourglass_empty</span>
            <span className="font-mono text-2xl font-bold text-[#1b1c1d]">{waitingPartsCount}</span>
          </div>
          <p className="text-xs font-semibold text-[#44474c]">Aguardando Peças</p>
        </div>

        <div
          onClick={() => onSelectTab('os')}
          className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#10b981] transition-all"
        >
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#10b981]"></div>
          <div className="flex justify-between items-start mb-2">
            <span className="material-symbols-outlined text-[#10b981]">check_circle</span>
            <span className="font-mono text-2xl font-bold text-[#1b1c1d]">{readyCount}</span>
          </div>
          <p className="text-xs font-semibold text-[#44474c]">Pronto p/ Entrega</p>
        </div>

        <div
          onClick={() => onSelectTab('os')}
          className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#3b82f6] transition-all"
        >
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#3b82f6]"></div>
          <div className="flex justify-between items-start mb-2">
            <span className="material-symbols-outlined text-[#3b82f6]">troubleshoot</span>
            <span className="font-mono text-2xl font-bold text-[#1b1c1d]">{diagnosisCount}</span>
          </div>
          <p className="text-xs font-semibold text-[#44474c]">Em Diagnóstico</p>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Financial Health Bento */}
        <div className="lg:col-span-8 bg-white border border-[#c4c6cd] rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-[#c4c6cd]">
            <h3 className="font-bold text-[#041627] text-base flex items-center gap-2">
              <span className="material-symbols-outlined text-[#006397]">monitoring</span>
              Saúde Financeira (Mês Atual)
            </h3>
            <button
              onClick={() => onSelectTab('financial')}
              className="text-xs font-bold text-[#006397] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Ver Detalhes <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#f5f3f4] border border-[#c4c6cd] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1 text-[#44474c]">
                <span className="material-symbols-outlined text-sm text-[#006397]">account_balance_wallet</span>
                <span className="text-xs font-semibold">Faturamento (Receitas)</span>
              </div>
              <p className="text-xl font-mono font-bold text-[#1b1c1d]">{formatCurrency(totalBilling)}</p>
            </div>

            <div className="bg-[#f5f3f4] border border-[#c4c6cd] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1 text-[#44474c]">
                <span className="material-symbols-outlined text-sm text-[#ba1a1a]">trending_down</span>
                <span className="text-xs font-semibold">Despesas & Compras</span>
              </div>
              <p className="text-xl font-mono font-bold text-[#ba1a1a]">{formatCurrency(totalExpenses)}</p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1 text-emerald-800">
                <span className="material-symbols-outlined text-sm">trending_up</span>
                <span className="text-xs font-semibold">Lucro Estimado</span>
              </div>
              <p className="text-xl font-mono font-bold text-emerald-700">{formatCurrency(estimatedProfit)}</p>
            </div>

            <div className="bg-[#cce5ff]/30 border border-[#92ccff] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1 text-[#00476e]">
                <span className="material-symbols-outlined text-sm">receipt_long</span>
                <span className="text-xs font-semibold">Contas a Receber</span>
              </div>
              <p className="text-xl font-mono font-bold text-[#00476e]">{formatCurrency(totalReceivables)}</p>
            </div>
          </div>
        </div>

        {/* Right Column Alerts & Recent Activity */}
        <div className="lg:col-span-4 space-y-6">
          {/* Alerts / Stock */}
          <div className="bg-white border border-[#c4c6cd] rounded-2xl p-5 shadow-xs">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-[#041627] text-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[#ba1a1a]">warning</span>
                Alertas de Estoque
              </h3>
              <span className="bg-[#ffdad6] text-[#93000a] text-xs font-bold px-2 py-0.5 rounded-full">
                {lowStockItems.length} {lowStockItems.length === 1 ? 'Item' : 'Itens'}
              </span>
            </div>

            {lowStockItems.length > 0 ? (
              <div className="bg-[#ffdad6]/30 border border-[#ffdad6] rounded-xl p-3 text-xs space-y-1">
                <p className="font-bold text-[#93000a]">Abaixo do Estoque Mínimo:</p>
                <ul className="list-disc list-inside text-[#44474c] space-y-0.5">
                  {lowStockItems.slice(0, 4).map((item) => (
                    <li key={item.id} className="truncate">
                      <strong>{item.code}</strong> - {item.description} (Qtd: {item.qty})
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => onSelectTab('stock')}
                  className="mt-2 text-[#006397] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Ir para Estoque <span className="material-symbols-outlined text-xs">arrow_forward</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#74777d] italic">Estoque regular sem alertas urgentes.</p>
            )}
          </div>

          {/* Audit Activity */}
          <div className="bg-white border border-[#c4c6cd] rounded-2xl p-5 shadow-xs">
            <h3 className="font-bold text-[#041627] text-sm mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#006397]">history</span>
              Atividade Recente
            </h3>

            {recentLogs.length > 0 ? (
              <div className="space-y-2">
                {recentLogs.map((log) => (
                  <div key={log.id} className="p-2 border border-[#c4c6cd] rounded-xl bg-[#f5f3f4] text-xs">
                    <p className="font-semibold text-[#1b1c1d]">
                      {log.userName}: <span className="text-[#006397]">{log.action}</span> em {log.entity}
                    </p>
                    <p className="text-[11px] text-[#74777d] mt-0.5">{log.details}</p>
                    <p className="text-[10px] text-[#74777d] text-right font-mono mt-0.5">
                      {formatDateTime(log.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#74777d] italic">Nenhuma atividade recente registrada.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
