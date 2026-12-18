import { useMemo, useState } from 'react';
import { toCsv } from '../utils/csv';

/**
 * Izvoz koji UVIJEK radi: tabela se prikaže unutar aplikacije,
 * sa kopiranjem u clipboard i standardnim preuzimanjem fajla.
 * Ne koristi popup prozore niti otvaranje novih tabova.
 */
export default function ExportModal({ title, filename, head, rows, onClose }: {
  title: string;
  filename: string;
  head: { key: string; label: string }[];
  rows: Record<string, unknown>[];
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const csv = useMemo(() => toCsv(rows, head), [rows, head]);
  const preview = rows.slice(0, 60);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: označi tekst u pretplati da korisnik ručno kopira
      const ta = document.getElementById('csv-export-text') as HTMLTextAreaElement | null;
      ta?.select();
      document.execCommand?.('copy');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const download = () => {
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h3>{title} — {rows.length} zapisa</h3>
          <button className="btn btn-ghost sm" onClick={onClose}>✕ Zatvori</button>
        </div>

        <div className="modal-actions" style={{ justifyContent: 'flex-start' }}>
          <button className="btn btn-primary" onClick={copy}>
            {copied ? '✓ Kopirano — zalijepite u Excel' : '📋 Kopiraj tabelu'}
          </button>
          <button className="btn btn-secondary" onClick={download}>⬇ Preuzmi {filename}</button>
        </div>

        <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Ako se fajl ne preuzme automatski: kliknite <strong>Kopiraj tabelu</strong>, otvorite Excel
          i zalijepite (Ctrl+V) — kolone će se uredno rasporediti.
        </p>

        <div className="table-wrap" style={{ maxHeight: '45vh', overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>{head.map((h) => <th key={h.key}>{h.label}</th>)}</tr>
            </thead>
            <tbody>
              {preview.map((r, i) => (
                <tr key={i}>{head.map((h) => <td key={h.key}>{String(r[h.key] ?? '')}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > preview.length && (
          <p className="muted" style={{ margin: 0 }}>Prikazano prvih {preview.length} od {rows.length} redova — cijela tabela se kopira/preuzima.</p>
        )}

        <textarea id="csv-export-text" readOnly value={csv} style={{ position: 'absolute', left: -9999, top: 0 }} aria-hidden="true" />
      </div>
    </div>
  );
}
