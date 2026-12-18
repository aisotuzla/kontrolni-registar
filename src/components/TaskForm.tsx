import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { addTask } from '../services/tasks';

export interface TaskPrefill {
  patientId?: string;
  patientName?: string;
  phone?: string;
}

export default function TaskForm({ prefill, staff, onClose }: {
  prefill?: TaskPrefill;
  staff: string[];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [patientName, setPatientName] = useState(prefill?.patientName ?? '');
  const [phone, setPhone] = useState(prefill?.phone ?? '');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [assignedTo, setAssignedTo] = useState(user?.displayName ?? '');
  const [callbackNeeded, setCallbackNeeded] = useState(false);
  const [dueDate, setDueDate] = useState('');

  const options = [...new Set([user?.displayName ?? '', ...staff].filter(Boolean))];

  const save = async () => {
    if (!user || !reason.trim() || !assignedTo) return;
    await addTask({
      patientId: prefill?.patientId,
      patientName: patientName.trim() || undefined,
      phone: phone.trim() || undefined,
      reason: reason.trim(),
      note: note.trim() || undefined,
      assignedTo,
      callbackNeeded,
      dueDate: dueDate || undefined,
    }, user.displayName);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Novi poziv / zadatak</h3>
        <div className="form-grid">
          <label>
            Pacijent
            <input className="input" value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="Ime i prezime (opcionalno)" />
          </label>
          <label>
            Telefon
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="npr. 061 234 567" inputMode="tel" />
          </label>
        </div>
        <label>
          Zbog čega / šta treba uraditi *
          <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="npr. Uzvratiti poziv — pacijent nije se javio, potvrditi termin" autoFocus />
        </label>
        <div className="form-grid">
          <label>
            Dodijeli osobi *
            <select className="input" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label>
            Rok za uzvratni poziv
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={callbackNeeded} onChange={(e) => setCallbackNeeded(e.target.checked)} />
          Potrebno je uzvratiti poziv
        </label>
        <label>
          Napomena
          <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dodatne informacije (opcionalno)" />
        </label>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Odustani</button>
          <button className="btn btn-primary" onClick={save} disabled={!reason.trim() || !assignedTo}>
            Sačuvaj zadatak
          </button>
        </div>
      </div>
    </div>
  );
}
