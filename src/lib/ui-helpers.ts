import { CATEGORIES } from './domain';
import type { CategoryId, SyncStatus } from '@/types/modas-reyna';

export function getCategoryLabel(catId: CategoryId): string {
  return CATEGORIES.find((c) => c.id === catId)?.label ?? 'Prendas';
}

export function getRoiBadgeClass(roi: number): string {
  if (roi >= 80) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
  }
  if (roi >= 45) {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
  }
  return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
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
