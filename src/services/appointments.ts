import type { Appointment, Institution } from '../types';
import { addRow, getCol, logActivity, nextId, subscribeCol, updateRow } from '../data/store';
import { toHHMM, toMin } from '../slots';

export function subscribeAppointments(cb: (a: Appointment[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('appointments', cb);
}

export interface BookingData {
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  institution: Institution;
  date: string;
  time: string;
  duration: number;
  userName: string;
}

/**
 * Zakazuje termin i striktno provjerava preklapanje: termin ne smije presijecati
 * nijedan postojeći termin doktora ni blok (vizita, pauza, eksterni uvoz).
 * Vraća grešku umjesto upisa ako bi došlo do preklapanja.
 */
export async function bookAppointment(b: BookingData): Promise<{ ok: boolean; error?: string }> {
  const start = toMin(b.time);
  const end = start + b.duration;

  const overlaps = (s: number, e: number) => start < e && end > s;

  const conflictAppt = getCol('appointments').find((a) =>
    a.doctorId === b.doctorId && a.date === b.date && a.status === 'zakazan' &&
    overlaps(start, end) && overlaps(toMin(a.time), toMin(a.time) + (a.duration || b.duration)),
  );
  if (conflictAppt) {
    return { ok: false, error: `Termin se preklapa sa zakazanim pacijentom ${conflictAppt.patientName} (${conflictAppt.time}). Odaberite drugi termin.` };
  }

  const conflictBlock = getCol('busyBlocks').find((bl) =>
    bl.doctorId === b.doctorId && bl.date === b.date &&
    overlaps(start, end) && overlaps(toMin(bl.start), toMin(bl.end)),
  );
  if (conflictBlock) {
    return { ok: false, error: `Termin pada u blokirani period (${conflictBlock.reason}, ${conflictBlock.start}–${conflictBlock.end}). Odaberite drugi termin.` };
  }

  const appt: Appointment = {
    id: nextId(),
    patientId: b.patientId,
    patientName: b.patientName,
    doctorId: b.doctorId,
    doctorName: b.doctorName,
    specialization: b.specialization,
    institution: b.institution,
    date: b.date,
    time: b.time,
    duration: b.duration,
    createdAt: new Date(),
    createdBy: b.userName,
    status: 'zakazan',
  };
  addRow('appointments', appt);
  logActivity({
    user: b.userName, type: 'termin', action: 'Termin zakazan',
    detail: `${b.patientName} — ${b.doctorName}, ${b.date} ${b.time}`,
  });
  updateRow('patients', b.patientId, {
    doctorId: b.doctorId,
    doctorName: b.doctorName,
    appointmentDate: b.date,
    appointmentTime: b.time,
    lastStatusChange: new Date(),
  } as Partial<import('../types').Patient>);

  return { ok: true };
}

/** Otkazuje termin — oslobađa slot. */
export async function cancelAppointment(id: string, userName?: string) {
  const appt = getCol('appointments').find((a) => a.id === id);
  updateRow('appointments', id, { status: 'otkazan' } as Partial<Appointment>);
  if (appt) {
    logActivity({
      user: userName ?? 'nepoznat', type: 'termin', action: 'Termin otkazan',
      detail: `${appt.patientName} — ${appt.doctorName}, ${appt.date} ${appt.time}`,
    });
  }
}

export const appointmentsInRange = (appointments: Appointment[], from: string, to: string) =>
  appointments.filter((a) => a.status === 'zakazan' && a.date >= from && a.date <= to);

export const activeAppointments = (appointments: Appointment[]) =>
  appointments.filter((a) => a.status === 'zakazan');

export { toHHMM };
