'use client';

import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { DashboardView } from './DashboardView';
import {
  BTN_DANGER_SM,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
  FIELD_SELECT,
} from './ui/Primitives';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, todayIso } from '@/lib/domain';
import { formatMonthLabel } from '@/lib/ui-helpers';
import type { ExpenseFormInput } from '@/hooks/useModasReyna';
import type {
  AccountingSubTab,
  AccountingSummary,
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
  onTargetProfitChange: (val: number) => void;
  onExportCsv: () => void;
  onDeleteSale: (saleId: string) => void;
  onAddExpense: (form: ExpenseFormInput) => void;
  onDeleteExpense: (expId: string) => void;
}

export function AccountingView({
  accounting,
  summary,
  activeMonth,
  targetMonthlyProfit,
  fmt,
  onMonthChange,
  onTargetProfitChange,
  onExportCsv,
  onDeleteSale,
  onAddExpense,
  onDeleteExpense,
}: AccountingViewProps) {
  const [subTab, setSubTab] = useState<AccountingSubTab>('resumen');

  const [expName, setExpName] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Renta y Local');
  const [expType, setExpType] = useState<ExpenseType>('Fijo');
  const [expDate, setExpDate] = useState(() => todayIso());
  const [expAmount, setExpAmount] = useState('');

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

  return (
    <section className="space-y-6 reyna-animate-view">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Contabilidad, Ventas y Gastos
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMonth}
            aria-label="Filtrar contabilidad por mes"
            className={`${FIELD_SELECT} w-auto min-h-[44px] text-xs hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onChange={(e) => onMonthChange(e.target.value)}
          >
            <option value="all">Todos los meses</option>
            {accounting.availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onExportCsv}>
            <Download className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Excel (.csv)</span>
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
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={subTab === tab.id}
            className={`${subTab === tab.id ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} shrink-0 min-h-[40px] px-4 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onClick={() => setSubTab(tab.id)}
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
          onTargetProfitChange={onTargetProfitChange}
        />
      )}

      {/* KPIs y desglose contable para Movimientos / Gastos / Simulador */}
      {subTab !== 'resumen' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1">
              <div className="text-xs font-medium text-[var(--text-muted)]">Ingresos registrados</div>
              <div className="text-2xl font-semibold tabular-nums">{fmt(accounting.salesRevenue)}</div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                {accounting.salesCount} movimientos ({accounting.unitsLogged} pzs)
              </div>
            </div>
            <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1">
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Ganancia bruta ventas
              </div>
              <div className="text-2xl font-semibold text-[var(--success)] tabular-nums">
                {fmt(accounting.salesGrossProfit)}
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Costo mercancía: {fmt(accounting.salesCogs)}
              </div>
            </div>
            <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1">
              <div className="text-xs font-medium text-[var(--text-muted)]">Gastos del periodo</div>
              <div className="text-2xl font-semibold text-[var(--danger)] tabular-nums">
                {fmt(accounting.expensesTotal)}
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Fijos: {fmt(accounting.fixedExpenses)} · Var: {fmt(accounting.variableExpenses)}
              </div>
            </div>
            <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1">
              <div className="text-xs font-medium text-[var(--text-muted)]">Flujo neto contable</div>
              <div
                className={`text-2xl font-semibold tabular-nums ${
                  accounting.netCashFlow >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                }`}
              >
                {accounting.netCashFlow >= 0 ? '+' : ''}
                {fmt(accounting.netCashFlow)}
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Inventario al costo: {fmt(summary.inventoryValueAtCost)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PAYMENT_METHODS.map((pm) => (
              <div
                key={pm}
                className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] flex items-center justify-between gap-2"
              >
                <span className="text-xs font-medium text-[var(--text-muted)] truncate">{pm}</span>
                <span className="text-base font-semibold tabular-nums">
                  {fmt(accounting.byPaymentMethod[pm] || 0)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Sub-vista A: Libro de Ventas */}
      {subTab === 'movimientos' && (
        <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-medium">Libro diario de ventas</h3>
              <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                Cada pedido guardado aparece aquí automáticamente ordenado por fecha.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold tabular-nums bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              {accounting.filteredSales.length} registros
            </span>
          </div>

          {accounting.filteredSales.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-muted)] max-w-prose mx-auto leading-relaxed">
              No hay ventas registradas para este periodo. Guarda una nota en Pedidos para verla aquí.
            </p>
          ) : (
            <>
              {/* Lista Móvil */}
              <div className="md:hidden divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)]">
                {accounting.filteredSales.map((sale) => (
                  <div key={sale.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{sale.lotName}</div>
                        <div className="text-xs text-[var(--text-muted)] tabular-nums">
                          {sale.date} · {sale.quantity} pza(s) · {sale.paymentMethod}
                        </div>
                        {sale.notes && (
                          <div className="text-xs text-[var(--text-muted)] truncate">{sale.notes}</div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold tabular-nums">
                          {fmt(sale.quantity * sale.unitPrice)}
                        </div>
                        <div className="text-xs font-semibold text-[var(--success)] tabular-nums">
                          +{fmt(sale.quantity * (sale.unitPrice - sale.unitCost))}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end pt-1 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => onDeleteSale(sale.id)}
                      >
                        Anular
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabla Escritorio */}
              <div className="hidden md:block overflow-x-auto reyna-scroll">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="pb-3 pr-3">Fecha</th>
                      <th className="pb-3 px-3">Prenda / Lote</th>
                      <th className="pb-3 px-3 text-right">Cant.</th>
                      <th className="pb-3 px-3">Pago</th>
                      <th className="pb-3 px-3 text-right">Total</th>
                      <th className="pb-3 px-3 text-right">Ganancia</th>
                      <th className="pb-3 pl-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                    {accounting.filteredSales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="hover:bg-[var(--interactive)]/50 transition-colors motion-reduce:transition-none"
                      >
                        <td className="py-3 pr-3 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                          {sale.date}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold">{sale.lotName}</div>
                          {sale.notes && (
                            <div className="text-xs text-[var(--text-muted)]">{sale.notes}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {sale.quantity}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                            {sale.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {fmt(sale.quantity * sale.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[var(--success)] tabular-nums">
                          {fmt(sale.quantity * (sale.unitPrice - sale.unitCost))}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() => onDeleteSale(sale.id)}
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
          <div className="lg:col-span-5 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-medium">Registrar gasto</h3>
                <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                  Renta, luz, envíos, publicidad, sueldos o insumos.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-sm font-semibold tabular-nums bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                {fmt(accounting.expensesTotal)}
              </span>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-3">
              <div>
                <label htmlFor="exp-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Concepto
                </label>
                <input
                  id="exp-name"
                  type="text"
                  required
                  value={expName}
                  aria-label="Concepto del gasto"
                  placeholder="Ej. Renta del local"
                  className={`${FIELD_INPUT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  onChange={(e) => setExpName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-cat" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Categoría
                  </label>
                  <select
                    id="exp-cat"
                    value={expCat}
                    aria-label="Categoría del gasto"
                    className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="exp-type" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Tipo
                  </label>
                  <select
                    id="exp-type"
                    value={expType}
                    aria-label="Tipo de gasto"
                    className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onChange={(e) => setExpType(e.target.value as ExpenseType)}
                  >
                    <option value="Fijo">Fijo</option>
                    <option value="Variable">Variable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-date" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Fecha
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    required
                    value={expDate}
                    aria-label="Fecha del gasto"
                    className={`${FIELD_INPUT} tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onChange={(e) => setExpDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="exp-amount" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Monto ($)
                  </label>
                  <input
                    id="exp-amount"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={expAmount}
                    aria-label="Monto del gasto"
                    placeholder="0"
                    className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onChange={(e) => setExpAmount(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className={`${BTN_PRIMARY} w-full hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
                Añadir Gasto
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium">Historial de gastos</h3>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {accounting.filteredExpenses.length} gastos
              </span>
            </div>

            {accounting.filteredExpenses.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)] max-w-prose mx-auto leading-relaxed">
                No has registrado gastos en este periodo.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] max-h-[420px] overflow-y-auto pr-1 reyna-scroll">
                {accounting.filteredExpenses.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{exp.name}</div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {exp.date} · {exp.category} · {exp.type}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold tabular-nums">{fmt(exp.amount)}</span>
                      <button
                        type="button"
                        aria-label={`Eliminar gasto ${exp.name}`}
                        className={`${BTN_DANGER_SM} w-9 px-0 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => onDeleteExpense(exp.id)}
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

    </section>
  );
}
