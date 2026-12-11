'use client';

import { Download, Printer, X } from 'lucide-react';
import { BarcodeGraphic } from './BarcodeGraphic';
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
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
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
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-label-title"
      className="no-print-backdrop fixed inset-0 z-50 bg-purple-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl mr-card overflow-hidden mr-animate-modal">
        <div className="no-print px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h3 id="barcode-label-title" className="text-base font-extrabold">
              Etiqueta de Código de Barras
            </h3>
            <p className="text-xs mr-text-secondary">
              Escanéalo en Inventario para ver stock y ventas en tiempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-2 rounded-xl mr-text-secondary hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Etiqueta imprimible */}
          <div className="print-only-barcode p-5 rounded-2xl border-2 border-dashed border-fuchsia-300 dark:border-purple-700 bg-white text-black text-center space-y-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-fuchsia-700">
              Modas Reyna · {getCategoryLabel(lot.category)}
            </p>
            <h4 className="text-base font-extrabold text-black leading-tight">{lot.name}</h4>
            <p className="text-lg font-extrabold text-fuchsia-700 mr-tabular">
              {fmt(lot.salePrice)}
            </p>
            <div className="flex justify-center pt-1">
              <BarcodeGraphic
                id={`barcode-svg-${lot.id}`}
                value={lot.barcode}
                height={58}
              />
            </div>
          </div>

          <div className="no-print grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-2xl mr-subtle">
              <span className="block text-[11px] font-semibold mr-text-secondary">En stock</span>
              <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mr-tabular">
                {lot.remainingPieces} pzs
              </span>
            </div>
            <div className="p-3 rounded-2xl mr-subtle">
              <span className="block text-[11px] font-semibold mr-text-secondary">Vendidas</span>
              <span className="text-lg font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                {lot.soldPieces} pzs
              </span>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2 justify-end">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Descargar SVG
            </button>
            <button
              type="button"
              onClick={handlePrintLabel}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl mr-btn-primary text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Imprimir etiqueta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
