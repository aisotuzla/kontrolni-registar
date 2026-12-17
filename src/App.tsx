import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { subscribePatients } from './services/patients';
import { subscribeDoctors } from './services/doctors';
import { subscribeAppointments } from './services/appointments';
import { subscribeBlocks } from './services/blocks';
import { subscribeStaff } from './services/staff';
import { resetDemoData } from './data/store';
import Login from './components/Login';
import Header, { type Tab } from './components/Header';
import PatientList from './components/PatientList';
import DoctorsModule from './components/DoctorsModule';
import Analytics from './components/Analytics';
import Archive from './components/Archive';
import Staff from './components/Staff';
import WaitingLists from './components/WaitingLists';
import type { Appointment, BusyBlock, Doctor, Patient, StaffMember } from './types';

function Shell() {
  const { user, role } = useAuth();
  const [tab, setTab] = useState<Tab>('evidencija');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blocks, setBlocks] = useState<BusyBlock[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubs = [
      subscribePatients(setPatients),
      subscribeDoctors(setDoctors),
      subscribeAppointments(setAppointments),
      subscribeBlocks(setBlocks),
      subscribeStaff(setStaff),
    ];
    return () => unsubs.forEach((u) => u());
  }, [user]);

  if (!user) return <Login />;

  return (
    <div className="app">
      <Header tab={tab} setTab={setTab} />
      <main>
        {tab === 'evidencija' && <PatientList patients={patients} doctors={doctors} appointments={appointments} blocks={blocks} />}
        {tab === 'doktori' && (role === 'admin' || role === 'sestra') && <DoctorsModule doctors={doctors} blocks={blocks} appointments={appointments} />}
        {tab === 'analitika' && (role === 'admin' || role === 'doktor') && <Analytics patients={patients} doctors={doctors} appointments={appointments} blocks={blocks} />}
        {tab === 'arhiva' && <Archive patients={patients} />}
        {tab === 'liste' && <WaitingLists />}
        {tab === 'osoblje' && role === 'admin' && <Staff staff={staff} />}
        {role === 'admin' && tab === 'osoblje' && (
          <p className="muted" style={{ marginTop: '1rem' }}>
            <button className="btn btn-ghost sm danger" onClick={() => { if (confirm('Vratiti sve na demo podatke? Obrisat će se svi upisi u ovom pregledniku.')) resetDemoData(); }}>
              ↺ Reset na demo podatke
            </button>
          </p>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
