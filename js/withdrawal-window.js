export const WITHDRAWAL_OPEN_DATE = new Date('2026-12-01T00:00:00Z');
export const WITHDRAWAL_CLOSE_DATE = new Date('2026-12-10T23:48:42Z');

export function withdrawalWindowState(now = Date.now()) {
  if (now < WITHDRAWAL_OPEN_DATE.getTime()) return 'not-open';
  if (now >= WITHDRAWAL_CLOSE_DATE.getTime()) return 'closed';
  return 'open';
}
