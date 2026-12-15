/* Textes du jeu à faire évoluer librement : défis des duels, énigmes d'attente, rôles.
   Ajouter ou retirer une ligne change le tirage : tous les téléphones doivent avoir la même version. */
window.Contenu = {
  EQUIPES: [
    { nom: 'Rouge', c: '#D64545', t: '#fff' },
    { nom: 'Bleu', c: '#2F6FDE', t: '#fff' },
    { nom: 'Vert', c: '#23804A', t: '#fff' },
    { nom: 'Jaune', c: '#E5AC00', t: '#2b2410' },
    { nom: 'Violet', c: '#8A4FD3', t: '#fff' },
    { nom: 'Orange', c: '#F08A2C', t: '#2b1a08' }
  ],

  ROLES: [
    ['Navigateur', 'tient la boussole et donne la direction'],
    ['Radio', 'a le téléphone, lit les indices, reste à 1 m de la boussole'],
    ['Arpenteur', 'compte les grands pas (1 pas = 1 m)'],
    ['Cartographe', 'trace le trajet sur la feuille']
  ],
  ECLAIREUR: ['Éclaireur', 'part devant, le Navigateur l’aligne sur le cap'],

  // Défis de duel : version d'essai, à remplacer.
  DEFIS: [
    ['Le Nord les yeux fermés', 'Un joueur par équipe ferme les yeux et tourne trois fois sur place. Il pointe ensuite le Nord du doigt. Vérifiez à la boussole : le plus proche gagne.'],
    ['Le flamant rose', 'Un joueur par équipe tient sur une jambe, les yeux fermés. Le dernier debout gagne.'],
    ['Dix mètres pile', 'Un joueur par équipe part du plot et s’arrête quand il pense avoir fait 10 m, sans compter à voix haute. Vérifiez avec 10 grands pas : le plus proche gagne.'],
    ['Pierre, feuille, ciseaux', 'Un joueur par équipe. La première équipe à 3 points gagne.'],
    ['Vingt secondes', 'Un joueur par équipe ferme les yeux et lève la main quand il pense que 20 s sont passées. Une autre personne compte sur une montre : le plus proche gagne.'],
    ['Cap éclair', 'Choisissez ensemble un repère au loin. Chaque Navigateur annonce son cap en secret à son équipe, puis mesurez ensemble à la boussole : le plus proche gagne.']
  ],

  // Énigmes d'attente : [question, bonne réponse, mauvaises réponses, explication]
  ENIGMES: [
    ['Le cap 90° correspond à quelle direction ?', 'Est', ['Ouest', 'Sud', 'Nord'], 'On compte depuis le Nord (0°) dans le sens des aiguilles d’une montre.'],
    ['Vous marchez au cap 40°. Quel cap suivre pour revenir sur vos pas ?', '220°', ['140°', '320°', '50°'], 'Pour faire demi-tour, on ajoute 180°.'],
    ['Vous marchez vers l’Est et tournez d’un quart de tour à droite. Où allez-vous ?', 'Vers le Sud', ['Vers le Nord', 'Vers l’Ouest', 'Vers le Nord-Est'], '90° + 90° = 180°, c’est le Sud.'],
    ['Qu’est-ce qui oriente l’aiguille d’une boussole ?', 'Le champ magnétique de la Terre', ['La gravité', 'La rotation de la Terre', 'Le Soleil'], 'L’aiguille est un petit aimant, orienté par celui de la Terre.'],
    ['Pourquoi éloigner le téléphone de la boussole ?', 'Ses aimants dévient l’aiguille', ['Il la chauffe', 'Son écran l’éblouit', 'Ses ondes la ralentissent'], 'Le haut-parleur, entre autres, contient un aimant.'],
    ['En France, quand le Soleil est au plus haut, il est vers…', 'le Sud', ['le Nord', 'l’Est', 'l’Ouest'], 'C’est le midi solaire.'],
    ['Quel cap correspond au Sud-Ouest ?', '225°', ['135°', '315°', '205°'], 'Entre le Sud (180°) et l’Ouest (270°).'],
    ['Vous parcourez 36 m en 30 s. Quelle est votre vitesse ?', '1,2 m/s', ['0,8 m/s', '6 m/s', '1,8 m/s'], 'v = d ÷ t = 36 ÷ 30.'],
    ['La nuit, l’étoile polaire indique…', 'le Nord', ['le Sud', 'l’Est', 'le lever du Soleil'], 'Elle est presque dans l’axe de rotation de la Terre.'],
    ['Entre l’éclair et le tonnerre, 3 s s’écoulent. L’orage est à environ…', '1 km', ['100 m', '3 km', '10 km'], 'Le son parcourt 340 m par seconde : 340 × 3 = 1 020 m.'],
    ['Le cap 350° est presque…', 'plein Nord', ['plein Sud', 'plein Ouest', 'plein Est'], 'Il ne manque que 10° pour faire un tour complet.'],
    ['En France, au midi solaire, votre ombre pointe vers…', 'le Nord', ['le Sud', 'l’Est', 'l’Ouest'], 'Elle est à l’opposé du Soleil.'],
    ['Sur une carte, 1 cm représente 5 m. Que représentent 7 cm ?', '35 m', ['12 m', '30 m', '70 m'], '7 × 5 = 35.'],
    ['En mer, un nœud est une unité…', 'de vitesse', ['de distance', 'de durée', 'de profondeur'], '1 nœud = 1 mille marin (1 852 m) par heure.'],
    ['Au cap 0°, vous tournez de 270° vers la droite. Où regardez-vous ?', 'Vers l’Ouest', ['Vers l’Est', 'Vers le Sud', 'Vers le Nord'], 'Trois quarts de tour à droite = un quart de tour à gauche.'],
    ['Le Soleil se lève du côté…', 'est', ['ouest', 'nord', 'sud'], 'Et il se couche du côté ouest.']
  ]
};
