# Course d'orientation

Course par équipes avec une vraie boussole : 4 étapes + une finale de 3 plots, 6 équipes de 4.
Aucun serveur : le code à 8 lettres contient les réglages du prof (longueur, largeur, nombre de plots, orientation, longueur du pas) et le numéro du tirage. Chaque téléphone recalcule la même partie.

- `index.html` : page unique. `Lancer l'aperçu.bat` : essai sur ce PC. Sur téléphone, la caméra, la boussole et le compteur de pas exigent une adresse en https.
- `js/plots.js` : disposition des plots selon le terrain, lettres de secours des QR codes, numéros de la feuille du Cartographe
- `js/parcours.js` : code de partie, niveaux des étapes, tirage des parcours, faux indices, aide après une erreur
- `js/contenu.js` : cachette du trésor, rôles, énigmes d'attente, questions des duels (à faire évoluer librement)
- `js/symboles.js` : les 15 symboles maritimes
- `js/capteurs.js` : boussole et compteur de pas du téléphone
- `js/eleve.js`, `js/prof.js` : les deux modes ; les durées des malus et bonus sont en haut de `eleve.js`
- `qrcodes-plots.pdf` : jeu **figé** de 60 QR codes (fabriqué par `outils/qrcodes.py`), imprimé une fois pour toutes. Ne jamais changer le texte des QR codes ni la liste `SECOURS` ; une partie utilise les n° 1 à N, les autres sont refusés
- `sw.js` : garde l'appli en mémoire pour jouer sans réseau

Niveaux : étape 1 = plot le plus proche au N, E, S ou O ; étape 2 = NE, SE, SO, NO et un nombre de pas, puis duel ; étapes 3, 4 et finale = angle depuis le Nord et un nombre de pas.
Page secrète du prof : sur le téléphone Info, appui long (1,5 s) sur le numéro d'équipe en haut à droite, puis mot de passe.

À chaque nouvelle version : augmenter `VERSION` (`js/app.js`), les `?v=` (`index.html` et `sw.js`) et `CACHE` (`sw.js`).
Tous les appareils doivent avoir la même version, sinon les parcours diffèrent.
