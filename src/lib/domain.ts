import { deterministicBarcodeFromId, normalizeBarcodeText } from './barcode.ts';
import type {
  AccountingSummary,
  AppState,
  AutoSuggestion,
  CategoryId,
  CategoryMeta,
  ContactChannel,
  CurrencyCode,
  CvuInputs,
  CvuInterpretation,
  CvuInterpretationCard,
  CvuResult,
  CvuScenario,
  DeliveryType,
  EnrichedLot,
  ExpenseCategory,
  ExpenseRecord,
  Lot,
  MonthlySummary,
  OrderItem,
  OrderPaymentMethod,
  OrderRecord,
  PaymentMethod,
  SaleRecord,
  SuggestionItem,
  ThemeMode,
} from '../types/modas-reyna';

export const STORAGE_KEY = 'modas_reyna_v1_state';
export const LEGACY_STORAGE_KEY = 'modacontrol_v3_friendly_state';
export const SSR_REFERENCE_DATE = '2026-12-08';

export const CATEGORIES: readonly CategoryMeta[] = [
  { id: 'sueteres', label: 'Suéteres', color: '#EC4899' },
  { id: 'sudaderas', label: 'Sudaderas', color: '#A855F7' },
  { id: 'cojines', label: 'Cojines', color: '#D946EF' },
  { id: 'pijamas', label: 'Pijamas', color: '#7E22CE' },
  { id: 'vestidos', label: 'Vestidos', color: '#DB2777' },
  { id: 'blusas', label: 'Blusas', color: '#9333EA' },
  { id: 'jeans', label: 'Jeans', color: '#8B5CF6' },
  { id: 'playeras', label: 'Playeras', color: '#C026D3' },
  { id: 'chamarras', label: 'Chamarras', color: '#A21CAF' },
  { id: 'calzado', label: 'Calzado', color: '#E879F9' },
  { id: 'accesorios', label: 'Accesorios', color: '#6B21A8' },
];

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'Renta y Local',
  'Servicios',
  'Publicidad',
  'Empaque e Insumos',
  'Envíos y Transporte',
  'Sueldos',
  'Otros',
];

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Transferencia',
  'Depósito',
  'Efectivo',
  'Tarjeta',
];

export const ORDER_PAYMENT_METHODS: readonly OrderPaymentMethod[] = [
  'Transferencia',
  'Depósito',
  'Efectivo',
];

const EMOJI_TO_CATEGORY: Record<string, CategoryId> = {
  '👗': 'vestidos',
  '👚': 'blusas',
  '👖': 'jeans',
  '👕': 'playeras',
  '🧥': 'chamarras',
  '👟': 'calzado',
  '👜': 'accesorios',
};

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentMonthIso(): string {
  return todayIso().slice(0, 7);
}

export function buildDefaultState(refDate = todayIso()): AppState {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(refDate) ? refDate : SSR_REFERENCE_DATE;
  const month = safeDate.slice(0, 7);

  return {
    settings: {
      currency: 'MXN',
      theme: 'light',
      targetMonthlyProfit: 10000,
      activeMonth: month,
    },
    lots: [
      {
        id: 'lot-1',
        name: 'Blusas de Lino Casual',
        category: 'blusas',
        date: `${month}-02`,
        totalPieces: 30,
        soldPieces: 22,
        lotCost: 4200,
        extraCosts: 300,
        salePrice: 290,
        barcode: deterministicBarcodeFromId('lot-1'),
      },
      {
        id: 'lot-2',
        name: 'Jeans Mom Fit Mezclilla',
        category: 'jeans',
        date: `${month}-03`,
        totalPieces: 24,
        soldPieces: 18,
        lotCost: 4560,
        extraCosts: 360,
        salePrice: 390,
        barcode: deterministicBarcodeFromId('lot-2'),
      },
      {
        id: 'lot-3',
        name: 'Vestidos Midi Estampados',
        category: 'vestidos',
        date: `${month}-05`,
        totalPieces: 18,
        soldPieces: 11,
        lotCost: 3420,
        extraCosts: 270,
        salePrice: 430,
        barcode: deterministicBarcodeFromId('lot-3'),
      },
      {
        id: 'lot-4',
        name: 'Playeras Oversize Algodón',
        category: 'playeras',
        date: `${month}-06`,
        totalPieces: 35,
        soldPieces: 19,
        lotCost: 3500,
        extraCosts: 350,
        salePrice: 210,
        barcode: deterministicBarcodeFromId('lot-4'),
      },
    ],
    orders: [],
    sales: [
      {
        id: 'sale-1',
        date: `${month}-04`,
        lotId: 'lot-1',
        lotName: 'Blusas de Lino Casual',
        quantity: 12,
        unitPrice: 290,
        unitCost: 150,
        paymentMethod: 'Efectivo',
        notes: 'Venta apertura de temporada',
      },
      {
        id: 'sale-2',
        date: `${month}-06`,
        lotId: 'lot-1',
        lotName: 'Blusas de Lino Casual',
        quantity: 10,
        unitPrice: 290,
        unitCost: 150,
        paymentMethod: 'Transferencia',
        notes: 'Pedidos por WhatsApp',
      },
      {
        id: 'sale-3',
        date: `${month}-07`,
        lotId: 'lot-2',
        lotName: 'Jeans Mom Fit Mezclilla',
        quantity: 18,
        unitPrice: 390,
        unitCost: 205,
        paymentMethod: 'Tarjeta',
        notes: 'Fin de semana boutique',
      },
      {
        id: 'sale-4',
        date: safeDate,
        lotId: 'lot-3',
        lotName: 'Vestidos Midi Estampados',
        quantity: 11,
        unitPrice: 430,
        unitCost: 205,
        paymentMethod: 'Transferencia',
        notes: 'Transmisión en vivo',
      },
      {
        id: 'sale-5',
        date: safeDate,
        lotId: 'lot-4',
        lotName: 'Playeras Oversize Algodón',
        quantity: 19,
        unitPrice: 210,
        unitCost: 110,
        paymentMethod: 'Efectivo',
        notes: 'Venta en mostrador',
      },
    ],
    monthlyExpenses: [
      {
        id: 'exp-1',
        date: `${month}-01`,
        name: 'Renta del local / punto de venta',
        category: 'Renta y Local',
        type: 'Fijo',
        amount: 5500,
      },
      {
        id: 'exp-2',
        date: `${month}-02`,
        name: 'Luz, internet y teléfono',
        category: 'Servicios',
        type: 'Fijo',
        amount: 1100,
      },
      {
        id: 'exp-3',
        date: `${month}-03`,
        name: 'Publicidad en Instagram y Facebook',
        category: 'Publicidad',
        type: 'Fijo',
        amount: 1800,
      },
      {
        id: 'exp-4',
        date: `${month}-04`,
        name: 'Bolsas, ganchos y etiquetas',
        category: 'Empaque e Insumos',
        type: 'Variable',
        amount: 900,
      },
      {
        id: 'exp-5',
        date: `${month}-05`,
        name: 'Apoyo en entregas / gasolina',
        category: 'Envíos y Transporte',
        type: 'Variable',
        amount: 1500,
      },
    ],
    suggestions: [
      {
        id: 'sug-1',
        title: 'Armar combo de 2 Playeras Oversize con $30 de ahorro',
        category: 'Ventas y Promos',
        notes: 'Aumenta el ticket promedio sin bajar demasiado el margen por pieza.',
        votes: 5,
        done: false,
      },
      {
        id: 'sug-2',
        title: 'Hacer Live corto de 15 min los viernes mostrando los vestidos',
        category: 'Redes Sociales',
        notes: 'Los vestidos tienen el margen por pieza más alto y cubren rápido la renta.',
        votes: 4,
        done: false,
      },
    ],
    cvu: {
      useRealData: true,
      price: 315,
      variableCost: 162,
      fixedCosts: 10800,
      currentVolume: 70,
      targetProfit: 10000,
      taxRate: 0,
    },
    meta: {
      revision: 1,
      updatedAt: `${safeDate}T00:00:00.000Z`,
    },
  };
}

