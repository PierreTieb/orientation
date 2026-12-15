/* Les 24 plots posés sur le terrain de rugby.
   Repère : origine au coin A, x le long de la grande ligne de touche (A vers B), y vers l'intérieur du terrain.
   Quand on est en A et qu'on regarde B, le terrain est à GAUCHE. Distances en mètres. */
(function () {
  const TERRAIN = { L: 100, l: 70 };
  const PAS = 15, COLS = 6, RANGS = 4, X0 = 12.5, Y0 = 12.5;

  // Code de secours imprimé sous chaque QR code (si la caméra ne marche pas).
  // Lu aussi par outils/qrcodes.py : garder une liste simple entre crochets.
  const SECOURS = ["KVR","MLT","ZHP","RNX","BWD","TJK","XPL","GRZ","DMV","HKB","LXN","PTW",
                   "VZG","NBH","JRM","WDT","CLK","FPX","QHV","SGN","RKW","TVB","MZD","HLJ"];
  // Numéros des points sur la feuille du Cartographe : volontairement différents des numéros des plots.
  const FEUILLE = [47,32,58,41,36,53, 39,55,44,31,50,35, 57,34,48,52,38,45, 33,51,42,37,56,40];

  const PLOTS = [];
  for (let r = 0; r < RANGS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      PLOTS.push({ i, n: i + 1, x: X0 + c * PAS, y: Y0 + r * PAS, c, r, secours: SECOURS[i], feuille: FEUILLE[i] });
    }
  // Plots du centre : c'est là que les équipes se rassemblent avant la finale.
  const CENTRE = PLOTS.filter(p => p.c >= 1 && p.c <= 4 && p.r >= 1 && p.r <= 2).map(p => p.i);

  // Texte contenu dans un QR code : "ORIENTATION-07" ; renvoie l'indice du plot, ou -1.
  function lireQR(texte) {
    const m = /^ORIENTATION-(\d\d)$/.exec((texte || '').trim());
    const n = m ? +m[1] : 0;
    return n >= 1 && n <= PLOTS.length ? n - 1 : -1;
  }
  const lireSecours = t => SECOURS.indexOf((t || '').trim().toUpperCase());

  window.Plots = { TERRAIN, PAS, COLS, RANGS, X0, Y0, PLOTS, CENTRE, lireQR, lireSecours };
})();
