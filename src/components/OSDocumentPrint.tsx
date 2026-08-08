import React from 'react';
import { OrderOfService, WorkshopSettings } from '../types';
import { formatCurrency, formatDate, formatDateTime } from '../lib/utils';

interface OSDocumentPrintProps {
  os: OrderOfService;
  settings: WorkshopSettings;
  documentType?: 'OS' | 'ORÇAMENTO';
  onClose?: () => void;
}

export const OSDocumentPrint: React.FC<OSDocumentPrintProps> = ({
  os,
  settings,
  documentType = 'OS',
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4 md:p-8 flex flex-col items-center">
      {/* Top action bar (hidden when printed) */}
      <div className="w-full max-w-4xl bg-[#fbf9fa] border border-[#c4c6cd] rounded-xl p-3 mb-4 flex justify-between items-center shadow-lg print:hidden">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#006397]">print</span>
          <h3 className="font-bold text-[#041627] text-sm">
            Impressão de Documento - {documentType} #{os.osNumber}
          </h3>
        </div>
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
            onClick={handlePrint}
            className="px-5 py-1.5 bg-[#041627] text-white hover:bg-[#1a2b3c] rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">print</span>
            IMPRIMIR / PDF
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="w-full max-w-4xl bg-white text-[#1b1c1d] p-8 md:p-12 shadow-2xl rounded-sm font-sans text-xs border border-[#c4c6cd] print:border-none print:shadow-none print:p-0 print:w-full">
        {/* Header Section */}
        <div className="flex justify-between items-start pb-4 border-b-2 border-[#041627] mb-4">
          <div className="flex items-center gap-4">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.name}
                className="w-16 h-16 object-contain"
              />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-[#041627] text-white flex items-center justify-center font-bold text-xl">
                AE
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold text-[#041627] uppercase tracking-wide">
                {settings.name || 'AutoEletrônica Pro'}
              </h1>
              <p className="text-[11px] text-[#44474c]">
                CNPJ/CPF: {settings.cnpjCpf || 'N/A'}
              </p>
              <p className="text-[11px] text-[#44474c]">
                {settings.address}, {settings.number} - {settings.neighborhood} - {settings.city}/{settings.state}
              </p>
              <p className="text-[11px] text-[#44474c]">
                Fone/WhatsApp: {settings.phone} | {settings.email}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 bg-[#041627] text-white font-bold text-sm rounded-sm mb-1 uppercase">
              {documentType === 'ORÇAMENTO' ? 'ORÇAMENTO' : 'COMPROVANTE DE SERVIÇO'}
            </span>
            <p className="text-sm font-mono font-bold text-[#006397]">{os.osNumber}</p>
            <p className="text-[11px] text-[#74777d]">Data: {formatDateTime(os.createdAt)}</p>
          </div>
        </div>

        {/* Client & Equipment Information Box */}
        <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-[#f5f3f4] rounded-sm border border-[#c4c6cd]">
          <div>
            <h3 className="font-bold text-[#041627] text-[11px] uppercase border-b border-[#c4c6cd] pb-1 mb-1">
              DADOS DO CLIENTE
            </h3>
            <p>
              <strong>Nome:</strong> {os.clientName}
            </p>
            <p>
              <strong>Telefone:</strong> {os.clientPhone || 'N/I'} | WhatsApp: {os.clientWhatsapp || 'N/I'}
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#041627] text-[11px] uppercase border-b border-[#c4c6cd] pb-1 mb-1">
              DADOS DO VEÍCULO / EQUIPAMENTO
            </h3>
            <p>
              <strong>Item:</strong> {os.targetName}
            </p>
            <p>
              <strong>Placa / N° Série:</strong> {os.plateOrSerial || 'N/I'}
            </p>
            <p>
              <strong>Quilometragem:</strong> {os.km || 'N/I'} KM
            </p>
          </div>
        </div>

        {/* Defect & Diagnosis */}
        <div className="mb-4 space-y-2">
          <div className="p-2 border border-[#c4c6cd] rounded-sm">
            <span className="font-bold text-[#041627] uppercase">Defeito Informado pelo Cliente: </span>
            <span>{os.defectReported || 'Não especificado'}</span>
          </div>
          {os.diagnosis && (
            <div className="p-2 border border-[#c4c6cd] rounded-sm bg-[#fafafa]">
              <span className="font-bold text-[#041627] uppercase">Diagnóstico Técnico: </span>
              <span>{os.diagnosis}</span>
            </div>
          )}
        </div>

        {/* Itemized Services & Parts Table */}
        <div className="mb-4">
          <h3 className="font-bold text-[#041627] text-xs uppercase mb-1">
            DESCRIÇÃO DOS SERVIÇOS E PEÇAS
          </h3>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#041627] text-white font-bold text-left">
                <th className="p-1.5 border border-[#041627]">Tipo</th>
                <th className="p-1.5 border border-[#041627]">Código/Descritivo</th>
                <th className="p-1.5 border border-[#041627] text-center">Qtd</th>
                <th className="p-1.5 border border-[#041627] text-right">Unitário</th>
                <th className="p-1.5 border border-[#041627] text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {os.items && os.items.length > 0 ? (
                os.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-[#c4c6cd]">
                    <td className="p-1.5 capitalize border-x border-[#c4c6cd]">
                      {item.type === 'service' ? 'Serviço' : 'Peça'}
                    </td>
                    <td className="p-1.5 border-x border-[#c4c6cd]">{item.description}</td>
                    <td className="p-1.5 text-center border-x border-[#c4c6cd]">{item.qty}</td>
                    <td className="p-1.5 text-right font-mono border-x border-[#c4c6cd]">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="p-1.5 text-right font-mono font-semibold border-x border-[#c4c6cd]">
                      {formatCurrency(item.totalPrice)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-[#74777d] border border-[#c4c6cd]">
                    Mão de obra e serviços gerais
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Summary Box */}
        <div className="flex justify-between items-start gap-4 mb-6">
          <div className="w-1/2 p-2 border border-[#c4c6cd] rounded-sm text-[11px] space-y-1">
            <p>
              <strong>Forma de Pagamento:</strong> {os.paymentMethod || 'Dinheiro / PIX / Cartão'}
            </p>
            <p>
              <strong>Valor Pago:</strong>{' '}
              <span className="font-mono font-semibold text-emerald-700">
                {formatCurrency(os.paidAmount)}
              </span>
            </p>
            <p>
              <strong>Saldo Restante:</strong>{' '}
              <span className="font-mono font-semibold text-rose-700">
                {formatCurrency(os.balance)}
              </span>
            </p>
            <p>
              <strong>Prazo de Garantia:</strong> {os.warrantyDays || 90} dias
            </p>
          </div>

          <div className="w-1/2 border border-[#c4c6cd] rounded-sm p-2 text-right space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span>Mão de Obra / Serviços:</span>
              <span>{formatCurrency(os.laborCost)}</span>
            </div>
            <div className="flex justify-between">
              <span>Peças / Componentes:</span>
              <span>{formatCurrency(os.partsCost)}</span>
            </div>
            {os.discount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Desconto:</span>
                <span>- {formatCurrency(os.discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 border-t-2 border-[#041627] font-bold text-sm text-[#041627]">
              <span>TOTAL GERAL:</span>
              <span>{formatCurrency(os.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Warranty Terms & Notes */}
        <div className="mb-8 p-2 border border-[#c4c6cd] rounded-sm text-[10px] text-[#44474c] space-y-1">
          <p className="font-bold text-[#041627] uppercase">TERMOS DE GARANTIA E CONDIÇÕES:</p>
          <p>{settings.warrantyTerms || 'Garantia legal conforme CDC.'}</p>
          {os.notes && <p><strong>Observações:</strong> {os.notes}</p>}
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-6 border-t border-[#c4c6cd] text-center text-[10px]">
          <div>
            <div className="border-b border-[#1b1c1d] mb-1 mx-8"></div>
            <p className="font-bold">{settings.name}</p>
            <p className="text-[#74777d]">Técnico Responsável</p>
          </div>
          <div>
            <div className="border-b border-[#1b1c1d] mb-1 mx-8"></div>
            <p className="font-bold">{os.clientName}</p>
            <p className="text-[#74777d]">Assinatura do Cliente</p>
          </div>
        </div>
      </div>
    </div>
  );
};
