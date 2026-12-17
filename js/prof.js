/* Mode prof : réglages du terrain, pose des plots et impressions, lancement d'une partie, suivi étape par étape. */
(function () {
  const { $, $$, ecran, mmss, lire, ecrire } = O;
  const EMPREINTE = 2977239164;      // empreinte du mot de passe (majuscules ignorées)
  const VUES = ['Départ', 'Étape 1', 'Étape 2', 'Étape 3', 'Étape 4', 'Rassemblement', 'Finale'];
  let R = null, P = null, vue = 0, seule = -1, temps = [];   // R : réglages { L, l, n, cap, pas }

  const empreinte = t => [...t.trim().toLowerCase()].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const motDePasse = t => empreinte(t) === EMPREINTE;
  const nb = x => String(x).replace('.', ',');
  const barre = (t, r) => `<header class="barre"><button class="lien" data-a="retour">${r || 'Retour'}</button><h1>${t}</h1></header>`;

  function ouvrir() {
    let ok = false;
    try { ok = sessionStorage.getItem('orientation-prof') === '1'; } catch (e) { /* rien */ }
    if (ok) return reglages();
    ecran('prof', `${barre('Mode prof')}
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
        const dec = (f.e - 2.5) * .45, ox = -q * dec, oy = p * dec;   // léger décalage : les flèches ne se cachent pas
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
  const DEFAUT = { L: 40, l: 20, n: 15, cap: null, pas: 70 };
  const CHAMPS = { L: ['Longueur (m)', Plots.BORNES.L], l: ['Largeur (m)', Plots.BORNES.l], n: ['Nombre de plots', Plots.BORNES.n] };
  // En dessous, les simulations donnent trop de mauvais plots sur les longs trajets (18 plots au plus sur 40 x 20 m).
  const ecartMin = () => .16 * Math.min(60, Math.hypot(R.L, R.l));
  function reglages() {
    R = { ...DEFAUT, ...lire('reglages') };
    const garde = lire('prof');
    ecran('prof', `${barre('Réglages du terrain', 'Accueil')}
      ${garde && Parcours.partie(garde.code) ? `<button class="btn doux" data-a="reprendre">Reprendre la partie ${Parcours.lisible(garde.code)}</button>` : ''}
      <form class="bloc" data-f="rejoindre"><label for="rc"><strong>Suivre une partie déjà lancée</strong> sur un autre téléphone</label>
        <div class="rang"><input id="rc" class="code" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="code à 8 lettres" required><button class="btn">Suivre</button></div>
        <p class="erreur" role="alert"></p></form>
      <form class="bloc" id="terrain" data-f="suite"><h2>Nouvelle partie</h2>
        <div class="champs">${Object.entries(CHAMPS).map(([k, [t, b]]) => `<label>${t}<input data-k="${k}" inputmode="numeric" maxlength="3" autocomplete="off" value="${R[k]}" aria-describedby="b-${k}"><small id="b-${k}">de ${b[0]} à ${b[1]}</small></label>`).join('')}
          <label>Orientation (°)<input data-k="cap" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="cap" value="${R.cap === null ? '' : R.cap}"><small>de 0 à 359</small></label></div>
        <p class="petit"><strong>Orientation :</strong> placez-vous au coin A d’une longueur et visez le coin B, avec <strong>le terrain à votre gauche</strong>. Notez le cap lu sur une des boussoles des élèves.</p>
        <p class="erreur" role="alert"></p><div id="plan"></div><p id="dispo"></p>
        <label class="ligne">Longueur d’un pas <select data-k="pas">${Parcours.PAS_CM.map(c => `<option value="${c}" ${c === R.pas ? 'selected' : ''}>${c} cm</option>`).join('')}</select></label>
        <button class="btn grand">Suite : poser les plots</button></form>
      <details class="bloc"><summary>Autres actions</summary>
        <button class="btn doux" data-a="effacer">Effacer les parties d’élèves gardées sur cet appareil</button></details>`, {
      retour: () => Accueil(),
      reprendre: () => lancer(garde.code, garde),
      suite: () => {
        const err = lireReglages(true);
        $('#terrain .erreur').textContent = err;
        if (!err) preparer();
      },
      // Le code contient tout : ce téléphone recalcule la même partie et reprend les mêmes réglages.
      rejoindre: f => {
        const d = Parcours.decoder($('#rc').value);
        if (!d || !Parcours.partie(d.code)) { $('.erreur', f).textContent = 'Ce code n’existe pas. Vérifiez les 8 lettres.'; return; }
        lancer(d.code, garde && garde.code === d.code ? garde : null);
        ecrire('reglages', R);
      },
      effacer: async () => {
        if (await O.fenetre('Effacer les parties d’élèves ?', '<p>Les chronos gardés sur cet appareil seront perdus.</p>', ['Annuler', 'Effacer'])) { O.effacerTout(); ecrire('courante', null); }
      }
    });
    const maj = () => {
      const err = lireReglages(false);
      $('#terrain .erreur').textContent = err;
      if (err) { $('#plan').innerHTML = $('#dispo').innerHTML = ''; return; }
      const X = Plots.terrain(R.L, R.l, R.n);
      $('#plan').innerHTML = carte(X, { cap: R.cap });
      let avis = '';
      if (R.n < 12) avis = 'Avec moins de 12 plots, les parcours sont peu variés.';
      else if (X.ecart < ecartMin()) {
        let m = R.n;
        while (m >= 12 && Plots.terrain(R.L, R.l, m).ecart < ecartMin()) m--;
        avis = `Plots très serrés : les équipes risquent de se tromper. ${m >= 12 ? `Essayez ${m} plots.` : 'Agrandissez le terrain si possible.'}`;
      }
      $('#dispo').innerHTML = `Un plot tous les <strong>${nb(X.dx)} m</strong> en longueur et tous les <strong>${nb(X.dy)} m</strong> en largeur.${avis ? `<br><strong class="avis">${avis}</strong>` : ''}`;
    };
    $$('[data-k]').forEach(i => i.oninput = maj);
    maj();
  }
  // Lit les champs dans R ; renvoie un message d'erreur ou ''. Le cap n'est exigé que pour continuer.
  function lireReglages(tout) {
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
    R = { ...r, cap: c ? +c : null };
    ecrire('reglages', R);
    return '';
  }

  // ---------- Page 2 : pose des plots, impressions, lancement ----------
  function preparer() {
    const X = Plots.terrain(R.L, R.l, R.n);
    ecran('prof', `${barre('Préparer la course', 'Réglages')}
      <section class="bloc"><h2>1. Poser les ${R.n} plots</h2>
        <p>Mesurez depuis le coin A. Dans les deux sens, les distances sont écrites au bord du plan.</p>
        ${carte(X, { cap: R.cap, cotes: true })}
        <p>Posez chaque QR code sur le plot qui porte le même numéro : seuls les <strong>n° 1 à ${R.n}</strong> servent.</p>
        <div class="rang"><button class="btn doux" data-a="plan">Imprimer ce plan</button><button class="btn doux" data-a="pdf">QR codes (PDF)</button></div>
        <p class="petit">Les 60 QR codes du PDF ne changent jamais : inutile de les réimprimer.</p></section>
      <section class="bloc"><h2>2. Imprimer la feuille du Cartographe</h2>
        <p>Une par équipe, à 100 % (sans « ajuster à la page »). À refaire si vous changez les réglages.</p>
        <button class="btn doux" data-a="feuille">Imprimer la feuille</button></section>
      <section class="bloc"><h2>3. Lancer</h2><button class="btn grand" data-a="lancer">Calculer une partie</button><p class="erreur" id="err-lancer" role="alert"></p></section>`, {
      retour: reglages, pdf, plan: () => imprimer('plan'), feuille: () => imprimer('feuille'),
      lancer: () => {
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
      <table><tr><th>Départ</th><th>1</th><th>2</th><th>3</th><th>4</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table></div>
      <svg viewBox="0 0 190 186" style="width:190mm;height:186mm" class="points">${s}</svg></div>`;
  }

  // ---------- Partie ----------
  function lancer(code, garde) {
    P = Parcours.partie(code);
    R = { L: P.terrain.L, l: P.terrain.l, n: P.terrain.n, cap: P.cap, pas: P.pas };
    vue = garde ? garde.vue : 0;
    temps = garde && garde.temps || [];
    seule = -1;
    suivi();
  }
  const sauver = () => ecrire('prof', { code: P.code, vue, temps });

  function suivi() {
    sauver();
    O.garderAllume();
    const F = P.finale, e = vue >= 1 && vue <= 4 ? P.etapes[vue - 1] : null;
    const eq = [0, 1, 2, 3, 4, 5], disques = {}, fleches = [];
    const montre = k => seule < 0 || seule === k;
    const poser = (i, k) => { if (montre(k)) (disques[i] = disques[i] || []).push(k); };
    const puce = k => `<button class="puce" data-a="filtre" data-v="${k}" aria-pressed="${seule === k}" aria-label="Voir seulement l’équipe ${k + 1}">${O.pastille(k)}</button>`;
    const n = i => P.plots[i].n, consigne = Parcours.consigne;
    const tableau = (titres, ligne) => `<table><thead><tr>${titres.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${eq.map(k => `<tr><td>${puce(k)}</td>${ligne(k).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    let corps = '', symb = null;

    if (vue === 0) {
      eq.forEach(k => poser(P.departs[k], k));
      corps = `<p>Sur le téléphone Info, chaque équipe choisit son numéro puis tape le code. Envoyez chaque équipe à son plot de départ.</p>
        <p class="petit">Autres professeurs : tapez ce même code dans le mode prof.</p>
        ${tableau(['Équipe', 'Départ'], k => ['plot ' + n(P.departs[k])])}`;
    } else if (e) {
      symb = e.symbole;
      eq.forEach(k => { const t = e.trajets[k]; poser(t.vers, k); if (montre(k)) fleches.push({ e: k, pts: [t.de, t.vers] }); });
      corps = tableau(['Équipe', 'Plots', 'Indice'], k => [`${n(e.trajets[k].de)} → ${n(e.trajets[k].vers)}`, consigne(e.trajets[k])]);
      if (e.duels) corps += `<h2>Duels à l’arrivée</h2>
        ${e.duels.map((d, k) => { const S = Contenu.DUELS[e.series[k]]; return `<details><summary>${O.pastille(d[0])} contre ${O.pastille(d[1])} au plot ${n(e.trajets[d[0]].vers)}, série ${S.nom}</summary><ol>${S.questions.map(q => `<li>${q[0]} <strong>${q[1]}</strong></li>`).join('')}</ol></details>`; }).join('')}
        <p class="petit">Comparez les deux scores, puis les chronos en cas d’égalité. Touchez vous-même « On a gagné » ou « On a perdu » sur chaque téléphone.</p>`;
    } else if (vue === 5) {
      eq.forEach(k => poser(P.etapes[3].trajets[k].vers, k));
      corps = `<p>Les équipes restent à leur plot. Elles remplissent le terminal, puis vous annoncent leur temps.</p>
        ${tableau(['Équipe', 'Points du Cartographe', 'Temps'], k => [P.etapes.map(x => P.plots[x.trajets[k].vers].feuille).join(' · '),
          `<input class="temps" data-k="${k}" placeholder="8:45" autocomplete="off" aria-label="Temps de l’équipe ${k + 1}" value="${temps[k] || ''}">`])}
        <div id="classement"></div>`;
    } else {
      symb = F.symbole;
      eq.forEach(k => { const t = F.trajets[k]; poser(t[0].de, k); if (montre(k)) fleches.push({ e: k, pts: [t[0].de, t[0].vers, t[1].vers, t[2].vers] }); });
      corps = `<p>Trois plots sans pause. <strong>Le dernier est le même pour tous : le plot ${n(F.tresor)}.</strong> Les équipes y découvrent ce message : « ${Contenu.TRESOR} » Touchez une équipe pour ne voir que son trajet.</p>
        ${tableau(['Équipe', 'Plots', 'Indices'], k => { const t = F.trajets[k]; return [`${n(t[0].de)} → ${t.map(x => n(x.vers)).join(' → ')}`, t.map(consigne).join('<br>')]; })}`;
    }

    ecran('prof', `${barre('Partie', 'Préparation')}
      <div class="code-partie"><span>Code de la partie</span><strong>${Parcours.lisible(P.code)}</strong></div>
      <nav class="vues" aria-label="Moments de la partie">${VUES.map((v, k) => `<button data-a="vue" data-v="${k}" aria-current="${k === vue}">${v}</button>`).join('')}</nav>
      ${symb !== null ? `<div class="annonce">${Symboles.svg(symb)}<div><span>Symbole à annoncer</span><strong>${Symboles.noms[symb]}</strong></div></div>` : ''}
      <section class="bloc">${carte(P.terrain, { cap: P.cap, fleches, disques, tresor: vue === 6 ? F.tresor : -1 })}${seule >= 0 ? '<button class="btn doux" data-a="filtre" data-v="-1">Voir toutes les équipes</button>' : ''}</section>
      <section class="bloc">${corps}</section>
      <p class="petit centre">Corriger un malus : sur le téléphone de l’équipe, appui long sur le numéro en haut à droite.</p>
      <div class="rang pied-prof">${vue ? `<button class="btn doux" data-a="vue" data-v="${vue - 1}">Précédent</button>` : ''}${vue < 6 ? `<button class="btn" data-a="vue" data-v="${vue + 1}">Suite : ${VUES[vue + 1]}</button>` : ''}</div>
      <details class="bloc"><summary>Les symboles de toute la partie</summary><ol class="suite-symb">${P.etapes.map(x => x.symbole).concat(F.symbole).map((s, k) => `<li>${Symboles.svg(s)} ${k < 4 ? 'Étape ' + (k + 1) : 'Finale'} : <strong>${Symboles.noms[s]}</strong></li>`).join('')}</ol></details>`, {
      retour: preparer,
      vue: v => { vue = +v; seule = -1; suivi(); },
      filtre: v => { const y = window.scrollY; seule = seule === +v ? -1 : +v; suivi(); window.scrollTo(0, y); }
    });
    $$('.temps').forEach(i => i.oninput = () => { temps[+i.dataset.k] = i.value; sauver(); classer(); });
    if (vue === 5) classer();
  }

  // Temps annoncés par les équipes -> meilleur temps à annoncer et retards au départ.
  function classer() {
    const L = [0, 1, 2, 3, 4, 5].map(k => ({ k, s: O.lireTemps(temps[k]) })).filter(x => x.s !== null).sort((a, b) => a.s - b.s);
    $('#classement').innerHTML = L.length ? `<p class="annonce-temps">Meilleur temps à annoncer : <strong>${mmss(L[0].s * 1000)}</strong></p>
      <ol>${L.map(x => `<li>${O.nomEquipe(x.k)}, ${mmss(x.s * 1000)}, départ ${x.s === L[0].s ? 'immédiat' : '+' + mmss(Math.min(90, x.s - L[0].s) * 1000)}</li>`).join('')}</ol>` : '';
  }

  window.Prof = { ouvrir, motDePasse };
})();
