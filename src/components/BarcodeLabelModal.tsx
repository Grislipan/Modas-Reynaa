'use client';

import { Download, Printer, X } from 'lucide-react';
import { BarcodeGraphic } from './BarcodeGraphic';
import { BTN_GHOST_SM, BTN_PRIMARY, BTN_SECONDARY, ModalShell } from './ui/Primitives';
import { getCategoryLabel } from '@/lib/ui-helpers';
import type { EnrichedLot } from '@/types/modas-reyna';

interface BarcodeLabelModalProps {
  lot: EnrichedLot | null;
  fmt: (v: number) => string;
  onClose: () => void;
}

export function BarcodeLabelModal({ lot, fmt, onClose }: BarcodeLabelModalProps) {
  if (!lot) return null;

  function handlePrintLabel() {
    document.body.classList.add('print-barcode');
    const cleanup = () => {
      document.body.classList.remove('print-barcode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(() => document.body.classList.remove('print-barcode'), 1200);
  }

  function handleDownloadSvg() {
    if (!lot) return;
    const svg = document.getElementById(`barcode-svg-${lot.id}`);
    if (!svg) return;
    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue('--surface-print').trim() || 'white';
    const ink = styles.getPropertyValue('--ink-print').trim() || 'black';
    const serializer = new XMLSerializer();
    const source = serializer
      .serializeToString(svg)
      .replaceAll('var(--surface-print)', bg)
      .replaceAll('var(--ink-print)', ink);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lot.barcode || lot.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <ModalShell
      open={Boolean(lot)}
      onClose={onClose}
      titleId="barcode-label-title"
      maxWidthClass="sm:max-w-md"
      backdropClassName="no-print-backdrop"
    >
      <div className="no-print px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <div>
          <h3 id="barcode-label-title" className="text-base font-medium">
            Etiqueta de Código de Barras
          </h3>
          <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
            Escanéalo en Inventario para ver stock y ventas en tiempo real.
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar modal"
          className={`${BTN_GHOST_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={onClose}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        {/* Etiqueta imprimible */}
        <div className="print-only-barcode p-5 rounded-lg border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-print)] text-[var(--ink-print)] text-center space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-soft-text)]">
            Modas Reyna · {getCategoryLabel(lot.category)}
          </div>
          <h4 className="text-base font-semibold text-[var(--ink-print)] leading-snug">
            {lot.name}
          </h4>
          <div className="text-lg font-semibold text-[var(--accent-soft-text)] tabular-nums">
            {fmt(lot.salePrice)}
          </div>
          <div className="flex justify-center pt-1">
            <BarcodeGraphic
              id={`barcode-svg-${lot.id}`}
              value={lot.barcode}
              height={58}
            />
          </div>
        </div>

        <div className="no-print grid grid-cols-2 divide-x divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)] py-3 text-center">
          <div className="px-3">
            <span className="block text-xs font-medium text-[var(--text-muted)]">En stock</span>
            <span className="text-lg font-semibold text-[var(--success)] tabular-nums">
              {lot.remainingPieces} pzs
            </span>
          </div>
          <div className="px-3">
            <span className="block text-xs font-medium text-[var(--text-muted)]">Vendidas</span>
            <span className="text-lg font-semibold text-[var(--accent)] tabular-nums">
              {lot.soldPieces} pzs
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap gap-2 justify-end">
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={handleDownloadSvg}>
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Descargar SVG</span>
          </button>
          <button type="button" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={handlePrintLabel}>
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimir etiqueta</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
