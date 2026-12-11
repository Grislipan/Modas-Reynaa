'use client';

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
  isDark,
}: {
  cvu: CvuResult;
  fmt: (v: number) => string;
  isDark: boolean;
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

  const textColor = isDark ? '#D8C7E8' : '#4C365C';
  const currentDotColor = isDark ? '#C084FC' : '#7E22CE';
  const eqLabelColor = isDark ? '#FBBF24' : '#B45309';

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
            stroke={textColor}
            strokeOpacity={0.14}
            strokeDasharray="4 4"
          />
          <text
            x={pad.left - 10}
            y={g.y + 4}
            textAnchor="end"
            fill={textColor}
            fillOpacity={0.78}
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
              fill="#EC4899"
              fillOpacity={0.12}
            />
          )}
          <polygon
            points={`${xPe.toFixed(1)},${yPe.toFixed(1)} ${xEnd.toFixed(1)},${yRevEnd.toFixed(1)} ${xEnd.toFixed(1)},${yCostEnd.toFixed(1)}`}
            fill="#10B981"
            fillOpacity={0.15}
          />
        </>
      ) : (
        <polygon
          points={`${x0.toFixed(1)},${yFc.toFixed(1)} ${xEnd.toFixed(1)},${yCostEnd.toFixed(1)} ${xEnd.toFixed(1)},${yRevEnd.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)}`}
          fill="#EC4899"
          fillOpacity={0.12}
        />
      )}

      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={y0}
        stroke={textColor}
        strokeOpacity={0.28}
        strokeWidth={1.5}
      />
      <line
        x1={pad.left}
        y1={y0}
        x2={xEnd}
        y2={y0}
        stroke={textColor}
        strokeOpacity={0.28}
        strokeWidth={1.5}
      />

      <line
        x1={x0}
        y1={yFc}
        x2={xEnd}
        y2={yFc}
        stroke="#A855F7"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line
        x1={x0}
        y1={yFc}
        x2={xEnd}
        y2={yCostEnd}
        stroke="#EC4899"
        strokeWidth={2.75}
        strokeLinecap="round"
      />
      <line
        x1={x0}
        y1={y0}
        x2={xEnd}
        y2={yRevEnd}
        stroke="#10B981"
        strokeWidth={2.75}
        strokeLinecap="round"
      />

      <line
        x1={xCur}
        y1={pad.top}
        x2={xCur}
        y2={y0}
        stroke={currentDotColor}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <circle
        cx={xCur}
        cy={yCurRev}
        r={5.5}
        fill={currentDotColor}
        stroke="#FFFFFF"
        strokeWidth={2.5}
      />
      <text
        x={xCur + curOffset}
        y={pad.top + 12}
        textAnchor={curAnchor}
        fill={currentDotColor}
        fontSize={11}
        fontWeight={800}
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
            stroke="#F59E0B"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
          <circle cx={xPe} cy={yPe} r={6} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={2.5} />
          <text
            x={xPe + labelOffsetX}
            y={labelY}
            textAnchor={labelAnchor}
            fill={eqLabelColor}
            fontSize={11}
            fontWeight={800}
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
          fill={textColor}
          fillOpacity={0.78}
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
        fill={textColor}
        fillOpacity={0.65}
        fontSize={10}
        fontWeight={700}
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
      <div className="p-6 rounded-3xl mr-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider mr-badge-brand">
              Modelo CVU
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                inputs.useRealData
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {inputs.useRealData ? 'Sincronizado con tu tienda' : 'Simulación personalizada'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Costo · Volumen · Utilidad (Explicado Fácil)
          </h2>
          <p className="text-xs sm:text-sm mr-text-secondary">
            Ajusta cualquier cifra o carga tus datos reales para conocer tu punto exacto de
            equilibrio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSyncReal}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-primary text-xs sm:text-sm font-bold cursor-pointer"
          >
            Cargar Datos Reales
          </button>
          <button
            type="button"
            onClick={onCopyAnalysis}
            className="px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer"
          >
            Copiar Análisis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-3xl mr-card space-y-5">
          <div>
            <h3 className="text-base font-extrabold">1. Tus datos clave</h3>
            <p className="text-xs mr-text-secondary">
              Cambia cualquier número y todo se recalcula al instante.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="cvu-price" className="block text-xs font-bold mr-text-secondary mb-1">
                Precio por pieza (P)
              </label>
              <input
                id="cvu-price"
                type="number"
                min={0}
                step={5}
                value={inputs.price}
                onChange={(e) => onManualChange({ price: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="cvu-var" className="block text-xs font-bold mr-text-secondary mb-1">
                Costo variable / pza (CVu)
              </label>
              <input
                id="cvu-var"
                type="number"
                min={0}
                step={5}
                value={inputs.variableCost}
                onChange={(e) => onManualChange({ variableCost: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="cvu-fc" className="block text-xs font-bold mr-text-secondary mb-1">
                Gastos fijos del mes (CF)
              </label>
              <input
                id="cvu-fc"
                type="number"
                min={0}
                step={100}
                value={inputs.fixedCosts}
                onChange={(e) => onManualChange({ fixedCosts: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="cvu-vol" className="block text-xs font-bold mr-text-secondary mb-1">
                Piezas que vendes hoy (Q)
              </label>
              <input
                id="cvu-vol"
                type="number"
                min={0}
                step={1}
                value={inputs.currentVolume}
                onChange={(e) => onManualChange({ currentVolume: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label
                htmlFor="cvu-goal"
                className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1"
              >
                Utilidad deseada (U)
              </label>
              <input
                id="cvu-goal"
                type="number"
                min={0}
                step={500}
                value={inputs.targetProfit}
                onChange={(e) => onManualChange({ targetProfit: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-extrabold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="cvu-tax" className="block text-xs font-bold mr-text-secondary mb-1">
                Impuestos (% opcional)
              </label>
              <input
                id="cvu-tax"
                type="number"
                min={0}
                max={60}
                step={1}
                value={inputs.taxRate}
                onChange={(e) => onManualChange({ taxRate: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl mr-subtle space-y-2 text-xs sm:text-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider mr-text-secondary">
              Resumen de tu mes (Costeo Variable)
            </p>
            <div className="flex justify-between">
              <span className="mr-text-secondary">
                Ventas ({cvu.currentVolume} pzs × {fmt(cvu.price)})
              </span>
              <span className="font-bold mr-tabular">{fmt(cvu.totalSales)}</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>(−) Costo de prendas vendidas</span>
              <span className="font-bold mr-tabular">-{fmt(cvu.totalVariableCosts)}</span>
            </div>
            <div className="flex justify-between font-bold border-t border-[var(--border-subtle)] pt-1.5">
              <span>(=) Margen de Contribución Total</span>
              <span className="mr-tabular">{fmt(cvu.totalContributionMargin)}</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>(−) Gastos fijos del mes</span>
              <span className="font-bold mr-tabular">-{fmt(cvu.fixedCosts)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold border-t border-[var(--border-subtle)] pt-2">
              <span>(=) Utilidad Operativa</span>
              <span
                className={`mr-tabular ${
                  cvu.operatingProfit >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {cvu.operatingProfit >= 0 ? '+' : ''}
                {fmt(cvu.operatingProfit)}
              </span>
            </div>
            {cvu.taxRate > 0 && (
              <div className="flex justify-between text-xs font-bold text-purple-700 dark:text-purple-300">
                <span>(=) Utilidad Neta (después de impuestos)</span>
                <span className="mr-tabular">
                  {cvu.netProfitAfterTax >= 0 ? '+' : ''}
                  {fmt(cvu.netProfitAfterTax)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl mr-card">
              <span className="block text-[11px] font-bold mr-text-secondary">Margen / Pieza</span>
              <p className="text-xl font-extrabold mt-1 text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                {fmt(cvu.mcUnit)}
              </p>
              <span className="text-[11px] font-semibold mr-text-secondary">
                {cvu.mcPct.toFixed(1)}% de la venta
              </span>
            </div>
            <div className="p-4 rounded-2xl mr-card">
              <span className="block text-[11px] font-bold mr-text-secondary">Equilibrio</span>
              <p className="text-xl font-extrabold mt-1 mr-tabular">
                {cvu.isViable ? `${cvu.breakEvenUnits} pzs` : 'No viable'}
              </p>
              <span className="text-[11px] font-semibold mr-text-secondary">
                {cvu.isViable ? `Ventas: ${fmt(cvu.breakEvenSales ?? 0)}` : 'Sube precio'}
              </span>
            </div>
            <div className="p-4 rounded-2xl mr-card">
              <span className="block text-[11px] font-bold mr-text-secondary">Colchón (Seg.)</span>
              <p
                className={`text-xl font-extrabold mt-1 mr-tabular ${
                  cvu.isViable && (cvu.safetyMarginUnits ?? -1) >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {cvu.isViable
                  ? `${(cvu.safetyMarginUnits ?? 0) >= 0 ? '+' : ''}${cvu.safetyMarginUnits} pzs`
                  : 'N/A'}
              </p>
              <span className="text-[11px] font-semibold mr-text-secondary">
                {cvu.isViable
                  ? (cvu.safetyMarginExactUnits ?? -1) >= 0
                    ? `${(cvu.safetyMarginPct ?? 0).toFixed(1)}% de colchón`
                    : 'Debajo equilibrio'
                  : 'Margen negativo'}
              </span>
            </div>
            <div className="p-4 rounded-2xl mr-card">
              <span className="block text-[11px] font-bold mr-text-secondary">Para tu meta</span>
              <p className="text-xl font-extrabold mt-1 text-emerald-600 dark:text-emerald-400 mr-tabular">
                {cvu.isViable ? `${cvu.goalUnits} pzs` : 'No viable'}
              </p>
              <span className="text-[11px] font-semibold mr-text-secondary">
                {cvu.isViable ? `Ventas: ${fmt(cvu.goalSales ?? 0)}` : 'Ajusta margen'}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-3xl mr-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold">
                  Mapa visual de ganancias y pérdidas
                </h3>
                <p className="text-xs mr-text-secondary">
                  Donde se cruzan las líneas es tu punto exacto de equilibrio.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Ingresos
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Costos Totales
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Fijos
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-700 dark:bg-purple-400" /> Hoy
                </span>
              </div>
            </div>
            <div className="w-full overflow-hidden rounded-2xl mr-subtle p-2">
              <CvuChartSvg cvu={cvu} fmt={fmt} isDark={theme === 'dark'} />
            </div>
          </div>
        </div>
      </div>

      {/* Interpretación Paso a Paso */}
      <div className="p-6 rounded-3xl mr-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
              Lectura directa y sin enredos
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold mt-0.5">
              2. ¿Qué significan exactamente tus números?
            </h3>
          </div>
          <span
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider text-white ${
              interpretations.statusTone === 'emerald'
                ? 'bg-emerald-600'
                : interpretations.statusTone === 'amber'
                ? 'bg-amber-500'
                : 'bg-rose-600'
            }`}
          >
            {interpretations.statusLabel}
          </span>
        </div>

        <div
          className={`p-5 rounded-2xl border text-sm sm:text-base leading-relaxed ${
            interpretations.bannerTone === 'emerald'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : interpretations.bannerTone === 'amber'
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100'
          }`}
        >
          {interpretations.bannerText}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interpretations.cards.map((c) => (
            <div key={c.badge} className="p-4 sm:p-5 rounded-2xl mr-subtle space-y-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                {c.badge}
              </span>
              <h4 className="text-sm sm:text-base font-extrabold">{c.title}</h4>
              <p className="text-xs sm:text-sm mr-text-secondary leading-relaxed">{c.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Escenarios de Sensibilidad */}
      <div className="p-6 rounded-3xl mr-card space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold">
            3. ¿Qué palanca te conviene mover primero?
          </h3>
          <p className="text-xs sm:text-sm mr-text-secondary">
            Comparamos 4 decisiones concretas sobre tus datos actuales.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarios.map((sc) => (
            <div
              key={sc.key}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                sc.isBest
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                  : 'mr-subtle'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{sc.label}</span>
                  {sc.isBest && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">
                      Top
                    </span>
                  )}
                </div>
                <p className="text-[11px] mr-text-secondary mt-0.5">{sc.desc}</p>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="mr-text-secondary">Mejora utilidad:</span>
                  <span
                    className={`font-extrabold mr-tabular ${
                      sc.delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'
                    }`}
                  >
                    {sc.delta >= 0 ? '+' : ''}
                    {fmt(sc.delta)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="mr-text-secondary">Nuevo equilibrio:</span>
                  <span className="font-bold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                    {sc.res.isViable ? `${sc.res.breakEvenUnits} pzs` : 'No viable'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onApplyScenario(sc.key)}
                className="w-full py-2 min-h-[40px] rounded-xl mr-btn-secondary text-[11px] font-bold cursor-pointer"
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
