import type { Appointment, BusyBlock, Doctor } from './types';

/** Konvertuje "HH:MM" u minute od ponoći. */
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/** Konvertuje minute od ponoći u "HH:MM". */
export const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const dateToDay = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

export interface Slot {
  time: string; // HH:MM
  busy: boolean;
  reason?: string; // razlog zauzetosti (termin pacijenta ili blok)
}

/**
 * Računa sve termine jednog doktora za dati datum.
 * Zauzeti termini postojeći zakazani + blokovi (ručni i eksterni/API) + neradni dani.
 */
export function computeSlots(
  doctor: Doctor,
  date: string,
  appointments: Appointment[],
  blocks: BusyBlock[],
): Slot[] {
  if (!doctor.active || !doctor.workDays.includes(dateToDay(date))) return [];

  const start = toMin(doctor.workStart);
  const end = toMin(doctor.workEnd);
  const dur = doctor.slotDuration || 15;
  if (end <= start) return [];

  const active = appointments.filter((a) => a.doctorId === doctor.id && a.date === date && a.status === 'zakazan');

  const busyIntervals: { s: number; e: number; reason: string }[] = active.map((a) => ({
    s: toMin(a.time),
    e: toMin(a.time) + (a.duration || dur),
    reason: `Termin: ${a.patientName}`,
  }));

  blocks
    .filter((b) => b.doctorId === doctor.id && b.date === date)
    .forEach((b) => busyIntervals.push({ s: toMin(b.start), e: toMin(b.end), reason: b.reason }));

  const slots: Slot[] = [];
  for (let t = start; t + dur <= end; t += dur) {
    const conflict = busyIntervals.find((b) => t < b.e && t + dur > b.s);
    slots.push({ time: toHHMM(t), busy: !!conflict, reason: conflict?.reason });
  }
  return slots;
}

/** Broj slobodnih slotova doktora za period (inkluzivno). */
export function freeSlotCount(
  doctor: Doctor,
  from: string,
  to: string,
  appointments: Appointment[],
  blocks: BusyBlock[],
): number {
  let count = 0;
  const [fy, fm, fd] = from.split('-').map(Number);
  const cursor = new Date(fy, fm - 1, fd);
  while (true) {
    const date = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (date > to) break;
    count += computeSlots(doctor, date, appointments, blocks).filter((s) => !s.busy).length;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}
