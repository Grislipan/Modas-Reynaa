'use client';

/* Shared token-driven UI styles and modal shell */

import type { ReactNode } from 'react';

export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--accent)] text-[var(--accent-foreground)] border border-transparent hover:bg-[var(--accent-hover)] active:bg-[var(--accent-hover)] min-h-[44px] px-4 py-2 text-xs sm:text-sm';

export const BTN_PRIMARY_SM =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--accent)] text-[var(--accent-foreground)] border border-transparent hover:bg-[var(--accent-hover)] active:bg-[var(--accent-hover)] min-h-[36px] px-3 py-1.5 text-xs';

export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--interactive)] hover:border-[var(--border-strong)] active:bg-[var(--interactive)] min-h-[44px] px-4 py-2 text-xs sm:text-sm';

export const BTN_SECONDARY_SM =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--interactive)] hover:border-[var(--border-strong)] active:bg-[var(--interactive)] min-h-[36px] px-3 py-1.5 text-xs';

export const BTN_GHOST_SM =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-transparent text-[var(--text-muted)] border border-transparent hover:bg-[var(--interactive)] hover:text-[var(--text-primary)] active:bg-[var(--interactive)] min-h-[36px] px-3 py-1.5 text-xs';

export const BTN_DANGER_SM =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed bg-transparent text-[var(--danger)] border border-transparent hover:bg-[var(--danger-soft)] active:bg-[var(--danger-soft)] min-h-[36px] px-3 py-1.5 text-xs';

export const FIELD_INPUT =
  'w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] active:border-[var(--focus)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none';

export const FIELD_SELECT =
  'w-full min-h-[42px] px-3 py-2 text-sm font-medium cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)] active:border-[var(--focus)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none';

export const FIELD_TEXTAREA =
  'w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] active:border-[var(--focus)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-1)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  maxWidthClass?: string;
  backdropClassName?: string;
  children: ReactNode;
}

export function ModalShell({
  open,
  onClose,
  titleId,
  maxWidthClass = 'sm:max-w-lg',
  backdropClassName = '',
  children,
}: ModalShellProps) {
  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 ${backdropClassName}`}
    >
      <button
        type="button"
        aria-label="Cerrar ventana"
        tabIndex={-1}
        className="fixed inset-0 bg-[var(--scrim)] hover:bg-[var(--scrim)] active:bg-[var(--scrim)] focus-visible:outline-none disabled:opacity-50 cursor-default transition-colors motion-reduce:transition-none"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 w-full ${maxWidthClass} max-h-[92dvh] overflow-y-auto reyna-scroll rounded-t-xl sm:rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] shadow-[var(--shadow-md)] reyna-animate-modal`}
      >
        {children}
      </div>
    </div>
  );
}
