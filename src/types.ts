export type SyncStatus = 'synced' | 'syncing' | 'offline';

export type UserRole = 'Administrador' | 'Gerente' | 'Técnico' | 'Atendente' | 'ADMINISTRADOR' | 'TÉCNICO' | 'FINANCEIRO';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export interface Client {
  id: string;
  name: string;
  cpfCnpj: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string;
  clientId: string;
  clientName: string;
  brand: string;
  model: string;
  year: string;
  plate: string;
  vin: string;
  engine: string;
  fuel: string;
  km: string;
  color: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentType =
  | 'ECU'
  | 'BCM'
  | 'ABS'
  | 'EBCM'
  | 'TCM'
  | 'PCM'
  | 'Painel'
  | 'Inversor'
  | 'Conversor'
  | 'Placa eletrônica'
  | 'Fonte'
  | 'Controlador'
  | 'Sistema fotovoltaico'
  | 'Conversor de ar-condicionado'
  | 'Outros';

export interface Equipment {
  id: string;
  clientId: string;
  clientName: string;
  type: EquipmentType;
  manufacturer: string;
  model: string;
  serialNumber: string;
  code: string;
  boardCode: string;
  defect: string;
  physicalCondition: string;
  accessories: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type OSStatus =
  | 'Recebido'
  | 'Aguardando diagnóstico'
  | 'Em diagnóstico'
  | 'Orçamento preparado'
  | 'Aguardando aprovação'
  | 'Aprovado'
  | 'Aguardando peças'
  | 'Em reparação'
  | 'Em testes'
  | 'Pronto para entrega'
  | 'Entregue'
  | 'Finalizado'
  | 'Garantia';

export interface OSItem {
  id: string;
  type: 'service' | 'part';
  code: string;
  description: string;
  qty: number;
  unitPrice: number;
  costPrice: number;
  totalPrice: number;
  stockItemId?: string;
}

export interface OSPhoto {
  id: string;
  url: string;
  caption: string;
  createdAt: string;
}

export interface OrderOfService {
  id: string;
  osNumber: string; // OS-000001
  createdAt: string;
  updatedAt: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientWhatsapp: string;
  vehicleId?: string;
  equipmentId?: string;
  targetType: 'vehicle' | 'equipment';
  targetName: string;
  plateOrSerial: string;
  km: string;
  defectReported: string;
  diagnosis: string;
  servicePerformed: string;
  technicianId: string;
  technicianName: string;
  status: OSStatus;
  laborCost: number;
  partsCost: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  paymentMethod: string;
  warrantyDays: number;
  deliveryDate: string;
  notes: string;
  items: OSItem[];
  photos: OSPhoto[];
  historyLogs: AuditLog[];
}

export interface Quote {
  id: string;
  quoteNumber: string;
  createdAt: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientWhatsapp: string;
  vehicleOrEquipment: string;
  defectReported: string;
  items: OSItem[];
  totalServices: number;
  totalParts: number;
  discount: number;
  totalAmount: number;
  status: 'Pendente' | 'Aprovado' | 'Recusado' | 'Convertido OS';
  convertedOsId?: string;
  validUntil: string;
  notes: string;
}

export interface StockItem {
  id: string;
  code: string;
  description: string;
  category: string;
  brand: string;
  compatibility: string;
  manufacturer?: string;
  model?: string;
  supplierId: string;
  supplierName?: string;
  location: string;
  qty: number;
  minQty: number;
  costPrice: number;
  markup?: number;
  salePrice: number;
  photoUrl?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockMovement {
  id: string;
  date: string;
  stockItemId: string;
  stockItemCode: string;
  stockItemName: string;
  type: 'Entrada' | 'Saída' | 'Ajuste';
  reason: string;
  qty: number;
  unitCost: number;
  osId?: string;
  purchaseId?: string;
  notes: string;
  userName: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  tradeName?: string;
  cnpjCpf: string;
  phone: string;
  whatsapp: string;
  email: string;
  salesperson?: string;
  address: string;
  notes?: string;
  createdAt?: string;
}

export interface PurchaseItem {
  id?: string;
  stockItemId?: string;
  description: string;
  qty: number;
  unitCost: number;
  totalCost: number;
}

export interface Purchase {
  id: string;
  purchaseNumber?: string;
  date: string;
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  items: PurchaseItem[];
  totalAmount: number;
  paymentCondition: string;
  paymentStatus?: 'Pago' | 'Pendente' | 'Parcelado';
  dueDate?: string;
  notes?: string;
  createdAt?: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  paymentMethod: string;
  notes?: string;
}

export type PaymentEntry = PaymentRecord;

export interface Receivable {
  id: string;
  osId: string;
  osNumber: string;
  clientId: string;
  clientName: string;
  description: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  dueDate: string;
  status: 'Pendente' | 'Parcial' | 'Pago' | 'Atrasado';
  payments: PaymentRecord[];
  createdAt: string;
}

export interface Payable {
  id: string;
  purchaseId?: string;
  supplierId: string;
  supplierName: string;
  description: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  dueDate: string;
  status: 'Pendente' | 'Parcial' | 'Pago' | 'Vencido';
  payments: PaymentRecord[];
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  paid?: boolean;
  paymentMethod: string;
  notes: string;
  createdAt: string;
}

export interface Investment {
  id: string;
  date: string;
  title?: string;
  description?: string;
  category: string;
  amount: number;
  paymentMethod?: string;
  notes: string;
  createdAt: string;
}

export type AuditLogAction = 'Criado' | 'Editado' | 'Excluído' | 'Duplicado' | 'Status Alterado' | 'Baixa de Titulo' | 'Movimentação' | 'Restaurado' | string;

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  entity: string;
  entityId: string;
  action: AuditLogAction;
  details: string;
  previousValue?: string;
  newValue?: string;
}

export interface WorkshopSettings {
  name: string;
  logoUrl: string;
  cnpj?: string;
  cnpjCpf?: string;
  address: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  phone: string;
  whatsapp: string;
  email: string;
  pixKey?: string;
  warrantyTerm?: string;
  warrantyTerms?: string;
  defaultNotes?: string;
}

export interface AppData {
  users: User[];
  clients: Client[];
  vehicles: Vehicle[];
  equipments: Equipment[];
  ordersOfService: OrderOfService[];
  quotes: Quote[];
  stockItems: StockItem[];
  stockMovements: StockMovement[];
  suppliers: Supplier[];
  purchases: Purchase[];
  receivables: Receivable[];
  payables: Payable[];
  expenses: Expense[];
  investments: Investment[];
  auditLogs: AuditLog[];
  settings: WorkshopSettings;
}
