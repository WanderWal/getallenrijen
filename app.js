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
  var S = { tab: 'rijen', letters: 0, N: 31, X: 6, soort: 'dek', alleX: 6, alleSoort: 'dek', perfect: false, zN: 7, zX: 3, puzzels: {}, som: '', reeks: '', paarOpen: true };
  function geheel(x, min, max, anders) { return Number.isInteger(x) && x >= min && x <= max ? x : anders; }
  function laad() {
    var o; try { o = JSON.parse(localStorage.getItem(SLEUTEL)); } catch (e) { o = null; } // geen opslag of onleesbaar: gewoon met de beginstand starten
    if (!o || typeof o !== 'object') return;
    if ($(String(o.tab)) && document.querySelector('[data-tab="' + o.tab + '"]')) S.tab = o.tab;
    S.letters = geheel(o.letters, 0, 2, 0);
    ['X', 'alleX', 'zX'].forEach(function (k) { S[k] = geheel(o[k], K.X_MIN, K.X_MAX, S[k]); });
    S.N = geheel(o.N, S.X + 1, K.N_MAX, 31); S.zN = geheel(o.zN, S.zX + 1, K.N_MAX, 31);
    // soort en alleSoort worden niet hersteld: de app begint altijd met zo weinig mogelijk rijen.
    S.perfect = o.perfect === true; S.paarOpen = o.paarOpen !== false;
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
    var tekst = 'Getallen van 1 tot en met', id = 'in-' + kN, wacht = 0;
    var inp = el('input', { id: id, type: 'text', inputmode: 'numeric', autocomplete: 'off' }), fout = el('p', { 'class': 'fouttekst', role: 'alert', hidden: true });
    var af = el('button', { type: 'button', 'aria-label': tekst + ', 1 minder' }, [icoon('min')]), op = el('button', { type: 'button', 'aria-label': tekst + ', 1 meer' }, [icoon('plus')]);
    var schuif = el('input', { type: 'range', 'class': 'schuif', 'aria-label': tekst, max: K.N_MAX, step: 1 }), veld = el('fieldset', { 'class': 'keuze smal' }, [el('legend', { tekst: 'Hoeveel getallen in een rij? (kolommen)' })]), opties = [];
    function zet(v) { S[kN] = v; fout.hidden = true; bewaar(); na(); }
    houdVast(af, function () { if (S[kN] > S[kX] + 1) zet(S[kN] - 1); }); houdVast(op, function () { if (S[kN] < K.N_MAX) zet(S[kN] + 1); });
    // Hooguit één keer per beeld opnieuw tekenen terwijl de vinger schuift.
    schuif.addEventListener('input', function () { if (!wacht) wacht = requestAnimationFrame(function () { wacht = 0; if (+schuif.value !== S[kN]) zet(+schuif.value); }); });
    inp.addEventListener('focus', function () { inp.select(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
    inp.addEventListener('change', function () {
      var v = /^\s*\d+\s*$/.test(inp.value) ? Number(inp.value) : NaN;
      if (v > S[kX] && v <= K.N_MAX) zet(v); else { inp.value = S[kN]; fout.textContent = 'Kies een getal van ' + (S[kX] + 1) + ' tot en met ' + K.N_MAX + '.'; fout.hidden = false; }
    });
    plek.appendChild(el('div', { 'class': 'stap' }, [el('label', { 'for': id, tekst: tekst }), el('div', { 'class': 'teller' }, [af, inp, op]), schuif, fout]));
    for (var x = K.X_MIN; x <= K.X_MAX; x++) opties.push([x, x]);
    var toonX = keuzes(veld, 'per-rij-' + kX, opties, kX, function () { if (S[kN] <= S[kX]) S[kN] = S[kX] + 1; fout.hidden = true; bewaar(); na(); });
    plek.appendChild(veld);
    return function () { inp.value = S[kN]; schuif.min = S[kX] + 1; schuif.value = S[kN]; af.disabled = S[kN] <= S[kX] + 1; op.disabled = S[kN] >= K.N_MAX; toonX(); };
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
    if (l.perfect) return el('span', { 'class': 'status goed' }, [icoon('ja'), ' Past precies: elk paar staat er 1 keer in']);
    if (l.bewezen) return el('span', { 'class': 'status goed' }, [icoon('ja'), l.soort === 'dek' ? ' Minder rijen kan niet. Dat is bewezen' : ' Meer rijen kan niet. Dat is bewezen']);
    return el('span', { 'class': 'status open' }, [icoon('vraag'), l.soort === 'dek' ? ' Kortste lijst die bekend is. Minder dan ' + K.getal(l.grens) + ' kan zeker niet' : ' Langste lijst die gevonden is. Meer dan ' + K.getal(l.grens) + ' kan zeker niet']);
  }

  // ---------- Eén lijst ----------
  var nu, rijenNu, gekozen = [], zichtbaar = 40, alleenRaak = false, vanAlle = false, scrolAlle = 0, gereed = '', draai = { start: 0, stap: 0 };
  var toonTellers;
  function toonRijen() {
    nu = K.lijst(G, S.N, S.X, S.soort, gereed); rijenNu = nu.rijen(); gekozen = []; zichtbaar = 40; alleenRaak = false; draai = { start: 0, stap: 0 };
    toonTellers(); $('terug-alle').hidden = !vanAlle;
    var totaal = K.paren(S.N), samen = rijenNu.length * K.paren(S.X), zin;
    if (nu.perfect) zin = 'Er zijn ' + K.getal(totaal) + ' paren. Ze staan allemaal precies 1 keer in de lijst.';
    else if (S.soort === 'dek') { var dub = 0; K.telParen(rijenNu).forEach(function (a) { if (a > 1) dub++; }); zin = 'Er zijn ' + K.getal(totaal) + ' paren. Ze staan allemaal in de lijst. ' + (dub === 1 ? '1 paar staat' : K.getal(dub) + ' paren staan') + ' er vaker dan 1 keer in. ' + (K.preciesOnbekend(nu) ? 'Of het ook kan met elk paar precies 1 keer, is nog niet bekend.' : 'Elk paar precies 1 keer kan hier niet.'); }
    else zin = K.getal(samen) + ' van de ' + K.getal(totaal) + ' paren staan in de lijst, elk precies 1 keer. ' + (totaal - samen === 1 ? '1 paar ontbreekt' : K.getal(totaal - samen) + ' paren ontbreken') + '.';
    vul($('antwoord'), [el('p', { 'class': 'groot' }, [K.getal(nu.aantal) + ' ', el('small', { tekst: nu.aantal === 1 ? 'rij' : 'rijen' })]), el('p', {}, [status(nu)]), el('p', { tekst: zin })]);
    $('vraag').textContent = S.soort === 'dek' || nu.perfect ? 'De vraag: hoeveel rijen heb je minstens nodig om alle paren in de lijst te krijgen?' : 'Dit is een extra lijst met een andere vraag: hoeveel rijen kun je maken zonder dat een paar dubbel voorkomt? Niet alle paren staan er dan in.';
    if (!nu.perfect) $('antwoord').appendChild(el('div', { 'class': 'knoppen' }, [knop(S.soort === 'dek' ? 'Extra: een lijst zonder dubbele paren' : 'Terug naar de lijst met alle paren', function () { S.soort = S.soort === 'dek' ? 'pak' : 'dek'; bewaar(); toonRijen(); $('antwoord').querySelector('button').focus({ preventScroll: true }); })]));
    var u = K.uitleg(nu);
    vul($('uitleg'), u.stappen.map(function (s) { return el('li', {}, [s.tekst, el('span', { 'class': 'som', tekst: s.som })]); }));
    $('slot').textContent = u.slot;
    $('lijstkop').textContent = 'De lijst: ' + K.getal(nu.aantal) + (nu.aantal === 1 ? ' rij' : ' rijen') + ' van ' + S.X + ' getallen';
    $('lijsttekst').textContent = 'Tik op een getal. Het wordt dan overal rood. Tik daarna op nog een getal, dan zie je in welke rij ze samen staan.';
    [['n-min', -1], ['n-plus', 1]].forEach(function (x) { var n = S.N + x[1], kan = n > S.X && n <= K.N_MAX; $(x[0]).disabled = !kan; $(x[0]).textContent = kan ? '1 tot en met ' + n : x[1] < 0 ? 'Kleiner kan niet' : 'Groter kan niet'; });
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
      else t = !raak.length ? a + ' en ' + b + ' staan in deze lijst niet samen in een rij.' : a + ' en ' + b + ' staan ' + raak.length + ' keer samen: in rij ' + en(nrs) + '.';
      vul(balk, [el('p', { tekst: t }), el('div', { 'class': 'knoppen' }, (raak.length ? [knop(alleenRaak ? 'Toon alle rijen' : raak.length === 1 ? 'Toon alleen deze rij' : 'Toon alleen deze rijen', function () { alleenRaak = !alleenRaak; toonLijst(); })] : []).concat([knop('Rood weghalen', function () { gekozen = []; alleenRaak = false; toonLijst(); })]))]);
    }
    if (!raak.length) alleenRaak = false;
    var toon = alleenRaak ? raak : rijenNu.map(function (_, i) { return i; }).slice(0, zichtbaar), set = new Set(raak);
    tabel($('lijst'), S.X, toon.map(function (i) { return { nr: i + 1, rij: rijenNu[i], raak: set.has(i) }; }), new Set(gekozen));
    var over = rijenNu.length - zichtbaar, knoppen = [];
    if (!alleenRaak && over > 0) {
      if (over > 100) knoppen.push(knop('Laat nog 100 rijen zien', function () { zichtbaar += 100; toonLijst(); }));
      knoppen.push(knop('Laat alle ' + K.getal(rijenNu.length) + ' rijen zien', function () { zichtbaar = rijenNu.length; toonLijst(); }));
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
  // Beginrij als vorm op een of meer cirkels; elke draai geeft de volgende rij. Het beeld wordt één keer opgebouwd, draaien verplaatst alleen de vorm.
  function hoofdletter(t) { return t.slice(0, 3) === 'één' ? 'Eén' + t.slice(3) : t.charAt(0).toUpperCase() + t.slice(1); }
  function toonCirkel() {
    var plek = $('draaien'), g = nu.gekozen; plek.hidden = $('ookvoor').hidden = !g; if (!g) return;
    var N = S.N, m = K.plekken(N, g), M = 230, stap = g.c > 1 ? Math.min(42, 140 / (g.c - 1)) : 0, rij0 = g.s[draai.start], rond = K.stappen(rij0, N, g), alleRond = g.s.map(function (r) { return K.stappen(r, N, g); });
    function straal(n) { return 200 - Math.floor((n - 1) / m) * stap; }
    function xy(n) { if (n > m * g.c) return [M, M]; var h = (n - 1) % m / m * 2 * Math.PI - Math.PI / 2; return [M + straal(n) * Math.cos(h), M + straal(n) * Math.sin(h)]; }
    function dik(n) { return n > m * g.c ? 15 : Math.max(3.5, Math.min(g.c > 1 ? 13 : 15, 3.1 * straal(n) / m * .85)); }
    var c = svg('svg', { viewBox: '0 0 460 460', 'class': 'cirkel', role: 'img' }), vorm = svg('polygon', { 'class': 'vorm pak' }), regel = el('p', { 'class': 'som', 'aria-live': 'polite' }), ballen = [], ra = g.c > 1 ? 15 : 17;
    for (var i = 0; i < g.c; i++) c.appendChild(svg('circle', { 'class': 'ring', cx: M, cy: M, r: 200 - i * stap }));
    c.appendChild(vorm);
    for (var n = 1; n <= N; n++) { var p = xy(n), f = dik(n); c.appendChild(svg('circle', { 'class': 'punt', cx: p[0], cy: p[1], r: f })); if (f >= 10) c.appendChild(svg('text', { x: p[0], y: p[1], 'font-size': f * 1.05 }, n)); }
    rij0.forEach(function (n) { var vast = n > m * g.c, b = svg('g', { 'class': vast ? '' : 'pak' }), t = svg('text', { 'class': 'aan', 'font-size': ra }); (vast ? [] : [svg('circle', { r: 30, 'class': 'greep' })]).concat([svg('circle', { r: ra, 'class': 'punt aan' }), t]).forEach(function (x) { b.appendChild(x); }); c.appendChild(b); ballen.push([b, t]); });
    function stand() {
      var rij = rij0.map(function (n) { return K.draai(n, draai.stap, N, g); }), net = rij.slice().sort(function (a, b) { return a - b; }), pt = rij.map(xy), mx = 0, my = 0;
      pt.forEach(function (p) { mx += p[0] / pt.length; my += p[1] / pt.length; });
      vorm.setAttribute('points', pt.slice().sort(function (a, b) { return Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx); }).map(function (p) { return p.join(); }).join(' '));
      rij.forEach(function (n, i) { ballen[i][0].setAttribute('transform', 'translate(' + pt[i].join() + ')'); ballen[i][1].textContent = n; });
      c.setAttribute('aria-label', hoofdletter(K.naamGereedschap(g.c, g.b)) + '. De rode vorm verbindt ' + en(net) + '.');
      regel.textContent = (draai.stap ? draai.stap + (draai.stap === 1 ? ' plek gedraaid: ' : ' plekken gedraaid: ') : 'Beginrij: ') + net.join('  ');
    }
    function zet(n) { draai.stap = (n % rond + rond) % rond; stand(); }
    // Draaien met de vinger: pak een rode bal of de vorm. Daarbuiten blijft vegen gewoon de pagina scrollen.
    var pakt = null;
    function hoek(e) { var r = c.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }
    c.addEventListener('touchstart', function (e) { if (e.touches.length === 1 && e.target.closest('.pak')) e.preventDefault(); }, { passive: false });
    c.addEventListener('pointerdown', function (e) { if (pakt || !e.target.closest('.pak')) return; pakt = { id: e.pointerId, hoek: hoek(e), som: 0, van: draai.stap }; c.setPointerCapture(e.pointerId); c.classList.add('bezig'); });
    c.addEventListener('pointermove', function (e) {
      if (!pakt || e.pointerId !== pakt.id) return;
      var h = hoek(e), d = h - pakt.hoek; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      pakt.hoek = h; pakt.som += d; var n = pakt.van + Math.round(pakt.som / (2 * Math.PI) * m); if ((n - draai.stap) % rond) zet(n);
    });
    ['pointerup', 'pointercancel'].forEach(function (w) { c.addEventListener(w, function (e) { if (pakt && e.pointerId === pakt.id) { pakt = null; c.classList.remove('bezig'); } }); });

    var manieren = nu.gereedschap.length > 1 ? [el('p', { tekst: 'Deze lijst kun je op ' + nu.gereedschap.length + ' manieren maken. Kies een gereedschap:' }), el('div', { 'class': 'knoppen' }, nu.gereedschap.map(function (x, i) {
      var b = knop(hoofdletter(K.naamGereedschap(x.c, x.b)), function () { gereed = K.soortGereedschap(x); toonRijen(); plek.querySelectorAll('.knoppen')[0].children[i].focus({ preventScroll: true }); }, x === g ? 'hoofd' : ''); b.setAttribute('aria-pressed', x === g); return b; }))] : [];
    var beginnen = g.s.length > 1 ? [el('p', { tekst: 'Voor deze lijst heb je ' + g.s.length + ' beginrijen nodig. Kies er een:' }), el('div', { 'class': 'knoppen', 'data-begin': '' }, g.s.map(function (x, i) { var b = knop(String(i + 1), function () { draai = { start: i, stap: 0 }; toonCirkel(); plek.querySelector('[data-begin]').children[i].focus({ preventScroll: true }); }, i === draai.start ? 'hoofd' : ''); b.setAttribute('aria-label', 'Beginrij ' + (i + 1)); b.setAttribute('aria-pressed', i === draai.start); return b; }))] : [];
    var leg = g.c === 1 ? 'Zet de getallen 1 tot en met ' + m + ' in een cirkel.' : 'Maak ' + K.naamGereedschap(g.c, 0) + ' in elkaar, met ' + m + ' getallen op elke cirkel. Op de buitenste staan 1 tot en met ' + m + ', op de volgende ' + (m + 1) + ' tot en met ' + 2 * m + (g.c > 2 ? ', enzovoort.' : '.');
    var vroeg = alleRond.filter(function (x) { return x < m; }), soorten = Array.from(new Set(vroeg)), waarom;
    if (g.c === 1) waarom = 'Tel langs de cirkel hoeveel stappen er tussen twee rode ballen zitten. Dat is hun afstand. Elke afstand komt maar 1 keer voor' + (g.s.length > 1 ? ', ook als je alle beginrijen vergelijkt' : '') + '. Bij het draaien blijft de afstand gelijk. Daarom komt een paar nooit terug.' + (g.b ? ' De bal in het midden komt bij het draaien elk ander getal precies 1 keer tegen.' : '');
    else waarom = 'Let bij twee rode ballen op twee dingen: op welke cirkels ze staan, en hoeveel plekken ze uit elkaar staan. Die combinatie komt in alle beginrijen samen maar 1 keer voor. Bij het draaien verandert ze niet. Daarom komt een paar nooit terug.' + (g.b ? ' De bal in het midden komt bij het draaien elk ander getal precies 1 keer tegen.' : '');
    if (vroeg.length) waarom += ' ' + (vroeg.length === 1 ? 'Eén beginrij is' : vroeg.length + ' beginrijen zijn') + ' eerder rond: daar staan ballen even ver uit elkaar. Daar stop je al na ' + en(soorten) + ' plekken.';
    var meet = g.c === 1 ? [el('details', {}, [el('summary', { tekst: 'Controleer het zelf: alle afstanden' }), el('p', { tekst: 'Op een cirkel met ' + m + ' getallen bestaan de afstanden 1 tot en met ' + Math.floor(m / 2) + '. Ze komen allemaal voor:' }), el('ul', { 'class': 'afstanden' }, K.afstanden(N, g).map(function (a) { return el('li', {}, [el('b', { tekst: a.afstand }), ' ' + a.a + ' en ' + a.b + (g.s.length > 1 ? ' (beginrij ' + (a.begin + 1) + ')' : '')]); }))])] : [];
    vul(plek, [el('h3', { tekst: 'Zo maak je deze lijst zelf' })].concat(manieren, [el('ol', { 'class': 'doe' }, [
      el('li', { tekst: leg + (g.b ? ' Leg ' + N + ' in het midden.' : '') }),
      el('li', { tekst: 'Neem de rij ' + en(rij0) + '. Trek lijnen tussen die getallen. Dat is de rode vorm.' }),
      el('li', { tekst: 'Draai de vorm 1 plek verder. De rode ballen geven nu de volgende rij aan.' + (g.c > 1 ? ' Op elke cirkel schuiven de ballen tegelijk 1 plek op.' : '') + (g.b ? ' De bal in het midden blijft liggen.' : '') }),
      el('li', { tekst: 'Ga door tot de vorm weer op dezelfde getallen staat.' + (g.s.length > 1 ? ' Doe dat met elke beginrij.' : '') })])], beginnen, [
      el('p', { 'class': 'uitlegtekst', tekst: 'Pak een rode bal met je vinger en draai. Of gebruik de knoppen.' }), c, regel,
      el('div', { 'class': 'knoppen' }, [knop('Draai 1 plek verder', function () { zet(draai.stap + 1); }, 'hoofd', 'draai'), knop('1 plek terug', function () { zet(draai.stap - 1); })]),
      el('p', { tekst: g.s.length === 1 ? 'De vorm kan op ' + rond + ' plekken staan. Dat zijn ' + rond + ' rijen.' : 'Tel alle beginrijen samen: ' + Array.from(new Set(alleRond)).map(function (x) { var k = alleRond.filter(function (y) { return y === x; }).length; return k > 1 ? k + ' × ' + x : x; }).join(' + ') + ' = ' + K.getal(nu.aantal) + ' rijen.' }),
      el('h3', { tekst: 'Waarom komt geen paar dubbel voor?' }), el('p', { tekst: waarom })], meet));
    stand(); toonOokVoor(g);
  }
  // Bij welke andere aantallen werkt hetzelfde gereedschap?
  function toonOokVoor(g) {
    var X = S.X, r = K.ookVoor(G, X, g.c, g.b), naam = K.naamGereedschap(g.c, g.b), soort = K.soortGereedschap(g), uit = [];
    function kies(N, x, type, tekst) { var b = knop(tekst || String(N), function () { S.soort = 'dek'; S.N = N; S.X = x; gereed = type; bewaar(); toonRijen(); $('draaien').scrollIntoView({ block: 'start' }); }, N === S.N && x === X && type === soort ? 'hoofd' : ''); b.setAttribute('aria-label', 'Bekijk 1 tot en met ' + N + ', ' + x + ' per rij, met ' + K.naamGereedschap.apply(null, type.split(',').map(Number))); return b; }
    function groep(kl, ic, kop, knoppen, tekst) { uit.push(el('div', { 'class': 'groep' }, [el('span', { 'class': 'status ' + kl }, [icoon(ic), ' ' + kop])].concat(knoppen))); if (tekst) uit.push(el('p', { tekst: tekst })); }
    function getallen(w) { return r.filter(w).map(function (x) { return x.N; }); }
    var ja = getallen(function (x) { return x.oordeel === 'ja'; }), anders = r.filter(function (x) { return x.oordeel !== 'ja' && x.bestaat; }), open = getallen(function (x) { return x.oordeel === 'open'; });
    groep('goed', 'ja', ja.length === 1 ? (open.length ? 'Tot nu toe alleen bij dit aantal' : 'Alleen bij dit aantal') : 'Ja, bij deze aantallen', ja.map(function (N) { return kies(N, X, soort); }));
    if (anders.length) groep('nee', 'nee', 'Deze maak je met ander gereedschap', anders.map(function (x) { return kies(x.N, X, K.soortGereedschap(x.anders), x.N + ': ' + K.naamGereedschap(x.anders.c, x.anders.b)); }));
    var redenen = [['verdelen', 'De getallen zijn niet gelijk over de cirkels te verdelen'], ['afstanden', 'Het aantal afstanden op de cirkel past niet bij rijen van ' + X], ['nagerekend', 'De som komt uit, maar met dit gereedschap lukt het toch niet. Dat is bewezen, of de computer heeft alle mogelijkheden geprobeerd'], ['lijst', 'Met geen enkel gereedschap: een lijst die precies past bestaat niet']];
    var zin = redenen.map(function (w) { return [w[1], getallen(function (x) { return x.reden === w[0]; })]; }).filter(function (w) { return w[1].length; });
    if (zin.length) uit.push(el('h3', { tekst: 'Waarom niet bij de andere?' }), el('dl', { 'class': 'feiten' }, [].concat.apply([], zin.map(function (w) { return [el('dt', { tekst: en(w[1]) }), el('dd', { tekst: w[0] + '.' })]; }))));
    if (open.length) groep('open', 'vraag', 'Nog niet gevonden: ' + en(open), [], 'De computer vond hier niets met dit gereedschap, maar het is niet bewezen dat het niet kan.');
    if (g.c === 1 && !g.b) uit.push(el('h3', { tekst: 'De regel' }), el('p', { tekst: 'In een rij van ' + X + ' zitten ' + K.paren(X) + ' paren, dus ' + K.paren(X) + ' afstanden. Op een cirkel met ' + (K.paren(X) * 2 + 1) + ' getallen bestaan ook ' + K.paren(X) + ' afstanden: genoeg voor 1 beginrij. Voor elke volgende beginrij heb je ' + 2 * K.paren(X) + ' getallen meer nodig. Zo kom je bij ' + en([1, 2, 3].map(function (k) { return k * 2 * K.paren(X) + 1; })) + ', enzovoort. Met een extra korte beginrij, waarin de ballen even ver uit elkaar staan, kom je bij ' + en([1, 2, 3].map(function (k) { return k * 2 * K.paren(X) + X; })) + ', enzovoort. Of het dan echt lukt, moet je proberen.' }));
    var elders = []; for (var x = K.X_MIN; x <= K.X_MAX; x++) if (x !== X) { var j = K.ookVoor(G, x, g.c, g.b).filter(function (y) { return y.oordeel === 'ja'; }); if (j.length) elders.push(el('div', { 'class': 'groep' }, [el('span', { 'class': 'status' }, [x + ' getallen in een rij'])].concat(j.map(function (y) { return kies(y.N, x, soort); })))); }
    if (elders.length) uit.push(el('details', {}, [el('summary', { tekst: 'Hetzelfde gereedschap, met kortere of langere rijen' })].concat(elders)));
    vul($('ookvoor'), [el('h3', { tekst: 'Werkt dit ook bij andere aantallen?' }), el('p', { tekst: 'Je gereedschap is nu: ' + naam + '. Hieronder staan alle aantallen tot en met ' + K.N_MAX + ' waarbij de delingen uitkomen, met ' + X + ' getallen in een rij.' })].concat(uit));
  }

  // ---------- Alle lijsten ----------
  var toonKolommen;
  function openLijst(N, X, soort, type) { gereed = type || ''; scrolAlle = window.pageYOffset; vanAlle = S.tab === 'alle'; S.N = N; S.X = X; S.soort = soort; toonTab('rijen'); }
  function toonAlle() {
    toonKolommen(); $('alleen-perfect').checked = S.perfect; $('zonder-dubbel').checked = S.alleSoort === 'pak';
    var X = S.alleX, p = K.perfecteAantallen(G, X), alle = [];
    // De passende lijsten, gegroepeerd op het eenvoudigste gereedschap.
    function perStuk() {
      var per = new Map(); p.ja.forEach(function (N) { var g = K.lijst(G, N, X, 'dek').gereedschap[0], k = K.soortGereedschap(g); if (!per.has(k)) per.set(k, []); per.get(k).push(N); });
      return Array.from(per.keys()).sort().map(function (k) { return el('div', { 'class': 'groep' }, [el('span', {}, [hoofdletter(K.naamGereedschap.apply(null, k.split(',').map(Number)))])].concat(per.get(k).map(function (N) { var b = knop(String(N), function () { openLijst(N, X, 'dek', k); }); b.setAttribute('aria-label', 'Bekijk 1 tot en met ' + N); return b; }))); });
    }
    function groep(soort, ic, tekst, r) { return r.length ? [el('div', { 'class': 'groep' }, [el('span', { 'class': 'status ' + soort }, [icoon(ic), ' ' + tekst])].concat(r.map(function (N) { var b = knop(String(N), function () { openLijst(N, X, S.alleSoort); }); b.setAttribute('aria-label', 'Bekijk 1 tot en met ' + N); return b; })))] : []; }
    vul($('patroon'), [el('h3', { tekst: 'Wanneer past het precies, met ' + X + ' getallen in een rij?' }),
      el('p', { tekst: 'Twee delingen moeten zonder rest uitkomen. Neem als voorbeeld de getallen 1 tot en met ' + p.ja[0] + ':' }), el('ol', { 'class': 'doe' }, [
        el('li', { tekst: 'Getal 1 heeft ' + (p.ja[0] - 1) + ' andere getallen, en ontmoet er ' + (X - 1) + ' in elke rij: ' + (p.ja[0] - 1) + ' ÷ ' + (X - 1) + ' = ' + (p.ja[0] - 1) / (X - 1) + '.' }),
        el('li', { tekst: 'Er zijn ' + K.getal(K.paren(p.ja[0])) + ' paren, en in één rij zitten er ' + K.paren(X) + ': ' + K.getal(K.paren(p.ja[0])) + ' ÷ ' + K.paren(X) + ' = ' + K.getal(K.paren(p.ja[0]) / K.paren(X)) + '.' })]), el('p', { tekst: 'Komen allebei de delingen uit? Dan is er een kans dat het precies past. Zeker is het nog niet:' })].concat(
      [el('p', { 'class': 'status goed' }, [icoon('ja'), ' Past precies. Dit gereedschap heb je nodig:'])], perStuk(), groep('nee', 'nee', 'De delingen komen uit, maar het is bewezen dat het toch niet kan', p.nee), groep('open', 'vraag', 'De delingen komen uit, maar het is nog niet bekend of het kan (maart 2024)', p.onbekend)));
    for (var N = X + 1; N <= K.N_MAX; N++) { var l = K.lijst(G, N, X, S.alleSoort); if (!S.perfect || l.perfect) alle.push(l); }
    $('alle-telling').textContent = alle.length + (alle.length === 1 ? ' lijst' : ' lijsten') + ' met ' + X + ' getallen in een rij. Tik op een lijst om alle rijen en de uitleg te zien.';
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
    $('doel').textContent = 'Maak rijen van ' + X + ' getallen, tot alle paren in je lijst staan. Een paar is twee getallen die samen in één rij staan. Het kan met ' + K.getal(l.aantal) + ' rijen. Lukt het jou ook?';
    balGrid($('kies'), N, function (n) { return keuze.indexOf(n) >= 0 ? 'aan' : keuze.some(function (k) { return samen(k, n); }) ? 'samen' : ''; });
    $('h-kies').textContent = keuze.length === X ? 'Je rij is vol' : keuze.length ? 'Kies nog ' + (X - keuze.length) + (X - keuze.length === 1 ? ' getal' : ' getallen') : 'Tik op ' + X + ' getallen voor je rij';
    vul($('vakjes'), Array.from({ length: X }, function (_, i) { var n = keuze[i]; return n === undefined ? el('span', { 'class': 'bal leeg' }) : el('button', { type: 'button', 'class': 'bal aan', 'aria-label': 'Haal ' + n + ' weg', tekst: n, klik: function () { keuze.splice(i, 1); toonZelf(); } }); }));
    $('rij-klaar').disabled = keuze.length !== X; $('rij-leeg').disabled = !keuze.length;
    var klaar = m.size === totaal;
    $('stand').textContent = klaar ? 'Klaar! Alle ' + K.getal(totaal) + ' paren staan in je lijst, met ' + K.getal(r.length) + ' rijen. ' + (r.length < l.aantal ? 'Dat is beter dan de beste lijst in deze app!' : r.length === l.aantal ? (l.bewezen ? 'Knap, minder kan niet.' : 'Knap, net zo goed als de beste bekende lijst.') : 'Het kan met ' + K.getal(r.length - l.aantal) + (r.length - l.aantal === 1 ? ' rij' : ' rijen') + ' minder.')
      : K.getal(m.size) + ' van de ' + K.getal(totaal) + ' paren staan in je lijst. Je hebt ' + K.getal(r.length) + (r.length === 1 ? ' rij. ' : ' rijen. ') + (dub ? (dub === 1 ? '1 paar staat' : K.getal(dub) + ' paren staan') + ' er dubbel in.' : 'Geen enkel paar staat dubbel.');
    $('voortgang').max = totaal; $('voortgang').value = m.size;
    var nog = [], a, b;
    if (klaar) $('nog').textContent = '';
    else if (keuze.length) { a = keuze[keuze.length - 1]; for (b = 1; b <= N; b++) if (b !== a && !samen(a, b)) nog.push(b); $('nog').textContent = nog.length ? 'Getal ' + a + ' moet nog samen staan met ' + en(nog) + '.' : 'Getal ' + a + ' heeft al met alle andere getallen in een rij gestaan.'; }
    else { for (a = 1; a < N && nog.length < 9; a++) for (b = a + 1; b <= N && nog.length < 9; b++) if (!samen(a, b)) nog.push(a + ' met ' + b); $('nog').textContent = r.length ? 'Deze paren ontbreken nog: ' + nog.slice(0, 8).join(', ') + (totaal - m.size > 8 ? ' en meer.' : '.') : 'Hier komen jouw rijen te staan.'; }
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
  function toonRekenen() { venster($('som'), S.som, 'Typ een som'); vul($('uitkomst'), [el('p', { 'class': 'uitlegtekst', tekst: 'Typ een som en druk op =. Je ziet dan het antwoord, en wat er bijzonder aan is.' })]); }
  function toonUitkomst() {
    var a; try { a = K.bereken(S.som); } catch (e) { vul($('uitkomst'), [el('p', { 'class': 'status open', tekst: e.message })]); return; }
    var w = K.waarde(a), heel = a.n === 1, uit = [], f = K.achterSom(S.som), st = a.n && !heel ? K.staart(a.t, a.n) : null, kop = (a.n && (heel || (st && !st.groep && st.vast.length <= 10)) ? '= ' : 'ongeveer ') + K.getal(w);
    uit.push(el('p', { 'class': 'groot', tekst: kop }));
    if (a.n && !heel) {
      f.push({ kop: 'Als breuk', tekst: (a.t < 0 ? '−' : '') + K.getal(Math.abs(a.t)) + '/' + K.getal(a.n) + (Math.abs(a.t) > a.n ? ' = ' + (a.t < 0 ? '−' : '') + K.getal(Math.floor(Math.abs(a.t) / a.n)) + ' en ' + K.getal(Math.abs(a.t) % a.n) + '/' + K.getal(a.n) : '') });
      if (st && st.groep) f.push({ kop: 'De cijfers achter de komma', tekst: st.groep.length === 1 ? 'Het cijfer ' + st.groep + ' komt steeds terug, zonder einde.' : st.groep.length <= 60 ? 'Deze ' + st.groep.length + ' cijfers komen steeds terug, zonder einde: ' + st.groep + '.' : 'Na ' + st.groep.length + ' cijfers begint dezelfde rij cijfers weer opnieuw.' });
      else if (st) f.push({ kop: 'De cijfers achter de komma', tekst: 'Na ' + st.vast.length + (st.vast.length === 1 ? ' cijfer' : ' cijfers') + ' houdt het op. Dat komt doordat je ' + K.getal(a.n) + ', het onderste getal van de breuk, kunt maken door alleen tweeën en vijven te vermenigvuldigen.' });
    } else if (!a.n) f.push({ kop: 'Afgerond', tekst: 'Het precieze antwoord heeft te veel cijfers om te laten zien. Dit is het afgeronde antwoord.' });
    if (heel) f = f.concat(K.achterGetal(a.t));
    if (f.length) uit.push(el('h3', { tekst: 'Wat is er bijzonder aan?' }), feiten(f));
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
  function toonReeksen() { venster($('reeks'), S.reeks && S.reeks.split(' ').join('   ·   '), 'Typ het eerste getal'); vul($('reeksuit'), [el('p', { 'class': 'uitlegtekst', tekst: 'Typ minstens 3 getallen waar een patroon in zit, bijvoorbeeld 2, 4, 6. Druk na elk getal op “nog een getal”. Ben je klaar? Druk dan op “wat komt hierna?”.' })]); }
  function toonReeksuit() {
    var r = S.reeks.trim().split(' ').filter(function (x) { return /\d/.test(x); }).map(function (x) { return Number(x.replace('−', '-').replace(',', '.')); }), p = K.reeks(r), uit = [];
    if (p.fout) uit.push(el('p', { 'class': 'status open', tekst: p.fout }));
    else uit.push(el('h3', { tekst: p.naam }), el('p', { tekst: p.tekst }), el('p', { tekst: 'Dit komt hierna:' }), el('p', { 'class': 'groot', tekst: p.volgende.map(K.getal).join(' · ') }));
    if (p.lagen && p.lagen.length > 1) uit.push(el('h3', { tekst: 'De verschillen' }), el('p', { tekst: 'Onder elke twee getallen zie je hoeveel erbij komt of eraf gaat.' }), el('div', { 'class': 'schema' }, p.lagen.map(function (l) { return el('div', {}, l.map(function (x) { return el('span', { tekst: K.getal(x) }); })); })));
    if (!p.fout) uit.push(el('p', { 'class': 'uitlegtekst', tekst: 'Er kunnen ook andere patronen passen. Dit is het eenvoudigste dat de app vindt.' }));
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
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { vanAlle = false; gereed = ''; S.soort = 'dek'; toonTab(b.getAttribute('data-tab')); }); });
  function blader(d) { var n = S.N + d; if (n > S.X && n <= K.N_MAX) { S.N = n; bewaar(); toonRijen(); } }
  houdVast($('n-min'), function () { blader(-1); }); houdVast($('n-plus'), function () { blader(1); });
  (function (v) { // vegen over het gele vak: naar links is verder, naar rechts is terug
    var b = null;
    v.addEventListener('pointerdown', function (e) { b = e.isPrimary && e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    v.addEventListener('pointerup', function (e) { if (!b || !e.isPrimary) return; var x = e.clientX - b.x, y = e.clientY - b.y; b = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) blader(x < 0 ? 1 : -1); });
    v.addEventListener('pointercancel', function () { b = null; });
  })($('veegvlak'));
  $('paaruitleg').open = S.paarOpen; $('paaruitleg').addEventListener('toggle', function () { S.paarOpen = this.open; bewaar(); });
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
  toetsen($('toetsen-reeks'), [['7'], ['8'], ['9'], ['C', 'C', 'doe', 'Alles wissen'], ['4'], ['5'], ['6'], ['+/−', '±', 'doe', 'onder nul of boven nul'], ['1'], ['2'], ['3'], [','], ['0'], ['nog een getal', ' ', 'is breed'], [' ', '<', 'doe', 'Laatste wissen'], ['wat komt hierna?', '=', 'is heel']], drukReeks);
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
