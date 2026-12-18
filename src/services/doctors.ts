import type { Doctor } from '../types';
import { addRow, deleteRow, logActivity, nextId, subscribeCol, updateRow } from '../data/store';

export function subscribeDoctors(cb: (d: Doctor[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('doctors', cb);
}

export interface NewDoctor {
  name: string;
  specialization: string;
  institution: Doctor['institution'];
  room?: string;
  workDays: number[];
  workStart: string;
  workEnd: string;
  slotDuration: number;
  active: boolean;
}

export async function addDoctor(data: NewDoctor, userName?: string) {
  const doc = { id: nextId(), ...data } as Doctor;
  addRow('doctors', doc);
  logActivity({ user: userName ?? 'nepoznat', type: 'doktor', action: 'Doktor dodan', detail: doc.name });
}

export async function updateDoctor(id: string, data: Partial<NewDoctor>, userName?: string, name?: string) {
  updateRow('doctors', id, data);
  logActivity({ user: userName ?? 'nepoznat', type: 'doktor', action: 'Doktor izmijenjen', detail: name ?? id });
}

export async function deleteDoctor(id: string, userName?: string, name?: string) {
  deleteRow('doctors', id);
  logActivity({ user: userName ?? 'nepoznat', type: 'doktor', action: 'Doktor obrisan', detail: name ?? id });
}
