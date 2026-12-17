import { useState } from 'react';
import type { BusyBlock, Doctor } from '../types';
import { DAY_NAMES, INSTITUTIONS, SPECIALIZATIONS, BLOCK_REASONS } from '../constants';
import { addDoctor, deleteDoctor, updateDoctor, type NewDoctor } from '../services/doctors';
import { addBlock, deleteBlock, importBlocks, type ImportResult } from '../services/blocks';
import { toMin } from '../slots';

const emptyDoctor: NewDoctor = {
  name: '', specialization: SPECIALIZATIONS[0], institution: 'dom_zdravlja', room: '',
  workDays: [1, 2, 3, 4, 5], workStart: '08:00', workEnd: '16:00', slotDuration: 15, active: true,
};

export default function DoctorsModule({ doctors, blocks }: {
  doctors: Doctor[]; blocks: BusyBlock[]; appointments?: import('../types').Appointment[];
}) {
  const [form, setForm] = useState<NewDoctor | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [blockFor, setBlockFor] = useState<Doctor | null>(null);
  const [blockForm, setBlockForm] = useState({ date: today(), start: '12:00', end: '13:00', reason: BLOCK_REASONS[0] });
  const [importJson, setImportJson] = useState('');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const saveDoctor = async () => {
    if (!form || !form.name.trim()) return;
    if (editingId) await updateDoctor(editingId, form);
    else await addDoctor(form);
    setForm(null);
    setEditingId(null);
  };

  const saveBlock = async () => {
    if (!blockFor) return;
    await addBlock({
      doctorId: blockFor.id,
      date: blockForm.date,
      start: blockForm.start,
      end: blockForm.end,
      reason: blockForm.reason,
    });
    setBlockFor(null);
  };

  const doctorIdMap = new Map<string, string>(
    doctors.flatMap((d) => [
      [d.name.toLowerCase(), d.id] as [string, string],
      [d.id.toLowerCase(), d.id] as [string, string],
    ]),
  );

  const doImport = async () => {
    const res = await importBlocks(importJson, doctorIdMap);
    setImportResult(res);
    if (res.imported > 0) setImportJson('');
  };

  const exportImportTemplate = () => {
    const sample = doctors.slice(0, 2).map((d) => ({
      doctorId: d.name,
      date: today(),
      start: '12:00',
      end: '13:00',
      reason: 'Vizita',
    }));
    setImportJson(JSON.stringify(sample, null, 2));
  };

  return (
    <div className="page">
      <div className="toolbar">
        <button className="btn btn-primary btn-big" onClick={() => { setForm({ ...emptyDoctor }); setEditingId(null); }}>
          ＋ Dodaj doktora
        </button>
        <button className="btn btn-secondary" onClick={() => { setBlockFor(doctors[0] ?? null); }}>
          🚫 Blokiraj termin (pauza, vizita…)
        </button>
      </div>

      <h2 className="group-title">Doktori ({doctors.length})</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Doktor</th><th>Specijalizacija</th><th>Ustanova</th><th>Ordinacija</th>
              <th>Radni dani</th><th>Radno vrijeme</th><th>Termin</th><th>Status</th><th>Zauzeti blokovi</th><th></th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((d) => {
              const docBlocks = blocks.filter((b) => b.doctorId === d.id).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
              return (
                <tr key={d.id}>
                  <td><strong>{d.name}</strong></td>
                  <td>{d.specialization}</td>
                  <td>{INSTITUTIONS.find((i) => i.value === d.institution)?.label}</td>
                  <td>{d.room || '—'}</td>
                  <td>{d.workDays.map((w) => DAY_NAMES[w].slice(0, 2)).join(', ')}</td>
                  <td>{d.workStart}–{d.workEnd}</td>
                  <td>{d.slotDuration} min</td>
                  <td>{d.active ? 'Aktivan' : 'Neaktivan'}</td>
                  <td>
                    {docBlocks.length === 0 ? '—' : (
                      <details>
                        <summary className="link">{docBlocks.length} blok(ova)</summary>
                        <ul className="block-list">
                          {docBlocks.map((b) => (
                            <li key={b.id}>
                              {b.date} {b.start}–{b.end} · {b.reason} {b.source === 'external' && '(eksterno)'}
                              <button className="link" onClick={() => deleteBlock(b.id)}>✕</button>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </td>
                  <td className="row-actions">
                    <button className="btn btn-ghost sm" onClick={() => { setForm({ ...d }); setEditingId(d.id); }}>Uredi</button>
                    <button className="btn btn-ghost sm" onClick={() => setBlockFor(d)}>Blokiraj</button>
                    <button className="btn btn-ghost sm danger" onClick={() => { if (confirm(`Obrisati doktora ${d.name}?`)) deleteDoctor(d.id); }}>Obriši</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="group-title">Uvoz blokova iz eksternog sistema (BIS / IZIS)</h2>
      <p className="muted">
        Zalijepite JSON niz blokova — uvezeni termini se automatski računaju kao zauzeti pri zakazivanju.
        Doktor se prepoznaje po imenu (kako je upisan ovdje) ili po ID-ju. Format:
        <code>[{'{'} "doctorId": "Ime Prezime", "date": "2025-06-12", "start": "08:00", "end": "10:30", "reason": "Vizita" {'}'}]</code>
      </p>
      <div className="import-row">
        <textarea className="input mono" rows={6} value={importJson} onChange={(e) => setImportJson(e.target.value)} placeholder='[ { "doctorId": "Dr. Ime Prezime", "date": "2025-06-12", "start": "08:00", "end": "10:30", "reason": "Vizita" } ]' />
        <div className="import-actions">
          <button className="btn btn-primary" onClick={doImport} disabled={!importJson.trim()}>Uvezi blokove</button>
          <button className="btn btn-ghost" onClick={exportImportTemplate}>Primjer (prva 2 doktora)</button>
        </div>
      </div>
      {importResult && (
        <p className={importResult.errors.length ? 'card-note warn' : 'card-note ok'}>
          ✓ Uvezeno {importResult.imported} blokova.
          {importResult.errors.length > 0 && ` Greške: ${importResult.errors.join(' ')}`}
        </p>
      )}

      {form && (
        <div className="modal-backdrop" onClick={() => { setForm(null); setEditingId(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Uredi doktora' : 'Novi doktor'}</h3>
            <div className="form-grid">
              <label>Ime i prezime
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
              </label>
              <label>Specijalizacija
                <select className="input" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })}>
                  {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  <option value="Druga">Druga</option>
                </select>
              </label>
              <label>Ustanova
                <select className="input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value as Doctor['institution'] })}>
                  {INSTITUTIONS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
                </select>
              </label>
              <label>Ordinacija
                <input className="input" value={form.room ?? ''} onChange={(e) => setForm({ ...form, room: e.target.value })} />
              </label>
              <label>Radno vrijeme od
                <input className="input" type="time" value={form.workStart} onChange={(e) => setForm({ ...form, workStart: e.target.value })} />
              </label>
              <label>Radno vrijeme do
                <input className="input" type="time" value={form.workEnd} onChange={(e) => setForm({ ...form, workEnd: e.target.value })} />
              </label>
              <label>Trajanje termina
                <select className="input" value={form.slotDuration} onChange={(e) => setForm({ ...form, slotDuration: Number(e.target.value) })}>
                  {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
                </select>
              </label>
            </div>
            <div className="check-row">
              {DAY_NAMES.map((day, i) => (
                <label key={i} className="check">
                  <input
                    type="checkbox"
                    checked={form.workDays.includes(i)}
                    onChange={(e) => setForm({
                      ...form,
                      workDays: e.target.checked ? [...form.workDays, i].sort() : form.workDays.filter((w) => w !== i),
                    })}
                  />
                  {day}
                </label>
              ))}
            </div>
            <div className="check-row">
              <label className="check">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                Aktivan (može se zakazivati)
              </label>
            </div>
            {toMin(form.workEnd) <= toMin(form.workStart) && (
              <p className="form-error">⚠️ Kraj radnog vremena mora biti poslije početka.</p>
            )}
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => { setForm(null); setEditingId(null); }}>Odustani</button>
              <button className="btn btn-primary" onClick={saveDoctor} disabled={!form.name.trim() || toMin(form.workEnd) <= toMin(form.workStart) || form.workDays.length === 0}>
                Sačuvaj
              </button>
            </div>
          </div>
        </div>
      )}

      {blockFor && (
        <div className="modal-backdrop" onClick={() => setBlockFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Blokada termina — {blockFor.name}</h3>
            <div className="form-grid">
              <label>Datum
                <input className="input" type="date" value={blockForm.date} onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })} />
              </label>
              <label>Od
                <input className="input" type="time" value={blockForm.start} onChange={(e) => setBlockForm({ ...blockForm, start: e.target.value })} />
              </label>
              <label>Do
                <input className="input" type="time" value={blockForm.end} onChange={(e) => setBlockForm({ ...blockForm, end: e.target.value })} />
              </label>
              <label>Razlog
                <select className="input" value={blockForm.reason} onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}>
                  {BLOCK_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setBlockFor(null)}>Odustani</button>
              <button className="btn btn-primary" onClick={saveBlock}>Sačuvaj blokadu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
