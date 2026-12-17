/* Décor : océan vu du ciel (menus, boussole, compteur de pas), plage du menu, bateau et coffre.
   Tout est dessiné ici, sans image. Les animations ne déplacent que des calques : elles ne fatiguent pas le téléphone. */
(function () {
  const svg = (vb, corps, plus = '') => `<svg viewBox="${vb}" aria-hidden="true" ${plus}>${corps}</svg>`;
  const enUrl = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

  // Reflets du soleil dans l'eau : un filet de lumière qui se raccorde bord à bord (bruit cellulaire).
  function reflets() {
    const T = 256, N = 6, c = document.createElement('canvas');
    let g = 7;
    const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
    const P = Array.from({ length: N * N }, () => [.15 + .7 * al(), .15 + .7 * al()]);
    c.width = c.height = T;
    const x = c.getContext('2d'), im = x.createImageData(T, T), D = 2 * Math.PI / T;
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      const u = (i + 7 * Math.sin(D * 2 * j) + 4 * Math.sin(D * 3 * i + 1)) / T * N, v = (j + 7 * Math.sin(D * 2 * i + 2) + 4 * Math.sin(D * 3 * j)) / T * N;
      const a = Math.floor(u), b = Math.floor(v);
      let f1 = 9, f2 = 9;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const [ox, oy] = P[((b + q + N) % N) * N + (a + p + N) % N], d = Math.hypot(a + p + ox - u, b + q + oy - v);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
      const k = (j * T + i) * 4;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = 255;
      im.data[k + 3] = 255 * Math.pow(Math.max(0, 1 - (f2 - f1) / .42), 2.6);
    }
    x.putImageData(im, 0, 0);
    return `url(${c.toDataURL()})`;
  }
  // Petites crêtes d'écume : elles rendent le déplacement visible.
  const ecume = enUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">'
    + [[40, 60], [210, 30], [330, 120], [110, 170], [260, 220], [50, 290], [180, 340], [345, 330]].map(([x, y], k) => `<path opacity="${.5 + (k % 3) * .2}" d="M${x} ${y}q9-9 18 0t18 0${k % 2 ? 't18 0' : ''}"/>`).join('') + '</svg>');

  const racine = document.documentElement.style;
  racine.setProperty('--reflets', reflets());
  racine.setProperty('--ecume', ecume);
  const mer = () => '<div class="mer" aria-hidden="true"><i></i><i></i><i></i></div>';

  // ---------- Plage du menu ----------
  // Bord de l'eau : deux périodes identiques, la bande glisse d'une période sans raccord visible.
  function bord(h, a, b) {
    let d = '';
    for (let x = 0; x <= 800; x += 10) d += `${d ? 'L' : 'M'}${x} ${(h + a * Math.sin(x * Math.PI / 200) + b * Math.sin(x * Math.PI / 100 + 1)).toFixed(1)}`;
    return d;
  }
  const vague = (nom, d) => svg('0 -80 800 200', `<defs><linearGradient id="d-${nom}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FD3C6" stop-opacity="0"/><stop offset=".6" stop-color="#6FD9CA"/><stop offset="1" stop-color="#9BE8D8"/></linearGradient></defs><path fill="url(#d-${nom})" d="${d}V-80H0z"/><path class="mousse" d="${d}"/><path class="mousse fine" d="${d}" transform="translate(6 -13)"/>`, `class="vague ${nom}" preserveAspectRatio="none"`);
  const parasol = svg('-60 -60 124 124', `<ellipse cx="9" cy="11" rx="48" ry="47" fill="#8A5A22" opacity=".28"/>${Array.from({ length: 10 }, (_, k) => `<path d="M0 0L0-50A50 50 0 0 1 29.400-40.450z" transform="rotate(${k * 36})" fill="${k % 2 ? '#FFF8EA' : '#FF6F52'}"/>`).join('')}<circle r="5" fill="#FFC93C"/>`, 'class="parasol"');
  const serviette = svg('0 0 60 110', '<rect x="5" y="6" width="54" height="104" rx="4" fill="#8A5A22" opacity=".22"/><rect width="54" height="104" rx="4" fill="#FFC93C"/><path d="M0 14h54M0 30h54M0 74h54M0 90h54" stroke="#0E7C92" stroke-width="7"/><rect x="11" y="4" width="32" height="18" rx="6" fill="#FFF8EA"/>', 'class="serviette"');
  const etoile = svg('-30 -30 60 60', `<path transform="translate(2 3)" opacity=".22" fill="#8A5A22" d="M0-24L6-8 23-7 10 4 14 20 0 11-14 20-10 4-23-7-6-8z"/><path fill="#FF8A5C" stroke="#FF8A5C" stroke-width="5" stroke-linejoin="round" d="M0-24L6-8 23-7 10 4 14 20 0 11-14 20-10 4-23-7-6-8z"/>${[0, 72, 144, 216, 288].map(a => `<circle cy="-13" r="1.800" fill="#FFE0C2" transform="rotate(${a})"/>`).join('')}`, 'class="etoile"');
  const palme = a => `<g transform="rotate(${a})"><path d="M0 0C14-26 16-62 4-92C-12-64-14-28 0 0z" fill="#1E8F62"/><path d="M0 0C6-30 7-60 4-92" stroke="#8FD694" stroke-width="2" fill="none"/></g>`;
  const palmier = svg('-100 -100 200 200', `<g transform="translate(9 12)" opacity=".2">${[10, 62, 118, 170, 222, 280, 330].map(a => `<path transform="rotate(${a})" d="M0 0C14-26 16-62 4-92C-12-64-14-28 0 0z" fill="#6B3F12"/>`).join('')}</g>${[10, 62, 118, 170, 222, 280, 330].map(palme).join('')}<circle r="9" fill="#8A5A22"/><circle cx="8" cy="7" r="6" fill="#6B3F12"/>`, 'class="palmier"');

  const plage = document.createElement('div');
  plage.id = 'decor';
  plage.setAttribute('aria-hidden', 'true');
  plage.innerHTML = `${mer()}<div class="sable">${etoile}${serviette}${parasol}</div>${vague('loin', bord(86, 11, 5))}${vague('pres', bord(64, 12, 6))}${palmier}`;
  document.body.prepend(plage);

  // ---------- Bateau vu de dessus (compteur de pas) ----------
  const COQUE = 'M0-78C20-48 27-12 25 28C24 50 18 62 12 66H-12C-18 62-24 50-25 28C-27-12-20-48 0-78z';
  const bateau = svg('-90 -100 180 260', `
    <g class="sillage" fill="none" stroke="#fff" stroke-linecap="round"><path d="M-14 62C-22 96-40 128-62 152" stroke-width="5"/><path d="M14 62C22 96 40 128 62 152" stroke-width="5"/><path d="M-6 70C-8 100-14 126-22 150" stroke-width="3" opacity=".7"/><path d="M6 70C8 100 14 126 22 150" stroke-width="3" opacity=".7"/></g>
    <g class="clapotis" fill="none" stroke="#fff" stroke-width="2.500">${[0, 1, 2].map(() => `<path d="${COQUE}"/>`).join('')}</g>
    <g class="coque"><path d="${COQUE}" fill="#063B52" opacity=".35" transform="translate(9 12)"/>
      <path d="${COQUE}" fill="#FFF8EA"/><path d="M0-62C15-38 20-8 19 28C18 46 14 55 10 58H-10C-14 55-18 46-19 28C-20-8-15-38 0-62z" fill="#D9924E"/>
      <path d="M-10-34V57M-5-46V58M0-56V58M5-46V58M10-34V57" stroke="#B87434" stroke-width="1"/>
      <path d="M0-78V-60" stroke="#FF6F52" stroke-width="4" stroke-linecap="round"/><rect x="-12" y="26" width="24" height="22" rx="6" fill="#0E7C92"/><rect x="-8" y="30" width="16" height="14" rx="4" fill="#FFC93C"/>
      <g class="voile-b"><path d="M0-14C30-4 36 22 30 46C20 24 10 4 0-14z" fill="#063B52" opacity=".25" transform="translate(5 7)"/><path d="M0-14C30-4 36 22 30 46C20 24 10 4 0-14z" fill="#fff"/><path d="M0-14C20 0 27 22 30 46" stroke="#FF6F52" stroke-width="3" fill="none"/></g>
      <circle cy="-14" r="4.500" fill="#6B3F12"/></g>`, 'class="bateau"');

  // Fait défiler la mer sous le bateau : chaque pas donne un élan, qui s'amortit.
  function navigation(zone) {
    const L = [...zone.querySelectorAll('.mer i')].map(e => ({ e, t: parseFloat(getComputedStyle(e).backgroundSize) || 400 }));
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let y = 0, v = 0, avant = performance.now(), suite = 0;
    (function image(t) {
      if (!zone.isConnected) return;
      const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); avant = t;
      v *= Math.exp(-dt * 1.1); y += v * dt;
      const d = calme ? 0 : t / 1000;
      L.forEach((c, k) => { c.e.style.transform = `translate3d(${((k % 2 ? -7 : 9) * d % c.t + c.t) % c.t}px,${((y + (k ? 5 : 12) * d) % c.t + c.t) % c.t}px,0)`; });
      zone.style.setProperty('--elan', Math.min(1, v / 130).toFixed(2));
      suite = requestAnimationFrame(image);
    })(avant);
    return { pas(n) { v = Math.min(230, v + 75 * n); }, stop() { cancelAnimationFrame(suite); } };
  }

  const coffre = svg('0 0 120 100', `<ellipse cx="62" cy="90" rx="52" ry="8" fill="#8A5A22" opacity=".25"/>
    <g class="rayons" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"><path d="M60 14V2M32 20L25 10M88 20L95 10M14 38L3 33M106 38L117 33"/></g>
    <path d="M16 46C16 28 30 22 60 22S104 28 104 46z" fill="#A8622A"/><path d="M22 48h76v8H22z" fill="#FFE9A8"/><path d="M28 50a7 7 0 0 1 14 0M44 50a8 8 0 0 1 16 0M62 50a7 7 0 0 1 14 0M78 50a7 7 0 0 1 14 0" fill="#FFC93C" stroke="#E09E12" stroke-width="1.500"/>
    <rect x="14" y="54" width="92" height="36" rx="5" fill="#C47A38"/><path d="M14 66h92M34 54v36M86 54v36" stroke="#8A4E1C" stroke-width="4"/><rect x="51" y="54" width="18" height="18" rx="4" fill="#FFC93C"/><circle cx="60" cy="62" r="3" fill="#6B3F12"/>`, 'class="coffre"');

  window.Decor = { mer, bateau, navigation, coffre };
})();
