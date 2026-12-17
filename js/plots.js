/* Les plots : position calculée à partir des réglages du prof (longueur, largeur, nombre de plots).
   Repère : origine au coin A, x le long de la grande ligne de touche (A vers B), y vers l'intérieur du terrain.
   Quand on est en A et qu'on regarde B, le terrain est à GAUCHE. Distances en mètres. */
(function () {
  // QR CODES FIGÉS : le jeu de 60 est imprimé une fois pour toutes. Ne jamais changer ni déplacer une valeur
  // de cette liste, ni le texte "ORIENTATION-07" des QR codes : il faudrait tout réimprimer.
  // Code de secours imprimé sous chaque QR code (si la caméra ne marche pas).
  // Lu aussi par outils/qrcodes.py : garder une liste simple entre crochets.
  const SECOURS = ["KVR","MLT","ZHP","RNX","BWD","TJK","XPL","GRZ","DMV","HKB","LXN","PTW",
                   "VZG","NBH","JRM","WDT","CLK","FPX","QHV","SGN","RKW","TVB","MZD","HLJ",
                   "TSN","CDH","GQC","HGM","ZGV","ZWX","CZX","FMG","BXK","LDK","JXF","VNT",
                   "VFC","DHQ","SDV","XQB","GFK","WRC","VTB","XJD","HPR","XBT","MNK","NJV",
                   "KDB","WSF","KRJ","XRW","HXP","PSR","XCQ","ZRG","MSV","KHT","NFB","HSL"];
  const BORNES = { L: [20, 100], l: [10, 70], n: [10, 30] };   // limites des réglages (elles entrent dans le code de partie)
  const MARGE = 1;                                             // distance entre les plots du bord et les lignes

  // Numéros des points sur la feuille du Cartographe : toujours plus grands que ceux des plots, et mélangés.
  const numeroFeuille = i => 41 + (i * 23 + 7) % 59;

  // Grille droite de n plots, la plus espacée possible. La dernière rangée peut être incomplète.
  function terrain(L, l, n) {
    let g = null;
    const pas = (d, k) => Math.floor((d - 2 * MARGE) / (k - 1) * 2) / 2;   // au demi-mètre, facile à mesurer
    for (let rangs = 2; rangs <= n / 2; rangs++) {
      const cols = Math.ceil(n / rangs), dx = pas(L, cols), dy = pas(l, rangs), trous = cols * rangs - n;
      if (cols < 2 || trous >= cols) continue;
      const note = Math.min(dx, dy) - trous * .3;
      if (!g || note > g.note) g = { cols, rangs, dx, dy, note };
    }
    const x0 = (L - (g.cols - 1) * g.dx) / 2, y0 = (l - (g.rangs - 1) * g.dy) / 2;
    const plots = Array.from({ length: n }, (_, i) => {
      const c = i % g.cols, r = Math.floor(i / g.cols);
      return { i, n: i + 1, x: x0 + c * g.dx, y: y0 + r * g.dy, c, r, secours: SECOURS[i], feuille: numeroFeuille(i) };
    });
    return { L, l, n, cols: g.cols, rangs: g.rangs, dx: g.dx, dy: g.dy, x0, y0, ecart: Math.min(g.dx, g.dy), plots };
  }

  // Les 60 QR codes sont reconnus ; l'appelant vérifie que le plot fait partie du jeu (indice < n).
  // Texte contenu dans un QR code : "ORIENTATION-07" ; renvoie l'indice du plot, ou -1.
  function lireQR(texte) {
    const m = /^ORIENTATION-(\d\d)$/.exec((texte || '').trim());
    const n = m ? +m[1] : 0;
    return n >= 1 && n <= SECOURS.length ? n - 1 : -1;
  }
  const lireSecours = t => SECOURS.indexOf((t || '').trim().toUpperCase());

  window.Plots = { BORNES, terrain, lireQR, lireSecours };
})();
