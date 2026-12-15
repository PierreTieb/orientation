# Course d'orientation

Course par équipes sur un terrain de rugby, avec une vraie boussole. 4 étapes + une finale en poursuite, 6 équipes de 4.
Aucun serveur : le code à 4 lettres contient le cap du terrain et le numéro du tirage, chaque téléphone recalcule la même partie.

- `index.html` : page unique. `Lancer l'aperçu.bat` : essai sur ce PC. Sur téléphone, la caméra exige une adresse en https.
- `js/plots.js` : position des 24 plots, lettres de secours des QR codes, numéros de la feuille du Cartographe
- `js/parcours.js` : code de partie, tirage des parcours, faux indices, aide après une erreur
- `js/contenu.js` : défis des duels, énigmes d'attente, rôles, couleurs (à faire évoluer librement)
- `js/symboles.js` : les 15 symboles maritimes
- `js/eleve.js`, `js/prof.js` : les deux modes ; les durées des malus et bonus sont en haut de `eleve.js`
- `qrcodes-plots.pdf` : fabriqué par `outils/qrcodes.py`, à refaire seulement si les lettres de secours changent
- `sw.js` : garde l'appli en mémoire pour jouer sans réseau

À chaque nouvelle version : augmenter `VERSION` (`js/app.js`), les `?v=` (`index.html` et `sw.js`) et `CACHE` (`sw.js`).
Tous les appareils doivent avoir la même version, sinon les parcours diffèrent.
