import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import type { Role } from '../types';

const ROLES: { value: Role; label: string; desc: string }[] = [
  { value: 'sestra', label: 'Medicinska sestra', desc: 'Brzi upis i pozivanje pacijenata' },
  { value: 'doktor', label: 'Doktor', desc: 'Uvid u svoj raspored i potvrda pregleda' },
  { value: 'admin', label: 'Nadređeni / Administrator', desc: 'Kompletna statistika i upravljanje' },
];

export default function Login() {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('sestra');

  return (
    <div className="login-wrap">
      <div className="login-card">
        <img className="login-logo" src="/ukc-logo-small.png" alt="UKC Tuzla" />
        <h1>UKC Tuzla</h1>
        <p className="login-sub">Evidencija poziva pacijenata na kontrolni pregled</p>

        <label className="login-label">
          Vaše ime i prezime
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Aida Delić"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && login(name, role)}
          />
        </label>

        <p className="login-label">Uloga</p>
        <div className="role-picker">
          {ROLES.map((r) => (
            <button key={r.value} className={`role-btn ${role === r.value ? 'selected' : ''}`} onClick={() => setRole(r.value)}>
              <strong>{r.label}</strong>
              <small>{r.desc}</small>
            </button>
          ))}
        </div>

        <button className="btn btn-primary btn-big" onClick={() => login(name, role)}>
          Nastavi
        </button>

        <p className="login-note">
          Testna verzija: podaci se čuvaju u ovom pregledniku (bez Firebase-a).
          Sadrže demo primjere doktora i pacijenata.
        </p>
      </div>
    </div>
  );
}