function sanitizeDate(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeCategory(val: unknown): CategoryId {
  if (typeof val === 'string') {
    if (EMOJI_TO_CATEGORY[val]) return EMOJI_TO_CATEGORY[val];
    const lower = val.trim().toLowerCase();
    const match = CATEGORIES.find((c) => c.id === lower);
    if (match) return match.id;
  }
  return 'vestidos';
}

function sanitizeLot(raw: unknown, index: number): Lot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id || `lot-${Date.now()}-${index}`);
  const totalPieces = Math.max(1, Math.round(Number(r.totalPieces) || 1));
  const soldPieces = Math.min(totalPieces, Math.max(0, Math.round(Number(r.soldPieces) || 0)));
  const rawBarcode = typeof r.barcode === 'string' ? r.barcode.trim() : '';
  const barcode = rawBarcode
    ? normalizeBarcodeText(rawBarcode).slice(0, 32)
    : deterministicBarcodeFromId(id);

  return {
    id,
    name: String(r.name || 'Lote sin nombre').trim().slice(0, 120),
    category: sanitizeCategory(r.category ?? r.emoji),
    date: sanitizeDate(r.date, todayIso()),
    totalPieces,
    soldPieces,
    lotCost: Math.max(0, Number(r.lotCost) || 0),
    extraCosts: Math.max(0, Number(r.extraCosts) || 0),
    salePrice: Math.max(0, Number(r.salePrice) || 0),
    barcode,
  };
}

function sanitizeSale(raw: unknown, index: number): SaleRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const quantity = Math.max(1, Math.round(Number(r.quantity) || 1));
  const unitPrice = Math.max(0, Number(r.unitPrice) || 0);
  const unitCost = Math.max(0, Number(r.unitCost) || 0);
  const rawPm = String(r.paymentMethod || 'Efectivo') as PaymentMethod;
  const paymentMethod: PaymentMethod = PAYMENT_METHODS.includes(rawPm) ? rawPm : 'Efectivo';

  return {
    id: String(r.id || `sale-${Date.now()}-${index}`),
    date: sanitizeDate(r.date, todayIso()),
    lotId: String(r.lotId || ''),
    lotName: String(r.lotName || 'Prenda').trim().slice(0, 120),
    quantity,
    unitPrice,
    unitCost,
    paymentMethod,
    notes: String(r.notes || '').trim().slice(0, 240),
    ...(r.orderId ? { orderId: String(r.orderId) } : {}),
  };
}

function sanitizeOrderItem(raw: unknown, index: number): OrderItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const description = String(r.description || '').trim().slice(0, 140);
  if (!description) return null;
  return {
    id: String(r.id || `item-${Date.now()}-${index}`),
    ...(r.lotId ? { lotId: String(r.lotId) } : {}),
    quantity: Math.max(1, Math.round(Number(r.quantity) || 1)),
    description,
    unitPrice: Math.max(0, Number(r.unitPrice) || 0),
    unitCost: Math.max(0, Number(r.unitCost) || 0),
  };
}

function sanitizeOrder(raw: unknown, index: number): OrderRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const items = Array.isArray(r.items)
    ? r.items.map(sanitizeOrderItem).filter((item): item is OrderItem => item !== null)
    : [];
  const subtotal =
    items.length > 0
      ? items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0)
      : Math.max(0, Number(r.subtotal) || 0);
  const shipping = Math.max(0, Number(r.shipping) || 0);
  const total = subtotal + shipping;
  const rawChannel = String(r.contactChannel || '').trim().toLowerCase();
  const contactChannel: ContactChannel =
    rawChannel === 'whatsapp'
      ? 'WhatsApp'
      : rawChannel === 'facebook' || rawChannel === 'fb'
      ? 'Facebook'
      : 'Físico';
  const deliveryType: DeliveryType =
    r.deliveryType === 'Envío a domicilio' ? 'Envío a domicilio' : 'Recoge en tienda';
  const rawPm = String(r.paymentMethod || 'Efectivo') as OrderPaymentMethod;
  const paymentMethod: OrderPaymentMethod = ORDER_PAYMENT_METHODS.includes(rawPm)
    ? rawPm
    : 'Efectivo';

  return {
    id: String(r.id || `order-${Date.now()}-${index}`),
    folio: String(r.folio || String(index + 1).padStart(4, '0')).trim().slice(0, 20),
    date: sanitizeDate(r.date, todayIso()),
    customerName: String(r.customerName || 'Cliente mostrador').trim().slice(0, 120),
    phone: String(r.phone || '').trim().slice(0, 30),
    contactChannel,
    items,
    deliveryType,
    paymentMethod,
    subtotal,
    shipping,
    total,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
  };
}

