# Evidencija poziva pacijenata — Dom Zdravlja Tuzla & UKC Gradina Tuzla

Web aplikacija koja zamjenjuje ručni upis pacijenata na papir za poziv na kontrolni pregled.
Izrađena sa React + TypeScript + Vite.

## Trenutna verzija — TEST, bez Firebase-a

Za testiranje je privremeno izbačen Firebase i Google prijava:

- **Prijava**: na startnom ekranu upišete ime i izaberete ulogu (Medicinska sestra / Doktor / Nadređeni) — bez lozinke.
- **Podaci**: čuvaju se lokalno u pregledniku (localStorage) i preživljavaju osvježavanje stranice. Ubačeni su **demo podaci** (4 doktora, 3 pacijenta, blokade i termin) da se svi ekrani odmah vide.
- Administrator može u tabu "Osoblje" kliknuti **"↺ Reset na demo podatke"** za vraćanje na početno stanje.
- Firebase konfiguracija (`.env`, `src/firebase.ts`, pravila) je uklonjena; sigurnosna pravila za kasnije vraćanje na Firebase su sačuvana u [`firestore.rules`](./firestore.rules).

**Pokretanje:**

```bash
npm install
npm run dev      # otvara se na http://localhost:5173
```

Ako je dev server već pokrenut, samo osvježite stranicu u pregledniku.

## Funkcionalnosti

- **Glavni ekran sestre**: veliko pretraživanje, dugme "Upiši pacijenta", lista grupisana po specijalizacijama (sa brojem pacijenata) ili jedna tabela; filteri po ustanovi, specijalizaciji, uputnici i statusu.
- **Upis pacijenta**: ime i prezime, telefon (klik za poziv + kopiranje), JMBG/karton, ustanova (DZ Tuzla / UKC Gradina), specijalizacija (+ unos druge), uputnica (potrebna? izdata?) i organizaciona napomena.
- **Statusi poziva** sa vremenom promjene, historijom i brojačem pokušaja: Na čekanju → Pozvan — nije se javio → Pozvan više puta → Zakazan termin → Ne može doći (razlog + ponovno zakazivanje) → Pregled obavljen → Arhiviran.
- **Doktori i raspored**: radni dani, radno vrijeme, trajanje termina, ordinacija; ručne blokade (vizita, sala, pauza, odsustvo) i JSON uvoz iz BIS/IZIS.
- **Zakazivanje**: samo slobodni slotovi se nude; zauzeti (termini, blokovi, neradni dani) su zaključani i preklapanje je blokirano.
- **Analitika**: opterećenost po doktoru (danas/period/sedmica/mjesec/ukupno), slobodni slotovi, filteri "Ima slobodnih termina" vs "Popunjen raspored".
- **Arhiva**: pretraga + izvoz u CSV/Excel i PDF.
- **PDF liste**:
  - dugme **"🖨 PDF lista"** na evidenciji i arhivi — štampa trenutno filtrirane liste u PDF (preko štamparskog dijaloga, podržava č/ć/đ/š/ž);
  - tab **"📄 Liste čekanja (PDF)"** — prikazuje sve PDF datoteke iz foldera [`public/`](./public) (GAK, klinike, holter, ergo-test…) i otvara ih klikom;
  - prazan službeni obrazac [`public/evidencija-pacijenata-obrazac.pdf`](./public/evidencija-pacijenata-obrazac.pdf) za ručnu evidenciju (regeneriše se sa `npm run obrazac`).
- **Uloge**: sestra / doktor / admin, menjanje uloga u tabu "Osoblje".

### Dodavanje novih PDF listi

Prevucite novu PDF datoteku u folder `public/` i pokrenite `npm run manifest` (ili restartujte dev server) — lista se automatski pojavljuje u tabu "Liste čekanja".

## Povratak na Firebase (kasnije, za produkciju)

Struktura podataka je ista kao Firestore varijanta: kolekcije `patients`, `doctors`, `busyBlocks`, `appointments`, `staff` (+ `slotLocks` protiv preklapanja termina). Lokalni sloj je u `src/data/store.ts`, a servisi u `src/services/` imaju iste funkcije kao Firestore verzija — zamjena se radi bez izmjena komponenti. Sigurnosna pravila su u `firestore.rules`.

## Struktura

```
src/
  data/store.ts        — lokalna baza (localStorage) + demo podaci
  services/            — pacijenti, doktori, blokovi, termini, osoblje
  components/          — ekrani (evidencija, doktori, analitika, arhiva, liste, osoblje)
  slots.ts             — računanje slobodnih/zauzetih termina
  utils/               — CSV i PDF izvoz
scripts/
  generate-obrazac.mjs — prazan PDF obrazac u public/
  generate-manifest.mjs— spisak PDF listi za tab "Liste čekanja"
```
