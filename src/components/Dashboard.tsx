import { useMemo, useState } from 'react';
import type { ActivityEntry, Appointment, Patient, Task } from '../types';
import { STATUS_SHORT } from '../constants';
import { TASK_STATUS_LABELS } from '../services/tasks';
import { asDate } from '../utils/dates';

const DAY_NAMES = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];

function monthLabel(y: number, m: number) {
  return new Date(y, m, 1).toLocaleDateString('bs-BA', { month: 'long', year: 'numeric' });
}
function iso(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function Dashboard({ patients, appointments, tasks, activity }: {
  patients: Patient[]; appointments: Appointment[]; tasks: Task[]; activity: ActivityEntry[];
}) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(today.toISOString().slice(0, 10));

  const active = useMemo(() => patients.filter((p) => p.status !== 'arhiviran'), [patients]);
  const activeAppts = useMemo(() => appointments.filter((a) => a.status === 'zakazan'), [appointments]);
  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'zavrsen'), [tasks]);

  const kpis = useMemo(() => ([
    { label: 'Termini danas', count: activeAppts.filter((a) => a.date === today.toISOString().slice(0, 10)).length, cls: 'blue' },
    { label: 'Otvoreni zadaci', count: openTasks.length, cls: 'warn' },
    { label: 'Treba uzvratiti', count: openTasks.filter((t) => t.callbackNeeded).length, cls: 'danger' },
    { label: 'Pacijenti na čekanju', count: active.filter((p) => p.status === 'ceka').length, cls: 'green' },
    { label: 'Nije se javio', count: active.filter((p) => p.status === 'pozvan_nije_se_javio' || p.status === 'pozvan_vise_puta').length, cls: 'blue' },
  ]), [activeAppts, openTasks, active, selected]);

  // Kalendar: broj termina i zadataka po danu
  const dayCounts = useMemo(() => {
    const m = new Map<string, { appts: number; tasks: number }>();
    for (const a of activeAppts) {
      const e = m.get(a.date) ?? { appts: 0, tasks: 0 };
      e.appts++; m.set(a.date, e);
    }
    for (const t of openTasks) {
      if (!t.dueDate) continue;
      const e = m.get(t.dueDate) ?? { appts: 0, tasks: 0 };
      e.tasks++; m.set(t.dueDate, e);
    }
    return m;
  }, [activeAppts, openTasks]);

  const calendarDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // ponedjeljak prvi
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (string | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(iso(viewYear, viewMonth, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const selectedAppts = activeAppts.filter((a) => a.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const selectedTasks = openTasks.filter((t) => t.dueDate === selected);
  const selectedPatients = active.filter((p) => p.appointmentDate === selected);

  const notifications = useMemo(
    () => activity.filter((a) => a.type === 'termin').slice(0, 8),
    [activity],
  );
  const topTasks = useMemo(() => {
    return [...openTasks]
      .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
      .slice(0, 6);
  }, [openTasks]);

  return (
    <div className="page">
      <div className="kpi-row">
        {kpis.map((k) => (
          <div key={k.label} className={`kpi kpi-${k.cls}`}>
            <span className="kpi-count">{k.count}</span>
            <span className="kpi-label">{k.label}</span>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card panel">
          <div className="panel-head">
            <h2>Zajednički kalendar</h2>
            <div className="panel-nav">
              <button className="btn btn-ghost sm" onClick={() => {
                const m = viewMonth - 1;
                setViewMonth((m + 12) % 12);
                if (m < 0) setViewYear(viewYear - 1);
              }}>‹</button>
              <strong>{monthLabel(viewYear, viewMonth)}</strong>
              <button className="btn btn-ghost sm" onClick={() => {
                const m = viewMonth + 1;
                setViewMonth(m % 12);
                if (m > 11) setViewYear(viewYear + 1);
              }}>›</button>
            </div>
          </div>
          <div className="calendar">
            {DAY_NAMES.map((d) => <span key={d} className="cal-head">{d}</span>)}
            {calendarDays.map((date, i) => {
              if (!date) return <span key={i} className="cal-cell empty-cell" />;
              const c = dayCounts.get(date);
              const isToday = date === today.toISOString().slice(0, 10);
              const isSel = date === selected;
              return (
                <button
                  key={date}
                  className={`cal-cell ${isSel ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                  onClick={() => setSelected(date)}
                >
                  <span className="cal-day">{Number(date.slice(8))}</span>
                  {(c?.appts || c?.tasks) ? (
                    <span className="cal-dots">
                      {c!.appts > 0 && <span className="dot dot-blue">{c!.appts}</span>}
                      {c!.tasks > 0 && <span className="dot dot-green">{c!.tasks}</span>}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="muted cal-legend">
            <span className="dot dot-blue">•</span> termini &nbsp;
            <span className="dot dot-green">•</span> zadaci sa rokom — kliknite na dan za detalje
          </p>
        </section>

        <section className="card panel">
          <h2>Obaveštenja o promenama termina</h2>
          {notifications.length === 0 && <p className="muted">Nema promjena termina.</p>}
          <ul className="notif-list">
            {notifications.map((n) => (
              <li key={n.id}>
                <span className="notif-action">{n.action}</span>
                <span className="notif-detail">{n.detail}</span>
                <small className="muted">{asDate(n.at)?.toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {n.user}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card panel">
        <div className="panel-head">
          <h2>{new Date(selected + 'T00:00:00').toLocaleDateString('bs-BA', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
          <span className="badge">{selectedAppts.length} termina</span>
        </div>

        <div className="dash-columns">
          <div>
            <h3 className="panel-sub">Termini za izabrani dan</h3>
            {selectedAppts.length === 0 && <p className="muted">Nema termina za ovaj dan.</p>}
            <ul className="day-list">
              {selectedAppts.map((a) => (
                <li key={a.id}>
                  <strong className="day-time">{a.time}</strong>
                  <span>{a.patientName}</span>
                  <span className="muted">{a.doctorName}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="panel-sub">Pacijenti zakazani za ovaj dan ({selectedPatients.length})</h3>
            {selectedPatients.length === 0 && <p className="muted">Nema pacijenata vezanih za ovaj dan.</p>}
            <ul className="day-list">
              {selectedPatients.map((p) => (
                <li key={p.id}>
                  <strong>{p.firstName} {p.lastName}</strong>
                  <a href={`tel:${p.phone}`}>{p.phone}</a>
                  <span className="status-badge sm" style={{ background: 'var(--neutral-soft)' }}>{STATUS_SHORT[p.status]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="panel-sub">Zadaci sa rokom za ovaj dan</h3>
            {selectedTasks.length === 0 && <p className="muted">Nema zadataka sa rokom za ovaj dan.</p>}
            <ul className="day-list">
              {selectedTasks.map((t) => (
                <li key={t.id}>
                  <span>{t.reason}</span>
                  <small className="muted">{t.assignedTo} · {TASK_STATUS_LABELS[t.status]}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="card panel">
        <div className="panel-head">
          <h2>Otvoreni zadaci</h2>
          <span className="badge">{openTasks.length}</span>
        </div>
        {topTasks.length === 0 && <p className="muted">Nema otvorenih zadataka — sve je zatvoreno. 🎉</p>}
        <ul className="day-list">
          {topTasks.map((t) => (
            <li key={t.id}>
              <span className={t.callbackNeeded ? 'ref-warn' : ''}>{t.reason}</span>
              <span className="muted">{t.patientName ?? ''} {t.phone ? `· ${t.phone}` : ''}</span>
              <small className="muted">{t.assignedTo}{t.dueDate ? ` · rok ${t.dueDate}` : ''} · {TASK_STATUS_LABELS[t.status]}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
