import { useAuth } from '../auth/AuthContext';
import type { Role } from '../types';

export type Tab = 'dashboard' | 'evidencija' | 'zadaci' | 'doktori' | 'analitika' | 'arhiva' | 'osoblje' | 'liste';

const TABS: { id: Tab; label: string; roles: Role[] }[] = [
  { id: 'dashboard', label: '🏠 Dashboard', roles: ['sestra', 'doktor', 'admin'] },
  { id: 'evidencija', label: '📋 Evidencija pacijenata', roles: ['sestra', 'doktor', 'admin'] },
  { id: 'zadaci', label: '📥 Pozivi i zadaci', roles: ['sestra', 'doktor', 'admin'] },
  { id: 'doktori', label: '🩺 Doktori i raspored', roles: ['admin', 'sestra'] },
  { id: 'analitika', label: '📊 Analitika i opterećenost', roles: ['admin', 'doktor'] },
  { id: 'arhiva', label: '🗄️ Arhiva pregleda', roles: ['admin', 'doktor', 'sestra'] },
  { id: 'liste', label: '📄 Liste čekanja (PDF)', roles: ['sestra', 'doktor', 'admin'] },
  { id: 'osoblje', label: '👥 Osoblje', roles: ['admin'] },
];

export default function Header({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const { user, role, logout } = useAuth();
  const visible = TABS.filter((t) => role && t.roles.includes(role));

  const roleLabel: Record<Role, string> = {
    sestra: 'Medicinska sestra',
    doktor: 'Doktor',
    admin: 'Nadređeni / Administrator',
  };

  return (
    <header className="header">
      <div className="header-top">
        <div className="header-title">
          <img className="logo" src="/ukc-logo-small.png" alt="UKC Tuzla" />
          <div>
            <strong>UKC Tuzla</strong>
            <small>Evidencija poziva pacijenata</small>
          </div>
        </div>
        <div className="header-user">
          <div className="user-info">
            <strong>{user?.displayName}</strong>
            <small>{role ? roleLabel[role] : '…'}</small>
          </div>
          <button className="btn btn-ghost" onClick={logout}>Odjava</button>
        </div>
      </div>
      <nav className="tabs">
        {visible.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
