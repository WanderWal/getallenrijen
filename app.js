(function () {
  'use strict';
  var K = window.Kern, G = window.GEGEVENS, SLEUTEL = 'getallenrijen';
  function $(id) { return document.getElementById(id); }
  function el(tag, eig, kinderen) {
    var e = document.createElement(tag);
    Object.keys(eig || {}).forEach(function (k) { if (k === 'tekst') e.textContent = eig[k]; else if (k === 'klik') e.addEventListener('click', eig[k]); else if (eig[k] === true) e.setAttribute(k, ''); else if (eig[k] !== false && eig[k] !== null) e.setAttribute(k, eig[k]); });
    (kinderen || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function vul(plek, kinderen) { plek.textContent = ''; kinderen.forEach(function (c) { plek.appendChild(c); }); }
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(tag, eig, tekst) { var e = document.createElementNS(SVG, tag); Object.keys(eig).forEach(function (k) { e.setAttribute(k, eig[k]); }); if (tekst !== undefined) e.textContent = tekst; return e; }
  function icoon(naam) { var s = svg('svg', { 'class': 'i', 'aria-hidden': 'true' }); s.appendChild(svg('use', { href: '#i-' + naam })); return s; }
  function knop(tekst, klik, soort, ic) { return el('button', { type: 'button', 'class': 'knop' + (soort ? ' ' + soort : ''), klik: klik }, (ic ? [icoon(ic)] : []).concat([tekst])); }
  function en(r) { return r.length < 2 ? r.join('') : r.slice(0, -1).join(', ') + ' en ' + r[r.length - 1]; }

  // ---------- Toestand, bewaard op de iPad ----------
  var S = { tab: 'rijen', letters: 0, N: 31, X: 6, soort: 'dek', alleX: 6, alleSoort: 'dek', perfect: false, zN: 7, zX: 3, puzzels: {}, som: '', reeks: '' };
  function geheel(x, min, max, anders) { return Number.isInteger(x) && x >= min && x <= max ? x : anders; }
  function laad() {
    var o; try { o = JSON.parse(localStorage.getItem(SLEUTEL)); } catch (e) { o = null; } // geen opslag of onleesbaar: gewoon met de beginstand starten
    if (!o || typeof o !== 'object') return;
    if ($(String(o.tab)) && document.querySelector('[data-tab="' + o.tab + '"]')) S.tab = o.tab;
    S.letters = geheel(o.letters, 0, 2, 0);
    ['X', 'alleX', 'zX'].forEach(function (k) { S[k] = geheel(o[k], K.X_MIN, K.X_MAX, S[k]); });
    S.N = geheel(o.N, S.X + 1, K.N_MAX, 31); S.zN = geheel(o.zN, S.zX + 1, K.N_MAX, 31);
    // soort en alleSoort worden niet hersteld: de app begint altijd met zo weinig mogelijk rijen.
    S.perfect = o.perfect === true;
    ['som', 'reeks'].forEach(function (k) { if (typeof o[k] === 'string') S[k] = o[k].slice(0, 200); });
    Object.keys(o.puzzels || {}).forEach(function (k) {
      var m = /^(\d+),(\d+)$/.exec(k), r = o.puzzels[k];
      if (m && G[k] && Array.isArray(r) && r.every(function (x) { return Array.isArray(x) && x.length === +m[2] && new Set(x).size === x.length && x.every(function (n) { return geheel(n, 1, +m[1], 0); }); })) S.puzzels[k] = r;
    });
  }
  function bewaar() { try { localStorage.setItem(SLEUTEL, JSON.stringify(S)); } catch (e) { console.warn('Bewaren lukt niet:', e.message); } }

  // ---------- Gedeelde onderdelen ----------
  // Knop die doortelt zolang hij ingedrukt blijft.
  function houdVast(b, doe) {
    var t = 0, geteld = false;
    function stop() { clearTimeout(t); t = 0; }
    function weer() { geteld = true; doe(); t = b.disabled ? 0 : setTimeout(weer, 130); }
    b.addEventListener('pointerdown', function () { stop(); geteld = false; t = setTimeout(weer, 550); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { b.addEventListener(n, stop); });
    window.addEventListener('blur', stop);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { if (geteld) geteld = false; else doe(); });
  }
  function tellers(plek, kN, kX, na) {
    function maak(k, tekst, min, max) {
      var id = 'in-' + k, inp = el('input', { id: id, type: 'text', inputmode: 'numeric', autocomplete: 'off' }), fout = el('p', { 'class': 'fouttekst', role: 'alert', hidden: true });
      var af = el('button', { type: 'button', 'aria-label': tekst + ', 1 minder' }, [icoon('min')]), op = el('button', { type: 'button', 'aria-label': tekst + ', 1 meer' }, [icoon('plus')]);
      function zet(v) { S[k] = v; fout.hidden = true; if (k === kX && S[kN] <= v) S[kN] = v + 1; bewaar(); na(); }
      houdVast(af, function () { if (S[k] > min()) zet(S[k] - 1); }); houdVast(op, function () { if (S[k] < max) zet(S[k] + 1); });
      inp.addEventListener('focus', function () { inp.select(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', function () {
        var v = /^\s*\d+\s*$/.test(inp.value) ? Number(inp.value) : NaN;
        if (v >= min() && v <= max) zet(v); else { inp.value = S[k]; fout.textContent = 'Kies een getal van ' + min() + ' tot en met ' + max + '.'; fout.hidden = false; }
      });
      plek.appendChild(el('div', { 'class': 'stap' }, [el('label', { 'for': id, tekst: tekst }), el('div', { 'class': 'teller' }, [af, inp, op]), fout]));
      return function () { inp.value = S[k]; af.disabled = S[k] <= min(); op.disabled = S[k] >= max; };
    }
    var a = maak(kN, 'Getallen van 1 tot en met', function () { return S[kX] + 1; }, K.N_MAX), b = maak(kX, 'Aantal kolommen', function () { return K.X_MIN; }, K.X_MAX);
    return function () { a(); b(); };
  }
  function keuzes(plek, naam, opties, k, na) {
    opties.forEach(function (o) {
      var i = el('input', { type: 'radio', name: naam, value: o[0] });
      i.addEventListener('change', function () { S[k] = o[0]; bewaar(); na(); });
      plek.appendChild(el('label', {}, [i, el('span', { tekst: o[1] })]));
    });
    return function () { plek.querySelectorAll('input').forEach(function (i) { i.checked = i.value === String(S[k]); }); };
  }
  function status(l) {
    if (l.perfect) return el('span', { 'class': 'status goed' }, [icoon('ja'), ' Precies: elk paar 1 keer']);
    if (l.bewezen) return el('span', { 'class': 'status goed' }, [icoon('ja'), l.soort === 'dek' ? ' Bewezen: minder kan niet' : ' Bewezen: meer kan niet']);
    return el('span', { 'class': 'status open' }, [icoon('vraag'), l.soort === 'dek' ? ' Beste bekend. Onder ' + K.getal(l.grens) + ' kan niet' : ' Beste gevonden. Boven ' + K.getal(l.grens) + ' kan niet']);
  }

  // ---------- Eén lijst ----------
  var nu, rijenNu, gekozen = [], zichtbaar = 40, alleenRaak = false, vanAlle = false, scrolAlle = 0, draai = { start: 0, stap: 0 };
  var toonTellers;
  function toonRijen() {
    nu = K.lijst(G, S.N, S.X, S.soort); rijenNu = nu.rijen(); gekozen = []; zichtbaar = 40; alleenRaak = false; draai = { start: 0, stap: 0 };
    toonTellers(); $('terug-alle').hidden = !vanAlle;
    var totaal = K.paren(S.N), samen = rijenNu.length * K.paren(S.X), zin;
    if (nu.perfect) zin = 'Alle ' + K.getal(totaal) + ' paren staan precies 1 keer in de lijst.';
    else if (S.soort === 'dek') { var dub = 0; K.telParen(rijenNu).forEach(function (a) { if (a > 1) dub++; }); zin = 'Alle ' + K.getal(totaal) + ' paren staan in de lijst. ' + (dub === 1 ? '1 paar staat' : K.getal(dub) + ' paren staan') + ' er vaker dan 1 keer in, want precies 1 keer lukt hier niet.'; }
    else zin = K.getal(samen) + ' van de ' + K.getal(totaal) + ' paren staan in de lijst, elk 1 keer. ' + (totaal - samen === 1 ? '1 paar ontbreekt' : K.getal(totaal - samen) + ' paren ontbreken') + '.';
    vul($('antwoord'), [el('p', { 'class': 'groot' }, [K.getal(nu.aantal) + ' ', el('small', { tekst: nu.aantal === 1 ? 'rij' : 'rijen' })]), el('p', {}, [status(nu)]), el('p', { tekst: zin })]);
    $('vraag').textContent = S.soort === 'dek' || nu.perfect ? 'Elk paar getallen moet samen in een rij staan, met zo weinig mogelijk rijen.' : 'Extra lijst: hier staat geen enkel paar dubbel. Daardoor ontbreken er paren. De vraag is nu: hoeveel rijen passen er hooguit?';
    if (!nu.perfect) $('antwoord').appendChild(el('div', { 'class': 'knoppen' }, [knop(S.soort === 'dek' ? 'Extra: lijst zonder dubbele paren' : 'Terug naar zo weinig mogelijk rijen', function () { S.soort = S.soort === 'dek' ? 'pak' : 'dek'; bewaar(); toonRijen(); $('antwoord').querySelector('button').focus({ preventScroll: true }); })]));
    var u = K.uitleg(nu);
    vul($('uitleg'), u.stappen.map(function (s) { return el('li', {}, [s.tekst, el('span', { 'class': 'som', tekst: s.som })]); }));
    $('slot').textContent = u.slot;
    $('lijstkop').textContent = 'De lijst: ' + K.getal(nu.aantal) + (nu.aantal === 1 ? ' rij' : ' rijen') + ' van ' + S.X;
    $('lijsttekst').textContent = 'Tik op een getal om te zien waar het staat. Tik op een tweede getal om het paar te zoeken.';
    toonCirkel(); toonLijst();
  }
  function tikGetal(n) {
    var i = gekozen.indexOf(n);
    if (i >= 0) gekozen.splice(i, 1); else { if (gekozen.length === 2) gekozen = []; gekozen.push(n); }
    if (!gekozen.length) alleenRaak = false;
    toonLijst();
  }
  function toonLijst() {
    var raak = []; if (gekozen.length) rijenNu.forEach(function (r, i) { if (gekozen.every(function (n) { return r.indexOf(n) >= 0; })) raak.push(i); });
    var balk = $('zoekbalk');
    if (!gekozen.length) balk.textContent = '';
    else {
      var a = gekozen[0], b = gekozen[1], nrs = raak.map(function (i) { return i + 1; }), t;
      if (b === undefined) t = 'Getal ' + a + ' staat in ' + raak.length + (raak.length === 1 ? ' rij.' : ' rijen.');
      else t = !raak.length ? a + ' en ' + b + ' staan nergens samen in een rij.' : a + ' en ' + b + ' staan ' + raak.length + ' keer samen: in rij ' + en(nrs) + '.';
      vul(balk, [el('p', { tekst: t }), el('div', { 'class': 'knoppen' }, (raak.length ? [knop(alleenRaak ? 'Toon alle rijen' : raak.length === 1 ? 'Toon alleen deze rij' : 'Toon alleen deze rijen', function () { alleenRaak = !alleenRaak; toonLijst(); })] : []).concat([knop('Keuze wissen', function () { gekozen = []; alleenRaak = false; toonLijst(); })]))]);
    }
    if (!raak.length) alleenRaak = false;
    var toon = alleenRaak ? raak : rijenNu.map(function (_, i) { return i; }).slice(0, zichtbaar), set = new Set(raak);
    tabel($('lijst'), S.X, toon.map(function (i) { return { nr: i + 1, rij: rijenNu[i], raak: set.has(i) }; }), new Set(gekozen));
    var over = rijenNu.length - zichtbaar, knoppen = [];
    if (!alleenRaak && over > 0) {
      if (over > 100) knoppen.push(knop('Nog 100 rijen', function () { zichtbaar += 100; toonLijst(); }));
      knoppen.push(knop('Alle ' + K.getal(rijenNu.length) + ' rijen', function () { zichtbaar = rijenNu.length; toonLijst(); }));
    }
    knoppen.push(knop('Afdrukken', drukAf, '', 'print'));
    vul($('meer'), knoppen);
    if ($('zoeker').open) toonZoekballen();
  }
  function toonZoekballen() { balGrid($('zoekballen'), S.N, function (n) { return gekozen.indexOf(n) >= 0 ? 'aan' : ''; }); }
  function balGrid(plek, N, staat) {
    if (plek.children.length !== N) { plek.textContent = ''; for (var i = 1; i <= N; i++) plek.appendChild(el('button', { type: 'button', 'data-n': i, tekst: i })); }
    for (var n = 1; n <= N; n++) { var b = plek.children[n - 1], s = staat(n); b.className = 'bal ' + s; b.setAttribute('aria-pressed', s === 'aan'); if (s === 'samen') b.setAttribute('aria-label', n + ', al samen geweest'); else b.removeAttribute('aria-label'); }
  }
  function tabel(t, X, regels, aan, wis) {
    var kop = [el('th', { scope: 'col', tekst: 'Rij' })]; for (var i = 1; i <= X; i++) kop.push(el('th', { scope: 'col', tekst: i })); if (wis) kop.push(el('th', { scope: 'col', tekst: 'Wissen' }));
    vul(t, [el('thead', {}, [el('tr', {}, kop)]), el('tbody', {}, regels.map(function (r) {
      return el('tr', r.raak ? { 'class': 'raak' } : {}, [el('th', { scope: 'row', tekst: r.nr })].concat(r.rij.map(function (n) { return el('td', { 'data-n': n }, [el('span', aan.has(n) ? { 'class': 'aan', tekst: n } : { tekst: n })]); }), wis ? [el('td', {}, [el('button', { type: 'button', 'class': 'knop', 'aria-label': 'Wis rij ' + r.nr, klik: function () { wis(r.nr - 1); } }, [icoon('wis')])])] : []));
    }))]);
  }
  function drukAf() {
    var breed = 4 + S.X * 3;
    vul($('druk'), [el('h1', { tekst: 'Getallen 1 tot en met ' + S.N + ', ' + S.X + ' kolommen' }), el('p', { tekst: (S.soort === 'dek' || nu.perfect ? 'Elk paar komt voor. ' : 'Geen paar dubbel. ') + K.getal(nu.aantal) + ' rijen.' }),
      el('div', { 'class': 'blad' + (breed > 24 ? ' weids' : '') }, rijenNu.map(function (r, i) { return el('p', { tekst: ('\u2007\u2007\u2007' + (i + 1)).slice(-4) + '.  ' + r.map(function (n) { return n < 10 ? '\u2007' + n : n; }).join('  ') }); }))]);
    window.print();
  }
  // Startrij als vorm op een cirkel; elke draai geeft de volgende rij.
  function toonCirkel() {
    var plek = $('draaien'); plek.hidden = !nu.starts; if (!nu.starts) return;
    var st = nu.starts, s = st[draai.start], N = S.N, R = 200, f = Math.min(15, 3.1 * R / N * .85), rij = s.rij.map(function (n) { return (n - 1 + draai.stap) % N + 1; }).sort(function (a, b) { return a - b; });
    function xy(n) { var h = (n - 1) / N * 2 * Math.PI - Math.PI / 2; return [230 + R * Math.cos(h), 230 + R * Math.sin(h)]; }
    var c = svg('svg', { viewBox: '0 0 460 460', 'class': 'cirkel', role: 'img', 'aria-label': 'Cirkel met de getallen 1 tot en met ' + N + '. De vorm verbindt ' + en(rij) + '.' });
    c.appendChild(svg('circle', { 'class': 'ring', cx: 230, cy: 230, r: R }));
    c.appendChild(svg('polygon', { 'class': 'vorm', points: rij.map(function (n) { return xy(n).join(); }).join(' ') }));
    for (var pas = 0; pas < 2; pas++) for (var n = 1; n <= N; n++) {
      var a = rij.indexOf(n) >= 0; if (a !== !!pas) continue;
      var p = xy(n), r = a ? 17 : Math.max(4, f);
      c.appendChild(svg('circle', { 'class': 'punt' + (a ? ' aan' : ''), cx: p[0], cy: p[1], r: r }));
      if (a || r >= 10) c.appendChild(svg('text', { 'class': a ? 'aan' : '', x: p[0], y: p[1], 'font-size': a ? 17 : r * 1.05 }, n));
    }
    var som = st.map(function (x) { return x.stappen; }), keuze = st.length > 1 ? [el('p', { tekst: 'Er zijn ' + st.length + ' startrijen. Kies er een:' }), el('div', { 'class': 'knoppen' }, st.map(function (x, i) { var b = knop('Start ' + (i + 1), function () { draai = { start: i, stap: 0 }; toonCirkel(); $('draaien').querySelectorAll('.knop')[i].focus({ preventScroll: true }); }, i === draai.start ? 'hoofd' : ''); b.setAttribute('aria-pressed', i === draai.start); return b; }))] : [];
    function stap(d) { draai.stap = (draai.stap + d + s.stappen) % s.stappen; toonCirkel(); plek.querySelector(d > 0 ? '[data-verder]' : '[data-vorige]').focus({ preventScroll: true }); }
    var verder = knop('Draai 1 plek verder', function () { stap(1); }, 'hoofd', 'draai'), vorige = knop('Terug', function () { stap(-1); }); verder.setAttribute('data-verder', ''); vorige.setAttribute('data-vorige', '');
    vul(plek, [el('h3', { tekst: 'Zo maak je deze lijst zelf' }),
      el('p', { tekst: 'Zet alle getallen in een cirkel. Neem de startrij ' + en(s.rij) + ' en verbind die getallen. Draai de vorm steeds 1 plek verder: dat is telkens een nieuwe rij. Na ' + N + ' komt weer 1.' })].concat(keuze, [c,
      el('p', { 'class': 'som', 'aria-live': 'polite', tekst: (draai.stap ? 'Na ' + draai.stap + ' keer draaien: ' : 'Startrij: ') + rij.join('  ') }), el('div', { 'class': 'knoppen' }, [verder, vorige]),
      el('p', { tekst: som.length === 1 ? 'Er zijn ' + N + ' standen, dus ' + N + ' rijen.' : som.join(' + ') + ' standen = ' + K.getal(nu.aantal) + ' rijen.' + (som[som.length - 1] < N ? ' De laatste startrij is na ' + som[som.length - 1] + ' keer draaien weer rond.' : '') }),
      el('p', { tekst: 'Waarom komt geen paar dubbel? Elke afstand op de cirkel zit maar 1 keer in de startrij' + (st.length > 1 ? 'en samen' : '') + '. Daardoor past elk paar bij precies 1 stand.' })]));
  }

  // ---------- Alle lijsten ----------
  var toonKolommen;
  function openLijst(N, X, soort) { scrolAlle = window.pageYOffset; vanAlle = S.tab === 'alle'; S.N = N; S.X = X; S.soort = soort; toonTab('rijen'); }
  function toonAlle() {
    toonKolommen(); $('alleen-perfect').checked = S.perfect; $('zonder-dubbel').checked = S.alleSoort === 'pak';
    var X = S.alleX, p = K.perfecteAantallen(G, X), alle = [];
    function groep(soort, ic, tekst, r) { return r.length ? [el('div', { 'class': 'groep' }, [el('span', { 'class': 'status ' + soort }, [icoon(ic), ' ' + tekst])].concat(r.map(function (N) { var b = knop(String(N), function () { openLijst(N, X, S.alleSoort); }); b.setAttribute('aria-label', 'Bekijk 1 tot en met ' + N); return b; })))] : []; }
    vul($('patroon'), [el('h3', { tekst: 'Wanneer komt het precies uit bij ' + X + ' kolommen?' }),
      el('p', { tekst: 'Een getal ontmoet ' + (X - 1) + ' andere getallen per rij. Dus het aantal getallen min 1 moet deelbaar zijn door ' + (X - 1) + '. En het aantal paren moet deelbaar zijn door ' + K.paren(X) + ', want zoveel paren zitten er in één rij.' })].concat(
      groep('goed', 'ja', 'Som klopt, en de lijst bestaat', p.ja), groep('nee', 'nee', 'Som klopt, maar bewezen dat de lijst niet bestaat', p.nee), groep('open', 'vraag', 'Som klopt, maar in deze gegevens (maart 2024) is nog open of de lijst bestaat', p.onbekend)));
    for (var N = X + 1; N <= K.N_MAX; N++) { var l = K.lijst(G, N, X, S.alleSoort); if (!S.perfect || l.perfect) alle.push(l); }
    $('alle-telling').textContent = alle.length + (alle.length === 1 ? ' lijst' : ' lijsten') + ' met ' + X + ' kolommen. Tik op een lijst voor alle rijen en de hele uitleg.';
    vul($('overzicht'), alle.map(function (l) {
      return el('li', {}, [el('button', { type: 'button', 'class': 'kaart', klik: function () { openLijst(l.N, l.X, l.soort); } }, [el('span', { 'class': 'n', tekst: '1 tot en met ' + l.N }), el('span', { 'class': 'r', tekst: K.getal(l.aantal) + (l.aantal === 1 ? ' rij' : ' rijen') }), el('span', { 'class': 'u' }, [status(l), K.korteUitleg(l)])])]);
    }));
  }

  // ---------- Zelf puzzelen ----------
  var keuze = [], weg = null, toonTellersZelf;
  function sleutel() { return S.zN + ',' + S.zX; }
  function eigen() { return S.puzzels[sleutel()] || []; }
  function zetEigen(r) { if (r.length) S.puzzels[sleutel()] = r; else delete S.puzzels[sleutel()]; bewaar(); }
  function toonZelf() {
    toonTellersZelf();
    var N = S.zN, X = S.zX, r = eigen(), m = K.telParen(r), totaal = K.paren(N), l = K.lijst(G, N, X, 'dek'), dub = 0;
    function samen(a, b) { return m.has(Math.min(a, b) * 100 + Math.max(a, b)); }
    m.forEach(function (a) { if (a > 1) dub++; });
    $('doel').textContent = 'Zorg dat elk paar getallen een keer samen in een rij staat. Het kan met ' + K.getal(l.aantal) + ' rijen. Lukt het jou ook?';
    balGrid($('kies'), N, function (n) { return keuze.indexOf(n) >= 0 ? 'aan' : keuze.some(function (k) { return samen(k, n); }) ? 'samen' : ''; });
    $('h-kies').textContent = keuze.length ? 'Gekozen: ' + keuze.join(', ') + (keuze.length < X ? ' (nog ' + (X - keuze.length) + ')' : '') : 'Tik ' + X + ' getallen aan voor een rij';
    $('rij-klaar').disabled = keuze.length !== X; $('rij-leeg').disabled = !keuze.length;
    var klaar = m.size === totaal;
    $('stand').textContent = klaar ? 'Klaar! Alle ' + K.getal(totaal) + ' paren staan erin, met ' + K.getal(r.length) + ' rijen. ' + (r.length < l.aantal ? 'Dat is beter dan de beste lijst in deze app!' : r.length === l.aantal ? (l.bewezen ? 'Knap, minder kan niet.' : 'Knap, net zo goed als de beste bekende lijst.') : 'Het kan nog met ' + K.getal(r.length - l.aantal) + ' minder.')
      : K.getal(m.size) + ' van de ' + K.getal(totaal) + ' paren gehad in ' + K.getal(r.length) + (r.length === 1 ? ' rij. ' : ' rijen. ') + (dub ? (dub === 1 ? '1 paar komt' : K.getal(dub) + ' paren komen') + ' dubbel voor.' : 'Geen paar dubbel.');
    $('voortgang').max = totaal; $('voortgang').value = m.size;
    var nog = [], a, b;
    if (klaar) $('nog').textContent = '';
    else if (keuze.length) { a = keuze[keuze.length - 1]; for (b = 1; b <= N; b++) if (b !== a && !samen(a, b)) nog.push(b); $('nog').textContent = nog.length ? 'Getal ' + a + ' moet nog samen met ' + en(nog) + '.' : 'Getal ' + a + ' is al met alle andere getallen samen geweest.'; }
    else { for (a = 1; a < N && nog.length < 9; a++) for (b = a + 1; b <= N && nog.length < 9; b++) if (!samen(a, b)) nog.push(a + ' met ' + b); $('nog').textContent = r.length ? 'Nog niet samen: ' + nog.slice(0, 8).join(', ') + (totaal - m.size > 8 ? ' en meer.' : '.') : 'Hier komen je rijen te staan. Begin links met getallen aantikken.'; }
    $('eigen').hidden = !r.length;
    if (r.length) tabel($('eigen'), X, r.map(function (x, i) { return { nr: i + 1, rij: x }; }), new Set(keuze), function (i) { weg = { k: sleutel(), r: r.slice() }; zetEigen(r.filter(function (_, j) { return j !== i; })); toonZelf(); });
    $('opnieuw').disabled = !r.length; $('terugzetten').hidden = !(weg && weg.k === sleutel());
  }

  // ---------- Rekenen en reeksen ----------
  function toetsen(plek, rij, druk) { rij.forEach(function (t) { var b = el('button', { type: 'button', 'class': t[2] || '', 'aria-label': t[3] || null, klik: function () { druk(t[1] || t[0]); } }, [t[0]]); plek.appendChild(b); }); }
  function feiten(r) { var k = []; r.forEach(function (f) { k.push(el('dt', { tekst: f.kop }), el('dd', { tekst: f.tekst })); }); return el('dl', { 'class': 'feiten' }, k); }
  function venster(plek, tekst, leeg) { plek.textContent = tekst || leeg; plek.classList.toggle('leeg', !tekst); }
  function drukSom(t) {
    if (t === '=') { toonUitkomst(); bewaar(); return; }
    if (t === 'C') S.som = ''; else if (t === '<') S.som = S.som.slice(0, -1); else if (S.som.length < 80) S.som += t;
    toonRekenen(); bewaar();
  }
  function toonRekenen() { venster($('som'), S.som, 'Typ een som'); vul($('uitkomst'), [el('p', { 'class': 'uitlegtekst', tekst: 'Typ een som en druk op =. Dan zie je de uitkomst en welk patroon erachter zit.' })]); }
  function toonUitkomst() {
    var a; try { a = K.bereken(S.som); } catch (e) { vul($('uitkomst'), [el('p', { 'class': 'status open', tekst: e.message })]); return; }
    var w = K.waarde(a), heel = a.n === 1, uit = [], f = K.achterSom(S.som), st = a.n && !heel ? K.staart(a.t, a.n) : null, kop = (a.n && (heel || (st && !st.groep && st.vast.length <= 10)) ? '= ' : '≈ ') + K.getal(w);
    uit.push(el('p', { 'class': 'groot', tekst: kop }));
    if (a.n && !heel) {
      f.push({ kop: 'Als breuk', tekst: (a.t < 0 ? '−' : '') + K.getal(Math.abs(a.t)) + '/' + K.getal(a.n) + (Math.abs(a.t) > a.n ? ' = ' + (a.t < 0 ? '−' : '') + K.getal(Math.floor(Math.abs(a.t) / a.n)) + ' en ' + K.getal(Math.abs(a.t) % a.n) + '/' + K.getal(a.n) : '') });
      if (st && st.groep) f.push({ kop: 'Herhaling achter de komma', tekst: st.groep.length === 1 ? 'Het cijfer ' + st.groep + ' herhaalt zich eindeloos.' : st.groep.length <= 60 ? 'Steeds dezelfde ' + st.groep.length + ' cijfers: ' + st.groep + ', en dan weer opnieuw.' : 'Na ' + st.groep.length + ' cijfers begint het weer opnieuw.' });
      else if (st) f.push({ kop: 'Het houdt op', tekst: 'Na ' + st.vast.length + (st.vast.length === 1 ? ' cijfer' : ' cijfers') + ' achter de komma is het klaar. De noemer ' + K.getal(a.n) + ' bestaat alleen uit de bouwstenen 2 en 5.' });
    } else if (!a.n) f.push({ kop: 'Afgerond', tekst: 'Deze uitkomst is niet precies op te schrijven of te groot. Dit is een afgeronde waarde.' });
    if (heel) f = f.concat(K.achterGetal(a.t));
    if (f.length) uit.push(el('h3', { tekst: 'Wat zit erachter?' }), feiten(f));
    vul($('uitkomst'), uit);
  }
  function drukReeks(t) {
    if (t === '=') { toonReeksuit(); bewaar(); return; }
    var deel = S.reeks.split(' ').pop();
    if (t === 'C') S.reeks = ''; else if (t === '<') S.reeks = S.reeks.replace(/( |.)$/, '');
    else if (S.reeks.length > 150) return;
    else if (t === ' ') { if (/\d$/.test(S.reeks)) S.reeks += ' '; }
    else if (t === '±') S.reeks = S.reeks.slice(0, S.reeks.length - deel.length) + (deel[0] === '−' ? deel.slice(1) : '−' + deel);
    else if (t !== ',' || (/\d$/.test(deel) && deel.indexOf(',') < 0)) S.reeks += t;
    toonReeksen(); bewaar();
  }
  function toonReeksen() { venster($('reeks'), S.reeks && S.reeks.split(' ').join('   ·   '), 'Typ het eerste getal'); vul($('reeksuit'), [el('p', { 'class': 'uitlegtekst', tekst: 'Typ een getal en druk op “volgend getal”. Doe dat minstens 3 keer. Druk daarna op “zoek patroon”.' })]); }
  function toonReeksuit() {
    var r = S.reeks.trim().split(' ').filter(function (x) { return /\d/.test(x); }).map(function (x) { return Number(x.replace('−', '-').replace(',', '.')); }), p = K.reeks(r), uit = [];
    if (p.fout) uit.push(el('p', { 'class': 'status open', tekst: p.fout }));
    else uit.push(el('h3', { tekst: p.naam }), el('p', { tekst: p.tekst }), el('p', { tekst: 'Dan komt hierna:' }), el('p', { 'class': 'groot', tekst: p.volgende.map(K.getal).join(' · ') }));
    if (p.lagen && p.lagen.length > 1) uit.push(el('h3', { tekst: 'Schema met verschillen' }), el('p', { tekst: 'Onder elke twee getallen staat het verschil.' }), el('div', { 'class': 'schema' }, p.lagen.map(function (l) { return el('div', {}, l.map(function (x) { return el('span', { tekst: K.getal(x) }); })); })));
    if (!p.fout) uit.push(el('p', { 'class': 'uitlegtekst', tekst: 'Bij een paar getallen passen altijd meer patronen. Dit is het eenvoudigste dat de app herkent.' }));
    vul($('reeksuit'), uit);
  }

  // ---------- Tabs en start ----------
  function toonTab(t) {
    S.tab = t; bewaar();
    document.querySelectorAll('[data-tab]').forEach(function (b) { var aan = b.getAttribute('data-tab') === t; $(b.getAttribute('data-tab')).hidden = !aan; if (aan) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    ({ rijen: toonRijen, alle: toonAlle, zelf: toonZelf, rekenen: function () { toonRekenen(); if (S.som) toonUitkomst(); }, reeksen: function () { toonReeksen(); if (S.reeks) toonReeksuit(); } })[t]();
    window.scrollTo(0, 0);
  }
  function letters(d) { S.letters = Math.max(0, Math.min(2, S.letters + d)); document.documentElement.setAttribute('data-letters', S.letters); $('kleiner').disabled = !S.letters; $('groter').disabled = S.letters === 2; if (d) bewaar(); }

  if (!K || !G) { document.querySelector('main').appendChild(el('p', { 'class': 'melding', tekst: 'De lijsten zijn niet geladen. Sluit de app en open hem opnieuw.' })); return; }
  laad(); letters(0);
  toonTellers = tellers($('stap-rijen'), 'N', 'X', toonRijen); toonTellersZelf = tellers($('stap-zelf'), 'zN', 'zX', function () { keuze = []; toonZelf(); });
  var kol = []; for (var x = K.X_MIN; x <= K.X_MAX; x++) kol.push([x, x]); toonKolommen = keuzes($('kolommen'), 'kolommen', kol, 'alleX', toonAlle);
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { vanAlle = false; S.soort = 'dek'; toonTab(b.getAttribute('data-tab')); }); });
  $('kleiner').addEventListener('click', function () { letters(-1); }); $('groter').addEventListener('click', function () { letters(1); });
  $('terug-alle').addEventListener('click', function () { var y = scrolAlle; vanAlle = false; toonTab('alle'); window.scrollTo(0, y); });
  $('alleen-perfect').addEventListener('change', function () { S.perfect = this.checked; bewaar(); toonAlle(); });
  $('zonder-dubbel').addEventListener('change', function () { S.alleSoort = this.checked ? 'pak' : 'dek'; bewaar(); toonAlle(); });
  $('lijst').addEventListener('click', function (e) { var td = e.target.closest('td'); if (td) tikGetal(+td.getAttribute('data-n')); });
  $('zoekballen').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) tikGetal(+b.getAttribute('data-n')); });
  $('zoeker').addEventListener('toggle', function () { if (this.open) toonZoekballen(); });
  $('kies').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var n = +b.getAttribute('data-n'), i = keuze.indexOf(n); if (i >= 0) keuze.splice(i, 1); else if (keuze.length < S.zX) keuze.push(n); toonZelf(); });
  $('rij-klaar').addEventListener('click', function () { weg = null; zetEigen(eigen().concat([keuze.slice().sort(function (a, b) { return a - b; })])); keuze = []; toonZelf(); });
  $('rij-leeg').addEventListener('click', function () { keuze = []; toonZelf(); });
  $('opnieuw').addEventListener('click', function () { weg = { k: sleutel(), r: eigen().slice() }; keuze = []; zetEigen([]); toonZelf(); });
  $('terugzetten').addEventListener('click', function () { zetEigen(weg.r); weg = null; toonZelf(); });
  $('naar-lijst').addEventListener('click', function () { openLijst(S.zN, S.zX, 'dek'); });
  toetsen($('toetsen-som'), [['C', 'C', 'doe', 'Alles wissen'], ['(', '(', 'doe'], [')', ')', 'doe'], ['÷', '÷', 'doe', 'gedeeld door'], ['7'], ['8'], ['9'], ['×', '×', 'doe', 'keer'], ['4'], ['5'], ['6'], ['−', '−', 'doe', 'min'], ['1'], ['2'], ['3'], ['+', '+', 'doe', 'plus'], ['0'], [','], ['x²', '²', 'doe', 'kwadraat'], ['√', '√', 'doe', 'wortel'], ['Laatste wissen', '<', 'doe breed'], ['=', '=', 'is breed', 'is, reken uit']], drukSom);
  toetsen($('toetsen-reeks'), [['7'], ['8'], ['9'], ['C', 'C', 'doe', 'Alles wissen'], ['4'], ['5'], ['6'], ['+/−', '±', 'doe', 'onder nul of boven nul'], ['1'], ['2'], ['3'], [','], ['0'], ['volgend getal', ' ', 'is breed'], [' ', '<', 'doe', 'Laatste wissen'], ['zoek patroon', '=', 'is heel']], drukReeks);
  var w = $('toetsen-reeks').querySelector('[aria-label="Laatste wissen"]'); w.textContent = ''; w.appendChild(icoon('wis'));
  ['48×52', '1÷7', '31×30÷2', '35²', '1+2+3+4+5+6', '√1296'].forEach(function (s) { $('vb-som').appendChild(knop(s, function () { S.som = s; toonRekenen(); toonUitkomst(); bewaar(); })); });
  ['1 4 9 16', '3 7 13 21', '1 1 2 3 5 8', '2 3 5 7 11', '1 3 7 15 31', '1 10 2 20 3 30'].forEach(function (s) { $('vb-reeks').appendChild(knop(s.split(' ').join(', '), function () { S.reeks = s; toonReeksen(); toonReeksuit(); bewaar(); })); });
  document.addEventListener('keydown', function (e) {
    if ((S.tab !== 'rekenen' && S.tab !== 'reeksen') || e.metaKey || e.ctrlKey || e.altKey) return;
    var reeks = S.tab === 'reeksen', k = { '*': '×', '/': '÷', '-': reeks ? '±' : '−', '.': ',', 'Backspace': '<', 'Delete': 'C' }[e.key] || e.key;
    if (k === 'Enter') { if (e.target.closest('button')) return; k = '='; }
    if (k === ' ' && (!reeks || e.target.closest('button'))) return;
    if (k.length === 1 && (reeks ? '0123456789,± =<C' : '0123456789,+−×÷()²√=<C').indexOf(k) >= 0) { e.preventDefault(); (reeks ? drukReeks : drukSom)(k); }
  });
  toonTab(S.tab);
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('Zonder internet werken lukt nog niet:', e.message); });
})();
