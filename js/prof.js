/* Mode prof : préparation du terrain, lancement d'une partie, suivi étape par étape. */
(function () {
  const { $, $$, ecran, mmss, lire, ecrire } = O;
  const { PLOTS, TERRAIN, X0, Y0, PAS, COLS, RANGS } = Plots;
  const EMPREINTE = 2977239164;      // empreinte du mot de passe (majuscules ignorées)
  const VUES = ['Départ', 'Étape 1', 'Étape 2', 'Étape 3', 'Étape 4', 'Rassemblement', 'Finale'];
  let P = null, vue = 0, seule = -1, temps = [];

  const empreinte = t => [...t.trim().toLowerCase()].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const nb = x => String(x).replace('.', ',');
  const barre = (t, r) => `<header class="barre"><button class="lien" data-a="retour">${r || 'Retour'}</button><h1>${t}</h1></header>`;

  function ouvrir() {
    let ok = false;
    try { ok = sessionStorage.getItem('orientation-prof') === '1'; } catch (e) { /* rien */ }
    if (ok) return preparer();
    ecran('prof', `${barre('Mode prof')}
      <form class="bloc" data-f="ok"><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="off" required>
      <p class="erreur" role="alert"></p><button class="btn grand">Entrer</button></form>`, {
      retour: () => Accueil(),
      ok: f => {
        if (empreinte($('#mdp').value) !== EMPREINTE) { $('.erreur', f).textContent = 'Mot de passe incorrect.'; return; }
        try { sessionStorage.setItem('orientation-prof', '1'); } catch (e) { /* rien */ }
        preparer();
      }
    });
    $('#mdp').focus();
  }

  // ---------- Carte du terrain ----------
  // fleches : [{ e: équipe, pts: [indices de plots] }] ; disques : { indice de plot: [équipes] }
  function carte({ cap = null, fleches = [], cotes = false, disques = {}, tresor = -1 } = {}) {
    const L = TERRAIN.L, l = TERRAIN.l, Y = y => l - y;
    let s = `<rect x="0" y="0" width="${L}" height="${l}" class="pelouse"/>`;
    for (const x of [22, 50, 78]) s += `<line x1="${x}" y1="0" x2="${x}" y2="${l}" class="ligne"/>`;
    for (const x of [40, 60]) s += `<line x1="${x}" y1="0" x2="${x}" y2="${l}" class="ligne tiret"/>`;
    for (const x of [0, L]) s += `<path d="M${x - 1.5} ${l / 2 - 2.8}h3M${x - 1.5} ${l / 2 + 2.8}h3M${x} ${l / 2 - 2.8}v5.6" class="poteau"/>`;
    s += `<text x="-4" y="${l + 5}" class="coin">A</text><text x="${L + 4}" y="${l + 5}" class="coin">B</text>`;
    if (cotes) {
      for (let c = 0; c < COLS; c++) s += `<text x="${X0 + c * PAS}" y="${l + 5}" class="cote">${nb(X0 + c * PAS)}</text>`;
      for (let r = 0; r < RANGS; r++) s += `<text x="-5" y="${Y(Y0 + r * PAS) + 1}" class="cote">${nb(Y0 + r * PAS)}</text>`;
    }
    if (cap !== null) {
      const t = cap * Math.PI / 180, dx = Math.cos(t), dy = -Math.sin(t), cx = L + 13, cy = 16;
      const pointe = sens => `M${cx + sens * 7 * dx} ${cy + sens * 7 * dy}L${cx - 2.2 * dy} ${cy + 2.2 * dx}L${cx + 2.2 * dy} ${cy - 2.2 * dx}z`;
      s += `<g class="nord"><circle cx="${cx}" cy="${cy}" r="8"/><path d="${pointe(1)}"/><path class="sud" d="${pointe(-1)}"/><text x="${cx + 11 * dx}" y="${cy + 11 * dy + 1.6}">N</text></g>`;
    }
    for (const f of fleches) {
      for (let k = 0; k + 1 < f.pts.length; k++) {
        const a = PLOTS[f.pts[k]], b = PLOTS[f.pts[k + 1]], d = Parcours.distReelle(a, b), u = (b.x - a.x) / d, v = (b.y - a.y) / d;
        const dec = (f.e - 2.5) * .45, ox = -v * dec, oy = u * dec;   // léger décalage : les flèches ne se cachent pas
        const x1 = a.x + u * 3.2 + ox, y1 = a.y + v * 3.2 + oy, x2 = b.x - u * 5.4 + ox, y2 = b.y - v * 5.4 + oy, x3 = b.x - u * 3 + ox, y3 = b.y - v * 3 + oy;
        s += `<g style="--c:${Contenu.EQUIPES[f.e].c}" class="fleche"><line x1="${x1}" y1="${Y(y1)}" x2="${x2}" y2="${Y(y2)}"/><path d="M${x3} ${Y(y3)}L${x2 - v * 1.5} ${Y(y2 + u * 1.5)}L${x2 + v * 1.5} ${Y(y2 - u * 1.5)}z"/></g>`;
      }
    }
    for (const p of PLOTS) s += `<circle cx="${p.x}" cy="${Y(p.y)}" r="2.9" class="plot${p.i === tresor ? ' tresor' : ''}"/><text x="${p.x}" y="${Y(p.y) + 1.2}" class="num">${p.n}</text>`;
    for (const i in disques) {
      const p = PLOTS[i], D = disques[i];
      D.forEach((e, k) => {
        const q = Contenu.EQUIPES[e], x = p.x + (k - (D.length - 1) / 2) * 5.6, y = Y(p.y) - 5.2;
        s += `<circle cx="${x}" cy="${y}" r="2.7" fill="${q.c}" stroke="#fff" stroke-width=".5"/><text x="${x}" y="${y + 1.2}" style="fill:${q.t}">${e + 1}</text>`;
      });
    }
    return `<svg class="carte" viewBox="-9 -5 135 82" role="img" aria-label="Carte du terrain">${s}</svg>`;
  }

  // ---------- Préparation ----------
  function preparer() {
    const cap = lire('cap'), garde = lire('prof');
    ecran('prof', `${barre('Préparer la course', 'Accueil')}
      ${garde && Parcours.decoder(garde.code) ? `<button class="btn doux" data-a="reprendre">Reprendre la partie ${garde.code}</button>` : ''}
      <section class="bloc"><h2>1. Mesurer le cap du terrain</h2>
        <p>Choisissez une grande ligne de touche. Placez-vous au coin A et visez le coin B : <strong>le terrain doit être à votre gauche</strong>. Utilisez une des boussoles de la course.</p>
        <label for="cap">Cap de A vers B, en degrés</label><input id="cap" class="code" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="0 à 359" value="${cap === null ? '' : cap}"><p class="erreur" role="alert"></p></section>
      <section class="bloc"><h2>2. Poser les 24 plots</h2>
        <p>Comptez les distances depuis le coin A : 12,5 m, puis tous les 15 m, dans les deux sens. Posez chaque QR code sur le plot qui porte le même numéro.</p>
        <div id="plan"></div>
        <div class="rang"><button class="btn" data-a="pdf">Télécharger les QR codes (PDF)</button><button class="btn doux" data-a="plan">Imprimer ce plan</button><button class="btn doux" data-a="feuille">Imprimer la feuille du Cartographe</button></div>
        <p class="petit">La feuille du Cartographe dépend du cap : imprimez-la après l’avoir mesuré, à 100 % (sans « ajuster à la page »).</p></section>
      <section class="bloc"><h2>3. Lancer la partie</h2>
        <button class="btn grand" data-a="lancer">Lancer une partie</button>
        <p class="erreur" id="err-lancer" role="alert"></p>
        <details><summary>Autres actions</summary>
          <form class="rang" data-f="retrouver"><label for="rc">Retrouver une partie avec son code</label><input id="rc" maxlength="4" size="6" autocomplete="off" autocapitalize="characters"><button class="btn doux">Ouvrir</button></form>
          <p></p><button class="btn doux" data-a="effacer">Effacer les parties d’élèves gardées sur cet appareil</button></details></section>`, {
      retour: () => Accueil(),
      reprendre: () => lancer(garde.code, garde),
      pdf, plan: () => imprimer('plan'), feuille: () => imprimer('feuille'),
      lancer: () => {
        const c = lireCap();
        if (c === null) return manque();
        $('#err-lancer').textContent = 'Préparation des parcours…';
        setTimeout(() => { let code; do code = Parcours.nouveauCode(c); while (!Parcours.partie(code)); lancer(code); }, 30);
      },
      retrouver: () => { const d = Parcours.decoder($('#rc').value); if (d) lancer(d.code); else $('#err-lancer').textContent = 'Ce code n’existe pas.'; },
      effacer: async () => {
        if (await O.fenetre('Effacer les parties d’élèves ?', '<p>Les chronos gardés sur cet appareil seront perdus.</p>', ['Annuler', 'Effacer'])) { O.effacerTout(); ecrire('courante', null); }
      }
    });
    const maj = () => {
      const c = lireCap();
      ecrire('cap', c);
      $('#err-lancer').textContent = '';
      $('#plan').innerHTML = carte({ cap: c, cotes: true });
      $('.erreur', $('#cap').closest('section')).textContent = $('#cap').value && c === null ? 'Entrez un nombre entre 0 et 359.' : '';
    };
    $('#cap').oninput = maj;
    maj();
  }
  // Le code de partie garde le cap de 2° en 2° : bien plus fin que la lecture d'une boussole.
  function lireCap() { const t = $('#cap').value.trim(); return /^\d{1,3}$/.test(t) && +t < 360 ? +t : null; }
  function manque() { $('#err-lancer').textContent = 'Entrez d’abord le cap du terrain (point 1).'; $('#cap').focus(); }

  async function pdf() {
    const a = document.createElement('a');
    a.download = 'QR codes des plots.pdf';
    try { a.href = URL.createObjectURL(await (await fetch('qrcodes-plots.pdf')).blob()); } catch (e) { a.href = 'qrcodes-plots.pdf'; }
    document.body.append(a); a.click(); a.remove();
  }

  // ---------- Impressions ----------
  function imprimer(quoi) {
    const c = lireCap();
    if (c === null) return manque();
    $('#impression').innerHTML = quoi === 'plan'
      ? `<div class="page"><h1>Plan de pose des plots</h1><p>Distances en mètres depuis le coin A. De A vers B, le terrain est à gauche et la boussole indique ${c}°.</p>${carte({ cap: c, cotes: true })}</div>`
      : feuille(c);
    window.print();
  }
  // Feuille du Cartographe : Nord en haut, 1 cm pour 5 m, aucune ligne du terrain (il faut la boussole pour l'orienter).
  function feuille(cap) {
    const k = 2, t = cap * Math.PI / 180, mx = X0 + (COLS - 1) * PAS / 2, my = Y0 + (RANGS - 1) * PAS / 2;
    let s = '';
    for (let x = 5; x < 190; x += 10) s += `<line x1="${x}" y1="0" x2="${x}" y2="186" class="meridien"/>`;
    for (const p of PLOTS) {
      const u = p.x - mx, v = p.y - my;
      const X = 95 + k * (u * Math.sin(t) - v * Math.cos(t)), Y = 93 - k * (u * Math.cos(t) + v * Math.sin(t));
      s += `<circle cx="${X}" cy="${Y}" r="1.1"/><text x="${X + 2}" y="${Y - 1.5}">${p.feuille}</text>`;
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
      <p><b>1 cm pour 5 m.</b> Le Nord est en haut : les lignes grises vont vers le Nord.</p>
      <svg viewBox="0 0 58 8" style="width:58mm;height:8mm" class="echelle"><path d="M1 5h50M1 3v4M11 3v4M21 3v4M31 3v4M41 3v4M51 3v4"/><text x="0" y="2">0</text><text x="48" y="2">25 m</text></svg>
      <table><tr><th>Départ</th><th>1</th><th>2</th><th>3</th><th>4</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table></div>
      <svg viewBox="0 0 190 186" style="width:190mm;height:186mm" class="points">${s}</svg></div>`;
  }

  // ---------- Partie ----------
  function lancer(code, garde) {
    P = Parcours.partie(code);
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
    const n = i => PLOTS[i].n, consigne = t => `${Parcours.texteCap(t.cap)}, ${t.dist} m`;
    const tableau = (titres, ligne) => `<table><thead><tr>${titres.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${eq.map(k => `<tr><td>${puce(k)}</td>${ligne(k).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    let corps = '', symb = null;

    if (vue === 0) {
      eq.forEach(k => poser(P.departs[k], k));
      corps = `<p>Les élèves choisissent leur équipe puis tapent le code. Envoyez chaque équipe à son plot de départ.</p>
        ${tableau(['Équipe', 'Départ'], k => ['plot ' + n(P.departs[k])])}`;
    } else if (e) {
      symb = e.symbole;
      eq.forEach(k => { const t = e.trajets[k]; poser(t.vers, k); if (montre(k)) fleches.push({ e: k, pts: [t.de, t.vers] }); });
      corps = tableau(['Équipe', 'Plots', 'Indice'].concat(e.duels ? ['Code du perdant'] : []), k => {
        const t = e.trajets[k];
        return [`${n(t.de)} → ${n(t.vers)}`, consigne(t)].concat(e.duels ? [e.codes[k]] : []);
      });
      if (e.duels) corps += `<p>Duels : ${e.duels.map(d => `<span class="duel">${O.pastille(d[0])} contre ${O.pastille(d[1])}</span>`).join(' ')}</p>
        <p class="petit">Adversaire absent ou téléphone en panne : donnez son code à l’équipe arrivée, elle touche « On a gagné ! ».</p>`;
    } else if (vue === 5) {
      eq.forEach(k => poser(P.etapes[3].trajets[k].vers, k));
      corps = `<p>Les équipes sont sur les plots du centre. Elles remplissent le terminal, puis vous annoncent leur temps.</p>
        ${tableau(['Équipe', 'Points du Cartographe', 'Temps'], k => [P.etapes.map(x => PLOTS[x.trajets[k].vers].feuille).join(' · '),
          `<input class="temps" data-k="${k}" placeholder="8:45" autocomplete="off" aria-label="Temps de l’équipe ${k + 1}" value="${temps[k] || ''}">`])}
        <div id="classement"></div>`;
    } else {
      symb = F.symbole;
      eq.forEach(k => { const t = F.trajets[k]; poser(t[0].de, k); if (montre(k)) fleches.push({ e: k, pts: [t[0].de, t[0].vers, t[1].vers, t[2].vers] }); });
      corps = `<p>Trois plots sans pause. <strong>Le dernier est le même pour tous : le plot ${n(F.tresor)}.</strong> Attendez-y les équipes : la première arrivée gagne. Touchez une équipe pour ne voir que son trajet.</p>
        ${tableau(['Équipe', 'Plots', 'Indices'], k => { const t = F.trajets[k]; return [`${n(t[0].de)} → ${t.map(x => n(x.vers)).join(' → ')}`, t.map(consigne).join('<br>')]; })}`;
    }

    ecran('prof', `${barre('Partie', 'Préparation')}
      <div class="code-partie"><span>Code de la partie</span><strong>${P.code}</strong></div>
      <nav class="vues" aria-label="Moments de la partie">${VUES.map((v, k) => `<button data-a="vue" data-v="${k}" aria-current="${k === vue}">${v}</button>`).join('')}</nav>
      ${symb !== null ? `<div class="annonce">${Symboles.svg(symb)}<div><span>Symbole à annoncer</span><strong>${Symboles.noms[symb]}</strong></div></div>` : ''}
      <section class="bloc">${carte({ cap: P.cap, fleches, disques, tresor: vue === 6 ? F.tresor : -1 })}${seule >= 0 ? '<button class="btn doux" data-a="filtre" data-v="-1">Voir toutes les équipes</button>' : ''}</section>
      <section class="bloc">${corps}</section>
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

  window.Prof = { ouvrir, empreinte };
})();
