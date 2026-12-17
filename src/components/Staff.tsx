import { useState } from 'react';
import type { StaffMember, Role } from '../types';
import { setRole } from '../services/staff';
import { useAuth } from '../auth/AuthContext';

const ROLE_LABELS: Record<Role, string> = {
  sestra: 'Medicinska sestra',
  doktor: 'Doktor',
  admin: 'Nadređeni / Administrator',
};

export default function Staff({ staff }: { staff: StaffMember[] }) {
  const { user } = useAuth();
  const [pending, setPending] = useState<string | null>(null);

  return (
    <div className="page">
      <p className="muted">
        Svako osoblje se prijavljuje svojim Google računom. Ovdje dodjeljujete uloge:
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
    </div>
  );
}
