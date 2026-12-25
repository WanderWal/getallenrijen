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
  function draaiRijen(N, X, starts) {
    var uit = [];
    starts.forEach(function (s) {
      for (var d = 0; d < s.stappen; d++) uit.push(s.rij.map(function (n) { return (n - 1 + d) % N + 1; }).sort(function (a, b) { return a - b; }));
    });
    return uit;
  }
  // Alles wat de app over een combinatie weet. soort: 'dek' = elk paar komt voor, 'pak' = geen paar dubbel.
  function lijst(data, N, X, soort) {
    var g = data[N + ',' + X], precies = N * (N - 1) / (X * (X - 1));
    var aantalDek = g.start ? precies : g.dek.length / X, perfect = aantalDek === precies;
    var aantal = soort === 'dek' || perfect ? aantalDek : g.pak.length / X;
    return {
      N: N, X: X, soort: soort, perfect: perfect, aantal: aantal,
      grens: perfect ? precies : soort === 'dek' ? g.laag : g.hoog,
      bewezen: perfect || aantal === (soort === 'dek' ? g.laag : g.hoog),
      starts: g.start || null,
      rijen: function () { return g.start ? draaiRijen(N, X, g.start) : decodeer(perfect || soort === 'dek' ? g.dek : g.pak, X); }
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
  function uitleg(l) {
    var N = l.N, X = l.X, dek = l.soort === 'dek', s = somVoor(N, X, l.soort), st = [], heelKeer = Number.isInteger(s.deel), heelRij = Number.isInteger(s.deelRijen);
    st.push({ tekst: 'Getal 1 kan samen staan met alle andere getallen. Dat zijn er ' + getal(N - 1) + '.', som: N + ' − 1 = ' + (N - 1) });
    st.push({ tekst: 'In één rij staat getal 1 naast ' + (X - 1) + ' andere getallen. ' + (heelKeer ? 'Dat komt precies uit: getal 1 staat in ' + s.keer + ' rijen.' : dek ? 'Dat komt niet uit. In ' + (s.keer - 1) + ' rijen lukt het niet, dus getal 1 moet in ' + s.keer + ' rijen staan.' : 'Dat komt niet uit. Naar beneden afronden: getal 1 kan in hooguit ' + s.keer + ' rijen staan.'),
      som: (N - 1) + ' ÷ ' + (X - 1) + ' = ' + kort(s.deel) + (heelKeer ? '' : ' → ' + s.keer) });
    st.push({ tekst: 'Dat geldt voor alle ' + N + ' getallen. Zoveel plekken zijn er ' + (dek ? 'nodig' : 'hooguit te vullen') + ':', som: N + ' × ' + s.keer + ' = ' + getal(s.plekken) + ' plekken' });
    st.push({ tekst: 'Elke rij heeft ' + X + ' plekken.' + (heelRij ? '' : dek ? ' Een halve rij bestaat niet, dus naar boven afronden.' : ' Een halve rij bestaat niet, dus naar beneden afronden.'),
      som: getal(s.plekken) + ' ÷ ' + X + ' = ' + kort(s.deelRijen) + (heelRij ? ' rijen' : ' → ' + getal(s.rijen) + ' rijen') });
    var slot;
    if (l.perfect) slot = 'Alles komt precies uit. Elk paar staat precies 1 keer in de lijst, dus minder rijen kan niet en meer rijen zonder dubbel paar ook niet.';
    else if (dek) {
      if (l.grens === s.rijen) slot = 'Minder dan ' + getal(s.rijen) + ' rijen kan dus nooit.';
      else if (heelKeer && s.rijen * X - s.plekken === 1 && l.grens === s.rijen + 1) slot = 'Met ' + s.rijen + ' rijen blijft precies 1 plek over. Eén getal staat dan een keer extra en komt ' + (X - 1) + ' andere getallen dubbel tegen. Maar die andere getallen hebben geen ruimte voor een dubbele ontmoeting. Dat kan niet samen, dus er is minstens 1 rij extra nodig: ' + getal(l.grens) + '.';
      else slot = 'De som geeft ' + getal(s.rijen) + ', maar de getallen zitten elkaar in de weg. Wiskundigen hebben bewezen dat het er minstens ' + getal(l.grens) + ' moeten zijn.';
      slot += l.bewezen ? ' Deze lijst heeft er precies ' + getal(l.aantal) + '. Beter kan niet.' : ' De beste lijst die bekend is heeft ' + getal(l.aantal) + ' rijen. Of het met minder kan, is in deze gegevens (maart 2024) nog een open vraag.';
    } else {
      var rest = s.plekken % X;
      if (l.grens === s.rijen) slot = 'Meer dan ' + getal(s.rijen) + ' rijen zonder dubbel paar kan dus nooit.';
      else if (heelKeer && rest && l.grens === s.rijen - 1) slot = 'Er ' + (rest === 1 ? 'blijft' : 'blijven') + ' dan ' + rest + (rest === 1 ? ' plek' : ' plekken') + ' over. Een getal dat een rij mist, mist meteen ' + (X - 1) + ' ontmoetingen. Die andere getallen missen er dan ook een, en moeten dus ook een rij missen. Dat zijn samen minstens ' + X + ' plekken, meer dan de ' + rest + ' die over ' + (rest === 1 ? 'is' : 'zijn') + '. Dus er moet 1 rij af: hooguit ' + getal(l.grens) + '.';
      else slot = 'De som geeft ' + getal(s.rijen) + ', maar twee rijen mogen samen hooguit 1 getal delen. Met een strengere som is te bewijzen dat het er hooguit ' + getal(l.grens) + ' zijn.';
      slot += l.bewezen ? ' Deze lijst heeft er precies ' + getal(l.aantal) + '. Beter kan niet.' : ' De computer vond een lijst met ' + getal(l.aantal) + ' rijen. Misschien bestaat er een langere lijst; dat is hier niet bewezen.';
    }
    return { stappen: st, slot: slot };
  }
  function korteUitleg(l) {
    var s = somVoor(l.N, l.X, l.soort), a = (l.N - 1) + ' ÷ ' + (l.X - 1) + ' = ' + kort(s.deel), dek = l.soort === 'dek';
    if (l.perfect) return a + '. Komt precies uit: elk paar 1 keer.';
    var b = a + (Number.isInteger(s.deel) ? '' : ', dus ' + (dek ? 'minstens ' : 'hooguit ') + s.keer) + ' keer elk getal.';
    if (l.grens !== s.rijen) b += ' De som geeft ' + getal(s.rijen) + ', maar ' + (dek ? 'minstens ' : 'hooguit ') + getal(l.grens) + ' is bewezen.';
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
      feit('Bouwstenen', g(n) + ' = ' + fac.map(function (x) { return g(x[0]) + (x[1] > 1 ? hoog(x[1]) : ''); }).join(' × ') + '. Dit zijn de priemgetallen waaruit het getal bestaat.');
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
      if (plus.every(function (x, i) { return !i || x - plus[i - 1] === v; })) feit('Eerste plus laatste', 'De stappen zijn even groot. Dan mag je zo rekenen: (' + g(plus[0]) + ' + ' + g(plus[plus.length - 1]) + ') × ' + plus.length + ' ÷ 2.');
    }
    if ((m = /^(\d+)²$/.exec(s))) s = m[1] + '×' + m[1];
    if ((m = /^(\d+)×(\d+)$/.exec(s))) {
      var a = Number(m[1]), b = Number(m[2]), lo = Math.min(a, b), hi = Math.max(a, b), mid = (a + b) / 2, h = (hi - lo) / 2;
      if (!Number.isSafeInteger(a * b)) return f;
      if (lo !== hi && Number.isInteger(mid) && h <= 20 && lo > 3) feit('Even ver van het midden', g(lo) + ' en ' + g(hi) + ' liggen allebei ' + h + ' van ' + g(mid) + ' af. Dus: ' + g(mid) + '² − ' + h + '² = ' + g(mid * mid) + ' − ' + g(h * h) + ' = ' + g(a * b) + '.');
      if (lo === hi && lo > 10 && lo % 10 === 5) { var t = (lo - 5) / 10; feit('Kwadraat dat op 5 eindigt', 'Neem ' + g(t) + ' × ' + g(t + 1) + ' = ' + g(t * (t + 1)) + ' en zet er 25 achter.'); }
      if (hi - lo === 1 && lo > 1) feit('Buurgetallen', g(lo) + ' × ' + g(hi) + ' is twee keer het aantal paren van ' + g(hi) + ' getallen.');
      [a, b].some(function (x, i) {
        var y = i ? a : b;
        if (x === 11 && y > 10 && y < 100 && Math.floor(y / 10) + y % 10 < 10) feit('Keer 11', 'Zet de som van de cijfers ertussen: ' + Math.floor(y / 10) + ' (' + Math.floor(y / 10) + ' + ' + y % 10 + ') ' + y % 10 + '.');
        else if (x === 9 && y > 9) feit('Keer 9', 'Neem 10 keer en haal er 1 keer af: ' + g(10 * y) + ' − ' + g(y) + '.');
        else if (x === 5 && y > 9) feit('Keer 5', 'Neem 10 keer en deel door 2: ' + g(10 * y) + ' ÷ 2.');
        else if (x === 25 && y > 9 && y !== 25) feit('Keer 25', 'Neem 100 keer en deel door 4: ' + g(100 * y) + ' ÷ 4.');
        else return false;
        return true;
      });
    }
    if ((m = /^(\d+)÷(\d+)$/.exec(s))) {
      var p = Number(m[1]), q = Number(m[2]);
      if (Number.isSafeInteger(p) && Number.isSafeInteger(q) && q && p > q && p % q) feit('Met rest', g(p) + ' ÷ ' + g(q) + ' = ' + g(Math.floor(p / q)) + ', rest ' + g(p % q) + '.');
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
    if (L < 4) return { fout: 'Met 3 getallen zijn nog te veel patronen mogelijk. Typ er nog een bij.', lagen: lagen };
    for (var b = 0; b < BEKEND.length; b++) {
      var alle = BEKEND[b][2](), p = alle.indexOf(r[0]);
      if (p >= 0 && p + L + 3 <= alle.length && r.every(function (x, i) { return alle[p + i] === x; })) return uit(BEKEND[b][0], BEKEND[b][1], alle.slice(p + L, p + L + 3));
    }
    if (r.every(function (x, i) { return i < 2 || gelijk(x, r[i - 1] + r[i - 2]); })) return uit('De twee vorige samen', 'Elk getal is de som van de twee ervoor: ' + g(r[L - 3]) + ' + ' + g(r[L - 2]) + ' = ' + g(r[L - 1]) + '. Zo werkt ook de reeks van Fibonacci.', verder(function (u) { return u[u.length - 1] + u[u.length - 2]; }));
    var laag = lagen.length - 1;
    if (laag <= 4 && lagen[laag].length > 1 && alleGelijk(lagen[laag])) {
      var eind = lagen.map(function (x) { return x[x.length - 1]; }), vol = [];
      for (var i = 0; i < 3; i++) { for (var j = laag - 1; j >= 0; j--) eind[j] += eind[j + 1]; vol.push(Number(eind[0].toPrecision(12))); }
      return uit('Patroon in de verschillen', laag === 2 ? 'De stappen zelf veranderen steeds met ' + g(lagen[2][0]) + '. Kijk in het schema hieronder.' : 'Trek de getallen van elkaar af, en doe dat ' + laag + ' keer. Dan blijft steeds ' + g(lagen[laag][0]) + ' over.', vol);
    }
    if (q) {
      var qv = verschillen(q);
      if (alleGelijk(qv) && q.every(function (x) { return gelijk(x, Math.round(x)); })) return uit('Keer een getal dat groeit', 'Eerst × ' + g(Math.round(q[0])) + ', dan × ' + g(Math.round(q[1])) + ', dan × ' + g(Math.round(q[2])) + ', enzovoort.', verder(function (u) { return u[u.length - 1] * (Math.round(q[0]) + Math.round(qv[0]) * (u.length - 1)); }));
    }
    if (v[0] !== 0) {
      var m = v[1] / v[0], k = r[1] - m * r[0];
      if (r.every(function (x, i) { return !i || gelijk(x, m * r[i - 1] + k); })) return uit('Keer en erbij', 'Elke keer × ' + g(Number(m.toPrecision(10))) + ' en dan ' + plus(Number(k.toPrecision(10))) + '.', verder(function (u) { return m * u[u.length - 1] + k; }));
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
      if (ra.volgende && rb.volgende) { var om = []; for (var z = 0; z < 3; z++) om.push((L + z) % 2 ? rb.volgende[Math.floor((L + z) / 2) - B.length] : ra.volgende[Math.floor((L + z + 1) / 2) - A.length]); return uit('Twee reeksen door elkaar', 'Neem steeds één getal over. Reeks 1: ' + A.map(g).join(', ') + '. ' + ra.tekst + ' Reeks 2: ' + B.map(g).join(', ') + '. ' + rb.tekst, om); }
    }
    return { fout: 'Ik herken hier geen patroon in. Kijk of het schema met verschillen je op een idee brengt.', lagen: lagen };
  }

  doel.Kern = { N_MAX: N_MAX, X_MIN: X_MIN, X_MAX: X_MAX, codeer: codeer, decodeer: decodeer, getal: getal, paren: paren, lijst: lijst, uitleg: uitleg, korteUitleg: korteUitleg, perfecteAantallen: perfecteAantallen, telParen: telParen, bereken: bereken, waarde: waarde, staart: staart, achterGetal: achterGetal, achterSom: achterSom, reeks: reeks };
})(typeof window === 'undefined' ? module.exports : window);
