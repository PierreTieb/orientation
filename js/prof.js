/* Mode prof : réglages de la partie (terrain replié), pose des plots et impressions, lancement, suivi moment par moment. */
(function () {
  const { $, $$, ecran, mmss, lire, ecrire } = O;
  const EMPREINTE = 2977239164;      // empreinte du mot de passe (majuscules ignorées)
  const RETARD_MAX = 90, VALEUR_PLOT = 10;                   // comme dans eleve.js
  // R : réglages (terrain et paramètres) ; V : moments de la partie affichée
  let R = null, P = null, V = [], vue = 0, seule = -1, temps = [], chrono = 0, tic = null;

  const empreinte = t => [...t.trim().toLowerCase()].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const motDePasse = t => empreinte(t) === EMPREINTE;
  const nb = x => String(x).replace('.', ',');
  // Partie en cours sur ce téléphone (gardée tant qu'une autre n'est pas calculée).
  const enCours = () => { const g = lire('prof'); return g && Parcours.partie(g.code) ? g : null; };
  const barre = (t, r) => `<header class="barre"><button class="lien" data-a="retour">${r || 'Retour'}</button><h1>${t}</h1>${enCours() ? `<button class="qr-coin" data-a="qrPartie" aria-label="QR code de la partie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM5 5v3h3V5zM14 3h7v7h-7zM16 5v3h3V5zM3 14h7v7H3zM5 16v3h3v-3zM14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/></svg></button>` : ''}</header>`;
  // Petit bouton en haut à droite : le QR code de la partie, pour reconnecter vite un téléphone d'élève.
  function qrPartie() {
    const g = enCours();
    if (g) O.fenetre('Code de la partie', `<div class="qr-fenetre">${QR.svg('PARTIE-' + g.code)}<p><strong>${Parcours.lisible(g.code)}</strong></p></div>`, ['Fermer']);
  }
  // Écran du mode prof : le bouton du QR code marche partout.
  const ecranProf = (html, actions) => ecran('prof', html, { qrPartie, ...actions });

  function ouvrir() {
    let ok = false;
    try { ok = sessionStorage.getItem('orientation-prof') === '1'; } catch (e) { /* rien */ }
    if (ok) return reglages();
    ecranProf(`${barre('Mode prof')}
      <form class="bloc" data-f="ok"><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="off" required>
      <p class="erreur" role="alert"></p><button class="btn grand">Entrer</button></form>`, {
      retour: () => Accueil(),
      ok: f => {
        if (!motDePasse($('#mdp').value)) { $('.erreur', f).textContent = 'Mot de passe incorrect.'; return; }
        try { sessionStorage.setItem('orientation-prof', '1'); } catch (e) { /* rien */ }
        reglages();
      }
    });
    $('#mdp').focus();
  }

  // ---------- Carte du terrain ----------
  // X : terrain calculé par plots.js ; fleches : [{ e: équipe, pts: [indices de plots] }] ; disques : { indice de plot: [équipes] }
  function carte(X, { cap = null, fleches = [], cotes = false, disques = {}, tresor = -1 } = {}) {
    const { L, l, plots } = X, Y = y => l - y;
    const u = Math.min(Math.max(X.ecart / 15, L / 140), L / 60);   // taille des dessins, selon l'écart entre les plots
    let s = `<rect x="0" y="0" width="${L}" height="${l}" class="pelouse"/>`;
    s += `<text x="${-4 * u}" y="${l + 5 * u}" class="coin">A</text><text x="${L + 4 * u}" y="${l + 5 * u}" class="coin">B</text>`;
    if (cotes) {
      for (let c = 0; c < X.cols; c++) s += `<text x="${X.x0 + c * X.dx}" y="${l + 5 * u}" class="cote">${nb(X.x0 + c * X.dx)}</text>`;
      for (let r = 0; r < X.rangs; r++) s += `<text x="${-5 * u}" y="${Y(X.y0 + r * X.dy) + u}" class="cote">${nb(X.y0 + r * X.dy)}</text>`;
    }
    if (cap !== null) {
      const t = cap * Math.PI / 180, dx = Math.cos(t) * u, dy = -Math.sin(t) * u, cx = L + 15 * u, cy = Math.min(l / 2, 18 * u);
      const pointe = sens => `M${cx + sens * 7 * dx} ${cy + sens * 7 * dy}L${cx - 2.2 * dy} ${cy + 2.2 * dx}L${cx + 2.2 * dy} ${cy - 2.2 * dx}z`;
      s += `<g class="nord"><circle cx="${cx}" cy="${cy}" r="${8 * u}"/><path d="${pointe(1)}"/><path class="sud" d="${pointe(-1)}"/><text x="${cx + 11 * dx}" y="${cy + 11 * dy + 1.6 * u}">N</text></g>`;
    }
    for (const f of fleches) {
      for (let k = 0; k + 1 < f.pts.length; k++) {
        const a = plots[f.pts[k]], b = plots[f.pts[k + 1]], d = Parcours.distReelle(a, b) / u, p = (b.x - a.x) / d, q = (b.y - a.y) / d;
        const dec = (f.e % 6 - 2.5) * .45, ox = -q * dec, oy = p * dec;   // léger décalage : les flèches ne se cachent pas
        const x1 = a.x + p * 3.2 + ox, y1 = a.y + q * 3.2 + oy, x2 = b.x - p * 5.4 + ox, y2 = b.y - q * 5.4 + oy, x3 = b.x - p * 3 + ox, y3 = b.y - q * 3 + oy;
        s += `<g style="--c:${Contenu.EQUIPES[f.e].c}" class="fleche"><line x1="${x1}" y1="${Y(y1)}" x2="${x2}" y2="${Y(y2)}"/><path d="M${x3} ${Y(y3)}L${x2 - q * 1.5} ${Y(y2 + p * 1.5)}L${x2 + q * 1.5} ${Y(y2 - p * 1.5)}z"/></g>`;
      }
    }
    for (const p of plots) s += `<circle cx="${p.x}" cy="${Y(p.y)}" r="${2.9 * u}" class="plot${p.i === tresor ? ' tresor' : ''}"/><text x="${p.x}" y="${Y(p.y) + 1.2 * u}" class="num">${p.n}</text>`;
    for (const i in disques) {
      const p = plots[i], D = disques[i];
      D.forEach((e, k) => {
        const q = Contenu.EQUIPES[e], x = p.x + (k - (D.length - 1) / 2) * 5.6 * u, y = Y(p.y) - 5.2 * u;
        s += `<circle cx="${x}" cy="${y}" r="${2.7 * u}" fill="${q.c}" stroke="#fff" stroke-width="${.5 * u}"/><text x="${x}" y="${y + 1.2 * u}" style="fill:${q.t}">${e + 1}</text>`;
      });
    }
    return `<svg class="carte" style="--u:${u}" viewBox="${-9 * u} ${-9 * u} ${L + (cap === null ? 18 : 38) * u} ${l + 16 * u}" role="img" aria-label="Carte du terrain">${s}</svg>`;
  }

  // ---------- Page 1 : réglages ----------
  // Terrain habituel : 40 x 20 m, cap 260° de A vers B, 40 plots. Il se change dans un onglet replié, au cas où.
  const TERRAIN = { L: 40, l: 20, n: 40, cap: 260, pas: 70 };
  const NOMBRES = Parcours.NOMBRES, CLE = 'reglages6';
  const DEFAUT = { ...TERRAIN, ...Object.fromEntries(Object.entries(NOMBRES).map(([k, b]) => [k, b[2]])), ...Parcours.OPTIONS };
  const CHAMPS = { L: ['Longueur (m)', Plots.BORNES.L], l: ['Largeur (m)', Plots.BORNES.l], n: ['Nombre de plots', Plots.BORNES.n] };
  const ECART_MIN = 4;          // en dessous (m), trop de mauvais plots : 40 plots sur 40 x 20 m font 4,5 m
  const bornes = k => k === 'duels' ? [0, Parcours.maxDuels(R.etapes)] : NOMBRES[k];
  const habituel = () => Object.keys(TERRAIN).every(k => R[k] === TERRAIN[k]);
  const liste = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : String(L[0]);
  const coche = (k, titre, texte = '', plus = '') => `<label class="inter ${plus}"><input type="checkbox" data-o="${k}" ${R[k] ? 'checked' : ''}><i aria-hidden="true"></i><span><strong>${titre}</strong>${texte ? `<small>${texte}</small>` : ''}</span></label>`;
  const compteur = (k, titre, unite = '') => `<div class="compteur"><span>${titre}</span><div class="pm">
    <button type="button" class="btn doux" data-a="moins" data-v="${k}" aria-label="${titre} : un de moins">−</button>
    <output data-n="${k}" data-u="${unite}" aria-live="polite"></output>
    <button type="button" class="btn doux" data-a="plus" data-v="${k}" aria-label="${titre} : un de plus">+</button></div></div>`;

  function reglages() {
    clearInterval(tic);
    R = { ...DEFAUT, ...lire(CLE) };
    const garde = lire('prof'), n = Parcours.LETTRES;
    const mode = (k, details) => `<section class="bloc mode-jeu">${coche(k, ...Contenu.MODES[k], 'titre-mode')}${details ? `<div class="details" data-de="${k}">${details}</div>` : ''}</section>`;
    ecranProf(`${barre('Réglages', 'Accueil')}
      ${enCours() ? `<button class="btn reprendre" data-a="reprendre">Revenir à la partie en cours <span>${Parcours.lisible(garde.code)}</span></button>` : ''}
      <form class="bloc" data-f="rejoindre"><label for="rc"><strong>Suivre une partie déjà lancée</strong> sur un autre téléphone</label>
        <div class="rang"><input id="rc" class="code long" maxlength="${n + 3}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="code à ${n} lettres" required><button class="btn">Suivre</button><button type="button" class="btn doux" data-a="qr">Scanner</button></div>
        <p class="erreur" role="alert"></p></form>
      <h2>Nouvelle partie</h2>
      <section class="bloc">${compteur('equipes', 'Nombre d’équipes')}</section>
      <h2>Modes de jeu</h2>
      ${mode('reperage', compteur('etapes', 'Étapes') + compteur('duels', 'Duels') + '<p class="petit" id="info-duels"></p>' + coche('enigmes', 'Énigmes pendant les pauses', '5 s à gagner'))}
      ${mode('montre', compteur('duree', 'Durée', 'min') + coche('points', 'Points cardinaux seulement', 'Nord, Nord-Est, Est… et un nombre de pas') + coche('angles', 'Angles', 'Un cap en degrés et un nombre de pas'))}
      ${mode('chasse', compteur('plotsChasse', 'Nombre de plots') + '<p class="petit">Le dernier est le même pour toutes les équipes : il mène au trésor. Mauvais plot : 10 s sur place.</p>')}
      <p class="petit" id="suite-modes"></p>
      <details class="bloc" id="terrain"><summary>Terrain : <span id="resume"></span></summary>
        <div class="champs">${Object.entries(CHAMPS).map(([k, [t, b]]) => `<label>${t}<input data-k="${k}" inputmode="numeric" maxlength="3" autocomplete="off" value="${R[k]}" aria-describedby="b-${k}"><small id="b-${k}">de ${b[0]} à ${b[1]}</small></label>`).join('')}
          <label>Orientation (°)<input data-k="cap" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="cap" value="${R.cap === null ? '' : R.cap}"><small>de 0 à 359</small></label></div>
        <p class="petit"><strong>Orientation :</strong> placez-vous au coin A d’une longueur et visez le coin B, avec <strong>le terrain à votre gauche</strong>. Notez le cap lu sur une des boussoles des élèves.</p>
        <p class="erreur" role="alert" id="err-terrain"></p><div id="plan"></div><p id="dispo"></p>
        <label class="ligne">Longueur d’un pas <select data-k="pas">${Parcours.PAS_CM.map(c => `<option value="${c}" ${c === R.pas ? 'selected' : ''}>${c} cm</option>`).join('')}</select></label>
        <button type="button" class="btn doux" data-a="habituel" id="habituel">Remettre le terrain habituel</button></details>
      <details class="bloc"><summary>Cartographe et aides du téléphone</summary>
        ${coche('cartographe', 'Cartographe', 'Repérage : feuille à remplir, vérifiée par un terminal à la fin')}
        <h3>Aides sur le téléphone Info</h3>
        ${coche('telBoussole', 'Boussole du téléphone') + coche('telPas', 'Compteur de pas')}</details>
      <p class="erreur" role="alert" id="err-suite"></p>
      <button class="btn grand" data-a="suite">Suite : poser les plots</button>
      <details class="bloc"><summary>Autres actions</summary>
        <button class="btn doux" data-a="effacer">Effacer les parties d’élèves gardées sur cet appareil</button></details>`, {
      retour: () => Accueil(),
      reprendre: () => lancer(garde.code, garde),
      moins: k => changer(k, -1), plus: k => changer(k, 1),
      habituel: () => {
        for (const k in TERRAIN) $(`[data-k=${k}]`).value = TERRAIN[k];
        majTerrain();
      },
      suite: () => {
        if (lireTerrain(true)) { $('#terrain').open = true; majTerrain(); $('#err-suite').textContent = 'Le terrain est à corriger.'; return; }
        const err = majModes();
        $('#err-suite').textContent = err;
        if (!err) preparer();
      },
      qr: async () => {
        const c = await O.scanner('Scannez le code de l’autre professeur', 'partie');
        if (c !== -1) { $('#rc').value = Parcours.lisible(c); $('form[data-f=rejoindre]').requestSubmit(); }
      },
      // Le code contient tout : ce téléphone recalcule la même partie et reprend les mêmes réglages.
      rejoindre: f => {
        const d = Parcours.decoder($('#rc').value);
        if (!d || !Parcours.partie(d.code)) { $('.erreur', f).textContent = `Ce code n’existe pas. Vérifiez les ${n} lettres.`; return; }
        lancer(d.code, garde && garde.code === d.code ? garde : null);
        ecrire(CLE, R);
      },
      effacer: async () => {
        if (await O.fenetre('Effacer les parties d’élèves ?', '<p>Les chronos gardés sur cet appareil seront perdus.</p>', ['Annuler', 'Effacer'])) { O.effacerTout(); ecrire('courante', null); }
      }
    });
    $$('#terrain [data-k]').forEach(i => i.oninput = majTerrain);
    $$('[data-o]').forEach(i => i.onchange = () => { $('#err-suite').textContent = majModes(); });
    majTerrain(); majModes();
  }

  // Boutons − et + : nombre d'équipes, d'étapes, de duels, durée.
  function changer(k, s) {
    const [a, b] = bornes(k);
    R[k] = Math.max(a, Math.min(b, R[k] + s));
    R.duels = Math.min(R.duels, Parcours.maxDuels(R.etapes));
    majModes();
  }
  // Affiche les nombres et les détails des modes cochés ; renvoie un message d'erreur ou ''.
  function majModes() {
    $$('[data-o]').forEach(i => { R[i.dataset.o] = i.checked ? 1 : 0; });
    for (const k in NOMBRES) {
      const o = $(`[data-n=${k}]`), [a, b] = bornes(k);
      o.textContent = R[k] + (o.dataset.u ? ' ' + o.dataset.u : '');
      $(`[data-a=moins][data-v=${k}]`).disabled = R[k] <= a;
      $(`[data-a=plus][data-v=${k}]`).disabled = R[k] >= b;
    }
    $$('[data-de]').forEach(d => { d.hidden = !R[d.dataset.de]; });
    const D = Parcours.etapesDuel(R.etapes, R.duels);
    $('#info-duels').textContent = D.length ? `À la fin ${D.length > 1 ? 'des étapes' : 'de l’étape'} ${liste(D)} : 4 questions entre deux équipes.${R.equipes % 2 ? ' Nombre d’équipes impair : un duel se joue à trois (1 gagnant, 2 perdants).' : ''}`
      : `Aucun duel.${R.etapes < 4 ? ' Plusieurs duels : 4 étapes ou plus (un duel toutes les deux étapes).' : ''}`;
    const M = Parcours.modesDe(R);
    $('#suite-modes').textContent = M.length > 1 ? `Ordre de jeu : ${M.map(m => Contenu.MODES[m][0]).join(', puis ')}.${R.chasse ? ' Les résultats fixent le départ décalé de la chasse.' : ''}` : M[0] === 'chasse' ? 'Chasse seule : toutes les équipes partent en même temps.' : '';
    ecrire(CLE, R);
    if (!M.length) return 'Choisissez au moins un mode de jeu.';
    if (R.montre && !R.points && !R.angles) return 'Contre la montre : cochez « Points cardinaux seulement » ou « Angles ».';
    return '';
  }

  // Terrain : résumé, plan et avertissements.
  function majTerrain() {
    const err = lireTerrain(false);
    $('#err-terrain').textContent = err;
    $('#resume').textContent = `${R.L} × ${R.l} m, ${R.n} plots, cap ${R.cap === null ? '?' : R.cap + '°'}${habituel() ? '' : ' (modifié)'}`;
    $('#habituel').hidden = habituel();
    if (err) { $('#plan').innerHTML = $('#dispo').innerHTML = ''; return; }
    const X = Plots.terrain(R.L, R.l, R.n);
    $('#plan').innerHTML = carte(X, { cap: R.cap });
    let avis = '';
    if (R.n < 12) avis = 'Avec moins de 12 plots, les parcours sont peu variés.';
    else if (X.ecart < ECART_MIN) {
      let m = R.n;
      while (m >= 12 && Plots.terrain(R.L, R.l, m).ecart < ECART_MIN) m--;
      avis = `Plots très serrés : les équipes risquent de se tromper. ${m >= 12 ? `Essayez ${m} plots.` : 'Agrandissez le terrain si possible.'}`;
    }
    $('#dispo').innerHTML = `Un plot tous les <strong>${nb(X.dx)} m</strong> en longueur et tous les <strong>${nb(X.dy)} m</strong> en largeur.${avis ? `<br><strong class="avis">${avis}</strong>` : ''}`;
  }
  // Lit les champs du terrain dans R ; renvoie un message d'erreur ou ''. Le cap n'est exigé que pour continuer.
  function lireTerrain(tout) {
    const r = { pas: +$('[data-k=pas]').value };
    for (const k in CHAMPS) {
      const v = $(`[data-k=${k}]`).value.trim(), [t, b] = CHAMPS[k];
      if (!/^\d+$/.test(v) || +v < b[0] || +v > b[1]) return `${t.replace(' (m)', '')} : entrez un nombre entier de ${b[0]} à ${b[1]}.`;
      r[k] = +v;
    }
    if (r.l > r.L) return 'La longueur doit être plus grande que la largeur.';
    const c = $('[data-k=cap]').value.trim();
    if (c && !(/^\d+$/.test(c) && +c < 360)) return 'Orientation : entrez un nombre de 0 à 359.';
    if (!c && tout) return 'Entrez l’orientation du terrain.';
    Object.assign(R, r, { cap: c ? +c : null });
    ecrire(CLE, R);
    return '';
  }

  // ---------- Page 2 : pose des plots, impressions, lancement ----------
  function preparer() {
    const X = Plots.terrain(R.L, R.l, R.n);
    const garde = enCours();
    ecranProf(`${barre('Préparer la course', 'Réglages')}
      ${garde ? `<button class="btn reprendre" data-a="reprendre">Revenir à la partie en cours <span>${Parcours.lisible(garde.code)}</span></button>` : ''}
      <section class="bloc"><h2>1. Poser les ${R.n} plots</h2>
        <p>Mesurez depuis le coin A. Dans les deux sens, les distances sont écrites au bord du plan.</p>
        ${carte(X, { cap: R.cap, cotes: true })}
        <p>Posez chaque QR code sur le plot qui porte le même numéro : seuls les <strong>n° 1 à ${R.n}</strong> servent.</p>
        <div class="rang"><button class="btn doux" data-a="plan">Imprimer ce plan</button><button class="btn doux" data-a="pdf">QR codes (PDF)</button></div>
        <p class="petit">Les 60 QR codes du PDF ne changent jamais : inutile de les réimprimer.</p></section>
      ${R.reperage && R.cartographe ? `<section class="bloc"><h2>2. Imprimer la feuille du Cartographe</h2>
        <p>Une par équipe, à 100 % (sans « ajuster à la page »). À refaire si vous changez le terrain.</p>
        <button class="btn doux" data-a="feuille">Imprimer la feuille</button></section>` : ''}
      <section class="bloc"><h2>${R.reperage && R.cartographe ? 3 : 2}. Lancer</h2><p>${Parcours.modesDe(R).map(m => Contenu.MODES[m][0]).join(', puis ')}</p><button class="btn grand" data-a="lancer">Calculer une partie</button><p class="erreur" id="err-lancer" role="alert"></p></section>`, {
      retour: reglages, pdf, reprendre: () => lancer(garde.code, garde), plan: () => imprimer('plan'), feuille: () => imprimer('feuille'),
      lancer: async () => {
        if (garde && !await O.fenetre('Calculer une nouvelle partie ?', `<p>Elle remplacera la partie ${Parcours.lisible(garde.code)} sur ce téléphone. Les élèves déjà lancés peuvent la finir.</p>`, ['Annuler', 'Calculer'])) return;
        $('#err-lancer').textContent = 'Calcul des parcours…';
        setTimeout(() => {
          const code = Parcours.nouveauCode(R, P && P.code);
          if (code) lancer(code); else $('#err-lancer').textContent = 'Aucun parcours possible avec ces réglages : changez le nombre de plots.';
        }, 30);
      }
    });
  }

  async function pdf() {
    const a = document.createElement('a');
    a.download = 'QR codes des plots.pdf';
    try { a.href = URL.createObjectURL(await (await fetch('qrcodes-plots.pdf')).blob()); } catch (e) { a.href = 'qrcodes-plots.pdf'; }
    document.body.append(a); a.click(); a.remove();
  }

  // ---------- Impressions ----------
  function imprimer(quoi) {
    const X = Plots.terrain(R.L, R.l, R.n);
    $('#impression').innerHTML = quoi === 'plan'
      ? `<div class="page"><h1>Plan de pose des plots (${R.L} m × ${R.l} m)</h1><p>Distances en mètres depuis le coin A. De A vers B, le terrain est à gauche et la boussole indique ${R.cap}°.</p>${carte(X, { cap: R.cap, cotes: true })}</div>`
      : feuille(X);
    window.print();
  }
  // Feuille du Cartographe : Nord en haut, échelle en pas, aucune ligne du terrain (il faut la boussole pour l'orienter).
  function feuille(X) {
    const largeur = (X.cols - 1) * X.dx, hauteur = (X.rangs - 1) * X.dy, t = R.cap * Math.PI / 180;
    const mm = e => 1000 / (e * R.pas);                          // millimètres sur la feuille pour 1 m, si 1 cm = e pas
    const ech = [2, 5, 10, 20, 50].find(e => mm(e) * Math.hypot(largeur, hauteur) <= 176) || 50, k = mm(ech);
    const mx = X.x0 + largeur / 2, my = X.y0 + hauteur / 2;
    const cases = [];                                            // Départ puis une case par étape, 5 par ligne
    ['Départ', ...Array.from({ length: R.etapes }, (_, k) => k + 1)].forEach((c, k) => { if (k % 5 === 0) cases.push([]); cases[cases.length - 1].push(c); });
    let s = '';
    for (let x = 5; x < 190; x += 10) s += `<line x1="${x}" y1="0" x2="${x}" y2="186" class="meridien"/>`;
    for (const p of X.plots) {
      const u = p.x - mx, v = p.y - my;
      const x = 95 + k * (u * Math.sin(t) - v * Math.cos(t)), y = 93 - k * (u * Math.cos(t) + v * Math.sin(t));
      s += `<circle cx="${x}" cy="${y}" r="1.1"/><text x="${x + 2}" y="${y - 1.5}">${p.feuille}</text>`;
    }
    let r = '';
    for (let a = 0; a < 360; a += 10) {
      const b = a * Math.PI / 180, g = a % 90 === 0 ? 5 : a % 30 === 0 ? 3.5 : 2;
      r += `<line x1="${30 * Math.sin(b)}" y1="${-30 * Math.cos(b)}" x2="${(30 - g) * Math.sin(b)}" y2="${-(30 - g) * Math.cos(b)}"/>`;
      if (a % 30 === 0) r += `<text x="${21 * Math.sin(b)}" y="${-21 * Math.cos(b) + 1.2}" class="deg">${a}</text>`;
    }
    for (const [n, x, y] of [['N', 0, -32], ['E', 34, 1.5], ['S', 0, 35.5], ['O', -34, 1.5]]) r += `<text x="${x}" y="${y}" class="card">${n}</text>`;
    return `<div class="page cartographe"><div class="cote-g"><h1>Feuille du Cartographe</h1><p>Équipe : ………</p>
      <svg viewBox="-38 -38 76 76" style="width:76mm;height:76mm" class="rose"><circle r="30"/>${r}<path d="M0-14L3 0H-3z"/><path d="M0 14L3 0H-3z" class="vide"/></svg>
      <p><b>1 cm pour ${ech} pas.</b> Le Nord est en haut : les lignes grises vont vers le Nord.</p>
      <svg viewBox="0 0 62 8" style="width:62mm;height:8mm" class="echelle"><path d="M1 5h50M1 3v4M11 3v4M21 3v4M31 3v4M41 3v4M51 3v4"/><text x="0" y="2">0</text><text x="46" y="2">${5 * ech} pas</text></svg>
      <table>${cases.map(l => `<tr>${l.map(c => `<th>${c}</th>`).join('')}</tr><tr>${l.map(() => '<td></td>').join('')}</tr>`).join('')}</table></div>
      <svg viewBox="0 0 190 186" style="width:190mm;height:186mm" class="points">${s}</svg></div>`;
  }

  // ---------- Partie ----------
  function lancer(code, garde) {
    P = Parcours.partie(code);
    R = {};
    for (const k in DEFAUT) R[k] = P.reglages[k];
    // Moments à suivre, selon les modes choisis. Le bilan précède la chasse (ou termine la partie).
    V = [{ t: 'depart', nom: 'Départ' }];
    if (P.reperage) P.reperage.etapes.forEach((e, k) => V.push({ t: 'etape', nom: 'Étape ' + (k + 1), e }));
    if (P.montre) V.push({ t: 'montre', nom: 'Contre la montre' });
    if (P.reperage || P.montre) V.push({ t: 'bilan', nom: 'Bilan' });
    if (P.chasse) V.push({ t: 'chasse', nom: 'Chasse' });
    vue = garde && garde.vue < V.length ? garde.vue : 0;
    temps = garde && garde.temps || [];
    chrono = garde && garde.chrono || 0;
    seule = -1;
    suivi();
  }
  const sauver = () => ecrire('prof', { code: P.code, vue, temps, chrono });

  function suivi() {
    sauver();
    clearInterval(tic);
    O.garderAllume();
    const v = V[vue], premier = P[P.modes[0]], C = P.chasse;
    const eq = Array.from({ length: P.equipes }, (_, k) => k), disques = {}, fleches = [];
    const montre = k => seule < 0 || seule === k;
    const poser = (i, k) => { if (montre(k)) (disques[i] = disques[i] || []).push(k); };
    const tracer = (k, T) => { if (montre(k)) fleches.push({ e: k, pts: [T[0].de, ...T.map(t => t.vers)] }); };
    const puce = k => `<button class="puce" data-a="filtre" data-v="${k}" aria-pressed="${seule === k}" aria-label="Voir seulement l’équipe ${k + 1}">${O.pastille(k)}</button>`;
    const n = i => P.plots[i].n, consigne = Parcours.consigne, suite = T => [n(T[0].de), ...T.map(t => n(t.vers))].join(' → ');
    const tableau = (titres, ligne) => `<table><thead><tr>${titres.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${eq.map(k => `<tr><td>${puce(k)}</td>${ligne(k).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const symb = v.t === 'etape' ? v.e.symbole : v.t === 'montre' || v.t === 'chasse' ? P[v.t].symbole : null;
    let corps = '';

    if (v.t === 'depart') {
      eq.forEach(k => poser(premier.departs[k], k));
      corps = `<p>Sur le téléphone Info, chaque équipe scanne ce QR code ou tape les ${Parcours.LETTRES} lettres, puis choisit son numéro. Envoyez chaque équipe à son plot de départ.</p>
        <p class="petit">Autres professeurs : même code, dans le mode prof.</p>
        ${tableau(['Équipe', 'Départ'], k => ['plot ' + n(premier.departs[k])])}`;
    } else if (v.t === 'etape') {
      const e = v.e;
      eq.forEach(k => { poser(e.trajets[k].vers, k); tracer(k, [e.trajets[k]]); });
      corps = tableau(['Équipe', 'Plots', 'Indice'], k => [suite([e.trajets[k]]), consigne(e.trajets[k])]);
      if (e.duels) corps += `<h2>Duels à l’arrivée</h2>
        ${e.duels.map((d, k) => { const S = Contenu.DUELS[e.series[k]], q = d.map(x => O.pastille(x)); return `<details><summary>${d.length > 2 ? `${q[0]}, ${q[1]} et ${q[2]}` : q.join(' contre ')} au plot ${n(e.trajets[d[0]].vers)}, série ${S.nom}${d.length > 2 ? ' : 1 gagnant, 2 perdants' : ''}</summary><ol>${S.questions.map(q => `<li>${q[0]} <strong>${q[1]}</strong></li>`).join('')}</ol></details>`; }).join('')}
        <p class="petit">Comparez les scores, puis les chronos en cas d’égalité. Touchez vous-même « On a gagné » ou « On a perdu » sur chaque téléphone.</p>`;
    } else if (v.t === 'montre') {
      const M = P.montre, vus = seule < 0 ? 1 : 6;
      eq.forEach(k => { poser(M.departs[k], k); tracer(k, M.trajets[k].slice(0, vus)); });
      corps = `<p>Annoncez le symbole : chaque téléphone lance ses <strong>${M.duree} min</strong> quand l’équipe le valide.</p>
        <p class="chrono" data-chrono hidden></p><button class="btn" data-a="chrono">${chrono ? 'Relancer mon chrono' : 'Lancer mon chrono'}</button>
        <p class="petit">Les 8 premiers plots de chaque équipe. La carte montre le premier trajet ; touchez une équipe pour en voir 6.</p>
        ${tableau(['Équipe', 'Plots'], k => [suite(M.trajets[k].slice(0, 8)) + '…'])}`;
    } else if (v.t === 'bilan') {
      const enTemps = !!P.reperage, carto = enTemps && R.cartographe;
      eq.forEach(k => { if (!P.montre) poser(P.reperage.etapes[P.reperage.etapes.length - 1].trajets[k].vers, k); else if (C) poser(C.departs[k], k); });
      corps = `<p>${carto && !P.montre ? 'Les équipes remplissent le terminal, puis vous annoncent leur temps.' : `Les équipes vous annoncent leur ${enTemps ? 'temps' : 'nombre de plots'}.`}${P.montre && enTemps ? ` Chaque plot du Contre la montre y enlève déjà ${VALEUR_PLOT} s.` : ''}${P.montre && C ? ' La carte montre les plots de départ de la chasse.' : ''}</p>
        ${tableau(['Équipe'].concat(carto ? ['Points du Cartographe'] : [], enTemps ? 'Temps' : 'Plots validés'), k => (carto ? [P.reperage.etapes.map(x => P.plots[x.trajets[k].vers].feuille).join(' · ')] : [])
          .concat(`<input class="temps" data-k="${k}" placeholder="${enTemps ? '8:45' : '7'}" autocomplete="off" aria-label="Résultat de l’équipe ${k + 1}" value="${temps[k] || ''}">`))}
        <div id="classement"></div>`;
    } else {
      const k = C.trajets[0].length, long = k > 5;   // longue course : un seul trajet par équipe sur la carte, sauf équipe choisie
      eq.forEach(e => { poser(C.departs[e], e); tracer(e, long && seule < 0 ? C.trajets[e].slice(0, 1) : C.trajets[e]); });
      corps = `<p>${k} plots sans pause. <strong>Le dernier est le même pour tous : le plot ${n(C.tresor)}.</strong> Les équipes y découvrent ce message : « ${Contenu.TRESOR} » Touchez une équipe pour ne voir que son trajet.</p>
        ${long ? tableau(['Équipe', 'Plots'], e => [suite(C.trajets[e])]) : tableau(['Équipe', 'Plots', 'Indices'], e => [suite(C.trajets[e]), C.trajets[e].map(consigne).join('<br>')])}`;
    }

    ecranProf(`${barre('Partie', 'Réglages')}
      <div class="code-partie"><span>Code de la partie</span><strong>${Parcours.lisible(P.code)}</strong>${v.t === 'depart' ? QR.svg('PARTIE-' + P.code) : ''}</div>
      <nav class="vues" aria-label="Moments de la partie">${V.map((x, k) => `<button data-a="vue" data-v="${k}" aria-current="${k === vue}">${x.nom}</button>`).join('')}</nav>
      ${symb !== null ? `<div class="annonce">${Symboles.svg(symb)}<div><span>Symbole à annoncer</span><strong>${Symboles.noms[symb]}</strong></div></div>` : ''}
      <section class="bloc">${carte(P.terrain, { cap: P.cap, fleches, disques, tresor: v.t === 'chasse' ? C.tresor : -1 })}${seule >= 0 ? '<button class="btn doux" data-a="filtre" data-v="-1">Voir toutes les équipes</button>' : ''}</section>
      <section class="bloc">${corps}</section>
      <p class="petit centre">Corriger un malus : sur le téléphone de l’équipe, appui long sur le numéro en haut à droite.</p>
      <div class="rang pied-prof">${vue ? `<button class="btn doux" data-a="vue" data-v="${vue - 1}">Précédent</button>` : ''}${vue < V.length - 1 ? `<button class="btn" data-a="vue" data-v="${vue + 1}">Suite : ${V[vue + 1].nom}</button>` : ''}</div>
      <details class="bloc"><summary>Les symboles de toute la partie</summary><ol class="suite-symb">${V.map(x => [x.nom, x.e ? x.e.symbole : P[x.t] && P[x.t].symbole]).filter(x => x[1] !== undefined).map(([nom, s]) => `<li>${Symboles.svg(s)} ${nom} : <strong>${Symboles.noms[s]}</strong></li>`).join('')}</ol></details>`, {
      retour: () => { clearInterval(tic); reglages(); },   // la partie reste gardée : « Revenir à la partie en cours »
      vue: x => { vue = +x; seule = -1; suivi(); },
      filtre: x => { const y = window.scrollY; seule = seule === +x ? -1 : +x; suivi(); window.scrollTo(0, y); },
      chrono: () => { chrono = Date.now(); const y = window.scrollY; suivi(); window.scrollTo(0, y); }
    });
    $$('.temps').forEach(i => i.oninput = () => { temps[+i.dataset.k] = i.value; sauver(); classer(); });
    if (v.t === 'bilan') classer();
    if (v.t === 'montre' && chrono) {
      const c = $('[data-chrono]'), maj = () => { const r = chrono + P.montre.duree * 60000 - Date.now(); c.hidden = false; c.textContent = r > 0 ? mmss(Math.ceil(r / 1000) * 1000) : 'Temps écoulé'; };
      tic = setInterval(maj, 250); maj();
    }
  }

  // Résultats annoncés par les équipes -> meilleur résultat à annoncer et retards au départ de la chasse.
  function classer() {
    const enTemps = !!P.reperage, lu = t => enTemps ? O.lireTemps(t) : /^\s*\d{1,2}\s*$/.test(t || '') ? +t : null;
    const L = Array.from({ length: P.equipes }, (_, k) => ({ k, s: lu(temps[k]) })).filter(x => x.s !== null).sort((a, b) => enTemps ? a.s - b.s : b.s - a.s);
    const dire = s => enTemps ? mmss(s * 1000) : `${s} plot${s > 1 ? 's' : ''}`;
    const retard = x => Math.min(RETARD_MAX, enTemps ? x.s - L[0].s : (L[0].s - x.s) * VALEUR_PLOT);
    $('#classement').innerHTML = L.length ? `<p class="annonce-temps">${P.chasse ? 'Meilleur résultat à annoncer' : 'Meilleur résultat'} : <strong>${dire(L[0].s)}</strong></p>
      <ol>${L.map(x => `<li>${O.nomEquipe(x.k)}, ${dire(x.s)}${P.chasse ? `, départ ${retard(x) ? '+' + mmss(retard(x) * 1000) : 'immédiat'}` : ''}</li>`).join('')}</ol>` : '';
  }

  window.Prof = { ouvrir, motDePasse };
})();