function sanitizeExpense(raw: unknown, index: number): ExpenseRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const rawCat = String(r.category || 'Otros') as ExpenseCategory;
  const category: ExpenseCategory = EXPENSE_CATEGORIES.includes(rawCat) ? rawCat : 'Otros';
  const type = r.type === 'Variable' ? 'Variable' : 'Fijo';
  return {
    id: String(r.id || `exp-${Date.now()}-${index}`),
    date: sanitizeDate(r.date, todayIso()),
    name: String(r.name || 'Gasto').trim().slice(0, 120),
    category,
    type,
    amount: Math.max(0, Number(r.amount) || 0),
  };
}

function sanitizeSuggestion(raw: unknown, index: number): SuggestionItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return {
    id: String(r.id || `sug-${Date.now()}-${index}`),
    title: String(r.title || 'Idea').trim().slice(0, 160),
    category: String(r.category || 'Ventas y Promos').trim().slice(0, 60),
    notes: String(r.notes || '').trim().slice(0, 300),
    votes: Math.max(0, Math.round(Number(r.votes) || 1)),
    done: Boolean(r.done),
  };
}

export function sanitizeState(raw: unknown): AppState {
  const def = buildDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const r = raw as Record<string, unknown>;
  const rawSettings =
    r.settings && typeof r.settings === 'object' ? (r.settings as Record<string, unknown>) : {};

  const currency: CurrencyCode = 'MXN';

  const rawTheme = (rawSettings.theme ?? r.theme) as ThemeMode;
  const theme: ThemeMode = ['light', 'dark'].includes(rawTheme) ? rawTheme : def.settings.theme;

  const rawTarget = rawSettings.targetMonthlyProfit ?? r.targetMonthlyProfit;
  const targetMonthlyProfit = Math.max(
    0,
    Number(rawTarget !== undefined ? rawTarget : def.settings.targetMonthlyProfit) || 0
  );

  const rawMonth = rawSettings.activeMonth;
  const activeMonth =
    rawMonth === 'all' || (typeof rawMonth === 'string' && /^\d{4}-\d{2}$/.test(rawMonth))
      ? rawMonth
      : def.settings.activeMonth;

  const lots = Array.isArray(r.lots)
    ? r.lots.map(sanitizeLot).filter((item): item is Lot => item !== null)
    : def.lots;

  const orders = Array.isArray(r.orders)
    ? r.orders.map(sanitizeOrder).filter((item): item is OrderRecord => item !== null)
    : def.orders;

  let sales: SaleRecord[];
  if (Array.isArray(r.sales)) {
    sales = r.sales.map(sanitizeSale).filter((item): item is SaleRecord => item !== null);
  } else if (Array.isArray(r.lots)) {
    const today = todayIso();
    sales = lots
      .filter((l) => l.soldPieces > 0)
      .map((l, idx) => {
        const unitCost = (l.lotCost + l.extraCosts) / l.totalPieces;
        return {
          id: `sale-mig-${idx + 1}`,
          date: l.date || today,
          lotId: l.id,
          lotName: l.name,
          quantity: l.soldPieces,
          unitPrice: l.salePrice,
          unitCost: Math.round(unitCost * 100) / 100,
          paymentMethod: 'Efectivo',
          notes: 'Migrado del control inicial',
        };
      });
  } else {
    sales = def.sales;
  }

  const monthlyExpenses = Array.isArray(r.monthlyExpenses)
    ? r.monthlyExpenses.map(sanitizeExpense).filter((item): item is ExpenseRecord => item !== null)
    : def.monthlyExpenses;

  const suggestions = Array.isArray(r.suggestions)
    ? r.suggestions.map(sanitizeSuggestion).filter((item): item is SuggestionItem => item !== null)
    : def.suggestions;

  const rawCvu = r.cvu && typeof r.cvu === 'object' ? (r.cvu as Record<string, unknown>) : {};
  const cvu: CvuInputs = {
    useRealData: rawCvu.useRealData !== undefined ? Boolean(rawCvu.useRealData) : true,
    price: Math.max(0, Number(rawCvu.price ?? def.cvu.price) || 0),
    variableCost: Math.max(0, Number(rawCvu.variableCost ?? def.cvu.variableCost) || 0),
    fixedCosts: Math.max(0, Number(rawCvu.fixedCosts ?? def.cvu.fixedCosts) || 0),
    currentVolume: Math.max(0, Math.round(Number(rawCvu.currentVolume ?? def.cvu.currentVolume) || 0)),
    targetProfit: Math.max(0, Number(rawCvu.targetProfit ?? targetMonthlyProfit) || 0),
    taxRate: Math.min(60, Math.max(0, Number(rawCvu.taxRate ?? 0) || 0)),
  };

  const rawMeta = r.meta && typeof r.meta === 'object' ? (r.meta as Record<string, unknown>) : {};
  const meta = {
    revision: Math.max(1, Math.round(Number(rawMeta.revision) || 1)),
    updatedAt:
      typeof rawMeta.updatedAt === 'string' ? rawMeta.updatedAt : new Date().toISOString(),
  };

  return {
    settings: { currency, theme, targetMonthlyProfit, activeMonth },
    lots,
    orders,
    sales,
    monthlyExpenses,
    suggestions,
    cvu,
    meta,
  };
}

export function loadLocalState(): AppState {
  if (typeof window === 'undefined') return buildDefaultState(SSR_REFERENCE_DATE);
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      return sanitizeState(JSON.parse(currentRaw));
    }
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const migrated = sanitizeState(JSON.parse(legacyRaw));
      saveLocalState(migrated);
      return migrated;
    }
    return buildDefaultState(todayIso());
  } catch (err) {
    console.error('Error al cargar estado local:', err);
    return buildDefaultState(todayIso());
  }
}

