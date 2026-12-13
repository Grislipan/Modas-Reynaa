'use client';

import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
} from './ui/Primitives';
import type {
  CvuInputs,
  CvuInterpretation,
  CvuResult,
  CvuScenario,
  ThemeMode,
} from '@/types/modas-reyna';

interface CvuViewProps {
  inputs: CvuInputs;
  cvu: CvuResult;
  interpretations: CvuInterpretation;
  scenarios: CvuScenario[];
  theme: ThemeMode;
  fmt: (v: number) => string;
  onManualChange: (patch: Partial<CvuInputs>) => void;
  onSyncReal: () => void;
  onCopyAnalysis: () => void;
  onApplyScenario: (key: CvuScenario['key']) => void;
}

function CvuChartSvg({
  cvu,
  fmt,
}: {
  cvu: CvuResult;
  fmt: (v: number) => string;
  isDark?: boolean;
}) {
  const W = 640;
  const H = 290;
  const pad = { top: 26, right: 26, bottom: 42, left: 76 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const baseMaxQ = Math.max(
    10,
    cvu.currentVolume,
    cvu.isViable && cvu.breakEvenUnits !== null ? cvu.breakEvenUnits : 0,
    cvu.isViable && cvu.goalUnits
      ? Math.min(cvu.goalUnits, (cvu.breakEvenUnits || 20) * 2.4)
      : 0
  );
  const maxQ = Math.max(10, Math.ceil(baseMaxQ * 1.22));
  const maxRev = cvu.price * maxQ;
  const maxCost = cvu.fixedCosts + cvu.variableCost * maxQ;
  const maxY = Math.max(100, Math.max(maxRev, maxCost) * 1.12);

  const mapX = (q: number) => pad.left + (Math.max(0, Math.min(maxQ, q)) / maxQ) * plotW;
  const mapY = (val: number) =>
    pad.top + plotH - (Math.max(0, Math.min(maxY, val)) / maxY) * plotH;

  const y0 = mapY(0);
  const yFc = mapY(cvu.fixedCosts);
  const yRevEnd = mapY(maxRev);
  const yCostEnd = mapY(maxCost);
  const x0 = mapX(0);
  const xEnd = mapX(maxQ);

  const gridLines = [0, 1, 2, 3, 4].map((i) => {
    const val = (maxY / 4) * i;
    const y = mapY(val);
    return { i, y, label: fmt(val) };
  });

  const xLabels = [0, 1, 2, 3, 4].map((i) => {
    const qVal = Math.round((maxQ / 4) * i);
    const x = mapX(qVal);
    return { i, x, qVal };
  });

  const showBeMarker =
    cvu.isViable &&
    cvu.breakEvenExact !== null &&
    cvu.breakEvenSales !== null &&
    cvu.breakEvenExact <= maxQ;

  const xPe = showBeMarker ? mapX(cvu.breakEvenExact as number) : 0;
  const yPe = showBeMarker ? mapY(cvu.breakEvenSales as number) : 0;
  const labelAnchor = xPe > W - 165 ? 'end' : 'start';
  const labelOffsetX = xPe > W - 165 ? -10 : 10;
  const labelY = Math.max(pad.top + 16, yPe - 12);

  const xCur = mapX(cvu.currentVolume);
  const yCurRev = mapY(cvu.totalSales);
  const curAnchor = xCur > W - 115 ? 'end' : 'start';
  const curOffset = xCur > W - 115 ? -8 : 8;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto"
      role="img"
      aria-label="Gráfica del modelo Costo Volumen Utilidad"
    >
      {gridLines.map((g) => (
        <g key={`grid-${g.i}`}>
          <line
            x1={pad.left}
            y1={g.y}
            x2={xEnd}
            y2={g.y}
            stroke="var(--border-subtle)"
            strokeDasharray="4 4"
          />
          <text
            x={pad.left - 10}
            y={g.y + 4}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize={10}
            fontWeight={600}
          >
            {g.label}
          </text>
        </g>
      ))}

      {showBeMarker ? (
        <>
          {(cvu.breakEvenExact as number) > 0 && (
            <polygon
              points={`${x0.toFixed(1)},${yFc.toFixed(1)} ${xPe.toFixed(1)},${yPe.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)}`}
              fill="var(--danger)"
              fillOpacity={0.1}
            />
          )}
          <polygon
            points={`${xPe.toFixed(1)},${yPe.toFixed(1)} ${xEnd.toFixed(1)},${yRevEnd.toFixed(1)} ${xEnd.toFixed(1)},${yCostEnd.toFixed(1)}`}
            fill="var(--success)"
            fillOpacity={0.14}
          />
        </>
      ) : (
        <polygon
          points={`${x0.toFixed(1)},${yFc.toFixed(1)} ${xEnd.toFixed(1)},${yCostEnd.toFixed(1)} ${xEnd.toFixed(1)},${yRevEnd.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)}`}
          fill="var(--danger)"
          fillOpacity={0.1}
        />
      )}

      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={y0}
        stroke="var(--border-strong)"
        strokeWidth={1.5}
      />
      <line
        x1={pad.left}
        y1={y0}
        x2={xEnd}
        y2={y0}
        stroke="var(--border-strong)"
        strokeWidth={1.5}
      />

      <line
        x1={x0}
        y1={yFc}
        x2={xEnd}
        y2={yFc}
        stroke="var(--info)"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line
        x1={x0}
        y1={yFc}
        x2={xEnd}
        y2={yCostEnd}
        stroke="var(--danger)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <line
        x1={x0}
        y1={y0}
        x2={xEnd}
        y2={yRevEnd}
        stroke="var(--success)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />

      <line
        x1={xCur}
        y1={pad.top}
        x2={xCur}
        y2={y0}
        stroke="var(--accent)"
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <circle
        cx={xCur}
        cy={yCurRev}
        r={5.5}
        fill="var(--accent)"
        stroke="var(--surface-elevated)"
        strokeWidth={2.5}
      />
      <text
        x={xCur + curOffset}
        y={pad.top + 12}
        textAnchor={curAnchor}
        fill="var(--accent)"
        fontSize={11}
        fontWeight={700}
      >
        Hoy: {cvu.currentVolume} pzs
      </text>

      {showBeMarker && (
        <g>
          <line
            x1={xPe}
            y1={yPe}
            x2={xPe}
            y2={y0}
            stroke="var(--warning)"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
          <circle
            cx={xPe}
            cy={yPe}
            r={6}
            fill="var(--warning)"
            stroke="var(--surface-elevated)"
            strokeWidth={2.5}
          />
          <text
            x={xPe + labelOffsetX}
            y={labelY}
            textAnchor={labelAnchor}
            fill="var(--warning)"
            fontSize={11}
            fontWeight={700}
          >
            Equilibrio: {cvu.breakEvenUnits} pzs
          </text>
        </g>
      )}

      {xLabels.map((lbl) => (
        <text
          key={`xlbl-${lbl.i}`}
          x={lbl.x}
          y={H - 16}
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize={10}
          fontWeight={600}
        >
          {lbl.qVal} pzs
        </text>
      ))}

      <text
        x={(pad.left + xEnd) / 2}
        y={H - 2}
        textAnchor="middle"
        fill="var(--text-muted)"
        fontSize={10}
        fontWeight={600}
      >
        Cantidad de prendas vendidas al mes (Q)
      </text>
    </svg>
  );
}

