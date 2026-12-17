import { useEffect, useMemo, useState } from 'react';
import type { Appointment, BusyBlock, Doctor, Patient } from '../types';
import { computeSlots, todayStr } from '../slots';
import type { Slot } from '../slots';

export interface BookingRequest {
  doctorId: string;
  doctorName: string;
  specialization: string;
  date: string;
  time: string;
  duration: number;
}

interface Props {
  patient: Patient;
  doctors: Doctor[];
  appointments: Appointment[];
  blocks: BusyBlock[];
  onClose: () => void;
  onBooked: (b: BookingRequest) => Promise<{ ok: boolean; error?: string }>;
}

export default function BookingModal({ patient, doctors, appointments, blocks, onClose, onBooked }: Props) {
  const relevant = useMemo(
    () => doctors.filter((d) => d.active && d.institution === patient.institution),
    [doctors, patient.institution],
  );
  const [spec, setSpec] = useState(patient.specialization);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayStr());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const specs = [...new Set(relevant.map((d) => d.specialization))];
  const docList = relevant.filter((d) => d.specialization === spec);
  const doctor = doctors.find((d) => d.id === doctorId);

  useEffect(() => {
    if (!doctorId && docList.length) setDoctorId(docList[0].id);
  }, [spec, docList, doctorId]);

  const slots: Slot[] = doctor
    ? computeSlots(doctor, date, appointments, blocks)
    : [];

  const free = slots.filter((s) => !s.busy);

  const book = async (time: string) => {
    if (!doctor) return;
    setBusy(true);
    setError('');
    const res = await onBooked({
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      date,
      time,
      duration: doctor.slotDuration,
    });
    if (!res.ok) setError(res.error ?? 'Greška pri zakazivanju.');
    setBusy(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <h3>Zakazivanje termina — {patient.firstName} {patient.lastName}</h3>

        <div className="form-grid">
          <label>
            Specijalizacija
            <select className="input" value={spec} onChange={(e) => { setSpec(e.target.value); setDoctorId(''); }}>
              {specs.includes(patient.specialization) || specs.length === 0
                ? null
                : <option value={patient.specialization}>{patient.specialization} (nema doktora u ovoj ustanovi)</option>}
              {specs.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Doktor
            <select className="input" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              {docList.length === 0 && <option value="">— nema doktora ove specijalizacije —</option>}
              {docList.map((d) => (
                <option key={d.id} value={d.id}>{d.name} — {d.room ? `ordinacija ${d.room}, ` : ''}{d.slotDuration} min</option>
              ))}
            </select>
          </label>
          <label>
            Datum
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>

        {doctor && slots.length === 0 && (
          <p className="card-note warn">⚠️ Doktor {doctor.name} ne radi na odabrani dan ({new Date(date + 'T00:00:00').toLocaleDateString('bs-BA', { weekday: 'long' })}). Odaberite drugi datum ili doktora.</p>
        )}

        {slots.length > 0 && (
          <>
            <p className="muted">
              Slobodno: <strong>{free.length}</strong> od {slots.length} termina. Sivi termini su zauzeti i ne mogu se zakazati.
            </p>
            <div className="slots">
              {slots.map((s) => (
                <button
                  key={s.time}
                  className={`slot ${s.busy ? 'busy' : ''}`}
                  disabled={s.busy || busy}
                  title={s.busy ? s.reason : 'Slobodno'}
                  onClick={() => book(s.time)}
                >
                  {s.time}
                </button>
              ))}
            </div>
          </>
        )}

        {error && <p className="form-error">⚠️ {error}</p>}

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Zatvori</button>
        </div>
      </div>
    </div>
  );
}
