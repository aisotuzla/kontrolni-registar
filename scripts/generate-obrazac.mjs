/**
 * Generiše prazan službeni obrazac (PDF) u public/ — za ručno vođenje evidencije
 * kada računar nije dostupan. Pokretanje: npm run obrazac
 * (Tekst je bez dijakritika jer standardni PDF fontovi ne podržavaju č/ć/đ.)
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const outPath = path.join(outDir, 'evidencija-pacijenata-obrazac.pdf');

const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

doc.setFontSize(16);
doc.text('EVIDENCIJA POZVANIH PACIJENATA ZA KONTROLNI PREGLED', 148, 16, { align: 'center' });
doc.setFontSize(11);
doc.text('Dom Zdravlja Tuzla / UKC Gradina Tuzla', 148, 23, { align: 'center' });
doc.setFontSize(10);
doc.text('Datum: ____________________     Specijalizacija: ____________________     Sestra: ____________________', 148, 30, { align: 'center' });

autoTable(doc, {
  startY: 36,
  head: [['R.br', 'Ime i prezime', 'Telefon', 'Ustanova', 'Specijalizacija', 'Doktor', 'Datum i vrijeme poziva', 'Status', 'Napomena']],
  body: Array.from({ length: 24 }, (_, i) => [String(i + 1), '', '', '', '', '', '', '', '']),
  styles: { fontSize: 9, cellPadding: 2.5, minCellHeight: 8 },
  headStyles: { fillColor: [31, 122, 140], textColor: 255, fontSize: 8.5 },
  columnStyles: { 0: { cellWidth: 12 } },
  margin: { left: 10, right: 10 },
});

doc.setFontSize(8);
doc.setTextColor(120);
doc.text('Statusi: 1 = Na cekanju, 2 = Pozvan - nije se javio, 3 = Pozvan vise puta, 4 = Zakazan termin, 5 = Ne moze doci, 6 = Pregled obavljen', 10, 200);

doc.save(outPath);
console.log('Generisano:', outPath);
