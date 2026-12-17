import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ensureStaff } from '../services/staff';
import type { Role } from '../types';

export interface LocalUser {
  displayName: string;
}

interface AuthCtx {
  user: LocalUser | null;
  role: Role | null;
  loading: boolean;
  login: (name: string, role: Role) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>({ user: null, role: null, loading: false, login: () => {}, logout: () => {} });

const KEY = 'evidencija_poziva_user';

/** Jednostavna lokalna prijava za testiranje — bez Firebase-a. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { displayName: string; role: Role };
        setUser({ displayName: saved.displayName });
        setRole(saved.role);
      }
    } catch { /* ignoriši neispravan cache */ }
  }, []);

  const login = (name: string, r: Role) => {
    const clean = name.trim() || 'Test korisnik';
    ensureStaff(clean, r);
    localStorage.setItem(KEY, JSON.stringify({ displayName: clean, role: r }));
    setUser({ displayName: clean });
    setRole(r);
  };

  const logout = () => {
    localStorage.removeItem(KEY);
    setUser(null);
    setRole(null);
  };

  return <Ctx.Provider value={{ user, role, loading: false, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
