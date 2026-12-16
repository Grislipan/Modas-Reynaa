import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAccountingCsv,
  buildDefaultState,
  calcAccountingSummary,
  calcCvuModel,
  calcMonthlySummary,
  enrichLot,
  escapeCsvCell,
  getNextOrderFolio,
  getRealCvuInputs,
  sanitizeState,
} from './domain.ts';
import { formatMonthLabel } from './ui-helpers.ts';

test('enrichLot calcula costo unitario, ganancia, ROI y recuperación', () => {
  const lot = enrichLot({
    id: 'lot-test',
    name: 'Vestido Prueba',
    category: 'vestidos',
    date: '2026-12-01',
    totalPieces: 10,
    soldPieces: 4,
    lotCost: 800,
    extraCosts: 200,
    salePrice: 200,
    barcode: 'MR-100001',
  });

  assert.equal(lot.unitCost, 100);
  assert.equal(lot.profitPerPiece, 100);
  assert.equal(lot.roiPerPiece, 100);
  assert.equal(lot.piecesToRecoverLot, 5);
  assert.equal(lot.piecesLeftToRecover, 1);
  assert.equal(lot.remainingPieces, 6);
  assert.equal(lot.revenueSoFar, 800);
  assert.equal(lot.grossProfitSoFar, 400);
});

test('calcMonthlySummary calcula utilidad neta, equilibrio y meta', () => {
  const state = buildDefaultState('2026-12-08');
  const summary = calcMonthlySummary(state);

  assert.equal(summary.totalExpenses, 10800);
  assert.equal(summary.totalPiecesSold, 70);
  assert.ok(summary.totalRevenue > 0);
  assert.equal(
    summary.netMonthlyProfit,
    summary.totalGrossProfit - summary.totalExpenses
  );
  assert.ok(summary.breakEvenPieces > 0);
  assert.ok(summary.goalPieces >= summary.breakEvenPieces);
});

test('calcCvuModel cubre casos rentable, pérdida unitaria, costos fijos cero e impuestos', () => {
  const viable = calcCvuModel({
    price: 300,
    variableCost: 150,
    fixedCosts: 3000,
    currentVolume: 30,
    targetProfit: 1500,
    taxRate: 0,
  });
  assert.equal(viable.isViable, true);
  assert.equal(viable.breakEvenUnits, 20);
  assert.equal(viable.operatingProfit, 1500);
  assert.equal(viable.goalUnits, 30);

  const nonViable = calcCvuModel({
    price: 100,
    variableCost: 120,
    fixedCosts: 500,
    currentVolume: 5,
  });
  assert.equal(nonViable.isViable, false);
  assert.equal(nonViable.breakEvenUnits, null);

  const zeroFixed = calcCvuModel({
    price: 200,
    variableCost: 100,
    fixedCosts: 0,
    currentVolume: 3,
  });
  assert.equal(zeroFixed.isViable, true);
  assert.equal(zeroFixed.breakEvenUnits, 0);

  const taxed = calcCvuModel({
    price: 300,
    variableCost: 150,
    fixedCosts: 3000,
    currentVolume: 30,
    targetProfit: 1200,
    taxRate: 20,
  });
  assert.equal(taxed.netProfitAfterTax, 1200);
  assert.equal(taxed.goalUnits, 30);
});

test('calcAccountingSummary filtra por mes y desglosa métodos de pago y tipo de gasto', () => {
  const accState = {
    sales: [
      {
        id: 's1',
        date: '2026-12-01',
        lotId: 'l1',
        lotName: 'Blusa',
        quantity: 2,
        unitPrice: 200,
        unitCost: 100,
        paymentMethod: 'Efectivo' as const,
        notes: '',
      },
      {
        id: 's2',
        date: '2026-12-02',
        lotId: 'l2',
        lotName: 'Jean',
        quantity: 1,
        unitPrice: 300,
        unitCost: 150,
        paymentMethod: 'Tarjeta' as const,
        notes: '',
      },
      {
        id: 's3',
        date: '2026-11-15',
        lotId: 'l3',
        lotName: 'Vestido',
        quantity: 1,
        unitPrice: 500,
        unitCost: 200,
        paymentMethod: 'Transferencia' as const,
        notes: '',
      },
    ],
    monthlyExpenses: [
      {
        id: 'e1',
        date: '2026-12-01',
        name: 'Renta',
        category: 'Renta y Local' as const,
        type: 'Fijo' as const,
        amount: 150,
      },
      {
        id: 'e2',
        date: '2026-12-03',
        name: 'Bolsas',
        category: 'Empaque e Insumos' as const,
        type: 'Variable' as const,
        amount: 50,
      },
      {
        id: 'e3',
        date: '2026-11-01',
        name: 'Luz',
        category: 'Servicios' as const,
        type: 'Fijo' as const,
        amount: 100,
      },
    ],
  };

  const dec = calcAccountingSummary(accState, '2026-12');
  assert.equal(dec.salesRevenue, 700);
  assert.equal(dec.salesCogs, 350);
  assert.equal(dec.salesGrossProfit, 350);
  assert.equal(dec.byPaymentMethod.Efectivo, 400);
  assert.equal(dec.byPaymentMethod.Tarjeta, 300);
  assert.equal(dec.byPaymentMethod.Transferencia, 0);
  assert.equal(dec.expensesTotal, 200);
  assert.equal(dec.fixedExpenses, 150);
  assert.equal(dec.variableExpenses, 50);
  assert.equal(dec.netCashFlow, 150);
});

