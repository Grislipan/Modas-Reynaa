'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Crown,
  MessageCircle,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Store,
  Trash2,
} from 'lucide-react';
import {
  BTN_DANGER_SM,
  BTN_GHOST_SM,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
  FIELD_SELECT,
} from './ui/Primitives';
import {
  getNextOrderFolio,
  ORDER_PAYMENT_METHODS,
  SSR_REFERENCE_DATE,
  todayIso,
} from '@/lib/domain';
import {
  getSyncStatusDescription,
  getSyncStatusDotClass,
  getSyncStatusLabel,
} from '@/lib/ui-helpers';
import type { OrderFormInput } from '@/hooks/useModasReyna';
import type {
  ContactChannel,
  DeliveryType,
  EnrichedLot,
  OrderItem,
  OrderPaymentMethod,
  OrderRecord,
  SyncState,
} from '@/types/modas-reyna';

interface OrderFormViewProps {
  lots: EnrichedLot[];
  orders: OrderRecord[];
  sync: SyncState;
  fmt: (v: number) => string;
  prefillLotId?: string | null;
  selectedOrder?: OrderRecord | null;
  onClearPrefill?: () => void;
  onClearSelectedOrder?: () => void;
  onSaveOrder: (form: OrderFormInput) => OrderRecord | null;
  onOpenSheetsModal: () => void;
}

