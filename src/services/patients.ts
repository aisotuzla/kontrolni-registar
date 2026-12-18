import type { Patient, PatientStatus, StatusEvent } from '../types';
import { addRow, getCol, logActivity, nextId, updateRow, deleteRow, subscribeCol } from '../data/store';
import { STATUS_LABELS } from '../constants';

export function subscribePatients(cb: (p: Patient[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('patients', cb);
}

export interface NewPatient {
  firstName: string;
  lastName: string;
  phone: string;
  jmbg?: string;
  institution: Patient['institution'];
  specialization: string;
  needsReferral: boolean;
  referralIssued?: boolean;
  note?: string;
}

export async function addPatient(data: NewPatient, userName: string) {
  addRow('patients', {
    id: nextId(),
    ...data,
    status: 'ceka' as PatientStatus,
    statusHistory: [],
    callAttempts: 0,
    createdAt: new Date(),
    createdBy: userName,
    lastStatusChange: new Date(),
  } as Patient);
}

export async function updatePatientStatus(
  patient: Patient,
  status: PatientStatus,
  userName: string,
  note?: string,
) {
  const ev: StatusEvent = { status, at: new Date(), by: userName, ...(note ? { note } : {}) };
  const patch: Partial<Patient> = {
    status,
    lastStatusChange: new Date(),
    statusHistory: [...(patient.statusHistory ?? []), ev],
  };

  if (status === 'pozvan_nije_se_javio' || status === 'pozvan_vise_puta') {
    patch.callAttempts = (patient.callAttempts ?? 0) + 1;
    patch.appointmentDate = undefined;
    patch.appointmentTime = undefined;
    patch.doctorId = undefined;
    patch.doctorName = undefined;
  }
  if (status === 'zakazan') patch.callAttempts = 0;
  if (status === 'ne_moguce' && note) patch.unavailableReason = note;
  if (status === 'obavljen') patch.completedAt = new Date();
  if (status === 'arhiviran') (patch as Record<string, unknown>).archivedAt = new Date();

  updateRow('patients', patient.id, patch);
  logActivity({
    user: userName, type: 'pacijent', action: `Status: ${STATUS_LABELS[status]}`,
    detail: `${patient.firstName} ${patient.lastName}${note ? ` — ${note}` : ''}`,
  });
}

export async function rebookPatient(patient: Patient, userName: string) {
  await updatePatientStatus(patient, 'ceka', userName, 'Ponovno zakazivanje nakon odbijanja termina');
}

export function assignAppointmentToPatient(patientId: string, doctorId: string, doctorName: string, date: string, time: string) {
  updateRow('patients', patientId, {
    doctorId, doctorName, appointmentDate: date, appointmentTime: time,
  } as Partial<Patient>);
}

export async function deletePatient(id: string) {
  deleteRow('patients', id);
}

export function allPatients(): Patient[] {
  return getCol('patients');
}
