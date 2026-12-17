/* Mode élève : choix du téléphone (Info, Distance, Boussole), puis pour Info :
   départ -> (rôles -> symbole -> indice -> plot trouvé -> énigme ou duel) x 4 -> terminal -> bilan -> finale -> trésor. */
(function () {
  const { $, $$, ecran, page, fenetre, mmss, lire, ecrire } = O;
  const PEN_PLOT = 30, MALUS_DUEL = 15, BONUS_ENIGME = 5, PEN_POINT = 10, RETARD_MAX = 90;
  const FORMAT = 3;                                   // à augmenter si le contenu de st change
  let st = null, P = null, tic = null;

  const cle = () => `partie-${st.code}-${st.equipe}`;
  function garder() { ecrire(cle(), st); ecrire('courante', { code: st.code, equipe: st.equipe }); }
  function aller(phase) { st.phase = phase; garder(); montrer(); }
  const haut = t => `<header class="barre"><button class="lien" data-a="retour">Retour</button><h1>${t}</h1></header>`;

  // ---------- Entrée ----------
  function ouvrir() {
    clearInterval(tic);
    ecran('eleve', `${haut('Ce téléphone sert à…')}
      <div class="usages">
        <button class="mode mode-eleve" data-a="info">Info<small>Suivre la course et scanner les plots</small></button>
        <button class="mode mode-eleve" data-a="distance">Distance<small>Compter les pas</small></button>
        <button class="mode mode-eleve" data-a="boussole">Boussole<small>Si la vraie boussole pose problème</small></button>
      </div>`, { retour: () => Accueil(), info: choisirEquipe, distance: Capteurs.compteur, boussole: Capteurs.boussole });
  }
  function choisirEquipe() {
    ecran('eleve', `${haut('Votre équipe')}
      <div class="equipes">${Contenu.EQUIPES.map((q, e) => `<button class="carte-equipe" style="--c:${q.c};--t:${q.t}" data-a="equipe" data-v="${e}"><b>${e + 1}</b>${q.nom}</button>`).join('')}</div>`,
      { retour: ouvrir, equipe: e => demanderCode(+e) });
  }
  function demanderCode(e) {
    ecran('eleve', `${haut('Rejoindre la course')}
      <p class="centre">${O.nomEquipe(e)}</p>
      <form class="bloc" data-f="lancer"><label for="code">Code du professeur (8 lettres)</label>
        <input id="code" class="code" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
        <p class="erreur" role="alert"></p><button class="btn grand">Valider</button></form>`,
      { retour: choisirEquipe, lancer: f => {
        const d = Parcours.decoder($('#code').value), err = $('.erreur', f);
        if (!d) { err.textContent = 'Ce code n’existe pas. Vérifiez les 8 lettres.'; return; }
        err.textContent = 'Préparation de la course…';
        setTimeout(() => {
          P = Parcours.partie(d.code);
          if (!P) { err.textContent = 'Ce code ne donne aucune course. Demandez-en un autre.'; return; }
          const deja = lire(`partie-${d.code}-${e}`);
          st = deja && deja.v === FORMAT ? deja : { v: FORMAT, code: d.code, equipe: e, phase: 'depart', etape: 1, t0: 0, choix: -1, temps: [], pen: [], bonus: [], prof: 0, vus: [] };
          garder(); montrer();
        }, 30);
      } });
    $('#code').focus();
  }
  function reprendre() {
    const c = lire('courante');
    if (!c) return false;
    st = lire(`partie-${c.code}-${c.equipe}`);
    P = st && st.v === FORMAT && Parcours.partie(st.code);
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
  const total = () => Math.max(0, somme(st.temps) + somme(st.pen) - somme(st.bonus) + st.prof);
  const ajouter = (liste, s) => { liste[st.etape - 1] = (liste[st.etape - 1] || 0) + s; };
  const numDuel = () => E().duels.findIndex(d => d.includes(st.equipe));
  const adversaire = () => E().duels[numDuel()].find(e => e !== st.equipe);
  const plotDe = i => `plot n° ${P.plots[i].n}`;
  const signe = s => (s < 0 ? '−' : s ? '+' : '') + Math.abs(s) + ' s';
  const VRAI = '<svg class="marque vrai" viewBox="0 0 24 24" role="img" aria-label="Bonne réponse"><path d="M4 13l5 6L20 5"/></svg>';
  const FAUX = '<svg class="marque faux" viewBox="0 0 24 24" role="img" aria-label="Mauvaise réponse"><path d="M5 5l14 14M19 5L5 19"/></svg>';

  const bandeau = t => `<header class="barre"><button class="lien" data-a="quitter">Quitter</button><h1>${t}</h1>${O.pastille(st.equipe)}</header>`;
  async function quitter() {
    if (await fenetre('Quitter la course ?', '<p>Votre avancée est gardée : le même code et la même équipe la feront revenir. Le chrono, lui, continue.</p>', ['Rester', 'Quitter'])) {
      ecrire('courante', null); clearInterval(tic); Accueil();
    }
  }
  function roles() {
    const L = Contenu.ROLES.slice();
    if (enFinale()) L[3] = Contenu.ECLAIREUR;
    return `<ul class="roles">${L.map((r, k) => `<li><b>Joueur ${(k + st.etape - 1) % 4 + 1}</b><span><strong>${r[0]}</strong> ${r[1]}</span></li>`).join('')}</ul>`;
  }
  function chaque(f) { clearInterval(tic); tic = setInterval(f, 250); f(); }
  // Écran uni de la course : toucher l'écran passe à la suite.
  const uni = (titre, corps, suite, plus = {}) => page('eleve', { haut: bandeau(titre), corps, ...plus }, suite, { quitter, ...plus.actions });
  const titreEtape = () => enFinale() ? 'Finale' : 'Étape ' + st.etape;

  const PHASES = { depart, roles: ecranRoles, symbole, indice, trouve, enigme, duel, terminal, bilan, finale, attente, fin };
  function montrer() {
    clearInterval(tic);
    O.garderAllume();
    PHASES[st.phase]();
    const b = $('#app .barre>.equipe, #app .decompte>.equipe');   // appui long sur le numéro d'équipe : page du professeur
    if (b) O.maintien(b, admin);
  }

  // ---------- Début d'une étape ----------
  function depart() {
    const p = P.plots[P.departs[st.equipe]];
    uni('Départ', `<p>Allez au plot</p><p class="enorme">${p.n}</p><p>C’est le point <strong>${p.feuille}</strong> sur la feuille du Cartographe.</p>`, () => aller('roles'), {
      pied: '<button class="btn doux" data-a="essai">Tester la caméra sur ce plot</button>',
      actions: { essai: async () => {
        const i = await O.scanner('Scannez votre plot de départ', P.plots.length);
        if (i < 0) return;
        fenetre(i === p.i ? 'C’est bien votre départ' : 'Mauvais plot de départ', `<p>${i === p.i ? 'La caméra marche.' : `Vous êtes au ${plotDe(i)}. Rejoignez le ${plotDe(p.i)}.`}</p>`, ['OK']);
      } }
    });
  }
  function ecranRoles() {
    uni(titreEtape(), `<h2>${st.etape > 1 ? 'Échangez vos rôles' : 'Vos rôles'}</h2>${roles()}`, () => aller('symbole'), { invite: 'Touchez l’écran quand tout le monde est prêt' });
  }
  function symbole() {
    ecran('eleve', `${bandeau(titreEtape())}${st.t0 ? '<p class="chrono petit-chrono" data-chrono></p>' : ''}
      <h2 class="centre">Quel symbole le professeur a-t-il annoncé ?</h2>
      <div class="symboles">${Symboles.noms.map((n, k) => `<button data-a="choisir" data-v="${k}" aria-pressed="false">${Symboles.svg(k)}${n}</button>`).join('')}</div>
      <div class="pied" hidden><button class="btn grand" data-a="valider"></button></div>`, {
      quitter,
      choisir: (k, b) => {
        $$('.symboles button').forEach(x => x.setAttribute('aria-pressed', x === b));
        const p = $('.pied'); p.hidden = false; p.dataset.k = k;
        $('button', p).textContent = `Valider : ${Symboles.noms[k]}`;
      },
      valider: () => {
        st.choix = +$('.pied').dataset.k;
        if (!st.t0) { st.t0 = Date.now(); st.vus = []; }
        aller('indice');
      }
    });
    if (st.t0) chaque(() => { $('[data-chrono]').textContent = mmss(Date.now() - st.t0); });
  }

  // ---------- Indice et recherche du plot ----------
  const grandIndice = t => t.niveau === 1
    ? `<p>Le plot le plus proche de vous</p><p class="cap">${Parcours.VERS[t.cap]}</p>`
    : `<p class="cap">${Parcours.texteCap(t)}</p>${t.niveau === 3 ? '<p class="petit">angle depuis le Nord, en tournant vers l’Est</p>' : ''}<p class="dist">${Parcours.nbPas(t.pas)}</p>`;
  function indice() {
    if ((st.bloc || 0) > Date.now()) {
      ecran('eleve', `${bandeau('Finale')}<div class="plein"><h2>Pénalité : restez sur place</h2><p class="chrono geant" data-chrono></p><p>${st.aide || ''}</p></div>`, { quitter });
      chaque(() => { const r = st.bloc - Date.now(); if (r <= 0) montrer(); else $('[data-chrono]').textContent = mmss(Math.ceil(r / 1000) * 1000); });
      return;
    }
    const t = trajetChoisi(), changer = !st.jambe;
    ecran('eleve', `${bandeau(enFinale() ? `Finale, plot ${(st.jambe || 0) + 1} sur 3` : titreEtape())}
      <p class="chrono petit-chrono" data-chrono></p>
      <div class="indice">${grandIndice(t)}<p class="petit">Départ : ${plotDe(t.de)}${changer ? `<br>Symbole : ${Symboles.noms[st.choix]}` : ''}</p></div>
      ${st.aide ? `<p class="aide">${st.aide}</p>` : ''}
      <button class="btn grand" data-a="scan">Scanner le plot</button>
      <div class="rang discret"><button class="lien" data-a="boussole">Boussole</button>${t.niveau > 1 ? '<button class="lien" data-a="pas">Compteur de pas</button>' : ''}${changer ? '<button class="lien" data-a="changer">Changer de symbole</button>' : ''}</div>`,
      { quitter, scan, boussole: Capteurs.boussole, pas: Capteurs.compteur, changer: () => { st.aide = ''; aller('symbole'); } });
    chaque(() => { $('[data-chrono]').textContent = mmss(Date.now() - st.t0); });
  }

  async function scan() {
    const i = await O.scanner('Scannez le plot trouvé', P.plots.length), quand = Date.now();
    if (i < 0) return;
    const t = trajetChoisi(), bon = st.jambe || st.choix === bonSymbole();
    if (i === t.de) return fenetre('C’est votre plot de départ', '<p>Avancez dans la direction donnée avant de scanner.</p>', ['OK']);
    if (!bon) {
      st.aide = ''; garder();
      await fenetre('Signal piégé !', `<p>Le symbole « ${Symboles.noms[st.choix]} » n’était pas le bon. Retournez au ${plotDe(t.de)} et choisissez le symbole annoncé.</p>`, ['Choisir un symbole'], 'alerte');
      return aller('symbole');
    }
    if (i !== t.vers) {
      const neuf = !st.vus.includes(i), aide = `${Parcours.diagnostic(P, t, i)} Repartez du ${plotDe(t.de)}.`;
      if (neuf) { st.vus.push(i); if (enFinale()) st.bloc = Date.now() + PEN_PLOT * 1000; else ajouter(st.pen, PEN_PLOT); }
      st.aide = aide; garder(); montrer();
      if (!enFinale()) await fenetre('Ce n’est pas le bon plot', `<p>${aide}</p><p>${neuf ? `<strong>+${PEN_PLOT} s</strong>` : 'Déjà scanné : pas de nouvelle pénalité.'}</p>`, ['OK'], 'alerte');
      return;
    }
    st.aide = ''; st.vus = [];
    if (!enFinale()) { st.temps[st.etape - 1] = Math.round((quand - st.t0) / 1000); return aller('trouve'); }
    if ((st.jambe || 0) < 2) {
      st.jambe = (st.jambe || 0) + 1; garder(); montrer();
      return fenetre('Plot trouvé !', `<p>${st.jambe === 2 ? 'Le prochain est le dernier.' : 'Encore 2 plots.'}</p>`, ['Continuer']);
    }
    st.fin = Math.round((quand - st.t0) / 1000);
    aller('fin');
  }

  // ---------- Entre deux étapes ----------
  function suivante() {
    st.resultat = null;
    if (st.etape === Parcours.ETAPES) return aller('terminal');
    st.etape++; st.t0 = 0; st.choix = -1;
    aller('roles');
  }
  function trouve() {
    const s = st.etape - 1, pen = st.pen[s], temps = `<p class="chrono">${mmss(st.temps[s] * 1000)}${pen ? ` <small>+${pen} s</small>` : ''}</p>`;
    const carto = '<p class="petit">Cartographe : notez le numéro du point atteint.</p>';
    if (E().duels) {
      const adv = adversaire();
      return uni(titreEtape(), `<h2 class="gros">C’est le bon plot !</h2>${temps}<p>Duel contre ${O.nomEquipe(adv)}</p><p>Attendez-la ici, avec un professeur.</p>${carto}`, () => aller('duel'));
    }
    uni(titreEtape(), `<h2 class="gros">C’est le bon plot !</h2>${temps}<p>En attendant les autres, voici une énigme.</p>
      <div class="schema"><div>${VRAI}<strong>${BONUS_ENIGME} s en moins</strong></div><div>${FAUX}<strong>rien</strong></div></div>${carto}`, () => aller('enigme'));
  }
  const choixReponses = L => `<div class="reponses">${L.map((r, k) => `<button class="btn doux" data-a="rep" data-v="${k}">${r}</button>`).join('')}</div>`;
  function enigme() {
    const q = Contenu.ENIGMES[st.etape][E().enigmes[st.equipe]];
    if (st.resultat) {
      const ok = st.resultat === 'vrai';
      return uni('Énigme', `${ok ? VRAI : FAUX}<h2 class="gros">${ok ? `${BONUS_ENIGME} s en moins` : 'Raté'}</h2>${ok ? '' : `<p>Réponse : <strong>${q[1]}</strong></p>`}<p>${q[3]}</p>`, suivante);
    }
    const L = Parcours.hasard(P.p + st.etape * 31 + st.equipe).melange([q[1], ...q[2]]);
    ecran('eleve', `${bandeau('Énigme')}<p class="question">${q[0]}</p>${choixReponses(L)}`, {
      quitter,
      rep: k => {
        st.resultat = L[k] === q[1] ? 'vrai' : 'faux';
        if (st.resultat === 'vrai') ajouter(st.bonus, BONUS_ENIGME);
        garder(); montrer();
      }
    });
  }

  // ---------- Duel : 4 questions, les mêmes pour les deux équipes ----------
  function duel() {
    const adv = adversaire(), num = E().series[numDuel()], Q = Contenu.DUELS[num].questions, d = st.duel;
    if (st.resultat) {
      const g = st.resultat === 'gagne';
      return uni('Duel', `${g ? VRAI : FAUX}<h2 class="gros">Duel ${g ? 'gagné' : 'perdu'}</h2><p>${g ? 'Aucun malus.' : `+${MALUS_DUEL} s`}</p>`, suivante);
    }
    if (!d) {
      ecran('eleve', `${bandeau('Duel')}<div class="plein"><h2>${O.pastille(st.equipe)} contre ${O.pastille(adv)}</h2>
        <p>${Q.length} questions, les mêmes pour les deux équipes.</p><p>Le plus de bonnes réponses gagne. Le temps départage.</p><p><strong>Ne lisez pas à voix haute.</strong></p></div>
        <button class="btn grand" data-a="go">Commencer</button>`, { quitter, go: () => { st.duel = { t0: Date.now(), rep: [] }; garder(); montrer(); } });
      return;
    }
    const n = d.rep.length;
    if (n < Q.length) {
      const q = Q[n], L = Parcours.hasard(P.p + num * 101 + n).melange([q[1], ...q[2]]);
      ecran('eleve', `${bandeau(`Question ${n + 1} sur ${Q.length}`)}<p class="chrono petit-chrono" data-chrono></p><p class="question">${q[0]}</p>${choixReponses(L)}`, {
        quitter,
        rep: k => {
          d.rep.push(L[k] === q[1]);
          if (d.rep.length === Q.length) d.ms = Date.now() - d.t0;
          garder(); montrer();
        }
      });
      chaque(() => { $('[data-chrono]').textContent = mmss(Date.now() - d.t0); });
      return;
    }
    const finir = async gagne => {
      if (!await fenetre(gagne ? 'Duel gagné ?' : 'Duel perdu ?', `<p>${gagne ? 'Aucun malus.' : `Malus de ${MALUS_DUEL} s.`}</p>`, ['Annuler', 'Confirmer'])) return;
      if (!gagne) ajouter(st.pen, MALUS_DUEL);
      st.resultat = gagne ? 'gagne' : 'perdu'; garder(); montrer();
    };
    ecran('eleve', `${bandeau('Duel')}<div class="plein"><p>Montrez cet écran au professeur</p><p class="enorme">${d.rep.filter(Boolean).length}/${Q.length}</p><p class="chrono">${mmss(d.ms)}</p></div>
      <div class="rang"><button class="btn grand" data-a="gagne">On a gagné</button><button class="btn grand doux" data-a="perdu">On a perdu</button></div>`,
      { quitter, gagne: () => finir(true), perdu: () => finir(false) });
  }

  // ---------- Terminal du Cartographe ----------
  function terminal() {
    const bons = P.etapes.map(e => P.plots[e.trajets[st.equipe].vers].feuille);
    if (st.feuille) {
      const faux = st.feuille.filter((v, k) => v !== bons[k]).length;
      ecran('eleve', `${bandeau('Terminal')}<div class="terminal"><p>&gt; Vérification du parcours</p>
        ${bons.map((b, k) => `<p>&gt; Étape ${k + 1} : ${st.feuille[k]} ${st.feuille[k] === b ? 'correct' : `faux, c’était ${b}`}</p>`).join('')}
        <p>&gt; ${faux ? `${faux} erreur${faux > 1 ? 's' : ''} : +${faux * PEN_POINT} s` : 'Parcours validé, aucun malus'}</p></div>
        <button class="btn grand" data-a="suite">Voir notre temps</button>`, { quitter, suite: () => aller('bilan') });
      return;
    }
    ecran('eleve', `${bandeau('Terminal')}
      <form class="terminal" data-f="ok"><p>&gt; Cartographe, tapez le numéro du point atteint à chaque étape.</p>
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

  // ---------- Bilan et finale ----------
  function bilan() {
    const T = total();
    ecran('eleve', `${bandeau('Votre temps')}
      <div class="plein"><p class="chrono geant">${mmss(T * 1000)}</p><p>Annoncez-le au professeur.</p></div>
      <form class="bloc" data-f="ok"><label for="mt">Meilleur temps annoncé par le professeur</label>
        <input id="mt" class="code" placeholder="8:45" autocomplete="off" required>
        <p class="erreur" role="alert"></p><button class="btn grand">Valider</button></form>
      <details class="bloc"><summary>Détail de notre temps</summary><table><thead><tr><th>Étape</th><th>Chrono</th><th>Malus</th><th>Bonus</th></tr></thead><tbody>
      ${st.temps.map((t, k) => `<tr><td>${k + 1}</td><td>${mmss(t * 1000)}</td><td>${st.pen[k] ? signe(st.pen[k]) : ''}</td><td>${st.bonus[k] ? signe(-st.bonus[k]) : ''}</td></tr>`).join('')}
      ${st.prof ? `<tr><td>Prof</td><td></td><td>${signe(st.prof)}</td><td></td></tr>` : ''}</tbody></table></details>`, {
      quitter,
      ok: f => {
        const m = O.lireTemps($('#mt').value), err = $('.erreur', f);
        if (m === null) { err.textContent = 'Écrivez le temps comme ceci : 8:45'; return; }
        if (m > T) { err.textContent = `Le meilleur temps ne peut pas dépasser le vôtre (${mmss(T * 1000)}).`; return; }
        st.retard = Math.min(RETARD_MAX, T - m);
        st.etape = Parcours.ETAPES + 1; st.t0 = 0; st.jambe = 0; st.choix = -1; st.vus = []; st.bloc = 0;
        aller('finale');
      }
    });
  }
  // Avant le signal du professeur.
  function finale() {
    const r = st.retard;
    ecran('eleve', `${bandeau('Finale')}<div class="plein"><h2>3 plots à la suite, sans pause</h2>${roles()}
      <p>${r ? `Décompte avant votre départ : <strong>${mmss(r * 1000)}</strong>` : '<strong>Vous êtes en tête : départ immédiat !</strong>'}</p><p>Attendez le signal du professeur et retenez le symbole annoncé.</p></div>
      <button class="btn grand" data-a="go">${r ? 'Lancer le décompte' : 'C’est parti !'}</button>`, {
      quitter, go: () => { st.t0 = Date.now() + r * 1000; aller(r ? 'attente' : 'symbole'); }
    });
  }
  // Décompte : rien d'autre n'est accessible avant la fin.
  function attente() {
    ecran('eleve', `<div class="plein decompte">${O.pastille(st.equipe)}<p>Départ dans</p><p class="enorme" data-chrono></p></div>`, {});
    chaque(() => {
      const r = st.t0 - Date.now();
      if (r > 0) { $('[data-chrono]').textContent = mmss(Math.ceil(r / 1000) * 1000); return; }
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      aller('symbole');
    });
  }
  function fin() {
    ecran('eleve', `${bandeau('Arrivée')}<div class="plein"><h2 class="gros">Bravo, course terminée !</h2><p class="chrono">${mmss(st.fin * 1000)}</p>
      <div class="tresor-msg"><p>Mais le véritable trésor est ailleurs…</p><p><strong>${Contenu.TRESOR}</strong></p></div></div>
      <button class="btn doux" data-a="menu">Revenir au menu</button>`, { quitter, menu: () => { ecrire('courante', null); Accueil(); } });
  }

  // ---------- Page secrète du professeur : ajouter ou enlever des malus ----------
  function admin() {
    if ($('.voile')) return;
    const d = document.createElement('div');
    d.className = 'voile';
    document.body.append(d);
    const fermer = () => { d.remove(); montrer(); };
    const dessiner = (html, actions) => { d.innerHTML = `<div class="fenetre" role="dialog" aria-label="Professeur">${html}</div>`; O.brancher(d, { non: fermer, ...actions }); };
    const enCourse = () => enFinale() && ['symbole', 'indice'].includes(st.phase);
    function reglage() {
      dessiner(`<h2>Malus de l’équipe ${st.equipe + 1}</h2>
        <p>Malus du jeu : ${somme(st.pen)} s<br>Bonus : ${somme(st.bonus)} s<br>Corrections du professeur : <strong>${signe(st.prof)}</strong></p>
        ${enCourse() ? '<p class="petit">Finale en cours : un malus bloque l’équipe sur place pendant cette durée.</p>' : ['attente', 'finale'].includes(st.phase) ? '<p class="petit">Le décompte de départ change d’autant.</p>' : ''}
        <div class="malus">${[5, 15, 30, -5, -15, -30].map(s => `<button class="btn ${s < 0 ? 'doux' : ''}" data-a="plus" data-v="${s}">${signe(s)}</button>`).join('')}</div>
        <button class="btn doux" data-a="non">Fermer</button>`, { plus: v => { corriger(+v); reglage(); } });
    }
    function corriger(s) {
      st.prof += s;
      if (enCourse()) st.bloc = Math.max(Date.now(), st.bloc || 0) + s * 1000;
      else if (st.phase === 'finale') st.retard = Math.max(0, st.retard + s);
      else if (st.phase === 'attente') st.t0 += s * 1000;
      garder();
    }
    dessiner(`<h2>Professeur</h2><form data-f="ok"><label for="adm">Mot de passe</label><input id="adm" type="password" autocomplete="off" required><p class="erreur" role="alert"></p>
      <div class="rang"><button class="btn">Entrer</button><button type="button" class="btn doux" data-a="non">Fermer</button></div></form>`, {
      ok: () => { if (Prof.motDePasse($('#adm', d).value)) reglage(); else $('.erreur', d).textContent = 'Mot de passe incorrect.'; }
    });
    $('#adm', d).focus();
  }

  window.Eleve = { ouvrir, reprendre };
})();