export function saveLocalState(state: AppState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Error al guardar estado local:', err);
    return false;
  }
}

export function formatCurrency(value: number, _currency: CurrencyCode = 'MXN'): string {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('es-MX', {
    minimumFractionDigits: 0,
    maximumFractionDigits: abs < 100 && num % 1 !== 0 ? 2 : 0,
  });
  return `${num < 0 ? '-' : ''}$${formatted}`;
}

export function enrichLot(lot: Lot): EnrichedLot {
  const totalPieces = Math.max(1, Math.round(Number(lot.totalPieces) || 1));
  const soldPieces = Math.min(totalPieces, Math.max(0, Math.round(Number(lot.soldPieces) || 0)));
  const remainingPieces = totalPieces - soldPieces;
  const lotCost = Math.max(0, Number(lot.lotCost) || 0);
  const extraCosts = Math.max(0, Number(lot.extraCosts) || 0);
  const totalInvestment = lotCost + extraCosts;
  const salePrice = Math.max(0, Number(lot.salePrice) || 0);

  const unitCost = totalInvestment / totalPieces;
  const profitPerPiece = salePrice - unitCost;
  const roiPerPiece = unitCost > 0 ? (profitPerPiece / unitCost) * 100 : 0;

  const revenueSoFar = soldPieces * salePrice;
  const grossProfitSoFar = soldPieces * profitPerPiece;
  const piecesToRecoverLot = salePrice > 0 ? Math.ceil(totalInvestment / salePrice) : null;
  const piecesLeftToRecover =
    piecesToRecoverLot !== null ? Math.max(0, piecesToRecoverLot - soldPieces) : null;
  const soldPct = (soldPieces / totalPieces) * 100;

  return {
    ...lot,
    totalPieces,
    soldPieces,
    remainingPieces,
    lotCost,
    extraCosts,
    totalInvestment,
    salePrice,
    unitCost,
    profitPerPiece,
    roiPerPiece,
    revenueSoFar,
    grossProfitSoFar,
    piecesToRecoverLot,
    piecesLeftToRecover,
    soldPct,
  };
}

export function calcMonthlySummary(state: AppState): MonthlySummary {
  const enrichedLots = (state.lots || []).map(enrichLot);
  const totalExpenses = (state.monthlyExpenses || []).reduce(
    (sum, e) => sum + Math.max(0, Number(e.amount) || 0),
    0
  );
  const totalPiecesSold = enrichedLots.reduce((sum, l) => sum + l.soldPieces, 0);
  const totalPiecesAvailable = enrichedLots.reduce((sum, l) => sum + l.totalPieces, 0);
  const totalRevenue = enrichedLots.reduce((sum, l) => sum + l.revenueSoFar, 0);
  const totalGrossProfit = enrichedLots.reduce((sum, l) => sum + l.grossProfitSoFar, 0);
  const netMonthlyProfit = totalGrossProfit - totalExpenses;

  const inventoryValueAtCost = enrichedLots.reduce(
    (sum, l) => sum + l.remainingPieces * l.unitCost,
    0
  );
  const inventoryValueAtSale = enrichedLots.reduce(
    (sum, l) => sum + l.remainingPieces * l.salePrice,
    0
  );

  let avgProfitPerPiece = 0;
  let avgRoiPerPiece = 0;

  if (totalPiecesSold > 0) {
    const soldCost = enrichedLots.reduce((sum, l) => sum + l.soldPieces * l.unitCost, 0);
    avgProfitPerPiece = totalGrossProfit / totalPiecesSold;
    avgRoiPerPiece = soldCost > 0 ? (totalGrossProfit / soldCost) * 100 : 0;
  } else if (totalPiecesAvailable > 0) {
    const potProfit = enrichedLots.reduce((sum, l) => sum + l.totalPieces * l.profitPerPiece, 0);
    const potCost = enrichedLots.reduce((sum, l) => sum + l.totalInvestment, 0);
    avgProfitPerPiece = potProfit / totalPiecesAvailable;
    avgRoiPerPiece = potCost > 0 ? (potProfit / potCost) * 100 : 0;
  }

  const breakEvenPieces = avgProfitPerPiece > 0 ? Math.ceil(totalExpenses / avgProfitPerPiece) : 0;
  const piecesRemainingToBreakEven = Math.max(0, breakEvenPieces - totalPiecesSold);
  const targetProfit = Math.max(0, Number(state.settings?.targetMonthlyProfit) || 0);
  const goalPieces =
    avgProfitPerPiece > 0 ? Math.ceil((totalExpenses + targetProfit) / avgProfitPerPiece) : 0;
  const dailyGoalPieces = goalPieces / 26;
  const breakEvenProgressPct =
    breakEvenPieces > 0
      ? Math.min(100, (totalPiecesSold / breakEvenPieces) * 100)
      : totalPiecesSold > 0
      ? 100
      : 0;

  return {
    enrichedLots,
    totalExpenses,
    totalPiecesSold,
    totalPiecesAvailable,
    totalRevenue,
    totalGrossProfit,
    netMonthlyProfit,
    avgProfitPerPiece,
    avgRoiPerPiece,
    breakEvenPieces,
    piecesRemainingToBreakEven,
    goalPieces,
    dailyGoalPieces,
    breakEvenProgressPct,
    inventoryValueAtCost,
    inventoryValueAtSale,
  };
}

