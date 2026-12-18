/**
 * Lokalna baza za testiranje (localStorage) — ista struktura kao Firestore varijanta,
 * pa se kasnije lako vrati na Firebase bez izmjena komponenti.
 * Podaci ostaju sačuvani u pregledniku i preživljavaju osvježavanje stranice.
 */

import type { ActivityEntry, Appointment, BusyBlock, Doctor, Patient, StaffMember, Task } from '../types';

type AnyId = { id: string };
export interface LocalDb {
  patients: Patient[];
  doctors: Doctor[];
  busyBlocks: BusyBlock[];
  appointments: Appointment[];
  staff: StaffMember[];
  tasks: Task[];
  activity: ActivityEntry[];
}

const STORAGE_KEY = 'evidencija_poziva_db_v2';
export const DEMO_FLAG = 'DEMO PODACI ZA TESTIRANJE';

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2)}${Date.now()}`;

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function seed(): LocalDb {
  const now = new Date();
  return {
    doctors: [
      { id: 'doc-1', name: 'Dr. Amela Hodžić', specialization: 'Kardiologija', institution: 'ukc_tuzla', room: '12', workDays: [1, 2, 3, 4, 5], workStart: '08:00', workEnd: '16:00', slotDuration: 20, active: true },
      { id: 'doc-2', name: 'Dr. Emir Salkić', specialization: 'Pulmologija', institution: 'ukc_tuzla', room: '5', workDays: [1, 2, 3, 4, 5], workStart: '08:00', workEnd: '14:00', slotDuration: 15, active: true },
      { id: 'doc-3', name: 'Dr. Lejla Begić', specialization: 'Neurologija', institution: 'ukc_tuzla', room: '21', workDays: [1, 3, 5], workStart: '09:00', workEnd: '15:00', slotDuration: 30, active: true },
      { id: 'doc-4', name: 'Dr. Denis Mujić', specialization: 'Ortopedija', institution: 'ukc_tuzla', room: '3', workDays: [2, 4], workStart: '10:00', workEnd: '16:00', slotDuration: 30, active: true },
    ],
    busyBlocks: [
      { id: 'blk-1', doctorId: 'doc-1', date: today(), start: '12:00', end: '13:00', reason: 'Pauza', source: 'manual' },
      { id: 'blk-2', doctorId: 'doc-1', date: today(), start: '08:00', end: '09:00', reason: 'Vizita', source: 'external' },
    ],
    appointments: [
      {
        id: 'apt-1', patientId: 'pat-3', patientName: 'Fatima Zukić', doctorId: 'doc-1', doctorName: 'Dr. Amela Hodžić',
        specialization: 'Kardiologija', institution: 'ukc_tuzla', date: addDays(1), time: '09:20', duration: 20,
        createdAt: now, createdBy: DEMO_FLAG, status: 'zakazan',
      },
    ],
    patients: [
      {
        id: 'pat-1', firstName: 'Meho', lastName: 'Alić', phone: '061 234 567', jmbg: '',
        institution: 'ukc_tuzla', specialization: 'Pulmologija', needsReferral: true, referralIssued: false,
        note: 'Ponijeti nalaze krvi i RTG pluća.', status: 'ceka', statusHistory: [], callAttempts: 0,
        createdAt: now, createdBy: DEMO_FLAG, lastStatusChange: now,
      },
      {
        id: 'pat-2', firstName: 'Selma', lastName: 'Babić', phone: '062 987 654', jmbg: '',
        institution: 'ukc_tuzla', specialization: 'Endokrinologija', needsReferral: true, referralIssued: true,
        note: 'Zvati poslije 16h.', status: 'pozvan_nije_se_javio', callAttempts: 1,
        statusHistory: [{ status: 'pozvan_nije_se_javio', at: now, by: DEMO_FLAG }],
        createdAt: now, createdBy: DEMO_FLAG, lastStatusChange: now,
      },
      {
        id: 'pat-3', firstName: 'Fatima', lastName: 'Zukić', phone: '063 555 111', jmbg: '',
        institution: 'ukc_tuzla', specialization: 'Kardiologija', needsReferral: false,
        note: '', status: 'zakazan', callAttempts: 0,
        statusHistory: [{ status: 'zakazan', at: now, by: DEMO_FLAG, note: `Termin: Dr. Amela Hodžić, ${addDays(1)} 09:20` }],
        createdAt: now, createdBy: DEMO_FLAG, lastStatusChange: now,
        doctorId: 'doc-1', doctorName: 'Dr. Amela Hodžić', appointmentDate: addDays(1), appointmentTime: '09:20',
      },
    ],
    staff: [],
    tasks: [
      {
        id: 'task-1', patientId: 'pat-2', patientName: 'Selma Babić', phone: '062 987 654',
        reason: 'Uzvratiti poziv — nije se javila, potrebno potvrditi termin za endokrinologiju',
        assignedTo: 'Aida Delić', createdBy: DEMO_FLAG, createdAt: now,
        callbackNeeded: true, dueDate: today(), status: 'nov',
      },
      {
        id: 'task-2', patientId: 'pat-1', patientName: 'Meho Alić', phone: '061 234 567',
        reason: 'Podsjetiti pacijenta da izvadi uputnicu prije dolaska',
        assignedTo: 'Aida Delić', createdBy: DEMO_FLAG, createdAt: now,
        callbackNeeded: false, status: 'u_obradi',
      },
    ],
    activity: [
      { id: 'act-1', at: now, user: DEMO_FLAG, type: 'termin', action: 'Termin zakazan', detail: 'Fatima Zukić — Dr. Amela Hodžić, ' + addDays(1) + ' 09:20' },
      { id: 'act-2', at: now, user: DEMO_FLAG, type: 'pacijent', action: 'Status: Pozvan — nije se javio', detail: 'Selma Babić' },
      { id: 'act-3', at: now, user: DEMO_FLAG, type: 'zadatak', action: 'Zadatak kreiran', detail: 'Uzvratiti poziv — Selma Babić' },
    ],
  };
}

/** Zapisuje aktivnost u evidenciju (kontrola i odgovornost). Pozivatelj sam okida notify. */
export function logActivity(entry: Omit<ActivityEntry, 'id' | 'at'>): void {
  const full: ActivityEntry = { ...entry, id: uid(), at: new Date() };
  (data.activity as ActivityEntry[]).unshift(full);
  if (data.activity.length > 500) data.activity.length = 500;
  persist();
}

function load(): LocalDb | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return { ...seed(), ...parsed }; // novim poljima doda podrazumijevane vrijednosti
  } catch {
    return null;
  }
}

let data: LocalDb = load() ?? seed();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* storage pun ili nedostupan */ }
}

function notify() {
  persist();
  for (const l of [...listeners]) l();
}

type ColKey = keyof LocalDb;

/** Pretplata u stilu Firestore onSnapshot: odmah šalje podatke i pri svakoj promjeni. */
export function subscribeCol<K extends ColKey>(key: K, cb: (rows: LocalDb[K]) => void): () => void {
  const emit = () => cb(data[key]);
  emit();
  listeners.add(emit);
  return () => listeners.delete(emit);
}

export function getCol<K extends ColKey>(key: K): LocalDb[K] {
  return data[key];
}

export function addRow<K extends ColKey>(key: K, row: LocalDb[K][number]): void {
  (data[key] as AnyId[]).push(row as AnyId);
  notify();
}

export function updateRow<K extends ColKey>(key: K, id: string, patch: Partial<LocalDb[K][number]>): void {
  const col = data[key] as AnyId[];
  const i = col.findIndex((r) => r.id === id);
  if (i >= 0) {
    col[i] = { ...col[i], ...patch } as AnyId;
    notify();
  }
}

export function deleteRow(key: ColKey, id: string): void {
  const col = data[key] as AnyId[];
  const i = col.findIndex((r) => r.id === id);
  if (i >= 0) {
    col.splice(i, 1);
    notify();
  }
}

export function nextId(): string {
  return uid();
}

/** Briše sve podatke i vraća demo primjere. */
export function resetDemoData(): void {
  data = seed();
  notify();
}