function createEmptyRow(index: number): OrderItem {
  return {
    id: `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    quantity: 1,
    description: '',
    unitPrice: 0,
    unitCost: 0,
  };
}

function createInitialRows(): OrderItem[] {
  return [{ id: 'row-init-0', quantity: 1, description: '', unitPrice: 0, unitCost: 0 }];
}

export function OrderFormView({
  lots,
  orders,
  sync,
  fmt,
  prefillLotId,
  selectedOrder,
  onClearPrefill,
  onClearSelectedOrder,
  onSaveOrder,
  onOpenSheetsModal,
}: OrderFormViewProps) {
  const nextFolio = useMemo(() => getNextOrderFolio(orders), [orders]);

  const [folio, setFolio] = useState(nextFolio);
  const [date, setDate] = useState(SSR_REFERENCE_DATE);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactChannel, setContactChannel] = useState<ContactChannel>('Físico');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('Recoge en tienda');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('Efectivo');
  const [shipping, setShipping] = useState<number>(0);
  const [items, setItems] = useState<OrderItem[]>(createInitialRows);
  const [manualRows, setManualRows] = useState<Record<string, boolean>>({});
  const [loadedOrderFolio, setLoadedOrderFolio] = useState<string | null>(null);

  useEffect(() => {
    if (!loadedOrderFolio) {
      setFolio(nextFolio);
    }
  }, [nextFolio, loadedOrderFolio]);

  useEffect(() => {
    if (!loadedOrderFolio) {
      setDate(todayIso());
    }
  }, [loadedOrderFolio]);

  useEffect(() => {
    if (!prefillLotId) return;
    const target = lots.find((l) => l.id === prefillLotId);
    if (target) {
      setItems([
        {
          id: `row-${Date.now()}-prefill`,
          lotId: target.id,
          quantity: 1,
          description: target.name,
          unitPrice: target.salePrice,
          unitCost: Math.round(target.unitCost * 100) / 100,
        },
      ]);
      setManualRows({});
    }
    onClearPrefill?.();
  }, [prefillLotId, lots, onClearPrefill]);

  useEffect(() => {
    if (!selectedOrder) return;
    setLoadedOrderFolio(selectedOrder.folio);
    setFolio(selectedOrder.folio);
    setDate(selectedOrder.date);
    setCustomerName(selectedOrder.customerName);
    setPhone(selectedOrder.phone);
    setContactChannel(selectedOrder.contactChannel);
    setDeliveryType(selectedOrder.deliveryType);
    setPaymentMethod(selectedOrder.paymentMethod);
    setShipping(selectedOrder.shipping);

    const nextManual: Record<string, boolean> = {};
    const mappedItems =
      selectedOrder.items.length > 0
        ? selectedOrder.items.map((it) => {
            if (!it.lotId) nextManual[it.id] = true;
            return { ...it };
          })
        : [createEmptyRow(0)];
    setManualRows(nextManual);
    setItems(mappedItems);
    onClearSelectedOrder?.();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedOrder, onClearSelectedOrder]);

  const availableLots = useMemo(
    () => lots.filter((l) => l.remainingPieces > 0),
    [lots]
  );
  const soldOutLots = useMemo(
    () => lots.filter((l) => l.remainingPieces <= 0),
    [lots]
  );

  const subtotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        if (!it.description.trim()) return sum;
        return sum + Math.max(1, Number(it.quantity) || 1) * Math.max(0, Number(it.unitPrice) || 0);
      }, 0),
    [items]
  );

  const totalFinal = subtotal + Math.max(0, Number(shipping) || 0);

  const printableItems = useMemo(
    () => items.filter((it) => it.description.trim().length > 0),
    [items]
  );

  function resetForm(customFolio?: string) {
    setLoadedOrderFolio(null);
    setFolio(customFolio ?? nextFolio);
    setDate(todayIso());
    setCustomerName('');
    setPhone('');
    setContactChannel('Físico');
    setDeliveryType('Recoge en tienda');
    setPaymentMethod('Efectivo');
    setShipping(0);
    setItems([createEmptyRow(0)]);
    setManualRows({});
  }

  function selectInventoryForRow(rowId: string, selectedValue: string) {
    if (selectedValue === '__manual__') {
      setManualRows((prev) => ({ ...prev, [rowId]: true }));
      setItems((prev) =>
        prev.map((it) =>
          it.id === rowId
            ? { ...it, lotId: undefined, description: '', unitPrice: 0, unitCost: 0 }
            : it
        )
      );
      return;
    }

    setManualRows((prev) => ({ ...prev, [rowId]: false }));
    if (!selectedValue) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === rowId
            ? { ...it, lotId: undefined, description: '', unitPrice: 0, unitCost: 0 }
            : it
        )
      );
      return;
    }

    const matched = lots.find((l) => l.id === selectedValue);
    if (!matched) return;

    setItems((prev) =>
      prev.map((it) =>
        it.id === rowId
          ? {
              ...it,
              lotId: matched.id,
              description: matched.name,
              unitPrice: matched.salePrice,
              unitCost: Math.round(matched.unitCost * 100) / 100,
              quantity: Math.min(Math.max(1, it.quantity), Math.max(1, matched.remainingPieces)),
            }
          : it
      )
    );
  }

  function updateItem(id: string, patch: Partial<OrderItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function addRow() {
    setItems((prev) => [...prev, createEmptyRow(prev.length)]);
  }

  function removeRow(id: string) {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.id !== id)));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const saved = onSaveOrder({
      folio,
      date,
      customerName,
      phone,
      contactChannel,
      deliveryType,
      paymentMethod,
      shipping,
      items,
    });
    if (saved) {
      const nextAfterSave = getNextOrderFolio([saved, ...orders]);
      resetForm(nextAfterSave);
    }
  }

  const syncDotClass = getSyncStatusDotClass(sync.status);
  const syncDescription = getSyncStatusDescription(sync.status);

  return (
    <>
      {/* ================================================================== */}
      {/* VISTA INTERACTIVA EN PANTALLA (OCULTA AL IMPRIMIR)                 */}
      {/* ================================================================== */}
      <section className="no-print space-y-5 reyna-animate-view">
        {/* Indicador compacto de Google Sheets */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] text-xs">
          <div className="flex items-center gap-2 min-w-0" title={syncDescription}>
            <Cloud className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${syncDotClass}`} aria-hidden="true" />
            <span className="font-medium text-[var(--text-primary)] truncate">
              {getSyncStatusLabel(sync.status)}
            </span>
            <span className="text-[var(--text-muted)] tabular-nums">
              · {availableLots.length} producto(s) con stock listo
            </span>
          </div>
          <button
            type="button"
            className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onClick={onOpenSheetsModal}
          >
            {sync.connected ? 'Configurar Sheets' : 'Conectar Sheets'}
          </button>
        </div>

        {/* Formulario Nota de Pedido */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] shadow-[var(--shadow-sm)] overflow-hidden"
        >
          {/* Membrete Editorial Boutique */}
          <div className="p-4 sm:p-6 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-4 flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-1)] flex flex-col items-center justify-center text-[var(--accent)] shrink-0">
                  <Crown className="w-5 h-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Modas</span>
                </div>
                <div>
                  <span className="block text-xs font-medium uppercase tracking-widest text-[var(--accent)]">
                    Boutique
                  </span>
                  <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
                    MODAS REYNA
                  </h2>
                </div>
              </div>

              <div className="lg:col-span-5 text-xs sm:text-sm space-y-1 text-[var(--text-primary)]">
                <p className="font-semibold tracking-tight leading-snug max-w-prose">
                  AVENIDA NACIONAL # 10, SAN PABLITO CHICONCUAC.
                </p>
                <p className="flex items-center gap-1.5 font-medium tabular-nums leading-snug max-w-prose">
                  <Phone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <span>TEL.: 55 4894 2906 / 59 5101 9198</span>
                </p>
                <p className="flex items-center gap-1.5 font-medium text-[var(--accent)] leading-snug max-w-prose">
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Facebook: REYNA MUÑOZ</span>
                </p>
              </div>

              <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="order-folio"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] w-14 shrink-0"
                  >
                    Pedido
                  </label>
                  <input
                    id="order-folio"
                    type="text"
                    required
                    aria-label="Número de folio del pedido"
                    className={`${FIELD_INPUT} font-semibold tabular-nums text-center border-[var(--border-strong)] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    value={folio}
                    onChange={(e) => setFolio(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="order-date"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] w-14 shrink-0"
                  >
                    Fecha
                  </label>
                  <input
                    id="order-date"
                    type="date"
                    required
                    aria-label="Fecha del pedido"
                    className={`${FIELD_INPUT} text-xs sm:text-sm font-medium tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Datos del cliente */}
          <div className="p-4 sm:p-6 space-y-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--accent)]">
                Datos del cliente
              </h3>
              {loadedOrderFolio && (
                <span className="px-3 py-1 rounded-full text-xs font-medium tabular-nums bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                  Viendo pedido #{loadedOrderFolio}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-7">
                <label
                  htmlFor="order-customer"
                  className="block text-xs font-medium text-[var(--text-muted)] mb-1"
                >
                  Nombre (opcional)
                </label>
                <input
                  id="order-customer"
                  type="text"
                  aria-label="Nombre del cliente (opcional)"
                  placeholder="Opcional (por defecto Cliente mostrador)"
                  className={`${FIELD_INPUT} min-h-[44px] font-medium hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="order-phone"
                  className="block text-xs font-medium text-[var(--text-muted)] mb-1"
                >
                  Celular (opcional)
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  aria-label="Número de celular del cliente (opcional)"
                  placeholder="Opcional · Ej. 55 1234 5678"
                  className={`${FIELD_INPUT} min-h-[44px] font-medium tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            {/* Medio de contacto */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Medio de contacto:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'WhatsApp', Icon: MessageCircle },
                    { id: 'Facebook', Icon: Share2 },
                    { id: 'Físico', Icon: Store },
                  ] as const
                ).map(({ id, Icon }) => {
                  const selected = contactChannel === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      className={`${selected ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} rounded-full min-h-[40px] px-4 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onClick={() => setContactChannel(id)}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{id}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Partidas conectadas al inventario */}
          <div className="p-4 sm:p-6 space-y-3 border-b border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <PackageCheck className="w-4 h-4" aria-hidden="true" />
                <span>Pedido</span>
              </span>
            </div>

            {/* Vista MÓVIL: Filas con divisores finos */}
            <div className="sm:hidden divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-elevated)]">
              {items.map((row, idx) => {
                const matchedLot = row.lotId ? lots.find((l) => l.id === row.lotId) : undefined;
                const isManual = Boolean(manualRows[row.id]);
                const rowQty = Math.max(1, Number(row.quantity) || 1);
                const rowPrice = Math.max(0, Number(row.unitPrice) || 0);
                const rowTotal = rowQty * rowPrice;
                const overStock = Boolean(matchedLot && rowQty > matchedLot.remainingPieces);

                return (
                  <div key={row.id} className="p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] tabular-nums">
                        Artículo #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        aria-label={`Eliminar artículo ${idx + 1}`}
                        className={`${BTN_DANGER_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => removeRow(row.id)}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <select
                      value={isManual ? '__manual__' : row.lotId || ''}
                      aria-label={`Seleccionar producto del inventario renglón ${idx + 1}`}
                      className={`${FIELD_SELECT} min-h-[44px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onChange={(e) => selectInventoryForRow(row.id, e.target.value)}
                    >
                      <option value="">Selecciona producto del inventario...</option>
                      {availableLots.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} · {fmt(l.salePrice)} · {l.remainingPieces} en stock
                        </option>
                      ))}
                      {soldOutLots.map((l) => (
                        <option key={l.id} value={l.id} disabled>
                          {l.name} (Agotado)
                        </option>
                      ))}
                      <option value="__manual__">Otra prenda (escribir manual)</option>
                    </select>

                    {isManual && (
                      <div className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={row.description}
                          aria-label={`Descripción manual renglón ${idx + 1}`}
                          placeholder="Escribe el nombre de la prenda..."
                          className={`${FIELD_INPUT} col-span-8 min-h-[44px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                          onChange={(e) => updateItem(row.id, { description: e.target.value })}
                        />
                        <input
                          type="number"
                          min={0}
                          step={5}
                          value={row.unitPrice || ''}
                          aria-label={`Precio prenda manual móvil renglón ${idx + 1}`}
                          placeholder="Precio ($)"
                          className={`${FIELD_INPUT} col-span-4 min-h-[44px] text-right font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                          onChange={(e) =>
                            updateItem(row.id, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </div>
                    )}

                    {matchedLot && (
                      <p
                        className={`text-xs font-medium max-w-prose leading-relaxed tabular-nums ${
                          overStock ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                        }`}
                      >
                        {overStock
                          ? `Solo quedan ${matchedLot.remainingPieces} pzs disponibles en inventario`
                          : `Disponible en stock: ${matchedLot.remainingPieces} pzs`}
                      </p>
                    )}

                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-7">
                        <span className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                          Cantidad
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Disminuir cantidad renglón ${idx + 1}`}
                            className={`${BTN_SECONDARY_SM} w-10 min-h-[44px] px-0 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() =>
                              updateItem(row.id, { quantity: Math.max(1, rowQty - 1) })
                            }
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={row.quantity}
                            aria-label={`Cantidad móvil renglón ${idx + 1}`}
                            className={`${FIELD_INPUT} min-h-[44px] px-1 text-center font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onChange={(e) =>
                              updateItem(row.id, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                          />
                          <button
                            type="button"
                            aria-label={`Aumentar cantidad renglón ${idx + 1}`}
                            className={`${BTN_SECONDARY_SM} w-10 min-h-[44px] px-0 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() => updateItem(row.id, { quantity: rowQty + 1 })}
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="col-span-5 text-right pb-2">
                        <span className="block text-xs font-medium text-[var(--text-muted)]">
                          Total
                        </span>
                        <span className="text-sm font-semibold tabular-nums">
                          {row.description.trim() ? fmt(rowTotal) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vista ESCRITORIO: Tabla */}
            <div className="hidden sm:block overflow-x-auto reyna-scroll rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-strong)] bg-[var(--surface-1)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 px-3 w-24 text-right">Cant.</th>
                    <th className="py-2.5 px-3">Producto (Inventario) / Descripción</th>
                    <th className="py-2.5 px-3 w-28 text-right">Total</th>
                    <th className="py-2.5 px-2 w-12 text-right" aria-label="Quitar" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {items.map((row, idx) => {
                    const matchedLot = row.lotId
                      ? lots.find((l) => l.id === row.lotId)
                      : undefined;
                    const isManual = Boolean(manualRows[row.id]);
                    const rowQty = Math.max(1, Number(row.quantity) || 1);
                    const rowTotal = rowQty * Math.max(0, Number(row.unitPrice) || 0);
                    const overStock = Boolean(matchedLot && rowQty > matchedLot.remainingPieces);

                    return (
                      <tr key={row.id}>
                        <td className="p-2 align-top">
                          <input
                            type="number"
                            min={1}
                            value={row.quantity}
                            aria-label={`Cantidad renglón ${idx + 1}`}
                            className={`${FIELD_INPUT} text-right font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onChange={(e) =>
                              updateItem(row.id, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                          />
                        </td>
                        <td className="p-2 space-y-1.5">
                          <select
                            value={isManual ? '__manual__' : row.lotId || ''}
                            aria-label={`Descripción renglón ${idx + 1}`}
                            className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onChange={(e) => selectInventoryForRow(row.id, e.target.value)}
                          >
                            <option value="">Selecciona producto del inventario...</option>
                            {availableLots.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.name} · {fmt(l.salePrice)} · {l.remainingPieces} en stock
                              </option>
                            ))}
                            {soldOutLots.map((l) => (
                              <option key={l.id} value={l.id} disabled>
                                {l.name} (Agotado)
                              </option>
                            ))}
                            <option value="__manual__">Otra prenda (escribir manual)</option>
                          </select>

                          {isManual && (
                            <div className="grid grid-cols-12 gap-2">
                              <input
                                type="text"
                                value={row.description}
                                aria-label={`Texto libre renglón ${idx + 1}`}
                                placeholder="Escribe el nombre de la prenda..."
                                className={`${FIELD_INPUT} col-span-8 text-xs sm:text-sm hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                                onChange={(e) => updateItem(row.id, { description: e.target.value })}
                              />
                              <input
                                type="number"
                                min={0}
                                step={5}
                                value={row.unitPrice || ''}
                                aria-label={`Precio prenda manual renglón ${idx + 1}`}
                                placeholder="Precio ($)"
                                className={`${FIELD_INPUT} col-span-4 text-right font-semibold tabular-nums text-xs sm:text-sm hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                                onChange={(e) =>
                                  updateItem(row.id, {
                                    unitPrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                              />
                            </div>
                          )}

                          {matchedLot && (
                            <p
                              className={`text-xs font-medium px-1 max-w-prose leading-relaxed tabular-nums ${
                                overStock ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                              }`}
                            >
                              {overStock
                                ? `Excede stock disponible (${matchedLot.remainingPieces} pzs)`
                                : `En stock: ${matchedLot.remainingPieces} pzs · Vendidas: ${matchedLot.soldPieces}`}
                            </p>
                          )}
                        </td>
                        <td className="p-2 pt-4 text-right font-semibold text-sm tabular-nums pr-3 align-top">
                          {row.description.trim() ? fmt(rowTotal) : '—'}
                        </td>
                        <td className="p-2 pt-2.5 text-right align-top">
                          <button
                            type="button"
                            disabled={items.length <= 1}
                            aria-label={`Eliminar renglón ${idx + 1}`}
                            className={`${BTN_DANGER_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                            onClick={() => removeRow(row.id)}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-start">
              <button type="button" className={`${BTN_SECONDARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={addRow}>
                <Plus className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Agregar renglón</span>
              </button>
            </div>
          </div>

          {/* Pie de Nota: Entrega / Pago + Totales */}
          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 space-y-4 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Entrega y método de pago
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['Recoge en tienda', 'Envío a domicilio'] as const).map((mode) => {
                    const selected = deliveryType === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={selected}
                        className={`${
                          selected ? BTN_SECONDARY : BTN_GHOST_SM
                        } min-h-[44px] justify-start border ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-muted)]'
                        } hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                        onClick={() => setDeliveryType(mode)}
                      >
                        <span
                          className={`w-3 h-3 rounded-full border shrink-0 ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent)]'
                              : 'border-[var(--border-strong)] bg-transparent'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{mode}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-subtle)]">
                {ORDER_PAYMENT_METHODS.map((pm) => {
                  const selected = paymentMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      aria-pressed={selected}
                      className={`${selected ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} min-h-[42px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onClick={() => setPaymentMethod(pm)}
                    >
                      {pm}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] overflow-hidden flex flex-col justify-between">
              <div className="divide-y divide-[var(--border-subtle)]">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Subtotal
                  </span>
                  <span className="text-base font-semibold tabular-nums">{fmt(subtotal)}</span>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <label
                    htmlFor="order-shipping"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] shrink-0"
                  >
                    Envío ($)
                  </label>
                  <input
                    id="order-shipping"
                    type="number"
                    min={0}
                    step={10}
                    value={shipping}
                    aria-label="Costo de envío"
                    className={`${FIELD_INPUT} w-32 min-h-[38px] text-right font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                    onChange={(e) => setShipping(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--accent-soft)]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-soft-text)]">
                    Total Final
                  </span>
                  <span className="text-xl font-semibold text-[var(--accent-soft-text)] tabular-nums">
                    {fmt(totalFinal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Acciones de la Nota */}
          <div className="px-4 sm:px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={() => resetForm()}>
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Limpiar nota</span>
              </button>
              <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={() => window.print()}>
                <Printer className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Imprimir</span>
              </button>
            </div>

            <button
              type="submit"
              className={`${BTN_PRIMARY} w-full sm:w-auto min-h-[46px] px-6 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Guardar</span>
            </button>
          </div>
        </form>
      </section>

      {/* ================================================================== */}
      {/* FORMATO COMPACTO DE IMPRESIÓN EN 1 SOLA HOJA (.print-only-slip)    */}
      {/* ================================================================== */}
      <div className="print-only-slip hidden border border-[var(--border-strong)] rounded-lg p-4 text-xs text-[var(--ink-print)] bg-[var(--surface-print)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-strong)] pb-2.5 mb-2.5">
          <div>
            <div className="reyna-display text-lg font-semibold tracking-tight text-[var(--accent-soft-text)] leading-snug">
              MODAS REYNA
            </div>
            <p className="text-xs font-semibold mt-0.5 leading-snug max-w-prose">
              AVENIDA NACIONAL # 10, SAN PABLITO CHICONCUAC.
            </p>
            <p className="text-xs leading-snug max-w-prose tabular-nums">
              TEL.: 55 4894 2906 / 59 5101 9198 · Facebook: REYNA MUÑOZ
            </p>
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            <div className="font-semibold text-xs text-[var(--accent-soft-text)] tabular-nums">
              PEDIDO: #{folio || '0001'}
            </div>
            <div className="font-medium text-xs tabular-nums">Fecha: {date}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-b border-[var(--border-subtle)] pb-2 mb-2.5 text-xs">
          <div>
            <span className="font-semibold text-[var(--text-muted)]">Cliente: </span>
            <span className="font-semibold">{customerName || '____________________'}</span>
          </div>
          <div>
            <span className="font-semibold text-[var(--text-muted)]">Celular: </span>
            <span className="font-semibold tabular-nums">{phone || '______________'}</span>
          </div>
          <div className="text-right">
            <span className="font-semibold text-[var(--text-muted)]">Contacto: </span>
            <span className="font-semibold">{contactChannel}</span>
          </div>
        </div>

        <table className="w-full border-collapse mb-2.5 text-xs">
          <thead>
            <tr className="bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <th className="py-1 px-2 text-right w-14 border border-[var(--border-strong)]">
                Cant.
              </th>
              <th className="py-1 px-2 text-left border border-[var(--border-strong)]">
                Descripción
              </th>
              <th className="py-1 px-2 text-right w-24 border border-[var(--border-strong)]">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {(printableItems.length > 0 ? printableItems : items).map((row) => {
              const q = Math.max(1, Number(row.quantity) || 1);
              const p = Math.max(0, Number(row.unitPrice) || 0);
              return (
                <tr key={`print-${row.id}`}>
                  <td className="py-1 px-2 text-right border border-[var(--border-subtle)] font-semibold tabular-nums">
                    {row.description.trim() ? q : ''}
                  </td>
                  <td className="py-1 px-2 border border-[var(--border-subtle)]">
                    {row.description || '\u00A0'}
                  </td>
                  <td className="py-1 px-2 text-right border border-[var(--border-subtle)] font-semibold tabular-nums">
                    {row.description.trim() ? fmt(q * p) : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="text-xs space-y-1">
            <p className="leading-snug max-w-prose">
              <span className="font-semibold text-[var(--accent-soft-text)]">ENTREGA:</span>{' '}
              {deliveryType}
            </p>
            <p className="leading-snug max-w-prose">
              <span className="font-semibold text-[var(--accent-soft-text)]">MÉTODO DE PAGO:</span>{' '}
              {paymentMethod}
            </p>
            <p className="text-xs text-[var(--text-muted)] pt-1 leading-snug max-w-prose">
              Gracias por tu compra en Modas Reyna.
            </p>
          </div>

          <div className="w-48 border border-[var(--border-strong)] rounded-lg overflow-hidden text-xs">
            <div className="flex justify-between px-2.5 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold">TOTAL</span>
              <span className="font-semibold tabular-nums">{fmt(subtotal)}</span>
            </div>
            <div className="flex justify-between px-2.5 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold">ENVÍO</span>
              <span className="font-semibold tabular-nums">{fmt(shipping)}</span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5 bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-semibold text-xs">
              <span>TOTAL FINAL</span>
              <span className="tabular-nums">{fmt(totalFinal)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
