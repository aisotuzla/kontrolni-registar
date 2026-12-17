export type Timestamp = Date;

export type Role = 'sestra' | 'doktor' | 'admin';

export type Institution = 'dom_zdravlja' | 'ukc_gradina';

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
