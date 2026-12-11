'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, ScanBarcode, X } from 'lucide-react';
import { BarcodeGraphic } from './BarcodeGraphic';
import { generateLotBarcode } from '@/lib/barcode';
import { CATEGORIES, PAYMENT_METHODS, todayIso } from '@/lib/domain';
import { getSyncStatusLabel } from '@/lib/ui-helpers';
import type { LotFormInput, SaleFormInput } from '@/hooks/useModasReyna';
import type { CategoryId, EnrichedLot, Lot, PaymentMethod, SyncState } from '@/types/modas-reyna';

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  okLabel: string;
  onConfirm: (() => void) | null;
}

interface LotModalProps {
  open: boolean;
  editingLot: Lot | null;
  prefillBarcode?: string | null;
  fmt: (v: number) => string;
  onClose: () => void;
  onSubmit: (form: LotFormInput) => void;
}

export function LotModal({
  open,
  editingLot,
  prefillBarcode,
  fmt,
  onClose,
  onSubmit,
}: LotModalProps) {
  const [form, setForm] = useState<LotFormInput>({
    id: '',
    name: '',
    category: 'sueteres',
    date: todayIso(),
    totalPieces: 20,
    soldPieces: 0,
    lotCost: 2800,
    extraCosts: 0,
    salePrice: 290,
    barcode: '',
  });

  useEffect(() => {
    if (!open) return;
    if (editingLot) {
      setForm({ ...editingLot });
    } else {
      setForm({
        id: '',
        name: '',
        category: 'sueteres',
        date: todayIso(),
        totalPieces: 20,
        soldPieces: 0,
        lotCost: 2800,
        extraCosts: 0,
        salePrice: 290,
        barcode: prefillBarcode?.trim() || generateLotBarcode(),
      });
    }
  }, [open, editingLot, prefillBarcode]);

  if (!open) return null;

  const pieces = Math.max(1, Number(form.totalPieces) || 1);
  const unitCost =
    (Math.max(0, Number(form.lotCost) || 0) + Math.max(0, Number(form.extraCosts) || 0)) /
    pieces;
  const unitProfit = Math.max(0, Number(form.salePrice) || 0) - unitCost;
  const roi = unitCost > 0 ? (unitProfit / unitCost) * 100 : 0;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lot-modal-title"
      className="fixed inset-0 z-50 bg-purple-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto mr-scroll rounded-t-3xl sm:rounded-3xl mr-card mr-animate-modal">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--bg-surface)] z-10">
          <h3 id="lot-modal-title" className="text-lg font-extrabold">
            {form.id ? 'Editar Lote de Ropa' : 'Registrar Nuevo Lote'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-2 rounded-xl mr-text-secondary hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            onClose();
          }}
          className="p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="lot-name" className="block text-xs font-bold mr-text-secondary mb-1">
                Nombre del lote
              </label>
              <input
                id="lot-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej. Blusas de Lino Verano"
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="lot-cat" className="block text-xs font-bold mr-text-secondary mb-1">
                Categoría
              </label>
              <select
                id="lot-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as CategoryId })}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lot-date" className="block text-xs font-bold mr-text-secondary mb-1">
                Fecha compra
              </label>
              <input
                id="lot-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="lot-total" className="block text-xs font-bold mr-text-secondary mb-1">
                Total piezas
              </label>
              <input
                id="lot-total"
                type="number"
                min={1}
                required
                value={form.totalPieces}
                onChange={(e) => setForm({ ...form, totalPieces: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lot-cost" className="block text-xs font-bold mr-text-secondary mb-1">
                Costo del lote ($)
              </label>
              <input
                id="lot-cost"
                type="number"
                min={0}
                step={10}
                required
                value={form.lotCost}
                onChange={(e) => setForm({ ...form, lotCost: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label
                htmlFor="lot-price"
                className="block text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 mb-1"
              >
                Precio venta / pza ($)
              </label>
              <input
                id="lot-price"
                type="number"
                min={0}
                step={5}
                required
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-extrabold mr-tabular border-fuchsia-300 dark:border-fuchsia-700"
              />
            </div>
          </div>

          {/* Apartado Código de barras */}
          <div className="p-3.5 rounded-2xl mr-subtle space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="lot-barcode"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-fuchsia-700 dark:text-fuchsia-300"
              >
                <ScanBarcode className="w-4 h-4" aria-hidden="true" />
                Código de barras
              </label>
              <button
                type="button"
                onClick={() => setForm({ ...form, barcode: generateLotBarcode() })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg mr-btn-secondary text-[11px] font-bold cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Regenerar
              </button>
            </div>
            <input
              id="lot-barcode"
              type="text"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              placeholder="MR-123456"
              className="w-full px-3 py-2 rounded-xl mr-input text-xs sm:text-sm font-mono font-bold"
            />
            <div className="flex justify-center">
              <BarcodeGraphic value={form.barcode || 'MR-000001'} height={44} />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl mr-subtle grid grid-cols-3 gap-2 text-center">
            <div>
              <span className="block text-[10px] font-semibold mr-text-secondary">Costo / pza</span>
              <span className="text-sm font-extrabold mr-tabular">{fmt(unitCost)}</span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold mr-text-secondary">Ganas / pza</span>
              <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 mr-tabular">
                {fmt(unitProfit)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold mr-text-secondary">ROI / pza</span>
              <span className="text-sm font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                {roi.toFixed(0)}%
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl mr-btn-secondary text-sm font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl mr-btn-primary text-sm font-bold cursor-pointer"
            >
              Guardar Lote
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SaleModalProps {
  open: boolean;
  preselectLotId: string | null;
  lots: EnrichedLot[];
  fmt: (v: number) => string;
  onClose: () => void;
  onSubmit: (form: SaleFormInput) => boolean;
}

export function SaleModal({
  open,
  preselectLotId,
  lots,
  fmt,
  onClose,
  onSubmit,
}: SaleModalProps) {
  const [form, setForm] = useState<SaleFormInput>({
    lotId: '',
    date: todayIso(),
    quantity: 1,
    unitPrice: 0,
    paymentMethod: 'Efectivo',
    notes: '',
  });

  useEffect(() => {
    if (!open) return;
    const available = lots.filter((l) => l.remainingPieces > 0);
    const target = available.find((l) => l.id === preselectLotId) || available[0] || lots[0];
    setForm({
      lotId: target ? target.id : '',
      date: todayIso(),
      quantity: 1,
      unitPrice: target ? target.salePrice : 0,
      paymentMethod: 'Efectivo',
      notes: '',
    });
  }, [open, preselectLotId, lots]);

  if (!open) return null;

  const selectedLot = lots.find((l) => l.id === form.lotId);
  const qty = Math.max(1, Math.round(Number(form.quantity) || 1));
  const price = Math.max(0, Number(form.unitPrice) || 0);
  const total = qty * price;
  const profit = qty * (price - (selectedLot ? selectedLot.unitCost : 0));

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sale-modal-title"
      className="fixed inset-0 z-50 bg-purple-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto mr-scroll rounded-t-3xl sm:rounded-3xl mr-card mr-animate-modal">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--bg-surface)] z-10">
          <h3 id="sale-modal-title" className="text-lg font-extrabold">
            Registrar Venta Detallada
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-2 rounded-xl mr-text-secondary hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (onSubmit(form)) onClose();
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label htmlFor="sale-lot" className="block text-xs font-bold mr-text-secondary mb-1">
              Prenda / Lote
            </label>
            <select
              id="sale-lot"
              required
              value={form.lotId}
              onChange={(e) => {
                const nextLot = lots.find((l) => l.id === e.target.value);
                setForm({
                  ...form,
                  lotId: e.target.value,
                  unitPrice: nextLot ? nextLot.salePrice : form.unitPrice,
                });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-semibold"
            >
              {lots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.name} (Quedan {lot.remainingPieces})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sale-qty" className="block text-xs font-bold mr-text-secondary mb-1">
                Cantidad
              </label>
              <input
                id="sale-qty"
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
            <div>
              <label htmlFor="sale-price" className="block text-xs font-bold mr-text-secondary mb-1">
                Precio por pieza ($)
              </label>
              <input
                id="sale-price"
                type="number"
                min={0}
                step={5}
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-bold mr-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sale-pm" className="block text-xs font-bold mr-text-secondary mb-1">
                Método de pago
              </label>
              <select
                id="sale-pm"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })
                }
                className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sale-date" className="block text-xs font-bold mr-text-secondary mb-1">
                Fecha
              </label>
              <input
                id="sale-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl mr-input text-sm font-semibold"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sale-notes" className="block text-xs font-bold mr-text-secondary mb-1">
              Nota (opcional)
            </label>
            <input
              id="sale-notes"
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ej. Clienta frecuente o pedido Instagram"
              className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm"
            />
          </div>

          <div className="p-3.5 rounded-2xl mr-subtle flex items-center justify-between text-xs">
            <div>
              <span className="block mr-text-secondary">Total cobrado</span>
              <span className="text-base font-extrabold mr-tabular">{fmt(total)}</span>
            </div>
            <div className="text-right">
              <span className="block mr-text-secondary">Ganancia estimada</span>
              <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mr-tabular">
                {fmt(profit)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl mr-btn-secondary text-sm font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl mr-btn-primary text-sm font-bold cursor-pointer"
            >
              Guardar Venta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SheetsModalProps {
  open: boolean;
  sync: SyncState;
  onClose: () => void;
  onInputsChange: (scriptUrl: string, token: string) => void;
  onConnect: () => void;
  onResolveConflict: (choice: 'pull' | 'push') => void;
  onPushNow: () => void;
  onPullNow: () => void;
  onDisconnect: () => void;
  onCopyScript: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export function SheetsModal({
  open,
  sync,
  onClose,
  onInputsChange,
  onConnect,
  onResolveConflict,
  onPushNow,
  onPullNow,
  onDisconnect,
  onCopyScript,
  onExportCsv,
  onExportJson,
  onImportJson,
}: SheetsModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheets-modal-title"
      className="fixed inset-0 z-50 bg-purple-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto mr-scroll rounded-t-3xl sm:rounded-3xl mr-card mr-animate-modal">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--bg-surface)] z-10">
          <div>
            <h3 id="sheets-modal-title" className="text-lg font-extrabold">
              Base de Datos en Google Sheets (Gratis)
            </h3>
            <p className="text-xs mr-text-secondary">
              Guarda toda tu contabilidad en la nube en tiempo real.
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
          <div className="p-4 rounded-2xl mr-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-3 h-3 rounded-full ${
                  sync.status === 'synced'
                    ? 'bg-emerald-500'
                    : sync.status === 'syncing' || sync.status === 'pending'
                    ? 'bg-amber-500 animate-pulse'
                    : sync.status === 'error'
                    ? 'bg-rose-500'
                    : 'bg-purple-400'
                }`}
              />
              <div>
                <p className="text-xs font-extrabold">Estado: {getSyncStatusLabel(sync.status)}</p>
                <p className="text-[11px] mr-text-secondary">
                  {sync.lastSyncedAt
                    ? `Última sincronización: ${new Date(sync.lastSyncedAt).toLocaleString('es-MX')}`
                    : 'Tus datos también se guardan automáticamente en este navegador.'}
                </p>
              </div>
            </div>

            {sync.connected && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPushNow}
                  className="px-3 py-1.5 rounded-xl mr-btn-primary text-xs font-bold cursor-pointer"
                >
                  Subir ahora
                </button>
                <button
                  type="button"
                  onClick={onPullNow}
                  className="px-3 py-1.5 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
                >
                  Traer de nube
                </button>
              </div>
            )}
          </div>

          {sync.errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 font-semibold">
              {sync.errorMessage}
            </div>
          )}

          {sync.pendingChoice && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-3">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                La hoja &quot;{sync.pendingChoice.sheetName}&quot; ya tiene información guardada
                (revisión {sync.pendingChoice.revision}). ¿Qué prefieres hacer?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onResolveConflict('pull')}
                  className="px-3.5 py-2 rounded-xl mr-btn-primary text-xs font-bold cursor-pointer"
                >
                  Traer datos de Google Sheets
                </button>
                <button
                  type="button"
                  onClick={() => onResolveConflict('push')}
                  className="px-3.5 py-2 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
                >
                  Subir mis datos actuales
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-2xl mr-subtle space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-fuchsia-700 dark:text-fuchsia-300">
                Conecta tu Google Sheet en 3 pasos:
              </span>
              <button
                type="button"
                onClick={onCopyScript}
                className="px-3 py-1.5 rounded-xl mr-btn-primary text-[11px] font-bold cursor-pointer"
              >
                Copiar código Apps Script
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-1 mr-text-secondary">
              <li>
                Crea o abre una hoja en Google Sheets y entra a{' '}
                <strong>Extensiones → Apps Script</strong>.
              </li>
              <li>
                Pega el código copiado, guarda y ve a{' '}
                <strong>Implementar → Nueva implementación → Aplicación web</strong> (acceso:{' '}
                <em>Cualquier usuario</em>).
              </li>
              <li>
                Copia la URL que termina en <code>/exec</code> y pégala abajo.
              </li>
            </ol>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onConnect();
            }}
            className="space-y-3"
          >
            <div>
              <label htmlFor="sheets-url" className="block text-xs font-bold mr-text-secondary mb-1">
                URL de la Web App (Apps Script)
              </label>
              <input
                id="sheets-url"
                type="url"
                required
                value={sync.scriptUrl}
                onChange={(e) => onInputsChange(e.target.value, sync.token)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-xs sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="sheets-token"
                className="block text-xs font-bold mr-text-secondary mb-1"
              >
                PIN de seguridad (opcional, solo si pusiste ACCESS_TOKEN)
              </label>
              <input
                id="sheets-token"
                type="password"
                value={sync.token}
                onChange={(e) => onInputsChange(sync.scriptUrl, e.target.value)}
                placeholder="Déjalo vacío si no pusiste PIN"
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-xs sm:text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl mr-btn-primary text-xs sm:text-sm font-bold cursor-pointer"
              >
                Probar y Conectar
              </button>
              {sync.connected && (
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  Desconectar nube
                </button>
              )}
            </div>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
            <p className="text-xs font-extrabold">Respaldos y exportación offline</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportCsv}
                className="px-3.5 py-2 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
              >
                Descargar Excel (.csv)
              </button>
              <button
                type="button"
                onClick={onExportJson}
                className="px-3.5 py-2 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
              >
                Respaldo JSON
              </button>
              <label className="px-3.5 py-2 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer">
                Restaurar JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportJson(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState;
  onClose: () => void;
}

export function ConfirmModal({ dialog, onClose }: ConfirmModalProps) {
  if (!dialog.open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      className="fixed inset-0 z-50 bg-purple-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl mr-card p-6 space-y-4 mr-animate-modal">
        <div className="space-y-1">
          <h3 id="confirm-title" className="text-base font-extrabold">
            {dialog.title}
          </h3>
          <p className="text-sm mr-text-secondary">{dialog.message}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl mr-btn-secondary text-sm font-bold cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              if (dialog.onConfirm) dialog.onConfirm();
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
          >
            {dialog.okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
