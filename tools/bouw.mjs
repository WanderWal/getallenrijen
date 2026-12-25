// Builds gegevens.js:  node tools/bouw.mjs covers.json pak.txt
// covers.json = { "N,X": { low, b: rows } } taken from the La Jolla Coverings Repository (zenodo.org/records/10779737, CC-BY-4.0)
// pak.txt     = output of tools/pakking.cpp (lists without a repeated pair, plus proven upper bounds)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { Kern: K } = createRequire(import.meta.url)('../kern.js');
// gereedschap.json: per perfect list the turning circles that make it (c circles, b ball in the middle, s begin rows) and, per "X,c,b", the numbers proven impossible.
const gereedschap = JSON.parse(fs.readFileSync(new URL('gereedschap.json', import.meta.url), 'utf8'));
const [coversPad, pakPad] = process.argv.slice(2);
if (!pakPad) throw new Error('usage: node tools/bouw.mjs covers.json pak.txt');
const sorteer = b => b.map(r => [...r].sort((a, c) => a - c)).sort((a, c) => { for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) return a[i] - c[i]; return 0; });

const pak = new Map(), regels = fs.readFileSync(pakPad, 'utf8').trim().split('\n').map(r => r.trim().split(' ').map(Number));
for (let i = 0; i < regels.length;) { const [N, X, hoog, n] = regels[i]; pak.set(`${N},${X}`, { hoog, b: regels.slice(i + 1, i + 1 + n) }); i += n + 1; }

// Perfect lists proven impossible that the table still leaves open: 36,6 (Tarry 1900), 46,6 (Houghten, Thiel, Janssen, Lam 2001).
const BESTAAT_NIET = new Set(['36,6', '46,6']);
const covers = JSON.parse(fs.readFileSync(coversPad, 'utf8')), data = {}, zonder = [];
for (let X = K.X_MIN; X <= K.X_MAX; X++) for (let N = X + 1; N <= K.N_MAX; N++) {
  const sleutel = `${N},${X}`, c = covers[sleutel], p = pak.get(sleutel);
  if (c.b.length * X * (X - 1) === N * (N - 1)) {
    const start = gereedschap.lijsten[sleutel];
    if (!start) zonder.push(sleutel);
    data[sleutel] = start ? { start } : { dek: K.codeer(sorteer(c.b)) };
  } else {
    const niet = BESTAAT_NIET.has(sleutel), precies = N * (N - 1) / (X * (X - 1));
    data[sleutel] = { laag: niet ? Math.max(c.low, precies + 1) : c.low, dek: K.codeer(sorteer(c.b)), hoog: niet ? Math.min(p.hoog, precies - 1) : p.hoog, pak: K.codeer(sorteer(p.b)) };
  }
}
data.nee = gereedschap.nee;
fs.writeFileSync(new URL('../gegevens.js', import.meta.url), `// Made by tools/bouw.mjs. "dek" lists and minimums: La Jolla Coverings Repository, Daniel M. Gordon, CC-BY-4.0.\n(typeof window === 'undefined' ? module.exports : window).GEGEVENS = ${JSON.stringify(data)};\n`);
console.log('combinations', Object.keys(data).length, 'with start rows', Object.values(data).filter(d => d.start).length, 'perfect without a circle:', zonder.join(' ') || 'none');
