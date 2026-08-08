import React, { useState } from 'react';
import { AppData, OrderOfService, Client, StockItem } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';

interface GlobalSearchModalProps {
  data: AppData;
  onClose: () => void;
  onSelectOS: (osId: string) => void;
  onSelectClient: (clientId: string) => void;
  onSelectStock: (stockId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  data,
  onClose,
  onSelectOS,
  onSelectClient,
  onSelectStock,
}) => {
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const matchedOS = q
    ? data.ordersOfService.filter(
        (os) =>
          os.osNumber.toLowerCase().includes(q) ||
          os.clientName.toLowerCase().includes(q) ||
          os.clientPhone.includes(q) ||
          os.plateOrSerial.toLowerCase().includes(q) ||
          os.targetName.toLowerCase().includes(q) ||
          os.status.toLowerCase().includes(q)
      )
    : [];

  const matchedClients = q
    ? data.clients.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.cpfCnpj.includes(q) ||
          c.phone.includes(q) ||
          c.whatsapp.includes(q)
      )
    : [];

  const matchedStock = q
    ? data.stockItems.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.manufacturer.toLowerCase().includes(q) ||
          s.model.toLowerCase().includes(q)
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-4 md:p-6 w-full max-w-2xl shadow-2xl relative max-h-[80vh] flex flex-col">
        {/* Search Input Bar */}
        <div className="relative mb-4">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#44474c]">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite OS (OS-000001), cliente, placa, CPF, fone ou peça..."
            className="w-full bg-white border border-[#c4c6cd] rounded-xl py-3 pl-11 pr-10 text-sm font-medium focus:outline-none focus:border-[#006397] focus:ring-1 focus:ring-[#006397]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#74777d] hover:text-[#1b1c1d]"
            >
              <span className="material-symbols-outlined text-lg">cancel</span>
            </button>
          )}
        </div>

        {/* Search Results list */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {!q && (
            <div className="text-center py-8 text-[#74777d]">
              <span className="material-symbols-outlined text-4xl mb-2 text-[#c4c6cd]">
                youtube_searched_for
              </span>
              <p className="text-sm">Busca unificada em toda a oficina.</p>
              <p className="text-xs text-[#74777d] mt-1">
                Exemplos: "OS-000001", "ABC1D23", "João", "Módulo ECU", "1199999"
              </p>
            </div>
          )}

          {q && !matchedOS.length && !matchedClients.length && !matchedStock.length && (
            <div className="text-center py-8 text-[#74777d]">
              <p className="text-sm font-medium">Nenhum resultado encontrado para "{query}"</p>
            </div>
          )}

          {/* OS Results */}
          {matchedOS.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-[#006397] uppercase tracking-wider mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">build</span>
                Ordens de Serviço ({matchedOS.length})
              </h4>
              <div className="space-y-2">
                {matchedOS.map((os) => (
                  <div
                    key={os.id}
                    onClick={() => {
                      onSelectOS(os.id);
                      onClose();
                    }}
                    className="p-3 bg-white border border-[#c4c6cd] rounded-xl hover:border-[#006397] hover:shadow-xs transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#041627] text-sm">{os.osNumber}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[#e9e7e9] text-[#1b1c1d] font-semibold">
                          {os.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#44474c] mt-1">
                        <strong>{os.clientName}</strong> • {os.targetName} ({os.plateOrSerial})
                      </p>
                    </div>
                    <span className="font-mono font-bold text-sm text-[#006397]">
                      {formatCurrency(os.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Client Results */}
          {matchedClients.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-[#006397] uppercase tracking-wider mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">person</span>
                Clientes ({matchedClients.length})
              </h4>
              <div className="space-y-2">
                {matchedClients.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      onSelectClient(c.id);
                      onClose();
                    }}
                    className="p-3 bg-white border border-[#c4c6cd] rounded-xl hover:border-[#006397] hover:shadow-xs transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#041627]">{c.name}</p>
                      <p className="text-xs text-[#74777d]">
                        CPF/CNPJ: {c.cpfCnpj || 'N/I'} • Fone: {c.phone || c.whatsapp || 'N/I'}
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-[#74777d]">chevron_right</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stock Results */}
          {matchedStock.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-[#006397] uppercase tracking-wider mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">inventory_2</span>
                Estoque & Peças ({matchedStock.length})
              </h4>
              <div className="space-y-2">
                {matchedStock.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      onSelectStock(s.id);
                      onClose();
                    }}
                    className="p-3 bg-white border border-[#c4c6cd] rounded-xl hover:border-[#006397] hover:shadow-xs transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#006397]">{s.code}</span>
                        <span className="text-xs font-medium text-[#1b1c1d]">{s.description}</span>
                      </div>
                      <p className="text-xs text-[#74777d] mt-0.5">
                        Qtd: {s.qty} • Categoria: {s.category}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-sm text-[#10b981]">
                      {formatCurrency(s.salePrice)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[#c4c6cd] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#e9e7e9] text-[#1b1c1d] rounded-xl text-xs font-semibold hover:bg-[#dbd9db] cursor-pointer"
          >
            Fechar (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
