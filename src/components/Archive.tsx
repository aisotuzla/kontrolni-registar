import { useMemo, useState } from 'react';
import type { Patient } from '../types';
import { STATUS_LABELS, STATUS_ORDER } from '../constants';
import ExportModal from './ExportModal';
import { asDate } from '../utils/dates';

export default function Archive({ patients }: { patients: Patient[] }) {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [fSpec, setFSpec] = useState('');
  const [fDoctor, setFDoctor] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const archived = useMemo(() => patients.filter((p) => p.status === 'arhiviran' || p.status === 'obavljen'), [patients]);
  const doctors = [...new Set(archived.map((p) => p.doctorName).filter(Boolean))];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return archived
      .filter((p) => {
        const completed = asDate(p.completedAt)?.toISOString().slice(0, 10) ?? p.appointmentDate ?? '';
        return (!q || `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) || p.phone.includes(q))
          && (!from || completed >= from)
          && (!to || completed <= to)
          && (!fSpec || p.specialization === fSpec)
          && (!fDoctor || p.doctorName === fDoctor)
          && (!fStatus || p.status === fStatus);
      })
      .sort((a, b) => {
        const ca = asDate(a.completedAt)?.getTime() ?? 0;
        const cb = asDate(b.completedAt)?.getTime() ?? 0;
        return cb - ca;
      });
  }, [archived, search, from, to, fSpec, fDoctor, fStatus]);

  const fmtDate = (p: Patient) => {
    const d = asDate(p.completedAt);
    return d ? `${d.toLocaleDateString('bs-BA')} ${d.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })}` : (p.appointmentDate ?? '—');
  };

  const exportRows = () => filtered.map((p) => ({
        Pacijent: `${p.firstName} ${p.lastName}`,
        Telefon: p.phone,
        'JMBG/Karton': p.jmbg ?? '',
        Specijalizacija: p.specialization,
        Doktor: p.doctorName ?? '',
        Status: STATUS_LABELS[p.status],
        'Termin (datum)': p.appointmentDate ?? '',
        'Termin (vrijeme)': p.appointmentTime ?? '',
        'Pregled obavljen': fmtDate(p),
        'Pokušaja poziva': p.callAttempts ?? 0,
        Napomena: p.note ?? '',
        'Razlog nemogućnosti': p.unavailableReason ?? '',
        Upisao: p.createdBy,
  }));

  const EXPORT_HEAD = Object.keys(exportRows()[0] ?? { Pacijent: 1 }).map((k) => ({ key: k, label: k }));

  return (
    <div className="page">
      <div className="toolbar">
        <input className="search" type="search" placeholder="🔍 Pretraži po imenu ili telefonu…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-primary" onClick={() => setExportOpen(true)} disabled={!filtered.length}>⬇ Izvezi u CSV/Excel ({filtered.length})</button>
      </div>

      <div className="filterbar">
        <label className="inline">Od: <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="inline">Do: <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <select value={fSpec} onChange={(e) => setFSpec(e.target.value)}>
          <option value="">Sve specijalizacije</option>
          {[...new Set(archived.map((p) => p.specialization))].sort().map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={fDoctor} onChange={(e) => setFDoctor(e.target.value)}>
          <option value="">Svi doktori</option>
          {doctors.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="">Svi statusi</option>
          {STATUS_ORDER.filter((s) => s === 'obavljen' || s === 'arhiviran').map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Pacijent</th><th>Telefon</th><th>Specijalizacija</th>
              <th>Doktor</th><th>Status</th><th>Termin</th><th>Obavljen / završeno</th><th>Napomena</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={9} className="muted">Arhiva je prazna ili nema zapisa po zadatim filterima.</td></tr>}
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.firstName} {p.lastName}</strong></td>
                <td>{p.phone}</td>
                <td>{p.specialization}</td>
                <td>{p.doctorName ?? '—'}</td>
                <td>{STATUS_LABELS[p.status]}</td>
                <td>{p.appointmentDate ? `${p.appointmentDate} ${p.appointmentTime ?? ''}` : '—'}</td>
                <td>{fmtDate(p)}</td>
                <td className="note-cell">{p.note ?? ''}{p.unavailableReason ? ` / Ne može doći: ${p.unavailableReason}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {exportOpen && (
        <ExportModal
          title="Arhiva pregleda"
          filename={`arhiva-pregleda-${new Date().toISOString().slice(0, 10)}.csv`}
          head={EXPORT_HEAD}
          rows={exportRows()}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}