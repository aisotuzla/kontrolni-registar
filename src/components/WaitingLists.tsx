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
        <a className="btn btn-ghost" href="/evidencija-pacijenata-obrazac.pdf" target="_blank" rel="noreferrer">
          📄 Prazan obrazac za ručnu evidenciju
        </a>
      </div>

      <p className="muted">
        Službene PDF liste čekanja iz javnog foldera (public/). Kliknite na listu da je otvorite ili sačuvate.
        Nove PDF datoteke prevucite u folder <code>public/</code> — pojaviće se ovdje (nakon restarta aplikacije).
      </p>

      {!manifest && <div className="empty">Učitavanje listi…</div>}

      <div className="pdf-grid">
        {filtered.map((f) => (
          <a key={f} className="card pdf-card" href={`/${encodeURIComponent(f)}`} target="_blank" rel="noreferrer">
            <span className="pdf-icon">📄</span>
            <span className="pdf-name">{prettyName(f)}</span>
            <small className="muted">{f}</small>
          </a>
        ))}
      </div>

      {manifest && filtered.length === 0 && (
        <div className="empty">{search ? 'Nema listi po zadatoj pretrazi.' : 'Folder public/ ne sadrži PDF liste.'}</div>
      )}
    </div>
  );
}
