/* Petit QR code (version 1, correction M) pour afficher le code de partie : 20 caractères au plus, A-Z, 0-9 et « - ». */
(function () {
  const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', N = 21, DONNEES = 16, CORRECTION = 10;
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };

  function octets(texte) {
    let b = '0010' + texte.length.toString(2).padStart(9, '0');
    for (let i = 0; i < texte.length; i += 2) {
      const a = ALPHA.indexOf(texte[i]), c = ALPHA.indexOf(texte[i + 1]);
      b += i + 1 < texte.length ? (a * 45 + c).toString(2).padStart(11, '0') : a.toString(2).padStart(6, '0');
    }
    b = (b + '0000').slice(0, DONNEES * 8);
    b = b.padEnd(Math.ceil(b.length / 8) * 8, '0');
    const d = b.match(/.{8}/g).map(x => parseInt(x, 2));
    for (let k = 0; d.length < DONNEES; k++) d.push(k % 2 ? 0x11 : 0xEC);
    // Correction d'erreurs de Reed-Solomon.
    const g = Array(CORRECTION).fill(0); g[CORRECTION - 1] = 1;
    for (let i = 0, r = 1; i < CORRECTION; i++, r = mul(r, 2)) for (let j = 0; j < CORRECTION; j++) { g[j] = mul(g[j], r); if (j + 1 < CORRECTION) g[j] ^= g[j + 1]; }
    const reste = Array(CORRECTION).fill(0);
    for (const x of d) { const f = x ^ reste.shift(); reste.push(0); g.forEach((c, i) => { reste[i] ^= mul(c, f); }); }
    return d.concat(reste);
  }

  function svg(texte) {
    const m = Array.from({ length: N }, () => Array(N).fill(null));            // m[ligne][colonne], null = libre
    for (const [l, c] of [[0, 0], [0, N - 7], [N - 7, 0]])
      for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) if (m[l + y] && c + x >= 0 && c + x < N) {
        const r = Math.max(Math.abs(x - 3), Math.abs(y - 3)); m[l + y][c + x] = r !== 2 && r !== 4;
      }
    for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
    const f = 0x5412, bit = i => (f >> i & 1) === 1;                           // niveau M, masque 0
    for (let i = 0; i < 6; i++) m[i][8] = bit(i);
    m[7][8] = bit(6); m[8][8] = bit(7); m[8][7] = bit(8);
    for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) m[8][N - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) m[N - 15 + i][8] = bit(i);
    m[N - 8][8] = true;
    const o = octets(texte);
    let k = 0;
    for (let d = N - 1; d >= 1; d -= 2) {
      if (d === 6) d = 5;
      for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) {
        const c = d - j, l = (d + 1) & 2 ? v : N - 1 - v;
        if (m[l][c] === null) { m[l][c] = ((o[k >> 3] >> (7 - (k & 7))) & 1) !== ((l + c) % 2 === 0 ? 1 : 0); k++; }
      }
    }
    let p = '';
    m.forEach((r, l) => r.forEach((x, c) => { if (x) p += `M${c + 4} ${l + 4}h1v1h-1z`; }));
    return `<svg class="qr" viewBox="0 0 ${N + 8} ${N + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code de la partie"><path fill="#fff" d="M0 0h${N + 8}v${N + 8}H0z"/><path d="${p}"/></svg>`;
  }
  window.QR = { svg };
})();
