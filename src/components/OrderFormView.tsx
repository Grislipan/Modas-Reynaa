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
  Search,
  Share2,
  Store,
  Trash2,
} from 'lucide-react';
import { getNextOrderFolio, ORDER_PAYMENT_METHODS, todayIso } from '@/lib/domain';
import { getSyncStatusLabel } from '@/lib/ui-helpers';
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
  onClearPrefill?: () => void;
  onSaveOrder: (form: OrderFormInput) => OrderRecord | null;
  onDeleteOrder: (orderId: string) => void;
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

export function OrderFormView({
  lots,
  orders,
  sync,
  fmt,
  prefillLotId,
  onClearPrefill,
  onSaveOrder,
  onDeleteOrder,
  onOpenSheetsModal,
}: OrderFormViewProps) {
  const nextFolio = useMemo(() => getNextOrderFolio(orders), [orders]);

  const [folio, setFolio] = useState(nextFolio);
  const [date, setDate] = useState(() => todayIso());
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactChannel, setContactChannel] = useState<ContactChannel>('WhatsApp');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('Recoge en tienda');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('Efectivo');
  const [shipping, setShipping] = useState<number>(0);
  const [items, setItems] = useState<OrderItem[]>(() => [createEmptyRow(0), createEmptyRow(1)]);
  const [manualRows, setManualRows] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loadedOrderFolio, setLoadedOrderFolio] = useState<string | null>(null);

  useEffect(() => {
    if (!loadedOrderFolio) {
      setFolio(nextFolio);
    }
  }, [nextFolio, loadedOrderFolio]);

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
        createEmptyRow(1),
      ]);
      setManualRows({});
    }
    onClearPrefill?.();
  }, [prefillLotId, lots, onClearPrefill]);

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
    setContactChannel('WhatsApp');
    setDeliveryType('Recoge en tienda');
    setPaymentMethod('Efectivo');
    setShipping(0);
    setItems([createEmptyRow(0), createEmptyRow(1)]);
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

  function loadOrderIntoNote(order: OrderRecord) {
    setLoadedOrderFolio(order.folio);
    setFolio(order.folio);
    setDate(order.date);
    setCustomerName(order.customerName);
    setPhone(order.phone);
    setContactChannel(order.contactChannel);
    setDeliveryType(order.deliveryType);
    setPaymentMethod(order.paymentMethod);
    setShipping(order.shipping);

    const nextManual: Record<string, boolean> = {};
    const mappedItems =
      order.items.length > 0
        ? order.items.map((it) => {
            if (!it.lotId) nextManual[it.id] = true;
            return { ...it };
          })
        : [createEmptyRow(0)];
    setManualRows(nextManual);
    setItems(mappedItems);

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <>
      {/* ================================================================== */}
      {/* VISTA INTERACTIVA EN PANTALLA (OCULTA AL IMPRIMIR)                 */}
      {/* ================================================================== */}
      <section className="no-print space-y-5 mr-animate-view">
        {/* Barra rápida Google Sheets */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl mr-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl mr-badge-brand flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-extrabold">
                Nota de Pedido conectada al Inventario y Google Sheets
              </p>
              <p className="text-[11px] sm:text-xs mr-text-secondary">
                Estado: <strong>{getSyncStatusLabel(sync.status)}</strong> ·{' '}
                <strong>{availableLots.length}</strong> producto(s) con stock listo para pedir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSheetsModal}
            className="px-4 py-2.5 min-h-[42px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer shrink-0"
          >
            {sync.connected ? 'Configurar Sheets / Token' : 'Conectar Google Sheets y Token'}
          </button>
        </div>

        {/* Formulario Nota de Pedido */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl mr-card overflow-hidden border-2 border-fuchsia-300/80 dark:border-purple-700/80"
        >
          {/* Membrete Superior */}
          <div className="p-4 sm:p-7 border-b border-fuchsia-200/80 dark:border-purple-800/80 bg-gradient-to-r from-pink-50/90 via-white to-purple-50/90 dark:from-pink-950/30 dark:via-[#191122] dark:to-purple-950/35">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-4 flex items-center gap-3">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-fuchsia-400/70 dark:border-fuchsia-600/70 bg-white dark:bg-[#231830] flex flex-col items-center justify-center text-fuchsia-700 dark:text-fuchsia-300 shadow-sm shrink-0">
                  <Crown className="w-5 h-5 sm:w-6 sm:h-6 mb-0.5" aria-hidden="true" />
                  <span className="text-[9px] font-extrabold tracking-widest uppercase">Modas</span>
                </div>
                <div>
                  <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.22em] text-fuchsia-700 dark:text-fuchsia-300">
                    Boutique
                  </p>
                  <h2 className="mr-wordmark text-2xl sm:text-3xl font-bold tracking-tight text-fuchsia-800 dark:text-fuchsia-200 leading-none">
                    MODAS REYNA
                  </h2>
                </div>
              </div>

              <div className="lg:col-span-5 text-xs sm:text-sm space-y-1 text-fuchsia-950 dark:text-fuchsia-100">
                <p className="font-extrabold tracking-tight">
                  AVENIDA NACIONAL # 10, SAN PABLITO CHICONCUAC.
                </p>
                <p className="flex items-center gap-1.5 font-bold mr-tabular">
                  <Phone
                    className="w-3.5 h-3.5 text-fuchsia-600 dark:text-fuchsia-400 shrink-0"
                    aria-hidden="true"
                  />
                  TEL.: 55 4894 2906 / 59 5101 9198
                </p>
                <p className="flex items-center gap-1.5 font-bold text-fuchsia-700 dark:text-fuchsia-300">
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Facebook: REYNA MUÑOZ
                </p>
              </div>

              <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="order-folio"
                    className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-800 dark:text-fuchsia-300 w-14 shrink-0"
                  >
                    Pedido
                  </label>
                  <input
                    id="order-folio"
                    type="text"
                    required
                    value={folio}
                    onChange={(e) => setFolio(e.target.value)}
                    className="w-full px-3 py-2 min-h-[42px] rounded-xl mr-input text-sm font-extrabold mr-tabular text-center border-fuchsia-300 dark:border-purple-700"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="order-date"
                    className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-800 dark:text-fuchsia-300 w-14 shrink-0"
                  >
                    Fecha
                  </label>
                  <input
                    id="order-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 min-h-[42px] rounded-xl mr-input text-xs sm:text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Datos del cliente */}
          <div className="p-4 sm:p-6 space-y-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                Datos del cliente
              </h3>
              {loadedOrderFolio && (
                <span className="px-3 py-1 rounded-full text-[11px] font-bold mr-badge-brand">
                  Viendo pedido #{loadedOrderFolio}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-7">
                <label
                  htmlFor="order-customer"
                  className="block text-xs font-bold mr-text-secondary mb-1"
                >
                  Nombre:
                </label>
                <input
                  id="order-customer"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre completo del cliente"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl mr-input text-sm font-semibold"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="order-phone"
                  className="block text-xs font-bold mr-text-secondary mb-1"
                >
                  Celular:
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 55 1234 5678"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl mr-input text-sm font-bold mr-tabular"
                />
              </div>
            </div>

            {/* Medio de contacto */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="text-xs font-extrabold mr-text-secondary">Medio de Contacto:</span>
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
                      onClick={() => setContactChannel(id)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-full text-xs font-bold border transition cursor-pointer ${
                        selected
                          ? 'mr-btn-primary border-transparent'
                          : 'mr-btn-secondary border-[var(--border-subtle)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      {id}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Partidas conectadas al inventario */}
          <div className="p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-fuchsia-700 dark:text-fuchsia-300">
                <PackageCheck className="w-4 h-4" aria-hidden="true" />
                Productos del Pedido (conectado a Inventario)
              </span>
              <span className="text-[11px] mr-text-secondary">
                Al guardar, se descuenta del stock automáticamente
              </span>
            </div>

            {/* Vista MÓVIL: Tarjetas táctiles por renglón */}
            <div className="sm:hidden space-y-3">
              {items.map((row, idx) => {
                const matchedLot = row.lotId ? lots.find((l) => l.id === row.lotId) : undefined;
                const isManual = Boolean(manualRows[row.id]);
                const rowQty = Math.max(1, Number(row.quantity) || 1);
                const rowPrice = Math.max(0, Number(row.unitPrice) || 0);
                const rowTotal = rowQty * rowPrice;
                const overStock = Boolean(matchedLot && rowQty > matchedLot.remainingPieces);

                return (
                  <div
                    key={row.id}
                    className="p-3.5 rounded-2xl mr-subtle space-y-3 border border-fuchsia-200/70 dark:border-purple-800/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                        Artículo #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        disabled={items.length <= 1}
                        aria-label={`Eliminar artículo ${idx + 1}`}
                        className="p-2 rounded-lg mr-text-secondary hover:text-rose-600 disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <select
                      value={isManual ? '__manual__' : row.lotId || ''}
                      aria-label={`Seleccionar producto del inventario renglón ${idx + 1}`}
                      onChange={(e) => selectInventoryForRow(row.id, e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[44px] rounded-xl mr-input text-sm font-semibold"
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
                      <input
                        type="text"
                        value={row.description}
                        aria-label={`Descripción manual renglón ${idx + 1}`}
                        placeholder="Escribe el nombre de la prenda..."
                        onChange={(e) => updateItem(row.id, { description: e.target.value })}
                        className="w-full px-3 py-2.5 min-h-[44px] rounded-xl mr-input text-sm font-semibold"
                      />
                    )}

                    {matchedLot && (
                      <p
                        className={`text-[11px] font-bold ${
                          overStock
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {overStock
                          ? `Solo quedan ${matchedLot.remainingPieces} pzs disponibles en inventario`
                          : `Disponible en stock: ${matchedLot.remainingPieces} pzs`}
                      </p>
                    )}

                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <span className="block text-[10px] font-bold mr-text-secondary mb-1">
                          Cantidad
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(row.id, { quantity: Math.max(1, rowQty - 1) })
                            }
                            aria-label={`Disminuir cantidad renglón ${idx + 1}`}
                            className="w-10 h-11 rounded-xl mr-btn-secondary flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={row.quantity}
                            aria-label={`Cantidad móvil renglón ${idx + 1}`}
                            onChange={(e) =>
                              updateItem(row.id, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full px-1 py-2 min-h-[44px] rounded-xl mr-input text-sm font-extrabold text-center mr-tabular"
                          />
                          <button
                            type="button"
                            onClick={() => updateItem(row.id, { quantity: rowQty + 1 })}
                            aria-label={`Aumentar cantidad renglón ${idx + 1}`}
                            className="w-10 h-11 rounded-xl mr-btn-secondary flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="col-span-4">
                        <label
                          htmlFor={`mob-price-${row.id}`}
                          className="block text-[10px] font-bold mr-text-secondary mb-1"
                        >
                          P. Unit.
                        </label>
                        <input
                          id={`mob-price-${row.id}`}
                          type="number"
                          min={0}
                          step={5}
                          value={row.unitPrice}
                          onChange={(e) =>
                            updateItem(row.id, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2.5 py-2 min-h-[44px] rounded-xl mr-input text-sm font-bold text-right mr-tabular"
                        />
                      </div>

                      <div className="col-span-3 text-right pb-2">
                        <span className="block text-[10px] font-bold mr-text-secondary">Total</span>
                        <span className="text-sm font-extrabold mr-tabular">
                          {row.description.trim() ? fmt(rowTotal) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vista ESCRITORIO: Tabla */}
            <div className="hidden sm:block overflow-x-auto mr-scroll rounded-2xl border border-fuchsia-200 dark:border-purple-800">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="mr-brand-gradient text-white text-xs font-extrabold uppercase tracking-wider">
                    <th className="py-3 px-3 w-24 text-center">Cantidad</th>
                    <th className="py-3 px-3">Producto (Inventario) / Descripción</th>
                    <th className="py-3 px-3 w-32 text-right">P. Unit.</th>
                    <th className="py-3 px-3 w-28 text-right">Total</th>
                    <th className="py-3 px-2 w-12 text-center" aria-label="Quitar" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-fuchsia-100 dark:divide-purple-900/70">
                  {items.map((row, idx) => {
                    const matchedLot = row.lotId
                      ? lots.find((l) => l.id === row.lotId)
                      : undefined;
                    const isManual = Boolean(manualRows[row.id]);
                    const rowQty = Math.max(1, Number(row.quantity) || 1);
                    const rowTotal = rowQty * Math.max(0, Number(row.unitPrice) || 0);
                    const overStock = Boolean(matchedLot && rowQty > matchedLot.remainingPieces);

                    return (
                      <tr key={row.id} className="bg-[var(--bg-surface)]">
                        <td className="p-2 align-top">
                          <input
                            type="number"
                            min={1}
                            value={row.quantity}
                            aria-label={`Cantidad renglón ${idx + 1}`}
                            onChange={(e) =>
                              updateItem(row.id, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-xl mr-input text-sm font-extrabold text-center mr-tabular"
                          />
                        </td>
                        <td className="p-2 space-y-1.5">
                          <select
                            value={isManual ? '__manual__' : row.lotId || ''}
                            aria-label={`Descripción renglón ${idx + 1}`}
                            onChange={(e) => selectInventoryForRow(row.id, e.target.value)}
                            className="w-full px-3 py-2 rounded-xl mr-input text-sm font-semibold"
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
                            <input
                              type="text"
                              value={row.description}
                              aria-label={`Texto libre renglón ${idx + 1}`}
                              placeholder="Escribe el nombre de la prenda..."
                              onChange={(e) => updateItem(row.id, { description: e.target.value })}
                              className="w-full px-3 py-1.5 rounded-xl mr-input text-xs sm:text-sm font-semibold"
                            />
                          )}

                          {matchedLot && (
                            <p
                              className={`text-[11px] font-bold px-1 ${
                                overStock
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {overStock
                                ? `Excede stock disponible (${matchedLot.remainingPieces} pzs)`
                                : `En stock: ${matchedLot.remainingPieces} pzs · Vendidas: ${matchedLot.soldPieces}`}
                            </p>
                          )}
                        </td>
                        <td className="p-2 align-top">
                          <input
                            type="number"
                            min={0}
                            step={5}
                            value={row.unitPrice}
                            aria-label={`Precio unitario renglón ${idx + 1}`}
                            onChange={(e) =>
                              updateItem(row.id, {
                                unitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-xl mr-input text-sm font-bold text-right mr-tabular"
                          />
                        </td>
                        <td className="p-2 pt-4 text-right font-extrabold text-sm mr-tabular pr-3 align-top">
                          {row.description.trim() ? fmt(rowTotal) : '—'}
                        </td>
                        <td className="p-2 pt-2.5 text-center align-top">
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            disabled={items.length <= 1}
                            aria-label={`Eliminar renglón ${idx + 1}`}
                            className="w-8 h-8 rounded-lg mr-text-secondary hover:text-rose-600 disabled:opacity-25 flex items-center justify-center cursor-pointer"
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
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" aria-hidden="true" />
                Agregar renglón
              </button>
            </div>
          </div>

          {/* Pie de Nota: ENTREGA / Pago + TOTAL / ENVIO / TOTAL */}
          <div className="p-4 sm:p-6 pt-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 p-4 rounded-2xl mr-subtle space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="px-4 py-1.5 rounded-full mr-brand-gradient text-white text-xs font-extrabold uppercase tracking-widest text-center">
                  Entrega
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['Recoge en tienda', 'Envío a domicilio'] as const).map((mode) => {
                    const selected = deliveryType === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setDeliveryType(mode)}
                        aria-pressed={selected}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                          selected
                            ? 'bg-[var(--bg-surface)] border-fuchsia-500 text-fuchsia-700 dark:text-fuchsia-300 shadow-sm'
                            : 'border-[var(--border-subtle)] mr-text-secondary hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                            selected ? 'border-fuchsia-600 bg-fuchsia-500' : 'border-fuchsia-300'
                          }`}
                        />
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]">
                {ORDER_PAYMENT_METHODS.map((pm) => {
                  const selected = paymentMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      aria-pressed={selected}
                      className={`flex items-center justify-center px-2 py-2.5 min-h-[44px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                        selected
                          ? 'mr-btn-primary border-transparent'
                          : 'mr-btn-secondary border-[var(--border-subtle)]'
                      }`}
                    >
                      {pm}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-fuchsia-200 dark:border-purple-800 overflow-hidden flex flex-col justify-between">
              <div className="divide-y divide-fuchsia-100 dark:divide-purple-900/70">
                <div className="flex items-center justify-between px-4 py-3 bg-[var(--bg-surface)]">
                  <span className="px-3 py-1 rounded-lg mr-brand-gradient text-white text-[11px] font-extrabold uppercase tracking-wider">
                    Total
                  </span>
                  <span className="text-base font-extrabold mr-tabular">{fmt(subtotal)}</span>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[var(--bg-surface)]">
                  <label
                    htmlFor="order-shipping"
                    className="px-3 py-1 rounded-lg mr-brand-gradient text-white text-[11px] font-extrabold uppercase tracking-wider shrink-0"
                  >
                    Envío
                  </label>
                  <input
                    id="order-shipping"
                    type="number"
                    min={0}
                    step={10}
                    value={shipping}
                    onChange={(e) => setShipping(Math.max(0, Number(e.target.value) || 0))}
                    className="w-32 px-3 py-1.5 min-h-[40px] rounded-xl mr-input text-sm font-extrabold text-right mr-tabular"
                  />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-950/35 dark:to-purple-950/40">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-800 dark:text-fuchsia-200">
                    Total Final
                  </span>
                  <span className="text-xl font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                    {fmt(totalFinal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Acciones de la Nota */}
          <div className="px-4 sm:px-6 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetForm()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Limpiar nota
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-2xl mr-btn-secondary text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" aria-hidden="true" />
                Imprimir
              </button>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl mr-btn-primary text-sm font-extrabold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Guardar Pedido y Descontar Stock
            </button>
          </div>
        </form>

        {/* Historial de Pedidos */}
        <div className="p-5 sm:p-6 rounded-3xl mr-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">Historial de Pedidos Guardados</h3>
              <p className="text-xs mr-text-secondary">
                Consulta pedidos anteriores, cárgalos para imprimir o anúlalos para restaurar stock.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 mr-text-secondary absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar folio, cliente o tel..."
                aria-label="Buscar pedidos"
                className="w-full pl-9 pr-3 py-2 min-h-[42px] rounded-xl mr-input text-xs sm:text-sm"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <p className="py-6 text-center text-xs sm:text-sm mr-text-secondary">
              Aún no hay pedidos guardados con esta nota.
            </p>
          ) : (
            <>
              {/* Tarjetas Móvil */}
              <div className="md:hidden space-y-2.5">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="p-4 rounded-2xl mr-subtle space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                          Pedido #{order.folio}
                        </span>
                        <h4 className="text-sm font-extrabold">{order.customerName}</h4>
                        <p className="text-[11px] mr-text-secondary">
                          {order.date} · {order.contactChannel}
                          {order.phone ? ` · ${order.phone}` : ''}
                        </p>
                      </div>
                      <span className="text-base font-extrabold mr-tabular">{fmt(order.total)}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold mr-badge-brand">
                        {order.deliveryType} · {order.paymentMethod}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadOrderIntoNote(order)}
                          className="px-3 py-1.5 min-h-[36px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
                        >
                          Ver / Imprimir
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(order.id)}
                          className="px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          Anular
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabla Escritorio */}
              <div className="hidden md:block overflow-x-auto mr-scroll">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider mr-text-secondary">
                      <th className="pb-3 pr-3">Pedido</th>
                      <th className="pb-3 px-3">Fecha</th>
                      <th className="pb-3 px-3">Cliente</th>
                      <th className="pb-3 px-3">Entrega / Pago</th>
                      <th className="pb-3 px-3 text-right">Total</th>
                      <th className="pb-3 pl-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--bg-subtle)]/60 transition">
                        <td className="py-3 pr-3 font-extrabold text-fuchsia-700 dark:text-fuchsia-300 mr-tabular">
                          #{order.folio}
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold mr-text-secondary mr-tabular">
                          {order.date}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold">{order.customerName}</p>
                          <p className="text-[11px] mr-text-secondary">
                            {order.contactChannel}
                            {order.phone ? ` · ${order.phone}` : ''} · {order.items.length} partida(s)
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <span className="font-semibold block">{order.deliveryType}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold mr-badge-brand">
                            {order.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold mr-tabular">
                          {fmt(order.total)}
                        </td>
                        <td className="py-3 pl-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => loadOrderIntoNote(order)}
                            className="px-2.5 py-1.5 rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
                          >
                            Ver / Imprimir
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(order.id)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            Anular
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ================================================================== */}
      {/* FORMATO ULTRA-COMPACTO DE IMPRESIÓN EN 1 SOLA HOJA (.print-only)   */}
      {/* ================================================================== */}
      <div className="print-only-slip hidden border-2 border-[#C026D3] rounded-xl p-4 text-[11px] text-[#1E1028] bg-white">
        <div className="flex items-start justify-between gap-4 border-b border-[#C026D3] pb-2.5 mb-2.5">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-[#86198F] leading-none">
              MODAS REYNA
            </p>
            <p className="text-[10px] font-bold mt-1">
              AVENIDA NACIONAL # 10, SAN PABLITO CHICONCUAC.
            </p>
            <p className="text-[10px]">
              TEL.: 55 4894 2906 / 59 5101 9198 · Facebook: REYNA MUÑOZ
            </p>
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            <p className="font-extrabold text-xs text-[#86198F]">
              PEDIDO: #{folio || '0001'}
            </p>
            <p className="font-semibold text-[10px]">Fecha: {date}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-b border-[#EFE5F4] pb-2 mb-2.5 text-[10px]">
          <div>
            <span className="font-bold text-[#645072]">Cliente: </span>
            <span className="font-bold">{customerName || '____________________'}</span>
          </div>
          <div>
            <span className="font-bold text-[#645072]">Celular: </span>
            <span className="font-bold">{phone || '______________'}</span>
          </div>
          <div className="text-right">
            <span className="font-bold text-[#645072]">Contacto: </span>
            <span className="font-bold">{contactChannel}</span>
          </div>
        </div>

        <table className="w-full border-collapse mb-2.5 text-[10px]">
          <thead>
            <tr className="bg-[#86198F] text-white">
              <th className="py-1 px-2 text-center w-14 border border-[#86198F]">Cant.</th>
              <th className="py-1 px-2 text-left border border-[#86198F]">Descripción</th>
              <th className="py-1 px-2 text-right w-20 border border-[#86198F]">P. Unit.</th>
              <th className="py-1 px-2 text-right w-24 border border-[#86198F]">Total</th>
            </tr>
          </thead>
          <tbody>
            {(printableItems.length > 0 ? printableItems : items).map((row) => {
              const q = Math.max(1, Number(row.quantity) || 1);
              const p = Math.max(0, Number(row.unitPrice) || 0);
              return (
                <tr key={`print-${row.id}`}>
                  <td className="py-1 px-2 text-center border border-[#D8B4FE] font-bold">
                    {row.description.trim() ? q : ''}
                  </td>
                  <td className="py-1 px-2 border border-[#D8B4FE]">
                    {row.description || '\u00A0'}
                  </td>
                  <td className="py-1 px-2 text-right border border-[#D8B4FE]">
                    {row.description.trim() ? fmt(p) : ''}
                  </td>
                  <td className="py-1 px-2 text-right border border-[#D8B4FE] font-bold">
                    {row.description.trim() ? fmt(q * p) : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="text-[10px] space-y-1">
            <p>
              <span className="font-bold text-[#86198F]">ENTREGA:</span> {deliveryType}
            </p>
            <p>
              <span className="font-bold text-[#86198F]">MÉTODO DE PAGO:</span> {paymentMethod}
            </p>
            <p className="text-[9px] text-[#645072] pt-1">
              ¡Gracias por tu compra en Modas Reyna!
            </p>
          </div>

          <div className="w-48 border border-[#C026D3] rounded-lg overflow-hidden text-[10px]">
            <div className="flex justify-between px-2.5 py-1 border-b border-[#EFE5F4]">
              <span className="font-bold">TOTAL</span>
              <span className="font-bold">{fmt(subtotal)}</span>
            </div>
            <div className="flex justify-between px-2.5 py-1 border-b border-[#EFE5F4]">
              <span className="font-bold">ENVÍO</span>
              <span className="font-bold">{fmt(shipping)}</span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5 bg-[#FAE8FF] text-[#86198F] font-extrabold text-xs">
              <span>TOTAL FINAL</span>
              <span>{fmt(totalFinal)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
