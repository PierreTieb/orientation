# Course d'orientation

Course par équipes avec une vraie boussole, 6 équipes. Trois modes à cocher, toujours joués dans cet ordre :
- **Repérage** : 4 étapes de plus en plus difficiles, avec énigmes, duel et Cartographe ;
- **Contre la montre** : le plus de plots possible en x minutes, sans pause ;
- **Chasse au trésor** : 3 plots à la suite, puis la cachette. Après un autre mode, départ décalé selon les résultats ; seule, départ groupé.

Aucun serveur : le code à 12 lettres contient tous les réglages du prof (terrain, modes, rôles, options) et le numéro du tirage. Chaque téléphone recalcule la même partie. Le code s'affiche aussi en QR code.

- `index.html` : page unique. `Lancer l'aperçu.bat` : essai sur ce PC. Sur téléphone, la caméra, la boussole et le compteur de pas exigent une adresse en https.
- `js/plots.js` : disposition des plots selon le terrain, lettres de secours des QR codes, numéros de la feuille du Cartographe
- `js/parcours.js` : code de partie, niveaux des étapes, tirage des parcours, faux indices, aide après une erreur
- `js/contenu.js` : cachette du trésor, modes, rôles, énigmes d'attente, questions des duels (à faire évoluer librement)
- `js/symboles.js` : les 15 symboles maritimes
- `js/decor.js` : océan animé vu du ciel, plage du menu, bateau du compteur de pas, coffre
- `lib/lilita-one.woff2` : police des titres (Lilita One, Juan Montoreano, licence SIL OFL 1.1)
- `js/qr.js` : dessin du QR code de partie
- `js/capteurs.js` : boussole et compteur de pas du téléphone
- `js/eleve.js`, `js/prof.js` : les deux modes ; les durées des malus et bonus sont en haut de `eleve.js`
- `qrcodes-plots.pdf` : jeu **figé** de 60 QR codes (fabriqué par `outils/qrcodes.py`), imprimé une fois pour toutes. Ne jamais changer le texte des QR codes ni la liste `SECOURS` ; une partie utilise les n° 1 à N, les autres sont refusés
- `sw.js` : garde l'appli en mémoire pour jouer sans réseau

Niveaux du Repérage : étape 1 = plot le plus proche au N, E, S ou O ; étape 2 = NE, SE, SO, NO et un nombre de pas ; étapes 3 et 4 = angle depuis le Nord et un nombre de pas. Contre la montre : les 8 directions et des pas (« Points cardinaux seulement »), des angles, ou les deux en alternance. Chasse : angles.
Nouveau réglage oui/non : l'ajouter dans `OPTIONS` (`js/parcours.js`), il entre alors dans le code de partie.
Page secrète du prof : sur le téléphone Info, appui long (1,5 s) sur le numéro d'équipe en haut à droite, puis mot de passe.

À chaque nouvelle version : augmenter `VERSION` (`js/app.js`), les `?v=` (`index.html` et `sw.js`) et `CACHE` (`sw.js`).
Tous les appareils doivent avoir la même version, sinon les parcours diffèrent.
