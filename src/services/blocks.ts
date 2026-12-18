import type { BusyBlock } from '../types';
import { addRow, deleteRow, logActivity, nextId, subscribeCol } from '../data/store';

export function subscribeBlocks(cb: (b: BusyBlock[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('busyBlocks', cb);
}

export async function addBlock(data: Omit<BusyBlock, 'id' | 'source'> & { source?: 'manual' | 'external' }, userName?: string, doctorName?: string) {
  const block = { id: nextId(), ...data, source: data.source ?? 'manual' } as BusyBlock;
  addRow('busyBlocks', block);
  logActivity({
    user: userName ?? 'nepoznat', type: 'doktor', action: `Blokada termina (${block.reason})`,
    detail: `${doctorName ?? block.doctorId}: ${block.date} ${block.start}-${block.end}`,
  });
}

export async function deleteBlock(id: string, userName?: string) {
  deleteRow('busyBlocks', id);
  if (userName) logActivity({ user: userName, type: 'doktor', action: 'Blokada uklonjena', detail: id });
}

/**
 * Uvoz blokova iz eksternog sistema (BIS / IZIS) — JSON formata:
 * [{ "doctorId": "<doktor-u-aplikaciji>", "date": "2025-03-12", "start": "08:00", "end": "10:30", "reason": "Vizita" }, ...]
 * Sve uvezeni blokovi se automatski računaju kao zauzeti pri zakazivanju.
 */
export interface ImportResult { imported: number; errors: string[] }

export async function importBlocks(json: string, doctorIdMap: Map<string, string>): Promise<ImportResult> {
  let rows: unknown;
  try {
    rows = JSON.parse(json);
  } catch {
    return { imported: 0, errors: ['Neispravan JSON format.'] };
  }
  if (!Array.isArray(rows)) return { imported: 0, errors: ['JSON mora biti niz objekata [ {...}, ... ].'] };

  const errors: string[] = [];
  let imported = 0;

  for (const [i, r] of rows.entries()) {
    const row = r as Record<string, unknown>;
    const doctorKey = String(row.doctorId ?? row.doktorId ?? row.doktor ?? '');
    const doctorId = doctorIdMap.get(doctorKey.trim().toLowerCase()) ?? doctorKey;
    const date = String(row.date ?? row.datum ?? '');
    const start = String(row.start ?? row.od ?? row.vrijemeOd ?? '');
    const end = String(row.end ?? row.do ?? row.vrijemeDo ?? '');
    const reason = String(row.reason ?? row.razlog ?? 'Eksterni termin');

    if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(start) || !/^\d{1,2}:\d{2}$/.test(end)) {
      errors.push(`Red ${i + 1}: nedostaje ili je neispravan doctorId/date/start/end.`);
      continue;
    }
    try {
      await addBlock({ doctorId, date, start: start.padStart(5, '0'), end: end.padStart(5, '0'), reason, source: 'external' });
      imported++;
    } catch (e) {
      errors.push(`Red ${i + 1}: greška pri upisu (${(e as Error).message}).`);
    }
  }
  return { imported, errors };
}
