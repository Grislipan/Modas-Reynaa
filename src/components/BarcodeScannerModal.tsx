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

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          void stopCamera();
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
      className="fixed inset-0 z-50 bg-purple-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto mr-scroll rounded-t-3xl sm:rounded-3xl mr-card mr-animate-modal">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between sticky top-0 bg-[var(--bg-surface)] z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl mr-badge-brand flex items-center justify-center">
              <ScanBarcode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="scanner-modal-title" className="text-base font-extrabold">
                Escanear Código de Barras
              </h3>
              <p className="text-[11px] mr-text-secondary">
                Consulta en tiempo real cuántas piezas hay en stock y cuántas se han vendido.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              onClose();
            }}
            aria-label="Cerrar escáner"
            className="p-2 rounded-xl mr-text-secondary hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Visor de cámara */}
          <div className="relative rounded-2xl overflow-hidden mr-subtle min-h-[160px] flex flex-col items-center justify-center p-3">
            <div id={scannerId} className="w-full max-w-[340px] overflow-hidden rounded-xl" />
            {cameraActive && (
              <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 mr-brand-gradient mr-scan-line opacity-80" />
            )}
            {!cameraActive && !matchedLot && (
              <div className="text-center space-y-2 py-4">
                <Camera className="w-8 h-8 mx-auto text-fuchsia-600 dark:text-fuchsia-300" aria-hidden="true" />
                <p className="text-xs mr-text-secondary max-w-xs">
                  Usa la cámara de tu teléfono, sube una foto del código o escríbelo abajo.
                </p>
              </div>
            )}
          </div>

          {/* Controles de cámara / imagen */}
          <div className="grid grid-cols-2 gap-2.5">
            {cameraActive ? (
              <button
                type="button"
                onClick={() => void stopCamera()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
              >
                <CameraOff className="w-4 h-4 text-rose-500" aria-hidden="true" />
                Detener cámara
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl mr-btn-primary text-xs font-bold cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                Usar cámara
              </button>
            )}

            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer">
              <ImageUp className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-300" aria-hidden="true" />
              Subir foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageUpload(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          </div>

          {scanStatus && (
            <p className="text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300 text-center">
              {scanStatus}
            </p>
          )}
          {cameraError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
              {cameraError}
            </div>
          )}

          {/* Entrada manual o lector USB */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 mr-text-secondary absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  setScannedCode(e.target.value);
                }}
                placeholder="Código (ej. MR-123456) o nombre..."
                aria-label="Código de barras o nombre de lote"
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] rounded-xl mr-input text-sm font-mono font-semibold"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 min-h-[44px] rounded-xl mr-btn-secondary text-xs font-bold cursor-pointer"
            >
              Buscar
            </button>
          </form>

          {/* Resultado en tiempo real */}
          {matchedLot && (
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-fuchsia-300 dark:border-purple-700 bg-[var(--bg-surface)] space-y-4 mr-animate-card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl mr-badge-brand flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                      <h4 className="text-sm sm:text-base font-extrabold truncate">
                        {matchedLot.name}
                      </h4>
                    </div>
                    <p className="text-xs mr-text-secondary">
                      {getCategoryLabel(matchedLot.category)} · Código:{' '}
                      <span className="font-mono font-bold">{matchedLot.barcode}</span>
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 mr-tabular ${getRoiBadgeClass(
                    matchedLot.roiPerPiece
                  )}`}
                >
                  ROI {matchedLot.roiPerPiece.toFixed(0)}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60">
                  <span className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    En stock
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mr-tabular">
                    {matchedLot.remainingPieces}
                  </span>
                </div>
                <div className="p-3 rounded-xl mr-badge-brand">
                  <span className="block text-[11px] font-semibold">Vendidas</span>
                  <span className="text-lg font-extrabold mr-tabular">
                    {matchedLot.soldPieces}
                  </span>
                </div>
                <div className="p-3 rounded-xl mr-subtle">
                  <span className="block text-[11px] font-semibold mr-text-secondary">Precio</span>
                  <span className="text-lg font-extrabold mr-tabular">
                    {fmt(matchedLot.salePrice)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold mr-text-secondary">
                  <span>
                    Vendidas {matchedLot.soldPieces} de {matchedLot.totalPieces}
                  </span>
                  <span>{matchedLot.soldPct.toFixed(0)}% vendido</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-purple-100 dark:bg-purple-950/70 overflow-hidden">
                  <div
                    className="h-full rounded-full mr-brand-gradient transition-all duration-300"
                    style={{ width: `${matchedLot.soldPct.toFixed(1)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickSell(matchedLot.id, -1)}
                    disabled={matchedLot.soldPieces <= 0}
                    className="px-3.5 py-2 min-h-[42px] rounded-xl mr-btn-secondary text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickSell(matchedLot.id, 1)}
                    disabled={matchedLot.remainingPieces <= 0}
                    className="px-4 py-2 min-h-[42px] rounded-xl mr-btn-primary text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                  >
                    +1 Vendida
                  </button>
                </div>

                <button
                  type="button"
                  disabled={matchedLot.remainingPieces <= 0}
                  onClick={() => {
                    void stopCamera();
                    onClose();
                    onStartOrderWithLot(matchedLot.id);
                  }}
                  className="px-4 py-2 min-h-[42px] rounded-xl mr-btn-secondary text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300 disabled:opacity-35 cursor-pointer"
                >
                  Hacer Pedido
                </button>
              </div>
            </div>
          )}

          {scannedCode.trim() && !matchedLot && (
            <div className="p-4 rounded-2xl mr-subtle text-center space-y-3">
              <p className="text-xs sm:text-sm font-bold">
                No encontramos ningún lote con el código &quot;{scannedCode.trim()}&quot;.
              </p>
              <button
                type="button"
                onClick={() => {
                  const code = scannedCode.trim();
                  void stopCamera();
                  onClose();
                  onCreateLotWithBarcode(code);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl mr-btn-primary text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Crear lote con este código
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
