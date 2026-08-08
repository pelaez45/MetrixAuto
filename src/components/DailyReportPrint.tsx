import React from 'react';
import { AppData } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';

interface DailyReportPrintProps {
  selectedDate: string; // YYYY-MM-DD
  data: AppData;
  onClose?: () => void;
}

export const DailyReportPrint: React.FC<DailyReportPrintProps> = ({
  selectedDate,
  data,
  onClose,
}) => {
  // Filter records for selectedDate
  const isSameDay = (dateStr?: string) => {
    if (!dateStr) return false;
    return dateStr.substring(0, 10) === selectedDate;
  };

  const dailyOS = data.ordersOfService.filter(
    (os) => isSameDay(os.createdAt) || isSameDay(os.updatedAt)
  );

  const dailyExpenses = data.expenses.filter((e) => isSameDay(e.date));
  const dailyPurchases = data.purchases.filter((p) => isSameDay(p.date));
  const dailyInvestments = data.investments.filter((inv) => isSameDay(inv.date));

  // Compute stats
  const osReceived = dailyOS.length;
  const osDelivered = dailyOS.filter((os) => os.status === 'Entregue' || os.status === 'Finalizado').length;
  const osInRepair = dailyOS.filter((os) => os.status === 'Em reparação' || os.status === 'Em testes').length;

  const totalRevenue = dailyOS.reduce((acc, os) => acc + (os.paidAmount || 0), 0);
  const totalExpensesAmount =
    dailyExpenses.reduce((acc, e) => acc + (e.amount || 0), 0) +
    dailyPurchases.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
  const totalInvestmentsAmount = dailyInvestments.reduce((acc, inv) => acc + (inv.amount || 0), 0);
  const dayResult = totalRevenue - totalExpensesAmount - totalInvestmentsAmount;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl bg-[#fbf9fa] border border-[#c4c6cd] rounded-xl p-3 mb-4 flex justify-between items-center shadow-lg print:hidden">
        <h3 className="font-bold text-[#041627] text-sm">
          Relatório Diário da Oficina - {formatDate(selectedDate)}
        </h3>
        <div className="flex gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-1.5 border border-[#c4c6cd] text-[#44474c] hover:bg-[#e9e7e9] rounded-xl text-xs font-semibold cursor-pointer"
            >
              Fechar
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="px-5 py-1.5 bg-[#041627] text-white hover:bg-[#1a2b3c] rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">print</span>
            IMPRIMIR / PDF
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl bg-white text-[#1b1c1d] p-8 md:p-12 shadow-2xl rounded-sm font-sans text-xs border border-[#c4c6cd] print:border-none print:shadow-none print:p-0 print:w-full">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b-2 border-[#041627] mb-4">
          <div className="flex items-center gap-3">
            <img
              src={data.settings.logoUrl || '/logo.png'}
              alt={data.settings.name || 'Metrix Auto'}
              className="w-14 h-14 object-contain rounded-lg border border-[#c4c6cd] p-1"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-xl font-bold text-[#041627] uppercase">
                {data.settings.name || 'Metrix Auto'}
              </h1>
              <p className="text-xs font-bold text-[#006397] uppercase">
                RELATÓRIO DIÁRIO DA OFICINA
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold font-mono">Data: {formatDate(selectedDate)}</p>
            <p className="text-[10px] text-[#74777d]">Emissão: {new Date().toLocaleTimeString('pt-BR')}</p>
          </div>
        </div>

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-3 bg-[#f5f3f4] border border-[#c4c6cd] rounded-sm text-center">
            <span className="text-[10px] text-[#74777d] uppercase block font-semibold">Total de OS</span>
            <span className="text-lg font-bold font-mono text-[#041627]">{osReceived}</span>
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-sm text-center">
            <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Receita Total</span>
            <span className="text-lg font-bold font-mono text-emerald-700">{formatCurrency(totalRevenue)}</span>
          </div>
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-sm text-center">
            <span className="text-[10px] text-rose-800 uppercase block font-semibold">Despesas & Compras</span>
            <span className="text-lg font-bold font-mono text-rose-700">{formatCurrency(totalExpensesAmount)}</span>
          </div>
          <div className={`p-3 border rounded-sm text-center ${dayResult >= 0 ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
            <span className="text-[10px] uppercase block font-semibold">Resultado do Dia</span>
            <span className="text-lg font-bold font-mono">{formatCurrency(dayResult)}</span>
          </div>
        </div>

        {/* Service Table */}
        <div className="mb-6">
          <h3 className="font-bold text-[#041627] text-xs uppercase mb-2 border-b border-[#041627] pb-1">
            DETALHAMENTO DE ORDENS DE SERVIÇO DO DIA
          </h3>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#041627] text-white font-bold text-left">
                <th className="p-2 border">OS</th>
                <th className="p-2 border">Cliente</th>
                <th className="p-2 border">Veículo/Equipamento</th>
                <th className="p-2 border">Serviço/Defeito</th>
                <th className="p-2 border text-right">Valor Total</th>
                <th className="p-2 border text-right">Pago</th>
                <th className="p-2 border text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {dailyOS.length > 0 ? (
                dailyOS.map((os) => (
                  <tr key={os.id} className="border-b border-[#c4c6cd]">
                    <td className="p-2 font-mono font-bold border-x">{os.osNumber}</td>
                    <td className="p-2 border-x">{os.clientName}</td>
                    <td className="p-2 border-x">{os.targetName} ({os.plateOrSerial})</td>
                    <td className="p-2 border-x">{os.servicePerformed || os.defectReported}</td>
                    <td className="p-2 text-right font-mono border-x">{formatCurrency(os.totalAmount)}</td>
                    <td className="p-2 text-right font-mono font-semibold text-emerald-700 border-x">
                      {formatCurrency(os.paidAmount)}
                    </td>
                    <td className="p-2 text-center border-x">
                      <span className="px-2 py-0.5 rounded-full bg-[#e9e7e9] text-[#1b1c1d] text-[10px] font-bold">
                        {os.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-[#74777d] border">
                    Nenhuma Ordem de Serviço registrada nesta data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary */}
        <div className="pt-4 border-t-2 border-[#041627] flex justify-between items-center text-xs font-bold font-mono">
          <span>TOTAL DE SERVIÇOS: {osReceived}</span>
          <span>TOTAL RECEBIDO: {formatCurrency(totalRevenue)}</span>
          <span>RESULTADO LÍQUIDO DO DIA: {formatCurrency(dayResult)}</span>
        </div>
      </div>
    </div>
  );
};