export function calcAccountingSummary(
  state: Pick<AppState, 'sales' | 'monthlyExpenses'>,
  monthFilter = 'all'
): AccountingSummary {
  const allSales = state.sales || [];
  const allExpenses = state.monthlyExpenses || [];

  const monthSet = new Set<string>([currentMonthIso()]);
  allSales.forEach((s) => s.date && monthSet.add(s.date.slice(0, 7)));
  allExpenses.forEach((e) => e.date && monthSet.add(e.date.slice(0, 7)));
  const availableMonths = Array.from(monthSet).sort().reverse();

  const matchesMonth = (dateStr: string) =>
    monthFilter === 'all' || !monthFilter || String(dateStr || '').startsWith(monthFilter);

  const filteredSales = allSales
    .filter((s) => matchesMonth(s.date))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const filteredExpenses = allExpenses
    .filter((e) => matchesMonth(e.date))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const byPaymentMethod: Record<PaymentMethod, number> = {
    Transferencia: 0,
    Depósito: 0,
    Efectivo: 0,
    Tarjeta: 0,
  };
  let unitsLogged = 0;
  let salesRevenue = 0;
  let salesCogs = 0;

  filteredSales.forEach((s) => {
    const qty = Math.max(1, Number(s.quantity) || 1);
    const rev = qty * Math.max(0, Number(s.unitPrice) || 0);
    const cost = qty * Math.max(0, Number(s.unitCost) || 0);
    unitsLogged += qty;
    salesRevenue += rev;
    salesCogs += cost;
    const pm: PaymentMethod = PAYMENT_METHODS.includes(s.paymentMethod)
      ? s.paymentMethod
      : 'Efectivo';
    byPaymentMethod[pm] += rev;
  });

  const salesGrossProfit = salesRevenue - salesCogs;

  const expensesByCategory: Record<string, number> = {};
  let expensesTotal = 0;
  let fixedExpenses = 0;
  let variableExpenses = 0;

  filteredExpenses.forEach((e) => {
    const amt = Math.max(0, Number(e.amount) || 0);
    expensesTotal += amt;
    if (e.type === 'Variable') variableExpenses += amt;
    else fixedExpenses += amt;
    const cat = e.category || 'Otros';
    expensesByCategory[cat] = (expensesByCategory[cat] || 0) + amt;
  });

  const netCashFlow = salesGrossProfit - expensesTotal;

  return {
    availableMonths,
    filteredSales,
    filteredExpenses,
    salesCount: filteredSales.length,
    unitsLogged,
    salesRevenue,
    salesCogs,
    salesGrossProfit,
    byPaymentMethod,
    expensesTotal,
    expensesByCategory,
    fixedExpenses,
    variableExpenses,
    netCashFlow,
  };
}

export function getRealCvuInputs(state: AppState): Omit<CvuInputs, 'useRealData'> {
  const acc = calcAccountingSummary(state, 'all');
  const s = calcMonthlySummary(state);
  let avgPrice = 0;
  let avgVarCost = 0;
  let currentVolume = 0;

  if (acc.unitsLogged > 0) {
    currentVolume = acc.unitsLogged;
    avgPrice = acc.salesRevenue / acc.unitsLogged;
    avgVarCost = acc.salesCogs / acc.unitsLogged;
  } else if (s.totalPiecesSold > 0) {
    currentVolume = s.totalPiecesSold;
    avgPrice = s.totalRevenue / s.totalPiecesSold;
    avgVarCost = Math.max(0, avgPrice - s.avgProfitPerPiece);
  } else if (s.totalPiecesAvailable > 0) {
    const potRev = s.enrichedLots.reduce((sum, l) => sum + l.totalPieces * l.salePrice, 0);
    const potInv = s.enrichedLots.reduce((sum, l) => sum + l.totalInvestment, 0);
    currentVolume = 0;
    avgPrice = potRev / s.totalPiecesAvailable;
    avgVarCost = potInv / s.totalPiecesAvailable;
  }

  const targetProfit = Math.max(
    0,
    Number(state.settings?.targetMonthlyProfit ?? state.cvu?.targetProfit) || 0
  );

  return {
    price: Number.isFinite(avgPrice) ? Math.round(avgPrice * 100) / 100 : 0,
    variableCost: Number.isFinite(avgVarCost) ? Math.round(avgVarCost * 100) / 100 : 0,
    fixedCosts: Number.isFinite(acc.expensesTotal)
      ? Math.round(acc.expensesTotal * 100) / 100
      : 0,
    currentVolume,
    targetProfit,
    taxRate: 0,
  };
}

export function calcCvuModel(params: Partial<CvuInputs>): CvuResult {
  const price = Math.max(0, Number(params.price) || 0);
  const variableCost = Math.max(0, Number(params.variableCost) || 0);
  const fixedCosts = Math.max(0, Number(params.fixedCosts) || 0);
  const currentVolume = Math.max(0, Math.round(Number(params.currentVolume) || 0));
  const targetProfit = Math.max(0, Number(params.targetProfit) || 0);
  const taxRate = Math.min(60, Math.max(0, Number(params.taxRate) || 0));
  const taxFactor = 1 - taxRate / 100;

  const mcUnit = price - variableCost;
  const mcRatio = price > 0 ? mcUnit / price : 0;
  const mcPct = mcRatio * 100;
  const isViable = mcUnit > 0 && price > 0;

  const totalSales = price * currentVolume;
  const totalVariableCosts = variableCost * currentVolume;
  const totalContributionMargin = mcUnit * currentVolume;
  const totalCosts = fixedCosts + totalVariableCosts;
  const operatingProfit = totalContributionMargin - fixedCosts;
  const netProfitAfterTax = operatingProfit > 0 ? operatingProfit * taxFactor : operatingProfit;

  const breakEvenExact = isViable ? fixedCosts / mcUnit : null;
  const breakEvenUnits =
    isViable && breakEvenExact !== null ? Math.ceil(breakEvenExact) : null;
  const breakEvenSales = isViable ? (mcRatio > 0 ? fixedCosts / mcRatio : 0) : null;

  const safetyMarginUnits =
    isViable && breakEvenUnits !== null ? currentVolume - breakEvenUnits : null;
  const safetyMarginExactUnits =
    isViable && breakEvenExact !== null ? currentVolume - breakEvenExact : null;
  const safetyMarginSales =
    isViable && breakEvenSales !== null ? totalSales - breakEvenSales : null;
  const safetyMarginPct =
    isViable && breakEvenExact !== null && currentVolume > 0
      ? ((currentVolume - breakEvenExact) / currentVolume) * 100
      : isViable
      ? -100
      : null;

  const requiredOperatingProfit = taxFactor > 0 ? targetProfit / taxFactor : targetProfit;
  const goalExactUnits = isViable ? (fixedCosts + requiredOperatingProfit) / mcUnit : null;
  const goalUnits = isViable && goalExactUnits !== null ? Math.ceil(goalExactUnits) : null;
  const goalSales = isViable && goalUnits !== null ? goalUnits * price : null;
  const goalDailyUnits = isViable && goalUnits !== null ? goalUnits / 26 : null;
  const unitsLeftForGoal =
    isViable && goalUnits !== null ? Math.max(0, goalUnits - currentVolume) : null;
  const gao = isViable && operatingProfit > 0 ? totalContributionMargin / operatingProfit : null;

  return {
    price,
    variableCost,
    fixedCosts,
    currentVolume,
    targetProfit,
    taxRate,
    mcUnit,
    mcRatio,
    mcPct,
    isViable,
    totalSales,
    totalVariableCosts,
    totalContributionMargin,
    totalCosts,
    operatingProfit,
    netProfitAfterTax,
    breakEvenExact,
    breakEvenUnits,
    breakEvenSales,
    safetyMarginUnits,
    safetyMarginExactUnits,
    safetyMarginSales,
    safetyMarginPct,
    requiredOperatingProfit,
    goalUnits,
    goalSales,
    goalDailyUnits,
    unitsLeftForGoal,
    gao,
  };
}

