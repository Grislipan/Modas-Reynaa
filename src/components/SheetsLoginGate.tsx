'use client';

import { useState } from 'react';
import { Cloud, Copy, Crown, Eye, EyeOff, KeyRound, Lock, Moon, Sun } from 'lucide-react';
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SECONDARY_SM, FIELD_INPUT } from './ui/Primitives';
import type { SyncState, ThemeMode } from '@/types/modas-reyna';

interface SheetsLoginGateProps {
  sync: SyncState;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onInputsChange: (scriptUrl: string, token: string) => void;
  onConnect: (overrideUrl?: string, overrideToken?: string) => Promise<boolean>;
  onEnterLocalMode: (token: string) => void;
  onCopyScript: () => void;
}

export function SheetsLoginGate({
  sync,
  theme,
  onToggleTheme,
  onInputsChange,
  onConnect,
  onEnterLocalMode,
  onCopyScript,
}: SheetsLoginGateProps) {
  const [showPin, setShowPin] = useState(false);
  const isSubmitting = sync.status === 'syncing';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onConnect(sync.scriptUrl, sync.token);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--surface-0)] text-[var(--text-primary)] px-4 py-6 sm:px-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-end">
        <button
          type="button"
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className={`${BTN_SECONDARY_SM} min-w-[40px] min-h-[40px] px-2.5 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          )}
        </button>
      </div>

      <main className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] shadow-[var(--shadow-md)] overflow-hidden reyna-animate-view">
          <div className="p-6 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] border border-[var(--accent)] flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <span className="block text-xs font-semibold uppercase tracking-widest text-[var(--secondary)]">
                  Acceso a Boutique
                </span>
                <h1 className="reyna-display text-2xl font-bold text-[var(--text-primary)]">
                  MODAS REYNA
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
              Conecta la URL de tu hoja de Google Sheets y escribe tu PIN para cargar tu negocio en
              tiempo real.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {sync.errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/35 text-xs text-[var(--danger)] font-medium leading-relaxed"
              >
                {sync.errorMessage}
              </div>
            )}

            <div>
              <label
                htmlFor="login-sheets-url"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] mb-1"
              >
                <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>URL de Google Sheets (Apps Script)</span>
              </label>
              <input
                id="login-sheets-url"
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
                htmlFor="login-sheets-pin"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] mb-1"
              >
                <KeyRound className="w-3.5 h-3.5 text-[var(--secondary)]" aria-hidden="true" />
                <span>PIN de acceso</span>
              </label>
              <div className="relative">
                <input
                  id="login-sheets-pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  required
                  value={sync.token}
                  aria-label="PIN de acceso a Modas Reyna"
                  placeholder="Ingresa tu PIN de 5 dígitos"
                  className={`${FIELD_INPUT} pr-11 font-semibold tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  onChange={(e) => onInputsChange(sync.scriptUrl, e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--interactive)] hover:text-[var(--text-primary)] active:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50 cursor-pointer transition-colors motion-reduce:transition-none"
                  onClick={() => setShowPin((prev) => !prev)}
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`${BTN_PRIMARY} w-full min-h-[46px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Conectando...' : 'Conectar e Iniciar'}</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              className={`${BTN_SECONDARY} w-full min-h-[42px] hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
              onClick={() => onEnterLocalMode(sync.token)}
            >
              <span>Entrar en modo local (requiere PIN)</span>
            </button>

            <details className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 text-xs">
              <summary className="font-semibold text-[var(--secondary-soft-text)] cursor-pointer select-none">
                ¿Primera vez? Cómo obtener tu URL de Google Sheets
              </summary>
              <div className="pt-3 space-y-2.5 text-[var(--text-muted)] leading-relaxed">
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Abre tu hoja en Google Sheets y entra a{' '}
                    <strong className="text-[var(--text-primary)]">Extensiones → Apps Script</strong>.
                  </li>
                  <li>
                    Pega el código del sistema, guarda e implementa como{' '}
                    <strong className="text-[var(--text-primary)]">Aplicación web</strong> (acceso:{' '}
                    <em>Cualquier usuario</em>).
                  </li>
                  <li>
                    Copia la URL que termina en <code>/exec</code>, pégala arriba e ingresa tu PIN.
                  </li>
                </ol>
                <button
                  type="button"
                  className={`${BTN_SECONDARY_SM} w-full hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                  onClick={onCopyScript}
                >
                  <Copy className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Copiar código Apps Script</span>
                </button>
              </div>
            </details>
          </form>
        </div>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-xs text-[var(--text-muted)]">
        AVENIDA NACIONAL # 10, SAN PABLITO CHICONCUAC · Sincronización automática en la nube
      </footer>
    </div>
  );
}
