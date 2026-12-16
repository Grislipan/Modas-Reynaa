'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildAccountingCsv,
  buildAutoSuggestions,
  buildCvuInterpretations,
  buildCvuScenarios,
  buildDefaultState,
  calcAccountingSummary,
  calcCvuModel,
  calcMonthlySummary,
  enrichLot,
  formatCurrency,
  getRealCvuInputs,
  loadLocalState,
  sanitizeState,
  saveLocalState,
  SSR_REFERENCE_DATE,
  todayIso,
} from '@/lib/domain';
import {
  APPS_SCRIPT_CODE,
  isValidScriptUrl,
  loadSheetsConfig,
  pingSheets,
  pullSheets,
  pushSheets,
  saveSheetsConfig,
  validateAccessPin,
} from '@/lib/sheets';
import { deterministicBarcodeFromId, normalizeBarcodeText } from '@/lib/barcode';
import type {
  AppState,
  ContactChannel,
  DeliveryType,
  ExpenseCategory,
  ExpenseType,
  Lot,
  OrderItem,
  OrderPaymentMethod,
  OrderRecord,
  PaymentMethod,
  SaleRecord,
  SyncState,
  ToastItem,
} from '@/types/modas-reyna';

export interface LotFormInput {
  id: string;
  name: string;
  category: Lot['category'];
  date: string;
  totalPieces: number;
  soldPieces: number;
  lotCost: number;
  extraCosts: number;
  salePrice: number;
  barcode: string;
}

export interface SaleFormInput {
  lotId: string;
  date: string;
  quantity: number;
  unitPrice: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface ExpenseFormInput {
  date: string;
  name: string;
  category: ExpenseCategory;
  type: ExpenseType;
  amount: number;
}

export interface IdeaFormInput {
  title: string;
  category: string;
  notes: string;
}

export interface OrderFormInput {
  folio: string;
  date: string;
  customerName: string;
  phone: string;
  contactChannel: ContactChannel;
  deliveryType: DeliveryType;
  paymentMethod: OrderPaymentMethod;
  shipping: number;
  items: OrderItem[];
}

export function useModasReyna() {
  const [state, setState] = useState<AppState>(() => buildDefaultState(SSR_REFERENCE_DATE));
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [sync, setSync] = useState<SyncState>({
    scriptUrl: '',
    token: '',
    connected: false,
    lastSyncedAt: null,
    status: 'local',
    errorMessage: '',
    dirty: false,
    pendingChoice: null,
  });

  const stateRef = useRef(state);
  const syncRef = useRef(sync);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  stateRef.current = state;
  syncRef.current = sync;

  const toast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const applyThemeClass = useCallback((theme: 'light' | 'dark') => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  }, []);

