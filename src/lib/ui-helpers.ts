import { CATEGORIES } from './domain';
import type { CategoryId, SyncStatus } from '@/types/modas-reyna';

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
    local: 'Solo local',
    syncing: 'Sincronizando...',
    synced: 'Sheets en vivo',
    pending: 'Pendiente nube',
    error: 'Error de red',
  };
  return map[status];
}
