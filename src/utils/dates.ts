/** Sigurno pretvara datum (Date ili Firestore Timestamp) u Date. */
export function asDate(t: unknown): Date | null {
  if (t instanceof Date) return t;
  if (t && typeof t === 'object' && 'toDate' in (t as Record<string, unknown>)) {
    const d = (t as { toDate?: () => Date }).toDate?.();
    return d instanceof Date ? d : null;
  }
  return null;
}

export const fmtDateTime = (d: Date | null) =>
  d ? `${d.toLocaleDateString('bs-BA')} ${d.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })}` : '';
