/* Boussole et compteur de pas du téléphone : deux écrans indépendants de la partie.
   Les capteurs exigent une adresse en https (ou localhost) ; l'iPhone demande en plus une autorisation. */
(function () {
  const { $ } = O;

  // À appeler directement pendant un appui sur un bouton, sinon l'iPhone refuse.
  async function autoriser(nom) {
    const E = window[nom];
    if (!E) return false;
    try { return !E.requestPermission || await E.requestPermission() === 'granted'; } catch (e) { return false; }
  }

  // Écran par-dessus la page ; arret() est appelé à la fermeture.
  function ouvrir(titre, corps, arret) {
    const d = document.createElement('div');
    d.className = 'outil';
    d.innerHTML = `<header class="barre"><button class="lien" data-x>Fermer</button><h1>${titre}</h1></header>${corps}`;
    document.body.append(d);
    $('[data-x]', d).onclick = () => { arret(); d.remove(); };
    O.garderAllume();
    return d;
  }

  // ---------- Boussole ----------
  const HUIT = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ouest', 'Ouest', 'Nord-Ouest'];
  const A_PLAT = 'Tenez le téléphone à plat, loin du métal.';
  function rose() {
    let s = '';
    for (let a = 0; a < 360; a += 10) s += `<line x1="0" y1="-46" x2="0" y2="${a % 30 ? -42 : -39}" transform="rotate(${a})"/>`;
    for (let a = 30; a < 360; a += 30) if (a % 90) s += `<text y="-32" transform="rotate(${a})" class="deg">${a}</text>`;
    ['N', 'E', 'S', 'O'].forEach((n, k) => { s += `<text y="-29" transform="rotate(${k * 90})" class="card${k ? '' : ' nord'}">${n}</text>`; });
    return `<svg class="rose-tel" viewBox="-52 -58 104 110" aria-hidden="true"><path class="repere" d="M0-47l-5-10h10z"/><g data-rose><circle r="46"/>${s}<path class="aig" d="M0-22L5 0H-5z"/><path class="aig2" d="M0 22L5 0H-5z"/></g></svg>`;
  }
  // Cap du haut de l'écran, ou null si cet évènement n'indique pas le Nord.
  function capDe(e) {
    const angle = (screen.orientation && screen.orientation.angle) || 0;
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) return (e.webkitCompassHeading + angle) % 360;
    if (e.absolute && typeof e.alpha === 'number') return (720 - e.alpha + angle) % 360;
    return null;
  }
  async function boussole() {
    const permis = autoriser('DeviceOrientationEvent');
    const evts = ['deviceorientationabsolute', 'deviceorientation'];
    let vx = 0, vy = 0, recu = false, alerte = 0;
    const d = ouvrir('Boussole', `${rose()}<p class="cap centre" data-cap>…</p><p class="centre" data-nom></p><p class="centre" data-m>${A_PLAT}</p>`,
      () => { evts.forEach(n => removeEventListener(n, bouge)); clearTimeout(alerte); });
    const msg = t => { const m = $('[data-m]', d); if (m.textContent !== t) m.textContent = t; };
    function bouge(e) {
      const c = capDe(e);
      if (c === null) return;
      const t = c * Math.PI / 180, k = recu ? .25 : 1;       // lissage
      vx += (Math.cos(t) - vx) * k; vy += (Math.sin(t) - vy) * k; recu = true;
      const a = (Math.atan2(vy, vx) * 180 / Math.PI + 360) % 360;
      $('[data-rose]', d).setAttribute('transform', `rotate(${-a})`);
      $('[data-cap]', d).textContent = Math.round(a) % 360 + '°';
      $('[data-nom]', d).textContent = HUIT[Math.round(a / 45) % 8];
      const penche = Math.abs(e.beta) > 45 || Math.abs(e.gamma) > 45, flou = e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25;
      msg(penche ? 'Tenez le téléphone bien à plat.' : flou ? 'Mesure imprécise : dessinez des 8 en l’air avec le téléphone.' : A_PLAT);
    }
    if (!await permis) return msg('Boussole refusée : autorisez l’accès aux mouvements, puis recommencez.');
    if (!d.isConnected) return;
    evts.forEach(n => addEventListener(n, bouge));
    alerte = setTimeout(() => { if (!recu) msg('Ce téléphone n’indique pas le Nord. Utilisez la vraie boussole.'); }, 3000);
  }

  // ---------- Compteur de pas ----------
  // Reçoit l'accélération (avec la pesanteur) et l'heure en ms. Un pas = une secousse nette, ni trop faible ni trop rapprochée.
  // Les premiers pas d'une marche restent en attente : un geste isolé ne compte pas, mais aucun pas n'est perdu.
  function Podometre() {
    const DEPART = 3, PAUSE = 1400, COURSE = 370;             // COURSE : plus de 160 pas par minute
    const moyenne = l => l.reduce((a, b) => a + b, 0) / l.length;
    let g = null, f = 0, ampli = 0, arme = true, t = 0, dernier = -1e9, suite = 0, ecarts = [];
    const p = { pas: 0, court: false, zero() { p.pas = 0; suite = 0; ecarts = []; p.court = false; } };
    p.mesure = (x, y, z, quand) => {
      const m = Math.sqrt(x * x + y * y + z * z);
      if (g === null) { g = m; t = quand; return false; }
      const dt = Math.min(.2, Math.max(0, (quand - t) / 1000)); t = quand;
      g += (m - g) * Math.min(1, dt / .8);                   // pesanteur
      f += (m - g - f) * dt / (dt + .05);                    // secousses adoucies
      ampli = Math.max(Math.abs(f), ampli * (1 - dt / 1.5));
      if (quand - dernier > PAUSE) { suite = 0; ecarts = []; p.court = false; }
      if (f < 0) arme = true;
      if (!arme || f < Math.max(.5, .35 * ampli) || quand - dernier < Math.max(240, .55 * (ecarts.length ? moyenne(ecarts) : 500))) return false;
      arme = false;
      if (suite) { ecarts.push(quand - dernier); if (ecarts.length > 5) ecarts.shift(); }
      dernier = quand; suite++;
      p.court = ecarts.length >= 4 && moyenne(ecarts) < COURSE;
      if (suite < DEPART) return false;
      p.pas += suite === DEPART ? DEPART : 1;
      return true;
    };
    return p;
  }
  async function compteur() {
    const permis = autoriser('DeviceMotionEvent'), p = Podometre(), NORMAL = 'Téléphone devant vous, marchez normalement.';
    let recu = false, alerte = 0;
    const d = ouvrir('Distance', `<div class="centre"><p class="pas-tel" data-n>0</p><p>pas</p></div><p class="centre consigne" data-m>${NORMAL}</p>
      <button class="btn grand" data-zero>Remettre à zéro</button>`, () => { removeEventListener('devicemotion', bouge); clearTimeout(alerte); });
    const msg = (t, vif) => { const m = $('[data-m]', d); if (m.textContent !== t) m.textContent = t; m.classList.toggle('vif', !!vif); };
    $('[data-zero]', d).onclick = () => { p.zero(); $('[data-n]', d).textContent = 0; };
    function bouge(e) {
      const a = e.accelerationIncludingGravity;
      if (!a || typeof a.x !== 'number') return;
      recu = true;
      if (p.mesure(a.x, a.y, a.z, performance.now())) $('[data-n]', d).textContent = p.pas;
      msg(p.court ? 'Marchez ! En courant, le compte est faux.' : NORMAL, p.court);
    }
    if (!await permis) return msg('Capteur refusé : autorisez l’accès aux mouvements, ou comptez à voix haute.', true);
    if (!d.isConnected) return;
    addEventListener('devicemotion', bouge);
    alerte = setTimeout(() => { if (!recu) msg('Ce téléphone ne détecte pas les pas. Comptez-les à voix haute.', true); }, 3000);
  }

  window.Capteurs = { boussole, compteur, Podometre, capDe };
})();
