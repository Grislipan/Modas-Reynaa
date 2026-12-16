import { CATEGORIES } from './domain.ts';
import type { CategoryId, SyncStatus } from '../types/modas-reyna';

const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export function getCategoryLabel(catId: CategoryId): string {
  return CATEGORIES.find((c) => c.id === catId)?.label ?? 'Prendas';
}

export function getRoiBadgeClass(roi: number): string {
  if (roi >= 80) {
    return 'bg-[var(--success-soft)] text-[var(--success)] border border-[var(--success)]/25';
  }
  if (roi >= 45) {
    return 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/25';
  }
  return 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/25';
}

export function getSyncStatusLabel(status: SyncStatus): string {
  const map: Record<SyncStatus, string> = {
    local: 'Sin conexión',
    syncing: 'Subiendo...',
    synced: 'Sheets en vivo',
    pending: 'Subiendo...',
    error: 'Error de conexión',
  };
  return map[status];
}

export function getSyncStatusDotClass(status: SyncStatus): string {
  if (status === 'synced') {
    return 'bg-[var(--status-live)]';
  }
  if (status === 'syncing' || status === 'pending') {
    return 'bg-[var(--status-syncing)] animate-pulse motion-reduce:animate-none';
  }
  return 'bg-[var(--status-error)]';
}

export function getSyncStatusDescription(status: SyncStatus): string {
  if (status === 'synced') {
    return 'En vivo: toda la información ya se subió a Google Sheets';
  }
  if (status === 'syncing' || status === 'pending') {
    return 'Subiendo información a Google Sheets...';
  }
  return 'Problemas de conexión con Google Sheets';
}

export function formatMonthLabel(ym: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(ym || '').trim());
  if (!match) return ym;
  const year = match[1];
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const monthName = SPANISH_MONTHS[monthIdx];
  return monthName ? `${year} · ${monthName}` : ym;
}