export function buildCvuInterpretations(
  cvu: CvuResult,
  fmt: (v: number) => string
): CvuInterpretation {
  if (!cvu.isViable) {
    return {
      statusLabel: 'Pérdida por prenda',
      statusTone: 'rose',
      bannerTone: 'rose',
      bannerText: `Atención con tu precio: Tu precio de venta (${fmt(cvu.price)}) es menor o igual al costo variable por prenda (${fmt(cvu.variableCost)}). Pierdes ${fmt(Math.abs(cvu.mcUnit))} en cada pieza, así que vender más solo agranda la pérdida.`,
      cards: [
        {
          iconKey: 'wrench',
          badge: '1. Qué corregir primero',
          tone: 'rose',
          title: 'Sube tu precio por encima del costo',
          body: `Debes vender cada pieza arriba de ${fmt(cvu.variableCost)}. Un precio sugerido para empezar a respirar es ${fmt(Math.ceil((cvu.variableCost * 1.65) / 5) * 5)}.`,
        },
        {
          iconKey: 'trend-down',
          badge: '2. Resultado actual',
          tone: 'amber',
          title: `Pérdida del mes: ${fmt(cvu.operatingProfit)}`,
          body: `Con ${cvu.currentVolume} piezas vendidas pierdes ${fmt(Math.abs(cvu.operatingProfit))} al sumar los gastos fijos (${fmt(cvu.fixedCosts)}) más la pérdida por prenda.`,
        },
      ],
    };
  }

  let statusLabel: string;
  let statusTone: 'rose' | 'amber' | 'emerald';
  let bannerTone: 'rose' | 'amber' | 'emerald';
  let bannerText: string;

  const beUnits = cvu.breakEvenUnits ?? 0;

  if (cvu.operatingProfit > 0) {
    statusLabel = 'Zona de Ganancia';
    statusTone = 'emerald';
    bannerTone = 'emerald';
    bannerText = `¡Vas muy bien! Tu negocio es rentable con este volumen: al vender ${cvu.currentVolume} piezas superaste tu punto de equilibrio (${beUnits} piezas), pagaste todos tus costos y te quedan ${fmt(cvu.operatingProfit)} de utilidad operativa${cvu.taxRate > 0 ? ` (${fmt(cvu.netProfitAfterTax)} libres después de impuestos)` : ''}.`;
  } else if (Math.abs(cvu.operatingProfit) < 1) {
    statusLabel = 'Equilibrio ($0)';
    statusTone = 'amber';
    bannerTone = 'amber';
    bannerText = `Estás exactamente tablas: con ${cvu.currentVolume} piezas pagas el 100% de tus costos fijos y de mercancía, pero todavía no queda dinero libre. Desde la pieza ${beUnits + 1} ya empiezas a ganar ${fmt(cvu.mcUnit)} netos por prenda.`;
  } else {
    const missing = Math.max(1, beUnits - cvu.currentVolume);
    statusLabel = 'Zona de Pérdida';
    statusTone = 'rose';
    bannerTone = 'rose';
    bannerText = `Todavía no cubres tus gastos del mes: con ${cvu.currentVolume} piezas generas ${fmt(cvu.totalContributionMargin)}, pero tus gastos fijos son ${fmt(cvu.fixedCosts)} (faltan ${fmt(Math.abs(cvu.operatingProfit))}). Necesitas vender ${missing} ${missing === 1 ? 'pieza' : 'piezas'} más para salir de pérdidas.`;
  }

  const smExact = cvu.safetyMarginExactUnits ?? -1;
  const smUnits = cvu.safetyMarginUnits ?? 0;
  const smPct = cvu.safetyMarginPct ?? 0;
  const smSales = cvu.safetyMarginSales ?? 0;
  const goalUnits = cvu.goalUnits ?? 0;
  const goalSales = cvu.goalSales ?? 0;
  const goalDaily = cvu.goalDailyUnits ?? 0;
  const unitsLeft = cvu.unitsLeftForGoal ?? 0;

  const cards: CvuInterpretationCard[] = [
    {
      iconKey: 'tag',
      badge: '1. Margen de Contribución',
      tone: 'fuchsia',
      title: `Cada prenda aporta ${fmt(cvu.mcUnit)} (${cvu.mcPct.toFixed(1)}%)`,
      body: `Cuando cobras ${fmt(cvu.price)}, apartas ${fmt(cvu.variableCost)} para reponer la prenda y te sobran ${fmt(cvu.mcUnit)} (${Math.round(cvu.mcPct)} de cada 100) para pagar tus gastos fijos del mes.`,
    },
    {
      iconKey: 'scale',
      badge: '2. Punto de Equilibrio',
      tone: 'amber',
      title: `Mínimo al mes: ${beUnits} piezas (${fmt(cvu.breakEvenSales ?? 0)})`,
      body:
        cvu.fixedCosts === 0
          ? 'Como no tienes costos fijos registrados, ganas dinero desde la primera prenda vendida.'
          : `De la pieza 1 a la ${beUnits} (aprox. ${(beUnits / 26).toFixed(1)} pzs/día) trabajas para pagar gastos. Desde la pieza ${beUnits + 1} en adelante, los ${fmt(cvu.mcUnit)} de cada prenda son ganancia pura para ti.`,
    },
    smExact >= 0
      ? {
          iconKey: 'shield',
          badge: '3. Margen de Seguridad',
          tone: 'emerald',
          title: `Colchón de ${Math.max(0, smUnits)} piezas (${smPct.toFixed(1)}%)`,
          body: `Tus ventas podrían bajar hasta ${Math.max(0, smUnits)} prendas (${fmt(Math.max(0, smSales))}) sin que entres en pérdidas. ${
            smPct < 15
              ? 'El colchón aún es delgado: cuida tus ventas semanales.'
              : smPct < 35
              ? 'Es un colchón saludable frente a semanas tranquilas.'
              : '¡Excelente respaldo! Tu operación está muy protegida.'
          }`,
        }
      : {
          iconKey: 'alert',
          badge: '3. Margen de Seguridad',
          tone: 'rose',
          title: `Sin colchón: faltan ${Math.abs(smUnits)} piezas`,
          body: `Hoy estás ${Math.abs(smUnits)} prendas por debajo de tu equilibrio (${fmt(Math.abs(smSales))} faltantes en ventas). Tu meta inmediata es llegar a ${beUnits} piezas.`,
        },
    {
      iconKey: 'target',
      badge: '4. Tu Meta de Utilidad',
      tone: 'purple',
      title: `Para ganar ${fmt(cvu.targetProfit)} libres: vende ${goalUnits} piezas`,
      body: `Eso equivale a ${goalDaily.toFixed(1)} prendas por día (${fmt(goalSales)} en ventas). ${
        unitsLeft === 0
          ? '¡Felicidades, ya superaste esta meta!'
          : `Te faltan ${unitsLeft} piezas.`
      }${
        cvu.gao !== null
          ? ` Tu apalancamiento operativo es ${cvu.gao.toFixed(2)}x: subir 10% las ventas hace crecer tu ganancia un ${(cvu.gao * 10).toFixed(0)}%.`
          : ''
      }`,
    },
  ];

  return { statusLabel, statusTone, bannerTone, bannerText, cards };
}