export function CvuView({
  inputs,
  cvu,
  interpretations,
  scenarios,
  theme,
  fmt,
  onManualChange,
  onSyncReal,
  onCopyAnalysis,
  onApplyScenario,
}: CvuViewProps) {
  return (
    <section className="space-y-6">
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              Modelo CVU
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                inputs.useRealData
                  ? 'bg-[var(--success-soft)] text-[var(--success)]'
                  : 'bg-[var(--warning-soft)] text-[var(--warning)]'
              }`}
            >
              {inputs.useRealData ? 'Sincronizado con tu tienda' : 'Simulación personalizada'}
            </span>
          </div>
          <h2 className="reyna-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Costo · Volumen · Utilidad (Explicado Fácil)
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
            Ajusta cualquier cifra o carga tus datos reales para conocer tu punto exacto de
            equilibrio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onSyncReal}>
            Cargar Datos Reales
          </button>
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onCopyAnalysis}>
            Copiar Análisis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-5">
          <div>
            <h3 className="text-base font-medium">1. Tus datos clave</h3>
            <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
              Cambia cualquier número y todo se recalcula al instante.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="cvu-price" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Precio por pieza (P)
              </label>
              <input
                id="cvu-price"
                type="number"
                min={0}
                step={5}
                value={inputs.price}
                aria-label="Precio por pieza"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ price: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="cvu-var" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Costo variable / pza (CVu)
              </label>
              <input
                id="cvu-var"
                type="number"
                min={0}
                step={5}
                value={inputs.variableCost}
                aria-label="Costo variable por pieza"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ variableCost: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="cvu-fc" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Gastos fijos del mes (CF)
              </label>
              <input
                id="cvu-fc"
                type="number"
                min={0}
                step={100}
                value={inputs.fixedCosts}
                aria-label="Gastos fijos del mes"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ fixedCosts: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="cvu-vol" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Piezas que vendes hoy (Q)
              </label>
              <input
                id="cvu-vol"
                type="number"
                min={0}
                step={1}
                value={inputs.currentVolume}
                aria-label="Piezas vendidas al mes"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ currentVolume: Number(e.target.value) })}
              />
            </div>
            <div>
              <label
                htmlFor="cvu-goal"
                className="block text-xs font-semibold text-[var(--success)] mb-1"
              >
                Utilidad deseada (U)
              </label>
              <input
                id="cvu-goal"
                type="number"
                min={0}
                step={500}
                value={inputs.targetProfit}
                aria-label="Utilidad deseada"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ targetProfit: Number(e.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="cvu-tax" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Impuestos (% opcional)
              </label>
              <input
                id="cvu-tax"
                type="number"
                min={0}
                max={60}
                step={1}
                value={inputs.taxRate}
                aria-label="Tasa de impuestos"
                className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => onManualChange({ taxRate: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-2 text-xs sm:text-sm">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Resumen de tu mes (Costeo Variable)
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)] tabular-nums">
                Ventas ({cvu.currentVolume} pzs × {fmt(cvu.price)})
              </span>
              <span className="font-semibold tabular-nums">{fmt(cvu.totalSales)}</span>
            </div>
            <div className="flex justify-between text-[var(--danger)]">
              <span>(−) Costo de prendas vendidas</span>
              <span className="font-semibold tabular-nums">-{fmt(cvu.totalVariableCosts)}</span>
            </div>
            <div className="flex justify-between font-semibold border-t border-[var(--border-subtle)] pt-1.5">
              <span>(=) Margen de Contribución Total</span>
              <span className="tabular-nums">{fmt(cvu.totalContributionMargin)}</span>
            </div>
            <div className="flex justify-between text-[var(--danger)]">
              <span>(−) Gastos fijos del mes</span>
              <span className="font-semibold tabular-nums">-{fmt(cvu.fixedCosts)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold border-t border-[var(--border-subtle)] pt-2">
              <span>(=) Utilidad Operativa</span>
              <span
                className={`tabular-nums ${
                  cvu.operatingProfit >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                }`}
              >
                {cvu.operatingProfit >= 0 ? '+' : ''}
                {fmt(cvu.operatingProfit)}
              </span>
            </div>
            {cvu.taxRate > 0 && (
              <div className="flex justify-between text-xs font-semibold text-[var(--accent)]">
                <span>(=) Utilidad Neta (después de impuestos)</span>
                <span className="tabular-nums">
                  {cvu.netProfitAfterTax >= 0 ? '+' : ''}
                  {fmt(cvu.netProfitAfterTax)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
              <span className="block text-xs font-medium text-[var(--text-muted)]">Margen / Pieza</span>
              <div className="text-xl font-semibold mt-1 text-[var(--accent)] tabular-nums">
                {fmt(cvu.mcUnit)}
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {cvu.mcPct.toFixed(1)}% de la venta
              </span>
            </div>
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
              <span className="block text-xs font-medium text-[var(--text-muted)]">Equilibrio</span>
              <div className="text-xl font-semibold mt-1 tabular-nums">
                {cvu.isViable ? `${cvu.breakEvenUnits} pzs` : 'No viable'}
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {cvu.isViable ? `Ventas: ${fmt(cvu.breakEvenSales ?? 0)}` : 'Sube precio'}
              </span>
            </div>
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
              <span className="block text-xs font-medium text-[var(--text-muted)]">
                Colchón (Seg.)
              </span>
              <div
                className={`text-xl font-semibold mt-1 tabular-nums ${
                  cvu.isViable && (cvu.safetyMarginUnits ?? -1) >= 0
                    ? 'text-[var(--success)]'
                    : 'text-[var(--danger)]'
                }`}
              >
                {cvu.isViable
                  ? `${(cvu.safetyMarginUnits ?? 0) >= 0 ? '+' : ''}${cvu.safetyMarginUnits} pzs`
                  : 'N/A'}
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {cvu.isViable
                  ? (cvu.safetyMarginExactUnits ?? -1) >= 0
                    ? `${(cvu.safetyMarginPct ?? 0).toFixed(1)}% de colchón`
                    : 'Debajo equilibrio'
                  : 'Margen negativo'}
              </span>
            </div>
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
              <span className="block text-xs font-medium text-[var(--text-muted)]">Para tu meta</span>
              <div className="text-xl font-semibold mt-1 text-[var(--success)] tabular-nums">
                {cvu.isViable ? `${cvu.goalUnits} pzs` : 'No viable'}
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {cvu.isViable ? `Ventas: ${fmt(cvu.goalSales ?? 0)}` : 'Ajusta margen'}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-medium">
                  Mapa visual de ganancias y pérdidas
                </h3>
                <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                  Donde se cruzan las líneas es tu punto exacto de equilibrio.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--success)]" aria-hidden="true" />
                  <span>Ingresos</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--danger)]" aria-hidden="true" />
                  <span>Costos Totales</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--info)]" aria-hidden="true" />
                  <span>Fijos</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[var(--accent)]" aria-hidden="true" />
                  <span>Hoy</span>
                </span>
              </div>
            </div>
            <div className="w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2">
              <CvuChartSvg cvu={cvu} fmt={fmt} isDark={theme === 'dark'} />
            </div>
          </div>
        </div>
      </div>

      {/* Interpretación Paso a Paso */}
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Lectura directa y sin enredos
            </span>
            <h3 className="text-lg sm:text-xl font-bold mt-0.5">
              2. ¿Qué significan exactamente tus números?
            </h3>
          </div>
          <span
            className={`px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
              interpretations.statusTone === 'emerald'
                ? 'bg-[var(--success)] text-[var(--success-foreground)]'
                : interpretations.statusTone === 'amber'
                ? 'bg-[var(--warning)] text-[var(--warning-foreground)]'
                : 'bg-[var(--danger)] text-[var(--danger-foreground)]'
            }`}
          >
            {interpretations.statusLabel}
          </span>
        </div>

        <div
          className={`p-4 sm:p-5 rounded-lg border text-sm sm:text-base leading-relaxed ${
            interpretations.bannerTone === 'emerald'
              ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--success)]'
              : interpretations.bannerTone === 'amber'
              ? 'bg-[var(--warning-soft)] border-[var(--warning)]/30 text-[var(--warning)]'
              : 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)]'
          }`}
        >
          <p className="max-w-prose leading-relaxed tabular-nums">{interpretations.bannerText}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interpretations.cards.map((c) => (
            <div
              key={c.badge}
              className="p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-1.5"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {c.badge}
              </span>
              <h4 className="text-sm sm:text-base font-semibold">{c.title}</h4>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Escenarios de Sensibilidad */}
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-medium">
            3. ¿Qué palanca te conviene mover primero?
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
            Comparamos 4 decisiones concretas sobre tus datos actuales.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarios.map((sc) => (
            <div
              key={sc.key}
              className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                sc.isBest
                  ? 'bg-[var(--success-soft)]/60 border-[var(--success)]/50'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold">{sc.label}</span>
                  {sc.isBest && (
                    <span className="text-xs font-semibold text-[var(--success)] uppercase tracking-wider">
                      Recomendado
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 max-w-prose leading-relaxed">
                  {sc.desc}
                </p>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Mejora utilidad:</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      sc.delta >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {sc.delta >= 0 ? '+' : ''}
                    {fmt(sc.delta)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Nuevo equilibrio:</span>
                  <span className="font-semibold text-[var(--accent)] tabular-nums">
                    {sc.res.isViable ? `${sc.res.breakEvenUnits} pzs` : 'No viable'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={`${BTN_SECONDARY_SM} w-full hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onClick={() => onApplyScenario(sc.key)}
              >
                Probar este escenario
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
