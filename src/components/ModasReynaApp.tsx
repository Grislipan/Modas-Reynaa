'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  ClipboardList,
  FileText,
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
  SaleModal,
  SheetsModal,
  type ConfirmDialogState,
} from './Modals';
import { OrderFormView } from './OrderFormView';
import { ToolsView } from './ToolsView';
import { useModasReyna } from '@/hooks/useModasReyna';
import { getSyncStatusLabel } from '@/lib/ui-helpers';
import type { AppTab } from '@/types/modas-reyna';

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
  const [sheetsOpen, setSheetsOpen] = useState(false);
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

  return (
    <>
      {/* Notificaciones Toast */}
      <div
        aria-live="polite"
        className="no-print fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      >
        {app.toasts.map((t) => (
          <div
            key={t.id}
            className={`mr-animate-toast pointer-events-auto px-4 py-3 rounded-2xl shadow-lg text-xs sm:text-sm font-bold flex items-center gap-2.5 border ${
              t.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : t.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-purple-950 text-fuchsia-50 border-purple-800 dark:bg-fuchsia-100 dark:text-purple-950 dark:border-fuchsia-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Encabezado Sticky Boutique */}
      <header className="no-print sticky top-0 z-30 backdrop-blur-xl border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl mr-brand-gradient text-white flex items-center justify-center shadow-md shadow-fuchsia-500/25 shrink-0">
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="mr-wordmark text-lg sm:text-xl font-bold tracking-tight truncate">
                Modas Reyna
              </h1>
              <p className="text-[11px] sm:text-xs mr-text-secondary truncate">
                Control boutique, contabilidad y ROI
              </p>
            </div>
          </div>

          <nav
            className="hidden lg:flex items-center gap-1 p-1.5 rounded-2xl mr-subtle"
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
                onClick={() => navigateTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[var(--bg-surface)] text-fuchsia-700 dark:text-fuchsia-300 shadow-sm'
                    : 'mr-text-secondary hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => navigateTab('tools')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'tools'
                  ? 'bg-[var(--bg-surface)] text-fuchsia-700 dark:text-fuchsia-300 shadow-sm'
                  : 'mr-text-secondary hover:text-[var(--text-primary)]'
              }`}
            >
              Herramientas
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold mr-brand-gradient text-white">
                {app.pendingIdeasCount}
              </span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSheetsOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
              title="Conectar o sincronizar con Google Sheets"
              aria-label="Estado de conexión con Google Sheets"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  app.sync.status === 'synced'
                    ? 'bg-emerald-500'
                    : app.sync.status === 'syncing' || app.sync.status === 'pending'
                    ? 'bg-amber-500 animate-pulse'
                    : app.sync.status === 'error'
                    ? 'bg-rose-500'
                    : 'bg-purple-400 dark:bg-purple-500'
                }`}
              />
              <span className="hidden sm:inline">{getSyncStatusLabel(app.sync.status)}</span>
              <span className="sm:hidden">Sheets</span>
            </button>

            <button
              type="button"
              onClick={app.copyMonthlySummary}
              title="Copiar resumen del mes"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
            >
              <ClipboardCopy
                className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400"
                aria-hidden="true"
              />
              Resumen
            </button>

            <button
              type="button"
              onClick={app.toggleTheme}
              className="p-2.5 min-w-[40px] min-h-[40px] rounded-xl mr-btn-secondary flex items-center justify-center cursor-pointer"
              title={
                app.state.settings.theme === 'dark'
                  ? 'Cambiar a modo blanco'
                  : 'Cambiar a modo oscuro'
              }
              aria-label={
                app.state.settings.theme === 'dark'
                  ? 'Cambiar a modo blanco'
                  : 'Cambiar a modo oscuro'
              }
            >
              {app.state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-purple-700" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-6 mr-main-safe space-y-6">
        {activeTab === 'orders' && (
          <OrderFormView
            lots={app.summary.enrichedLots}
            orders={app.state.orders || []}
            sync={app.sync}
            fmt={app.fmt}
            prefillLotId={prefillOrderLotId}
            onClearPrefill={() => setPrefillOrderLotId(null)}
            onSaveOrder={app.saveOrder}
            onDeleteOrder={handleAskDeleteOrder}
            onOpenSheetsModal={() => setSheetsOpen(true)}
          />
        )}

        {activeTab === 'inventory' && (
          <LotsView
            lots={app.summary.enrichedLots}
            fmt={app.fmt}
            onQuickSell={app.quickSell}
            onOpenLotModal={(lotId) =>
              setLotModalState({ open: true, lotId: lotId ?? null, prefillBarcode: null })
            }
            onOpenSaleModal={(lotId) => setSaleModalState({ open: true, lotId: lotId ?? null })}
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
            onQuickSell={app.quickSell}
            onTargetProfitChange={app.setTargetMonthlyProfit}
            onOpenLotModal={(lotId) =>
              setLotModalState({ open: true, lotId: lotId ?? null, prefillBarcode: null })
            }
            onOpenSaleModal={(lotId) => setSaleModalState({ open: true, lotId: lotId ?? null })}
            onExportCsv={app.exportExcelCsv}
            onDeleteSale={handleAskDeleteSale}
            onAddExpense={app.addExpense}
            onDeleteExpense={app.deleteExpense}
            onSaveSimulatedLot={app.saveLot}
            onNavigate={navigateTab}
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
            onSyncReal={app.syncCvuReal}
            onCopyAnalysis={app.copyCvuAnalysis}
            onApplyScenario={app.applyCvuScenario}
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
        className="no-print lg:hidden fixed bottom-2 inset-x-3 z-40 mr-card backdrop-blur-xl rounded-3xl p-1.5 mr-safe-bottom grid grid-cols-4 gap-1"
        aria-label="Navegación móvil"
      >
        {(
          [
            { id: 'orders', label: 'Pedidos', Icon: ClipboardList },
            { id: 'inventory', label: 'Inventario', Icon: Package },
            { id: 'accounting', label: 'Contabilidad', Icon: FileText },
            { id: 'tools', label: 'Herramientas', Icon: Wrench },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => navigateTab(id)}
            className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 px-1 rounded-2xl text-[10px] font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === id ? 'mr-badge-brand' : 'mr-text-secondary'
            }`}
          >
            <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
            {label}
          </button>
        ))}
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
        onQuickSell={app.quickSell}
        onStartOrderWithLot={(lotId) => {
          setPrefillOrderLotId(lotId);
          navigateTab('orders');
        }}
        onCreateLotWithBarcode={(barcode) => {
          setLotModalState({ open: true, lotId: null, prefillBarcode: barcode });
        }}
      />

      <SheetsModal
        open={sheetsOpen}
        sync={app.sync}
        onClose={() => setSheetsOpen(false)}
        onInputsChange={app.setSyncInputs}
        onConnect={() => void app.connectGoogleSheets()}
        onResolveConflict={(choice) => void app.resolveSyncConflict(choice)}
        onPushNow={() => void app.pushToSheets()}
        onPullNow={() => void app.pullFromSheets(false)}
        onDisconnect={app.disconnectSheets}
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
