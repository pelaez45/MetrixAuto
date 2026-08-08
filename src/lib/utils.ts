import { OrderOfService, Quote, WorkshopSettings } from '../types';

export function formatCurrency(value: number): string {
  if (isNaN(value) || value === null || value === undefined) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('pt-BR').format(d);
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return `${new Intl.DateTimeFormat('pt-BR').format(d)} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return dateString;
  }
}

export function cleanPhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function generateWhatsappLink(
  phone: string,
  message: string
): string {
  const clean = cleanPhone(phone);
  const encoded = encodeURIComponent(message);
  if (clean) {
    const fullPhone = clean.startsWith('55') ? clean : `55${clean}`;
    return `https://wa.me/${fullPhone}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildOSWhatsappMessage(os: OrderOfService, settings: WorkshopSettings): string {
  return `*${settings.name}*
📋 *Ordem de Serviço: ${os.osNumber}*
👤 Cliente: ${os.clientName}
🚗 Equipamento/Veículo: ${os.targetName} (${os.plateOrSerial})
📊 Status: ${os.status}
🛠 Defeito: ${os.defectReported || 'Não informado'}
💰 Total: ${formatCurrency(os.totalAmount)}
💳 Saldo: ${formatCurrency(os.balance)}

Entre em contato para mais detalhes ou dúvidas.`;
}

export function buildQuoteWhatsappMessage(quote: Quote, settings: WorkshopSettings): string {
  return `*${settings.name}*
📄 *Orçamento: ${quote.quoteNumber}*
👤 Cliente: ${quote.clientName}
🚗 Ref: ${quote.vehicleOrEquipment}
💰 Total Estimado: ${formatCurrency(quote.totalAmount)}
📅 Válido até: ${formatDate(quote.validUntil)}

Responda esta mensagem para aprovar o orçamento ou tirar dúvidas.`;
}

export function exportToCSV(filename: string, rows: object[]) {
  if (!rows || !rows.length) return;
  const separator = ';';
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    '\n' +
    rows
      .map((row) => {
        return keys
          .map((k) => {
            let cell = (row as any)[k] ?? '';
            if (typeof cell === 'string') {
              cell = `"${cell.replace(/"/g, '""')}"`;
            }
            return cell;
          })
          .join(separator);
      })
      .join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