export function buildCvuScenarios(
  cvu: CvuResult,
  fmt: (v: number) => string
): CvuScenario[] {
  const baseInputs: CvuInputs = {
    useRealData: false,
    price: cvu.price,
    variableCost: cvu.variableCost,
    fixedCosts: cvu.fixedCosts,
    currentVolume: cvu.currentVolume,
    targetProfit: cvu.targetProfit,
    taxRate: cvu.taxRate,
  };

  const defs = [
    {
      key: 'price' as const,
      label: 'Subir precio +10%',
      desc: `Precio pasa a ${fmt(cvu.price * 1.1)}`,
      next: { ...baseInputs, price: Math.round(cvu.price * 1.1 * 100) / 100 },
    },
    {
      key: 'varCost' as const,
      label: 'Bajar costo -10%',
      desc: `Costo/pza baja a ${fmt(cvu.variableCost * 0.9)}`,
      next: { ...baseInputs, variableCost: Math.round(cvu.variableCost * 0.9 * 100) / 100 },
    },
    {
      key: 'fixed' as const,
      label: 'Bajar gastos fijos -10%',
      desc: `Gastos bajan a ${fmt(cvu.fixedCosts * 0.9)}`,
      next: { ...baseInputs, fixedCosts: Math.round(cvu.fixedCosts * 0.9 * 100) / 100 },
    },
    {
      key: 'volume' as const,
      label: 'Vender +15% piezas',
      desc: `Volumen sube a ${Math.ceil(cvu.currentVolume * 1.15)} pzs`,
      next: { ...baseInputs, currentVolume: Math.ceil(cvu.currentVolume * 1.15) },
    },
  ].map((sc) => {
    const res = calcCvuModel(sc.next);
    return { ...sc, res, delta: res.operatingProfit - cvu.operatingProfit };
  });

  const bestDelta = Math.max(...defs.map((d) => d.delta));
  return defs.map((d) => ({ ...d, isBest: d.delta > 0 && d.delta === bestDelta }));
}

export function buildAutoSuggestions(
  summary: MonthlySummary,
  fmt: (v: number) => string
): AutoSuggestion[] {
  const tips: AutoSuggestion[] = [];

  if (summary.piecesRemainingToBreakEven > 0) {
    tips.push({
      iconKey: 'target',
      tone: 'amber',
      title: `Enfócate en vender ${summary.piecesRemainingToBreakEven} ${summary.piecesRemainingToBreakEven === 1 ? 'pieza' : 'piezas'} más`,
      body: `Con eso cubres el 100% de tus gastos fijos (${fmt(summary.totalExpenses)}). Promociona primero tus prendas de mayor margen para llegar más rápido.`,
    });
  } else if (summary.totalPiecesSold > 0) {
    tips.push({
      iconKey: 'rocket',
      tone: 'emerald',
      title: '¡Mes en verde! Aprovecha para apartar reinversión',
      body: `Ya superaste tus gastos con ${fmt(summary.netMonthlyProfit)} libres. Considera apartar un 30% (${fmt(summary.netMonthlyProfit * 0.3)}) para tu siguiente lote estrella.`,
    });
  }

  const starLot = [...summary.enrichedLots].sort((a, b) => b.roiPerPiece - a.roiPerPiece)[0];
  if (starLot) {
    tips.push({
      iconKey: 'star',
      tone: 'emerald',
      title: `Resurtir prioridad: ${starLot.name}`,
      body: `Es tu lote con mejor ROI (${starLot.roiPerPiece.toFixed(0)}%) y te deja ${fmt(starLot.profitPerPiece)} por prenda. ${starLot.remainingPieces <= 6 ? '¡Ya te quedan pocas piezas!' : `Aún tienes ${starLot.remainingPieces} piezas para impulsar.`}`,
    });
  }

  const lowLot = summary.enrichedLots.find((l) => l.roiPerPiece < 50);
  if (lowLot) {
    const betterPrice = Math.ceil((lowLot.unitCost * 1.75) / 5) * 5;
    tips.push({
      iconKey: 'alert',
      tone: 'rose',
      title: `Revisa el precio de ${lowLot.name}`,
      body: `Su ROI actual es de ${lowLot.roiPerPiece.toFixed(0)}% (${fmt(lowLot.profitPerPiece)}/pza). Subirlo cerca de ${fmt(betterPrice)} o armar paquetes 2x mejoraría mucho tu ganancia.`,
    });
  }

  const slowLot = summary.enrichedLots.find((l) => l.soldPct < 40 && l.remainingPieces > 8);
  if (slowLot) {
    tips.push({
      iconKey: 'camera',
      tone: 'purple',
      title: `Dale visibilidad a ${slowLot.name}`,
      body: `Solo se ha movido el ${slowLot.soldPct.toFixed(0)}% de este lote (${slowLot.remainingPieces} pzs disponibles). Sube fotos nuevas con luz natural o un video corto mostrándolo puesto.`,
    });
  }

  return tips;
}

