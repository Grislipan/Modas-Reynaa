'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ImageUp,
  Plus,
  ScanBarcode,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  BTN_GHOST_SM,
  BTN_PRIMARY,
  BTN_PRIMARY_SM,
  BTN_SECONDARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
  ModalShell,
} from './ui/Primitives';
import { getCategoryLabel, getRoiBadgeClass } from '@/lib/ui-helpers';
import type { EnrichedLot } from '@/types/modas-reyna';

interface BarcodeScannerModalProps {
  open: boolean;
  lots: EnrichedLot[];
  fmt: (v: number) => string;
  onClose: () => void;
  onQuickSell: (lotId: string, delta: 1 | -1) => void;
  onStartOrderWithLot: (lotId: string) => void;
  onCreateLotWithBarcode: (barcode: string) => void;
}

export function BarcodeScannerModal({
  open,
  lots,
  fmt,
  onClose,
  onQuickSell,
  onStartOrderWithLot,
  onCreateLotWithBarcode,
}: BarcodeScannerModalProps) {
  const [scannedCode, setScannedCode] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanStatus, setScanStatus] = useState('');

  const scannerInstanceRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
    scanFile?: (file: File, showImage?: boolean) => Promise<string>;
  } | null>(null);
  const scannerId = 'mr-barcode-reader';

  const matchedLot = useMemo(() => {
    const clean = scannedCode.trim().toLowerCase();
    if (!clean) return null;
    return (
      lots.find(
        (l) =>
          l.barcode.toLowerCase() === clean ||
          l.id.toLowerCase() === clean ||
          l.name.toLowerCase() === clean
      ) ?? null
    );
  }, [lots, scannedCode]);

  async function stopCamera() {
    const inst = scannerInstanceRef.current;
    scannerInstanceRef.current = null;
    setCameraActive(false);
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // Ignorar si ya estaba detenido
      }
      try {
        inst.clear();
      } catch {
        // Ignorar limpieza
      }
    }
  }

  useEffect(() => {
    if (!open) {
      void stopCamera();
      setScannedCode('');
      setManualInput('');
      setCameraError('');
      setScanStatus('');
    }
    return () => {
      void stopCamera();
    };
  }, [open]);

  async function startCamera() {
    setCameraError('');
    setScanStatus('Iniciando cámara...');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stopCamera();
      const instance = new Html5Qrcode(scannerId);
      scannerInstanceRef.current = instance as unknown as typeof scannerInstanceRef.current;

      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 130 } },
        (decodedText) => {
          const clean = decodedText.trim();
          setScannedCode(clean);
          setManualInput(clean);
          setScanStatus(`Código detectado: ${clean}`);
          void stopCamera();
        },
        () => {
          // Errores por cuadro sin código se ignoran
        }
      );
      setCameraActive(true);
      setScanStatus('Apunta la cámara al código de barras...');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo acceder a la cámara. Puedes subir una foto o escribir el código.';
      setCameraError(msg);
      setScanStatus('');
      setCameraActive(false);
    }
  }

  async function handleImageUpload(file: File) {
    setCameraError('');
    setScanStatus('Leyendo código en imagen...');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stopCamera();
      const instance = new Html5Qrcode(scannerId);
      const decoded = await instance.scanFile(file, false);
      const clean = decoded.trim();
      setScannedCode(clean);
      setManualInput(clean);
      setScanStatus(`Código leído: ${clean}`);
      try {
        instance.clear();
      } catch {
        // ignore
      }
    } catch {
      setCameraError('No se detectó un código de barras claro en esa foto.');
      setScanStatus('');
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = manualInput.trim();
    if (!clean) return;
    setScannedCode(clean);
    setCameraError('');
  }

  if (!open) return null;

  function handleCloseScanner() {
    void stopCamera();
    onClose();
  }

  return (
    <ModalShell
      open={open}
      onClose={handleCloseScanner}
      titleId="scanner-modal-title"
      maxWidthClass="sm:max-w-lg"
    >
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--surface-1)] z-10">
        <div className="flex items-center gap-2.5">
          <ScanBarcode className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <div>
            <h3 id="scanner-modal-title" className="text-base font-medium">
              Escanear Código de Barras
            </h3>
            <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
              Consulta en tiempo real cuántas piezas hay en stock y cuántas se han vendido.
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Cerrar escáner"
          className={`${BTN_GHOST_SM} px-2 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={handleCloseScanner}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {/* Visor de cámara */}
        <div className="relative rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] min-h-[160px] flex flex-col items-center justify-center p-3 overflow-hidden">
          <div id={scannerId} className="w-full max-w-[340px] overflow-hidden rounded-lg" />
          {cameraActive && (
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 bg-[var(--accent)] reyna-scan-line opacity-80" />
          )}
          {!cameraActive && !matchedLot && (
            <div className="space-y-2 py-4">
              <Camera className="w-7 h-7 text-[var(--accent)]" aria-hidden="true" />
              <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                Usa la cámara de tu teléfono, sube una foto del código o escríbelo abajo.
              </p>
            </div>
          )}
        </div>

        {/* Controles de cámara / imagen */}
        <div className="grid grid-cols-2 gap-2.5">
          {cameraActive ? (
            <button type="button" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={() => void stopCamera()}>
              <CameraOff className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
              <span>Detener cámara</span>
            </button>
          ) : (
            <button type="button" className={`${BTN_PRIMARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`} onClick={() => void startCamera()}>
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Usar cámara</span>
            </button>
          )}

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--interactive)] hover:border-[var(--border-strong)] active:bg-[var(--interactive)] focus-within:ring-2 focus-within:ring-[var(--focus)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--surface-1)] text-xs sm:text-sm font-medium cursor-pointer transition-colors motion-reduce:transition-none">
            <ImageUp className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Subir foto</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Subir foto de código de barras"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageUpload(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {scanStatus && (
          <p className="text-xs font-semibold text-[var(--accent)] max-w-prose leading-relaxed">
            {scanStatus}
          </p>
        )}
        {cameraError && (
          <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/35 text-xs text-[var(--danger)]">
            {cameraError}
          </div>
        )}

        {/* Entrada manual o lector USB */}
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={manualInput}
              placeholder="Código (ej. MR-123456) o nombre..."
              aria-label="Código de barras o nombre de lote"
              className={`${FIELD_INPUT} pl-9 font-mono font-semibold hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onChange={(e) => {
                setManualInput(e.target.value);
                setScannedCode(e.target.value);
              }}
            />
          </div>
          <button type="submit" className={`${BTN_SECONDARY} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
            Buscar
          </button>
        </form>

        {/* Resultado en tiempo real */}
        {matchedLot && (
          <div className="p-4 sm:p-5 rounded-xl border border-[var(--accent)] bg-[var(--surface-elevated)] space-y-4 reyna-animate-card">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShoppingBag className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" aria-hidden="true" />
                    <h4 className="text-sm sm:text-base font-semibold truncate">
                      {matchedLot.name}
                    </h4>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                    {getCategoryLabel(matchedLot.category)} · Código:{' '}
                    <span className="font-mono font-semibold">{matchedLot.barcode}</span>
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 tabular-nums ${getRoiBadgeClass(
                  matchedLot.roiPerPiece
                )}`}
              >
                ROI {matchedLot.roiPerPiece.toFixed(0)}%
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-2.5">
              <div className="pr-2">
                <span className="block text-xs font-medium text-[var(--success)]">En stock</span>
                <span className="text-lg font-semibold text-[var(--success)] tabular-nums">
                  {matchedLot.remainingPieces}
                </span>
              </div>
              <div className="px-2">
                <span className="block text-xs font-medium text-[var(--accent)]">Vendidas</span>
                <span className="text-lg font-semibold text-[var(--accent)] tabular-nums">
                  {matchedLot.soldPieces}
                </span>
              </div>
              <div className="pl-2 text-right">
                <span className="block text-xs font-medium text-[var(--text-muted)]">Precio</span>
                <span className="text-lg font-semibold tabular-nums">
                  {fmt(matchedLot.salePrice)}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-[var(--text-muted)] tabular-nums">
                <span>
                  Vendidas {matchedLot.soldPieces} de {matchedLot.totalPieces}
                </span>
                <span>{matchedLot.soldPct.toFixed(0)}% vendido</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--interactive)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: `${matchedLot.soldPct.toFixed(1)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={matchedLot.soldPieces <= 0}
                  aria-label={`Restar una pieza vendida de ${matchedLot.name}`}
                  className={`${BTN_SECONDARY_SM} min-h-[40px] px-3.5 tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  onClick={() => onQuickSell(matchedLot.id, -1)}
                >
                  -1
                </button>
                <button
                  type="button"
                  disabled={matchedLot.remainingPieces <= 0}
                  aria-label={`Sumar una pieza vendida de ${matchedLot.name}`}
                  className={`${BTN_PRIMARY_SM} min-h-[40px] px-4 tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  onClick={() => onQuickSell(matchedLot.id, 1)}
                >
                  +1 Vendida
                </button>
              </div>

              <button
                type="button"
                disabled={matchedLot.remainingPieces <= 0}
                className={`${BTN_SECONDARY_SM} min-h-[40px] text-[var(--accent)] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onClick={() => {
                  void stopCamera();
                  onClose();
                  onStartOrderWithLot(matchedLot.id);
                }}
              >
                Hacer Pedido
              </button>
            </div>
          </div>
        )}

        {scannedCode.trim() && !matchedLot && (
          <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-3">
            <p className="text-xs sm:text-sm font-semibold max-w-prose leading-relaxed">
              No encontramos ningún lote con el código &quot;{scannedCode.trim()}&quot;.
            </p>
            <button
              type="button"
              className={`${BTN_PRIMARY_SM} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={() => {
                const code = scannedCode.trim();
                void stopCamera();
                onClose();
                onCreateLotWithBarcode(code);
              }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Crear lote con este código</span>
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
