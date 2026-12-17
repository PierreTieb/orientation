/* Fabrique une partie complète à partir du code à 12 lettres, qui contient tous les réglages du prof.
   Le même code doit donner EXACTEMENT la même partie sur tous les téléphones (aucun serveur) :
   - hasard semé par le code, jamais Math.random ;
   - sinus, cosinus et angles arrondis aussitôt (leur dernière décimale varie d'un navigateur à l'autre) ;
   - nombre d'essais fixe, jamais une limite de temps.
   Toute modification de ce fichier change les parcours : tous les appareils doivent avoir la même version. */
(function () {
  const { BORNES } = window.Plots;
  const NB = 6, NB_SYMB = 15;
  const ETAPES = 4, DUEL = 2;                          // Repérage : 4 étapes, le seul duel à la fin de l'étape 2
  const JAMBES = 60;                                   // Contre la montre : plus de plots que personne n'en trouvera
  // Niveau de chaque étape : 1 = plot voisin au N, E, S ou O ; 2 = NE, SE, SO, NO et des pas ; 3 = angle et des pas.
  const NIVEAUX = [1, 2, 3, 3];
  // Distance à parcourir, en part de la diagonale du terrain (limitée à 60 m).
  const BANDES = [null, [.19, .60], [.38, .66], [.54, .88]], FINALE = [.30, .75], MONTRE = [.19, .66];

  // ---------- Code de partie : 11 lettres d'information + 1 lettre de contrôle ----------
  const ABC = 'BCDFGHJKLMNPQRSTVWXZ';                  // sans voyelles : jamais de mot
  const LETTRES = 12, GRAINES = 14, NB_CAPS = 180;     // 14 parties par réglage ; cap de la touche de 2° en 2°
  const PAS_CM = [60, 65, 70, 75, 80], DUREES = [3, 20];
  // Réglages oui/non, avec leur valeur de départ. L'ordre entre dans le code.
  const OPTIONS = {
    reperage: 1, montre: 0, chasse: 1,                 // modes de jeu, toujours joués dans cet ordre
    boussole: 1, distance: 1, cartographe: 1, eclaireur: 1,   // rôles (Info est obligatoire)
    enigmes: 1, duel: 1,                               // pauses du Repérage
    points: 1, angles: 0,                              // indices du Contre la montre
    telBoussole: 1, telPas: 1                          // aides sur le téléphone Info
  };
  const CLES = Object.keys(OPTIONS);
  const TOTAL = 20n ** 11n, MUL = 77777677777n, DEC = 1234567891n, INV = inverse(MUL, TOTAL);
  const POIDS = [1, 3, 7, 9, 11, 13, 17, 19, 1, 3, 7];
  const INTERDITS = /NTM|FDP|PTN|CNR|TGL|PDS/;
  const tailles = [NB_CAPS, ...['L', 'l', 'n'].map(k => BORNES[k][1] - BORNES[k][0] + 1), PAS_CM.length, DUREES[1] - DUREES[0] + 1, 2 ** CLES.length, GRAINES];
  function inverse(a, m) {
    let [r0, r1, s0, s1] = [m, a, 0n, 1n];
    while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
    return (s0 % m + m) % m;
  }
  const controle = d => d.slice(0, LETTRES - 1).reduce((s, k, i) => s + k * POIDS[i], 5) % 20;

  // r : { L, l, n, cap, pas, duree, et les clés d'OPTIONS }
  function coder(r, graine) {
    const v = [Math.round(r.cap / 2) % NB_CAPS, r.L - BORNES.L[0], r.l - BORNES.l[0], r.n - BORNES.n[0], PAS_CM.indexOf(r.pas),
      r.duree - DUREES[0], CLES.reduce((s, k) => s * 2 + (r[k] ? 1 : 0), 0), graine];
    let c = Number((BigInt(v.reduce((s, x, k) => s * tailles[k] + x, 0)) * MUL + DEC) % TOTAL);
    const d = [];
    for (let k = 1; k < LETTRES; k++) { d.unshift(c % 20); c = Math.floor(c / 20); }
    d.push(controle(d));
    return d.map(k => ABC[k]).join('');
  }
  function decoder(code) {
    const t = (code || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (t.length !== LETTRES) return null;
    const d = [...t].map(c => ABC.indexOf(c));
    if (d.includes(-1) || d[LETTRES - 1] !== controle(d)) return null;
    const c = d.slice(0, -1).reduce((s, k) => s * 20 + k, 0);
    let q = Number((BigInt(c) - DEC + TOTAL) % TOTAL * INV % TOTAL);
    const v = tailles.slice().reverse().map(n => { const x = q % n; q = Math.floor(q / n); return x; }).reverse();
    if (q) return null;
    const r = { code: t, cap: v[0] * 2, L: v[1] + BORNES.L[0], l: v[2] + BORNES.l[0], n: v[3] + BORNES.n[0], pas: PAS_CM[v[4]], duree: v[5] + DUREES[0], graine: v[7] };
    CLES.forEach((k, i) => { r[k] = v[6] >> (CLES.length - 1 - i) & 1; });
    if (!modesDe(r).length) return null;
    r.p = [...t].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0, 2166136261);   // germe du hasard
    return r;
  }
  const modesDe = r => ['reperage', 'montre', 'chasse'].filter(m => r[m]);
  const lisible = code => code.match(/.{4}/g).join(' ');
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
  const TOUS = [0, 1, 2, 3, 4, 5];
  const etendue = l => Math.max(...l) - Math.min(...l);

  // Repérage : 4 étapes, une destination par équipe (ou par duel).
  function essai(h, X, T, duel) {
    let pos = h.melange(X.plots.map(p => p.i)).slice(0, NB);
    const departs = pos.slice(), vus = pos.map(p => [p]), etapes = [], tot = TOUS.map(() => 0);
    let cout = 0;
    for (let s = 0; s < ETAPES; s++) {
      const C = pos.map((p, e) => T[s][p].filter(t => !vus[e].includes(t.vers)));
      if (C.some(c => !c.length)) return null;
      let ok = null, duels = null;
      for (let k = 0; k < 12 && !ok; k++) {
        const pris = [], tr = Array(NB).fill(null);
        if (duel && s + 1 === DUEL) {
          const o = h.melange(TOUS);
          duels = [[o[0], o[1]], [o[2], o[3]], [o[4], o[5]]].map(x => x.sort((a, b) => a - b));
          for (const [a, b] of duels) {
            const com = C[a].filter(t => !pris.includes(t.vers) && C[b].some(u => u.vers === t.vers));
            if (!com.length) break;
            tr[a] = h.choix(com); tr[b] = C[b].find(u => u.vers === tr[a].vers); pris.push(tr[a].vers);
          }
        } else {
          for (const e of h.melange(TOUS)) {
            const c = C[e].filter(t => !pris.includes(t.vers));
            if (!c.length) break;
            tr[e] = h.choix(c); pris.push(tr[e].vers);
          }
        }
        if (tr.every(Boolean)) ok = tr;
      }
      if (!ok) return null;
      cout += 1.5 * etendue(ok.map(t => t.dist));
      ok.forEach((t, e) => { cout += (1 - t.q) * 12; tot[e] += t.dist; vus[e].push(t.vers); });
      pos = ok.map(t => t.vers);
      etapes.push({ trajets: ok, duels });
    }
    return { departs, etapes, pos, cout: cout + 2 * etendue(tot) };
  }

  // Contre la montre : une longue suite de plots par équipe. À chaque rang, les distances sont proches pour toutes les équipes.
  // L : tables de trajets permises, utilisées à tour de rôle (points cardinaux, angles, ou les deux).
  function contreLaMontre(h, X, L, pos) {
    const suites = TOUS.map(() => []), cumul = TOUS.map(() => 0), ou = pos.slice(), vus = pos.map(p => [p]);
    for (let k = 0; k < JAMBES; k++) {
      const T = L[k % L.length], cible = X.diag * (.25 + .05 * h.ent(6)), moyen = cumul.reduce((a, b) => a + b, 0) / NB, pris = [];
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

  // Chasse au trésor : deux plots propres à chaque équipe, puis le même dernier plot pour tous.
  function chasse(h, X, T, pos) {
    const tresor = h.ent(X.n);
    if (pos.includes(tresor)) return null;
    const pA = [], pB = [], res = [], tot = [];
    let cout = 0;
    const cible = X.diag * (1.3 + .1 * h.ent(5));
    for (const e of h.melange(TOUS)) {
      const L = [];
      for (const a of T[pos[e]]) {
        if (a.vers === tresor || pA.includes(a.vers)) continue;
        for (const b of T[a.vers]) {
          if (b.vers === tresor || b.vers === pos[e] || pB.includes(b.vers)) continue;
          const c = T[b.vers].find(t => t.vers === tresor);
          if (c && Math.abs(a.dist + b.dist + c.dist - cible) <= X.diag * .09) L.push([a, b, c]);
        }
      }
      if (!L.length) return null;
      const r = h.choix(L);
      pA.push(r[0].vers); pB.push(r[1].vers); res[e] = r;
      tot.push(r[0].dist + r[1].dist + r[2].dist);
      cout += (3 - r[0].q - r[1].q - r[2].q) * 12;
    }
    return { tresor, trajets: res, cout: cout + 4 * etendue(tot) };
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
    const X = { ...Plots.terrain(d.L, d.l, d.n), cap: d.cap, pas: d.pas }, modes = modesDe(d);
    if (X.ecart < 2) return cache[d.code] = null;
    X.diag = Math.min(60, Math.sqrt(((X.cols - 1) * X.dx) ** 2 + ((X.rangs - 1) * X.dy) ** 2));
    const tous = { 2: trajets(X, 2, 0.01), 3: trajets(X, 3, 0.01), 8: d.montre && d.points ? trajets(X, 2, 0.01, CARD.concat(DIAG)) : null };
    const garder = (T, b, seuil) => T.map(l => l.filter(t => t.q >= seuil && t.dist >= b[0] * X.diag && t.dist <= b[1] * X.diag));

    let R = null, M = null, C = null, palier = 0;
    for (; palier < PALIERS.length; palier++) {
      const [marge, seuil] = PALIERS[palier], h = hasard(d.p * 3 + palier);
      const auHasard = () => h.melange(X.plots.map(p => p.i)).slice(0, NB);
      R = M = C = null;
      // On retient plusieurs bons tirages : la suite n'est pas possible depuis n'importe quels plots.
      let bons = [];
      if (d.reperage) {
        const T = [voisins(X, marge), garder(tous[2], BANDES[1], seuil), garder(tous[3], BANDES[2], seuil), garder(tous[3], BANDES[3], seuil)];
        for (let k = 0; k < 4000 && bons.length < 25; k++) { const e = essai(h, X, T, d.duel); if (e) bons.push(e); }
        bons = bons.sort((a, b) => a.cout - b.cout).slice(0, 5);
        if (!bons.length) continue;
        R = bons[0];
      }
      if (d.chasse) {
        const F = garder(tous[3], FINALE, seuil), suite = d.reperage && !d.montre;   // sinon l'appli envoie les équipes à un plot de départ
        for (let b = 0; b < (suite ? bons.length : 20) && !C; b++)
          for (let k = 0, n = 0; k < 250 && n < 12; k++) {
            const pos = suite ? bons[b].pos : auHasard(), f = chasse(h, X, F, pos);
            if (f) { n++; if (!C || f.cout < C.cout) C = f; if (suite) R = bons[b]; }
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
    const series = h.melange(Contenu.DUELS.map((_, k) => k));
    const ordres = {};
    for (const k in Contenu.ENIGMES) ordres[k] = h.melange(Contenu.ENIGMES[k].map((_, i) => i));
    const etapes = R && R.etapes.map((e, s) => {
      // Sans duel, l'étape 2 reprend les énigmes de l'étape 1, décalées : aucune équipe n'a deux fois la même.
      const serie = s + 1 === DUEL ? 1 : s + 1, L = ordres[serie], dec = s + 1 === DUEL ? 2 : 0;
      return {
        n: s + 1, symbole: symboles[s], trajets: e.trajets, duels: e.duels,
        indices: e.trajets.map(t => pieges(h, X, large, t, symboles[s])),
        series: e.duels ? e.duels.map((_, k) => series[k % series.length]) : null,   // une série de questions par duel
        enigmes: e.duels || !d.enigmes ? null : TOUS.map(k => Contenu.ENIGMES[serie][L[(k + dec) % L.length]])
      };
    });
    const premiers = (T, symbole, G) => ({ symbole, trajets: T, departs: T.map(t => t[0].de), indices: T.map(t => pieges(h, X, G, t[0], symbole)) });
    return cache[d.code] = {
      code: d.code, p: d.p, cap: d.cap, pas: d.pas, reglages: d, modes, terrain: X, plots: X.plots, palier,
      reperage: R && { departs: R.departs, etapes },
      montre: M && { ...premiers(M, symboles[ETAPES], large8), duree: d.duree },
      chasse: C && { ...premiers(C.trajets, symboles[ETAPES + 1], large), tresor: C.tresor }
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

  window.Parcours = { NB, ETAPES, DUEL, LETTRES, PAS_CM, DUREES, OPTIONS, GRAINES, modesDe, partie, decoder, coder, nouveauCode, lisible, hasard, texteCap, nbPas, consigne, VERS, NOMS, diagnostic, arrivee, distReelle, capReel };
})();
