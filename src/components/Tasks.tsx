import { useMemo, useState } from 'react';
import type { StaffMember, Task, TaskStatus } from '../types';
import { setTaskStatus, TASK_STATUS_LABELS } from '../services/tasks';
import { useAuth } from '../auth/AuthContext';
import { asDate } from '../utils/dates';
import TaskForm from './TaskForm';

const STATUS_ORDER: TaskStatus[] = ['nov', 'u_obradi', 'zavrsen'];
const STATUS_COLORS: Record<TaskStatus, string> = {
  nov: 'var(--warn-soft)',
  u_obradi: 'var(--blue-soft)',
  zavrsen: 'var(--green-soft)',
};

export default function Tasks({ tasks, staff }: { tasks: Task[]; staff: StaffMember[] }) {
  const { user } = useAuth();
  const [filter, setFilter] = useState<TaskStatus | ''>('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyCallback, setOnlyCallback] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [closing, setClosing] = useState<Task | null>(null);
  const [resultNote, setResultNote] = useState('');

  const filtered = useMemo(() => {
    const me = user?.displayName ?? '';
    return tasks
      .filter((t) => !filter || t.status === filter)
      .filter((t) => !onlyMine || t.assignedTo === me)
      .filter((t) => !onlyCallback || t.callbackNeeded)
      .sort((a, b) => {
        // otvoreni zadaci sa rokom prvo, zatim najnoviji
        const openA = a.status === 'zavrsen' ? 1 : 0;
        const openB = b.status === 'zavrsen' ? 1 : 0;
        if (openA !== openB) return openA - openB;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return (asDate(b.createdAt)?.getTime() ?? 0) - (asDate(a.createdAt)?.getTime() ?? 0);
      });
  }, [tasks, filter, onlyMine, onlyCallback, user]);

  const counts = useMemo(() => {
    const c: Record<TaskStatus, number> = { nov: 0, u_obradi: 0, zavrsen: 0 };
    for (const t of tasks) c[t.status]++;
    return c;
  }, [tasks]);

  const advance = async (t: Task) => {
    if (!user) return;
    if (t.status === 'nov') await setTaskStatus(t, 'u_obradi', user.displayName);
    else if (t.status === 'u_obradi') {
      setClosing(t);
      setResultNote('');
    }
  };

  const confirmClose = async () => {
    if (!closing || !user) return;
    await setTaskStatus(closing, 'zavrsen', user.displayName, resultNote.trim() || undefined);
    setClosing(null);
  };

  return (
    <div className="page">
      <div className="toolbar">
        <button className="btn btn-primary btn-big" onClick={() => setShowForm(true)}>
          ＋ Zabilježi poziv
        </button>
        <label className="check" style={{ marginLeft: 'auto' }}>
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
          Samo moji zadaci
        </label>
        <label className="check">
          <input type="checkbox" checked={onlyCallback} onChange={(e) => setOnlyCallback(e.target.checked)} />
          Samo treba uzvratiti
        </label>
      </div>

      <div className="status-strip">
        <button className={`status-chip ${filter === '' ? 'selected' : ''}`} style={{ background: 'var(--neutral-soft)' }} onClick={() => setFilter('')}>
          <strong>Svi</strong> · {tasks.length}
        </button>
        {STATUS_ORDER.map((s) => (
          <button
            key={s}
            className={`status-chip ${filter === s ? 'selected' : ''}`}
            style={{ background: STATUS_COLORS[s] }}
            onClick={() => setFilter(filter === s ? '' : s)}
          >
            <strong>{TASK_STATUS_LABELS[s]}</strong> · {counts[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="empty">
          {tasks.length === 0
            ? 'Nema zabilježenih poziva. Kliknite "Zabilježi poziv" da dodate prvi zadatak.'
            : 'Nema zadataka po zadatim filterima.'}
        </div>
      )}

      <div className="cards">
        {filtered.map((t) => {
          const due = t.dueDate;
          const overdue = t.callbackNeeded && t.status !== 'zavrsen' && due && due < new Date().toISOString().slice(0, 10);
          return (
            <div key={t.id} className={`task-card ${t.status === 'zavrsen' ? 'done' : ''}`}>
              <div className="task-head">
                <div>
                  {t.patientName && <strong className="task-patient">{t.patientName}</strong>}
                  {t.phone && <a className="task-phone" href={`tel:${t.phone}`}>📞 {t.phone}</a>}
                </div>
                <span className="status-badge" style={{ background: STATUS_COLORS[t.status] }}>
                  {TASK_STATUS_LABELS[t.status]}
                </span>
              </div>
              <p className="task-reason">{t.reason}</p>
              {t.note && <p className="card-note">{t.note}</p>}
              {t.resultNote && <p className="card-note ok">Ishod: {t.resultNote}</p>}
              <div className="task-meta">
                <span>👤 Odgovorna osoba: <strong>{t.assignedTo}</strong></span>
                <span>📝 Zabilježio: {t.createdBy}</span>
                <span>🕒 {asDate(t.createdAt)?.toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                {t.callbackNeeded && <span className={`ref-${overdue ? 'warn' : 'ok'}`}>↩ Treba uzvratiti{due ? ` do ${due}` : ''}{overdue ? ' — KAŠNJE' : ''}</span>}
              </div>
              {t.status !== 'zavrsen' && (
                <div className="card-actions">
                  <button className="btn btn-action neutral" onClick={() => advance(t)}>
                    {t.status === 'nov' ? '→ Preuzmi (u obradi)' : '✔ Završi'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showForm && <TaskForm staff={staff.map((s) => s.displayName)} onClose={() => setShowForm(false)} />}

      {closing && (
        <div className="modal-backdrop" onClick={() => setClosing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Zatvaranje zadatka</h3>
            <p className="muted">{closing.reason}</p>
            <textarea
              className="input"
              rows={3}
              placeholder="Ishod (npr. pacijent potvrdio termin za 16.06. u 09:20)"
              value={resultNote}
              onChange={(e) => setResultNote(e.target.value)}
              autoFocus
            />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setClosing(null)}>Odustani</button>
              <button className="btn btn-primary" onClick={confirmClose}>Završi zadatak</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
