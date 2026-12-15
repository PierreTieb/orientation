/* Petits outils communs : affichage, temps, sauvegarde, caméra. */
(function () {
  const app = document.getElementById('app');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  // Espaces insécables de la ponctuation française.
  const typo = h => h.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

  // Affiche un écran ; actions = { nom: fonction } pour les boutons data-a="nom".
  function ecran(mode, html, actions) {
    document.body.dataset.mode = mode;
    app.innerHTML = typo(html);
    brancher(app, actions);
    window.scrollTo(0, 0);
  }
  function brancher(racine, actions) {
    $$('[data-a]', racine).forEach(b => b.addEventListener('click', () => actions[b.dataset.a](b.dataset.v, b)));
    $$('form[data-f]', racine).forEach(f => f.addEventListener('submit', e => { e.preventDefault(); actions[f.dataset.f](f); }));
  }

  // Fenêtre par-dessus l'écran ; renvoie la valeur du bouton choisi.
  function fenetre(titre, texte, boutons, classe) {
    return new Promise(ok => {
      const d = document.createElement('div');
      d.className = 'voile';
      d.innerHTML = typo(`<div class="fenetre ${classe || ''}" role="alertdialog" aria-modal="true" aria-label="${titre}"><h2>${titre}</h2><div>${texte}</div>
        <div class="rang">${boutons.map((b, k) => `<button class="btn ${k ? 'doux' : ''}" data-k="${k}">${b}</button>`).join('')}</div></div>`);
      document.body.append(d);
      $$('button', d).forEach(b => b.onclick = () => { d.remove(); ok(+b.dataset.k); });
      $('button', d).focus();
    });
  }

  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // "4:35", "4 35", "4.35" ou "275" (secondes) -> secondes, sinon null
  function lireTemps(t) {
    const m = /^\s*(\d{1,3})\s*[:.,;hm' ]\s*(\d{1,2})\s*s?\s*$/.exec(t || '');
    if (m) return +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
    return /^\s*\d{1,4}\s*$/.test(t || '') ? +t : null;
  }

  const lire = k => { try { return JSON.parse(localStorage.getItem('orientation-' + k)); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem('orientation-' + k, JSON.stringify(v)); } catch (e) { /* stockage bloqué */ } };
  const effacerTout = () => { try { Object.keys(localStorage).filter(k => k.startsWith('orientation-partie-')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien */ } };

  // L'écran ne s'éteint pas pendant la course (si le téléphone le permet).
  let veille = null;
  async function garderAllume() {
    try { if (!veille && navigator.wakeLock) { veille = await navigator.wakeLock.request('screen'); veille.addEventListener('release', () => veille = null); } } catch (e) { /* refusé */ }
  }

  // ---------- Scanner ----------
  // Ouvre la caméra ; renvoie l'indice du plot scanné, ou -1 si on ferme.
  function scanner(titre) {
    return new Promise(ok => {
      const d = document.createElement('div');
      d.className = 'scan';
      d.innerHTML = `<video playsinline muted></video><div class="viseur"></div>
        <div class="scan-haut"><strong>${titre}</strong><button class="btn doux" data-x>Fermer</button></div>
        <div class="scan-bas"><p data-m>Ouverture de la caméra…</p>
          <form><label for="sec">La caméra ne marche pas ? Tapez les 3 lettres écrites sous le QR code.</label>
          <div class="rang"><input id="sec" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" size="5"><button class="btn">Valider</button></div></form></div>`;
      document.body.append(d);
      const v = $('video', d), msg = $('[data-m]', d), can = document.createElement('canvas'), ctx = can.getContext('2d', { willReadFrequently: true });
      let flux = null, fini = false;
      const fin = i => { if (fini) return; fini = true; if (flux) flux.getTracks().forEach(t => t.stop()); d.remove(); if (i >= 0 && navigator.vibrate) navigator.vibrate(80); ok(i); };
      $('[data-x]', d).onclick = () => fin(-1);
      $('form', d).onsubmit = e => { e.preventDefault(); const i = Plots.lireSecours($('#sec', d).value); i >= 0 ? fin(i) : msg.textContent = 'Ces 3 lettres n’existent pas. Vérifiez-les.'; };

      function lireImage() {
        if (fini) return;
        if (v.videoWidth) {
          const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
          can.width = Math.round(v.videoWidth * k); can.height = Math.round(v.videoHeight * k);
          ctx.drawImage(v, 0, 0, can.width, can.height);
          const r = jsQR(ctx.getImageData(0, 0, can.width, can.height).data, can.width, can.height, { inversionAttempts: 'dontInvert' });
          if (r && r.data) {
            const i = Plots.lireQR(r.data);
            if (i >= 0) return fin(i);
            msg.textContent = 'Ce QR code n’est pas celui d’un plot.';
          }
        }
        setTimeout(lireImage, 120);
      }
      (async () => {
        try {
          if (!navigator.mediaDevices) throw new Error();
          flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
          if (fini) return flux.getTracks().forEach(t => t.stop());
          v.srcObject = flux; await v.play();
          msg.textContent = 'Visez le QR code du plot.';
          lireImage();
        } catch (e) { msg.textContent = 'Caméra indisponible : autorisez-la ou tapez les 3 lettres.'; }
      })();
    });
  }

  const pastille = e => { const q = Contenu.EQUIPES[e]; return `<span class="equipe" style="--c:${q.c};--t:${q.t}">${e + 1}</span>`; };
  const nomEquipe = e => `${pastille(e)} équipe ${e + 1}`;

  window.O = { $, $$, ecran, brancher, fenetre, mmss, lireTemps, lire, ecrire, effacerTout, garderAllume, scanner, pastille, nomEquipe };
})();
