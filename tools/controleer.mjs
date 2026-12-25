// Checks every list in gegevens.js number by number:  node tools/controleer.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), { Kern: K } = req('../kern.js'), { GEGEVENS: G } = req('../gegevens.js');
function fout(l, rijen) {
  const { N, X } = l, telling = new Uint16Array(10000);
  for (const r of rijen) {
    if (r.length !== X || new Set(r).size !== X || r.some(n => !Number.isInteger(n) || n < 1 || n > N)) return 'bad row ' + r;
    for (const a of r) for (const b of r) if (a < b) telling[a * 100 + b]++;
  }
  if (rijen.length !== l.aantal) return 'row count';
  for (let a = 1; a <= N; a++) for (let b = a + 1; b <= N; b++) {
    const t = telling[a * 100 + b];
    if ((l.soort === 'dek' || l.perfect) && !t) return `pair ${a},${b} missing`;
    if ((l.soort === 'pak' || l.perfect) && t > 1) return `pair ${a},${b} double`;
  }
  const s = l.soort === 'dek' ? Math.ceil(N * Math.ceil((N - 1) / (X - 1)) / X) : Math.floor(N * Math.floor((N - 1) / (X - 1)) / X);
  if (l.soort === 'dek' ? l.grens < s || l.aantal < l.grens : l.grens > s || l.aantal > l.grens) return 'bound';
  const u = K.uitleg(l), t = u.slot + K.korteUitleg(l) + u.stappen.map(x => x.tekst + x.som).join('');
  if (/NaN|undefined|null|Infinity/.test(t)) return 'text ' + t;
  return '';
}
let n = 0, rijen = 0, bewezen = 0, fouten = 0;
for (let X = K.X_MIN; X <= K.X_MAX; X++) for (let N = X + 1; N <= K.N_MAX; N++) for (const soort of ['dek', 'pak']) {
  const l = K.lijst(G, N, X, soort), r = l.rijen(), f = fout(l, r);
  if (f) { fouten++; console.error(`FAIL ${N},${X} ${soort}: ${f}`); }
  n++; rijen += r.length; bewezen += l.bewezen;
}
// Every turning circle must give a perfect list, and may not contradict the "impossible" table.
let stukken = 0;
for (let X = K.X_MIN; X <= K.X_MAX; X++) for (let N = X + 1; N <= K.N_MAX; N++) {
  const alle = K.lijst(G, N, X, 'dek');
  if (alle.perfect !== alle.gereedschap.length > 0) { fouten++; console.error(`FAIL ${N},${X}: perfect without circle`); }
  for (const g of alle.gereedschap) {
    const l = K.lijst(G, N, X, 'dek', K.soortGereedschap(g)), f = l.gekozen !== g ? 'wrong circle' : fout(l, l.rijen());
    if (f || (G.nee[`${X},${g.c},${g.b}`] || []).includes(N)) { fouten++; console.error(`FAIL circle ${N},${X} ${g.c},${g.b}: ${f || 'listed as impossible'}`); }
    if (g.c === 1 && K.afstanden(N, g).length !== Math.floor((N - g.b) / 2)) { fouten++; console.error(`FAIL distances ${N},${X}`); }
    stukken++;
  }
}
for (const soort of ['dek', 'pak']) { // a changed number must be noticed
  const l = K.lijst(G, 31, 6, soort), r = l.rijen(); r[0][5] = r[0][5] % 31 + 1;
  if (!fout(l, r)) { fouten++; console.error('FAIL checker misses a changed number'); }
}
const versie = crypto.createHash('sha256').update(['index.html', 'stijl.css', 'kern.js', 'gegevens.js', 'app.js', 'manifest.webmanifest'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\0')).digest('hex').slice(0, 12);
const swPad = new URL('../sw.js', import.meta.url), sw = fs.readFileSync(swPad, 'utf8'), nieuw = sw.replace(/VERSIE = '[^']*'/, `VERSIE = '${versie}'`);
if (nieuw !== sw) { fs.writeFileSync(swPad, nieuw); console.log('sw.js version →', versie); }
console.log(`${n} lists, ${rijen} rows, ${bewezen} proven best, ${stukken} circles, ${fouten} errors`);
process.exit(fouten ? 1 : 0);
