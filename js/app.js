/* Accueil et mise en cache pour le terrain (sans réseau). */
(function () {
  const VERSION = 1;   // à augmenter avec les ?v= de index.html et la liste de sw.js

  function accueil() {
    O.ecran('accueil', `
      <header class="titre"><h1>Course d’orientation</h1><p>Une boussole, une équipe, un cap à tenir.</p></header>
      <div class="choix-mode">
        <button class="mode mode-eleve" data-a="eleve">Mode élève<small>Rejoindre la course avec son équipe</small></button>
        <button class="mode mode-prof" data-a="prof">Mode prof<small>Préparer le terrain et lancer la partie</small></button>
      </div>
      <p class="version">Version ${VERSION}. Elle doit être la même sur tous les appareils.</p>`,
      { eleve: () => Eleve.ouvrir(), prof: () => Prof.ouvrir() });
  }
  window.Accueil = accueil;

  // Page rechargée en pleine partie : on reprend où on en était.
  if (!Eleve.reprendre()) accueil();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
