export type CurrencyCode = 'MXN' | 'USD' | 'EUR';
export type ThemeMode = 'light' | 'dark';
export type CategoryId =
  | 'sueteres'
  | 'sudaderas'
  | 'cojines'
  | 'pijamas'
  | 'vestidos'
  | 'blusas'
  | 'jeans'
  | 'playeras'
  | 'chamarras'
  | 'calzado'
  | 'accesorios';

export type ExpenseCategory =
  | 'Renta y Local'
  | 'Servicios'
  | 'Publicidad'
  | 'Empaque e Insumos'
  | 'Envíos y Transporte'
  | 'Sueldos'
  | 'Otros';

export type ExpenseType = 'Fijo' | 'Variable';
export type PaymentMethod = 'Transferencia' | 'Depósito' | 'Efectivo' | 'Tarjeta';
export type OrderPaymentMethod = 'Transferencia' | 'Depósito' | 'Efectivo';
export type ContactChannel = 'WhatsApp' | 'Facebook' | 'Físico';
export type DeliveryType = 'Recoge en tienda' | 'Envío a domicilio';
export type AppTab = 'orders' | 'inventory' | 'accounting' | 'tools';
export type AccountingSubTab = 'resumen' | 'movimientos' | 'gastos' | 'simulador';
export type ToolsSubTab = 'cvu' | 'consejos';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
}

export interface Lot {
  id: string;
  name: string;
  category: CategoryId;
  date: string;
  totalPieces: number;
  soldPieces: number;
  lotCost: number;
  extraCosts: number;
  salePrice: number;
  barcode: string;
}

export interface EnrichedLot extends Lot {
  remainingPieces: number;
  totalInvestment: number;
  unitCost: number;
  profitPerPiece: number;
  roiPerPiece: number;
  revenueSoFar: number;
  grossProfitSoFar: number;
  piecesToRecoverLot: number | null;
  piecesLeftToRecover: number | null;
  soldPct: number;
}

export interface SaleRecord {
  id: string;
  date: string;
  lotId: string;
  lotName: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  paymentMethod: PaymentMethod;
  notes: string;
  orderId?: string;
}

export interface OrderItem {
  id: string;
  lotId?: string;
  quantity: number;
  description: string;
  unitPrice: number;
  unitCost: number;
}

export interface OrderRecord {
  id: string;
  folio: string;
  date: string;
  customerName: string;
  phone: string;
  contactChannel: ContactChannel;
  items: OrderItem[];
  deliveryType: DeliveryType;
  paymentMethod: OrderPaymentMethod;
  subtotal: number;
  shipping: number;
  total: number;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  name: string;
  category: ExpenseCategory;
  type: ExpenseType;
  amount: number;
}

export interface SuggestionItem {
  id: string;
  title: string;
  category: string;
  notes: string;
  votes: number;
  done: boolean;
}

export interface CvuInputs {
  useRealData: boolean;
  price: number;
  variableCost: number;
  fixedCosts: number;
  currentVolume: number;
  targetProfit: number;
  taxRate: number;
}

export interface CvuResult {
  price: number;
  variableCost: number;
  fixedCosts: number;
  currentVolume: number;
  targetProfit: number;
  taxRate: number;
  mcUnit: number;
  mcRatio: number;
  mcPct: number;
  isViable: boolean;
  totalSales: number;
  totalVariableCosts: number;
  totalContributionMargin: number;
  totalCosts: number;
  operatingProfit: number;
  netProfitAfterTax: number;
  breakEvenExact: number | null;
  breakEvenUnits: number | null;
  breakEvenSales: number | null;
  safetyMarginUnits: number | null;
  safetyMarginExactUnits: number | null;
  safetyMarginSales: number | null;
  safetyMarginPct: number | null;
  requiredOperatingProfit: number;
  goalUnits: number | null;
  goalSales: number | null;
  goalDailyUnits: number | null;
  unitsLeftForGoal: number | null;
  gao: number | null;
}

export interface CvuInterpretationCard {
  iconKey: 'wrench' | 'trend-down' | 'tag' | 'scale' | 'shield' | 'alert' | 'target';
  badge: string;
  tone: 'rose' | 'amber' | 'emerald' | 'fuchsia' | 'purple';
  title: string;
  body: string;
}

export interface CvuInterpretation {
  statusLabel: string;
  statusTone: 'rose' | 'amber' | 'emerald';
  bannerTone: 'rose' | 'amber' | 'emerald';
  bannerText: string;
  cards: CvuInterpretationCard[];
}

export interface CvuScenario {
  key: 'price' | 'varCost' | 'fixed' | 'volume';
  label: string;
  desc: string;
  next: CvuInputs;
  res: CvuResult;
  delta: number;
  isBest: boolean;
}

export interface AppSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
  targetMonthlyProfit: number;
  activeMonth: string;
}

export interface AppMeta {
  revision: number;
  updatedAt: string;
}

export interface AppState {
  settings: AppSettings;
  lots: Lot[];
  orders: OrderRecord[];
  sales: SaleRecord[];
  monthlyExpenses: ExpenseRecord[];
  suggestions: SuggestionItem[];
  cvu: CvuInputs;
  meta: AppMeta;
}

export interface MonthlySummary {
  enrichedLots: EnrichedLot[];
  totalExpenses: number;
  totalPiecesSold: number;
  totalPiecesAvailable: number;
  totalRevenue: number;
  totalGrossProfit: number;
  netMonthlyProfit: number;
  avgProfitPerPiece: number;
  avgRoiPerPiece: number;
  breakEvenPieces: number;
  piecesRemainingToBreakEven: number;
  goalPieces: number;
  dailyGoalPieces: number;
  breakEvenProgressPct: number;
  inventoryValueAtCost: number;
  inventoryValueAtSale: number;
}

export interface AccountingSummary {
  availableMonths: string[];
  filteredSales: SaleRecord[];
  filteredExpenses: ExpenseRecord[];
  salesCount: number;
  unitsLogged: number;
  salesRevenue: number;
  salesCogs: number;
  salesGrossProfit: number;
  byPaymentMethod: Record<PaymentMethod, number>;
  expensesTotal: number;
  expensesByCategory: Record<string, number>;
  fixedExpenses: number;
  variableExpenses: number;
  netCashFlow: number;
}

export interface AutoSuggestion {
  iconKey: 'target' | 'rocket' | 'star' | 'alert' | 'camera';
  tone: 'amber' | 'emerald' | 'rose' | 'purple';
  title: string;
  body: string;
}

export interface SheetsConfig {
  scriptUrl: string;
  token: string;
  connected: boolean;
  lastSyncedAt: string | null;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'pending' | 'error';

export interface SyncConflictInfo {
  sheetName: string;
  revision: number;
}

export interface SyncState {
  scriptUrl: string;
  token: string;
  connected: boolean;
  lastSyncedAt: string | null;
  status: SyncStatus;
  errorMessage: string;
  dirty: boolean;
  pendingChoice: SyncConflictInfo | null;
}

export interface PingResponse {
  ok: boolean;
  sheetName?: string;
  revision?: number;
  updatedAt?: string | null;
  hasData?: boolean;
  error?: string;
}

export interface PullResponse {
  ok: boolean;
  revision?: number;
  updatedAt?: string;
  data?: unknown;
  error?: string;
}

export interface PushResponse {
  ok: boolean;
  revision?: number;
  updatedAt?: string;
  error?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
