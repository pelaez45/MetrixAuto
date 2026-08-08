import React, { useState } from 'react';
import { AppData, StockItem, StockMovement, User } from '../../types';
import { saveAppData } from '../../lib/api';
import { exportToCSV, formatCurrency } from '../../lib/utils';

interface StockViewProps {
  data: AppData;
  currentUser: User;
  onRefresh: () => void;
}

export const StockView: React.FC<StockViewProps> = ({
  data,
  currentUser,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('Todas');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<StockItem> | null>(null);

  // Manual Movement Modal
  const [isMovModalOpen, setIsMovModalOpen] = useState(false);
  const [movItem, setMovItem] = useState<StockItem | null>(null);
  const [movType, setMovType] = useState<'Entrada' | 'Saída' | 'Ajuste'>('Entrada');
  const [movQty, setMovQty] = useState(1);
  const [movReason, setMovReason] = useState('Ajuste de inventário');

  const stockItems = data.stockItems || [];
  const suppliers = data.suppliers || [];

  const categories = ['Todas', 'Módulos & CIs', 'Insumos / Soldas', 'Componentes Passivos', 'Fios & Conectores', 'Sensores & Atuadores', 'Ferramentas'];

  const filteredItems = stockItems.filter((item) => {
    if (filterCategory !== 'Todas' && item.category !== filterCategory) return false;
    const q = search.toLowerCase();
    return (
      item.code.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q) ||
      item.compatibility.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q)
    );
  });

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      code: `PEC-${Math.floor(1000 + Math.random() * 9000)}`,
      description: '',
      category: 'Módulos & CIs',
      brand: '',
      compatibility: '',
      qty: 1,
      minQty: 2,
      location: 'Prateleira A1',
      costPrice: 50,
      markup: 100,
      salePrice: 100,
      supplierId: suppliers[0]?.id || '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item: StockItem) => {
    setEditingItem({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = async (item: StockItem) => {
    if (!confirm(`Excluir a peça ${item.code} - ${item.description}?`)) return;

    const updated = stockItems.filter((i) => i.id !== item.id);
    await saveAppData({ ...data, stockItems: updated }, {
      user: currentUser,
      entity: 'Estoque',
      entityId: item.code,
      action: 'Excluído',
      details: `Excluiu a peça ${item.description}`,
    });
    onRefresh();
  };

  const handleOpenMovement = (item: StockItem) => {
    setMovItem(item);
    setMovQty(1);
    setMovType('Entrada');
    setMovReason('Recebimento / Compra');
    setIsMovModalOpen(true);
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movItem) return;

    let newQty = movItem.qty;
    if (movType === 'Entrada') newQty += movQty;
    else if (movType === 'Saída') newQty = Math.max(0, newQty - movQty);
    else if (movType === 'Ajuste') newQty = movQty;

    const updatedItems = stockItems.map((i) =>
      i.id === movItem.id ? { ...i, qty: newQty, updatedAt: new Date().toISOString() } : i
    );

    const now = new Date().toISOString();
    const newMovement: StockMovement = {
      id: `mov-${Date.now()}`,
      date: now,
      stockItemId: movItem.id,
      stockItemCode: movItem.code,
      stockItemName: movItem.description,
      type: movType,
      reason: movReason,
      qty: movQty,
      unitCost: movItem.costPrice,
      notes: `Movimentação manual por ${currentUser.name}`,
      userName: currentUser.name,
    };

    const updatedMovements = [newMovement, ...(data.stockMovements || [])];

    await saveAppData(
      { ...data, stockItems: updatedItems, stockMovements: updatedMovements },
      {
        user: currentUser,
        entity: 'Estoque',
        entityId: movItem.code,
        action: 'Movimentação',
        details: `${movType} de ${movQty} un na peça ${movItem.description} (${movReason})`,
      }
    );

    setIsMovModalOpen(false);
    setMovItem(null);
    onRefresh();
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem?.code || !editingItem?.description) return alert('Código e Descrição são obrigatórios');

    const cost = editingItem.costPrice || 0;
    const markup = editingItem.markup || 0;
    const computedSale = editingItem.salePrice || cost * (1 + markup / 100);

    const isNew = !editingItem.id;
    const finalItem: StockItem = {
      ...(editingItem as StockItem),
      id: editingItem.id || `stk-${Date.now()}`,
      salePrice: computedSale,
      updatedAt: new Date().toISOString(),
    };

    let updatedList = [...stockItems];
    if (isNew) {
      updatedList.unshift(finalItem);
    } else {
      updatedList = updatedList.map((i) => (i.id === finalItem.id ? finalItem : i));
    }

    await saveAppData({ ...data, stockItems: updatedList }, {
      user: currentUser,
      entity: 'Estoque',
      entityId: finalItem.code,
      action: isNew ? 'Criado' : 'Editado',
      details: `${isNew ? 'Cadastrou' : 'Editou'} a peça ${finalItem.description}`,
    });

    setIsModalOpen(false);
    setEditingItem(null);
    onRefresh();
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#c4c6cd] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#041627] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">inventory_2</span>
            Gestão de Estoque
          </h2>
          <p className="text-xs text-[#44474c]">Total: {stockItems.length} item(ns) cadastrado(s)</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportToCSV('estoque_oficina', stockItems)}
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
            Nova Peça
          </button>
        </div>
      </div>

      {/* Category Tabs & Search */}
      <div className="space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                filterCategory === cat
                  ? 'bg-[#041627] text-white border-[#041627]'
                  : 'bg-white text-[#44474c] border-[#c4c6cd] hover:bg-[#e9e7e9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#74777d]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por SKU/Código, descrição, marca, compatibilidade, prateleira..."
            className="w-full bg-white border border-[#c4c6cd] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-[#006397]"
          />
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white border border-[#c4c6cd] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f5f3f4] text-[#44474c] font-bold border-b border-[#c4c6cd] uppercase text-[11px]">
                <th className="p-3">Código / SKU</th>
                <th className="p-3">Descrição / Marca</th>
                <th className="p-3">Localização</th>
                <th className="p-3 text-center">Estoque Mín. / Qtd</th>
                <th className="p-3 text-right">Custo / Venda</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c6cd]">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const isLow = item.qty <= item.minQty;

                  return (
                    <tr key={item.id} className="hover:bg-[#f5f3f4]/50 transition-colors">
                      <td className="p-3 font-mono font-bold text-[#041627]">{item.code}</td>
                      <td className="p-3">
                        <p className="font-bold text-[#1b1c1d]">{item.description}</p>
                        <p className="text-[11px] text-[#74777d]">
                          {item.brand} • Comp: {item.compatibility || 'Geral'}
                        </p>
                      </td>
                      <td className="p-3 font-mono text-[#006397] font-semibold">{item.location}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`font-mono font-bold px-2 py-1 rounded-full text-xs ${
                            isLow ? 'bg-[#ffdad6] text-[#93000a] animate-pulse' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.qty} un (mín: {item.minQty})
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono">
                        <p className="text-[#74777d]">{formatCurrency(item.costPrice)}</p>
                        <p className="font-bold text-emerald-700">{formatCurrency(item.salePrice)}</p>
                      </td>
                      <td className="p-3 text-right space-x-1">
                        <button
                          onClick={() => handleOpenMovement(item)}
                          className="p-1.5 hover:bg-[#cce5ff] text-[#00476e] rounded-lg transition-colors cursor-pointer"
                          title="Movimentação Manual (+ / -)"
                        >
                          <span className="material-symbols-outlined text-sm">swap_vert</span>
                        </button>
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-1.5 hover:bg-[#e9e7e9] text-[#006397] rounded-lg transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <span className="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1.5 hover:bg-[#ffdad6] text-[#ba1a1a] rounded-lg transition-colors cursor-pointer"
                          title="Excluir"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#74777d]">
                    Nenhuma peça cadastrada no estoque.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit/Create Stock Item Modal */}
      {isModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
              <h3 className="font-bold text-[#041627] text-base">
                {editingItem.id ? 'Editar Peça' : 'Nova Peça no Estoque'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#44474c] hover:bg-[#e9e7e9] p-1 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Código / SKU *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.code || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, code: e.target.value.toUpperCase() })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono uppercase focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Categoria *</label>
                  <select
                    value={editingItem.category || 'Módulos & CIs'}
                    onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  >
                    {categories.filter((c) => c !== 'Todas').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Descrição Completa da Peça *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Regulador de Tensão TLE7209, Capacitor 100uF 50V"
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Marca / Fabricante</label>
                  <input
                    type="text"
                    placeholder="Infineon, Bosch, ST"
                    value={editingItem.brand || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, brand: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Localização na Oficina</label>
                  <input
                    type="text"
                    placeholder="Prateleira A2, Gaveta 05"
                    value={editingItem.location || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Quantidade Inicial</label>
                  <input
                    type="number"
                    min={0}
                    value={editingItem.qty || 0}
                    onChange={(e) => setEditingItem({ ...editingItem, qty: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Estoque Mínimo (Alerta)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingItem.minQty || 0}
                    onChange={(e) => setEditingItem({ ...editingItem, minQty: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono focus:border-[#006397]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-[#f5f3f4] p-3 rounded-xl border border-[#c4c6cd]">
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Preço de Custo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingItem.costPrice || 0}
                    onChange={(e) => {
                      const cost = parseFloat(e.target.value) || 0;
                      const mk = editingItem.markup || 0;
                      setEditingItem({
                        ...editingItem,
                        costPrice: cost,
                        salePrice: cost * (1 + mk / 100),
                      });
                    }}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-2 py-1.5 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Margem (%)</label>
                  <input
                    type="number"
                    value={editingItem.markup || 0}
                    onChange={(e) => {
                      const mk = parseFloat(e.target.value) || 0;
                      const cost = editingItem.costPrice || 0;
                      setEditingItem({
                        ...editingItem,
                        markup: mk,
                        salePrice: cost * (1 + mk / 100),
                      });
                    }}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-2 py-1.5 font-mono focus:border-[#006397]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#44474c] mb-1">Preço Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingItem.salePrice || 0}
                    onChange={(e) => setEditingItem({ ...editingItem, salePrice: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-white border border-[#c4c6cd] rounded-xl px-2 py-1.5 font-mono font-bold text-emerald-700 focus:border-[#006397]"
                  />
                </div>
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
                  Salvar Peça
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Movement Modal */}
      {isMovModalOpen && movItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="font-bold text-[#041627] text-base mb-1">Movimentar Estoque Manualmente</h3>
            <p className="text-xs text-[#74777d] mb-4">
              Item: <strong>{movItem.code}</strong> - {movItem.description} (Atual: {movItem.qty} un)
            </p>

            <form onSubmit={handleSaveMovement} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Tipo de Movimentação</label>
                <select
                  value={movType}
                  onChange={(e) => setMovType(e.target.value as any)}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-bold"
                >
                  <option value="Entrada">Entrada (Adicionar Peças)</option>
                  <option value="Saída">Saída (Remover Peças)</option>
                  <option value="Ajuste">Ajuste Direto de Inventário</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">
                  {movType === 'Ajuste' ? 'Nova Quantidade Absoluta' : 'Quantidade Movimentada'}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={movQty}
                  onChange={(e) => setMovQty(parseInt(e.target.value) || 1)}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 font-mono font-bold text-base"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#44474c] mb-1">Justificativa / Motivo</label>
                <input
                  type="text"
                  required
                  value={movReason}
                  onChange={(e) => setMovReason(e.target.value)}
                  className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#c4c6cd]">
                <button
                  type="button"
                  onClick={() => setIsMovModalOpen(false)}
                  className="px-4 py-2 border border-[#c4c6cd] text-[#44474c] rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#041627] text-white rounded-xl font-bold"
                >
                  Confirmar Movimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
