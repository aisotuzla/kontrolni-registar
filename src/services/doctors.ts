import type { Doctor } from '../types';
import { addRow, deleteRow, nextId, subscribeCol, updateRow } from '../data/store';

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

export async function addDoctor(data: NewDoctor) {
  addRow('doctors', { id: nextId(), ...data } as Doctor);
}

export async function updateDoctor(id: string, data: Partial<NewDoctor>) {
  updateRow('doctors', id, data);
}

export async function deleteDoctor(id: string) {
  deleteRow('doctors', id);
}
