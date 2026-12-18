import { useEffect, useMemo, useState } from 'react';

interface Manifest { generated: string; files: string[] }

/** Prettifikuje naziv datoteke u čitljiv naslov. */
function prettyName(file: string): string {
  return file
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function WaitingLists() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<string | null>(null);

  useEffect(() => {
    fetch('/liste-manifest.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Manifest nije pronađen'))))
      .then(setManifest)
      .catch(() => setError('Nije moguće učitati spisak PDF listi. Pokrenite npm run manifest i osvježite stranicu.'));
  }, []);

  const filtered = useMemo(() => {
    if (!manifest) return [];
    const q = search.trim().toLowerCase();
    return manifest.files.filter((f) => !q || f.toLowerCase().includes(q));
  }, [manifest, search]);

  if (error) {
    return <div className="page"><div className="empty">{error}</div></div>;
  }

  return (
    <div className="page">
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="🔍 Pretraži liste (npr. ortopedija, decembar…)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-ghost" onClick={() => setViewing('evidencija-pacijenata-obrazac.pdf')}>
          📄 Prazan obrazac za ručnu evidenciju
        </button>
      </div>

      <p className="muted">
        Službene PDF liste — kliknite na listu i <strong>otvoriće se unutar aplikacije</strong>.
        Iz pregleda je možete i preuzeti na računar.
      </p>

      {!manifest && <div className="empty">Učitavanje listi…</div>}

      <div className="pdf-grid">
        {filtered.map((f) => (
          <button key={f} className="card pdf-card" onClick={() => setViewing(f)}>
            <span className="pdf-icon">📄</span>
            <span className="pdf-name">{prettyName(f)}</span>
            <small className="muted">{f}</small>
          </button>
        ))}
      </div>

      {manifest && filtered.length === 0 && (
        <div className="empty">{search ? 'Nema listi po zadatoj pretrazi.' : 'Folder public/ ne sadrži PDF liste.'}</div>
      )}

      {viewing && (
        <div className="modal-backdrop" onClick={() => setViewing(null)}>
          <div className="modal pdf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <h3>{prettyName(viewing)}</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <a className="btn btn-secondary" href={`/${encodeURIComponent(viewing)}`} download={viewing}>
                  ⬇ Preuzmi na računar
                </a>
                <button className="btn btn-ghost" onClick={() => setViewing(null)}>✕ Zatvori</button>
              </div>
            </div>
            <iframe
              className="pdf-frame"
              src={`/${encodeURIComponent(viewing)}#toolbar=1&view=FitH`}
              title={viewing}
            />
            <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Ako se dokument ne prikaže gore, kliknite <strong>Preuzmi na računar</strong> — fajl će se
              sačuvati u folder Downloads i otvara se dvostrukim klikom.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
