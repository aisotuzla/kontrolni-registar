/**
 * Skenira public/ folder i piše manifest svih PDF listi koje aplikacija prikazuje
 * u tabu "Liste čekanja". Pokreće se automatski prije dev/build (predev/prebuild).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pubDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const files = fs.readdirSync(pubDir)
  .filter((f) => f.toLowerCase().endsWith('.pdf') && f !== 'evidencija-pacijenata-obrazac.pdf')
  .sort();

fs.writeFileSync(
  path.join(pubDir, 'liste-manifest.json'),
  JSON.stringify({ generated: new Date().toISOString(), files }, null, 2),
);
console.log(`Manifest: ${files.length} PDF listi u public/`);