test('escapeCsvCell y buildAccountingCsv generan CSV válido con BOM UTF-8', () => {
  assert.equal(escapeCsvCell('Hola, "Reyna"'), '"Hola, ""Reyna"""');
  const state = buildDefaultState('2026-12-08');
  const csv = buildAccountingCsv(state);
  assert.ok(csv.startsWith('\uFEFFMODAS REYNA'));
  assert.ok(csv.includes('LIBRO DE VENTAS'));
  assert.ok(csv.includes('Blusas de Lino Casual'));
});

test('sanitizeState protege entradas inválidas y migra datos legados con emojis', () => {
  const sanitized = sanitizeState({
    currency: 'USD',
    theme: 'dark',
    lots: [
      {
        id: 'legacy-1',
        name: 'Blusa Lino',
        emoji: '👚',
        totalPieces: -5,
        soldPieces: 99,
        lotCost: 'abc',
        extraCosts: -10,
        salePrice: 250,
      },
    ],
    cvu: null,
  });

  assert.equal(sanitized.settings.currency, 'MXN');
  assert.equal(sanitized.settings.theme, 'dark');
  assert.equal(sanitized.lots[0].category, 'blusas');
  assert.equal(sanitized.lots[0].totalPieces, 1);
  assert.equal(sanitized.lots[0].soldPieces, 1);
  assert.equal(sanitized.lots[0].lotCost, 0);
  assert.match(sanitized.lots[0].barcode, /^MR-\d{6}$/);
  assert.equal(sanitized.sales.length, 1);
  assert.equal(sanitized.sales[0].quantity, 1);

  const newCats = sanitizeState({
    lots: [
      { id: 'c1', name: 'Suéter', category: 'sueteres', totalPieces: 10, lotCost: 1000, salePrice: 200 },
      { id: 'c2', name: 'Sudadera', category: 'sudaderas', totalPieces: 10, lotCost: 1000, salePrice: 250 },
      { id: 'c3', name: 'Cojín', category: 'cojines', totalPieces: 10, lotCost: 500, salePrice: 120 },
      { id: 'c4', name: 'Pijama', category: 'pijamas', totalPieces: 10, lotCost: 900, salePrice: 220 },
    ],
  });
  assert.deepEqual(
    newCats.lots.map((l) => l.category),
    ['sueteres', 'sudaderas', 'cojines', 'pijamas']
  );
});

test('getNextOrderFolio, sanitizeState de pedidos y Depósito en contabilidad', () => {
  const next = getNextOrderFolio([
    {
      id: 'o1',
      folio: '0004',
      date: '2026-12-09',
      customerName: 'Ana',
      phone: '5511223344',
      contactChannel: 'WhatsApp',
      items: [],
      deliveryType: 'Recoge en tienda',
      paymentMethod: 'Depósito',
      subtotal: 0,
      shipping: 0,
      total: 0,
      createdAt: '2026-12-09T00:00:00.000Z',
    },
  ]);
  assert.equal(next, '0005');

  const sanitized = sanitizeState({
    orders: [
      {
        id: 'o2',
        folio: '0007',
        date: '2026-12-09',
        customerName: 'María López',
        phone: '5548942906',
        contactChannel: 'fisico',
        deliveryType: 'Envío a domicilio',
        paymentMethod: 'Depósito',
        shipping: 120,
        items: [{ quantity: 2, description: 'Blusa lino', unitPrice: 290, unitCost: 150 }],
      },
    ],
  });
  assert.equal(sanitized.orders.length, 1);
  assert.equal(sanitized.orders[0].contactChannel, 'Físico');
  assert.equal(sanitized.orders[0].subtotal, 580);
  assert.equal(sanitized.orders[0].total, 700);
  assert.equal(sanitized.orders[0].paymentMethod, 'Depósito');

  const acc = calcAccountingSummary(
    {
      sales: [
        {
          id: 'sd1',
          date: '2026-12-09',
          lotId: '',
          lotName: 'Blusa',
          quantity: 2,
          unitPrice: 290,
          unitCost: 150,
          paymentMethod: 'Depósito',
          notes: 'Pedido #0007',
        },
      ],
      monthlyExpenses: [],
    },
    '2026-12'
  );
  assert.equal(acc.byPaymentMethod['Depósito'], 580);

  const csv = buildAccountingCsv(sanitized);
  assert.ok(csv.includes('PEDIDOS (NOTAS DE PEDIDO)'));
  assert.ok(csv.includes('María López'));
});

test('getRealCvuInputs calcula promedio real desde ventas y gastos contables', () => {
  const base = buildDefaultState('2026-12-09');
  const real = getRealCvuInputs(base);
  assert.ok(real.price > 0);
  assert.ok(real.variableCost > 0);
  assert.equal(real.fixedCosts, 10800);
  assert.equal(real.currentVolume, 70);
  assert.equal(real.taxRate, 0);

  const emptyState = sanitizeState({
    lots: [],
    sales: [],
    monthlyExpenses: [],
    orders: [],
  });
  const emptyReal = getRealCvuInputs(emptyState);
  assert.equal(emptyReal.price, 0);
  assert.equal(emptyReal.variableCost, 0);
  assert.equal(emptyReal.fixedCosts, 0);
  assert.equal(emptyReal.currentVolume, 0);
});

test('formatMonthLabel convierte YYYY-MM a año y nombre del mes en español', () => {
  assert.equal(formatMonthLabel('2026-12'), '2026 · Diciembre');
  assert.equal(formatMonthLabel('2026-01'), '2026 · Enero');
  assert.equal(formatMonthLabel('all'), 'all');
});
