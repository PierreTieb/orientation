/* Fabrique une partie complète à partir du code à 4 lettres.
   Le même code doit donner EXACTEMENT la même partie sur tous les téléphones (aucun serveur) :
   - hasard semé par le code, jamais Math.random ;
   - sinus, cosinus et angles arrondis aussitôt (leur dernière décimale varie d'un navigateur à l'autre) ;
   - nombre d'essais fixe, jamais une limite de temps.
   Toute modification de ce fichier change les parcours : tous les appareils doivent avoir la même version. */
(function () {
  const { PLOTS, CENTRE } = window.Plots;
  const NB = 6, NB_SYMB = 15;
  const ETAPES = 4, DUELS = [2, 3];                   // étapes où les équipes arrivent par deux
  const BANDES = [[15, 20], [25, 35], [35, 45], [45, 55]];  // distance annoncée, en m, étape par étape
  const FINALE = [[30, 45], [30, 45], [30, 50]];

  // ---------- Code de partie : 3 lettres d'information + 1 lettre de contrôle ----------
  const ABC = 'BCDFGHJKLMNPQRSTVWXZ';                 // sans voyelles : jamais de mot
  const GRAINES = 44, NB_CAPS = 180;                  // cap de la touche de 2° en 2°
  const MUL = 2963, DEC = 1777, INV = inverse(MUL, 8000);
  const POIDS = [3, 7, 9];
  const INTERDITS = /NTM|FDP|PTN|CNR/;
  function inverse(a, m) { for (let k = 1; k < m; k++) if (a * k % m === 1) return k; }

  function coder(cap, graine) {
    const v = ((Math.round(cap / 2) % NB_CAPS * GRAINES + graine) * MUL + DEC) % 8000;
    const d = [Math.floor(v / 400), Math.floor(v / 20) % 20, v % 20];
    d.push((d[0] * POIDS[0] + d[1] * POIDS[1] + d[2] * POIDS[2] + 5) % 20);
    return d.map(k => ABC[k]).join('');
  }
  function decoder(code) {
    const t = (code || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (t.length !== 4) return null;
    const d = [...t].map(c => ABC.indexOf(c));
    if (d.includes(-1) || d[3] !== (d[0] * 3 + d[1] * 7 + d[2] * 9 + 5) % 20) return null;
    const v = d[0] * 400 + d[1] * 20 + d[2];
    const p = (v - DEC + 8000) % 8000 * INV % 8000;
    if (p >= GRAINES * NB_CAPS) return null;
    return { code: t, cap: Math.floor(p / GRAINES) * 2, graine: p % GRAINES, p };
  }
  function nouveauCode(cap) {
    let c;
    do c = coder(cap, Math.floor(Math.random() * GRAINES)); while (INTERDITS.test(c));
    return c;
  }

  // ---------- Hasard reproductible (mulberry32) ----------
  function hasard(s) {
    s = s >>> 0;
    const f = () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.ent = n => Math.floor(f() * n);
    f.choix = a => a[f.ent(a.length)];
    f.melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.ent(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return f;
  }

  // ---------- Caps et trajets ----------
  const rond = x => Math.round(x * 1e6) / 1e6;
  const CAPS = [];
  for (let k = 0; k < 36; k++) CAPS.push(k * 10);
  CAPS.push(45, 135, 225, 315);
  const ecart = (a, b) => ((a - b) % 360 + 540) % 360 - 180;   // de b vers a, entre -180 et 180
  const NOMS = { 0: 'Nord', 45: 'Nord-Est', 90: 'Est', 135: 'Sud-Est', 180: 'Sud', 225: 'Sud-Ouest', 270: 'Ouest', 315: 'Nord-Ouest' };

  // Cap (boussole) pour aller de a vers b. capTouche = cap de la ligne A -> B.
  function capReel(a, b, capTouche) {
    return rond(((capTouche - rond(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI)) % 360 + 360) % 360);
  }
  const distReelle = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  // Point atteint en suivant parfaitement une consigne.
  function arrivee(a, cap, dist, capTouche) {
    const t = (capTouche - cap) * Math.PI / 180;
    return { x: a.x + dist * rond(Math.cos(t)), y: a.y + dist * rond(Math.sin(t)) };
  }

  // Trajet entre deux plots : consigne ronde (cap en dizaines ou direction, distance multiple de 5 m)
  // et erreur due à l'arrondi (distance entre le point visé et le vrai plot).
  function trajet(i, j, capTouche) {
    const a = PLOTS[i], b = PLOTS[j], vrai = capReel(a, b, capTouche);
    let cap = 0, best = 999;
    for (const c of CAPS) { const e = Math.abs(ecart(vrai, c)); if (e < best) { best = e; cap = c; } }
    const dist = Math.round(distReelle(a, b) / 5) * 5;
    const e = arrivee(a, cap, dist, capTouche);
    return { de: i, vers: j, cap, dist, err: rond(distReelle(e, b)) };
  }

  function trajets(capTouche, tol) {
    return PLOTS.map((_, i) => PLOTS.map((_, j) => i === j ? null : trajet(i, j, capTouche)).filter(t => t && t.err <= tol));
  }

  // ---------- Partie ----------
  function paires(h, deja) {
    const o = h.melange([0, 1, 2, 3, 4, 5]);
    const p = [[o[0], o[1]], [o[2], o[3]], [o[4], o[5]]].map(x => x.sort((a, b) => a - b));
    return p.some(x => deja.includes(x.join())) ? null : p;
  }

  function essai(h, T) {
    let pos = h.melange(PLOTS.map(p => p.i)).slice(0, NB);
    const departs = pos.slice(), vus = pos.map(p => [p]), deja = [], etapes = [];
    let cout = 0;
    const tot = [0, 0, 0, 0, 0, 0];
    for (let s = 0; s < ETAPES; s++) {
      const [lo, hi] = BANDES[s];
      const C = pos.map((p, e) => T[p].filter(t => t.dist >= lo && t.dist <= hi && !vus[e].includes(t.vers)
        && (s < ETAPES - 1 || CENTRE.includes(t.vers))));
      if (C.some(c => !c.length)) return null;
      let ok = null, duels = null;
      for (let k = 0; k < 12 && !ok; k++) {
        const pris = [], tr = Array(NB).fill(null);
        duels = null;
        if (DUELS.includes(s + 1)) {
          duels = paires(h, deja);
          if (!duels) continue;
          for (const [a, b] of duels) {
            const com = C[a].filter(t => !pris.includes(t.vers) && C[b].some(u => u.vers === t.vers));
            if (!com.length) break;
            tr[a] = h.choix(com); tr[b] = C[b].find(u => u.vers === tr[a].vers); pris.push(tr[a].vers);
          }
        } else {
          for (const e of h.melange([0, 1, 2, 3, 4, 5])) {
            const c = C[e].filter(t => !pris.includes(t.vers));
            if (!c.length) break;
            tr[e] = h.choix(c); pris.push(tr[e].vers);
          }
        }
        if (tr.every(Boolean)) ok = tr;
      }
      if (!ok) return null;
      if (duels) duels.forEach(p => deja.push(p.join()));
      const d = ok.map(t => t.dist);
      cout += 1.5 * (Math.max(...d) - Math.min(...d));
      ok.forEach((t, e) => { cout += t.err * .8; tot[e] += t.dist; vus[e].push(t.vers); });
      pos = ok.map(t => t.vers);
      etapes.push({ trajets: ok, duels });
    }
    cout += 2 * (Math.max(...tot) - Math.min(...tot));
    return { departs, etapes, pos, cout, tot };
  }

  // Finale : deux plots propres à chaque équipe, puis le même dernier plot pour tous (le trésor).
  function finale(h, T, pos) {
    const tresor = h.ent(PLOTS.length);
    if (pos.includes(tresor)) return null;
    const pA = [], pB = [], res = [], tot = [];
    let cout = 0;
    const cible = 105 + 5 * h.ent(5);
    for (const e of h.melange([0, 1, 2, 3, 4, 5])) {
      const L = [];
      for (const a of T[pos[e]]) {
        if (a.dist < FINALE[0][0] || a.dist > FINALE[0][1] || a.vers === tresor || pA.includes(a.vers)) continue;
        for (const b of T[a.vers]) {
          if (b.dist < FINALE[1][0] || b.dist > FINALE[1][1] || b.vers === tresor || b.vers === pos[e] || pB.includes(b.vers)) continue;
          const c = T[b.vers].find(t => t.vers === tresor);
          if (!c || c.dist < FINALE[2][0] || c.dist > FINALE[2][1]) continue;
          if (Math.abs(a.dist + b.dist + c.dist - cible) <= 5) L.push([a, b, c]);
        }
      }
      if (!L.length) return null;
      const r = h.choix(L);
      pA.push(r[0].vers); pB.push(r[1].vers); res[e] = r;
      tot.push(r[0].dist + r[1].dist + r[2].dist);
      cout += (r[0].err + r[1].err + r[2].err) * .8;
    }
    cout += 4 * (Math.max(...tot) - Math.min(...tot));
    return { tresor, trajets: res, cout };
  }

  // Faux indices : pour chaque mauvais symbole, un trajet plausible vers un autre plot.
  function pieges(h, T, vrai, bon) {
    const autres = T[vrai.de].filter(t => t.vers !== vrai.vers);
    const proches = h.melange(autres.filter(t => Math.abs(t.dist - vrai.dist) <= 15));
    const loin = h.melange(autres.filter(t => Math.abs(t.dist - vrai.dist) > 15));
    const L = proches.concat(loin);
    return Array.from({ length: NB_SYMB }, (_, s) => s === bon ? vrai : L[(s - (s > bon)) % L.length]);
  }

  const cache = {};
  function partie(code) {
    const d = decoder(code);
    if (!d) return null;
    if (cache[d.code]) return cache[d.code];
    let best = null, fin = null, tol;
    for (tol of [3, 3.5, 4, 5]) {
      const h = hasard(d.p * 7919 + 17), T = trajets(d.cap, tol);
      best = null;
      for (let k = 0, n = 0; k < 3000 && n < 25; k++) {
        const e = essai(h, T);
        if (e) { n++; if (!best || e.cout < best.cout) best = e; }
      }
      if (!best) continue;
      fin = null;
      for (let k = 0, n = 0; k < 800 && n < 15; k++) {
        const f = finale(h, T, best.pos);
        if (f) { n++; if (!fin || f.cout < fin.cout) fin = f; }
      }
      if (fin) break;
    }
    if (!best || !fin) return null;

    const h = hasard(d.p * 104729 + 5);
    const T = trajets(d.cap, 5);
    const symboles = h.melange(Array.from({ length: NB_SYMB }, (_, k) => k)).slice(0, ETAPES + 1);
    const etapes = best.etapes.map((e, s) => ({
      n: s + 1, symbole: symboles[s], trajets: e.trajets, duels: e.duels,
      indices: e.trajets.map(t => pieges(h, T, t, symboles[s])),
      defi: e.duels && e.duels.map(() => h.ent(1e6)),
      // Code affiché par l'équipe qui a perdu, à taper par l'équipe gagnante.
      codes: e.duels && codesDuel(h),
      enigme: e.duels ? null : e.trajets.map(() => h.ent(1e6))
    }));
    const p = {
      code: d.code, cap: d.cap, tol, departs: best.departs, etapes,
      finale: { symbole: symboles[ETAPES], tresor: fin.tresor, trajets: fin.trajets,
                indices: fin.trajets.map(t => pieges(h, T, t[0], symboles[ETAPES])) },
      totaux: best.tot
    };
    return cache[d.code] = p;
  }
  function codesDuel(h) {
    const c = [];
    while (c.length < NB) { const v = 100 + h.ent(900); if (!c.includes(v)) c.push(v); }
    return c;
  }

  // ---------- Textes ----------
  // Les 8 directions sont données sans degrés.
  const texteCap = cap => NOMS[cap] ? (cap % 90 ? NOMS[cap] : 'plein ' + NOMS[cap]) : 'cap ' + cap + '°';

  // Aide après un mauvais plot : compare le trajet fait (de -> scanné) au trajet demandé.
  function diagnostic(t, scanne, capTouche) {
    const a = PLOTS[t.de], b = PLOTS[t.vers], s = PLOTS[scanne];
    const dd = distReelle(a, s) - distReelle(a, b);
    const da = ecart(capReel(a, s, capTouche), capReel(a, b, capTouche));
    const L = [];
    if (Math.abs(da) > 100) return 'Vous êtes partis du mauvais côté.';
    if (Math.abs(da) > 4) L.push('vous avez dévié vers la ' + (da > 0 ? 'droite' : 'gauche'));
    if (Math.abs(dd) > 4) L.push(dd > 0 ? 'vous êtes allés trop loin' : "vous n'êtes pas allés assez loin");
    const txt = L.join(' et ');
    return txt ? txt[0].toUpperCase() + txt.slice(1) + '.' : 'Reprenez la mesure.';
  }

  window.Parcours = { NB, ETAPES, DUELS, partie, decoder, coder, nouveauCode, hasard, texteCap, NOMS, diagnostic, arrivee, distReelle, capReel, trajets, GRAINES };
})();
