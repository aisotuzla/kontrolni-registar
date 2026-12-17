import { useState } from 'react';
import type { Institution } from '../types';
import { INSTITUTIONS, SPECIALIZATIONS } from '../constants';
import type { NewPatient } from '../services/patients';

export default function PatientForm({ onClose, onSave }: {
  onClose: () => void;
  onSave: (data: NewPatient) => void;
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [jmbg, setJmbg] = useState('');
  const [institution, setInstitution] = useState<Institution>('dom_zdravlja');
  const [spec, setSpec] = useState(SPECIALIZATIONS[0]);
  const [customSpec, setCustomSpec] = useState('');
  const [needsReferral, setNeedsReferral] = useState(false);
  const [referralIssued, setReferralIssued] = useState(false);
  const [note, setNote] = useState('');

  const valid = firstName.trim() && lastName.trim() && phone.trim();

  const submit = () => {
    if (!valid) return;
    onSave({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      jmbg: jmbg.trim() || undefined,
      institution,
      specialization: spec === '__drugo__' ? customSpec.trim() : spec,
      needsReferral,
      referralIssued: needsReferral ? referralIssued : undefined,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Upis novog pacijenta</h3>

        <div className="form-grid">
          <label>
            Ime i prezime *
            <input className="input" value={`${firstName}`} onChange={(e) => setFirstName(e.target.value)} placeholder="Ime" autoFocus />
          </label>
          <label>
            &nbsp;
            <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Prezime" />
          </label>
          <label>
            Broj telefona *
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="npr. 061 234 567" inputMode="tel" />
          </label>
          <label>
            JMBG / broj zdravstvenog kartona
            <input className="input" value={jmbg} onChange={(e) => setJmbg(e.target.value)} placeholder="opcionalno" />
          </label>
          <label>
            Zdravstvena ustanova
            <select className="input" value={institution} onChange={(e) => setInstitution(e.target.value as Institution)}>
              {INSTITUTIONS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
            </select>
          </label>
          <label>
            Specijalizacija
            <select className="input" value={spec} onChange={(e) => setSpec(e.target.value)}>
              {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              <option value="__drugo__">— Druga specijalizacija —</option>
            </select>
          </label>
          {spec === '__drugo__' && (
            <label>
              Naziv specijalizacije
              <input className="input" value={customSpec} onChange={(e) => setCustomSpec(e.target.value)} placeholder="Upišite naziv" />
            </label>
          )}
        </div>

        <div className="check-row">
          <label className="check">
            <input type="checkbox" checked={needsReferral} onChange={(e) => setNeedsReferral(e.target.checked)} />
            Potrebna uputnica
          </label>
          {needsReferral && (
            <label className="check">
              <input type="checkbox" checked={referralIssued} onChange={(e) => setReferralIssued(e.target.checked)} />
              Uputnica već izdata
            </label>
          )}
        </div>

        <label>
          Klinička / organizaciona napomena
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="npr. ponijeti nalaze krvi, zvati prije 12h…" />
        </label>

        <div className="modal-actions">
          <button className="btn btn-ghost btn-big" onClick={onClose}>Odustani</button>
          <button className="btn btn-primary btn-big" onClick={submit} disabled={!valid || (spec === '__drugo__' && !customSpec.trim())}>
            ✔ Sačuvaj pacijenta
          </button>
        </div>
      </div>
    </div>
  );
}
