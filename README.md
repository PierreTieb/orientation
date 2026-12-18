# Course d'orientation

Course par équipes avec une vraie boussole, de 2 à 12 équipes. Trois modes à cocher, toujours joués dans cet ordre :
- **Repérage** : de 2 à 8 étapes de plus en plus difficiles, avec énigmes, jusqu'à 3 duels (aux étapes paires, un duel à trois si le nombre d'équipes est impair) et Cartographe ;
- **Contre la montre** : le plus de plots possible en x minutes, sans pause ;
- **Chasse au trésor** : une course de 3 à 20 plots à la suite, le dernier commun à tous mène à la cachette. Après un autre mode, départ décalé selon les résultats ; seule, départ groupé.

Terrain habituel : 40 x 20 m, cap 260° de A vers B, 40 plots (`TERRAIN` dans `js/prof.js`). Il reste modifiable dans un onglet replié des réglages.

Aucun serveur : le code à 15 lettres contient tous les réglages du prof (terrain, équipes, modes et leurs réglages, options) et le numéro du tirage. Chaque téléphone recalcule la même partie. Le code s'affiche aussi en QR code.

- `index.html` : page unique. `Lancer l'aperçu.bat` : essai sur ce PC. Sur téléphone, la caméra, la boussole et le compteur de pas exigent une adresse en https.
- `js/plots.js` : disposition des plots selon le terrain, lettres de secours des QR codes, numéros de la feuille du Cartographe
- `js/parcours.js` : code de partie, niveaux des étapes, tirage des parcours, faux indices, aide après une erreur
- `js/contenu.js` : cachette du trésor, modes, énigmes d'attente, questions des duels (à faire évoluer librement)
- `js/symboles.js` : les 15 symboles maritimes
- `js/decor.js` : océan animé vu du ciel, plage du menu, bateau du compteur de pas, coffre
- `lib/lilita-one.woff2` : police des titres (Lilita One, Juan Montoreano, licence SIL OFL 1.1)
- `js/qr.js` : dessin du QR code de partie
- `js/capteurs.js` : boussole et compteur de pas du téléphone
- `js/eleve.js`, `js/prof.js` : les deux modes ; les durées des malus et bonus sont en haut de `eleve.js`
- `qrcodes-plots.pdf` : jeu **figé** de 60 QR codes (fabriqué par `outils/qrcodes.py`), imprimé une fois pour toutes. Ne jamais changer le texte des QR codes ni la liste `SECOURS` ; une partie utilise les n° 1 à N, les autres sont refusés
- `sw.js` : garde l'appli en mémoire pour jouer sans réseau
- `manifest.webmanifest`, `icones/` : nom et icône quand l'adresse est ajoutée à l'écran d'accueil du téléphone

Niveaux du Repérage : étape 1 = plot le plus proche au N, E, S ou O ; étape 2 = NE, SE, SO, NO et un nombre de pas ; étapes 3 et suivantes = angle depuis le Nord et un nombre de pas. Contre la montre : les 8 directions et des pas (« Points cardinaux seulement »), des angles, ou les deux en alternance. Chasse : angles.
Nouveau réglage oui/non : l'ajouter dans `OPTIONS` (`js/parcours.js`) ; nouveau réglage chiffré : dans `NOMBRES`. Il entre alors dans le code de partie.
Page secrète du prof : sur le téléphone Info, appui long (1,5 s) sur le numéro d'équipe en haut à droite, puis mot de passe. Elle corrige les malus et peut replacer l'équipe dans la partie (téléphone qui a perdu l'avancement).
Mode prof : la partie calculée reste gardée jusqu'au calcul d'une autre ; son QR code est toujours à portée (bouton en haut à droite).

À chaque nouvelle version : augmenter `VERSION` (`js/app.js`), les `?v=` (`index.html` et `sw.js`) et `CACHE` (`sw.js`).
Tous les appareils doivent avoir la même version, sinon les parcours diffèrent.
