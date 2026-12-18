import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { subscribePatients } from './services/patients';
import { subscribeDoctors } from './services/doctors';
import { subscribeAppointments } from './services/appointments';
import { subscribeBlocks } from './services/blocks';
import { subscribeStaff } from './services/staff';
import { subscribeTasks, subscribeActivity } from './services/tasks';
import { resetDemoData } from './data/store';
import Login from './components/Login';
import Header, { type Tab } from './components/Header';
import PatientList from './components/PatientList';
import DoctorsModule from './components/DoctorsModule';
import Analytics from './components/Analytics';
import Archive from './components/Archive';
import Staff from './components/Staff';
import Dashboard from './components/Dashboard';
import Tasks from './components/Tasks';
import WaitingLists from './components/WaitingLists';
import type { ActivityEntry, Appointment, BusyBlock, Doctor, Patient, StaffMember, Task } from './types';

function Shell() {
  const { user, role } = useAuth();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blocks, setBlocks] = useState<BusyBlock[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubs = [
      subscribePatients(setPatients),
      subscribeDoctors(setDoctors),
      subscribeAppointments(setAppointments),
      subscribeBlocks(setBlocks),
      subscribeStaff(setStaff),
      subscribeTasks(setTasks),
      subscribeActivity(setActivity),
    ];
    return () => unsubs.forEach((u) => u());
  }, [user]);

  if (!user) return <Login />;

  return (
    <div className="app">
      <Header tab={tab} setTab={setTab} />
      <main>
        {tab === 'dashboard' && <Dashboard patients={patients} appointments={appointments} tasks={tasks} activity={activity} />}
        {tab === 'evidencija' && <PatientList patients={patients} doctors={doctors} appointments={appointments} blocks={blocks} staff={staff} />}
        {tab === 'zadaci' && <Tasks tasks={tasks} staff={staff} />}
        {tab === 'doktori' && (role === 'admin' || role === 'sestra') && <DoctorsModule doctors={doctors} blocks={blocks} appointments={appointments} />}
        {tab === 'analitika' && (role === 'admin' || role === 'doktor') && <Analytics patients={patients} doctors={doctors} appointments={appointments} blocks={blocks} />}
        {tab === 'arhiva' && <Archive patients={patients} />}
        {tab === 'liste' && <WaitingLists />}
        {tab === 'osoblje' && role === 'admin' && <Staff staff={staff} activity={activity} />}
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
