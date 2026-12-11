'use client';

import { useMemo, useState } from 'react';
import { QrCode, ScanBarcode, Search, ShoppingBag } from 'lucide-react';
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
    <section className="space-y-6 mr-animate-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Inventario de Ropa</h2>
          <p className="text-sm mr-text-secondary">
            Administra tus lotes, stock en vivo, piezas vendidas, código de barras y ROI real.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] rounded-2xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer"
          >
            <ScanBarcode className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300" aria-hidden="true" />
            Escanear Código
          </button>
          <button
            type="button"
            onClick={() => onOpenLotModal()}
            className="px-4 sm:px-5 py-3 min-h-[44px] rounded-2xl mr-btn-primary text-xs sm:text-sm font-bold cursor-pointer"
          >
            + Nuevo Lote
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3 rounded-2xl mr-card">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 mr-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por prenda, categoría o código..."
            aria-label="Buscar lotes"
            className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl mr-input text-sm"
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
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                filter === f.id ? 'mr-btn-primary' : 'mr-subtle mr-text-secondary'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-3xl mr-card border-dashed text-center space-y-2">
          <p className="text-sm font-bold">No encontramos lotes con ese filtro</p>
          <p className="text-xs mr-text-secondary">
            Prueba cambiando la búsqueda o registra un lote nuevo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((lot) => (
            <article
              key={lot.id}
              className="p-5 sm:p-6 rounded-3xl mr-card flex flex-col justify-between gap-4 mr-animate-card"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl mr-badge-brand flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold truncate">{lot.name}</h3>
                      <p className="text-xs mr-text-secondary">
                        {getCategoryLabel(lot.category)} · Inv:{' '}
                        <strong>{fmt(lot.totalInvestment)}</strong> ({lot.totalPieces} pzs)
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold shrink-0 mr-tabular ${getRoiBadgeClass(
                      lot.roiPerPiece
                    )}`}
                  >
                    ROI {lot.roiPerPiece.toFixed(0)}%
                  </span>
                </div>

                {/* Stock y Vendidas destacados */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      En stock
                    </span>
                    <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 mr-tabular">
                      {lot.remainingPieces} pzs
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl mr-badge-brand flex items-center justify-between">
                    <span className="text-xs font-bold">Vendidas</span>
                    <span className="text-base font-extrabold mr-tabular">
                      {lot.soldPieces} pzs
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-2xl mr-subtle">
                    <span className="block text-[11px] font-semibold mr-text-secondary">
                      Costo / pza
                    </span>
                    <span className="text-sm sm:text-base font-extrabold mr-tabular">
                      {fmt(lot.unitCost)}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl mr-subtle">
                    <span className="block text-[11px] font-semibold mr-text-secondary">
                      Vendes en
                    </span>
                    <span className="text-sm sm:text-base font-extrabold mr-tabular">
                      {fmt(lot.salePrice)}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl mr-subtle">
                    <span className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Ganas / pza
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-400 mr-tabular">
                      {fmt(lot.profitPerPiece)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span>
                      Progreso: {lot.soldPieces} / {lot.totalPieces}
                    </span>
                    <span className="font-mono text-[11px] mr-text-secondary">{lot.barcode}</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-purple-100 dark:bg-purple-950/70 overflow-hidden">
                    <div
                      className="h-full rounded-full mr-brand-gradient transition-all duration-300"
                      style={{ width: `${lot.soldPct.toFixed(1)}%` }}
                    />
                  </div>
                  <p className="text-xs mr-text-secondary">
                    {lot.piecesLeftToRecover === 0 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        Inversión del lote recuperada
                      </span>
                    ) : lot.piecesLeftToRecover !== null ? (
                      <span>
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
                    onClick={() => onQuickSell(lot.id, -1)}
                    disabled={lot.soldPieces <= 0}
                    className="px-3.5 py-2 min-h-[42px] rounded-xl mr-btn-secondary text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickSell(lot.id, 1)}
                    disabled={lot.remainingPieces <= 0}
                    className="px-4 py-2 min-h-[42px] rounded-xl mr-btn-primary text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                  >
                    +1 Vendida
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenBarcodeLabel(lot)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-xl text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-[var(--bg-subtle)] transition cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    Código
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSaleModal(lot.id)}
                    disabled={lot.remainingPieces <= 0}
                    className="px-2.5 py-2 min-h-[40px] rounded-xl text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-[var(--bg-subtle)] disabled:opacity-35 transition cursor-pointer"
                  >
                    Vender
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLotModal(lot.id)}
                    className="px-2.5 py-2 min-h-[40px] rounded-xl text-xs font-bold mr-text-secondary hover:bg-[var(--bg-subtle)] transition cursor-pointer"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLot(lot.id)}
                    className="px-2.5 py-2 min-h-[40px] rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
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
