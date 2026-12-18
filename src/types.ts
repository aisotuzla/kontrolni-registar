export type Timestamp = Date;

export type Role = 'sestra' | 'doktor' | 'admin';

export type Institution = 'ukc_tuzla';

export type PatientStatus =
  | 'ceka'
  | 'pozvan_nije_se_javio'
  | 'pozvan_vise_puta'
  | 'zakazan'
  | 'ne_moguce'
  | 'obavljen'
  | 'arhiviran';

export interface StatusEvent {
  status: PatientStatus;
  at: Timestamp;
  by: string;
  note?: string;
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  jmbg?: string;
  institution: Institution;
  specialization: string;
  needsReferral: boolean;
  referralIssued?: boolean;
  note?: string;
  status: PatientStatus;
  statusHistory: StatusEvent[];
  callAttempts: number;
  lastStatusChange: Timestamp;
  createdAt: Timestamp;
  createdBy: string;
  doctorId?: string;
  doctorName?: string;
  appointmentDate?: string; // YYYY-MM-DD
  appointmentTime?: string; // HH:MM
  unavailableReason?: string;
  completedAt?: Timestamp;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  institution: Institution;
  room?: string;
  workDays: number[]; // 0=nedjelja ... 6=subota
  workStart: string; // HH:MM
  workEnd: string; // HH:MM
  slotDuration: number; // minute
  active: boolean;
}

export interface BusyBlock {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string; // HH:MM
  reason: string; // vizita, operaciona sala, pauza, odsustvo...
  source: 'manual' | 'external';
  createdAt?: Timestamp;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  institution: Institution;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: number; // minute
  createdAt: Timestamp;
  createdBy: string;
  status: 'zakazan' | 'otkazan';
}

export interface StaffMember {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
  createdAt?: Date;
}

export type TaskStatus = 'nov' | 'u_obradi' | 'zavrsen';

/** Zadatak = zabilježeni poziv/zahtjev: ko je zvao, kada, zbog čega i da li treba uzvratiti. */
export interface Task {
  id: string;
  patientId?: string;
  patientName?: string;
  phone?: string;
  reason: string; // zbog čega se zvalo / šta treba uraditi
  note?: string;
  assignedTo: string; // odgovorna osoba
  createdBy: string; // ko je zabilježio poziv
  createdAt: Date;
  callbackNeeded: boolean; // da li je potrebno uzvratiti poziv
  dueDate?: string; // YYYY-MM-DD — rok za uzvratni poziv
  status: TaskStatus;
  completedAt?: Date;
  resultNote?: string; // ishod kad se zatvori
}

export type ActivityType = 'termin' | 'pacijent' | 'zadatak' | 'doktor' | 'sistem';

/** Evidencija aktivnosti — kontrola i odgovornost (ko je šta i kada uradio). */
export interface ActivityEntry {
  id: string;
  at: Date;
  user: string;
  type: ActivityType;
  action: string; // npr. "Termin zakazan", "Status: Pregled obavljen"
  detail: string; // npr. "Meho Alić — Dr. Amela Hodžić, 2025-06-16 08:20"
}
