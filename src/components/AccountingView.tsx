'use client';

import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { DashboardView } from './DashboardView';
import { generateLotBarcode } from '@/lib/barcode';
import { CATEGORIES, EXPENSE_CATEGORIES, PAYMENT_METHODS, todayIso } from '@/lib/domain';
import type { ExpenseFormInput, LotFormInput } from '@/hooks/useModasReyna';
import type {
  AccountingSubTab,
  AccountingSummary,
  AppTab,
  CategoryId,
  ExpenseCategory,
  ExpenseType,
  MonthlySummary,
} from '@/types/modas-reyna';

interface AccountingViewProps {
  accounting: AccountingSummary;
  summary: MonthlySummary;
  activeMonth: string;
  targetMonthlyProfit: number;
  fmt: (v: number) => string;
  onMonthChange: (month: string) => void;
  onQuickSell: (lotId: string, delta: 1 | -1) => void;
  onTargetProfitChange: (val: number) => void;
  onOpenLotModal: (lotId?: string) => void;
  onOpenSaleModal: (lotId?: string) => void;
  onExportCsv: () => void;
  onDeleteSale: (saleId: string) => void;
  onAddExpense: (form: ExpenseFormInput) => void;
  onDeleteExpense: (expId: string) => void;
  onSaveSimulatedLot: (lot: LotFormInput) => void;
  onNavigate: (tab: AppTab) => void;
}

