import { useMemo, useState } from 'react';
import type { ActivityEntry, StaffMember, Role } from '../types';
import { setRole } from '../services/staff';
import { useAuth } from '../auth/AuthContext';
import { asDate } from '../utils/dates';

const ROLE_LABELS: Record<Role, string> = {
  sestra: 'Medicinska sestra',
  doktor: 'Doktor',
  admin: 'Nadređeni / Administrator',
};

export default function Staff({ staff, activity }: { staff: StaffMember[]; activity: ActivityEntry[] }) {
  const { user } = useAuth();
  const [pending, setPending] = useState<string | null>(null);
  const [fType, setFType] = useState('');

  const log = useMemo(() => activity.filter((a) => !fType || a.type === fType).slice(0, 100), [activity, fType]);

  return (
    <div className="page">
      <p className="muted">
        Ovdje dodjeljujete uloge:
        <strong> Medicinska sestra</strong> — brzi upis i pozivanje; <strong>Doktor</strong> — uvid u svoj raspored i potvrda pregleda;
        <strong> Nadređeni/Administrator</strong> — kompletna statistika, upravljanje doktorima i pristup osoblju.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Ime</th><th>Email</th><th>Uloga</th><th>Zadnja aktivnost</th><th>Promijeni ulogu</th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.uid}>
                <td><strong>{s.displayName}</strong>{s.displayName === user?.displayName && <span className="badge">vi</span>}</td>
                <td>{s.email}</td>
                <td>{ROLE_LABELS[s.role]}</td>
                <td>{s.createdAt ? new Date(s.createdAt).toLocaleDateString('bs-BA') : '—'}</td>
                <td>
                  <select
                    value={s.role}
                    disabled={s.displayName === user?.displayName}
                    onChange={async (e) => {
                      setPending(s.uid);
                      await setRole(s.uid, e.target.value as Role);
                      setPending(null);
                    }}
                  >
                    {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pending && <p className="muted">Spremanje…</p>}

      <section className="card panel">
        <div className="panel-head">
          <h2>Evidencija aktivnosti (kontrola i odgovornost)</h2>
          <select value={fType} onChange={(e) => setFType(e.target.value)} className="input" style={{ maxWidth: 220 }}>
            <option value="">Sve aktivnosti</option>
            <option value="pacijent">Pacijenti</option>
            <option value="termin">Termini</option>
            <option value="zadatak">Zadaci</option>
            <option value="doktor">Doktori i raspored</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Vrijeme</th><th>Korisnik</th><th>Akcija</th><th>Detalj</th></tr></thead>
            <tbody>
              {log.length === 0 && <tr><td colSpan={4} className="muted">Nema evidentiranih aktivnosti.</td></tr>}
              {log.map((a) => (
                <tr key={a.id}>
                  <td>{asDate(a.at)?.toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                  <td><strong>{a.user}</strong></td>
                  <td>{a.action}</td>
                  <td>{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">Čuva se posljednjih 500 aktivnosti.</p>
      </section>
    </div>
  );
}
