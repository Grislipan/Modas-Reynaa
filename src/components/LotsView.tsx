'use client';

import { useMemo, useState } from 'react';
import { QrCode, ScanBarcode, Search } from 'lucide-react';
import {
  BTN_DANGER_SM,
  BTN_GHOST_SM,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
} from './ui/Primitives';
import { getCategoryLabel, getRoiBadgeClass } from '@/lib/ui-helpers';
import type { EnrichedLot } from '@/types/modas-reyna';

interface LotsViewProps {
  lots: EnrichedLot[];
  fmt: (v: number) => string;
  onQuickSell: (lotId: string, delta: 1 | -1) => void;
  onOpenLotModal: (lotId?: string) => void;
  onOpenSaleModal: (lotId?: string) => void;
  onOpenBarcodeLabel: (lot: EnrichedLot) => void;
  onOpenScanner: () => void;
  onDeleteLot: (lotId: string) => void;
}

export function LotsView({
  lots,
  fmt,
  onQuickSell,
  onOpenLotModal,
  onOpenSaleModal,
  onOpenBarcodeLabel,
  onOpenScanner,
  onDeleteLot,
}: LotsViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'soldout'>('all');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return lots.filter((lot) => {
      const matchesText =
        !term ||
        lot.name.toLowerCase().includes(term) ||
        lot.barcode.toLowerCase().includes(term) ||
        getCategoryLabel(lot.category).toLowerCase().includes(term);
      if (!matchesText) return false;
      if (filter === 'active') return lot.remainingPieces > 0;
      if (filter === 'soldout') return lot.remainingPieces === 0;
      return true;
    });
  }, [lots, search, filter]);

  return (
    <section className="space-y-6 reyna-animate-view">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Inventario de Ropa
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-prose leading-relaxed mt-1">
            Administra tus lotes, stock en vivo, piezas vendidas, código de barras y ROI real.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onOpenScanner}>
            <ScanBarcode className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Escanear Código</span>
          </button>
          <button type="button" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={() => onOpenLotModal()}>
            + Nuevo Lote
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            placeholder="Buscar por prenda, categoría o código..."
            aria-label="Buscar lotes"
            className={`${FIELD_INPUT} pl-10 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'active', label: 'Con piezas' },
              { id: 'soldout', label: 'Agotados' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              className={`${filter === f.id ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} shrink-0 min-h-[40px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-1)] text-left sm:text-center space-y-2">
          <p className="text-sm font-semibold max-w-prose sm:mx-auto leading-relaxed">
            No encontramos lotes con ese filtro
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-prose sm:mx-auto leading-relaxed">
            Prueba cambiando la búsqueda o registra un lote nuevo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((lot) => (
            <article
              key={lot.id}
              className="p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] shadow-[var(--shadow-sm)] flex flex-col justify-between gap-4 reyna-animate-card"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                      {getCategoryLabel(lot.category)}
                    </span>
                    <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate mt-0.5">
                      {lot.name}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums max-w-prose leading-relaxed">
                      Inversión: <strong>{fmt(lot.totalInvestment)}</strong> · {lot.totalPieces} pzs
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 tabular-nums ${getRoiBadgeClass(
                      lot.roiPerPiece
                    )}`}
                  >
                    ROI {lot.roiPerPiece.toFixed(0)}%
                  </span>
                </div>

                {/* Bloque de métricas estructurado con divisores 1px */}
                <div className="border-y border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                  <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] py-2.5">
                    <div className="pr-3 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--success)]">En stock</span>
                      <span className="text-base font-semibold text-[var(--success)] tabular-nums">
                        {lot.remainingPieces} pzs
                      </span>
                    </div>
                    <div className="pl-3 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--accent)]">Vendidas</span>
                      <span className="text-base font-semibold text-[var(--accent)] tabular-nums">
                        {lot.soldPieces} pzs
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] py-2.5">
                    <div className="pr-2">
                      <span className="block text-xs text-[var(--text-muted)]">Costo / pza</span>
                      <span className="text-sm font-semibold tabular-nums">{fmt(lot.unitCost)}</span>
                    </div>
                    <div className="px-2">
                      <span className="block text-xs text-[var(--text-muted)]">Vendes en</span>
                      <span className="text-sm font-semibold tabular-nums">{fmt(lot.salePrice)}</span>
                    </div>
                    <div className="pl-2 text-right">
                      <span className="block text-xs text-[var(--success)]">Ganas / pza</span>
                      <span className="text-sm font-semibold text-[var(--success)] tabular-nums">
                        {fmt(lot.profitPerPiece)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium tabular-nums">
                    <span>
                      Progreso: {lot.soldPieces} / {lot.totalPieces}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">{lot.barcode}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--interactive)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300 motion-reduce:transition-none"
                      style={{ width: `${lot.soldPct.toFixed(1)}%` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                    {lot.piecesLeftToRecover === 0 ? (
                      <span className="text-[var(--success)] font-semibold">
                        Inversión del lote recuperada
                      </span>
                    ) : lot.piecesLeftToRecover !== null ? (
                      <span className="tabular-nums">
                        Te faltan <strong>{lot.piecesLeftToRecover} pzs</strong> para recuperar lo
                        invertido
                      </span>
                    ) : (
                      <span>Define un precio de venta</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={lot.soldPieces <= 0}
                    aria-label={`Restar una pieza vendida de ${lot.name}`}
                    className={`${BTN_SECONDARY_SM} min-h-[40px] px-3.5 tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onQuickSell(lot.id, -1)}
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    disabled={lot.remainingPieces <= 0}
                    aria-label={`Sumar una pieza vendida de ${lot.name}`}
                    className={`${BTN_PRIMARY_SM} min-h-[40px] px-4 tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onQuickSell(lot.id, 1)}
                  >
                    +1 Vendida
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    className={`${BTN_GHOST_SM} text-[var(--accent)] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onOpenBarcodeLabel(lot)}
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Código</span>
                  </button>
                  <button
                    type="button"
                    disabled={lot.remainingPieces <= 0}
                    className={`${BTN_GHOST_SM} text-[var(--accent)] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onOpenSaleModal(lot.id)}
                  >
                    Vender
                  </button>
                  <button
                    type="button"
                    className={`${BTN_GHOST_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onOpenLotModal(lot.id)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onClick={() => onDeleteLot(lot.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
