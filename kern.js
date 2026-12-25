// Rekenkern: alleen berekeningen, geen scherm. Werkt in de browser (window.Kern) en in Node.
(function (doel) {
  'use strict';
  var N_MAX = 99, X_MIN = 3, X_MAX = 10;
  // 99 tekens: getal n staat als TEKENS[n - 1] in gegevens.js.
  var TEKENS = '';
  for (var c = 35; c <= 126; c++) if (c !== 92) TEKENS += String.fromCharCode(c);
  TEKENS += '¡¢£¤¥¦§¨';
  var WAARDE = new Map();
  for (var t = 0; t < TEKENS.length; t++) WAARDE.set(TEKENS[t], t + 1);

  function codeer(rijen) { return rijen.map(function (r) { return r.map(function (n) { return TEKENS[n - 1]; }).join(''); }).join(''); }
  function decodeer(tekst, X) {
    var uit = [];
    for (var i = 0; i < tekst.length; i += X) {
      var rij = [];
      for (var j = 0; j < X; j++) rij.push(WAARDE.get(tekst[i + j]));
      uit.push(rij);
    }
    return uit;
  }
  function getal(n) {
    if (Math.abs(n) >= 1e15) return n.toExponential(6).replace('.', ',').replace(/e\+?(-?\d+)/, ' × 10^$1').replace('-', '−');
    return n.toLocaleString('nl-NL', { maximumFractionDigits: 10 }).replace(/^-/, '−');
  }
  function kort(n) { return n.toLocaleString('nl-NL', { maximumFractionDigits: 2 }); }
  function paren(n) { return n * (n - 1) / 2; }

  // ---------- Rijen en paren ----------
  function somVoor(N, X, soort) {
    var rond = soort === 'dek' ? Math.ceil : Math.floor, deel = (N - 1) / (X - 1), keer = rond(deel), plekken = N * keer;
    return { deel: deel, keer: keer, plekken: plekken, deelRijen: plekken / X, rijen: rond(plekken / X) };
  }
  // Gereedschap g = { c: aantal cirkels, b: 1 als er een bal in het midden ligt, s: beginrijen }.
  // Elke cirkel heeft m = (N - b) / c plekken: 1..m, m+1..2m, ... De bal in het midden is N.
  function plekken(N, g) { return (N - g.b) / g.c; }
  function draai(n, d, N, g) { var m = plekken(N, g); return n > m * g.c ? n : Math.floor((n - 1) / m) * m + ((n - 1) % m + d) % m + 1; }
  function opVolgorde(r) { return r.slice().sort(function (a, b) { return a - b; }); }
  // Na hoeveel plekken staat een beginrij weer op dezelfde getallen?
  function stappen(rij, N, g) { var m = plekken(N, g), t = opVolgorde(rij).join(), d = 1; while (d < m && opVolgorde(rij.map(function (n) { return draai(n, d, N, g); })).join() !== t) d++; return d; }
  function draaiRijen(N, g) {
    var uit = [];
    g.s.forEach(function (rij) { for (var d = 0, st = stappen(rij, N, g); d < st; d++) uit.push(opVolgorde(rij.map(function (n) { return draai(n, d, N, g); }))); });
    return uit;
  }
  function soortGereedschap(g) { return g.c + ',' + g.b; }
  function naamGereedschap(c, b) { return ['', 'één cirkel', 'twee cirkels', 'drie cirkels', 'vier cirkels', 'vijf cirkels'][c] + (b ? ' met een bal in het midden' : ''); }
  // Afstanden op één cirkel: bij elke afstand het eerste paar uit de beginrijen dat die afstand heeft.
  function afstanden(N, g) {
    var m = plekken(N, g), uit = [];
    g.s.forEach(function (rij, i) { for (var a = 0; a < rij.length; a++) for (var b = a + 1; b < rij.length; b++) if (rij[a] <= m && rij[b] <= m) { var d = Math.abs(rij[a] - rij[b]); d = Math.min(d, m - d); if (!uit[d]) uit[d] = { afstand: d, a: rij[a], b: rij[b], begin: i }; } });
    return uit.filter(Boolean);
  }
  // Voor elk aantal waarbij de delingen uitkomen: lukt het met dit soort gereedschap? 'ja', 'nee' (bewezen) of 'open'.
  function ookVoor(data, X, c, b) {
    var uit = [], q = X * (X - 1), nee = data.nee[X + ',' + c + ',' + b] || [];
    for (var N = X + 1; N <= N_MAX; N++) {
      if (!pastDeSom(N, X)) continue;
      var l = lijst(data, N, X, 'dek'), kan = l.gereedschap.some(function (g) { return g.c === c && g.b === b; }), m = (N - b) / c, r = { N: N, oordeel: 'nee', bestaat: l.perfect, anders: l.gereedschap[0] || null };
      if (kan) r.oordeel = 'ja';
      else if (!l.perfect && l.grens > N * (N - 1) / q) r.reden = 'lijst';
      else if (!Number.isInteger(m)) r.reden = 'verdelen';
      else if (nee.indexOf(N) >= 0) r.reden = 'nagerekend';
      else if (c === 1 && (b ? (N - X) % q !== 0 && !((N - 1) % X === 0 && (N - 2 * X + 1) % q === 0) : N % q !== 1 && N % q !== X)) r.reden = 'afstanden';
      else r.oordeel = 'open';
      uit.push(r);
    }
    return uit;
  }
  // Alles wat de app over een combinatie weet. soort: 'dek' = elk paar komt voor, 'pak' = geen paar dubbel.
  // gereed: 'cirkels,bal' kiest een van de gereedschappen; anders het eenvoudigste.
  function lijst(data, N, X, soort, gereed) {
    var g = data[N + ',' + X], stukken = g.start || [], g1 = stukken.filter(function (x) { return soortGereedschap(x) === gereed; })[0] || stukken[0] || null, precies = N * (N - 1) / (X * (X - 1));
    var aantalDek = g.start ? precies : g.dek.length / X, perfect = aantalDek === precies;
    var aantal = soort === 'dek' || perfect ? aantalDek : g.pak.length / X;
    return {
      N: N, X: X, soort: soort, perfect: perfect, aantal: aantal,
      grens: perfect ? precies : soort === 'dek' ? g.laag : g.hoog,
      bewezen: perfect || aantal === (soort === 'dek' ? g.laag : g.hoog),
      gereedschap: stukken, gekozen: g1,
      rijen: function () { return g1 ? draaiRijen(N, g1) : decodeer(perfect || soort === 'dek' ? g.dek : g.pak, X); }
    };
  }
  function pastDeSom(N, X) { return (N - 1) % (X - 1) === 0 && N * (N - 1) % (X * (X - 1)) === 0; }
  function perfecteAantallen(data, X) {
    var uit = { ja: [], nee: [], onbekend: [] };
    for (var N = X + 1; N <= N_MAX; N++) {
      if (!pastDeSom(N, X)) continue;
      var l = lijst(data, N, X, 'dek');
      uit[l.perfect ? 'ja' : l.grens > N * (N - 1) / (X * (X - 1)) ? 'nee' : 'onbekend'].push(N);
    }
    return uit;
  }
  // Tussen de beste lijst en de bewezen grens: '56, 57 of 58' of '330 tot en met 335'.
  function tussen(van, tot) {
    if (tot - van > 3) return getal(van) + ' tot en met ' + getal(tot);
    var r = []; for (var i = van; i <= tot; i++) r.push(getal(i));
    return r.length < 2 ? r[0] : r.slice(0, -1).join(', ') + ' of ' + r[r.length - 1];
  }
  // Is nog niet bekend of een lijst met elk paar precies 1 keer bestaat?
  function preciesOnbekend(l) { return !l.perfect && pastDeSom(l.N, l.X) && l.grens === l.N * (l.N - 1) / (l.X * (l.X - 1)); }
  function uitleg(l) {
    var N = l.N, X = l.X, dek = l.soort === 'dek', s = somVoor(N, X, l.soort), st = [], heelKeer = Number.isInteger(s.deel), heelRij = Number.isInteger(s.deelRijen);
    st.push({ tekst: (dek ? 'Getal 1 moet minstens 1 keer samen staan met elk ander getal.' : 'Getal 1 kan samen staan met elk ander getal, maar niet vaker dan 1 keer.') + ' Hoeveel andere getallen zijn er?', som: N + ' − 1 = ' + (N - 1) });
    st.push({ tekst: 'In elke rij staan naast getal 1 nog ' + (X - 1) + ' andere getallen. ' + (heelKeer ? 'Getal 1 staat dus in ' + (l.perfect ? '' : dek ? 'minstens ' : 'hooguit ') + s.keer + (s.keer === 1 ? ' rij.' : ' rijen.')
      : dek ? 'Met ' + (s.keer - 1) + (s.keer === 2 ? ' rij' : ' rijen') + ' ontmoet getal 1 maar ' + (s.keer - 1) * (X - 1) + ' getallen. Dat is te weinig, dus het moeten ' + s.keer + ' rijen zijn.'
      : 'Voor ' + (s.keer + 1) + ' rijen zijn ' + (s.keer + 1) * (X - 1) + ' andere getallen nodig. Zoveel zijn er niet, dus getal 1 past in hooguit ' + s.keer + (s.keer === 1 ? ' rij.' : ' rijen.')),
      som: (N - 1) + ' ÷ ' + (X - 1) + ' = ' + kort(s.deel) + (heelKeer ? '' : ' → ' + s.keer) });
    st.push({ tekst: 'Dit geldt voor alle ' + N + ' getallen, niet alleen voor getal 1. Samen hebben ze ' + (l.perfect ? '' : dek ? 'minstens ' : 'hooguit ') + 'zoveel plekken:', som: N + ' × ' + s.keer + ' = ' + getal(s.plekken) + ' plekken' });
    st.push({ tekst: 'In één rij zijn ' + X + ' plekken.' + (heelRij ? ' Zoveel rijen zijn dat:' : ' Een halve rij bestaat niet, dus we ronden af naar ' + (dek ? 'boven.' : 'beneden.')),
      som: getal(s.plekken) + ' ÷ ' + X + ' = ' + kort(s.deelRijen) + (heelRij ? (s.rijen === 1 ? ' rij' : ' rijen') : ' → ' + getal(s.rijen) + (s.rijen === 1 ? ' rij' : ' rijen')) });
    var slot;
    if (l.perfect) slot = 'Het past precies. Elk paar staat precies 1 keer in de lijst. Met minder rijen kan het niet.';
    else if (dek) {
      if (l.grens === s.rijen) slot = 'Er zijn dus minstens ' + getal(s.rijen) + ' rijen nodig.';
      else if (heelKeer && s.rijen * X - s.plekken === 1 && l.grens === s.rijen + 1) slot = 'Maar met ' + s.rijen + ' rijen lukt het net niet. Er is dan 1 plek over, dus één getal staat een keer extra in de lijst. Dat getal komt ' + (X - 1) + ' andere getallen voor de tweede keer tegen. Maar die andere getallen hebben zelf geen plek over voor een tweede keer. Dat kan niet allebei waar zijn. Er zijn dus minstens ' + getal(l.grens) + ' rijen nodig.';
      else slot = 'Volgens deze som zijn er minstens ' + getal(s.rijen) + ' rijen nodig. Maar de som kijkt niet of de getallen ook echt zo in rijen passen. Wiskundigen hebben bewezen dat er minstens ' + getal(l.grens) + ' rijen nodig zijn.';
      slot += l.bewezen ? ' Deze lijst heeft er precies ' + getal(l.aantal) + '. Een kortere lijst bestaat dus niet.' : ' De kortste lijst die bekend is, heeft ' + getal(l.aantal) + ' rijen. Of het ook kan met ' + tussen(l.grens, l.aantal - 1) + ' rijen, was in maart 2024 nog niet bekend.';
    } else {
      var rest = s.plekken % X;
      if (l.grens === s.rijen) slot = s.rijen === 1 ? 'Er past dus maar 1 rij.' : 'Er passen dus hooguit ' + getal(s.rijen) + ' rijen.';
      else if (heelKeer && rest && l.grens === s.rijen - 1) slot = 'Maar ' + s.rijen + ' rijen lukt net niet. Er ' + (rest === 1 ? 'blijft 1 getal' : 'blijven ' + rest + ' getallen') + ' over. Een getal dat overblijft, mist een rij en dus ' + (X - 1) + ' andere getallen. Die andere getallen missen hem dan ook, en blijven dus ook over. Zo blijven er altijd minstens ' + X + ' over, en niet ' + rest + '. ' + (l.grens === 1 ? 'Er past dus maar 1 rij.' : 'Er passen dus hooguit ' + getal(l.grens) + ' rijen.');
      else slot = 'Volgens deze som passen er ' + getal(s.rijen) + ' rijen. Maar de som kijkt niet of de getallen ook echt zo in rijen passen. Er is bewezen dat er hooguit ' + getal(l.grens) + (l.grens === 1 ? ' rij past.' : ' rijen passen.');
      slot += l.bewezen ? ' Deze lijst heeft er precies ' + getal(l.aantal) + '. Een langere lijst bestaat dus niet.' : ' De langste lijst die de computer vond, heeft ' + getal(l.aantal) + ' rijen. Misschien bestaat er een langere.';
    }
    return { stappen: st, slot: slot };
  }
  function korteUitleg(l) {
    var s = somVoor(l.N, l.X, l.soort), dek = l.soort === 'dek', r = ' ' + s.keer + (s.keer === 1 ? ' rij.' : ' rijen.');
    var b = (l.N - 1) + ' ÷ ' + (l.X - 1) + ' = ' + kort(s.deel) + '. Elk getal staat ' + (l.perfect ? 'in' : dek ? 'in minstens' : 'in hooguit') + r;
    if (!l.perfect && l.grens !== s.rijen) b += ' De som geeft ' + getal(s.rijen) + (s.rijen === 1 ? ' rij' : ' rijen') + ', maar bewezen is: ' + (dek ? 'minstens ' : 'hooguit ') + getal(l.grens) + '.';
    return b;
  }
  // Telt per paar hoe vaak het voorkomt.
  function telParen(rijen) {
    var m = new Map();
    rijen.forEach(function (r) {
      for (var i = 0; i < r.length; i++) for (var j = i + 1; j < r.length; j++) {
        var k = Math.min(r[i], r[j]) * 100 + Math.max(r[i], r[j]);
        m.set(k, (m.get(k) || 0) + 1);
      }
    });
    return m;
  }

  // ---------- Rekenen met breuken ----------
  function ggd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var r = a % b; a = b; b = r; } return a; }
  // Een uitkomst is { t, n } (breuk, exact) of { w } (afgerond).
  function breuk(t, n) {
    if (n === 0) throw new Error('Delen door 0 kan niet.');
    if (!Number.isSafeInteger(t) || !Number.isSafeInteger(n)) return rond(t / n);
    if (n < 0) { t = -t; n = -n; }
    var g = ggd(t, n) || 1;
    return { t: t / g + 0, n: n / g };
  }
  function rond(w) { if (!Number.isFinite(w)) throw new Error('Deze uitkomst is te groot.'); return { w: w }; }
  function waarde(a) { return a.n ? a.t / a.n : a.w; }
  function reken(op, a, b) {
    if (op === '÷' && waarde(b) === 0) throw new Error('Delen door 0 kan niet.');
    if (a.n && b.n) {
      if (op === '×') return breuk(a.t * b.t, a.n * b.n);
      if (op === '÷') return breuk(a.t * b.n, a.n * b.t);
      return breuk(a.t * b.n + (op === '+' ? 1 : -1) * b.t * a.n, a.n * b.n);
    }
    var x = waarde(a), y = waarde(b);
    return rond(op === '×' ? x * y : op === '÷' ? x / y : op === '+' ? x + y : x - y);
  }
  function wortel(a) {
    if (waarde(a) < 0) throw new Error('De wortel van een getal onder 0 bestaat hier niet.');
    if (a.n) { var p = Math.round(Math.sqrt(a.t)), q = Math.round(Math.sqrt(a.n)); if (p * p === a.t && q * q === a.n) return breuk(p, q); }
    return rond(Math.sqrt(waarde(a)));
  }
  function bereken(tekst) {
    var s = tekst.replace(/\s/g, '').replace(/\*/g, '×').replace(/[/:]/g, '÷').replace(/-/g, '−').replace(/\./g, ','), i = 0;
    if (!s) throw new Error('Typ eerst een som.');
    function som() { var a = term(); while (s[i] === '+' || s[i] === '−') { var op = s[i++]; a = reken(op, a, term()); } return a; }
    function term() {
      var a = min();
      for (;;) {
        if (s[i] === '×' || s[i] === '÷') { var op = s[i++]; a = reken(op, a, min()); }
        else if (i < s.length && (s[i] === '(' || s[i] === '√' || (/\d/.test(s[i]) && /[)²]/.test(s[i - 1])))) a = reken('×', a, min());
        else return a;
      }
    }
    function min() { if (s[i] === '−') { i++; return reken('−', breuk(0, 1), min()); } return macht(); }
    function macht() { var a = atoom(); while (s[i] === '²') { i++; a = reken('×', a, a); } return a; }
    function atoom() {
      if (s[i] === '√') { i++; return wortel(atoom()); }
      if (s[i] === '(') { i++; var a = som(); if (s[i] !== ')') throw new Error('Er mist nog een haakje: )'); i++; return a; }
      var m = /^(\d+(,\d*)?|,\d+)/.exec(s.slice(i));
      if (!m) throw new Error(i >= s.length ? 'De som is nog niet af.' : 'Bij het teken “' + s[i] + '” klopt de som niet.');
      i += m[0].length;
      var d = m[0].split(','), na = (d[1] || '').length;
      return na > 15 || !Number.isSafeInteger(Number(d.join(''))) ? rond(Number(m[0].replace(',', '.'))) : breuk(Number(d.join('')), Math.pow(10, na));
    }
    var uit = som();
    if (i < s.length) throw new Error('Bij het teken “' + s[i] + '” klopt de som niet.');
    return uit;
  }
  // Staartdeling: cijfers voor de herhaling en de groep die zich herhaalt.
  function staart(t, n) {
    var r = Math.abs(t) % n, gezien = new Map(), cijfers = '';
    while (r && !gezien.has(r) && cijfers.length < 400) { gezien.set(r, cijfers.length); r *= 10; if (!Number.isSafeInteger(r)) return null; cijfers += Math.floor(r / n); r %= n; }
    if (!r) return { vast: cijfers, groep: '' };
    if (!gezien.has(r)) return null;
    var p = gezien.get(r);
    return { vast: cijfers.slice(0, p), groep: cijfers.slice(p) };
  }

  // ---------- Wat zit er achter een getal? ----------
  function ontbind(n) { var f = []; for (var p = 2; p * p <= n; p += p === 2 ? 1 : 2) { var e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); } if (n > 1) f.push([n, 1]); return f; }
  function hoog(n) { return String(n).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
  function isKwadraat(n) { var w = Math.round(Math.sqrt(n)); return w * w === n ? w : 0; }
  function achterGetal(n) {
    var f = [], g = getal;
    function feit(kop, tekst) { f.push({ kop: kop, tekst: tekst }); }
    if (!Number.isSafeInteger(n) || n < 2 || n > 1e12) return f;
    var w = isKwadraat(n), fac = ontbind(n), d = Math.round((1 + Math.sqrt(1 + 8 * n)) / 2);
    if (w) feit('Kwadraat', g(n) + ' = ' + g(w) + ' × ' + g(w) + '. Het is ook de som van de eerste ' + g(w) + ' oneven getallen: ' + (w < 5 ? oneven(w) : '1 + 3 + 5 + … + ' + g(2 * w - 1)) + '.');
    if (d > 2 && d * (d - 1) / 2 === n) feit('Aantal paren', 'Met ' + g(d) + ' getallen kun je precies ' + g(n) + ' paren maken: ' + g(d) + ' × ' + g(d - 1) + ' ÷ 2. Het is ook ' + (d - 1 < 5 ? optel(d - 1) : '1 + 2 + 3 + … + ' + g(d - 1)) + '. Zo’n getal heet een driehoeksgetal.');
    var der = Math.round(Math.cbrt(n)); if (der > 1 && der * der * der === n) feit('Derdemacht', g(n) + ' = ' + der + ' × ' + der + ' × ' + der + '.');
    if (fac.length === 1 && fac[0][0] === 2 && fac[0][1] > 1) feit('Steeds verdubbelen', 'Begin bij 1 en verdubbel ' + fac[0][1] + ' keer.');
    for (var a = 1, b = 2; b <= n; b = a + b, a = b - a) if (b === n && n > 3) feit('Getal van Fibonacci', 'Uit de reeks 1, 1, 2, 3, 5, 8, … waarin elk getal de som is van de twee ervoor: ' + g(b - a) + ' + ' + g(a) + '.');
    for (var h = 2, k = 1; k < n; h++) { k = k * (h - 1); if (k === n && h > 3) feit('Volgordes', 'Je kunt ' + (h - 1) + ' dingen op ' + g(n) + ' manieren op volgorde leggen.'); }
    if (fac.length === 1 && fac[0][1] === 1) feit('Priemgetal', g(n) + ' is alleen deelbaar door 1 en zichzelf.');
    else {
      var som = 0, del = []; if (n <= 1e6) for (var q = 1; q <= n; q++) if (n % q === 0) del.push(q);
      feit('Bouwstenen', g(n) + ' = ' + fac.map(function (x) { return g(x[0]) + (x[1] > 1 ? hoog(x[1]) : ''); }).join(' × ') + '. ' + fac.filter(function (x) { return x[1] > 1; }).slice(0, 1).map(function (x) { return 'Hierin betekent ' + g(x[0]) + hoog(x[1]) + ': ' + x[1] + ' keer een ' + g(x[0]) + ' met elkaar vermenigvuldigen. '; }).join('') + 'Dit zijn priemgetallen: die kun je niet verder opdelen.');
      if (del.length && del.length <= 24) { feit('Deelbaar door', del.map(g).join(', ')); del.forEach(function (x) { if (x < n) som += x; }); if (som === n) feit('Volmaakt getal', 'Tel alle delers behalve ' + g(n) + ' zelf op en je krijgt weer ' + g(n) + '.'); }
    }
    var cs = String(n).split('').map(Number), cijfersom = cs.reduce(function (x, y) { return x + y; }, 0);
    if (n > 9) feit('Cijfers optellen', cs.join(' + ') + ' = ' + cijfersom + '. ' + (cijfersom % 9 === 0 ? 'Dat is deelbaar door 9, dus ' + g(n) + ' ook.' : cijfersom % 3 === 0 ? 'Dat is deelbaar door 3, dus ' + g(n) + ' ook.' : 'Dat is niet deelbaar door 3, dus ' + g(n) + ' ook niet.'));
    if (!w && n <= 1e6) for (var y = 1; y * y * 2 <= n; y++) { var z = isKwadraat(n - y * y); if (z) { feit('Twee kwadraten', g(n) + ' = ' + g(z) + '² + ' + y + '²'); break; } }
    if (!w && n > 3) { var o = Math.floor(Math.sqrt(n)); feit('Tussen kwadraten', g(n) + ' ligt tussen ' + g(o) + '² = ' + g(o * o) + ' en ' + g(o + 1) + '² = ' + g((o + 1) * (o + 1)) + '.'); }
    return f;
  }
  function oneven(n) { var u = []; for (var i = 0; i < n; i++) u.push(2 * i + 1); return u.join(' + '); }
  function optel(n) { var u = []; for (var i = 1; i <= n; i++) u.push(i); return u.join(' + '); }

  // Handige patronen in de som zelf.
  function achterSom(tekst) {
    var s = tekst.replace(/\s/g, ''), f = [], g = getal, m;
    function feit(kop, t) { f.push({ kop: kop, tekst: t }); }
    var plus = s.split('+').map(Number);
    if (plus.length > 2 && plus.every(Number.isSafeInteger) && /^[\d+]+$/.test(s)) {
      var v = plus[1] - plus[0];
      if (plus.every(function (x, i) { return !i || x - plus[i - 1] === v; })) feit('Eerste plus laatste', 'Elk volgend getal is evenveel groter. Dan kan het sneller: tel het eerste en het laatste op, doe dat keer het aantal getallen en deel door 2. Dus (' + g(plus[0]) + ' + ' + g(plus[plus.length - 1]) + ') × ' + plus.length + ' ÷ 2.');
    }
    if ((m = /^(\d+)²$/.exec(s))) s = m[1] + '×' + m[1];
    if ((m = /^(\d+)×(\d+)$/.exec(s))) {
      var a = Number(m[1]), b = Number(m[2]), lo = Math.min(a, b), hi = Math.max(a, b), mid = (a + b) / 2, h = (hi - lo) / 2;
      if (!Number.isSafeInteger(a * b)) return f;
      if (lo !== hi && Number.isInteger(mid) && h <= 20 && lo > 3) feit('Even ver van het midden', g(lo) + ' en ' + g(hi) + ' liggen allebei ' + h + ' van ' + g(mid) + ' af. Dan mag je zo rekenen: ' + g(mid) + ' × ' + g(mid) + ' − ' + h + ' × ' + h + ' = ' + g(mid * mid) + ' − ' + g(h * h) + ' = ' + g(a * b) + '.');
      if (lo === hi && lo > 10 && lo % 10 === 5) { var t = (lo - 5) / 10; feit('Kwadraat dat op 5 eindigt', 'Neem ' + g(t) + ' × ' + g(t + 1) + ' = ' + g(t * (t + 1)) + ' en zet er 25 achter.'); }
      if (hi - lo === 1 && lo > 1) feit('Buurgetallen', g(lo) + ' × ' + g(hi) + ' is twee keer het aantal paren van ' + g(hi) + ' getallen.');
      [a, b].some(function (x, i) {
        var y = i ? a : b;
        if (x === 11 && y > 10 && y < 100 && Math.floor(y / 10) + y % 10 < 10) feit('Keer 11', 'Tel de twee cijfers op en zet de uitkomst ertussen: ' + Math.floor(y / 10) + ' (' + Math.floor(y / 10) + ' + ' + y % 10 + ') ' + y % 10 + '.');
        else if (x === 9 && y > 9) feit('Keer 9', 'Neem 10 keer en haal er 1 keer af: ' + g(10 * y) + ' − ' + g(y) + '.');
        else if (x === 5 && y > 9) feit('Keer 5', 'Neem 10 keer en deel door 2: ' + g(10 * y) + ' ÷ 2.');
        else if (x === 25 && y > 9 && y !== 25) feit('Keer 25', 'Neem 100 keer en deel door 4: ' + g(100 * y) + ' ÷ 4.');
        else return false;
        return true;
      });
    }
    if ((m = /^(\d+)÷(\d+)$/.exec(s))) {
      var p = Number(m[1]), q = Number(m[2]);
      if (Number.isSafeInteger(p) && Number.isSafeInteger(q) && q && p > q && p % q) feit('Met rest', g(q) + ' past ' + g(Math.floor(p / q)) + ' keer in ' + g(p) + '. Dan blijft er ' + g(p % q) + ' over.');
    }
    return f;
  }

  // ---------- Reeksen ----------
  function gelijk(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); }
  function alleGelijk(r) { return r.every(function (x) { return gelijk(x, r[0]); }); }
  function verschillen(r) { return r.slice(1).map(function (x, i) { return Number((x - r[i]).toPrecision(12)); }); }
  function vermenigvuldig(r) { if (r.some(function (x) { return x === 0; })) return null; return r.slice(1).map(function (x, i) { return x / r[i]; }); }
  var BEKEND = [
    ['Priemgetallen', 'Getallen die alleen door 1 en zichzelf deelbaar zijn.', function () { var u = []; for (var n = 2; u.length < 200; n++) { var f = ontbind(n); if (f.length === 1 && f[0][1] === 1) u.push(n); } return u; }],
    ['Kwadraten', 'Elk getal keer zichzelf: 1 × 1, 2 × 2, 3 × 3, … De verschillen zijn de oneven getallen.', function () { return rij(100, function (i) { return i * i; }); }],
    ['Derdemachten', 'Elk getal drie keer met zichzelf: 1 × 1 × 1, 2 × 2 × 2, …', function () { return rij(100, function (i) { return i * i * i; }); }],
    ['Driehoeksgetallen', 'Er komt steeds 1 meer bij dan de vorige keer. Dit is ook het aantal paren dat je kunt maken met 2, 3, 4, … getallen.', function () { return rij(200, function (i) { return i * (i + 1) / 2; }); }]
  ];
  function rij(n, f) { var u = []; for (var i = 1; i <= n; i++) u.push(f(i)); return u; }
  function reeks(r) {
    if (r.length < 3) return { fout: 'Typ minstens 3 getallen.' };
    if (r.some(function (x) { return !Number.isFinite(x) || Math.abs(x) > 1e15; })) return { fout: 'Een van de getallen is te groot.' };
    var L = r.length, g = getal, v = verschillen(r), q = vermenigvuldig(r), lagen = [r.slice()];
    while (lagen[lagen.length - 1].length > 1 && lagen.length < 6 && !alleGelijk(lagen[lagen.length - 1])) lagen.push(verschillen(lagen[lagen.length - 1]));
    function uit(naam, tekst, volgende) { return { naam: naam, tekst: tekst, volgende: volgende, lagen: lagen }; }
    function verder(f) { var u = r.slice(); for (var i = 0; i < 3; i++) u.push(Number(f(u).toPrecision(12))); return u.slice(L); }
    function plus(x) { return (x < 0 ? '− ' : '+ ') + g(Math.abs(x)); }
    if (alleGelijk(v)) return uit(v[0] ? 'Steeds dezelfde stap' : 'Steeds hetzelfde getal', v[0] ? 'Elke keer ' + plus(v[0]) + '.' : 'Er verandert niets.', verder(function (u) { return u[u.length - 1] + v[0]; }));
    if (q && alleGelijk(q)) return uit('Steeds keer hetzelfde', 'Elke keer × ' + g(Number(q[0].toPrecision(10))) + '.', verder(function (u) { return u[u.length - 1] * q[0]; }));
    if (L < 4) return { fout: 'Bij 3 getallen kan het nog alle kanten op. Typ er nog een getal bij.', lagen: lagen };
    for (var b = 0; b < BEKEND.length; b++) {
      var alle = BEKEND[b][2](), p = alle.indexOf(r[0]);
      if (p >= 0 && p + L + 3 <= alle.length && r.every(function (x, i) { return alle[p + i] === x; })) return uit(BEKEND[b][0], BEKEND[b][1], alle.slice(p + L, p + L + 3));
    }
    if (r.every(function (x, i) { return i < 2 || gelijk(x, r[i - 1] + r[i - 2]); })) return uit('De twee vorige samen', 'Elk getal is de som van de twee ervoor: ' + g(r[L - 3]) + ' + ' + g(r[L - 2]) + ' = ' + g(r[L - 1]) + '. Zo werkt ook de reeks van Fibonacci.', verder(function (u) { return u[u.length - 1] + u[u.length - 2]; }));
    var laag = lagen.length - 1;
    if (laag <= 4 && lagen[laag].length > 1 && alleGelijk(lagen[laag])) {
      var eind = lagen.map(function (x) { return x[x.length - 1]; }), vol = [];
      for (var i = 0; i < 3; i++) { for (var j = laag - 1; j >= 0; j--) eind[j] += eind[j + 1]; vol.push(Number(eind[0].toPrecision(12))); }
      return uit(laag === 2 ? 'De stap verandert elke keer evenveel' : 'Er zit een patroon in de verschillen', laag === 2 ? 'De eerste stap is ' + g(v[0]) + '. Daarna wordt de stap elke keer ' + g(Math.abs(lagen[2][0])) + (lagen[2][0] > 0 ? ' groter.' : ' kleiner.') : 'Kijk hieronder naar de verschillen. Neem van die verschillen weer het verschil, tot je steeds hetzelfde getal krijgt. Hier is dat ' + g(lagen[laag][0]) + '.', vol);
    }
    if (q) {
      var qv = verschillen(q);
      if (alleGelijk(qv) && q.every(function (x) { return gelijk(x, Math.round(x)); })) return uit('Keer een getal dat groeit', 'Eerst × ' + g(Math.round(q[0])) + ', dan × ' + g(Math.round(q[1])) + ', dan × ' + g(Math.round(q[2])) + ', enzovoort.', verder(function (u) { return u[u.length - 1] * (Math.round(q[0]) + Math.round(qv[0]) * (u.length - 1)); }));
    }
    if (v[0] !== 0) {
      var m = v[1] / v[0], k = r[1] - m * r[0];
      if (r.every(function (x, i) { return !i || gelijk(x, m * r[i - 1] + k); })) return uit('Eerst vermenigvuldigen, dan ' + (k < 0 ? 'aftrekken' : 'optellen'), 'Elke keer × ' + g(Number(m.toPrecision(10))) + ' en dan ' + plus(Number(k.toPrecision(10))) + '.', verder(function (u) { return m * u[u.length - 1] + k; }));
    }
    if (L >= 5) {
      for (var s = 0; s < 2; s++) {
        var op = v.filter(function (_, i) { return i % 2 === s; }), ke = q && q.filter(function (_, i) { return i % 2 !== s; });
        if (ke && op.length > 1 && ke.length > 1 && alleGelijk(op) && alleGelijk(ke)) return uit('Om en om', 'Om de beurt ' + (s ? '× ' + g(ke[0]) + ' en ' + plus(op[0]) : plus(op[0]) + ' en × ' + g(ke[0])) + '.', verder(function (u) { return (u.length - 1) % 2 === s ? u[u.length - 1] + op[0] : u[u.length - 1] * ke[0]; }));
      }
      var va = v.filter(function (_, i) { return i % 2 === 0; }), vb = v.filter(function (_, i) { return i % 2; });
      if (va.length > 1 && vb.length > 1 && alleGelijk(va) && alleGelijk(vb)) return uit('Om en om', 'Om de beurt ' + plus(va[0]) + ' en ' + plus(vb[0]) + '.', verder(function (u) { return u[u.length - 1] + ((u.length - 1) % 2 ? vb[0] : va[0]); }));
    }
    if (L >= 6) {
      var A = r.filter(function (_, i) { return i % 2 === 0; }), B = r.filter(function (_, i) { return i % 2; }), ra = reeks(A), rb = reeks(B);
      if (ra.volgende && rb.volgende) { var om = []; for (var z = 0; z < 3; z++) om.push((L + z) % 2 ? rb.volgende[Math.floor((L + z) / 2) - B.length] : ra.volgende[Math.floor((L + z + 1) / 2) - A.length]); return uit('Twee reeksen door elkaar', 'Sla steeds één getal over, dan zie je twee reeksen. De eerste: ' + A.map(g).join(', ') + '. ' + ra.tekst + ' De tweede: ' + B.map(g).join(', ') + '. ' + rb.tekst, om); }
    }
    return { fout: 'De app vindt hier geen patroon in. Kijk hieronder naar de verschillen. Misschien zie jij het wel.', lagen: lagen };
  }

  doel.Kern = { N_MAX: N_MAX, X_MIN: X_MIN, X_MAX: X_MAX, codeer: codeer, decodeer: decodeer, getal: getal, paren: paren, lijst: lijst, uitleg: uitleg, preciesOnbekend: preciesOnbekend, korteUitleg: korteUitleg, perfecteAantallen: perfecteAantallen, telParen: telParen, plekken: plekken, draai: draai, stappen: stappen, soortGereedschap: soortGereedschap, naamGereedschap: naamGereedschap, afstanden: afstanden, ookVoor: ookVoor, bereken: bereken, waarde: waarde, staart: staart, achterGetal: achterGetal, achterSom: achterSom, reeks: reeks };
})(typeof window === 'undefined' ? module.exports : window);
