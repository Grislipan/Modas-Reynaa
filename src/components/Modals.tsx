'use client';

import { useEffect, useMemo, useState } from 'react';
import { ScanBarcode, Search, X } from 'lucide-react';
import { BarcodeGraphic } from './BarcodeGraphic';
import {
  BTN_DANGER_SM,
  BTN_GHOST_SM,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
  FIELD_SELECT,
  ModalShell,
} from './ui/Primitives';
import { generateLotBarcode } from '@/lib/barcode';
import { CATEGORIES, PAYMENT_METHODS, todayIso } from '@/lib/domain';
import {
  getSyncStatusDescription,
  getSyncStatusDotClass,
  getSyncStatusLabel,
} from '@/lib/ui-helpers';
import type { LotFormInput, SaleFormInput } from '@/hooks/useModasReyna';
import type {
  CategoryId,
  EnrichedLot,
  Lot,
  OrderRecord,
  PaymentMethod,
  SyncState,
} from '@/types/modas-reyna';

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
    <ModalShell open={open} onClose={onClose} titleId="lot-modal-title" maxWidthClass="sm:max-w-lg">
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--surface-1)] z-10">
        <h3 id="lot-modal-title" className="reyna-display text-xl font-bold">
          {form.id ? 'Editar Lote de Ropa' : 'Registrar Nuevo Lote'}
        </h3>
        <button
          type="button"
          aria-label="Cerrar modal"
          className={`${BTN_GHOST_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={onClose}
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
            <label htmlFor="lot-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Nombre del lote
            </label>
            <input
              id="lot-name"
              type="text"
              required
              value={form.name}
              aria-label="Nombre del lote"
              placeholder="Ej. Blusas de Lino Verano"
              className={`${FIELD_INPUT} font-medium hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="lot-cat" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Categoría
            </label>
            <select
              id="lot-cat"
              value={form.category}
              aria-label="Categoría del lote"
              className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, category: e.target.value as CategoryId })}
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
            <label htmlFor="lot-date" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Fecha compra
            </label>
            <input
              id="lot-date"
              type="date"
              required
              value={form.date}
              aria-label="Fecha de compra"
              className={`${FIELD_INPUT} tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="lot-total" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Total piezas
            </label>
            <input
              id="lot-total"
              type="number"
              min={1}
              required
              value={form.totalPieces}
              aria-label="Total de piezas"
              className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, totalPieces: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="lot-cost" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Costo del lote ($)
            </label>
            <input
              id="lot-cost"
              type="number"
              min={0}
              step={10}
              required
              value={form.lotCost}
              aria-label="Costo del lote"
              className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, lotCost: Number(e.target.value) })}
            />
          </div>
          <div>
            <label
              htmlFor="lot-price"
              className="block text-xs font-semibold text-[var(--accent)] mb-1"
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
              aria-label="Precio de venta por pieza"
              className={`${FIELD_INPUT} font-semibold text-right tabular-nums border-[var(--accent)] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
            />
          </div>
        </div>

        {/* Apartado Código de barras */}
        <div className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="lot-barcode"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]"
            >
              <ScanBarcode className="w-4 h-4" aria-hidden="true" />
              <span>Código de barras</span>
            </label>
            {form.id && (
              <span className="text-xs font-medium text-[var(--text-muted)]">Código fijo</span>
            )}
          </div>
          <input
            id="lot-barcode"
            type="text"
            readOnly={Boolean(form.id)}
            value={form.barcode}
            aria-label="Código de barras del lote"
            placeholder="MR-123456"
            className={`${FIELD_INPUT} text-xs sm:text-sm font-mono font-semibold hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50 ${
              form.id ? 'bg-[var(--surface-1)] text-[var(--text-muted)] cursor-not-allowed' : ''
            }`}
            onChange={(e) => {
              if (!form.id) setForm({ ...form, barcode: e.target.value });
            }}
          />
          {form.id && (
            <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
              El código de barras se mantiene fijo al editar para evitar desajustes de inventario.
            </p>
          )}
          <div className="flex justify-center">
            <BarcodeGraphic value={form.barcode || 'MR-000001'} height={44} />
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)] py-3 text-center">
          <div className="px-2">
            <span className="block text-xs font-medium text-[var(--text-muted)]">Costo / pza</span>
            <span className="text-sm font-semibold tabular-nums">{fmt(unitCost)}</span>
          </div>
          <div className="px-2">
            <span className="block text-xs font-medium text-[var(--text-muted)]">Ganas / pza</span>
            <span className="text-sm font-semibold text-[var(--success)] tabular-nums">
              {fmt(unitProfit)}
            </span>
          </div>
          <div className="px-2">
            <span className="block text-xs font-medium text-[var(--text-muted)]">ROI / pza</span>
            <span className="text-sm font-semibold text-[var(--accent)] tabular-nums">
              {roi.toFixed(0)}%
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
            Guardar Lote
          </button>
        </div>
      </form>
    </ModalShell>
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
    <ModalShell open={open} onClose={onClose} titleId="sale-modal-title" maxWidthClass="sm:max-w-md">
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--surface-1)] z-10">
        <h3 id="sale-modal-title" className="text-lg font-medium">
          Registrar Venta Detallada
        </h3>
        <button
          type="button"
          aria-label="Cerrar modal"
          className={`${BTN_GHOST_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={onClose}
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
          <label htmlFor="sale-lot" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Prenda / Lote
          </label>
          <select
            id="sale-lot"
            required
            value={form.lotId}
            aria-label="Seleccionar prenda o lote"
            className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onChange={(e) => {
              const nextLot = lots.find((l) => l.id === e.target.value);
              setForm({
                ...form,
                lotId: e.target.value,
                unitPrice: nextLot ? nextLot.salePrice : form.unitPrice,
              });
            }}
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
            <label htmlFor="sale-qty" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Cantidad
            </label>
            <input
              id="sale-qty"
              type="number"
              min={1}
              required
              value={form.quantity}
              aria-label="Cantidad vendida"
              className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            />
          </div>
          <div>
            <label htmlFor="sale-price" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Precio por pieza ($)
            </label>
            <input
              id="sale-price"
              type="number"
              min={0}
              step={5}
              required
              value={form.unitPrice}
              aria-label="Precio por pieza"
              className={`${FIELD_INPUT} font-semibold text-right tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="sale-pm" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Método de pago
            </label>
            <select
              id="sale-pm"
              value={form.paymentMethod}
              aria-label="Método de pago"
              className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) =>
                setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })
              }
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sale-date" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Fecha
            </label>
            <input
              id="sale-date"
              type="date"
              required
              value={form.date}
              aria-label="Fecha de la venta"
              className={`${FIELD_INPUT} tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label htmlFor="sale-notes" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Nota (opcional)
          </label>
          <input
            id="sale-notes"
            type="text"
            value={form.notes}
            aria-label="Nota de venta"
            placeholder="Ej. Clienta frecuente o pedido Instagram"
            className={`${FIELD_INPUT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex items-center justify-between text-xs">
          <div>
            <span className="block text-[var(--text-muted)]">Total cobrado</span>
            <span className="text-base font-semibold tabular-nums">{fmt(total)}</span>
          </div>
          <div className="text-right">
            <span className="block text-[var(--text-muted)]">Ganancia estimada</span>
            <span className="text-base font-semibold text-[var(--success)] tabular-nums">
              {fmt(profit)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
            Guardar Venta
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface SheetsModalProps {
  open: boolean;
  sync: SyncState;
  onClose: () => void;
  onInputsChange: (scriptUrl: string, token: string) => void;
  onConnect: () => void;
  onResolveConflict: (choice: 'pull' | 'push') => void;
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
  onDisconnect,
  onCopyScript,
  onExportCsv,
  onExportJson,
  onImportJson,
}: SheetsModalProps) {
  if (!open) return null;

  const dotClass = getSyncStatusDotClass(sync.status);
  const statusDesc = getSyncStatusDescription(sync.status);

  return (
    <ModalShell open={open} onClose={onClose} titleId="sheets-modal-title" maxWidthClass="sm:max-w-xl">
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--surface-1)] z-10">
        <div>
          <h3 id="sheets-modal-title" className="text-lg font-medium">
            Base de Datos en Google Sheets
          </h3>
          <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
            Sincronización automática en tiempo real sin guardados manuales.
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
        <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex items-start gap-3">
          <span className={`w-3 h-3 rounded-full shrink-0 mt-1 ${dotClass}`} aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="text-xs font-semibold">
              {getSyncStatusLabel(sync.status)} · {statusDesc}
            </div>
            <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed tabular-nums">
              {sync.lastSyncedAt
                ? `Última sincronización: ${new Date(sync.lastSyncedAt).toLocaleString('es-MX')}`
                : 'Cada movimiento se respalda y sube automáticamente.'}
            </p>
          </div>
        </div>

        {sync.errorMessage && (
          <div className="p-3.5 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/35 text-xs text-[var(--danger)] font-medium">
            {sync.errorMessage}
          </div>
        )}

        {sync.pendingChoice && (
          <div className="p-4 rounded-lg bg-[var(--warning-soft)] border border-[var(--warning)]/40 space-y-3">
            <p className="text-xs font-semibold text-[var(--warning)] max-w-prose leading-relaxed tabular-nums">
              La hoja &quot;{sync.pendingChoice.sheetName}&quot; ya tiene información guardada
              (revisión {sync.pendingChoice.revision}). ¿Qué prefieres hacer?
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={`${BTN_PRIMARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onClick={() => onResolveConflict('pull')}
              >
                Traer datos de Google Sheets
              </button>
              <button
                type="button"
                className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onClick={() => onResolveConflict('push')}
              >
                Subir mis datos actuales
              </button>
            </div>
          </div>
        )}

        <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--accent)]">
              Conecta tu Google Sheet en 3 pasos:
            </span>
            <button type="button" className={`${BTN_PRIMARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onCopyScript}>
              Copiar código Apps Script
            </button>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[var(--text-muted)] max-w-prose leading-relaxed">
            <li>
              Crea o abre una hoja en Google Sheets y entra a{' '}
              <strong className="text-[var(--text-primary)]">Extensiones → Apps Script</strong>.
            </li>
            <li>
              Pega el código copiado, guarda y ve a{' '}
              <strong className="text-[var(--text-primary)]">
                Implementar → Nueva implementación → Aplicación web
              </strong>{' '}
              (acceso: <em>Cualquier usuario</em>).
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
            <label htmlFor="sheets-url" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              URL de la Web App (Apps Script)
            </label>
            <input
              id="sheets-url"
              type="url"
              required
              value={sync.scriptUrl}
              aria-label="URL de la Web App de Apps Script"
              placeholder="https://script.google.com/macros/s/.../exec"
              className={`${FIELD_INPUT} text-xs sm:text-sm hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => onInputsChange(e.target.value, sync.token)}
            />
          </div>
          <div>
            <label
              htmlFor="sheets-token"
              className="block text-xs font-medium text-[var(--text-muted)] mb-1"
            >
              PIN de acceso
            </label>
            <input
              id="sheets-token"
              type="password"
              inputMode="numeric"
              required
              value={sync.token}
              aria-label="PIN de acceso"
              placeholder="PIN de 5 dígitos"
              className={`${FIELD_INPUT} text-xs sm:text-sm tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => onInputsChange(sync.scriptUrl, e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button type="submit" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
              Guardar y Reconectar
            </button>
            <button type="button" className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onDisconnect}>
              Cerrar sesión
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="text-xs font-semibold">Respaldos y exportación offline</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onExportCsv}>
              Descargar Excel (.csv)
            </button>
            <button type="button" className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onExportJson}>
              Respaldo JSON
            </button>
            <label className="inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--interactive)] hover:border-[var(--border-strong)] active:bg-[var(--interactive)] focus-within:ring-2 focus-within:ring-[var(--focus)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--surface-1)] text-xs font-medium cursor-pointer transition-colors motion-reduce:transition-none">
              <span>Restaurar JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                aria-label="Seleccionar archivo de respaldo JSON"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportJson(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

interface OrderHistoryModalProps {
  open: boolean;
  orders: OrderRecord[];
  fmt: (v: number) => string;
  onClose: () => void;
  onSelectOrder: (order: OrderRecord) => void;
  onDeleteOrder: (orderId: string) => void;
}

export function OrderHistoryModal({
  open,
  orders,
  fmt,
  onClose,
  onSelectOrder,
  onDeleteOrder,
}: OrderHistoryModalProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.folio.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
    );
  }, [orders, searchTerm]);

  if (!open) return null;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="order-history-modal-title"
      maxWidthClass="sm:max-w-3xl"
    >
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 sticky top-0 bg-[var(--surface-1)] z-10">
        <div>
          <h3 id="order-history-modal-title" className="reyna-display text-xl font-bold">
            Historial de Pedidos Guardados
          </h3>
          <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
            Consulta pedidos anteriores, cárgalos para imprimir o anúlalos para restaurar stock.
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar historial"
          className={`${BTN_GHOST_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={onClose}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="history-order-search"
            type="text"
            value={searchTerm}
            placeholder="Buscar folio, cliente o celular..."
            aria-label="Buscar pedidos en historial"
            className={`${FIELD_INPUT} pl-9 text-xs sm:text-sm hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {filteredOrders.length === 0 ? (
          <p className="py-8 text-center text-xs sm:text-sm text-[var(--text-muted)] max-w-prose mx-auto leading-relaxed">
            Aún no hay pedidos guardados con esta búsqueda.
          </p>
        ) : (
          <>
            <div className="md:hidden divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)]">
              {filteredOrders.map((order) => (
                <div key={order.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[var(--accent)] tabular-nums">
                        Pedido #{order.folio}
                      </span>
                      <h4 className="text-sm font-bold truncate">{order.customerName}</h4>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums max-w-prose leading-relaxed">
                        {order.date} · {order.contactChannel}
                        {order.phone ? ` · ${order.phone}` : ''}
                      </p>
                    </div>
                    <span className="text-base font-semibold tabular-nums shrink-0">
                      {fmt(order.total)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <span className="text-xs font-medium text-[var(--secondary-soft-text)]">
                      {order.deliveryType} · {order.paymentMethod}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => {
                          onSelectOrder(order);
                          onClose();
                        }}
                      >
                        Ver / Imprimir
                      </button>
                      <button
                        type="button"
                        className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => onDeleteOrder(order.id)}
                      >
                        Anular
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto reyna-scroll border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-strong)] bg-[var(--surface-1)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-3 px-3">Pedido</th>
                    <th className="py-3 px-3">Fecha</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3">Entrega / Pago</th>
                    <th className="py-3 px-3 text-right">Total</th>
                    <th className="py-3 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-[var(--interactive)]/50 transition-colors motion-reduce:transition-none"
                    >
                      <td className="py-3 px-3 font-semibold text-[var(--accent)] tabular-nums">
                        #{order.folio}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                        {order.date}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold">{order.customerName}</div>
                        <div className="text-xs text-[var(--text-muted)] tabular-nums">
                          {order.contactChannel}
                          {order.phone ? ` · ${order.phone}` : ''} · {order.items.length} partida(s)
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <span className="font-medium block">{order.deliveryType}</span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        {fmt(order.total)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() => {
                              onSelectOrder(order);
                              onClose();
                            }}
                          >
                            Ver / Imprimir
                          </button>
                          <button
                            type="button"
                            className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() => onDeleteOrder(order.id)}
                          >
                            Anular
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState;
  onClose: () => void;
}

export function ConfirmModal({ dialog, onClose }: ConfirmModalProps) {
  if (!dialog.open) return null;

  return (
    <ModalShell open={dialog.open} onClose={onClose} titleId="confirm-title" maxWidthClass="sm:max-w-sm">
      <div className="p-6 space-y-4">
        <div className="space-y-1">
          <h3 id="confirm-title" className="text-base font-medium">
            {dialog.title}
          </h3>
          <p className="text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
            {dialog.message}
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className={`${BTN_PRIMARY} bg-[var(--danger)] text-[var(--danger-foreground)] hover:opacity-90 active:opacity-90 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onClick={() => {
              const fn = dialog.onConfirm;
              onClose();
              if (fn) fn();
            }}
          >
            {dialog.okLabel || 'Confirmar'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
