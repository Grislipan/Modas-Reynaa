'use client';

import {
  CircleDollarSign,
  Plus,
  Scale,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { getCategoryLabel, getRoiBadgeClass } from '@/lib/ui-helpers';
import type { AppTab, MonthlySummary } from '@/types/modas-reyna';

interface DashboardViewProps {
  summary: MonthlySummary;
  targetMonthlyProfit: number;
  fmt: (v: number) => string;
  onQuickSell: (lotId: string, delta: 1 | -1) => void;
  onTargetProfitChange: (val: number) => void;
  onOpenLotModal: (lotId?: string) => void;
  onOpenSaleModal: (lotId?: string) => void;
  onNavigate: (tab: AppTab) => void;
}

export function DashboardView({
  summary,
  targetMonthlyProfit,
  fmt,
  onQuickSell,
  onTargetProfitChange,
  onOpenLotModal,
  onOpenSaleModal,
  onNavigate,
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
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mr-badge-brand mb-2">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Panel de tu boutique
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Así va tu negocio este mes
          </h2>
          <p className="text-sm mr-text-secondary mt-1">
            Revisa al instante si ya cubriste tus gastos, tus ventas y tu rentabilidad.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-primary text-sm font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nota de Pedido
          </button>
          <button
            type="button"
            onClick={() => onOpenSaleModal()}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-sm font-bold cursor-pointer"
          >
            Registrar Venta
          </button>
          <button
            type="button"
            onClick={() => onOpenLotModal()}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-sm font-bold cursor-pointer"
          >
            + Nuevo Lote
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-sm font-bold cursor-pointer"
          >
            Modelo CVU
          </button>
        </div>
      </div>

      {/* Hero Semáforo Mensual */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border shadow-sm transition-all ${
          isWinning
            ? 'border-emerald-200/90 dark:border-emerald-900/70 bg-gradient-to-br from-emerald-50 via-white to-fuchsia-50/40 dark:from-emerald-950/35 dark:via-[#191122] dark:to-purple-950/30'
            : 'border-fuchsia-200/90 dark:border-purple-800/80 bg-gradient-to-br from-pink-50/80 via-white to-purple-50/80 dark:from-pink-950/25 dark:via-[#191122] dark:to-purple-950/35'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white ${
                  isWinning ? 'bg-emerald-600' : 'mr-brand-gradient'
                }`}
              >
                {isWinning ? 'Mes en ganancia' : 'Cubriendo gastos del mes'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold mr-subtle mr-tabular">
                {summary.totalPiecesSold} piezas vendidas
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {isWinning
                ? `Llevas ${fmt(summary.netMonthlyProfit)} libres después de pagar tus gastos`
                : remaining > 0
                ? `${remaining === 1 ? 'Te falta' : 'Te faltan'} ${remainingLabel} para cubrir tus gastos`
                : `Aún faltan ${fmt(Math.abs(summary.netMonthlyProfit))} para quedar tablas`}
            </h3>

            <p className="text-sm sm:text-base mr-text-secondary leading-relaxed">
              {isWinning
                ? `Ya cubriste tus ${fmt(summary.totalExpenses)} de gastos fijos. A partir de ahora, cada prenda que vendas suma aprox. ${fmt(summary.avgProfitPerPiece)} directos a tu bolsa.`
                : `Tus prendas ya generaron ${fmt(summary.totalGrossProfit)} de ganancia. Con ${remainingLabel} más cubres tus gastos (${fmt(summary.totalExpenses)}) y empiezas a ganar libre.`}
            </p>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl mr-card space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="mr-text-secondary">Meta para cubrir gastos del mes</span>
              <span className="mr-tabular">
                {summary.totalPiecesSold} / {summary.breakEvenPieces} pzs
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-purple-100 dark:bg-purple-950/70 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isWinning ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'mr-brand-gradient'
                }`}
                style={{ width: `${summary.breakEvenProgressPct.toFixed(1)}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl mr-subtle">
                <span className="block text-[11px] font-semibold mr-text-secondary">
                  Ganancia por prendas
                </span>
                <span className="text-base font-extrabold mr-tabular">
                  {fmt(summary.totalGrossProfit)}
                </span>
              </div>
              <div className="p-3 rounded-xl mr-subtle">
                <span className="block text-[11px] font-semibold mr-text-secondary">
                  Gastos del mes
                </span>
                <span className="text-base font-extrabold text-rose-600 dark:text-rose-400 mr-tabular">
                  {fmt(summary.totalExpenses)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl mr-card space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CircleDollarSign className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold mr-text-secondary">Ganancia libre del mes</p>
          <p
            className={`text-2xl font-extrabold mr-tabular ${
              summary.netMonthlyProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.netMonthlyProfit >= 0 ? '+' : ''}
            {fmt(summary.netMonthlyProfit)}
          </p>
          <p className="text-[11px] mr-text-secondary">
            {summary.netMonthlyProfit >= 0
              ? 'Utilidad libre en mano'
              : `Faltan ${fmt(Math.abs(summary.netMonthlyProfit))}`}
          </p>
        </div>

        <div className="p-5 rounded-3xl mr-card space-y-2">
          <div className="w-10 h-10 rounded-2xl mr-badge-brand flex items-center justify-center">
            <Tag className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold mr-text-secondary">ROI promedio por pieza</p>
          <p className="text-2xl font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
            {summary.avgRoiPerPiece.toFixed(0)}%
          </p>
          <p className="text-[11px] mr-text-secondary">
            Ganas {fmt(summary.avgProfitPerPiece)} / prenda
          </p>
        </div>

        <div className="p-5 rounded-3xl mr-card space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold mr-text-secondary">Piezas para quedar tablas</p>
          <p className="text-2xl font-extrabold mr-tabular">{summary.breakEvenPieces} pzs</p>
          <p className="text-[11px] mr-text-secondary">
            {remaining === 0 ? 'Meta de equilibrio lograda' : `Faltan ${remaining} pzs`}
          </p>
        </div>

        <div className="p-5 rounded-3xl mr-card space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold mr-text-secondary">Ventas totales del mes</p>
          <p className="text-2xl font-extrabold mr-tabular">{fmt(summary.totalRevenue)}</p>
          <p className="text-[11px] mr-text-secondary">
            {summary.totalPiecesSold} vendidas de {summary.totalPiecesAvailable}
          </p>
        </div>
      </div>

      {/* Venta rápida + Meta mensual */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-3xl mr-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold">Registro rápido de ventas</h3>
              <p className="text-xs mr-text-secondary">
                Toca +1 al vender una prenda; se registra automático en Contabilidad y Sheets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:underline cursor-pointer shrink-0"
            >
              Ver todos
            </button>
          </div>

          {summary.enrichedLots.length === 0 ? (
            <p className="py-8 text-center text-sm mr-text-secondary">
              Aún no tienes lotes registrados. Toca &quot;+ Nuevo Lote&quot; para empezar.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.enrichedLots.map((lot) => (
                <div
                  key={lot.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl mr-subtle hover:border-fuchsia-300 dark:hover:border-fuchsia-700 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-fuchsia-600 dark:text-fuchsia-300 shrink-0">
                      <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{lot.name}</p>
                      <p className="text-xs mr-text-secondary">
                        Ganas{' '}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {fmt(lot.profitPerPiece)}
                        </strong>
                        /pza · Quedan <strong>{lot.remainingPieces}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickSell(lot.id, -1)}
                      disabled={lot.soldPieces <= 0}
                      aria-label={`Restar una pieza vendida de ${lot.name}`}
                      className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl mr-btn-secondary font-extrabold text-sm disabled:opacity-35 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-7 text-center text-sm font-extrabold mr-tabular">
                      {lot.soldPieces}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuickSell(lot.id, 1)}
                      disabled={lot.remainingPieces <= 0}
                      aria-label={`Sumar una pieza vendida de ${lot.name}`}
                      className="px-3.5 h-10 sm:h-9 rounded-xl mr-btn-primary font-bold text-xs disabled:opacity-35 cursor-pointer"
                    >
                      +1
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-3xl mr-card flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-extrabold">Meta de ganancia libre mensual</h3>
              <p className="text-xs mr-text-secondary mt-0.5">
                Escribe cuánto quieres ganar limpio después de pagar gastos.
              </p>
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold mr-text-secondary">
                $
              </span>
              <input
                type="number"
                min={0}
                step={500}
                value={targetMonthlyProfit}
                onChange={(e) => onTargetProfitChange(Number(e.target.value))}
                aria-label="Meta mensual de ganancia libre"
                className="w-full pl-9 pr-4 py-3 rounded-2xl mr-input text-lg font-extrabold mr-tabular"
              />
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/25 dark:to-purple-950/35 border border-fuchsia-200/70 dark:border-purple-800/70 space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-semibold mr-text-secondary">
                  Piezas que debes vender al mes:
                </span>
                <span className="text-xl font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                  {summary.goalPieces} pzs
                </span>
              </div>
              <div className="flex justify-between items-baseline text-xs">
                <span className="mr-text-secondary">Ritmo diario sugerido (26 días):</span>
                <span className="font-bold mr-tabular">
                  {summary.dailyGoalPieces.toFixed(1)} pzs / día
                </span>
              </div>
              <div className="flex justify-between items-baseline text-xs">
                <span className="mr-text-secondary">Te faltan por vender este mes:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-tabular">
                  {goalRemaining === 0 ? 'Meta cumplida' : `${goalRemaining} pzs`}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl mr-subtle text-xs leading-relaxed mr-text-secondary">
            {bestLot ? (
              <span>
                <strong className="text-[var(--text-primary)]">Tip rápido:</strong> Tu prenda más
                rentable es{' '}
                <strong className="text-[var(--text-primary)]">{bestLot.name}</strong> (
                {fmt(bestLot.profitPerPiece)}/pza y{' '}
                <strong className="text-fuchsia-700 dark:text-fuchsia-300">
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
          </div>
        </div>
      </div>

      {/* Tabla comparativa */}
      <div className="p-6 rounded-3xl mr-card space-y-4">
        <div>
          <h3 className="text-base font-extrabold">Comparativa de rentabilidad por prenda</h3>
          <p className="text-xs mr-text-secondary">
            Descubre qué prenda te deja más dinero por pieza y cuál cubre más rápido tus gastos.
          </p>
        </div>
        <div className="overflow-x-auto mr-scroll">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider mr-text-secondary">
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
                <tr key={lot.id} className="hover:bg-[var(--bg-subtle)]/70 transition">
                  <td className="py-3.5 pr-4 font-bold">
                    <span>{lot.name}</span>
                    <span className="ml-1.5 text-[11px] font-semibold mr-text-secondary">
                      ({getCategoryLabel(lot.category)})
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right mr-text-secondary mr-tabular">
                    {fmt(lot.unitCost)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold mr-tabular">
                    {fmt(lot.salePrice)}
                  </td>
                  <td
                    className={`py-3.5 px-3 text-right font-extrabold mr-tabular ${
                      lot.profitPerPiece >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600'
                    }`}
                  >
                    {fmt(lot.profitPerPiece)}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-extrabold mr-tabular ${getRoiBadgeClass(
                        lot.roiPerPiece
                      )}`}
                    >
                      {lot.roiPerPiece.toFixed(0)}%
                    </span>
                  </td>
                  <td className="py-3.5 pl-3 text-right font-bold mr-tabular">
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
