/* Mode élève : choix du téléphone (Info, Distance, Boussole), puis pour Info :
   - Repérage : départ -> (prêt -> symbole -> indice -> plot trouvé -> énigme ou duel) à chaque étape -> terminal ;
   - Contre la montre : avant -> symbole -> indice, indice, indice... jusqu'à la fin du temps ;
   - Chasse au trésor : avant -> symbole -> (décompte) -> un indice par plot -> trésor.
   Entre les premiers modes et la chasse, un bilan fixe le décompte de départ de chaque équipe. */
(function () {
  const { $, $$, ecran, page, fenetre, mmss, lire, ecrire } = O;
  const PEN_PLOT = 30, MALUS_DUEL = 15, BONUS_ENIGME = 5, PEN_POINT = 10, RETARD_MAX = 90;
  const PEN_BLOC = 10, VALEUR_PLOT = 10;              // Contre la montre et chasse : attente sur place après une erreur ; secondes gagnées par plot
  const FORMAT = 6;                                   // à augmenter si le contenu de st change
  let st = null, P = null, tic = null;

  const cle = () => `partie-${st.code}-${st.equipe}`;
  function garder() { ecrire(cle(), st); ecrire('courante', { code: st.code, equipe: st.equipe }); }
  function aller(phase) { st.phase = phase; garder(); montrer(); }
  const haut = t => `<header class="barre"><button class="lien" data-a="retour">Retour</button><h1>${t}</h1></header>`;

  // ---------- Entrée ----------
  function ouvrir() {
    clearInterval(tic);
    ecran('menu', `${haut('Ce téléphone sert à…')}
      <div class="usages">
        <button class="mode mode-eleve" data-a="info">Info<small>Suivre la course et scanner les plots</small></button>
        <button class="mode mode-eleve" data-a="distance">Distance<small>Compter les pas</small></button>
        <button class="mode mode-eleve" data-a="boussole">Boussole<small>Si la vraie boussole pose problème</small></button>
      </div>`, { retour: () => Accueil(), info: demanderCode, distance: Capteurs.compteur, boussole: Capteurs.boussole });
  }
  // Le code d'abord : il fixe le nombre d'équipes.
  function demanderCode() {
    const n = Parcours.LETTRES;
    ecran('menu', `${haut('Rejoindre la course')}
      <button class="btn grand" data-a="qr">Scanner le code du professeur</button>
      <form class="bloc" data-f="lancer"><label for="code">ou tapez les ${n} lettres</label>
        <input id="code" class="code long" maxlength="${n + 3}" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
        <p class="erreur" role="alert"></p><button class="btn">Valider</button></form>`,
      { retour: ouvrir, qr: async () => {
        const c = await O.scanner('Scannez le code du professeur', 'partie');
        if (c !== -1) { $('#code').value = Parcours.lisible(c); $('form[data-f=lancer]').requestSubmit(); }
      }, lancer: f => {
        const d = Parcours.decoder($('#code').value), err = $('.erreur', f);
        if (!d) { err.textContent = `Ce code n’existe pas. Vérifiez les ${n} lettres.`; return; }
        err.textContent = 'Préparation de la course…';
        setTimeout(() => {
          const Q = Parcours.partie(d.code);
          if (!Q) { err.textContent = 'Ce code ne donne aucune course. Demandez-en un autre.'; return; }
          choisirEquipe(Q);
        }, 30);
      } });
  }
  function choisirEquipe(Q) {
    ecran('menu', `${haut('Votre équipe')}
      <div class="equipes ${Q.equipes > 8 ? 'nombreuses' : ''}">${Contenu.EQUIPES.slice(0, Q.equipes).map((q, e) => `<button class="carte-equipe" style="--c:${q.c};--t:${q.t}" data-a="equipe" data-v="${e}"><b>${e + 1}</b>${q.nom}</button>`).join('')}</div>`,
      { retour: demanderCode, equipe: x => {
        const e = +x, deja = lire(`partie-${Q.code}-${e}`);
        P = Q;
        st = deja && deja.v === FORMAT ? deja : { v: FORMAT, code: Q.code, equipe: e, mode: P.modes[0], phase: 'depart', etape: 1, jambe: 0, t0: 0, choix: -1,
          temps: [], pen: [], bonus: [], prof: 0, vus: [], plots: 0, retard: 0, bloc: 0 };
        garder(); montrer();
      } });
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
  const enRep = () => st.mode === 'reperage', enMontre = () => st.mode === 'montre', enChasse = () => st.mode === 'chasse';
  const option = k => !!P.reglages[k];
  const E = () => P.reperage.etapes[st.etape - 1];
  const jeu = () => enRep() ? E() : P[st.mode];          // ce qui porte le symbole et les indices du moment
  const vraiTrajet = () => enRep() ? E().trajets[st.equipe] : P[st.mode].trajets[st.equipe][st.jambe];
  const bonSymbole = () => jeu().symbole;
  const trajetChoisi = () => st.jambe ? vraiTrajet() : jeu().indices[st.equipe][st.choix];
  const finDuTemps = () => st.t0 + P.montre.duree * 60000;
  const somme = l => l.reduce((a, b) => a + (b || 0), 0);
  // Résultat avant la chasse, en secondes ; chaque plot du Contre la montre en fait gagner.
  const total = () => Math.max(0, somme(st.temps) + somme(st.pen) - somme(st.bonus) + st.prof - VALEUR_PLOT * st.plots);
  const nbPlots = n => `${n} plot${n > 1 ? 's' : ''}`;
  const ajouter = (liste, s) => { liste[st.etape - 1] = (liste[st.etape - 1] || 0) + s; };
  const numDuel = () => E().duels.findIndex(d => d.includes(st.equipe));
  const adversaires = () => E().duels[numDuel()].filter(e => e !== st.equipe);
  const nbChasse = () => P.chasse.trajets[st.equipe].length;
  const plotDe = i => `plot n° ${P.plots[i].n}`;
  const signe = s => (s < 0 ? '−' : s ? '+' : '') + Math.abs(s) + ' s';
  const VRAI = '<svg class="marque vrai" viewBox="0 0 24 24" role="img" aria-label="Bonne réponse"><path d="M4 13l5 6L20 5"/></svg>';
  const FAUX = '<svg class="marque faux" viewBox="0 0 24 24" role="img" aria-label="Mauvaise réponse"><path d="M5 5l14 14M19 5L5 19"/></svg>';

  const bandeau = t => `<header class="barre course" style="--c:${Contenu.EQUIPES[st.equipe].c};--t:${Contenu.EQUIPES[st.equipe].t}"><button class="lien" data-a="quitter">Quitter</button><h1>${t}</h1>${O.pastille(st.equipe)}</header>`;
  async function quitter() {
    if (await fenetre('Quitter la course ?', '<p>Votre avancée est gardée : le même code et la même équipe la feront revenir. Le chrono, lui, continue.</p>', ['Rester', 'Quitter'])) {
      ecrire('courante', null); clearInterval(tic); Accueil();
    }
  }
  function chaque(f) { clearInterval(tic); tic = setInterval(f, 250); f(); }
  // Écran uni de la course : toucher l'écran passe à la suite.
  const uni = (titre, corps, suite, plus = {}) => page('eleve', { haut: bandeau(titre), corps, ...plus }, suite, { quitter, ...plus.actions });
  const titreEtape = () => enRep() ? 'Étape ' + st.etape : Contenu.MODES[st.mode][0];

  const PHASES = { depart, pret, symbole, indice, trouve, enigme, duel, terminal, bilan, avant, attente, finMontre, fin };
  // Une couleur unie par moment (voir body[data-ton] dans le style).
  const TONS = { depart: 'lagon', trouve: 'soleil', enigme: 'soleil', duel: 'corail', bilan: 'lagon', avant: 'soleil', attente: 'mer', finMontre: 'lagon', fin: 'lagon' };
  function montrer() {
    clearInterval(tic);
    O.garderAllume();
    const ton = TONS[st.phase] || '';
    PHASES[st.phase]();
    if (document.body.dataset.ton === '') document.body.dataset.ton = ton;
    const b = $('#app .barre>.equipe, #app .decompte>.equipe');   // appui long sur le numéro d'équipe : page du professeur
    if (b) O.maintien(b, admin);
  }

  // ---------- Début d'une étape ----------
  function depart() {
    const p = P.plots[P[st.mode].departs[st.equipe]];
    uni('Départ', `<p>Allez au plot</p><p class="numero">${p.n}</p>${enRep() && option('cartographe') ? `<p>C’est le point <strong>${p.feuille}</strong> sur la feuille du Cartographe.</p>` : ''}`, () => aller(enRep() ? 'pret' : 'avant'), {
      pied: '<button class="btn doux" data-a="essai">Tester la caméra sur ce plot</button>',
      actions: { essai: async () => {
        const i = await O.scanner('Scannez votre plot de départ', P.plots.length);
        if (i < 0) return;
        fenetre(i === p.i ? 'C’est bien votre départ' : 'Mauvais plot de départ', `<p>${i === p.i ? 'La caméra marche.' : `Vous êtes au ${plotDe(i)}. Rejoignez le ${plotDe(p.i)}.`}</p>`, ['OK']);
      } }
    });
  }
  // Avant le symbole : où être, et se tenir prêt.
  const ou = p => `<p>Soyez au plot</p><p class="numero">${p.n}</p>`;
  function pret() {
    const p = P.plots[E().trajets[st.equipe].de];
    uni(titreEtape(), `<h2 class="gros">Préparez-vous</h2>${ou(p)}${option('cartographe') ? `<p class="petit">Point ${p.feuille} sur la feuille du Cartographe.</p>` : ''}<p>Attendez que le professeur annonce le symbole.</p>`,
      () => aller('symbole'), { invite: 'Touchez l’écran quand le symbole est annoncé' });
  }
  function symbole() {
    const avantDepart = enRep() || st.t0 ? '' : st.retard ? `Votre décompte de <strong>${mmss(st.retard * 1000)}</strong> part quand vous validez.` : 'Vous partez dès que vous validez.';
    ecran('eleve', `${bandeau(titreEtape())}${st.t0 ? '<p class="chrono petit-chrono" data-chrono></p>' : ''}
      <h2 class="centre">Quel symbole le professeur a-t-il annoncé ?</h2>
      ${avantDepart ? `<p class="centre">${avantDepart}</p>` : ''}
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
        if (!st.t0) {                                   // dans la chasse, le décompte part ici
          st.t0 = Date.now() + st.retard * 1000; st.vus = [];
          if (st.retard) return aller('attente');
        }
        aller('indice');
      }
    });
    if (st.t0) horloge();
  }

  // Affiche le chrono, ou le temps restant dans le Contre la montre (et l'arrête à la fin).
  function horloge() {
    const c = $('[data-chrono]');
    chaque(() => {
      if (!enMontre()) { c.textContent = mmss(Date.now() - st.t0); return; }
      if (!tempsFini()) { const r = finDuTemps() - Date.now(); c.textContent = mmss(Math.ceil(r / 1000) * 1000); c.classList.toggle('urgent', r < 30000); }
    });
  }
  function tempsFini() {
    if (!enMontre() || Date.now() < finDuTemps()) return false;
    $$('.voile').forEach(v => v.remove());
    const o = $('.outil [data-x]'); if (o) o.click();
    if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
    st.bloc = 0; aller('finMontre');
    O.fermerScanner();
    return true;
  }

  // ---------- Indice et recherche du plot ----------
  const grandIndice = t => t.niveau === 1
    ? `<p>Le plot le plus proche de vous</p><p class="cap">${Parcours.VERS[t.cap]}</p>`
    : `<p class="cap">${Parcours.texteCap(t)}</p>${t.niveau === 3 ? '<p class="petit">angle depuis le Nord, en tournant vers l’Est</p>' : ''}<p class="dist">${Parcours.nbPas(t.pas)}</p>`;
  function indice() {
    if (tempsFini()) return;
    if (st.bloc > Date.now()) {
      ecran('eleve', `${bandeau(titreEtape())}<div class="plein"><h2>Pénalité : restez sur place</h2><p class="chrono geant" data-bloc></p><p>${st.aide || ''}</p></div>`, { quitter });
      chaque(() => { if (tempsFini()) return; const r = st.bloc - Date.now(); if (r <= 0) montrer(); else $('[data-bloc]').textContent = mmss(Math.ceil(r / 1000) * 1000); });
      return;
    }
    const t = trajetChoisi(), changer = !st.jambe && !st.abandon, lien = (a, nom) => `<button class="lien" data-a="${a}">${nom}</button>`;
    const compte = enMontre() ? `<p class="centre"><strong>${nbPlots(st.plots)}</strong></p>` : enChasse() ? `<p class="centre">Plot <strong>${st.jambe + 1} sur ${nbChasse()}</strong></p>` : '';
    ecran('eleve', `${bandeau(titreEtape())}
      <div class="tete-indice"><p class="chrono ${enMontre() ? '' : 'petit-chrono'}" data-chrono></p>${compte}</div>
      ${st.bravo ? `<p class="bravo" role="status">${st.bravo}</p>` : ''}
      <div class="indice">${st.abandon ? `<p>Sans point : allez au plot</p><p class="dist">${P.plots[t.vers].n}</p>`
        : `${grandIndice(t)}<p class="petit">Départ : ${plotDe(t.de)}${changer ? `<br>Symbole : ${Symboles.noms[st.choix]}` : ''}</p>`}</div>
      ${st.aide ? `<p class="aide">${st.aide}</p>` : ''}
      <button class="btn grand" data-a="scan">Scanner le plot</button>
      <div class="rang discret">${option('telBoussole') ? lien('boussole', 'Boussole') : ''}${t.niveau > 1 && option('telPas') ? lien('pas', 'Compteur de pas') : ''}${changer ? lien('changer', 'Changer de symbole') : ''}${enMontre() && !changer && !st.abandon ? lien('abandonner', 'Abandonner ce plot') : ''}</div>`,
      { quitter, scan, boussole: Capteurs.boussole, pas: Capteurs.compteur, changer: () => { st.aide = ''; aller('symbole'); }, abandonner });
    horloge();
  }
  // Contre la montre : équipe bloquée. Le numéro du plot s'affiche, il faut y aller mais il ne compte pas.
  async function abandonner() {
    if (!await fenetre('Abandonner ce plot ?', '<p>Son numéro s’affichera. Il faudra le scanner pour repartir, mais il ne comptera pas.</p>', ['Continuer à chercher', 'Abandonner']) || st.phase !== 'indice') return;
    st.abandon = true; st.aide = st.bravo = ''; garder(); montrer();
  }

  async function scan() {
    const i = await O.scanner('Scannez le plot trouvé', P.plots.length), quand = Date.now();
    if (i < 0 || st.phase !== 'indice' || tempsFini()) return;
    const t = trajetChoisi(), bon = st.jambe || st.choix === bonSymbole();
    if (i === t.de) return fenetre('C’est votre plot de départ', '<p>Avancez dans la direction donnée avant de scanner.</p>', ['OK']);
    if (!bon) {
      st.aide = ''; garder();
      await fenetre('Signal piégé !', `<p>Le symbole « ${Symboles.noms[st.choix]} » n’était pas le bon. Retournez au ${plotDe(t.de)} et choisissez le symbole annoncé.</p>`, ['Choisir un symbole'], 'alerte');
      return st.phase === 'indice' && aller('symbole');
    }
    if (i !== t.vers) {
      if (st.abandon) return fenetre('Ce n’est pas ce plot', `<p>Allez au ${plotDe(t.vers)}.</p>`, ['OK'], 'alerte');
      const neuf = !st.vus.includes(i), aide = `${Parcours.diagnostic(P, t, i)} Repartez du ${plotDe(t.de)}.`;
      if (neuf) { st.vus.push(i); if (enRep()) ajouter(st.pen, PEN_PLOT); else st.bloc = Date.now() + PEN_BLOC * 1000; }
      st.aide = aide; st.bravo = ''; garder(); montrer();
      if (enRep()) await fenetre('Ce n’est pas le bon plot', `<p>${aide}</p><p>${neuf ? `<strong>+${PEN_PLOT} s</strong>` : 'Déjà scanné : pas de nouvelle pénalité.'}</p>`, ['OK'], 'alerte');
      return;
    }
    st.aide = ''; st.vus = [];
    if (enRep()) { st.temps[st.etape - 1] = Math.round((quand - st.t0) / 1000); return aller('trouve'); }
    if (enMontre()) {
      if (!st.abandon) st.plots++;
      st.bravo = st.abandon ? 'C’est reparti !' : `Plot n° ${P.plots[i].n} validé !`;
      st.abandon = false;
      if (st.jambe + 1 >= P.montre.trajets[st.equipe].length) return aller('finMontre');
    } else {
      const reste = nbChasse() - 1 - st.jambe;
      if (!reste) { st.fin = Math.round((quand - st.t0) / 1000); return aller('fin'); }
      st.bravo = reste === 1 ? 'Trouvé ! Le prochain est le dernier.' : `Trouvé ! Encore ${reste} plots.`;
    }
    st.jambe++; garder(); montrer();
  }

  // ---------- Entre deux étapes ----------
  function suivante() {
    st.resultat = null; st.duel = null;           // un duel neuf à l'étape de duel suivante
    if (st.etape === P.reperage.etapes.length) return option('cartographe') ? aller('terminal') : finDuMode();
    st.etape++; st.t0 = 0; st.choix = -1;
    aller('pret');
  }
  function trouve() {
    const s = st.etape - 1, pen = st.pen[s], temps = `<p class="chrono">${mmss(st.temps[s] * 1000)}${pen ? ` <small>+${pen} s</small>` : ''}</p>`;
    const carto = option('cartographe') ? '<p class="petit">Cartographe : notez le numéro du point atteint.</p>' : '';
    if (E().duels) {
      const A = adversaires(), contre = A.length > 1 ? `les équipes ${O.pastille(A[0])} et ${O.pastille(A[1])}` : `l’${O.nomEquipe(A[0])}`;
      return uni(titreEtape(), `<h2 class="gros">C’est le bon plot !</h2>${temps}<p class="gros">Vous jouez contre ${contre}</p><p>Attendez-${A.length > 1 ? 'les' : 'la'} ici, avec un professeur.</p>${carto}`, () => aller('duel'));
    }
    if (!E().enigmes) return uni(titreEtape(), `<h2 class="gros">C’est le bon plot !</h2>${temps}<p>Attendez les autres équipes.</p>${carto}`, suivante);
    uni(titreEtape(), `<h2 class="gros">C’est le bon plot !</h2>${temps}<p>En attendant les autres, voici une énigme.</p>
      <div class="schema"><div>${VRAI}<strong>${BONUS_ENIGME} s en moins</strong></div><div>${FAUX}<strong>rien</strong></div></div>${carto}`, () => aller('enigme'));
  }
  const choixReponses = L => `<div class="reponses">${L.map((r, k) => `<button class="btn doux" data-a="rep" data-v="${k}">${r}</button>`).join('')}</div>`;
  function enigme() {
    const q = E().enigmes[st.equipe];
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

  // ---------- Duel : 4 questions, les mêmes pour toutes les équipes du duel (deux, ou trois) ----------
  function duel() {
    const num = E().series[numDuel()], Q = Contenu.DUELS[num].questions, d = st.duel;
    if (st.resultat) {
      const g = st.resultat === 'gagne';
      return uni('Duel', `${g ? VRAI : FAUX}<h2 class="gros">Duel ${g ? 'gagné' : 'perdu'}</h2><p>${g ? 'Aucun malus.' : `+${MALUS_DUEL} s`}</p>`, suivante);
    }
    if (!d) {
      ecran('eleve', `${bandeau('Duel')}<div class="plein"><h2 class="gros">${Q.length} questions</h2>
        <p>Ce sont les mêmes pour ${adversaires().length > 1 ? 'les trois équipes' : 'les deux équipes'}.</p><p>${adversaires().length > 1 ? 'Une seule équipe gagne : le' : 'Le'} plus de bonnes réponses. Le temps départage.</p><p><strong>Ne lisez pas à voix haute.</strong></p></div>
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
    const bons = P.reperage.etapes.map(e => P.plots[e.trajets[st.equipe].vers].feuille);
    if (st.feuille) {
      const faux = st.feuille.filter((v, k) => v !== bons[k]).length;
      ecran('eleve', `${bandeau('Terminal')}<div class="terminal"><p>&gt; Vérification du parcours</p>
        ${bons.map((b, k) => `<p>&gt; Étape ${k + 1} : ${st.feuille[k]} ${st.feuille[k] === b ? 'correct' : `faux, c’était ${b}`}</p>`).join('')}
        <p>&gt; ${faux ? `${faux} erreur${faux > 1 ? 's' : ''} : +${faux * PEN_POINT} s` : 'Parcours validé, aucun malus'}</p></div>
        <button class="btn grand" data-a="suite">Continuer</button>`, { quitter, suite: finDuMode });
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

  // ---------- D'un mode à l'autre ----------
  function finDuMode() {
    const suivant = P.modes[P.modes.indexOf(st.mode) + 1];
    if (suivant === 'montre') commencer(suivant); else aller('bilan');
  }
  function commencer(mode) {
    const dApres = st.mode;
    Object.assign(st, { mode, t0: 0, jambe: 0, choix: -1, vus: [], bloc: 0, aide: '', bravo: '', abandon: false });
    aller(dApres === 'montre' ? 'depart' : 'avant');       // après le Contre la montre, les équipes sont dispersées
  }
  const menu = () => { ecrire('courante', null); clearInterval(tic); Accueil(); };

  function finMontre() {
    const seul = P.modes.length === 1, corps = `<h2 class="gros">Temps écoulé !</h2><p class="enorme">${st.plots}</p><p class="gros">plot${st.plots > 1 ? 's' : ''} validé${st.plots > 1 ? 's' : ''}</p>${seul ? '<p>Annoncez votre score au professeur.</p>' : ''}`;
    if (!seul) return uni(titreEtape(), corps, finDuMode);
    ecran('eleve', `${bandeau(titreEtape())}<div class="plein">${corps}</div><button class="btn doux" data-a="menu">Revenir au menu</button>`, { quitter, menu });
  }

  // Bilan : en temps si le Repérage a eu lieu, sinon en nombre de plots.
  function bilan() {
    const enTemps = !!P.reperage, T = total(), avecChasse = P.modes.includes('chasse');
    const detail = enTemps ? `<details class="bloc"><summary>Détail de notre temps</summary><table><thead><tr><th>Étape</th><th>Chrono</th><th>Malus</th><th>Bonus</th></tr></thead><tbody>
      ${st.temps.map((t, k) => `<tr><td>${k + 1}</td><td>${mmss(t * 1000)}</td><td>${st.pen[k] ? signe(st.pen[k]) : ''}</td><td>${st.bonus[k] ? signe(-st.bonus[k]) : ''}</td></tr>`).join('')}
      ${P.montre ? `<tr><td>${nbPlots(st.plots)}</td><td></td><td></td><td>${st.plots ? signe(-VALEUR_PLOT * st.plots) : ''}</td></tr>` : ''}
      ${st.prof ? `<tr><td>Prof</td><td></td><td>${signe(st.prof)}</td><td></td></tr>` : ''}</tbody></table></details>` : '';
    ecran('eleve', `${bandeau(enTemps ? 'Votre temps' : 'Votre score')}
      <div class="plein"><p class="chrono geant">${enTemps ? mmss(T * 1000) : nbPlots(st.plots)}</p><p>Annoncez-le au professeur.</p></div>
      ${avecChasse ? `<form class="bloc" data-f="ok"><label for="mt">${enTemps ? 'Meilleur temps' : 'Meilleur score'} annoncé par le professeur</label>
        <input id="mt" class="code" placeholder="${enTemps ? '8:45' : 'nombre de plots'}" ${enTemps ? '' : 'inputmode="numeric"'} autocomplete="off" required>
        <p class="erreur" role="alert"></p><button class="btn grand">Valider</button></form>` : '<button class="btn doux" data-a="menu">Revenir au menu</button>'}${detail}`, {
      quitter, menu,
      ok: f => {
        const v = $('#mt').value, m = enTemps ? O.lireTemps(v) : /^\s*\d{1,2}\s*$/.test(v) ? +v : null, err = $('.erreur', f);
        if (m === null) { err.textContent = enTemps ? 'Écrivez le temps comme ceci : 8:45' : 'Écrivez un nombre de plots.'; return; }
        if (enTemps ? m > T : m < st.plots) { err.textContent = `Le meilleur ${enTemps ? `temps ne peut pas dépasser le vôtre (${mmss(T * 1000)})` : `score ne peut pas être plus petit que le vôtre (${nbPlots(st.plots)})`}.`; return; }
        st.retard = Math.max(0, Math.min(RETARD_MAX, enTemps ? T - m : (m - st.plots) * VALEUR_PLOT + st.prof));
        commencer('chasse');
      }
    });
  }

  // Avant l'annonce du symbole. Le départ (ou le décompte) se fait à la validation du symbole.
  function avant() {
    const r = st.retard;
    ecran('eleve', `${bandeau(titreEtape())}<div class="plein"><h2>${enMontre() ? `Le plus de plots possible en ${P.montre.duree} min` : `${nbChasse()} plots à la suite, puis le trésor`}</h2>${ou(P.plots[P[st.mode].departs[st.equipe]])}
      ${enChasse() && P.modes.length > 1 ? `<p>${r ? `Décompte avant votre départ : <strong>${mmss(r * 1000)}</strong>` : '<strong>Vous êtes en tête : départ immédiat !</strong>'}</p>` : ''}<p>Préparez-vous et attendez que le professeur annonce le symbole.</p></div>
      <button class="btn grand" data-a="go">Choisir le symbole</button>`, { quitter, go: () => aller('symbole') });
  }
  // Décompte : rien d'autre n'est accessible avant la fin.
  function attente() {
    ecran('eleve', `${Decor.mer()}<div class="plein decompte">${O.pastille(st.equipe)}<p>Départ dans</p><p class="enorme" data-chrono></p></div>`, {});
    chaque(() => {
      const r = st.t0 - Date.now();
      if (r > 0) { $('[data-chrono]').textContent = mmss(Math.ceil(r / 1000) * 1000); return; }
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      aller('indice');
    });
  }
  function fin() {
    ecran('eleve', `${bandeau('Arrivée')}<div class="plein">${Decor.coffre}<h2 class="gros">Bravo, course terminée !</h2><p class="chrono">${mmss(st.fin * 1000)}</p>
      <div class="tresor-msg"><p>Mais le véritable trésor est ailleurs…</p><p><strong>${Contenu.TRESOR}</strong></p></div></div>
      <button class="btn doux" data-a="menu">Revenir au menu</button>`, { quitter, menu });
  }

  // ---------- Page secrète du professeur : ajouter ou enlever des malus ----------
  function admin() {
    if ($('.voile')) return;
    const d = document.createElement('div');
    d.className = 'voile';
    document.body.append(d);
    const fermer = () => { d.remove(); montrer(); };
    const dessiner = (html, actions) => { d.innerHTML = `<div class="fenetre" role="dialog" aria-label="Professeur">${html}</div>`; O.brancher(d, { non: fermer, ...actions }); };
    // Contre la montre ou chasse en cours : le malus bloque l'équipe. Avant la chasse : il change le décompte.
    const enCourse = () => !enRep() && st.t0 > 0 && ['symbole', 'indice'].includes(st.phase);
    const avantDepart = () => enChasse() && !st.t0;
    function reglage() {
      dessiner(`<h2>Malus de l’équipe ${st.equipe + 1}</h2>
        <p>Malus du jeu : ${somme(st.pen)} s<br>Bonus : ${somme(st.bonus)} s<br>Corrections du professeur : <strong>${signe(st.prof)}</strong></p>
        ${enCourse() ? `<p>Équipe bloquée pendant <strong>${mmss(Math.max(0, st.bloc - Date.now()))}</strong></p><p class="petit">Course en cours : un malus bloque l’équipe sur place pendant cette durée.</p>` : st.phase === 'attente' || avantDepart() ? '<p class="petit">Le décompte de départ change d’autant.</p>' : ''}
        <div class="malus">${[5, 15, 30, -5, -15, -30].map(s => `<button class="btn ${s < 0 ? 'doux' : ''}" data-a="plus" data-v="${s}">${signe(s)}</button>`).join('')}</div>
        <button class="btn doux" data-a="placer">Replacer l’équipe dans la partie</button>
        <button class="btn doux" data-a="non">Fermer</button>`, { plus: v => { corriger(+v); reglage(); }, placer: () => placer(st.mode) });
    }
    // Téléphone qui a perdu l'avancement : on remet l'équipe à une étape, à un plot de la chasse, ou dans le Contre la montre en cours.
    function placer(m) {
      const nb = { reperage: P.reperage && P.reperage.etapes.length, chasse: P.chasse && nbChasse(), montre: P.montre && P.montre.duree };
      const v = {
        etape: enRep() ? st.etape : 1,
        plot: enChasse() && st.t0 ? st.jambe + 1 : 0,
        plots: enMontre() ? st.plots : 0,
        min: enMontre() && st.t0 ? Math.max(1, Math.min(nb.montre, Math.ceil((finDuTemps() - Date.now()) / 60000))) : nb.montre
      };
      const B = { etape: [1, nb.reperage], plot: [0, nb.chasse], plots: [0, 59], min: [1, nb.montre] };
      const pm = (k, titre, val) => `<div class="compteur"><span>${titre}</span><div class="pm"><button type="button" class="btn doux" data-a="moins" data-v="${k}" ${v[k] <= B[k][0] ? 'disabled' : ''} aria-label="${titre} : un de moins">−</button><output>${val}</output><button type="button" class="btn doux" data-a="plus" data-v="${k}" ${v[k] >= B[k][1] ? 'disabled' : ''} aria-label="${titre} : un de plus">+</button></div></div>`;
      function dessin() {
        const champs = m === 'reperage' ? pm('etape', 'Étape', v.etape)
          : m === 'chasse' ? pm('plot', 'Plot à chercher', v.plot ? `${v.plot} sur ${nb.chasse}` : 'départ')
          : pm('plots', 'Plots déjà validés', v.plots) + pm('min', 'Temps restant', v.min + ' min');
        dessiner(`<h2>Replacer l’équipe ${st.equipe + 1}</h2>
          <div class="rang onglets">${P.modes.map(x => `<button class="btn ${x === m ? '' : 'doux'}" data-a="mode" data-v="${x}">${{ reperage: 'Repérage', montre: 'Montre', chasse: 'Chasse' }[x]}</button>`).join('')}</div>
          ${champs}
          <p class="petit">${m === 'chasse' && v.plot ? 'Le chrono de la chasse repart de zéro. ' : ''}Les temps perdus ne reviennent pas : corrigez avec les malus si besoin.</p>
          <div class="rang"><button class="btn" data-a="ici">Placer ici</button><button class="btn doux" data-a="retour">Retour</button></div>`, {
          mode: x => { m = x; dessin(); },
          moins: k => { v[k] = Math.max(B[k][0], v[k] - 1); dessin(); },
          plus: k => { v[k] = Math.min(B[k][1], v[k] + 1); dessin(); },
          retour: reglage,
          ici: () => {
            Object.assign(st, { mode: m, t0: 0, jambe: 0, choix: -1, vus: [], bloc: 0, aide: '', bravo: '', abandon: false, resultat: null, duel: null });
            if (m === 'reperage') Object.assign(st, { etape: v.etape, phase: 'pret' });
            else if (m === 'montre') Object.assign(st, { plots: v.plots, jambe: v.plots, choix: P.montre.symbole, t0: Date.now() - (nb.montre - v.min) * 60000, phase: 'indice' });
            else if (v.plot) Object.assign(st, { jambe: v.plot - 1, choix: P.chasse.symbole, t0: Date.now(), retard: 0, phase: 'indice' });
            else st.phase = 'avant';
            garder(); fermer();
          }
        });
      }
      dessin();
    }
    function corriger(s) {
      if (enCourse()) st.bloc = Math.max(Date.now(), st.bloc) + s * 1000;
      else {
        st.prof += s;
        if (avantDepart()) st.retard = Math.max(0, st.retard + s);
        else if (st.phase === 'attente') st.t0 += s * 1000;
      }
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
