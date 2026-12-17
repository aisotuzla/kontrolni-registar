import { useMemo, useState } from 'react';
import type { Appointment, BusyBlock, Doctor, Institution, Patient } from '../types';
import { INSTITUTIONS, SPECIALIZATIONS, institutionLabel } from '../constants';
import { computeSlots, freeSlotCount, todayStr } from '../slots';
import { updatePatientStatus } from '../services/patients';
import { cancelAppointment as cancelAppt } from '../services/appointments';
import { useAuth } from '../auth/AuthContext';

type Scope = 'dan' | 'sedmica' | 'mjesec' | 'ukupno';

function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); // ponedjeljak
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
function monthStart(date: string): string {
  return date.slice(0, 8) + '01';
}

export default function Analytics({ patients, doctors, appointments, blocks }: {
  patients: Patient[]; doctors: Doctor[]; appointments: Appointment[]; blocks: BusyBlock[];
}) {
  const { user, role } = useAuth();
  const [scope, setScope] = useState<Scope>('dan');
  const [date, setDate] = useState(todayStr());
  const [fInstitution, setFInstitution] = useState<Institution | ''>('');
  const [fSpec, setFSpec] = useState('');
  const [freeFilter, setFreeFilter] = useState<'' | 'free' | 'full'>('');

  const range = useMemo(() => {
    switch (scope) {
      case 'dan': return { from: date, to: date };
      case 'sedmica': return { from: weekStart(date), to: addDays(weekStart(date), 6) };
      case 'mjesec': {
        const start = monthStart(date);
        const [y, m] = start.split('-').map(Number);
        const last = new Date(y, m, 0).getDate();
        return { from: start, to: `${start.slice(0, 8)}${String(last).padStart(2, '0')}` };
      }
      case 'ukupno': return { from: '0000-01-01', to: '9999-12-31' };
    }
  }, [scope, date]);

  const rows = useMemo(() => {
    return doctors
      .filter((d) => !fInstitution || d.institution === fInstitution)
      .filter((d) => !fSpec || d.specialization === fSpec)
      .map((d) => {
        const myAppts = appointments.filter((a) => a.doctorId === d.id && a.status === 'zakazan');
        const inRange = myAppts.filter((a) => a.date >= range.from && a.date <= range.to);
        const completedAll = patients.filter((p) => p.doctorId === d.id && p.status === 'obavljen');

        // Sedmično / mjesečno aktivno (zakazani termini u odnosu na odabrani datum)
        const wk = { from: weekStart(date), to: addDays(weekStart(date), 6) };
        const mo = { from: monthStart(date), to: addDays(monthStart(date), 30) };
        const weekly = myAppts.filter((a) => a.date >= wk.from && a.date <= wk.to).length;
        const monthly = myAppts.filter((a) => a.date >= mo.from && a.date <= mo.to).length;

        const freeToday = computeSlots(d, date, appointments, blocks).filter((s) => !s.busy).length;
        const freeWeek = freeSlotCount(d, wk.from, wk.to, appointments, blocks);

        return {
          doctor: d,
          today: inRange.filter((a) => a.date === date).length,
          inRange: inRange.length,
          weekly, monthly,
          completed: completedAll.length,
          freeToday, freeWeek,
        };
      })
      .filter((r) => freeFilter === '' || (freeFilter === 'free' ? r.freeToday > 0 : r.freeToday === 0))
      .sort((a, b) => b.today - a.today || b.inRange - a.inRange);
  }, [doctors, appointments, blocks, patients, range, date, fInstitution, fSpec, freeFilter]);

  const myPatients = useMemo(() => {
    if (!user || role !== 'doktor') return [];
    const me = doctors.find((d) => d.name.toLowerCase() === (user.displayName ?? '').toLowerCase());
    if (!me) return [];
    return patients.filter((p) => p.doctorId === me.id && p.status === 'zakazan');
  }, [user, role, doctors, patients]);

  return (
    <div className="page">
      <div className="filterbar">
        <select value={scope} onChange={(e) => setScope(e.target.value as Scope)}>
          <option value="dan">Po danu</option>
          <option value="sedmica">Po sedmici</option>
          <option value="mjesec">Po mjesecu</option>
          <option value="ukupno">Ukupno (svi periodi)</option>
        </select>
        {scope !== 'ukupno' && (
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        )}
        <select value={fInstitution} onChange={(e) => setFInstitution(e.target.value as Institution | '')}>
          <option value="">Sve ustanove</option>
          {INSTITUTIONS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
        </select>
        <select value={fSpec} onChange={(e) => setFSpec(e.target.value)}>
          <option value="">Sve specijalizacije</option>
          {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={freeFilter} onChange={(e) => setFreeFilter(e.target.value as '' | 'free' | 'full')}>
          <option value="">Svi doktori</option>
          <option value="free">Ima slobodnih termina</option>
          <option value="full">Popunjen raspored</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Doktor</th>
              <th>Specijalizacija</th>
              <th>Ustanova</th>
              <th>Zakazano danas ({date})</th>
              <th>{scope === 'ukupno' ? 'Ukupno aktivnih' : `Aktivno u periodu (${range.from} – ${range.to})`}</th>
              <th>Aktivno sedmično</th>
              <th>Aktivno mjesečno</th>
              <th>Obavljeno ukupno (historija)</th>
              <th>Slobodni slotovi danas</th>
              <th>Slobodni slotovi ova sedmica</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.doctor.id}>
                <td><strong>{r.doctor.name}</strong></td>
                <td>{r.doctor.specialization}</td>
                <td>{institutionLabel(r.doctor.institution)}</td>
                <td><span className="badge">{r.today}</span></td>
                <td><span className="badge">{r.inRange}</span></td>
                <td>{r.weekly}</td>
                <td>{r.monthly}</td>
                <td>{r.completed}</td>
                <td className={r.freeToday > 0 ? 'free-ok' : 'free-zero'}>{r.freeToday}</td>
                <td className={r.freeWeek > 0 ? 'free-ok' : 'free-zero'}>{r.freeWeek}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {role === 'doktor' && (
        <>
          <h2 className="group-title">Moji dolazeći termini — potvrda pregleda</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Pacijent</th><th>Telefon</th><th>Datum</th><th>Vrijeme</th><th></th></tr></thead>
              <tbody>
                {myPatients.length === 0 && <tr><td colSpan={5} className="muted">Nema zakazanih termina za vaše ime (provjerite da ime doktora odgovara vašem profilu).</td></tr>}
                {myPatients.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.firstName} {p.lastName}</strong></td>
                    <td><a href={`tel:${p.phone}`}>{p.phone}</a></td>
                    <td>{p.appointmentDate}</td>
                    <td>{p.appointmentTime}</td>
                    <td>
                      {user && <button className="btn btn-primary sm" onClick={() => updatePatientStatus(p, 'obavljen', user.displayName ?? '')}>✔ Potvrdi — pregled obavljen</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {role === 'admin' && (
        <>
          <h2 className="group-title">Aktivni termini — otkazivanje</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Pacijent</th><th>Doktor</th><th>Datum</th><th>Vrijeme</th><th>Ustanova</th><th></th></tr></thead>
              <tbody>
                {appointments.filter((a) => a.status === 'zakazan').slice(0, 50).map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.patientName}</strong></td>
                    <td>{a.doctorName}</td>
                    <td>{a.date}</td>
                    <td>{a.time}</td>
                    <td>{institutionLabel(a.institution)}</td>
                    <td><button className="btn btn-ghost sm danger" onClick={() => { if (confirm('Otkazati ovaj termin?')) cancelAppt(a.id); }}>Otkaži</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
