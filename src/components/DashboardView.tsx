'use client';

import { CircleDollarSign, Scale, TrendingUp } from 'lucide-react';
import { FIELD_INPUT } from './ui/Primitives';
import { getCategoryLabel } from '@/lib/ui-helpers';
import type { MonthlySummary } from '@/types/modas-reyna';

interface DashboardViewProps {
  summary: MonthlySummary;
  targetMonthlyProfit: number;
  fmt: (v: number) => string;
  onTargetProfitChange: (val: number) => void;
}

export function DashboardView({
  summary,
  targetMonthlyProfit,
  fmt,
  onTargetProfitChange,
}: DashboardViewProps) {
  const isWinning = summary.netMonthlyProfit >= 0 && summary.totalPiecesSold > 0;
  const remaining = summary.piecesRemainingToBreakEven;
  const remainingLabel = remaining === 1 ? '1 pieza' : `${remaining} piezas`;
  const bestLot =
    summary.enrichedLots.length > 0
      ? [...summary.enrichedLots].sort((a, b) => b.profitPerPiece - a.profitPerPiece)[0]
      : null;
  const goalRemaining = Math.max(0, summary.goalPieces - summary.totalPiecesSold);

  return (
    <section className="space-y-6 reyna-animate-view">
      <div>
        <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Tu negocio este mes
        </h2>
      </div>

      {/* Hero Semáforo Mensual */}
      <div
        className={`p-6 sm:p-7 rounded-xl border border-[var(--border-subtle)] border-l-4 bg-[var(--surface-1)] shadow-[var(--shadow-sm)] ${
          isWinning ? 'border-l-[var(--success)]' : 'border-l-[var(--accent)]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                  isWinning
                    ? 'bg-[var(--success)] text-[var(--success-foreground)]'
                    : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                }`}
              >
                {isWinning ? 'Mes en ganancia' : 'Cubriendo gastos del mes'}
              </span>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {summary.totalPiecesSold} piezas vendidas
              </span>
            </div>

            <h3 className="reyna-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] leading-tight tabular-nums">
              {isWinning
                ? `Llevas ${fmt(summary.netMonthlyProfit)} libres después de pagar tus gastos`
                : remaining > 0
                ? `${remaining === 1 ? 'Te falta' : 'Te faltan'} ${remainingLabel} para cubrir tus gastos`
                : `Aún faltan ${fmt(Math.abs(summary.netMonthlyProfit))} para quedar tablas`}
            </h3>

            <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-prose leading-relaxed tabular-nums">
              {isWinning
                ? `Ya cubriste tus ${fmt(summary.totalExpenses)} de gastos fijos. A partir de ahora, cada prenda que vendas suma aprox. ${fmt(summary.avgProfitPerPiece)} directos a tu bolsa.`
                : `Tus prendas ya generaron ${fmt(summary.totalGrossProfit)} de ganancia. Con ${remainingLabel} más cubres tus gastos (${fmt(summary.totalExpenses)}) y empiezas a ganar libre.`}
            </p>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-[var(--text-muted)]">Meta para cubrir gastos del mes</span>
                <span className="font-semibold tabular-nums">
                  {summary.totalPiecesSold} / {summary.breakEvenPieces} pzs
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-[var(--interactive)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${
                    isWinning ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'
                  }`}
                  style={{ width: `${summary.breakEvenProgressPct.toFixed(1)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-3">
              <div className="pr-3">
                <span className="block text-xs text-[var(--text-muted)]">
                  Ganancia por prendas
                </span>
                <span className="text-base font-semibold tabular-nums">
                  {fmt(summary.totalGrossProfit)}
                </span>
              </div>
              <div className="pl-3">
                <span className="block text-xs text-[var(--text-muted)]">Gastos del mes</span>
                <span className="text-base font-semibold text-[var(--danger)] tabular-nums">
                  {fmt(summary.totalExpenses)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tira de 3 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
            <CircleDollarSign className="w-4 h-4 text-[var(--success)]" aria-hidden="true" />
            <span>Ganancia libre del mes</span>
          </div>
          <div
            className={`text-2xl font-semibold tabular-nums ${
              summary.netMonthlyProfit >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
            }`}
          >
            {summary.netMonthlyProfit >= 0 ? '+' : ''}
            {fmt(summary.netMonthlyProfit)}
          </div>
          <div className="text-xs text-[var(--text-muted)] tabular-nums">
            {summary.netMonthlyProfit >= 0
              ? 'Utilidad libre en mano'
              : `Faltan ${fmt(Math.abs(summary.netMonthlyProfit))}`}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
            <Scale className="w-4 h-4 text-[var(--warning)]" aria-hidden="true" />
            <span>Meta a alcanzar</span>
          </div>
          <div className="text-2xl font-semibold tabular-nums">{summary.breakEvenPieces} pzs</div>
          <div className="text-xs text-[var(--text-muted)] tabular-nums">
            {remaining === 0 ? 'Meta de equilibrio lograda' : `Faltan ${remaining} pzs`}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
            <TrendingUp className="w-4 h-4 text-[var(--secondary)]" aria-hidden="true" />
            <span>Ventas totales del mes</span>
          </div>
          <div className="text-2xl font-semibold tabular-nums">{fmt(summary.totalRevenue)}</div>
          <div className="text-xs text-[var(--text-muted)] tabular-nums">
            {summary.totalPiecesSold} vendidas de {summary.totalPiecesAvailable}
          </div>
        </div>
      </div>

      {/* Meta mensual */}
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div>
            <h3 className="text-base font-medium">Meta de ganancia libre mensual</h3>
            <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed mt-0.5">
              Escribe cuánto quieres ganar limpio después de pagar gastos.
            </p>
          </div>

          <div className="relative">
            <span
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--text-muted)] pointer-events-none"
              aria-hidden="true"
            >
              $
            </span>
            <input
              type="number"
              min={0}
              step={500}
              value={targetMonthlyProfit}
              aria-label="Meta mensual de ganancia libre"
              className={`${FIELD_INPUT} pl-8 py-2.5 text-lg font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => onTargetProfitChange(Number(e.target.value))}
            />
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-muted)] max-w-prose">
            {bestLot ? (
              <span>
                <strong className="text-[var(--text-primary)]">Tip rápido:</strong> Tu prenda más
                rentable es{' '}
                <strong className="text-[var(--text-primary)]">{bestLot.name}</strong> (
                <span className="tabular-nums">{fmt(bestLot.profitPerPiece)}</span>/pza y{' '}
                <strong className="text-[var(--accent)] tabular-nums">
                  {bestLot.roiPerPiece.toFixed(0)}% ROI
                </strong>
                ).
              </span>
            ) : (
              <span>
                Agrega tu primer lote para recibir consejos personalizados sobre tus precios y
                ganancias.
              </span>
            )}
          </p>
        </div>

        <div className="lg:col-span-6 p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-3">
          <div className="flex justify-between items-baseline">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Piezas que debes vender al mes:
            </span>
            <span className="text-xl font-semibold text-[var(--accent)] tabular-nums">
              {summary.goalPieces} pzs
            </span>
          </div>
          <div className="flex justify-between items-baseline text-xs">
            <span className="text-[var(--text-muted)]">Ritmo diario sugerido (26 días):</span>
            <span className="font-semibold tabular-nums">
              {summary.dailyGoalPieces.toFixed(1)} pzs / día
            </span>
          </div>
          <div className="flex justify-between items-baseline text-xs">
            <span className="text-[var(--text-muted)]">Te faltan por vender este mes:</span>
            <span className="font-semibold text-[var(--success)] tabular-nums">
              {goalRemaining === 0 ? 'Meta cumplida' : `${goalRemaining} pzs`}
            </span>
          </div>
        </div>
      </div>

      {/* Tabla comparativa */}
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
        <div>
          <h3 className="text-base font-medium">Comparativa de rentabilidad por prenda</h3>
          <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
            Descubre qué prenda te deja más dinero por pieza y cuál cubre más rápido tus gastos.
          </p>
        </div>
        <div className="overflow-x-auto reyna-scroll">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-[var(--border-strong)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="pb-3 pr-4">Prenda / Lote</th>
                <th className="pb-3 px-3 text-right">Costo / pza</th>
                <th className="pb-3 px-3 text-right">Precio venta</th>
                <th className="pb-3 px-3 text-right">Ganas / pza</th>
                <th className="pb-3 px-3 text-right">ROI / pza</th>
                <th className="pb-3 pl-3 text-right">Para cubrir el mes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {summary.enrichedLots.map((lot) => (
                <tr
                  key={lot.id}
                  className="hover:bg-[var(--interactive)]/50 transition-colors motion-reduce:transition-none"
                >
                  <td className="py-3.5 pr-4 font-semibold">
                    <span>{lot.name}</span>
                    <span className="ml-1.5 text-xs font-medium text-[var(--text-muted)]">
                      ({getCategoryLabel(lot.category)})
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right text-[var(--text-muted)] tabular-nums">
                    {fmt(lot.unitCost)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-medium tabular-nums">
                    {fmt(lot.salePrice)}
                  </td>
                  <td
                    className={`py-3.5 px-3 text-right font-semibold tabular-nums ${
                      lot.profitPerPiece >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {fmt(lot.profitPerPiece)}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        lot.roiPerPiece >= 80
                          ? 'text-[var(--success)]'
                          : lot.roiPerPiece >= 45
                          ? 'text-[var(--warning)]'
                          : 'text-[var(--danger)]'
                      }`}
                    >
                      {lot.roiPerPiece.toFixed(0)}%
                    </span>
                  </td>
                  <td className="py-3.5 pl-3 text-right font-semibold tabular-nums">
                    {lot.profitPerPiece > 0
                      ? `${Math.ceil(summary.totalExpenses / lot.profitPerPiece)} pzs`
                      : 'No cubre'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