export function AccountingView({
  accounting,
  summary,
  activeMonth,
  targetMonthlyProfit,
  fmt,
  onMonthChange,
  onQuickSell,
  onTargetProfitChange,
  onOpenLotModal,
  onOpenSaleModal,
  onExportCsv,
  onDeleteSale,
  onAddExpense,
  onDeleteExpense,
  onSaveSimulatedLot,
  onNavigate,
}: AccountingViewProps) {
  const [subTab, setSubTab] = useState<AccountingSubTab>('resumen');

  const [expName, setExpName] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Renta y Local');
  const [expType, setExpType] = useState<ExpenseType>('Fijo');
  const [expDate, setExpDate] = useState(() => todayIso());
  const [expAmount, setExpAmount] = useState('');

  const [simName, setSimName] = useState('Chamarras Bomber de Temporada');
  const [simCat, setSimCat] = useState<CategoryId>('chamarras');
  const [simPieces, setSimPieces] = useState(18);
  const [simCost, setSimCost] = useState(3960);
  const [simExtra, setSimExtra] = useState(270);
  const [simPrice, setSimPrice] = useState(450);

  const safePieces = Math.max(1, Number(simPieces) || 1);
  const totalInv = Math.max(0, Number(simCost) || 0) + Math.max(0, Number(simExtra) || 0);
  const unitCost = totalInv / safePieces;
  const safePrice = Math.max(0, Number(simPrice) || 0);
  const unitProfit = safePrice - unitCost;
  const roi = unitCost > 0 ? (unitProfit / unitCost) * 100 : 0;
  const recover = safePrice > 0 ? Math.ceil(totalInv / safePrice) : 0;
  const idealPrice = Math.ceil((unitCost * 1.8) / 5) * 5;

  function handleExpenseSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(expAmount);
    if (!expName.trim() || amount <= 0) return;
    onAddExpense({
      date: expDate || todayIso(),
      name: expName,
      category: expCat,
      type: expType,
      amount,
    });
    setExpName('');
    setExpAmount('');
  }

  function handleResetSim() {
    setSimName('Sudaderas Básicas Unisex');
    setSimCat('sudaderas');
    setSimPieces(20);
    setSimCost(3800);
    setSimExtra(200);
    setSimPrice(390);
  }

  function handleSaveSim() {
    onSaveSimulatedLot({
      id: '',
      name: simName.trim() || 'Lote Simulado',
      category: simCat,
      date: todayIso(),
      totalPieces: safePieces,
      soldPieces: 0,
      lotCost: Math.max(0, Number(simCost) || 0),
      extraCosts: Math.max(0, Number(simExtra) || 0),
      salePrice: safePrice,
      barcode: generateLotBarcode(),
    });
    onNavigate('inventory');
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Contabilidad, Ventas y Gastos</h2>
          <p className="text-sm mr-text-secondary">
            Control total de entradas, salidas, métodos de pago y simulador antes de invertir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            aria-label="Filtrar contabilidad por mes"
            className="px-3 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-xs font-bold cursor-pointer"
          >
            <option value="all">Todos los meses</option>
            {accounting.availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onOpenSaleModal()}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-primary text-xs sm:text-sm font-bold cursor-pointer"
          >
            + Registrar Venta
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" aria-hidden="true" />
            Excel (.csv)
          </button>
        </div>
      </div>

      {/* Sub-pestañas */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'resumen', label: 'Resumen' },
            { id: 'movimientos', label: 'Libro de Ventas' },
            { id: 'gastos', label: 'Gastos del Mes' },
            { id: 'simulador', label: 'Simulador de Compra' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-4 py-2.5 min-h-[42px] rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
              subTab === tab.id ? 'mr-btn-primary' : 'mr-btn-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-vista Resumen */}
      {subTab === 'resumen' && (
        <DashboardView
          summary={summary}
          targetMonthlyProfit={targetMonthlyProfit}
          fmt={fmt}
          onQuickSell={onQuickSell}
          onTargetProfitChange={onTargetProfitChange}
          onOpenLotModal={onOpenLotModal}
          onOpenSaleModal={onOpenSaleModal}
          onNavigate={onNavigate}
        />
      )}

      {/* KPIs y desglose contable para Movimientos / Gastos */}
      {subTab !== 'resumen' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl mr-card space-y-1">
              <p className="text-xs font-semibold mr-text-secondary">Ingresos registrados</p>
              <p className="text-2xl font-extrabold mr-tabular">{fmt(accounting.salesRevenue)}</p>
              <p className="text-[11px] mr-text-secondary">
                {accounting.salesCount} movimientos ({accounting.unitsLogged} pzs)
              </p>
            </div>
            <div className="p-5 rounded-3xl mr-card space-y-1">
              <p className="text-xs font-semibold mr-text-secondary">Ganancia bruta ventas</p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mr-tabular">
                {fmt(accounting.salesGrossProfit)}
              </p>
              <p className="text-[11px] mr-text-secondary">
                Costo mercancía: {fmt(accounting.salesCogs)}
              </p>
            </div>
            <div className="p-5 rounded-3xl mr-card space-y-1">
              <p className="text-xs font-semibold mr-text-secondary">Gastos del periodo</p>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mr-tabular">
                {fmt(accounting.expensesTotal)}
              </p>
              <p className="text-[11px] mr-text-secondary">
                Fijos: {fmt(accounting.fixedExpenses)} · Var: {fmt(accounting.variableExpenses)}
              </p>
            </div>
            <div className="p-5 rounded-3xl mr-card space-y-1">
              <p className="text-xs font-semibold mr-text-secondary">Flujo neto contable</p>
              <p
                className={`text-2xl font-extrabold mr-tabular ${
                  accounting.netCashFlow >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {accounting.netCashFlow >= 0 ? '+' : ''}
                {fmt(accounting.netCashFlow)}
              </p>
              <p className="text-[11px] mr-text-secondary">
                Inventario al costo: {fmt(summary.inventoryValueAtCost)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PAYMENT_METHODS.map((pm) => (
              <div key={pm} className="p-4 rounded-2xl mr-card flex items-center justify-between gap-2">
                <span className="text-xs font-bold mr-text-secondary truncate">{pm}</span>
                <span className="text-base font-extrabold mr-tabular">
                  {fmt(accounting.byPaymentMethod[pm] || 0)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Sub-vista A: Libro de Ventas */}
      {subTab === 'movimientos' && (
        <div className="p-6 rounded-3xl mr-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold">Libro diario de ventas</h3>
              <p className="text-xs mr-text-secondary">
                Cada venta rápida (+1) o detallada aparece aquí ordenada por fecha.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold mr-badge-brand mr-tabular">
              {accounting.filteredSales.length} registros
            </span>
          </div>

          {accounting.filteredSales.length === 0 ? (
            <p className="py-8 text-center text-sm mr-text-secondary">
              No hay ventas registradas para este periodo. Usa &quot;+ Registrar Venta&quot; o +1 en
              Resumen.
            </p>
          ) : (
            <>
              {/* Tarjetas Móvil */}
              <div className="md:hidden space-y-2.5">
                {accounting.filteredSales.map((sale) => (
                  <div key={sale.id} className="p-4 rounded-2xl mr-subtle space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{sale.lotName}</p>
                        <p className="text-[11px] mr-text-secondary">
                          {sale.date} · {sale.quantity} pza(s) · {sale.paymentMethod}
                        </p>
                        {sale.notes && (
                          <p className="text-[11px] mr-text-secondary truncate">{sale.notes}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-extrabold mr-tabular">
                          {fmt(sale.quantity * sale.unitPrice)}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mr-tabular">
                          +{fmt(sale.quantity * (sale.unitPrice - sale.unitCost))}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end pt-1 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => onDeleteSale(sale.id)}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        Anular
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabla Escritorio */}
              <div className="hidden md:block overflow-x-auto mr-scroll">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider mr-text-secondary">
                      <th className="pb-3 pr-3">Fecha</th>
                      <th className="pb-3 px-3">Prenda / Lote</th>
                      <th className="pb-3 px-3 text-center">Cant.</th>
                      <th className="pb-3 px-3">Pago</th>
                      <th className="pb-3 px-3 text-right">Total</th>
                      <th className="pb-3 px-3 text-right">Ganancia</th>
                      <th className="pb-3 pl-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                    {accounting.filteredSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-[var(--bg-subtle)]/60 transition">
                        <td className="py-3 pr-3 text-xs font-semibold mr-text-secondary mr-tabular">
                          {sale.date}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold">{sale.lotName}</p>
                          {sale.notes && <p className="text-[11px] mr-text-secondary">{sale.notes}</p>}
                        </td>
                        <td className="py-3 px-3 text-center font-extrabold mr-tabular">
                          {sale.quantity}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold mr-badge-brand">
                            {sale.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold mr-tabular">
                          {fmt(sale.quantity * sale.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-emerald-600 dark:text-emerald-400 mr-tabular">
                          {fmt(sale.quantity * (sale.unitPrice - sale.unitCost))}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteSale(sale.id)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            Anular
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Sub-vista B: Gastos del Mes */}
      {subTab === 'gastos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 p-6 rounded-3xl mr-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold">Registrar gasto</h3>
                <p className="text-xs mr-text-secondary">
                  Renta, luz, envíos, publicidad, sueldos o insumos.
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-2xl text-sm font-extrabold mr-badge-brand mr-tabular">
                {fmt(accounting.expensesTotal)}
              </span>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-3">
              <div>
                <label htmlFor="exp-name" className="block text-xs font-bold mr-text-secondary mb-1">
                  Concepto
                </label>
                <input
                  id="exp-name"
                  type="text"
                  required
                  value={expName}
                  onChange={(e) => setExpName(e.target.value)}
                  placeholder="Ej. Renta del local"
                  className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-cat" className="block text-xs font-bold mr-text-secondary mb-1">
                    Categoría
                  </label>
                  <select
                    id="exp-cat"
                    value={expCat}
                    onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="exp-type" className="block text-xs font-bold mr-text-secondary mb-1">
                    Tipo
                  </label>
                  <select
                    id="exp-type"
                    value={expType}
                    onChange={(e) => setExpType(e.target.value as ExpenseType)}
                    className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
                  >
                    <option value="Fijo">Fijo</option>
                    <option value="Variable">Variable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-date" className="block text-xs font-bold mr-text-secondary mb-1">
                    Fecha
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor="exp-amount" className="block text-xs font-bold mr-text-secondary mb-1">
                    Monto ($)
                  </label>
                  <input
                    id="exp-amount"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 min-h-[44px] rounded-2xl mr-btn-primary text-sm font-bold cursor-pointer"
              >
                Añadir Gasto
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 p-6 rounded-3xl mr-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Historial de gastos</h3>
              <span className="text-xs font-bold mr-text-secondary">
                {accounting.filteredExpenses.length} gastos
              </span>
            </div>

            {accounting.filteredExpenses.length === 0 ? (
              <p className="py-8 text-center text-xs mr-text-secondary">
                No has registrado gastos en este periodo.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 mr-scroll">
                {accounting.filteredExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl mr-subtle"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{exp.name}</p>
                      <p className="text-[11px] mr-text-secondary">
                        {exp.date} · {exp.category} · {exp.type}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold mr-tabular">{fmt(exp.amount)}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        aria-label={`Eliminar gasto ${exp.name}`}
                        className="w-8 h-8 rounded-lg mr-text-secondary hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-vista C: Simulador de Compra */}
      {subTab === 'simulador' && (
        <div className="p-6 rounded-3xl mr-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold">Simulador: ¿Me conviene comprar este lote?</h3>
              <p className="text-xs mr-text-secondary">
                Prueba los números antes de invertir con tu proveedor.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetSim}
              className="text-xs font-bold px-3.5 py-2 rounded-xl mr-btn-secondary cursor-pointer"
            >
              Ejemplo nuevo
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="sim-name" className="block text-xs font-bold mr-text-secondary mb-1">
                Nombre de la prenda
              </label>
              <input
                id="sim-name"
                type="text"
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="sim-cat" className="block text-xs font-bold mr-text-secondary mb-1">
                Categoría
              </label>
              <select
                id="sim-cat"
                value={simCat}
                onChange={(e) => setSimCat(e.target.value as CategoryId)}
                className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="sim-pieces" className="block text-xs font-bold mr-text-secondary mb-1">
                Piezas en el lote
              </label>
              <input
                id="sim-pieces"
                type="number"
                min={1}
                value={simPieces}
                onChange={(e) => setSimPieces(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="sim-cost" className="block text-xs font-bold mr-text-secondary mb-1">
                Costo del lote ($)
              </label>
              <input
                id="sim-cost"
                type="number"
                min={0}
                step={50}
                value={simCost}
                onChange={(e) => setSimCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="sim-extra" className="block text-xs font-bold mr-text-secondary mb-1">
                Extras (envío/bolsas)
              </label>
              <input
                id="sim-extra"
                type="number"
                min={0}
                step={20}
                value={simExtra}
                onChange={(e) => setSimExtra(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label
                htmlFor="sim-price"
                className="block text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 mb-1"
              >
                Precio venta / pza ($)
              </label>
              <input
                id="sim-price"
                type="number"
                min={0}
                step={10}
                value={simPrice}
                onChange={(e) => setSimPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-extrabold mr-tabular border-fuchsia-300 dark:border-fuchsia-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl mr-subtle">
              <span className="block text-[11px] font-semibold mr-text-secondary">
                Costo real / pza
              </span>
              <span className="text-base font-extrabold mr-tabular">{fmt(unitCost)}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60">
              <span className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Ganas / pza
              </span>
              <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mr-tabular">
                {fmt(unitProfit)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl mr-badge-brand">
              <span className="block text-[11px] font-semibold">ROI / pieza</span>
              <span className="text-base font-extrabold mr-tabular">{roi.toFixed(0)}%</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60">
              <span className="block text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                Recuperas en
              </span>
              <span className="text-base font-extrabold text-amber-700 dark:text-amber-400 mr-tabular">
                {safePrice > 0 ? `${recover} pzs` : '—'}
              </span>
            </div>
          </div>

          <div
            className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed border ${
              unitProfit <= 0 || roi < 45
                ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                : roi >= 80
                ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            {unitProfit <= 0 ? (
              <p>
                <strong>No conviene comprarlo así:</strong> Cada pieza te cuesta{' '}
                <strong>{fmt(unitCost)}</strong> y la venderías en <strong>{fmt(safePrice)}</strong>.
                Sube el precio o negocia un mejor costo.
              </p>
            ) : roi >= 80 ? (
              <p>
                <strong>Excelente compra:</strong> Con un ROI de{' '}
                <strong>{roi.toFixed(0)}%</strong> recuperas toda tu inversión vendiendo solo{' '}
                <strong>
                  {recover} de {safePieces} piezas
                </strong>{' '}
                y el resto será ganancia limpia ({fmt(unitProfit * safePieces)} totales).
              </p>
            ) : roi >= 45 ? (
              <p>
                <strong>Compra aceptable:</strong> Te deja <strong>{fmt(unitProfit)}</strong> por
                pieza. Para un margen más cómodo (80%), prueba vender cada prenda en{' '}
                <strong>{fmt(idealPrice)}</strong>.
              </p>
            ) : (
              <p>
                <strong>Margen muy apretado:</strong> Con solo {roi.toFixed(0)}% de ROI te costará
                cubrir los gastos del mes. Intenta vender cada pieza en al menos{' '}
                <strong>{fmt(idealPrice)}</strong>.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveSim}
            className="w-full py-3 min-h-[44px] rounded-2xl mr-btn-primary text-sm font-bold cursor-pointer"
          >
            Guardarlo en Mis Lotes
          </button>
        </div>
      )}
    </section>
  );
}
