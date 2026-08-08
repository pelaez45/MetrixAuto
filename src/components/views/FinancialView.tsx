import React, { useState } from 'react';
import { AppData, Expense, Investment, PaymentEntry, Receivable, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV, formatCurrency, formatDate } from '../../lib/utils';

interface FinancialViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const FinancialView: React.FC<FinancialViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'receivables' | 'expenses' | 'investments' | 'cashflow'>('receivables');
  const [search, setSearch] = useState('');

  // Receivables Payment Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [targetReceivable, setTargetReceivable] = useState<Receivable | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<string>('PIX');

  // Expense Modal
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Partial<Expense> | null>(null);

  // Investment Modal
  const [isInvestmentModalOpen, setIsInvestmentModalOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<Partial<Investment> | null>(null);

  const receivables = data.receivables || [];
  const expenses = data.expenses || [];
  const investments = data.investments || [];

  // Totals calculations
  const totalReceived = receivables.reduce((acc, r) => acc + (r.paidAmount || 0), 0);
  const totalPending = receivables.reduce((acc, r) => acc + (r.balance || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const totalInvestments = investments.reduce((acc, inv) => acc + (inv.amount || 0), 0);
  const netResult = totalReceived - totalExpenses - totalInvestments;

  // Receivables Payment Action
  const handleOpenPayment = (rec: Receivable) => {
    setTargetReceivable(rec);
    setPayAmount(rec.balance);
    setPayMethod('PIX');
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetReceivable) return;

    const newPayment: PaymentEntry = {
      id: `pay-${Date.now()}`,
      date: new Date().toISOString(),
      amount: payAmount,
      paymentMethod: payMethod,
      notes: `Baixa realizada por ${currentUser.name}`,
    };

    const newPaidAmount = targetReceivable.paidAmount + payAmount;
    const newBalance = Math.max(0, targetReceivable.totalAmount - newPaidAmount);
    const newStatus = newBalance <= 0 ? 'Pago' : 'Parcial';

    const updatedReceivables = receivables.map((r) =>
      r.id === targetReceivable.id
        ? {
            ...r,
            paidAmount: newPaidAmount,
            balance: newBalance,
            status: newStatus as any,
            payments: [...(r.payments || []), newPayment],
          }
        : r
    );

    // Also update corresponding OS paid amount
    const updatedOSList = (data.ordersOfService || []).map((os) => {
      if (os.id === targetReceivable.osId) {
        return {
          ...os,
          paidAmount: newPaidAmount,
          balance: newBalance,
        };
      }
      return os;
    });

    await saveAppData(
      {
        ...data,
        receivables: updatedReceivables,
        ordersOfService: updatedOSList,
      },
      {
        user: currentUser,
        entity: 'Financeiro',
        entityId: targetReceivable.osNumber || targetReceivable.clientName,
        action: 'Baixa de Titulo',
        details: `Recebeu ${formatCurrency(payAmount)} referente ao título ${targetReceivable.description}`,
      }
    );

    setIsPaymentModalOpen(false);
    setTargetReceivable(null);
    onRefresh();
  };

  // Expenses handlers
  const handleOpenNewExpense = () => {
    setEditingExpense({
      id: '',
      date: new Date().toISOString().substring(0, 10),
      category: 'Despesas Operacionais',
      description: '',
      amount: 100,
      paid: true,
      paymentMethod: 'PIX',
      notes: '',
    });
    setIsExpenseModalOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense?.description || !editingExpense?.amount) return alert('Descrição e valor são obrigatórios');

    const isNew = !editingExpense.id;
    const finalExpense: Expense = {
      ...(editingExpense as Expense),
      id: editingExpense.id || `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    let updatedList = [...expenses];
    if (isNew) updatedList.unshift(finalExpense);
    else updatedList = updatedList.map((ex) => (ex.id === finalExpense.id ? finalExpense : ex));

    await saveAppData(
      { ...data, expenses: updatedList },
      {
        user: currentUser,
        entity: 'Despesa',
        entityId: finalExpense.description,
        action: isNew ? 'Criado' : 'Editado',
        details: `Registrou despesa ${finalExpense.description} no valor de ${formatCurrency(finalExpense.amount)}`,
      }
    );

    setIsExpenseModalOpen(false);
    setEditingExpense(null);
    onRefresh();
  };

  // Investments handlers
  const handleOpenNewInvestment = () => {
    setEditingInvestment({
      id: '',
      date: new Date().toISOString().substring(0, 10),
      title: '',
      category: 'Ferramentas de Bancada',
      amount: 500,
      notes: '',
    });
    setIsInvestmentModalOpen(true);
  };

  const handleSaveInvestment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvestment?.description && !editingInvestment?.title || !editingInvestment?.amount) return alert('Descrição e valor são obrigatórios');

    const isNew = !editingInvestment.id;
    const invTitle = editingInvestment.title || editingInvestment.description || 'Investimento';
    const finalInv: Investment = {
      ...(editingInvestment as Investment),
      id: editingInvestment.id || `inv-${Date.now()}`,
      title: invTitle,
      description: invTitle,
      createdAt: new Date().toISOString(),
    };

    let updatedList = [...investments];
    if (isNew) updatedList.unshift(finalInv);
    else updatedList = updatedList.map((inv) => (inv.id === finalInv.id ? finalInv : inv));

    await saveAppData(
      { ...data, investments: updatedList },
      {
        user: currentUser,
        entity: 'Investimento',
        entityId: invTitle,
        action: isNew ? 'Criado' : 'Editado',
        details: `Registrou investimento em ${invTitle} (${formatCurrency(finalInv.amount)})`,
      }
    );

    setIsInvestmentModalOpen(false);
    setEditingInvestment(null);
    onRefresh();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Financial Health Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center mb-1 text-emerald-800">
            <span className="text-xs font-bold uppercase">Total Recebido</span>
            <span className="material-symbols-outlined text-base">payments</span>
          </div>
          <p className="text-xl font-mono font-bold text-emerald-700">{formatCurrency(totalReceived)}</p>
        </div>

        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center mb-1 text-[#00476e]">
            <span className="text-xs font-bold uppercase">Contas a Receber</span>
            <span className="material-symbols-outlined text-base">pending_actions</span>
          </div>
          <p className="text-xl font-mono font-bold text-[#00476e]">{formatCurrency(totalPending)}</p>
        </div>

        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center mb-1 text-[#ba1a1a]">
            <span className="text-xs font-bold uppercase">Despesas & Compras</span>
            <span className="material-symbols-outlined text-base">trending_down</span>
          </div>
          <p className="text-xl font-mono font-bold text-[#ba1a1a]">{formatCurrency(totalExpenses)}</p>
        </div>

        <div className={`border rounded-2xl p-4 shadow-xs ${netResult >= 0 ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'}`}>
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold uppercase">Resultado Líquido</span>
            <span className="material-symbols-outlined text-base">account_balance</span>
          </div>
          <p className="text-xl font-mono font-bold">{formatCurrency(netResult)}</p>
        </div>
      </div>

      {/* Sub-module Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-3 shadow-xs">
        <div className="flex gap-2 overflow-x-auto w-full sm:w-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('receivables')}
            className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'receivables' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
            }`}
          >
            Contas a Receber
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'expenses' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
            }`}
          >
            Contas a Pagar / Despesas
          </button>
          <button
            onClick={() => setActiveTab('investments')}
            className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'investments' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
            }`}
          >
            Investimentos
          </button>
          <button
            onClick={() => setActiveTab('cashflow')}
            className={`px-4 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'cashflow' ? 'bg-[#041627] text-white' : 'hover:bg-[#e9e7e9] text-[#44474c]'
            }`}
          >
            Fluxo de Caixa
          </button>
        </div>

        <div>
          {activeTab === 'expenses' && (
            <button
              onClick={handleOpenNewExpense}
              className="px-4 py-2 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add</span> Nova Despesa
            </button>
          )}
          {activeTab === 'investments' && (
            <button
              onClick={handleOpenNewInvestment}
              className="px-4 py-2 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add</span> Novo Investimento
            </button>
          )}
        </div>
      </div>

      {/* Contas a Receber Tab */}
      {activeTab === 'receivables' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                  <th className="p-3">Ref. OS / Cliente</th>
                  <th className="p-3">Vencimento</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-right">Pago</th>
                  <th className="p-3 text-right">Saldo Pendente</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c4c6cd]">
                {receivables.length > 0 ? (
                  receivables.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                      <td className="p-3">
                        <p className="font-bold text-[#041627]">{rec.description}</p>
                        <p className="text-[11px] text-[#74777d]">Cliente: {rec.clientName}</p>
                      </td>
                      <td className="p-3 font-mono">{formatDate(rec.dueDate)}</td>
                      <td className="p-3 text-right font-mono">{formatCurrency(rec.totalAmount)}</td>
                      <td className="p-3 text-right font-mono text-emerald-700 font-bold">
                        {formatCurrency(rec.paidAmount)}
                      </td>
                      <td className="p-3 text-right font-mono text-rose-700 font-bold">
                        {formatCurrency(rec.balance)}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                            rec.status === 'Pago'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.status === 'Parcial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {rec.balance > 0 && (
                          <button
                            onClick={() => handleOpenPayment(rec)}
                            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1 ml-auto"
                          >
                            <span className="material-symbols-outlined text-sm">payments</span>
                            Dar Baixa
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#74777d]">
                      Nenhuma conta a receber pendente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contas a Pagar / Despesas Tab */}
      {activeTab === 'expenses' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                  <th className="p-3">Data</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Descrição da Despesa</th>
                  <th className="p-3">Forma PGTO</th>
                  <th className="p-3 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c4c6cd]">
                {expenses.length > 0 ? (
                  expenses.map((ex) => (
                    <tr key={ex.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                      <td className="p-3 font-mono">{formatDate(ex.date)}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-[#e9e7e9] text-[#1b1c1d] font-semibold">
                          {ex.category}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-[#041627]">{ex.description}</td>
                      <td className="p-3 font-mono">{ex.paymentMethod}</td>
                      <td className="p-3 text-right font-mono font-bold text-rose-700">
                        {formatCurrency(ex.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[#74777d]">
                      Nenhuma despesa lançada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Investimentos Tab */}
      {activeTab === 'investments' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                  <th className="p-3">Data</th>
                  <th className="p-3">Título / Equipamento</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3 text-right">Valor Investido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c4c6cd]">
                {investments.length > 0 ? (
                  investments.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                      <td className="p-3 font-mono">{formatDate(inv.date)}</td>
                      <td className="p-3 font-bold text-[#041627]">{inv.title || inv.description}</td>
                      <td className="p-3 font-semibold text-[#006397]">{inv.category}</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-800">
                        {formatCurrency(inv.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-[#74777d]">
                      Nenhum investimento em ferramentas ou scanner registrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fluxo de Caixa Ledger Tab */}
      {activeTab === 'cashflow' && (
        <div className="bg-white border border-[#c4c6cd] rounded-2xl p-5 shadow-xs text-xs space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-[#c4c6cd]">
            <h3 className="font-bold text-[#041627] text-sm">Extrato Geral do Fluxo de Caixa</h3>
            <button
              onClick={() => exportToCSV('fluxo_de_caixa', receivables)}
              className="px-3 py-1.5 border border-[#c4c6cd] hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-xl font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              Exportar Extrato CSV
            </button>
          </div>

          <p className="text-xs text-[#44474c]">
            O extrato consolidado do fluxo de caixa contabiliza em tempo real todas as receitas de Ordens de Serviço pagas, despesas operacionais e aquisição de estoque.
          </p>
        </div>
      )}

      {/* Receivables Baixa Modal */}
      {isPaymentModalOpen && targetReceivable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="font-bold text-[#041627] text-base mb-1">Dar Baixa em Pagamento</h3>
            <p className="text-xs text-[#74777d] mb-4">
              Título: <strong>{targetReceivable.description}</strong> ({targetReceivable.clientName})
            </p>

            <form onSubmit={handleSavePayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Valor do Recebimento (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  max={targetReceivable.balance}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono font-bold text-base text-emerald-700"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Forma de Pagamento</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-bold"
                >
                  <option value="PIX">PIX</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Cartão de Débito">Cartão de Débito</option>
                  <option value="Boleto">Boleto</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 text-white rounded-xl font-bold hover:bg-emerald-800"
                >
                  Confirmar Baixa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {isExpenseModalOpen && editingExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="font-bold text-[#041627] text-base mb-3">Lançar Nova Despesa</h3>
            <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Descrição *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aluguel da Oficina, Conta de Luz"
                  value={editingExpense.description || ''}
                  onChange={(e) => setEditingExpense({ ...editingExpense, description: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Valor (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingExpense.amount || 0}
                    onChange={(e) => setEditingExpense({ ...editingExpense, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono font-bold text-rose-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Data</label>
                  <input
                    type="date"
                    value={editingExpense.date || ''}
                    onChange={(e) => setEditingExpense({ ...editingExpense, date: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Investment Modal */}
      {isInvestmentModalOpen && editingInvestment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="font-bold text-[#041627] text-base mb-3">Lançar Novo Investimento</h3>
            <form onSubmit={handleSaveInvestment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Título do Investimento *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Osciloscópio Hantek 4 Canais, Scanner KTS"
                  value={editingInvestment.title || ''}
                  onChange={(e) => setEditingInvestment({ ...editingInvestment, title: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Valor Investido (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingInvestment.amount || 0}
                    onChange={(e) => setEditingInvestment({ ...editingInvestment, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Data</label>
                  <input
                    type="date"
                    value={editingInvestment.date || ''}
                    onChange={(e) => setEditingInvestment({ ...editingInvestment, date: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsInvestmentModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                >
                  Salvar Investimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
