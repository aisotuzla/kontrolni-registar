import { useMemo, useState } from 'react';
import type { Institution, Patient, PatientStatus } from '../types';
import { INSTITUTIONS, SPECIALIZATIONS, STATUS_LABELS, STATUS_ORDER, STATUS_SHORT, STATUS_COLORS, institutionLabel } from '../constants';
import { addPatient, updatePatientStatus, rebookPatient } from '../services/patients';import { bookAppointment } from '../services/appointments';
import { useAuth } from '../auth/AuthContext';
import { asDate } from '../utils/dates';
import { printTablePdf } from '../utils/pdf';
import PatientCard from './PatientCard';
import PatientForm from './PatientForm';
import BookingModal from './BookingModal';

type GroupMode = 'grupisano' | 'tabela';

export default function PatientList({ patients, doctors, appointments, blocks }: {
  patients: Patient[];
  doctors: import('../types').Doctor[];
  appointments: import('../types').Appointment[];
  blocks: import('../types').BusyBlock[];
}) {
  const { user, role } = useAuth();
  const [search, setSearch] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('grupisano');
  const [fInstitution, setFInstitution] = useState<Institution | ''>('');
  const [fSpec, setFSpec] = useState('');
  const [fReferral, setFReferral] = useState('');
  const [fStatus, setFStatus] = useState<PatientStatus | ''>('');
  const [showForm, setShowForm] = useState(false);
  const [bookingFor, setBookingFor] = useState<Patient | null>(null);
  const [unavailableFor, setUnavailableFor] = useState<Patient | null>(null);
  const [unavailReason, setUnavailReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => p.status !== 'arhiviran')
      .filter((p) => !fInstitution || p.institution === fInstitution)
      .filter((p) => !fSpec || p.specialization === fSpec)
      .filter((p) => fReferral === '' || (fReferral === 'da' ? p.needsReferral : !p.needsReferral))
      .filter((p) => !fStatus || p.status === fStatus)
      .filter((p) =>
        !q ||
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        (p.jmbg ?? '').includes(q)
      )
      .sort((a, b) => {
        const ca = asDate(a.createdAt)?.getTime() ?? 0;
        const cb = asDate(b.createdAt)?.getTime() ?? 0;
        return cb - ca;
      });
  }, [patients, search, fInstitution, fSpec, fReferral, fStatus]);

  const byStatusCount = useMemo(() => {
    const c: Partial<Record<PatientStatus, number>> = {};
    for (const p of patients) if (p.status !== 'arhiviran') c[p.status] = (c[p.status] ?? 0) + 1;
    return c;
  }, [patients]);

  const groups = useMemo(() => {
    const m = new Map<string, Patient[]>();
    for (const p of filtered) {
      if (!m.has(p.specialization)) m.set(p.specialization, []);
      m.get(p.specialization)!.push(p);
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [filtered]);

  const exportPdf = () => {
    printTablePdf({
      title: 'Lista pacijenata za poziv na kontrolni pregled',
      subtitle: [
        fInstitution ? INSTITUTIONS.find((i) => i.value === fInstitution)?.label : 'Sve ustanove',
        fSpec || 'Sve specijalizacije',
        fStatus ? STATUS_LABELS[fStatus] : 'Svi statusi',
        search.trim() ? `Pretraga: "${search.trim()}"` : '',
      ].filter(Boolean).join(' · '),
      head: ['R.br', 'Pacijent', 'Telefon', 'Ustanova', 'Specijalizacija', 'Doktor', 'Termin', 'Status', 'Napomena'],
      rows: filtered.map((p, i) => [
        String(i + 1),
        `${p.firstName} ${p.lastName}`,
        p.phone,
        institutionLabel(p.institution),
        p.specialization,
        p.doctorName ?? '—',
        p.appointmentDate ? `${p.appointmentDate} ${p.appointmentTime ?? ''}` : '—',
        STATUS_SHORT[p.status],
        [p.note, p.unavailableReason ? `Ne može doći: ${p.unavailableReason}` : ''].filter(Boolean).join(' / ') || '—',
      ]),
    });
  };

  const handleStatus = async (p: Patient, status: PatientStatus, note?: string) => {
    if (!user) return;
    if (status === 'ne_moguce') {
      setUnavailableFor(p);
      return;
    }
    if (status === 'zakazan') {
      setBookingFor(p);
      return;
    }
    await updatePatientStatus(p, status, user.displayName ?? 'Nepoznat', note);
  };

  const confirmUnavailable = async () => {
    if (!unavailableFor || !user) return;
    await updatePatientStatus(unavailableFor, 'ne_moguce', user.displayName ?? 'Nepoznat', unavailReason);
    setUnavailableFor(null);
    setUnavailReason('');
  };

  const handleRebook = async (p: Patient) => {
    if (!user) return;
    await rebookPatient(p, user.displayName ?? 'Nepoznat');
    setBookingFor(p);
  };

  return (
    <div className="page">
      <div className="toolbar">
        <button className="btn btn-primary btn-big" onClick={() => setShowForm(true)}>
          ＋ Upiši pacijenta
        </button>
        <input
          className="search"
          type="search"
          placeholder="🔍 Pretraži po imenu, prezimenu, telefonu…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-secondary" onClick={exportPdf} disabled={!filtered.length}>
          🖨 PDF lista ({filtered.length})
        </button>
        <a className="btn btn-ghost" href="/evidencija-pacijenata-obrazac.pdf" target="_blank" rel="noreferrer">
          📄 Prazan obrazac (PDF)
        </a>
        <div className="group-toggle">
          <button className={groupMode === 'grupisano' ? 'seg active' : 'seg'} onClick={() => setGroupMode('grupisano')}>
            Po specijalizaciji
          </button>
          <button className={groupMode === 'tabela' ? 'seg active' : 'seg'} onClick={() => setGroupMode('tabela')}>
            Jedna lista
          </button>
        </div>
      </div>

      <div className="filterbar">
        <select value={fInstitution} onChange={(e) => setFInstitution(e.target.value as Institution | '')}>
          <option value="">Sve ustanove</option>
          {INSTITUTIONS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
        </select>
        <select value={fSpec} onChange={(e) => setFSpec(e.target.value)}>
          <option value="">Sve specijalizacije</option>
          {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={fReferral} onChange={(e) => setFReferral(e.target.value)}>
          <option value="">Uputnica: sve</option>
          <option value="da">Potrebna uputnica</option>
          <option value="ne">Nije potrebna uputnica</option>
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value as PatientStatus | '')}>
          <option value="">Svi statusi</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]} ({byStatusCount[s] ?? 0})</option>
          ))}
        </select>
        <button className="btn btn-ghost" onClick={() => { setSearch(''); setFInstitution(''); setFSpec(''); setFReferral(''); setFStatus(''); }}>
          Poništi filtere
        </button>
      </div>

      <div className="status-strip">
        {STATUS_ORDER.filter((s) => s !== 'arhiviran').map((s) => (
          <button
            key={s}
            className={`status-chip ${fStatus === s ? 'selected' : ''}`}
            style={{ background: STATUS_COLORS[s] }}
            onClick={() => setFStatus(fStatus === s ? '' : s)}
          >
            <strong>{STATUS_SHORT[s]}</strong> · {byStatusCount[s] ?? 0}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="empty">
          {patients.length === 0
            ? 'Još nema upisanih pacijenata. Kliknite "Upiši pacijenta" za prvi upis.'
            : 'Nema pacijenata po zadatim kriterijima pretrage.'}
        </div>
      )}

      {groupMode === 'grupisano' ? (
        groups.map(([spec, list]) => (
          <section key={spec} className="group">
            <h2 className="group-title">
              {spec} <span className="badge">{list.length}</span>
            </h2>
            <div className="cards">{list.map((p) => (
              <PatientCard key={p.id} patient={p} onStatus={handleStatus} onArchive={handleStatus} />
            ))}</div>
          </section>
        ))
      ) : (
        <div className="cards">{filtered.map((p) => (
          <PatientCard key={p.id} patient={p} onStatus={handleStatus} onArchive={handleStatus} />
        ))}</div>
      )}

      {showForm && (
        <PatientForm
          onClose={() => setShowForm(false)}
          onSave={async (data) => {
            if (!user) return;
            await addPatient(data, user.displayName ?? 'Nepoznat');
            setShowForm(false);
          }}
        />
      )}

      {bookingFor && (
        <BookingModal
          patient={bookingFor}
          doctors={doctors}
          appointments={appointments}
          blocks={blocks}
          onClose={() => setBookingFor(null)}
          onBooked={async (b) => {
            const res = await bookAppointment({
              ...b,
              patientId: bookingFor.id,
              patientName: `${bookingFor.firstName} ${bookingFor.lastName}`,
              institution: bookingFor.institution,
              userName: user?.displayName ?? 'Nepoznat',
            });
            if (res.ok) {
              await updatePatientStatus(bookingFor, 'zakazan', user?.displayName ?? 'Nepoznat', `Termin: ${b.doctorName}, ${b.date} ${b.time}`);
              setBookingFor(null);
            }
            return res;
          }}
        />
      )}

      {unavailableFor && (
        <div className="modal-backdrop" onClick={() => setUnavailableFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Razlog — pacijent ne može doći</h3>
            <p className="muted">{unavailableFor.firstName} {unavailableFor.lastName}</p>
            <textarea
              className="input"
              rows={3}
              placeholder="Kratki razlog (npr. boravak van grada, bolest…)"
              value={unavailReason}
              onChange={(e) => setUnavailReason(e.target.value)}
            />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setUnavailableFor(null)}>Odustani</button>
              <button className="btn btn-primary" onClick={confirmUnavailable} disabled={!unavailReason.trim()}>
                Sačuvaj
              </button>
              <button
                className="btn btn-secondary"
                onClick={async () => { await confirmUnavailable(); await handleRebook(unavailableFor); }}
              >
                Sačuvaj i ponovo zakazi
              </button>
            </div>
          </div>
        </div>
      )}

      {role === 'doktor' && (
        <p className="muted hint">Uloga doktora: vidite evidenciju, potvrdu pregleda vršite kroz svoje termine u Analitici.</p>
      )}
    </div>
  );
}
