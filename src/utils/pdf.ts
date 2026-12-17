/**
 * Izvoz tabele u PDF preko štamparskog dijaloga preglednika ("Sačuvaj kao PDF").
 * Ovaj pristup podržava bosanska slova (č, ć, đ, š, ž) i daje uredan A4 izgled.
 */

export interface PdfTable {
  title: string;
  subtitle?: string;
  head: string[];
  rows: string[][];
}

export function printTablePdf({ title, subtitle, head, rows }: PdfTable): void {
  const w = window.open('', '_blank', 'width=1000,height=700');
  if (!w) {
    alert('Preglednik je blokirao otvaranje prozora. Dozvolite iskačuće prozore za ovu stranicu.');
    return;
  }

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stamp = new Date().toLocaleString('bs-BA');

  w.document.write(`<!doctype html>
<html lang="bs"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1e3448; font-size: 12px; }
  h1 { font-size: 18px; margin: 0 0 2px; }
  .sub { color: #5d7285; margin: 0 0 4px; }
  .stamp { color: #5d7285; font-size: 11px; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #e0f2f4; color: #155e6e; text-align: left; padding: 6px 8px; border: 1px solid #d9e4ee; font-size: 11px; text-transform: uppercase; }
  td { padding: 5px 8px; border: 1px solid #d9e4ee; }
  tr:nth-child(even) td { background: #f7fafc; }
  @media print { .no-print { display: none; } }
</style></head><body>
<h1>${esc(title)}</h1>
${subtitle ? `<p class="sub">${esc(subtitle)}</p>` : ''}
<p class="stamp">Štampano: ${esc(stamp)} · Evidencija poziva pacijenata — Dom Zdravlja Tuzla &amp; UKC Gradina Tuzla</p>
<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="no-print" style="margin-top:14px">
  <button onclick="window.print()" style="padding:10px 22px;font-size:15px;cursor:pointer;background:#1f7a8c;color:#fff;border:none;border-radius:8px">
    🖨 Sačuvaj kao PDF / Štampaj
  </button>
</p>
<script>window.onload = function() { window.focus(); }</script>
</body></html>`);
  w.document.close();
}
