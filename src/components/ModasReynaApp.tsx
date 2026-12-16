'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  Info,
  Moon,
  Package,
  ShoppingBag,
  Sun,
  Wrench,
} from 'lucide-react';
import { AccountingView } from './AccountingView';
import { BarcodeLabelModal } from './BarcodeLabelModal';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { LotsView } from './LotsView';
import {
  ConfirmModal,
  LotModal,
  OrderHistoryModal,
  SaleModal,
  SheetsModal,
  type ConfirmDialogState,
} from './Modals';
import { OrderFormView } from './OrderFormView';
import { SheetsLoginGate } from './SheetsLoginGate';
import { ToolsView } from './ToolsView';
import { BTN_GHOST_SM, BTN_SECONDARY_SM } from './ui/Primitives';
import { useModasReyna } from '@/hooks/useModasReyna';
import {
  getSyncStatusDescription,
  getSyncStatusDotClass,
  getSyncStatusLabel,
} from '@/lib/ui-helpers';
import type { AppTab, OrderRecord } from '@/types/modas-reyna';

export function ModasReynaApp() {
  const app = useModasReyna();
  const [activeTab, setActiveTab] = useState<AppTab>('orders');
  const [lotModalState, setLotModalState] = useState<{
    open: boolean;
    lotId: string | null;
    prefillBarcode?: string | null;
  }>({
    open: false,
    lotId: null,
    prefillBarcode: null,
  });
  const [saleModalState, setSaleModalState] = useState<{ open: boolean; lotId: string | null }>({
    open: false,
    lotId: null,
  });
  const [barcodeLabelLotId, setBarcodeLabelLotId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [prefillOrderLotId, setPrefillOrderLotId] = useState<string | null>(null);
  const [selectedOrderForForm, setSelectedOrderForForm] = useState<OrderRecord | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sheetsOpen, setSheetsOpen] = useState(false);
  const [localSessionUnlocked, setLocalSessionUnlocked] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    open: false,
    title: '',
    message: '',
    okLabel: 'Confirmar',
    onConfirm: null,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLotModalState({ open: false, lotId: null, prefillBarcode: null });
        setSaleModalState({ open: false, lotId: null });
        setBarcodeLabelLotId(null);
        setScannerOpen(false);
        setHistoryOpen(false);
        setSheetsOpen(false);
        setConfirmDialog((prev) => ({ ...prev, open: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function navigateTab(tab: AppTab) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleAskDeleteLot(lotId: string) {
    const lot = app.state.lots.find((l) => l.id === lotId);
    if (!lot) return;
    setConfirmDialog({
      open: true,
      title: '¿Eliminar este lote?',
      message: `Se quitará "${lot.name}" de tu lista de inventario.`,
      okLabel: 'Sí, eliminar',
      onConfirm: () => app.deleteLot(lotId),
    });
  }

  function handleAskDeleteSale(saleId: string) {
    const sale = app.state.sales.find((s) => s.id === saleId);
    if (!sale) return;
    setConfirmDialog({
      open: true,
      title: '¿Eliminar este registro de venta?',
      message: `Se devolverán ${sale.quantity} pieza(s) al inventario de "${sale.lotName}".`,
      okLabel: 'Sí, anular venta',
      onConfirm: () => app.deleteSale(saleId),
    });
  }

  function handleAskDeleteOrder(orderId: string) {
    const order = (app.state.orders || []).find((o) => o.id === orderId);
    if (!order) return;
    setConfirmDialog({
      open: true,
      title: `¿Anular pedido #${order.folio}?`,
      message: `Se eliminará la nota de "${order.customerName}" y se restaurará el inventario vinculado.`,
      okLabel: 'Sí, anular pedido',
      onConfirm: () => app.deleteOrder(orderId),
    });
  }

  const editingLot = lotModalState.lotId
    ? app.state.lots.find((l) => l.id === lotModalState.lotId) ?? null
    : null;

  const labelLot = barcodeLabelLotId
    ? app.summary.enrichedLots.find((l) => l.id === barcodeLabelLotId) ?? null
    : null;

  const syncDotClass = getSyncStatusDotClass(app.sync.status);
  const syncDescription = getSyncStatusDescription(app.sync.status);
  const ordersCount = (app.state.orders || []).length;

  const toastStack = (
    <div
      aria-live="polite"
      className="no-print fixed reyna-toast-stack z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
    >
      {app.toasts.map((t) => (
        <div
          key={t.id}
          className={`reyna-animate-toast pointer-events-auto px-4 py-3 rounded-xl shadow-[var(--shadow-md)] text-xs sm:text-sm font-medium flex items-center gap-2.5 border ${
            t.type === 'success'
              ? 'bg-[var(--success)] text-[var(--success-foreground)] border-[var(--success)]'
              : t.type === 'error'
              ? 'bg-[var(--danger)] text-[var(--danger-foreground)] border-[var(--danger)]'
              : 'bg-[var(--text-primary)] text-[var(--surface-0)] border-[var(--border-strong)]'
          }`}
        >
          <span className="inline-flex items-center shrink-0">
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : t.type === 'info' ? (
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );

  if (!app.hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-0)] text-[var(--text-muted)] text-sm">
        Cargando Modas Reyna...
      </div>
    );
  }

  if (!app.sync.connected && !localSessionUnlocked) {
    return (
      <>
        {toastStack}
        <SheetsLoginGate
          sync={app.sync}
          theme={app.state.settings.theme}
          onToggleTheme={app.toggleTheme}
          onInputsChange={app.setSyncInputs}
          onConnect={app.connectGoogleSheets}
          onEnterLocalMode={(token) => {
            if (app.enterLocalMode(token)) {
              setLocalSessionUnlocked(true);
            }
          }}
          onCopyScript={app.copyAppsScript}
        />
      </>
    );
  }

  return (
    <>
      {/* Notificaciones Toast */}
      {toastStack}

      {/* Encabezado Sticky Editorial */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-0)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] border border-[var(--accent)] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="reyna-display text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate">
                Modas Reyna
              </h1>
              <p className="text-xs text-[var(--text-muted)] truncate">
                Control boutique, contabilidad y ROI
              </p>
            </div>
          </div>

          <nav
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]"
            aria-label="Navegación principal"
          >
            {(
              [
                { id: 'orders', label: 'Pedidos' },
                { id: 'inventory', label: 'Inventario' },
                { id: 'accounting', label: 'Contabilidad' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? 'page' : undefined}
                className={
                  activeTab === tab.id
                    ? `${BTN_SECONDARY_SM} bg-[var(--surface-elevated)] text-[var(--accent)] border-[var(--border-strong)] shadow-[var(--shadow-sm)]`
                    : BTN_GHOST_SM
                }
                onClick={() => navigateTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              aria-current={activeTab === 'tools' ? 'page' : undefined}
              className={
                activeTab === 'tools'
                  ? `${BTN_SECONDARY_SM} bg-[var(--surface-elevated)] text-[var(--accent)] border-[var(--border-strong)] shadow-[var(--shadow-sm)]`
                  : BTN_GHOST_SM
              }
              onClick={() => navigateTab('tools')}
            >
              <span>Herramientas</span>
              <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-[var(--secondary-soft)] text-[var(--secondary-soft-text)]">
                {app.pendingIdeasCount}
              </span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              title={syncDescription}
              aria-label={syncDescription}
              className={`${BTN_SECONDARY_SM} min-h-[40px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={() => setSheetsOpen(true)}
            >
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${syncDotClass}`} aria-hidden="true" />
              <span className="hidden sm:inline">{getSyncStatusLabel(app.sync.status)}</span>
              <span className="sm:hidden">Sheets</span>
            </button>

            <button
              type="button"
              title="Historial de pedidos guardados"
              aria-label="Abrir historial de pedidos"
              className={`${BTN_SECONDARY_SM} min-h-[40px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={() => setHistoryOpen(true)}
            >
              <History className="w-4 h-4 text-[var(--secondary)]" aria-hidden="true" />
              <span>Historial</span>
              {ordersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-[var(--secondary-soft)] text-[var(--secondary-soft-text)]">
                  {ordersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              title={
                app.state.settings.theme === 'dark'
                  ? 'Cambiar a modo claro'
                  : 'Cambiar a modo oscuro'
              }
              aria-label={
                app.state.settings.theme === 'dark'
                  ? 'Cambiar a modo claro'
                  : 'Cambiar a modo oscuro'
              }
              className={`${BTN_SECONDARY_SM} min-w-[40px] min-h-[40px] px-2.5 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={app.toggleTheme}
            >
              {app.state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-6 reyna-main-safe space-y-6">
        {activeTab === 'orders' && (
          <OrderFormView
            lots={app.summary.enrichedLots}
            orders={app.state.orders || []}
            sync={app.sync}
            fmt={app.fmt}
            prefillLotId={prefillOrderLotId}
            selectedOrder={selectedOrderForForm}
            onClearPrefill={() => setPrefillOrderLotId(null)}
            onClearSelectedOrder={() => setSelectedOrderForForm(null)}
            onSaveOrder={app.saveOrder}
            onOpenSheetsModal={() => setSheetsOpen(true)}
          />
        )}

        {activeTab === 'inventory' && (
          <LotsView
            lots={app.summary.enrichedLots}
            fmt={app.fmt}
            onOpenLotModal={(lotId) =>
              setLotModalState({ open: true, lotId: lotId ?? null, prefillBarcode: null })
            }
            onOpenBarcodeLabel={(lot) => setBarcodeLabelLotId(lot.id)}
            onOpenScanner={() => setScannerOpen(true)}
            onDeleteLot={handleAskDeleteLot}
          />
        )}

        {activeTab === 'accounting' && (
          <AccountingView
            accounting={app.accounting}
            summary={app.summary}
            activeMonth={app.state.settings.activeMonth}
            targetMonthlyProfit={app.state.settings.targetMonthlyProfit}
            fmt={app.fmt}
            onMonthChange={app.setActiveMonth}
            onTargetProfitChange={app.setTargetMonthlyProfit}
            onExportCsv={app.exportExcelCsv}
            onDeleteSale={handleAskDeleteSale}
            onAddExpense={app.addExpense}
            onDeleteExpense={app.deleteExpense}
          />
        )}

        {activeTab === 'tools' && (
          <ToolsView
            inputs={app.state.cvu}
            cvu={app.cvu}
            interpretations={app.cvuInterpretations}
            scenarios={app.cvuScenarios}
            theme={app.state.settings.theme}
            fmt={app.fmt}
            onManualChange={app.updateCvuManual}
            autoSuggestions={app.autoSuggestions}
            suggestions={app.state.suggestions}
            pendingIdeasCount={app.pendingIdeasCount}
            onAddIdea={app.addIdea}
            onVoteIdea={app.voteIdea}
            onToggleIdea={app.toggleIdea}
            onDeleteIdea={app.deleteIdea}
          />
        )}
      </main>

      {/* Barra inferior móvil (4 pestañas con safe area) */}
      <nav
        className="no-print lg:hidden fixed bottom-2 inset-x-3 z-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] shadow-[var(--shadow-md)] p-1.5 reyna-safe-bottom grid grid-cols-4 gap-1"
        aria-label="Navegación móvil"
      >
        {(
          [
            { id: 'orders', label: 'Pedidos', Icon: ClipboardList },
            { id: 'inventory', label: 'Inventario', Icon: Package },
            { id: 'accounting', label: 'Contabilidad', Icon: FileText },
            { id: 'tools', label: 'Herramientas', Icon: Wrench },
          ] as const
        ).map(({ id, label, Icon }) => {
          const isCurrent = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 px-1 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed ${
                isCurrent
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] hover:bg-[var(--accent-soft)] active:bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--interactive)] hover:text-[var(--text-primary)] active:bg-[var(--interactive)]'
              }`}
              onClick={() => navigateTab(id)}
            >
              <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modales */}
      <LotModal
        open={lotModalState.open}
        editingLot={editingLot}
        prefillBarcode={lotModalState.prefillBarcode}
        fmt={app.fmt}
        onClose={() => setLotModalState({ open: false, lotId: null, prefillBarcode: null })}
        onSubmit={app.saveLot}
      />

      <SaleModal
        open={saleModalState.open}
        preselectLotId={saleModalState.lotId}
        lots={app.summary.enrichedLots}
        fmt={app.fmt}
        onClose={() => setSaleModalState({ open: false, lotId: null })}
        onSubmit={app.registerSale}
      />

      <BarcodeLabelModal
        lot={labelLot}
        fmt={app.fmt}
        onClose={() => setBarcodeLabelLotId(null)}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        lots={app.summary.enrichedLots}
        fmt={app.fmt}
        onClose={() => setScannerOpen(false)}
        onStartOrderWithLot={(lotId) => {
          setPrefillOrderLotId(lotId);
          navigateTab('orders');
        }}
        onCreateLotWithBarcode={(barcode) => {
          setLotModalState({ open: true, lotId: null, prefillBarcode: barcode });
        }}
      />

      <OrderHistoryModal
        open={historyOpen}
        orders={app.state.orders || []}
        fmt={app.fmt}
        onClose={() => setHistoryOpen(false)}
        onSelectOrder={(order) => {
          setSelectedOrderForForm(order);
          navigateTab('orders');
        }}
        onDeleteOrder={handleAskDeleteOrder}
      />

      <SheetsModal
        open={sheetsOpen}
        sync={app.sync}
        onClose={() => setSheetsOpen(false)}
        onInputsChange={app.setSyncInputs}
        onConnect={() => void app.connectGoogleSheets()}
        onResolveConflict={(choice) => void app.resolveSyncConflict(choice)}
        onDisconnect={() => {
          setLocalSessionUnlocked(false);
          setSheetsOpen(false);
          app.disconnectSheets();
        }}
        onCopyScript={app.copyAppsScript}
        onExportCsv={app.exportExcelCsv}
        onExportJson={app.exportJsonBackup}
        onImportJson={app.importJsonBackup}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
