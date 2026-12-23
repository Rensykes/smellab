/** Controlla che ogni link interno del sito generato porti a una pagina, un file e una sezione che esistono. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const base = (process.env.SITE_BASE || '').replace(/\/$/, '');
const pages = readdirSync(DIST, { recursive: true }).filter((file) => file.endsWith('.html'));
const idsOf = (file) =>
  new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));

const problems = [];
let checked = 0;
for (const page of pages) {
  const html = readFileSync(join(DIST, page), 'utf8');
  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(target)) continue;
    checked++;
    const [path, section] = target.split('#');
    if (path && !path.startsWith(`${base}/`)) {
      problems.push(`${page}: "${target}" non comincia con "${base}/"`);
      continue;
    }
    let file = path ? join(DIST, path.slice(base.length)) : join(DIST, page);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) problems.push(`${page}: "${target}" non esiste`);
    else if (section && !idsOf(file).has(section)) problems.push(`${page}: manca la sezione "${target}"`);
  }
}

console.log(`${pages.length} pagine, ${checked} link interni controllati`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
