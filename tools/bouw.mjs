// Builds gegevens.js:  node tools/bouw.mjs covers.json pak.txt [--zoek]
// --zoek also searches (5 s per case) for shift forms missing from startrijen.json.
// covers.json = { "N,X": { low, b: rows } } taken from the La Jolla Coverings Repository (zenodo.org/records/10779737, CC-BY-4.0)
// pak.txt     = output of tools/pakking.cpp (lists without a repeated pair, plus proven upper bounds)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { Kern: K } = createRequire(import.meta.url)('../kern.js');
const bekend = JSON.parse(fs.readFileSync(new URL('startrijen.json', import.meta.url), 'utf8')), zoekStart = process.argv.includes('--zoek');
const [coversPad, pakPad] = process.argv.slice(2);
if (!pakPad) throw new Error('usage: node tools/bouw.mjs covers.json pak.txt');
const sorteer = b => b.map(r => [...r].sort((a, c) => a - c)).sort((a, c) => { for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) return a[i] - c[i]; return 0; });

const pak = new Map(), regels = fs.readFileSync(pakPad, 'utf8').trim().split('\n').map(r => r.trim().split(' ').map(Number));
for (let i = 0; i < regels.length;) { const [N, X, hoog, n] = regels[i]; pak.set(`${N},${X}`, { hoog, b: regels.slice(i + 1, i + 1 + n) }); i += n + 1; }

// Start rows that give the whole perfect list by shifting every number one place at a time.
function startrijen(N, X, ms) {
  const kort = N % (X * (X - 1)) === X; if (N % (X * (X - 1)) !== 1 && !kort) return null;
  const eind = Date.now() + ms, vrij = new Uint8Array(N), uit = [];
  const schud = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  let stappen = 0;
  const zoek = blok => {
    if (++stappen > 200000) return false;
    if (!blok) { let d = N >> 1; while (d && !vrij[d]) d--; if (!d) return true; vrij[d] = vrij[N - d] = 0; if (zoek([0, d])) return true; vrij[d] = vrij[N - d] = 1; return false; }
    if (blok.length === X) { uit.push(blok); if (zoek(null)) return true; uit.pop(); return false; }
    for (const y of schud([...Array(N).keys()])) {
      const gezet = []; let ok = true;
      for (const z of blok) { const d = (y - z + N) % N; if (!vrij[d]) { ok = false; break; } vrij[d] = vrij[N - d] = 0; gezet.push(d); }
      if (ok && zoek([...blok, y])) return true;
      for (const d of gezet) vrij[d] = vrij[N - d] = 1;
      if (stappen > 200000) return false;
    }
    return false;
  };
  while (Date.now() < eind) {
    vrij.fill(1); vrij[0] = 0; uit.length = 0; stappen = 0;
    if (kort) for (let i = 1; i < X; i++) vrij[i * N / X] = 0;
    if (zoek(null)) {
      const s = uit.map(b => ({ rij: b.map(x => x + 1).sort((a, c) => a - c), stappen: N }));
      if (kort) s.push({ rij: Array.from({ length: X }, (_, i) => i * N / X + 1), stappen: N / X });
      return s;
    }
  }
  return null;
}

// Perfect lists proven impossible that the table still leaves open: 36,6 (Tarry 1900), 46,6 (Houghten, Thiel, Janssen, Lam 2001).
const BESTAAT_NIET = new Set(['36,6', '46,6']);
const covers = JSON.parse(fs.readFileSync(coversPad, 'utf8')), data = {}, zonder = [];
for (let X = K.X_MIN; X <= K.X_MAX; X++) for (let N = X + 1; N <= K.N_MAX; N++) {
  const sleutel = `${N},${X}`, c = covers[sleutel], p = pak.get(sleutel);
  if (c.b.length * X * (X - 1) === N * (N - 1)) {
    const start = bekend[sleutel] || (zoekStart ? startrijen(N, X, 5000) : null);
    if (!start && [1, X].includes(N % (X * (X - 1)))) zonder.push(sleutel);
    data[sleutel] = start ? { start } : { dek: K.codeer(sorteer(c.b)) };
  } else {
    const niet = BESTAAT_NIET.has(sleutel), precies = N * (N - 1) / (X * (X - 1));
    data[sleutel] = { laag: niet ? Math.max(c.low, precies + 1) : c.low, dek: K.codeer(sorteer(c.b)), hoog: niet ? Math.min(p.hoog, precies - 1) : p.hoog, pak: K.codeer(sorteer(p.b)) };
  }
}
fs.writeFileSync(new URL('../gegevens.js', import.meta.url), `// Made by tools/bouw.mjs. "dek" lists and minimums: La Jolla Coverings Repository, Daniel M. Gordon, CC-BY-4.0.\n(typeof window === 'undefined' ? module.exports : window).GEGEVENS = ${JSON.stringify(data)};\n`);
console.log('combinations', Object.keys(data).length, 'with start rows', Object.values(data).filter(d => d.start).length, 'perfect, no shift form found:', zonder.join(' ') || 'none');
