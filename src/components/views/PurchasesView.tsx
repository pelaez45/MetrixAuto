import React, { useState } from 'react';
import { AppData, Purchase, PurchaseItem, StockMovement, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV, formatCurrency, formatDate } from '../../lib/utils';

interface PurchasesViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const PurchasesView: React.FC<PurchasesViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Partial<Purchase> | null>(null);

  const purchases = data.purchases || [];
  const suppliers = data.suppliers || [];
  const stockItems = data.stockItems || [];

  const filteredPurchases = purchases.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.invoiceNumber.toLowerCase().includes(q) ||
      p.supplierName.toLowerCase().includes(q) ||
      p.paymentCondition.toLowerCase().includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingPurchase({
      id: '',
      supplierId: suppliers[0]?.id || '',
      supplierName: suppliers[0]?.companyName || '',
      date: new Date().toISOString().substring(0, 10),
      invoiceNumber: `NF-${Math.floor(10000 + Math.random() * 90000)}`,
      items: [],
      totalAmount: 0,
      paymentCondition: 'À vista (PIX)',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleAddItem = () => {
    if (!editingPurchase) return;
    const current = editingPurchase.items || [];
    const newItem: PurchaseItem & { id?: string } = {
      id: `pitem-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      description: 'Componente / CI',
      qty: 1,
      unitCost: 10,
      totalCost: 10,
    };
    const items = [...current, newItem];
    recalculate(items);
  };

  const handleUpdateItem = (id: string, field: keyof PurchaseItem, val: any) => {
    if (!editingPurchase) return;
    const items = (editingPurchase.items || []).map((i: any) => {
      if (i.id === id || i.description === id) {
        const u = { ...i, [field]: val };
        u.totalCost = (u.qty || 1) * (u.unitCost || 0);
        return u;
      }
      return i;
    });
    recalculate(items);
  };

  const recalculate = (items: PurchaseItem[]) => {
    const total = items.reduce((acc, i) => acc + (i.totalCost || 0), 0);
    setEditingPurchase((prev) => ({ ...prev, items, totalAmount: total }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPurchase?.supplierId) return alert('Selecione o fornecedor');

    const selectedSup = suppliers.find((s) => s.id === editingPurchase.supplierId);
    const supplierName = selectedSup ? (selectedSup.companyName || (selectedSup as any).name) : editingPurchase.supplierName || 'Fornecedor';

    const isNew = !editingPurchase.id;
    const now = new Date().toISOString();

    const finalPurchase: Purchase = {
      ...(editingPurchase as Purchase),
      id: editingPurchase.id || `pur-${Date.now()}`,
      supplierName,
      paymentCondition: editingPurchase.paymentCondition || 'À vista',
    };

    let updatedList = [...purchases];
    if (isNew) {
      updatedList.unshift(finalPurchase);
    } else {
      updatedList = updatedList.map((p) => (p.id === finalPurchase.id ? finalPurchase : p));
    }

    // Process Stock Auto-Entry if items match stock
    let updatedStock = [...stockItems];
    let updatedMovements = [...(data.stockMovements || [])];

    if (isNew && finalPurchase.items) {
      finalPurchase.items.forEach((item) => {
        if (item.stockItemId) {
          const sIdx = updatedStock.findIndex((s) => s.id === item.stockItemId);
          if (sIdx !== -1) {
            updatedStock[sIdx] = {
              ...updatedStock[sIdx],
              qty: updatedStock[sIdx].qty + item.qty,
              costPrice: item.unitCost, // Update last cost price
            };

            updatedMovements.unshift({
              id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              date: now,
              stockItemId: item.stockItemId,
              stockItemCode: updatedStock[sIdx].code,
              stockItemName: updatedStock[sIdx].description,
              type: 'Entrada',
              reason: 'Compra / Nota Fiscal',
              qty: item.qty,
              unitCost: item.unitCost,
              notes: `Entrada automática NF ${finalPurchase.invoiceNumber}`,
              userName: currentUser.name,
            });
          }
        }
      });
    }

    // Add financial Expense record
    let updatedExpenses = [...(data.expenses || [])];
    if (isNew) {
      updatedExpenses.unshift({
        id: `exp-${Date.now()}`,
        date: finalPurchase.date,
        category: 'Compras de Peças',
        description: `NF ${finalPurchase.invoiceNumber} - ${supplierName}`,
        amount: finalPurchase.totalAmount,
        paid: true,
        paymentMethod: finalPurchase.paymentCondition,
        notes: `Compra de estoque`,
        createdAt: now,
      });
    }

    await saveAppData(
      {
        ...data,
        purchases: updatedList,
        stockItems: updatedStock,
        stockMovements: updatedMovements,
        expenses: updatedExpenses,
      },
      {
        user: currentUser,
        entity: 'Compra',
        entityId: finalPurchase.invoiceNumber,
        action: isNew ? 'Criado' : 'Editado',
        details: `${isNew ? 'Registrou' : 'Editou'} compra NF ${finalPurchase.invoiceNumber} de ${supplierName}`,
      }
    );

    setIsModalOpen(false);
    setEditingPurchase(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">shopping_cart</span>
            Compras e Notas Fiscais
          </h2>
          <p className="text-xs text-[#44474c]">Total: {purchases.length} compra(s) registrada(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('compras_oficina', purchases)}
            className="px-3 py-2 border border-[#c4c6cd] hover:bg-[#e9e7e9] text-[#1b1c1d] rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Exportar
          </button>
          <button
            onClick={handleOpenNew}
            className="flex-1 sm:flex-initial px-4 py-2 bg-[#041627] hover:bg-[#1a2b3c] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            Nova Compra
          </button>
        </div>
      </div>

      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por Nota Fiscal, Fornecedor ou Condição de Pagamento..."
          className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
        />
      </div>

      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Data / NF</th>
                <th className="p-3">Fornecedor</th>
                <th className="p-3">Pagamento</th>
                <th className="p-3 text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredPurchases.length > 0 ? (
                filteredPurchases.map((p) => (
                  <tr key={p.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                    <td className="p-3">
                      <p className="font-mono font-bold text-[#041627]">{p.invoiceNumber}</p>
                      <p className="text-[11px] text-[#74777d]">{formatDate(p.date)}</p>
                    </td>
                    <td className="p-3 font-bold text-[#006397]">{p.supplierName}</td>
                    <td className="p-3 font-mono">{p.paymentCondition}</td>
                    <td className="p-3 text-right font-mono font-bold text-[#1b1c1d]">
                      {formatCurrency(p.totalAmount)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-[#74777d]">
                    Nenhuma compra de peças ou insumos registrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && editingPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">Registrar Nova Compra de Peças</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Fornecedor *</label>
                  <select
                    required
                    value={editingPurchase.supplierId}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, supplierId: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                  >
                    <option value="">Selecione o Fornecedor...</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">N° da Nota Fiscal / Recibo</label>
                  <input
                    type="text"
                    value={editingPurchase.invoiceNumber || ''}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, invoiceNumber: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Data da Compra</label>
                  <input
                    type="date"
                    value={editingPurchase.date || ''}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, date: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div className="bg-white p-3 rounded-xl border border-[#c4c6cd] space-y-2">
                <div className="flex justify-between items-center pb-2 border-b border-[#c4c6cd]">
                  <h4 className="font-bold text-[#041627] uppercase">Itens da Compra (Entrada no Estoque)</h4>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-2.5 py-1 bg-[#041627] text-white rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">add</span> Adicionar Item
                  </button>
                </div>

                {editingPurchase.items && editingPurchase.items.length > 0 ? (
                  editingPurchase.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 p-2 bg-[#f5f3f4] rounded-xl border border-[#c4c6cd]">
                      {stockItems.length > 0 && (
                        <select
                          value={item.stockItemId || ''}
                          onChange={(e) => {
                            const selected = stockItems.find((s) => s.id === e.target.value);
                            if (selected) {
                              handleUpdateItem(item.id, 'stockItemId', selected.id);
                              handleUpdateItem(item.id, 'description', selected.description);
                              handleUpdateItem(item.id, 'unitCost', selected.costPrice);
                            }
                          }}
                          className="bg-white border rounded px-2 py-1 text-xs font-mono max-w-xs"
                        >
                          <option value="">Vincular a Peça do Estoque...</option>
                          {stockItems.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.code} - {s.description}
                            </option>
                          ))}
                        </select>
                      )}

                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                        placeholder="Descrição..."
                        className="flex-1 bg-white border rounded px-2 py-1 text-xs"
                      />

                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) => handleUpdateItem(item.id, 'qty', parseInt(e.target.value) || 1)}
                        className="w-16 bg-white border rounded px-2 py-1 font-mono text-center"
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={item.unitCost}
                        onChange={(e) => handleUpdateItem(item.id, 'unitCost', parseFloat(e.target.value) || 0)}
                        className="w-24 bg-white border rounded px-2 py-1 font-mono text-right"
                      />

                      <span className="font-mono font-bold w-20 text-right">{formatCurrency(item.totalCost)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-3 text-[#74777d]">Nenhum item incluído na nota de compra.</p>
                )}
              </div>

              <div className="bg-[#041627] text-white p-3 rounded-xl flex justify-between items-center font-mono">
                <span>VALOR TOTAL DA COMPRA:</span>
                <span className="text-lg font-bold text-emerald-400">{formatCurrency(editingPurchase.totalAmount || 0)}</span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                >
                  Salvar Compra e Dar Entrada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
