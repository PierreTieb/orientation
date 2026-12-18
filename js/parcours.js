/* Fabrique une partie complète à partir du code à 15 lettres, qui contient tous les réglages du prof.
   Le même code doit donner EXACTEMENT la même partie sur tous les téléphones (aucun serveur) :
   - hasard semé par le code, jamais Math.random ;
   - sinus, cosinus et angles arrondis aussitôt (leur dernière décimale varie d'un navigateur à l'autre) ;
   - nombre d'essais fixe, jamais une limite de temps.
   Toute modification de ce fichier change les parcours : tous les appareils doivent avoir la même version. */
(function () {
  const { BORNES } = window.Plots;
  const NB_SYMB = 15, DUELS_MAX = 3;                   // 3 duels au plus (2 suffisent souvent) : chaque fois une série de questions neuve
  const JAMBES = 60;                                   // Contre la montre : plus de plots que personne n'en trouvera
  // Niveau d'une étape du Repérage (s = 0 pour la première) : 1 = plot voisin au N, E, S ou O ; 2 = NE, SE, SO, NO et des pas ;
  // 3 = angle et des pas, pour toutes les étapes suivantes.
  const niveau = s => Math.min(3, s + 1);
  // Distance à parcourir, en part de la diagonale du terrain (limitée à 60 m). Après l'étape 3, longues et moyennes alternent.
  const BANDES = [null, [.19, .60], [.38, .66], [.54, .88]], FINALE = [.30, .75], MONTRE = [.19, .66];
  const bande = s => s < 3 ? s : 2 + s % 2;
  // Duels : jamais deux étapes de suite (les adversaires changent), donc aux étapes paires, réparties : 2, 4, 6…
  const maxDuels = E => Math.min(DUELS_MAX, E >> 1);
  const etapesDuel = (E, D) => Array.from({ length: D }, (_, k) => 2 * (1 + Math.floor(k * (E >> 1) / D)));

  // ---------- Code de partie : 14 lettres d'information + 1 lettre de contrôle ----------
  const ABC = 'BCDFGHJKLMNPQRSTVWXZ';                  // sans voyelles : jamais de mot
  const LETTRES = 15, GRAINES = 14, NB_CAPS = 180;     // 14 parties par réglage ; cap de la touche de 2° en 2°
  const PAS_CM = [60, 65, 70, 75, 80];
  // Réglages chiffrés : [plus petit, plus grand, valeur de départ]. L'ordre entre dans le code.
  const NOMBRES = { equipes: [2, 12, 6], etapes: [2, 8, 4], duels: [0, DUELS_MAX, 1], duree: [3, 20, 10], plotsChasse: [3, 20, 3] };
  // Réglages oui/non, avec leur valeur de départ. L'ordre entre dans le code.
  const OPTIONS = {
    reperage: 1, montre: 0, chasse: 1,                 // modes de jeu, toujours joués dans cet ordre
    cartographe: 1,                                    // feuille du Cartographe et terminal (Repérage)
    enigmes: 1,                                        // énigmes pendant les pauses du Repérage
    points: 1, angles: 0,                              // indices du Contre la montre
    telBoussole: 1, telPas: 1                          // aides sur le téléphone Info
  };
  const CLES = Object.keys(OPTIONS), NUMS = Object.keys(NOMBRES);
  const TOTAL = 20n ** BigInt(LETTRES - 1), MUL = 77777677777n, DEC = 1234567891n, INV = inverse(MUL, TOTAL);
  const POIDS = [1, 3, 7, 9, 11, 13, 17, 19, 1, 3, 7, 9, 11, 13];
  const INTERDITS = /NTM|FDP|PTN|CNR|TGL|PDS/;
  const tailles = [NB_CAPS, ...['L', 'l', 'n'].map(k => BORNES[k][1] - BORNES[k][0] + 1), PAS_CM.length,
    ...NUMS.map(k => NOMBRES[k][1] - NOMBRES[k][0] + 1), 2 ** CLES.length, GRAINES];
  function inverse(a, m) {
    let [r0, r1, s0, s1] = [m, a, 0n, 1n];
    while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
    return (s0 % m + m) % m;
  }
  const controle = d => d.slice(0, LETTRES - 1).reduce((s, k, i) => s + k * POIDS[i], 5) % 20;

  // r : { L, l, n, cap, pas, les clés de NOMBRES et celles d'OPTIONS }
  function coder(r, graine) {
    const v = [Math.round(r.cap / 2) % NB_CAPS, r.L - BORNES.L[0], r.l - BORNES.l[0], r.n - BORNES.n[0], PAS_CM.indexOf(r.pas),
      ...NUMS.map(k => r[k] - NOMBRES[k][0]), CLES.reduce((s, k) => s * 2 + (r[k] ? 1 : 0), 0), graine];
    let c = (v.reduce((s, x, k) => s * BigInt(tailles[k]) + BigInt(x), 0n) * MUL + DEC) % TOTAL;
    const d = [];
    for (let k = 1; k < LETTRES; k++) { d.unshift(Number(c % 20n)); c /= 20n; }
    d.push(controle(d));
    return d.map(k => ABC[k]).join('');
  }
  function decoder(code) {
    const t = (code || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (t.length !== LETTRES) return null;
    const d = [...t].map(c => ABC.indexOf(c));
    if (d.includes(-1) || d[LETTRES - 1] !== controle(d)) return null;
    let q = (d.slice(0, -1).reduce((s, k) => s * 20n + BigInt(k), 0n) - DEC + TOTAL) % TOTAL * INV % TOTAL;
    const v = tailles.slice().reverse().map(n => { const x = Number(q % BigInt(n)); q /= BigInt(n); return x; }).reverse();
    if (q) return null;
    const r = { code: t, cap: v[0] * 2, L: v[1] + BORNES.L[0], l: v[2] + BORNES.l[0], n: v[3] + BORNES.n[0], pas: PAS_CM[v[4]], graine: v[v.length - 1] };
    NUMS.forEach((k, i) => { r[k] = v[5 + i] + NOMBRES[k][0]; });
    CLES.forEach((k, i) => { r[k] = v[5 + NUMS.length] >> (CLES.length - 1 - i) & 1; });
    if (!modesDe(r).length || r.duels > maxDuels(r.etapes)) return null;
    r.p = [...t].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0, 2166136261);   // germe du hasard
    return r;
  }
  const modesDe = r => ['reperage', 'montre', 'chasse'].filter(m => r[m]);
  const lisible = code => code.match(/.{5}/g).join(' ');
  // Nouveau code pour ces réglages, différent de « sauf » ; null si aucun parcours n'est possible.
  function nouveauCode(r, sauf) {
    const L = Array.from({ length: GRAINES }, (_, g) => coder(r, g)).filter(c => !INTERDITS.test(c));
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    return L.find(c => c !== sauf && partie(c)) || null;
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

  // ---------- Caps ----------
  const rond = x => Math.round(x * 1e6) / 1e6;
  const CARD = [0, 90, 180, 270], DIAG = [45, 135, 225, 315];
  const ANGLES = Array.from({ length: 36 }, (_, k) => k * 10).filter(c => c % 90);
  const ecart = (a, b) => ((a - b) % 360 + 540) % 360 - 180;   // de b vers a, entre -180 et 180
  const NOMS = { 0: 'Nord', 45: 'Nord-Est', 90: 'Est', 135: 'Sud-Est', 180: 'Sud', 225: 'Sud-Ouest', 270: 'Ouest', 315: 'Nord-Ouest' };

  // Cap (boussole) pour aller de a vers b. capTouche = cap de la ligne A -> B.
  function capReel(a, b, capTouche) {
    return rond(((capTouche - rond(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI)) % 360 + 360) % 360);
  }
  const distReelle = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  // Point atteint en suivant une consigne.
  function arrivee(a, cap, dist, capTouche) {
    const t = (capTouche - cap) * Math.PI / 180;
    return { x: a.x + dist * rond(Math.cos(t)), y: a.y + dist * rond(Math.sin(t)) };
  }

  // Erreurs plausibles des élèves : [écart de cap en degrés, écart de distance, poids sur 1000].
  const ERREURS = [];
  for (const [a, p] of [[-9, 11], [-4.5, 24], [0, 30], [4.5, 24], [9, 11]])
    for (const [b, q] of [[-.18, 11], [-.09, 24], [0, 30], [.09, 24], [.18, 11]]) ERREURS.push([a, b, p * q]);

  // Part des équipes qui finissent au bon plot en suivant la consigne (le plot le plus proche du point atteint).
  function reussite(X, i, j, cap, dist) {
    let bon = 0;
    for (const [a, b, p] of ERREURS) {
      const e = arrivee(X.plots[i], cap + a, dist * (1 + b), X.cap);
      let min = 1e9, k = -1;
      for (const q of X.plots) if (q.i !== i) { const d = rond((q.x - e.x) ** 2 + (q.y - e.y) ** 2); if (d < min) { min = d; k = q.i; } }
      if (k === j) bon += p;
    }
    return bon / 10000;
  }

  // Niveau 1 : pour chaque direction, le plot le plus proche (la distance compte, l'alignement aussi).
  function voisins(X, marge) {
    const max = 1.5 * Math.sqrt(X.dx ** 2 + X.dy ** 2);
    return X.plots.map(a => CARD.map(cap => {
      const L = [];
      for (const b of X.plots) {
        if (b === a) continue;
        const d = distReelle(a, b), e = Math.abs(ecart(capReel(a, b, X.cap), cap));
        if (d <= max && e <= 45) L.push({ vers: b.i, d, note: rond(d * (1 + (e / 25) ** 2)) });
      }
      L.sort((u, v) => u.note - v.note || u.vers - v.vers);
      if (!L.length || (L.length > 1 && L[1].note < L[0].note * marge)) return null;
      return { de: a.i, vers: L[0].vers, niveau: 1, cap, pas: 0, dist: L[0].d, q: 1 };
    }).filter(Boolean));
  }
  // Niveaux 2 et 3 : un cap et un nombre entier de pas.
  function trajets(X, niveau, seuil, caps = niveau === 2 ? DIAG : ANGLES) {
    const m = X.pas / 100;
    return X.plots.map(a => X.plots.map(b => {
      if (a === b) return null;
      const vrai = capReel(a, b, X.cap), d = distReelle(a, b);
      let cap = 0, e = 999;
      for (const c of caps) { const x = Math.abs(ecart(vrai, c)); if (x < e) { e = x; cap = c; } }
      if (e > 25) return null;
      const pas = Math.round(d * rond(Math.cos(e * Math.PI / 180)) / m);
      const q = reussite(X, a.i, b.i, cap, pas * m);
      return q < seuil ? null : { de: a.i, vers: b.i, niveau, cap, pas, dist: pas * m, q };
    }).filter(Boolean));
  }

  // ---------- Partie ----------
  const suite = n => Array.from({ length: n }, (_, k) => k);
  const etendue = l => Math.max(...l) - Math.min(...l);

  // Duel : les équipes vont deux par deux au même plot ; avec un nombre impair, un groupe de trois (1 gagnant, 2 perdants).
  // C : trajets possibles de chaque équipe ; adv : adversaires déjà rencontrés ; eues : séries de questions déjà eues.
  // Renvoie { groupes, series, trajets, redites } ou null. On préfère de nouveaux adversaires.
  function duel(h, C, N, adv, eues) {
    const vers = C.map(c => new Set(c.map(t => t.vers)));
    const communs = g => [...vers[g[0]]].filter(v => g.every(e => vers[e].has(v)));
    const redites = g => g.reduce((r, a, i) => r + g.slice(i + 1).filter(b => adv[a].includes(b)).length, 0);
    // Paires qui ont au moins un plot commun ; une équipe sans partenaire possible : inutile d'insister.
    const ok = suite(N).map(a => suite(N).map(b => a !== b && C[b].some(t => vers[a].has(t.vers))));
    if (ok.some(l => !l.includes(true))) return null;
    let mieux = null, echecs = 0;
    for (let k = 0; k < 30 && echecs < 8 && !(mieux && !mieux.redites); k++) {
      const libres = h.melange(suite(N)), groupes = [];
      let r = 0;
      // Le groupe de trois d'abord (le plus dur à placer), puis les paires.
      for (let taille = N % 2 ? 3 : 2; libres.length; taille = 2) {
        const a = libres.shift();
        const cand = taille === 2 ? libres.filter(b => ok[a][b]).map(b => [a, b])
          : libres.flatMap((b, i) => ok[a][b] ? libres.slice(i + 1).filter(c => ok[a][c] && ok[b][c]).map(c => [a, b, c]) : []);
        let choix = null;
        for (const g of cand) {
          if (g.length > 2 && !communs(g).length) continue;
          const x = redites(g);
          if (!choix || x < choix.x) { choix = { g, x }; if (!x) break; }
        }
        if (!choix) break;
        groupes.push(choix.g.sort((u, v) => u - v)); r += choix.x;
        choix.g.forEach(e => { const i = libres.indexOf(e); if (i >= 0) libres.splice(i, 1); });
      }
      if (libres.length) { echecs++; continue; }
      if (mieux && r >= mieux.redites) continue;
      // Un plot et une série de questions par groupe.
      const pris = [], tr = Array(N).fill(null), series = [];
      for (const g of groupes) {
        const libS = suite(Contenu.DUELS.length).filter(x => g.every(e => !eues[e].includes(x))), neuves = libS.filter(x => !series.includes(x));
        const v = communs(g).filter(x => !pris.includes(x));
        if (!libS.length || !v.length) break;
        series.push(h.choix(neuves.length ? neuves : libS));
        const c = h.choix(v); pris.push(c);
        g.forEach(e => { tr[e] = C[e].find(t => t.vers === c); });
      }
      if (tr.every(Boolean)) mieux = { groupes, series, trajets: tr, redites: r };
    }
    return mieux;
  }

  // Repérage : une destination par équipe à chaque étape (T : une table de trajets par étape), et des duels aux étapes D.
  function essai(h, X, T, N, D) {
    const TOUS = suite(N);
    let pos = h.melange(X.plots.map(p => p.i)).slice(0, N);
    const departs = pos.slice(), vus = pos.map(p => [p]), etapes = [], tot = TOUS.map(() => 0);
    const adv = TOUS.map(() => []), eues = TOUS.map(() => []);
    let cout = 0;
    for (let s = 0; s < T.length; s++) {
      const C = pos.map((p, e) => T[s][p].filter(t => !vus[e].includes(t.vers)));
      if (C.some(c => !c.length)) return null;
      let ok = null, etape = null;
      if (D.includes(s + 1)) {
        const d = duel(h, C, N, adv, eues);
        if (d) {
          ok = d.trajets; etape = { trajets: ok, duels: d.groupes, series: d.series };
          cout += 40 * d.redites;
          d.groupes.forEach((g, i) => g.forEach(a => { adv[a].push(...g.filter(b => b !== a)); eues[a].push(d.series[i]); }));
        }
      } else {
        for (let k = 0; k < 12 && !ok; k++) {
          const pris = [], tr = Array(N).fill(null);
          for (const e of h.melange(TOUS)) {
            const c = C[e].filter(t => !pris.includes(t.vers));
            if (!c.length) break;
            tr[e] = h.choix(c); pris.push(tr[e].vers);
          }
          if (tr.every(Boolean)) { ok = tr; etape = { trajets: tr, duels: null, series: null }; }
        }
      }
      if (!ok) return null;
      cout += 1.5 * etendue(ok.map(t => t.dist));
      ok.forEach((t, e) => { cout += (1 - t.q) * 12; tot[e] += t.dist; vus[e].push(t.vers); });
      pos = ok.map(t => t.vers);
      etapes.push(etape);
    }
    return { departs, etapes, pos, cout: cout + 2 * etendue(tot) };
  }

  // Contre la montre : une longue suite de plots par équipe. À chaque rang, les distances sont proches pour toutes les équipes.
  // L : tables de trajets permises, utilisées à tour de rôle (points cardinaux, angles, ou les deux).
  function contreLaMontre(h, X, L, pos) {
    const TOUS = suite(pos.length), suites = TOUS.map(() => []), cumul = TOUS.map(() => 0), ou = pos.slice(), vus = pos.map(p => [p]);
    for (let k = 0; k < JAMBES; k++) {
      const T = L[k % L.length], cible = X.diag * (.25 + .05 * h.ent(6)), moyen = cumul.reduce((a, b) => a + b, 0) / pos.length, pris = [];
      for (const e of h.melange(TOUS)) {
        const C = T[ou[e]].map(t => ({ t, note: rond(Math.abs(t.dist - cible - (moyen - cumul[e]) * .5) + (1 - t.q) * 12
          + (pris.includes(t.vers) ? X.diag * .4 : 0) + (vus[e].includes(t.vers) ? X.diag : 0) + h() * X.diag * .08) }));
        if (!C.length) return null;
        const { t } = C.reduce((a, b) => b.note < a.note ? b : a);
        suites[e].push(t); cumul[e] += t.dist; pris.push(t.vers); ou[e] = t.vers;
        vus[e].push(t.vers); if (vus[e].length > 5) vus[e].shift();
      }
    }
    return suites;
  }

  // Chasse au trésor : k plots à la suite par équipe, le dernier (le trésor) commun à tous.
  // À chaque rang, chaque équipe a son propre plot ; les longueurs totales sont proches d'une équipe à l'autre.
  // Le début (k - 3 plots) est tiré au hasard ; les 3 derniers sont choisis parmi tous ceux qui donnent la bonne longueur.
  function chasse(h, X, T, pos, k) {
    const tresor = h.ent(X.n);
    if (pos.includes(tresor)) return null;
    const versTresor = X.plots.map(p => T[p.i].find(t => t.vers === tresor) || null);
    const pris = suite(k).map(() => []), res = [], tot = [];
    const cible = X.diag * (.43 + .033 * h.ent(5)) * k, marge = X.diag * .09 * Math.sqrt(k / 3);
    let cout = 0;
    for (const e of h.melange(suite(pos.length))) {
      let choix = null;
      for (let w = 0; w < (k > 3 ? 20 : 1) && !choix; w++) {
        const r = [], vus = [pos[e]];
        let ici = pos[e], d = 0;
        for (let j = 0; j < k - 3; j++) {
          const c = T[ici].filter(t => t.vers !== tresor && !pris[j].includes(t.vers) && !vus.includes(t.vers));
          if (!c.length) break;
          const t = h.choix(c);
          r.push(t); d += t.dist; ici = t.vers; vus.push(ici);
          if (vus.length > 6) vus.shift();
        }
        if (r.length < k - 3) continue;
        const L = [];
        for (const a of T[ici]) {
          if (a.vers === tresor || vus.includes(a.vers) || pris[k - 3].includes(a.vers)) continue;
          for (const b of T[a.vers]) {
            if (b.vers === tresor || b.vers === ici || vus.includes(b.vers) || pris[k - 2].includes(b.vers)) continue;
            const c = versTresor[b.vers];
            if (c && Math.abs(d + a.dist + b.dist + c.dist - cible) <= marge) L.push([a, b, c]);
          }
        }
        if (L.length) choix = r.concat(h.choix(L));
      }
      if (!choix) return null;
      choix.forEach((t, j) => pris[j].push(t.vers));
      res[e] = choix; tot.push(choix.reduce((s, t) => s + t.dist, 0));
      cout += choix.reduce((s, t) => s + 1 - t.q, 0) * 36 / k;
    }
    return { tresor, trajets: res, cout: cout + 4 * etendue(tot) * Math.sqrt(3 / k) };
  }

  // Faux indices : pour chaque mauvais symbole, une consigne du même niveau qui mène ailleurs.
  function pieges(h, X, large, vrai, bon) {
    let L;
    if (vrai.niveau === 1) {
      const autres = CARD.filter(c => c !== vrai.cap).map(cap => ({ ...vrai, cap, vers: -1 }));
      const vraies = autres.filter(t => large[1][vrai.de].some(u => u.cap === t.cap && u.vers !== vrai.vers));
      L = h.melange(vraies.length ? vraies : autres);
    } else {
      const autres = large[vrai.niveau][vrai.de].filter(t => t.vers !== vrai.vers && (t.cap !== vrai.cap || Math.abs(t.pas - vrai.pas) > 3));
      const proche = t => Math.abs(t.dist - vrai.dist) <= X.diag * .25;
      L = h.melange(autres.filter(proche)).concat(h.melange(autres.filter(t => !proche(t))));
      if (!L.length) L = [90, 180, 270].map(a => ({ ...vrai, cap: (vrai.cap + a) % 360, vers: -1 }));
    }
    return Array.from({ length: NB_SYMB }, (_, s) => s === bon ? vrai : L[(s - (s > bon)) % L.length]);
  }

  // Exigences de la plus stricte à la plus large : [netteté du « plus proche », réussite minimale].
  const PALIERS = [[1.2, .75], [1.2, .65], [1.05, .6], [1, .5], [1, .35], [1, .2]];
  const cache = {};
  function partie(code) {
    const d = decoder(code);
    if (!d) return null;
    if (d.code in cache) return cache[d.code];
    const X = { ...Plots.terrain(d.L, d.l, d.n), cap: d.cap, pas: d.pas }, modes = modesDe(d), N = d.equipes;
    if (X.ecart < 2) return cache[d.code] = null;
    X.diag = Math.min(60, Math.sqrt(((X.cols - 1) * X.dx) ** 2 + ((X.rangs - 1) * X.dy) ** 2));
    const tous = { 2: trajets(X, 2, 0.01), 3: trajets(X, 3, 0.01), 8: d.montre && d.points ? trajets(X, 2, 0.01, CARD.concat(DIAG)) : null };
    const garder = (T, b, seuil) => T.map(l => l.filter(t => t.q >= seuil && t.dist >= b[0] * X.diag && t.dist <= b[1] * X.diag));

    let R = null, M = null, C = null, palier = 0;
    for (; palier < PALIERS.length; palier++) {
      const [marge, seuil] = PALIERS[palier], h = hasard(d.p * 3 + palier);
      const auHasard = () => h.melange(X.plots.map(p => p.i)).slice(0, N);
      R = M = C = null;
      // On retient plusieurs bons tirages : la suite n'est pas possible depuis n'importe quels plots.
      let bons = [];
      if (d.reperage) {
        const G = [voisins(X, marge), garder(tous[2], BANDES[1], seuil), garder(tous[3], BANDES[2], seuil), garder(tous[3], BANDES[3], seuil)];
        const T = suite(d.etapes).map(s => G[bande(s)]), D = etapesDuel(d.etapes, d.duels);
        for (let k = 0; k < 4000 && bons.length < 25; k++) { const e = essai(h, X, T, N, D); if (e) bons.push(e); }
        bons = bons.sort((a, b) => a.cout - b.cout).slice(0, 5);
        if (!bons.length) continue;
        R = bons[0];
      }
      if (d.chasse) {
        const F = garder(tous[3], FINALE, seuil), enchaine = d.reperage && !d.montre;   // sinon l'appli envoie les équipes à un plot de départ
        for (let b = 0; b < (enchaine ? bons.length : 20) && !C; b++)
          for (let k = 0, n = 0; k < 250 && n < (d.plotsChasse > 4 ? 4 : 12); k++) {
            const pos = enchaine ? bons[b].pos : auHasard(), f = chasse(h, X, F, pos, d.plotsChasse);
            if (f) { n++; if (!C || f.cout < C.cout) C = f; if (enchaine) R = bons[b]; }
          }
        if (!C) continue;
      }
      if (d.montre) {
        const L = [d.points && tous[8], (d.angles || !d.points) && tous[3]].filter(Boolean).map(T => garder(T, MONTRE, seuil));
        for (let k = 0; k < 20 && !M; k++) M = contreLaMontre(h, X, L, R ? R.pos : auHasard());
        if (!M) continue;
      }
      break;
    }
    if (palier === PALIERS.length) return cache[d.code] = null;

    const h = hasard(d.p + 5), jouables = T => T.map(l => l.filter(t => t.q >= .2));
    const large = { 1: voisins(X, 1), 2: jouables(tous[2]), 3: jouables(tous[3]) }, large8 = { ...large, 2: tous[8] && jouables(tous[8]) };
    const symboles = h.melange(Array.from({ length: NB_SYMB }, (_, k) => k));
    const ordres = {}, usages = {};
    for (const k in Contenu.ENIGMES) ordres[k] = h.melange(Contenu.ENIGMES[k].map((_, i) => i));
    const etapes = R && R.etapes.map((e, s) => {
      // Énigmes : série 1 aux étapes 1 et 2, puis séries 3 et 4 à tour de rôle. Décalées à chaque usage : aucune équipe n'a deux fois la même.
      const serie = niveau(s) < 3 ? 1 : s % 2 ? 4 : 3, L = ordres[serie], j = usages[serie] = (usages[serie] ?? -1) + 1;
      return {
        n: s + 1, symbole: symboles[s], trajets: e.trajets, duels: e.duels, series: e.series,
        indices: e.trajets.map(t => pieges(h, X, large, t, symboles[s])),
        enigmes: d.enigmes && !e.duels ? suite(N).map(k => Contenu.ENIGMES[serie][L[(k + j) % L.length]]) : null
      };
    });
    const premiers = (T, symbole, G) => ({ symbole, trajets: T, departs: T.map(t => t[0].de), indices: T.map(t => pieges(h, X, G, t[0], symbole)) });
    return cache[d.code] = {
      code: d.code, p: d.p, cap: d.cap, pas: d.pas, reglages: d, modes, equipes: N, terrain: X, plots: X.plots, palier,
      reperage: R && { departs: R.departs, etapes },
      montre: M && { ...premiers(M, symboles[NB_SYMB - 2], large8), duree: d.duree },
      chasse: C && { ...premiers(C.trajets, symboles[NB_SYMB - 1], large), tresor: C.tresor }
    };
  }

  // ---------- Textes ----------
  const nbPas = n => `${n} pas`;
  const texteCap = t => t.niveau === 3 ? `Cap ${t.cap}°` : NOMS[t.cap];
  const VERS = { 0: 'au Nord', 90: 'à l’Est', 180: 'au Sud', 270: 'à l’Ouest' };
  // Consigne courte, pour les tableaux du prof.
  const consigne = t => t.niveau === 1 ? `le plus proche ${VERS[t.cap]}` : `${texteCap(t)}, ${nbPas(t.pas)}`;

  // Aide après un mauvais plot : compare le trajet fait (de -> scanné) au trajet demandé.
  function diagnostic(P, t, scanne) {
    const a = P.plots[t.de], b = P.plots[t.vers], s = P.plots[scanne];
    const dd = distReelle(a, s) - distReelle(a, b), da = ecart(capReel(a, s, P.cap), capReel(a, b, P.cap));
    if (Math.abs(da) > 100) return 'Vous êtes partis du mauvais côté.';
    if (t.niveau === 1) return Math.abs(da) > 10 ? `Vous avez trop tourné vers la ${da > 0 ? 'droite' : 'gauche'}.` : 'Un autre plot est plus proche dans cette direction.';
    const L = [];
    if (Math.abs(da) > 4) L.push('vous avez dévié vers la ' + (da > 0 ? 'droite' : 'gauche'));
    if (Math.abs(dd) > 2) L.push(dd > 0 ? 'vous êtes allés trop loin' : "vous n'êtes pas allés assez loin");
    const txt = L.join(' et ') || 'reprenez la mesure';
    return txt[0].toUpperCase() + txt.slice(1) + '.';
  }

  window.Parcours = { NOMBRES, LETTRES, PAS_CM, OPTIONS, GRAINES, etapesDuel, maxDuels, niveau, modesDe, partie, decoder, coder, nouveauCode, lisible, hasard, texteCap, nbPas, consigne, VERS, NOMS, diagnostic, arrivee, distReelle, capReel };
})();
