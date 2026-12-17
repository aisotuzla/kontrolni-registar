import type { Role, StaffMember } from '../types';
import { addRow, getCol, nextId, subscribeCol, updateRow } from '../data/store';

export function subscribeStaff(cb: (s: StaffMember[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('staff', cb);
}

/** Dodaje prijavljeno osoblje u evidenciju ako već ne postoji. */
export function ensureStaff(displayName: string, role: Role): Role {
  const existing = getCol('staff').find((s) => s.displayName === displayName);
  if (existing) return existing.role;
  addRow('staff', {
    uid: nextId(), email: `${displayName.toLowerCase().replace(/\s+/g, '.')}@lokalno.test`,
    displayName, role, createdAt: new Date(),
  });
  return role;
}

export function setRole(uid: string, role: Role) {
  updateRow('staff', uid, { role } as Partial<StaffMember>);
}
