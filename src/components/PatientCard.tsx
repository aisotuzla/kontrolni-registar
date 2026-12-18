import { useState } from 'react';
import type { Patient, PatientStatus } from '../types';
import { STATUS_SHORT, STATUS_COLORS, STATUS_LABELS } from '../constants';
import { asDate, fmtDateTime } from '../utils/dates';

interface Props {
  patient: Patient;
  onStatus: (p: Patient, s: PatientStatus, note?: string) => void;
  onArchive: (p: Patient, s: PatientStatus, note?: string) => void;
  onTask?: (p: Patient) => void;
}

export default function PatientCard({ patient: p, onStatus, onTask }: Props) {
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(p.phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard nedostupan */ }
  };

  const lastChange = asDate(p.lastStatusChange);
  const isCalledNoShow = p.status === 'pozvan_nije_se_javio' || p.status === 'pozvan_vise_puta';
  const canCall = p.status === 'ceka' || isCalledNoShow;

  return (
    <div className="card" data-status={p.status}>
      <div className="card-head">
        <div className="card-name">
          <strong>{p.firstName} {p.lastName}</strong>
          {p.jmbg && <small>JMBG/Karton: {p.jmbg}</small>}
        </div>
        <span className="status-badge" style={{ background: STATUS_COLORS[p.status] }}>
          {STATUS_SHORT[p.status]}
        </span>
      </div>

      <div className="card-meta">
        {p.needsReferral && (
          <span className={p.referralIssued ? 'ref-ok' : 'ref-warn'}>
            📄 Uputnica: potrebna — {p.referralIssued ? 'izdata' : 'NIJE izdata ⚠️'}
          </span>
        )}
        {p.doctorName && <span>👨‍⚕️ {p.doctorName}</span>}
        {p.appointmentDate && <span>📅 {p.appointmentDate} u {p.appointmentTime}</span>}
        {p.callAttempts > 0 && <span>📞 Pokušaja poziva: {p.callAttempts}</span>}
      </div>

      {p.note && <p className="card-note">📝 {p.note}</p>}
      {p.status === 'ne_moguce' && p.unavailableReason && (
        <p className="card-note warn">⚠️ Ne može doći: {p.unavailableReason}</p>
      )}
      {p.needsReferral && !p.referralIssued && (p.status === 'ceka' || isCalledNoShow) && (
        <p className="card-note warn">⚠️ Upozoriti pacijenta da izvadi uputnicu prije dolaska.</p>
      )}

      <div className="card-phone">
        <a className="btn btn-secondary" href={`tel:${p.phone}`}>📞 Pozovi {p.phone}</a>
        <button className="btn btn-ghost" onClick={copyPhone}>{copied ? '✓ Kopirano' : 'Kopiraj broj'}</button>
      </div>

      <div className="card-actions">
        {canCall && (
          <>
            <button className="btn btn-action neutral" onClick={() => onStatus(p, 'pozvan_nije_se_javio')}>
              Pozvan — nije se javio
            </button>
            {p.callAttempts > 0 && (
              <button className="btn btn-action warn" onClick={() => onStatus(p, 'pozvan_vise_puta')}>
                Pozvan više puta
              </button>
            )}
            <button className="btn btn-action success" onClick={() => onStatus(p, 'zakazan')}>
              Zakazan termin
            </button>
          </>
        )}
        {p.status === 'ne_moguce' && (
          <button className="btn btn-action neutral" onClick={() => onStatus(p, 'ceka', 'Ponovno zakazivanje')}>
            Ponovo u evidenciju
          </button>
        )}
        {p.status === 'zakazan' && (
          <button className="btn btn-action success" onClick={() => onStatus(p, 'obavljen')}>
            ✔ Pregled obavljen
          </button>
        )}
        {p.status !== 'arhiviran' && p.status !== 'ceka' && (
          <button className="btn btn-ghost" onClick={() => onStatus(p, 'arhiviran')}>
            🗄️ Arhiviraj
          </button>
        )}
        {onTask && p.status !== 'arhiviran' && (
          <button className="btn btn-ghost" onClick={() => onTask(p)}>
            ＋ Zadatak
          </button>
        )}
      </div>

      <div className="card-foot">
        <small>
          Status: {STATUS_LABELS[p.status]}
          {lastChange && ` · zadnja promjena ${fmtDateTime(lastChange)}`}
        </small>
        {(p.statusHistory?.length ?? 0) > 0 && (
          <button className="link" onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? 'Sakrij historiju' : `Historija (${p.statusHistory.length})`}
          </button>
        )}
      </div>

      {showHistory && (
        <ul className="history">
          {[...p.statusHistory].reverse().map((h, i) => {
            const d = asDate(h.at);
            return (
              <li key={i}>
                <span className="status-badge sm" style={{ background: STATUS_COLORS[h.status] }}>{STATUS_SHORT[h.status]}</span>
                {d && <small>{d.toLocaleDateString('bs-BA')} {d.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })}</small>}
                <small>· {h.by}</small>
                {h.note && <small> — {h.note}</small>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