  const pushToSheets = useCallback(async (overrideUrl?: string, overrideToken?: string) => {
    const curSync = syncRef.current;
    const scriptUrl = (overrideUrl ?? curSync.scriptUrl).trim();
    const token = overrideToken ?? curSync.token;

    if (!isValidScriptUrl(scriptUrl)) return;

    setSync((prev) => ({ ...prev, status: 'syncing', errorMessage: '' }));

    try {
      const res = await pushSheets({ scriptUrl, token }, stateRef.current);
      const updatedAt = res.updatedAt || new Date().toISOString();
      const revision = res.revision || stateRef.current.meta.revision;

      setState((prev) => {
        const next: AppState = {
          ...prev,
          meta: { revision, updatedAt },
        };
        saveLocalState(next);
        return next;
      });

      setSync((prev) => ({
        ...prev,
        connected: true,
        scriptUrl,
        token,
        lastSyncedAt: updatedAt,
        dirty: false,
        status: 'synced',
        errorMessage: '',
      }));

      saveSheetsConfig({
        scriptUrl,
        token,
        connected: true,
        lastSyncedAt: updatedAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar en Google Sheets.';
      setSync((prev) => ({ ...prev, status: 'error', errorMessage: msg }));
    }
  }, []);

  const pullFromSheets = useCallback(
    async (silent = false, overrideUrl?: string, overrideToken?: string) => {
      const curSync = syncRef.current;
      const scriptUrl = (overrideUrl ?? curSync.scriptUrl).trim();
      const token = overrideToken ?? curSync.token;

      if (!isValidScriptUrl(scriptUrl)) return;
      if (!silent) {
        setSync((prev) => ({ ...prev, status: 'syncing', errorMessage: '' }));
      }

      try {
        const res = await pullSheets({ scriptUrl, token });
        const remoteRev = Number(res.revision || 0);
        const localRev = Number(stateRef.current.meta?.revision || 0);

        if (!silent || remoteRev > localRev) {
          if (res.data && typeof res.data === 'object') {
            const candidate = res.data as { lots?: unknown[] };
            if (Array.isArray(candidate.lots) && candidate.lots.length > 0) {
              const sanitized = sanitizeState(res.data);
              setState(sanitized);
              applyThemeClass(sanitized.settings.theme);
              saveLocalState(sanitized);
              if (!silent) toast('Datos actualizados desde Google Sheets', 'success');
            }
          }
        }

        const nowIso = new Date().toISOString();
        setSync((prev) => ({
          ...prev,
          connected: true,
          scriptUrl,
          token,
          lastSyncedAt: nowIso,
          dirty: false,
          status: 'synced',
          errorMessage: '',
        }));

        saveSheetsConfig({
          scriptUrl,
          token,
          connected: true,
          lastSyncedAt: nowIso,
        });
      } catch (err) {
        if (!silent) {
          const msg = err instanceof Error ? err.message : 'No se pudo leer desde Google Sheets.';
          setSync((prev) => ({ ...prev, status: 'error', errorMessage: msg }));
          toast(msg, 'error');
        }
      }
    },
    [applyThemeClass, toast]
  );

  const scheduleSync = useCallback(() => {
    const curSync = syncRef.current;
    if (!curSync.connected || !isValidScriptUrl(curSync.scriptUrl)) {
      setSync((prev) => ({ ...prev, status: 'local', dirty: false }));
      return;
    }

    setSync((prev) => ({ ...prev, dirty: true, status: 'pending' }));
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(() => {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        void pushToSheets();
      }
    }, 900);
  }, [pushToSheets]);

  const commitState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        let next = updater(prev);
        const real = getRealCvuInputs(next);
        next = {
          ...next,
          cvu: { ...next.cvu, ...real, useRealData: true },
          meta: {
            revision: (Number(next.meta?.revision) || 1) + 1,
            updatedAt: new Date().toISOString(),
          },
        };
        saveLocalState(next);
        stateRef.current = next;
        return next;
      });
      scheduleSync();
    },
    [scheduleSync]
  );

  useEffect(() => {
    const localState = loadLocalState();
    const loadedState = {
      ...localState,
      cvu: { ...localState.cvu, ...getRealCvuInputs(localState), useRealData: true },
    };
    const cfg = loadSheetsConfig();

    setState(loadedState);
    stateRef.current = loadedState;
    applyThemeClass(loadedState.settings.theme);

    setSync({
      scriptUrl: cfg.scriptUrl,
      token: cfg.token,
      connected: cfg.connected,
      lastSyncedAt: cfg.lastSyncedAt,
      status: cfg.connected ? 'synced' : 'local',
      errorMessage: '',
      dirty: false,
      pendingChoice: null,
    });
    setHydrated(true);

    if (cfg.connected) {
      void pullFromSheets(true, cfg.scriptUrl, cfg.token);
    }

    const onOnline = () => {
      if (syncRef.current.connected) {
        if (syncRef.current.dirty) void pushToSheets();
        else void pullFromSheets(true);
      }
    };

    const onOffline = () => {
      if (syncRef.current.connected) {
        setSync((prev) => ({ ...prev, status: 'pending' }));
      }
    };

    const onFocus = () => {
      if (
        syncRef.current.connected &&
        !syncRef.current.dirty &&
        syncRef.current.status !== 'syncing'
      ) {
        void pullFromSheets(true);
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('focus', onFocus);

    const pollTimer = setInterval(() => {
      if (
        syncRef.current.connected &&
        document.visibilityState === 'visible' &&
        !syncRef.current.dirty &&
        syncRef.current.status !== 'syncing'
      ) {
        void pullFromSheets(true);
      }
    }, 20000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('focus', onFocus);
      clearInterval(pollTimer);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [applyThemeClass, pullFromSheets, pushToSheets]);

  // Computados
  const fmt = useCallback(
    (val: number) => formatCurrency(val, state.settings.currency),
    [state.settings.currency]
  );

  const summary = useMemo(() => calcMonthlySummary(state), [state]);
  const accounting = useMemo(
    () => calcAccountingSummary(state, state.settings.activeMonth),
    [state]
  );
  const cvu = useMemo(() => calcCvuModel(state.cvu), [state.cvu]);
  const cvuInterpretations = useMemo(() => buildCvuInterpretations(cvu, fmt), [cvu, fmt]);
  const cvuScenarios = useMemo(() => buildCvuScenarios(cvu, fmt), [cvu, fmt]);
  const autoSuggestions = useMemo(() => buildAutoSuggestions(summary, fmt), [summary, fmt]);
  const pendingIdeasCount = useMemo(
    () => state.suggestions.filter((s) => !s.done).length,
    [state.suggestions]
  );

  // Acciones de dominio
  const toggleTheme = useCallback(() => {
    const nextTheme = stateRef.current.settings.theme === 'dark' ? 'light' : 'dark';
    applyThemeClass(nextTheme);
    commitState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme: nextTheme },
    }));
  }, [applyThemeClass, commitState]);

  const setActiveMonth = useCallback(
    (activeMonth: string) => {
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeMonth },
      }));
    },
    [commitState]
  );

  const setTargetMonthlyProfit = useCallback(
    (value: number) => {
      const clean = Math.max(0, Number(value) || 0);
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, targetMonthlyProfit: clean },
        cvu: { ...prev.cvu, targetProfit: clean, useRealData: true },
      }));
    },
    [commitState]
  );

  const quickSell = useCallback(
    (lotId: string, delta: 1 | -1) => {
      const lot = stateRef.current.lots.find((l) => l.id === lotId);
      if (!lot) return;
      const nextSold = Math.min(lot.totalPieces, Math.max(0, lot.soldPieces + delta));
      if (nextSold === lot.soldPieces) return;

      const enriched = enrichLot(lot);

      commitState((prev) => {
        const lots = prev.lots.map((l) =>
          l.id === lotId ? { ...l, soldPieces: nextSold } : l
        );
        let sales = [...prev.sales];
        if (delta > 0) {
          sales.unshift({
            id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            date: todayIso(),
            lotId: lot.id,
            lotName: lot.name,
            quantity: 1,
            unitPrice: lot.salePrice,
            unitCost: Math.round(enriched.unitCost * 100) / 100,
            paymentMethod: 'Efectivo',
            notes: 'Venta rápida +1',
          });
        } else {
          const idx = sales.findIndex((s) => s.lotId === lot.id);
          if (idx !== -1) {
            if (sales[idx].quantity > 1) {
              sales[idx] = { ...sales[idx], quantity: sales[idx].quantity - 1 };
            } else {
              sales = sales.filter((_, i) => i !== idx);
            }
          }
        }
        return { ...prev, lots, sales };
      });

      toast(
        delta > 0 ? `+1 pieza vendida de ${lot.name}` : `Venta ajustada en ${lot.name}`,
        delta > 0 ? 'success' : 'info'
      );
    },
    [commitState, toast]
  );

  const saveLot = useCallback(
    (form: LotFormInput) => {
      const existing = form.id
        ? stateRef.current.lots.find((l) => l.id === form.id)
        : undefined;
      const lotId = form.id || `lot-${Date.now()}`;
      const totalPieces = Math.max(1, Math.round(Number(form.totalPieces) || 1));
      const soldPieces = existing
        ? Math.min(totalPieces, Math.max(0, existing.soldPieces))
        : 0;
      const extraCosts = existing ? Math.max(0, Number(existing.extraCosts) || 0) : 0;
      const rawBarcode = form.barcode ? form.barcode.trim() : '';
      const barcode = rawBarcode
        ? normalizeBarcodeText(rawBarcode).slice(0, 32)
        : deterministicBarcodeFromId(lotId);

      const payload: Lot = {
        id: lotId,
        name: form.name.trim() || 'Lote sin nombre',
        category: form.category,
        date: form.date || todayIso(),
        totalPieces,
        soldPieces,
        lotCost: Math.max(0, Number(form.lotCost) || 0),
        extraCosts,
        salePrice: Math.max(0, Number(form.salePrice) || 0),
        barcode,
      };

      commitState((prev) => ({
        ...prev,
        lots: form.id
          ? prev.lots.map((l) => (l.id === form.id ? payload : l))
          : [payload, ...prev.lots],
      }));

      toast(form.id ? 'Lote actualizado correctamente' : 'Nuevo lote agregado', 'success');
    },
    [commitState, toast]
  );

  const deleteLot = useCallback(
    (lotId: string) => {
      commitState((prev) => ({
        ...prev,
        lots: prev.lots.filter((l) => l.id !== lotId),
      }));
      toast('Lote eliminado', 'info');
    },
    [commitState, toast]
  );

  const registerSale = useCallback(
    (form: SaleFormInput): boolean => {
      const lot = stateRef.current.lots.find((l) => l.id === form.lotId);
      if (!lot) {
        toast('Selecciona una prenda o lote primero', 'error');
        return false;
      }
      const remaining = Math.max(0, lot.totalPieces - lot.soldPieces);
      const qty = Math.max(1, Math.round(Number(form.quantity) || 1));
      if (remaining > 0 && qty > remaining) {
        toast(`Solo quedan ${remaining} piezas disponibles en este lote`, 'error');
        return false;
      }

      const enriched = enrichLot(lot);
      const unitPrice = Math.max(0, Number(form.unitPrice) || 0);

      commitState((prev) => ({
        ...prev,
        lots: prev.lots.map((l) =>
          l.id === lot.id
            ? { ...l, soldPieces: Math.min(l.totalPieces, l.soldPieces + qty) }
            : l
        ),
        sales: [
          {
            id: `sale-${Date.now()}`,
            date: form.date || todayIso(),
            lotId: lot.id,
            lotName: lot.name,
            quantity: qty,
            unitPrice,
            unitCost: Math.round(enriched.unitCost * 100) / 100,
            paymentMethod: form.paymentMethod,
            notes: form.notes.trim(),
          },
          ...prev.sales,
        ],
      }));

      toast(`Venta registrada (${qty} ${qty === 1 ? 'pza' : 'pzas'})`, 'success');
      return true;
    },
    [commitState, toast]
  );

  const deleteSale = useCallback(
    (saleId: string) => {
      const sale = stateRef.current.sales.find((s) => s.id === saleId);
      if (!sale) return;

      commitState((prev) => ({
        ...prev,
        lots: prev.lots.map((l) =>
          l.id === sale.lotId
            ? { ...l, soldPieces: Math.max(0, l.soldPieces - sale.quantity) }
            : l
        ),
        sales: prev.sales.filter((s) => s.id !== saleId),
      }));

      toast('Venta anulada e inventario ajustado', 'info');
    },
    [commitState, toast]
  );

  const saveOrder = useCallback(
    (form: OrderFormInput): OrderRecord | null => {
      const cleanItems = form.items
        .map((it, idx) => ({
          id: it.id || `item-${Date.now()}-${idx}`,
          ...(it.lotId ? { lotId: it.lotId } : {}),
          quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
          description: it.description.trim(),
          unitPrice: Math.max(0, Number(it.unitPrice) || 0),
          unitCost: Math.max(0, Number(it.unitCost) || 0),
        }))
        .filter((it) => it.description.length > 0);

      if (cleanItems.length === 0) {
        toast('Agrega al menos una prenda con descripción y precio', 'error');
        return null;
      }

      const subtotal = cleanItems.reduce(
        (sum, it) => sum + it.quantity * it.unitPrice,
        0
      );
      const shipping = Math.max(0, Number(form.shipping) || 0);
      const total = subtotal + shipping;
      const orderId = `order-${Date.now()}`;
      const orderDate = form.date || todayIso();
      const folio = form.folio.trim() || '0001';
      const customerName = form.customerName.trim() || 'Cliente mostrador';

      const newOrder: OrderRecord = {
        id: orderId,
        folio,
        date: orderDate,
        customerName,
        phone: form.phone.trim(),
        contactChannel: form.contactChannel,
        items: cleanItems,
        deliveryType: form.deliveryType,
        paymentMethod: form.paymentMethod,
        subtotal,
        shipping,
        total,
        createdAt: new Date().toISOString(),
      };

      const lotQtyMap: Record<string, number> = {};
      const resolvedItems = cleanItems.map((it) => {
        const matchedLot = it.lotId
          ? stateRef.current.lots.find((l) => l.id === it.lotId)
          : stateRef.current.lots.find(
              (l) => l.name.toLowerCase() === it.description.toLowerCase()
            );

        let resolvedCost = it.unitCost;
        let resolvedLotId = '';
        if (matchedLot) {
          resolvedLotId = matchedLot.id;
          lotQtyMap[matchedLot.id] = (lotQtyMap[matchedLot.id] || 0) + it.quantity;
          if (resolvedCost <= 0) {
            resolvedCost = Math.round(enrichLot(matchedLot).unitCost * 100) / 100;
          }
        }
        return { it, resolvedCost, resolvedLotId };
      });

      // Validar que no se venda más del stock disponible en inventario
      for (const [lotId, requestedQty] of Object.entries(lotQtyMap)) {
        const lot = stateRef.current.lots.find((l) => l.id === lotId);
        if (!lot) continue;
        const available = Math.max(0, lot.totalPieces - lot.soldPieces);
        if (requestedQty > available) {
          toast(
            `Stock insuficiente de "${lot.name}": solo quedan ${available} pzs disponibles.`,
            'error'
          );
          return null;
        }
      }

      const newSales: SaleRecord[] = resolvedItems.map(
        ({ it, resolvedCost, resolvedLotId }, idx) => ({
          id: `sale-${Date.now()}-${idx}`,
          date: orderDate,
          lotId: resolvedLotId,
          lotName: it.description,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          unitCost: resolvedCost,
          paymentMethod: form.paymentMethod,
          notes: `Pedido #${folio} · ${customerName}`,
          orderId,
        })
      );

      commitState((prev) => ({
        ...prev,
        orders: [newOrder, ...(prev.orders || [])],
        lots: prev.lots.map((l) => {
          const soldDelta = lotQtyMap[l.id] || 0;
          if (!soldDelta) return l;
          return {
            ...l,
            soldPieces: Math.min(l.totalPieces, l.soldPieces + soldDelta),
          };
        }),
        sales: [...newSales, ...prev.sales],
      }));

      toast(`Pedido #${folio} guardado y enviado a contabilidad`, 'success');
      return newOrder;
    },
    [commitState, toast]
  );

  const deleteOrder = useCallback(
    (orderId: string) => {
      const target = (stateRef.current.orders || []).find((o) => o.id === orderId);
      if (!target) return;

      const linkedSales = stateRef.current.sales.filter((s) => s.orderId === orderId);
      const restoreMap: Record<string, number> = {};
      linkedSales.forEach((s) => {
        if (s.lotId) restoreMap[s.lotId] = (restoreMap[s.lotId] || 0) + s.quantity;
      });

      commitState((prev) => ({
        ...prev,
        orders: (prev.orders || []).filter((o) => o.id !== orderId),
        sales: prev.sales.filter((s) => s.orderId !== orderId),
        lots: prev.lots.map((l) => {
          const restoreQty = restoreMap[l.id] || 0;
          if (!restoreQty) return l;
          return { ...l, soldPieces: Math.max(0, l.soldPieces - restoreQty) };
        }),
      }));

      toast(`Pedido #${target.folio} eliminado`, 'info');
    },
    [commitState, toast]
  );

  const addExpense = useCallback(
    (form: ExpenseFormInput) => {
      const name = form.name.trim();
      const amount = Math.max(0, Number(form.amount) || 0);
      if (!name || amount <= 0) return;

      commitState((prev) => ({
        ...prev,
        monthlyExpenses: [
          {
            id: `exp-${Date.now()}`,
            date: form.date || todayIso(),
            name,
            category: form.category,
            type: form.type,
            amount,
          },
          ...prev.monthlyExpenses,
        ],
      }));

      toast('Gasto agregado a contabilidad', 'success');
    },
    [commitState, toast]
  );

  const deleteExpense = useCallback(
    (expId: string) => {
      commitState((prev) => ({
        ...prev,
        monthlyExpenses: prev.monthlyExpenses.filter((e) => e.id !== expId),
      }));
      toast('Gasto eliminado', 'info');
    },
    [commitState, toast]
  );

  const updateCvuManual = useCallback(
    (patch: Partial<AppState['cvu']>) => {
      const nextGoal = Math.max(0, Number(patch.targetProfit) || 0);
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, targetMonthlyProfit: nextGoal },
        cvu: { ...prev.cvu, targetProfit: nextGoal, useRealData: true },
      }));
    },
    [commitState]
  );

  const syncCvuReal = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      cvu: { ...prev.cvu, ...getRealCvuInputs(prev), useRealData: true },
    }));
    toast('Datos reales cargados en el Modelo CVU', 'success');
  }, [commitState, toast]);

  const applyCvuScenario = useCallback(
    (key: 'price' | 'varCost' | 'fixed' | 'volume') => {
      const current = calcCvuModel(stateRef.current.cvu);
      const patch: Partial<AppState['cvu']> = { useRealData: false };
      if (key === 'price') patch.price = Math.round(current.price * 1.1 * 100) / 100;
      if (key === 'varCost') patch.variableCost = Math.round(current.variableCost * 0.9 * 100) / 100;
      if (key === 'fixed') patch.fixedCosts = Math.round(current.fixedCosts * 0.9 * 100) / 100;
      if (key === 'volume') patch.currentVolume = Math.ceil(current.currentVolume * 1.15);

      commitState((prev) => ({
        ...prev,
        cvu: { ...prev.cvu, ...patch, useRealData: false },
      }));
      toast('Escenario aplicado en el Modelo CVU', 'success');
    },
    [commitState, toast]
  );

  const addIdea = useCallback(
    (form: IdeaFormInput) => {
      const title = form.title.trim();
      if (!title) return;
      commitState((prev) => ({
        ...prev,
        suggestions: [
          {
            id: `sug-${Date.now()}`,
            title,
            category: form.category || 'Ventas y Promos',
            notes: form.notes.trim(),
            votes: 1,
            done: false,
          },
          ...prev.suggestions,
        ],
      }));
      toast('Idea guardada correctamente', 'success');
    },
    [commitState, toast]
  );

  const voteIdea = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === id ? { ...s, votes: s.votes + 1 } : s
        ),
      }));
    },
    [commitState]
  );

  const toggleIdea = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === id ? { ...s, done: !s.done } : s
        ),
      }));
    },
    [commitState]
  );

  const deleteIdea = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.filter((s) => s.id !== id),
      }));
      toast('Idea eliminada', 'info');
    },
    [commitState, toast]
  );

  // Sincronización Google Sheets
  const setSyncInputs = useCallback((scriptUrl: string, token: string) => {
    setSync((prev) => ({ ...prev, scriptUrl, token }));
  }, []);

  const connectGoogleSheets = useCallback(
    async (overrideUrl?: string, overrideToken?: string): Promise<boolean> => {
      const url = (overrideUrl ?? syncRef.current.scriptUrl).trim();
      const token = (overrideToken ?? syncRef.current.token).trim();

      if (!isValidScriptUrl(url)) {
        const msg =
          'La URL debe empezar con https://script.google.com/macros/s/... y terminar en /exec';
        setSync((prev) => ({ ...prev, errorMessage: msg }));
        toast(msg, 'error');
        return false;
      }

      const pinCheck = validateAccessPin(token);
      if (!pinCheck.ok) {
        const msg = pinCheck.error || 'PIN incorrecto.';
        setSync((prev) => ({ ...prev, errorMessage: msg }));
        toast(msg, 'error');
        return false;
      }

      const wasConnected = syncRef.current.connected;
      setSync((prev) => ({
        ...prev,
        scriptUrl: url,
        token,
        status: 'syncing',
        errorMessage: '',
        pendingChoice: null,
      }));

      try {
        const pingRes = await pingSheets({ scriptUrl: url, token });
        if (pingRes.hasData && wasConnected) {
          setSync((prev) => ({
            ...prev,
            status: 'pending',
            pendingChoice: {
              sheetName: pingRes.sheetName || 'Google Sheets',
              revision: pingRes.revision || 0,
            },
          }));
          toast('Hoja encontrada con datos previos. Elige qué conservar.', 'info');
          return true;
        }

        saveSheetsConfig({
          scriptUrl: url,
          token,
          connected: true,
          lastSyncedAt: null,
        });

        if (pingRes.hasData) {
          await pullFromSheets(false, url, token);
        } else {
          await pushToSheets(url, token);
        }

        toast(`Conectado a "${pingRes.sheetName || 'Google Sheets'}"`, 'success');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo conectar con Google Sheets.';
        setSync((prev) => ({ ...prev, status: 'error', errorMessage: msg }));
        toast(msg, 'error');
        return false;
      }
    },
    [pullFromSheets, pushToSheets, toast]
  );

  const resolveSyncConflict = useCallback(
    async (choice: 'pull' | 'push') => {
      const { scriptUrl, token, lastSyncedAt } = syncRef.current;
      saveSheetsConfig({
        scriptUrl: scriptUrl.trim(),
        token,
        connected: true,
        lastSyncedAt,
      });
      setSync((prev) => ({ ...prev, connected: true, pendingChoice: null }));

      if (choice === 'pull') {
        await pullFromSheets(false, scriptUrl, token);
      } else {
        await pushToSheets(scriptUrl, token);
      }
    },
    [pullFromSheets, pushToSheets]
  );

  const disconnectSheets = useCallback(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setSync((prev) => ({
      ...prev,
      connected: false,
      token: '',
      status: 'local',
      dirty: false,
      pendingChoice: null,
      errorMessage: '',
    }));
    saveSheetsConfig({
      scriptUrl: syncRef.current.scriptUrl,
      token: '',
      connected: false,
      lastSyncedAt: null,
    });
    toast('Sesión cerrada. Ingresa tu URL y PIN para reconectar.', 'info');
  }, [toast]);

  const enterLocalMode = useCallback(
    (overrideToken?: string): boolean => {
      const token = (overrideToken ?? syncRef.current.token).trim();
      const pinCheck = validateAccessPin(token);
      if (!pinCheck.ok) {
        const msg = pinCheck.error || 'PIN incorrecto.';
        setSync((prev) => ({ ...prev, errorMessage: msg }));
        toast(msg, 'error');
        return false;
      }
      setSync((prev) => ({ ...prev, token, errorMessage: '', status: 'local' }));
      toast('Modo prueba local iniciado (conecta Google Sheets cuando gustes)', 'info');
      return true;
    },
    [toast]
  );

  // Portapapeles y Exportación
  const copyTextSafe = useCallback(
    (text: string, successMsg: string) => {
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          toast(successMsg, 'success');
        } catch {
          toast('No se pudo copiar al portapapeles', 'error');
        }
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => toast(successMsg, 'success'), fallback);
      } else {
        fallback();
      }
    },
    [toast]
  );

  const copyAppsScript = useCallback(() => {
    copyTextSafe(APPS_SCRIPT_CODE, 'Código de Google Apps Script copiado');
  }, [copyTextSafe]);

  const copyMonthlySummary = useCallback(() => {
    const lines = [
      '=== RESUMEN MENSUAL — MODAS REYNA ===',
      `Estado: ${summary.netMonthlyProfit >= 0 ? 'GANANDO' : 'CUBRIENDO GASTOS'}`,
      `Piezas vendidas: ${summary.totalPiecesSold} pzs | Equilibrio: ${summary.breakEvenPieces} pzs`,
      `Ganancia por prendas: ${fmt(summary.totalGrossProfit)}`,
      `Gastos del mes: ${fmt(summary.totalExpenses)}`,
      `Ganancia libre del mes: ${fmt(summary.netMonthlyProfit)}`,
      `ROI promedio por pieza: ${summary.avgRoiPerPiece.toFixed(1)}%`,
      '',
      '--- MODELO CVU ---',
      `Margen de contribución / pieza: ${fmt(cvu.mcUnit)} (${cvu.mcPct.toFixed(1)}%)`,
      `Punto de equilibrio CVU: ${
        cvu.isViable ? `${cvu.breakEvenUnits} pzs (${fmt(cvu.breakEvenSales ?? 0)})` : 'No viable'
      }`,
    ];
    copyTextSafe(lines.join('\n'), 'Resumen mensual copiado');
  }, [copyTextSafe, cvu, fmt, summary]);

  const copyCvuAnalysis = useCallback(() => {
    const lines = [
      '=== ANÁLISIS COSTO-VOLUMEN-UTILIDAD (CVU) — MODAS REYNA ===',
      `Precio / pieza (P): ${fmt(cvu.price)}`,
      `Costo variable / pieza (CVu): ${fmt(cvu.variableCost)}`,
      `Gastos fijos del mes (CF): ${fmt(cvu.fixedCosts)}`,
      `Volumen mensual (Q): ${cvu.currentVolume} piezas`,
      '',
      `Margen de contribución / pieza: ${fmt(cvu.mcUnit)} (${cvu.mcPct.toFixed(1)}%)`,
      `Punto de equilibrio: ${
        cvu.isViable ? `${cvu.breakEvenUnits} pzs (${fmt(cvu.breakEvenSales ?? 0)})` : 'No viable'
      }`,
      `Utilidad operativa actual: ${fmt(cvu.operatingProfit)}`,
      `Margen de seguridad: ${
        cvu.isViable
          ? `${cvu.safetyMarginUnits} pzs (${(cvu.safetyMarginPct ?? 0).toFixed(1)}%)`
          : 'N/A'
      }`,
      `Meta para ganar ${fmt(cvu.targetProfit)}: ${
        cvu.isViable ? `${cvu.goalUnits} pzs (${fmt(cvu.goalSales ?? 0)})` : 'No viable'
      }`,
    ];
    copyTextSafe(lines.join('\n'), 'Análisis CVU copiado');
  }, [copyTextSafe, cvu, fmt]);

  const exportExcelCsv = useCallback(() => {
    const csv = buildAccountingCsv(stateRef.current);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `modas-reyna-contabilidad-${todayIso()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Excel (.csv) contable descargado', 'success');
  }, [toast]);

  const exportJsonBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `modas-reyna-respaldo-${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Respaldo JSON descargado', 'success');
  }, [toast]);

  const importJsonBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const sanitized = sanitizeState(parsed);
          applyThemeClass(sanitized.settings.theme);
          commitState(() => sanitized);
          toast('Respaldo restaurado correctamente', 'success');
        } catch {
          toast('El archivo de respaldo no es válido', 'error');
        }
      };
      reader.readAsText(file);
    },
    [applyThemeClass, commitState, toast]
  );

  return {
    hydrated,
    state,
    toasts,
    sync,
    fmt,
    summary,
    accounting,
    cvu,
    cvuInterpretations,
    cvuScenarios,
    autoSuggestions,
    pendingIdeasCount,
    toast,
    toggleTheme,
    setActiveMonth,
    setTargetMonthlyProfit,
    quickSell,
    saveLot,
    deleteLot,
    registerSale,
    deleteSale,
    saveOrder,
    deleteOrder,
    addExpense,
    deleteExpense,
    updateCvuManual,
    syncCvuReal,
    applyCvuScenario,
    addIdea,
    voteIdea,
    toggleIdea,
    deleteIdea,
    setSyncInputs,
    connectGoogleSheets,
    enterLocalMode,
    resolveSyncConflict,
    pushToSheets,
    pullFromSheets,
    disconnectSheets,
    copyAppsScript,
    copyMonthlySummary,
    copyCvuAnalysis,
    exportExcelCsv,
    exportJsonBackup,
    importJsonBackup,
  };
}