export function getNextOrderFolio(orders: OrderRecord[]): string {
  const maxNum = (orders || []).reduce((max, o) => {
    const num = Number.parseInt(String(o.folio || '').replace(/\D+/g, ''), 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
  return String(maxNum + 1).padStart(4, '0');
}

export function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(',');
}

export function buildAccountingCsv(state: AppState): string {
  const summary = calcMonthlySummary(state);
  const acc = calcAccountingSummary(state, 'all');
  const lines: string[] = [];

  lines.push(csvRow(['MODAS REYNA - CONTABILIDAD Y CONTROL DE ROPA']));
  lines.push(csvRow(['Generado', new Date().toISOString(), 'Moneda', state.settings.currency]));
  lines.push('');

  lines.push(csvRow(['RESUMEN GLOBAL']));
  lines.push(csvRow(['Ventas Totales (Lotes)', summary.totalRevenue.toFixed(2)]));
  lines.push(csvRow(['Ganancia Bruta Prendas', summary.totalGrossProfit.toFixed(2)]));
  lines.push(csvRow(['Gastos Totales', summary.totalExpenses.toFixed(2)]));
  lines.push(csvRow(['Ganancia Libre', summary.netMonthlyProfit.toFixed(2)]));
  lines.push(csvRow(['Valor Inventario al Costo', summary.inventoryValueAtCost.toFixed(2)]));
  lines.push(csvRow(['Ingresos Libro de Ventas', acc.salesRevenue.toFixed(2)]));
  lines.push('');

  lines.push(csvRow(['LOTES DE ROPA']));
  lines.push(
    csvRow([
      'ID',
      'Fecha',
      'Nombre',
      'Categoria',
      'Piezas Totales',
      'Vendidas',
      'Disponibles',
      'Costo Total',
      'Precio Venta',
      'Costo/Pza',
      'Ganancia/Pza',
      'ROI %',
      'Codigo_Barras',
    ])
  );
  summary.enrichedLots.forEach((l) => {
    lines.push(
      csvRow([
        l.id,
        l.date,
        l.name,
        l.category,
        l.totalPieces,
        l.soldPieces,
        l.remainingPieces,
        l.totalInvestment.toFixed(2),
        l.salePrice.toFixed(2),
        l.unitCost.toFixed(2),
        l.profitPerPiece.toFixed(2),
        l.roiPerPiece.toFixed(1),
        l.barcode,
      ])
    );
  });
  lines.push('');

  lines.push(csvRow(['LIBRO DE VENTAS']));
  lines.push(
    csvRow([
      'ID',
      'Fecha',
      'Lote',
      'Cantidad',
      'Precio Unitario',
      'Costo Unitario',
      'Total Venta',
      'Ganancia',
      'Metodo de Pago',
      'Notas',
    ])
  );
  (state.sales || []).forEach((s) => {
    const total = s.quantity * s.unitPrice;
    const profit = s.quantity * (s.unitPrice - s.unitCost);
    lines.push(
      csvRow([
        s.id,
        s.date,
        s.lotName,
        s.quantity,
        s.unitPrice.toFixed(2),
        s.unitCost.toFixed(2),
        total.toFixed(2),
        profit.toFixed(2),
        s.paymentMethod,
        s.notes,
      ])
    );
  });
  lines.push('');

  lines.push(csvRow(['GASTOS']));
  lines.push(csvRow(['ID', 'Fecha', 'Concepto', 'Categoria', 'Tipo', 'Monto']));
  (state.monthlyExpenses || []).forEach((e) => {
    lines.push(csvRow([e.id, e.date, e.name, e.category, e.type, Number(e.amount).toFixed(2)]));
  });
  lines.push('');

  lines.push(csvRow(['PEDIDOS (NOTAS DE PEDIDO)']));
  lines.push(
    csvRow([
      'Folio',
      'Fecha',
      'Cliente',
      'Celular',
      'Medio de Contacto',
      'Piezas',
      'Subtotal',
      'Envio',
      'Total',
      'Entrega',
      'Metodo de Pago',
      'Detalle',
    ])
  );
  (state.orders || []).forEach((o) => {
    const pieces = o.items.reduce((sum, it) => sum + it.quantity, 0);
    const detail = o.items.map((it) => `${it.quantity}x ${it.description}`).join(' | ');
    lines.push(
      csvRow([
        o.folio,
        o.date,
        o.customerName,
        o.phone,
        o.contactChannel,
        pieces,
        o.subtotal.toFixed(2),
        o.shipping.toFixed(2),
        o.total.toFixed(2),
        o.deliveryType,
        o.paymentMethod,
        detail,
      ])
    );
  });

  return '\uFEFF' + lines.join('\r\n');
}
