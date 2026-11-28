import type { EpochMs } from '@/logic/types';

/** "28 Nov 2026" */
export function formatDate(at: EpochMs): string {
  return new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
