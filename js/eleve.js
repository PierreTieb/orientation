/* Mode élève : équipe -> code -> (symbole -> indice -> plot -> duel ou énigme) x 4 -> terminal -> bilan -> finale. */
(function () {
  const { $, $$, ecran, fenetre, mmss, lire, ecrire } = O;
  const PEN_PLOT = 30, MALUS_DUEL = 15, BONUS_ENIGME = 5, PEN_POINT = 10, RETARD_MAX = 90;
  const { PLOTS } = Plots;
  let st = null, P = null, tic = null;

  const cle = () => `partie-${st.code}-${st.equipe}`;
  function garder() { ecrire(cle(), st); ecrire('courante', { code: st.code, equipe: st.equipe }); }
  function aller(phase) { st.phase = phase; garder(); montrer(); }

  function ouvrir() {
    clearInterval(tic);
    ecran('eleve', `
      ${haut('Votre équipe')}
      <div class="equipes">${Contenu.EQUIPES.map((q, e) => `<button class="carte-equipe" style="--c:${q.c};--t:${q.t}" data-a="equipe" data-v="${e}"><b>${e + 1}</b>${q.nom}</button>`).join('')}</div>`,
      { retour: () => Accueil(), equipe: e => demanderCode(+e) });
  }
  const haut = t => `<header class="barre"><button class="lien" data-a="retour">Retour</button><h1>${t}</h1></header>`;

  function demanderCode(e) {
    ecran('eleve', `
      ${haut('Rejoindre la partie')}
      <p class="centre">${O.nomEquipe(e)}</p>
      <form class="bloc" data-f="lancer"><label for="code">Code donné par le professeur</label>
        <input id="code" class="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
        <p class="erreur" role="alert"></p><button class="btn grand">Lancer</button></form>`,
      { retour: ouvrir, lancer: f => {
        const d = Parcours.decoder($('#code').value), err = $('.erreur', f);
        if (!d) { err.textContent = 'Ce code n’existe pas. Vérifiez les 4 lettres.'; return; }
        err.textContent = 'Préparation de la course…';
        setTimeout(() => {
          const deja = lire(`partie-${d.code}-${e}`);
          st = deja || { code: d.code, equipe: e, phase: 'symbole', etape: 1, t0: 0, choix: -1, temps: [], pen: [], bonus: [], vus: [] };
          P = Parcours.partie(d.code); garder(); montrer();
        }, 30);
      } });
    $('#code').focus();
  }

  function reprendre() {
    const c = lire('courante');
    if (!c) return false;
    st = lire(`partie-${c.code}-${c.equipe}`);
    P = st && Parcours.partie(st.code);
    if (!P) return false;
    montrer();
    return true;
  }

  // ---------- Aides ----------
  const enFinale = () => st.etape > Parcours.ETAPES;
  const E = () => P.etapes[st.etape - 1];
  const vraiTrajet = () => enFinale() ? P.finale.trajets[st.equipe][st.jambe || 0] : E().trajets[st.equipe];
  const bonSymbole = () => enFinale() ? P.finale.symbole : E().symbole;
  const trajetChoisi = () => enFinale() && st.jambe ? vraiTrajet() : (enFinale() ? P.finale : E()).indices[st.equipe][st.choix];
  const somme = l => l.reduce((a, b) => a + (b || 0), 0);
  const total = () => Math.max(0, somme(st.temps) + somme(st.pen) - somme(st.bonus));
  const ajouter = (liste, s) => { liste[st.etape - 1] = (liste[st.etape - 1] || 0) + s; };
  const adversaire = () => { const d = E().duels.find(x => x.includes(st.equipe)); return d[0] === st.equipe ? d[1] : d[0]; };
  const plotDe = i => `plot n° ${PLOTS[i].n}`;

  function bandeau(t) {
    return `<header class="barre"><button class="lien" data-a="quitter">Quitter</button><h1>${t}</h1>${O.pastille(st.equipe)}</header>`;
  }
  async function quitter() {
    if (await fenetre('Quitter la partie ?', '<p>Votre avancée est gardée : le même code et la même équipe la feront revenir. Le chrono, lui, continue.</p>', ['Rester', 'Quitter'])) {
      ecrire('courante', null); clearInterval(tic); Accueil();
    }
  }
  function roles() {
    const L = Contenu.ROLES.slice();
    if (enFinale()) L[3] = Contenu.ECLAIREUR;
    const s = st.etape - 1;
    return `<ul class="roles">${L.map((r, k) => `<li><b>Joueur ${(k + s) % 4 + 1}</b><span><strong>${r[0]}</strong> ${r[1]}</span></li>`).join('')}</ul>`;
  }
  function chaque(f) { clearInterval(tic); f(); tic = setInterval(f, 250); }

  function montrer() {
    clearInterval(tic);
    ({ symbole, indice, arrivee, terminal, bilan, fin })[st.phase]();
  }

  // ---------- Choix du symbole ----------
  function symbole() {
    const depart = st.etape === 1 && !st.t0 ? `<div class="bloc"><p>Votre départ : <strong>${plotDe(P.departs[st.equipe])}</strong>, point <strong>${PLOTS[P.departs[st.equipe]].feuille}</strong> sur la feuille du Cartographe.</p>
      <button class="btn doux" data-a="essai">Tester la caméra</button></div>` : '';
    ecran('eleve', `
      ${bandeau(enFinale() ? 'Finale' : 'Étape ' + st.etape + ' sur ' + Parcours.ETAPES)}
      ${st.t0 ? '<p class="chrono" data-chrono></p>' : depart + `<details class="bloc" open><summary>Qui fait quoi ?</summary>${roles()}</details>`}
      <h2>Quel symbole le professeur a-t-il annoncé ?</h2>
      ${enFinale() && !st.t0 ? `<p>${st.retard ? `Votre compte à rebours de ${mmss(st.retard * 1000)} démarre quand vous validez.` : 'Vous êtes en tête : départ immédiat !'}</p>` : ''}
      <div class="symboles">${Symboles.noms.map((n, k) => `<button data-a="choisir" data-v="${k}" aria-pressed="false">${Symboles.svg(k)}${n}</button>`).join('')}</div>
      <div class="pied" hidden><button class="btn grand" data-a="valider"></button></div>`, {
      quitter,
      essai: async () => {
        const i = await O.scanner('Scannez votre plot de départ');
        if (i < 0) return;
        const bon = i === P.departs[st.equipe];
        fenetre(bon ? 'C’est bien votre départ' : 'Mauvais plot de départ', `<p>${bon ? 'La caméra marche. Attendez le symbole du professeur.' : `Vous êtes au ${plotDe(i)}. Rejoignez le ${plotDe(P.departs[st.equipe])}.`}</p>`, ['OK']);
      },
      choisir: (k, b) => {
        $$('.symboles button').forEach(x => x.setAttribute('aria-pressed', x === b));
        const p = $('.pied'); p.hidden = false; p.dataset.k = k;
        $('button', p).textContent = `Valider : ${Symboles.noms[k]}`;
      },
      valider: () => {
        st.choix = +$('.pied').dataset.k;
        if (!st.t0) { st.t0 = Date.now() + (enFinale() ? st.retard * 1000 : 0); st.vus = []; }
        aller('indice');
      }
    });
    if (st.t0) chaque(() => { $('[data-chrono]').textContent = mmss(Date.now() - st.t0); });
  }

  // ---------- Indice et recherche du plot ----------
  function indice() {
    O.garderAllume();
    const t = trajetChoisi(), attente = st.t0 - Date.now(), bloc = (st.bloc || 0) - Date.now();
    if (attente > 0 || bloc > 0) {
      ecran('eleve', `${bandeau('Finale')}<div class="bloc centre"><h2>${attente > 0 ? 'Départ dans' : 'Pénalité : restez sur place'}</h2><p class="chrono" data-chrono></p>
        ${attente > 0 ? roles() : `<p>${st.aide || ''}</p>`}</div>`, { quitter });
      const but = attente > 0 ? st.t0 : st.bloc;
      chaque(() => { const r = but - Date.now(); if (r <= 0) montrer(); else $('[data-chrono]').textContent = mmss(Math.ceil(r / 1000) * 1000); });
      return;
    }
    const cap = Parcours.texteCap(t.cap);
    const changer = !st.jambe;
    ecran('eleve', `
      ${bandeau(enFinale() ? `Finale, plot ${(st.jambe || 0) + 1} sur 3` : 'Étape ' + st.etape)}
      <p class="chrono" data-chrono></p>
      <div class="indice">
        ${changer ? `<p class="rappel">${Symboles.svg(st.choix)} ${Symboles.noms[st.choix]}</p>` : ''}
        <p class="cap">${cap[0].toUpperCase() + cap.slice(1)}</p>
        <p class="dist">${t.dist} m</p>
        <p>Depuis le ${plotDe(t.de)}.${enFinale() && st.jambe === 2 ? ' <strong>C’est le dernier !</strong>' : ''}</p>
      </div>
      ${st.aide ? `<p class="aide">${st.aide}</p>` : ''}
      <button class="btn grand" data-a="scan">Scanner le plot</button>
      ${changer ? '<button class="btn doux" data-a="changer">Changer de symbole</button>' : ''}`,
      { quitter, scan, changer: () => { st.aide = ''; aller('symbole'); } });
    chaque(() => { $('[data-chrono]').textContent = mmss(Date.now() - st.t0); });
  }

  async function scan() {
    const i = await O.scanner('Scannez le plot trouvé'), quand = Date.now();
    if (i < 0) return;
    const t = trajetChoisi(), bon = st.jambe || st.choix === bonSymbole();
    if (i === t.de) return fenetre('C’est votre plot de départ', '<p>Avancez dans la direction donnée avant de scanner.</p>', ['OK']);
    if (!bon) {
      st.aide = ''; garder();
      await fenetre('Signal piégé !', `<p>Le symbole « ${Symboles.noms[st.choix]} » n’était pas le bon. Retournez au ${plotDe(t.de)} et choisissez le symbole annoncé. Le chrono continue.</p>`, ['Choisir un symbole'], 'alerte');
      return aller('symbole');
    }
    if (i !== t.vers) {
      const neuf = !st.vus.includes(i);
      const aide = `${Parcours.diagnostic(t, i, P.cap)} Repartez du ${plotDe(t.de)}.`;
      if (neuf) { st.vus.push(i); if (!enFinale()) ajouter(st.pen, PEN_PLOT); else st.bloc = Date.now() + PEN_PLOT * 1000; }
      st.aide = aide; garder(); montrer();
      if (!enFinale()) await fenetre('Ce n’est pas le bon plot', `<p>${aide}</p><p>${neuf ? `<strong>+${PEN_PLOT} s</strong>` : 'Déjà scanné : pas de nouvelle pénalité.'}</p>`, ['OK'], 'alerte');
      return;
    }
    st.aide = ''; st.vus = [];
    if (enFinale()) {
      if ((st.jambe || 0) < 2) { st.jambe = (st.jambe || 0) + 1; garder(); montrer(); return fenetre('Plot trouvé !', `<p>Plus que ${3 - st.jambe} à atteindre. Le prochain indice est affiché.</p>`, ['Continuer']); }
      st.fin = Math.round((quand - st.t0) / 1000);
      return aller('fin');
    }
    st.temps[st.etape - 1] = Math.round((quand - st.t0) / 1000);
    aller('arrivee');
  }

  // ---------- Arrivée d'une étape : duel ou énigme ----------
  function suivante() {
    st.resultat = null;
    if (st.etape === Parcours.ETAPES) return aller('terminal');
    st.etape++; st.t0 = 0; st.choix = -1;
    aller('symbole');
  }
  function arrivee() {
    const s = st.etape - 1, pen = st.pen[s] || 0, e = E();
    const tete = `${bandeau('Étape ' + st.etape)}<div class="bloc centre"><h2>Plot trouvé !</h2><p class="chrono">${mmss(st.temps[s] * 1000)}</p>
      ${pen && !st.resultat ? `<p>et ${pen} s de pénalité</p>` : ''}<p>Cartographe : tracez le trajet et notez le numéro du point atteint.</p></div>`;
    if (st.resultat) {
      ecran('eleve', `${tete}<div class="bloc centre">${st.resultat}</div><p class="centre">Restez à votre plot. Échangez vos rôles.</p><button class="btn grand" data-a="suite">Continuer</button>`, { quitter, suite: suivante });
      return;
    }
    if (e.duels) {
      const adv = adversaire(), k = e.duels.findIndex(x => x.includes(st.equipe));
      const defi = Contenu.DEFIS[(P.etapes[1].defi[0] + k + (st.etape > 2 ? 3 : 0)) % Contenu.DEFIS.length];
      ecran('eleve', `${tete}<div class="bloc defi"><h2>Duel contre l’équipe ${adv + 1} ${O.pastille(adv)}</h2><p>Attendez qu’elle arrive, puis relevez ce défi.</p><h3>${defi[0]}</h3><p>${defi[1]}</p></div>
        <div class="rang"><button class="btn grand" data-a="gagne">On a gagné !</button><button class="btn grand doux" data-a="perdu">On a perdu…</button></div>`, {
        quitter,
        gagne: () => codeVainqueur(adv),
        perdu: async () => {
          if (!await fenetre('Vous avez perdu ce duel ?', `<p>Malus de ${MALUS_DUEL} s.</p>`, ['Annuler', 'Oui, on a perdu'])) return;
          ajouter(st.pen, MALUS_DUEL);
          st.resultat = `<h2>Duel perdu : +${MALUS_DUEL} s</h2><p>Montrez ce code aux gagnants :</p><p class="chrono">${e.codes[st.equipe]}</p>`;
          garder(); montrer();
        }
      });
      return;
    }
    const q = Contenu.ENIGMES[(P.etapes[0].enigme[0] + st.equipe + (st.etape > 1 ? 6 : 0)) % Contenu.ENIGMES.length];
    const ordre = Parcours.hasard(e.enigme[st.equipe]).melange([q[1], ...q[2]]);
    ecran('eleve', `${tete}<div class="bloc"><h2>Énigme : ${BONUS_ENIGME} s à gagner</h2><p>${q[0]}</p>
      <div class="reponses">${ordre.map((r, k) => `<button class="btn doux" data-a="rep" data-v="${k}">${r}</button>`).join('')}</div><p class="petit">Un seul essai.</p></div>
      <button class="lien" data-a="passer">Passer l’énigme</button>`, {
      quitter,
      rep: k => {
        const ok = ordre[k] === q[1];
        if (ok) ajouter(st.bonus, BONUS_ENIGME);
        st.resultat = `<h2>${ok ? `Bonne réponse : −${BONUS_ENIGME} s` : 'Raté !'}</h2><p>${ok ? '' : `La réponse était : <strong>${q[1]}</strong>. `}${q[3]}</p>`;
        garder(); montrer();
      },
      passer: suivante
    });
  }
  function codeVainqueur(adv) {
    const d = document.createElement('div');
    d.className = 'voile';
    d.innerHTML = `<form class="fenetre" data-f="ok"><h2>Bravo !</h2><label for="cv">Tapez le code affiché sur le téléphone de l’équipe ${adv + 1}.</label>
      <input id="cv" class="code" inputmode="numeric" maxlength="3" autocomplete="off"><p class="erreur" role="alert"></p>
      <div class="rang"><button class="btn">Valider</button><button type="button" class="btn doux" data-a="non">Annuler</button></div></form>`;
    document.body.append(d);
    O.brancher(d, {
      non: () => d.remove(),
      ok: () => {
        if (+$('#cv', d).value !== E().codes[adv]) { $('.erreur', d).textContent = 'Ce n’est pas le bon code.'; return; }
        d.remove(); st.resultat = '<h2>Duel gagné !</h2><p>Aucun malus pour vous.</p>'; garder(); montrer();
      }
    });
    $('#cv', d).focus();
  }

  // ---------- Terminal du Cartographe ----------
  function terminal() {
    const bons = P.etapes.map(e => PLOTS[e.trajets[st.equipe].vers].feuille);
    if (st.feuille) {
      const faux = st.feuille.filter((v, k) => v !== bons[k]).length;
      ecran('eleve', `${bandeau('Terminal')}<div class="terminal"><p>&gt; Vérification du parcours</p>
        ${bons.map((b, k) => `<p>&gt; Étape ${k + 1} : ${st.feuille[k]} ${st.feuille[k] === b ? 'correct' : `faux, c’était ${b}`}</p>`).join('')}
        <p>&gt; ${faux ? `${faux} erreur${faux > 1 ? 's' : ''} : +${faux * PEN_POINT} s` : 'Parcours validé, aucun malus'}</p></div>
        <button class="btn grand" data-a="suite">Voir notre temps</button>`, { quitter, suite: () => aller('bilan') });
      return;
    }
    ecran('eleve', `${bandeau('Terminal')}
      <form class="terminal" data-f="ok"><p>&gt; Cartographe, tapez le numéro du point atteint à chaque étape (sans le départ).</p>
        <div class="cases">${bons.map((_, k) => `<label>Étape ${k + 1}<input inputmode="numeric" maxlength="2" pattern="[0-9]{2}" autocomplete="off" required></label>`).join('')}</div>
        <p>&gt; Un seul envoi. Chaque numéro faux coûte ${PEN_POINT} s.</p><button class="btn grand">Envoyer</button></form>`, {
      quitter,
      ok: async f => {
        const v = $$('input', f).map(i => +i.value);
        if (!await fenetre('Envoyer cette suite ?', `<p class="chrono">${v.join(' · ')}</p>`, ['Corriger', 'Envoyer'])) return;
        st.feuille = v;
        const faux = v.filter((x, k) => x !== bons[k]).length;
        if (faux) ajouter(st.pen, faux * PEN_POINT);
        garder(); montrer();
      }
    });
  }

  // ---------- Bilan avant la finale ----------
  function bilan() {
    const T = total();
    ecran('eleve', `${bandeau('Avant la finale')}
      <div class="bloc centre"><h2>Votre temps</h2><p class="chrono geant">${mmss(T * 1000)}</p><p>Annoncez-le au professeur.</p></div>
      <table class="bloc"><thead><tr><th>Étape</th><th>Chrono</th><th>Malus</th><th>Bonus</th></tr></thead><tbody>
      ${st.temps.map((t, k) => `<tr><td>${k + 1}</td><td>${mmss(t * 1000)}</td><td>${st.pen[k] ? '+' + st.pen[k] + ' s' : ''}</td><td>${st.bonus[k] ? '−' + st.bonus[k] + ' s' : ''}</td></tr>`).join('')}</tbody></table>
      <form class="bloc" data-f="ok"><label for="mt">Meilleur temps annoncé par le professeur</label>
        <input id="mt" class="code" placeholder="8:45" autocomplete="off" required><p class="petit">Minutes:secondes. Votre retard au départ ne dépassera pas ${mmss(RETARD_MAX * 1000)}.</p>
        <p class="erreur" role="alert"></p><button class="btn grand">Prêts pour la finale</button></form>`, {
      quitter,
      ok: f => {
        const m = O.lireTemps($('#mt').value), err = $('.erreur', f);
        if (m === null) { err.textContent = 'Écrivez le temps comme ceci : 8:45'; return; }
        if (m > T) { err.textContent = `Le meilleur temps ne peut pas dépasser le vôtre (${mmss(T * 1000)}).`; return; }
        st.retard = Math.min(RETARD_MAX, T - m);
        st.etape = Parcours.ETAPES + 1; st.t0 = 0; st.jambe = 0; st.choix = -1; st.vus = [];
        aller('symbole');
      }
    });
  }

  function fin() {
    ecran('eleve', `${bandeau('Arrivée !')}
      <div class="bloc centre"><h2>Trésor atteint !</h2><p>La première équipe arrivée gagne la course.</p>
      <p>Temps de la finale</p><p class="chrono geant">${mmss(st.fin * 1000)}</p><p>Temps avant la finale : ${mmss(total() * 1000)}</p></div>
      <button class="btn grand" data-a="menu">Revenir au menu</button>`, { quitter, menu: () => { ecrire('courante', null); Accueil(); } });
  }

  window.Eleve = { ouvrir, reprendre };
})();
