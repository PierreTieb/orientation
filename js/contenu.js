/* Textes du jeu à faire évoluer librement : rôles, énigmes d'attente, questions des duels, cachette du trésor.
   Ajouter ou retirer une ligne change le tirage : tous les téléphones doivent avoir la même version. */
window.Contenu = {
  // Message affiché après le tout dernier plot de la finale.
  TRESOR: 'Cherchez-le dans les vestiaires du gymnase.',

  EQUIPES: [
    { nom: 'Rouge', c: '#D64545', t: '#fff' },
    { nom: 'Bleu', c: '#2F6FDE', t: '#fff' },
    { nom: 'Vert', c: '#23804A', t: '#fff' },
    { nom: 'Jaune', c: '#E5AC00', t: '#2b2410' },
    { nom: 'Violet', c: '#8A4FD3', t: '#fff' },
    { nom: 'Orange', c: '#F08A2C', t: '#2b1a08' },
    { nom: 'Rose', c: '#D6408F', t: '#fff' },
    { nom: 'Turquoise', c: '#12939C', t: '#fff' },
    { nom: 'Marron', c: '#8A5A2E', t: '#fff' },
    { nom: 'Noir', c: '#2D3142', t: '#fff' },
    { nom: 'Ciel', c: '#6CC4F0', t: '#10303f' },
    { nom: 'Citron', c: '#B5CC2E', t: '#26300a' }
  ],

  // Rôles : [nom, ce qu'il fait]. Info est obligatoire, les autres se cochent dans les paramètres.
  ROLES: {
    info: ['Info', 'lit les indices sur ce téléphone'],
    boussole: ['Boussole', 'donne la direction'],
    distance: ['Distance', 'compte les pas, en marchant'],
    cartographe: ['Cartographe', 'trace le trajet sur la feuille'],
    eclaireur: ['Éclaireur', 'part devant, guidé par la boussole']
  },
  // Si un de ces rôles est décoché, un autre joueur s'en charge en plus.
  EN_PLUS: { boussole: 'tient la boussole', distance: 'compte les pas' },
  MODES: {
    reperage: ['Repérage', 'Des étapes de plus en plus difficiles, avec des pauses'],
    montre: ['Contre la montre', 'Le plus de plots possible dans le temps imparti, sans pause'],
    chasse: ['Chasse au trésor', 'Une course : des plots à la suite, le dernier mène au trésor']
  },

  // Énigmes d'attente. Série 1 après les étapes 1 et 2, puis séries 3 et 4 à tour de rôle : [question, bonne réponse, mauvaises réponses, explication]
  ENIGMES: {
    1: [
      ['Je regarde le Nord. Je fais un demi-tour, puis un quart de tour à droite. Où est-ce que je regarde ?', 'Ouest', ['Est', 'Sud', 'Nord'], 'Après le demi-tour, je regarde le Sud. À sa droite, c’est l’Ouest.'],
      ['Je fais 10 pas au Nord, 10 à l’Est, puis 10 au Sud. Comment revenir au départ ?', '10 pas à l’Ouest', ['10 pas au Nord', '20 pas à l’Ouest', '10 pas à l’Est'], 'Le Nord et le Sud s’annulent : il reste 10 pas à l’Est à défaire.'],
      ['J’ai des villes sans maisons, des forêts sans arbres et des rivières sans eau. Qui suis-je ?', 'Une carte', ['Un désert', 'Un rêve', 'Une boussole'], 'Sur une carte, tout est dessiné.'],
      ['Les quatre murs d’une maison sont tous face au Sud. Où est-elle ?', 'Au pôle Nord', ['Au pôle Sud', 'À l’équateur', 'C’est impossible'], 'Au pôle Nord, toutes les directions vont vers le Sud.']
    ],
    3: [
      ['Tu marches au cap 40°. Quel cap pour revenir sur tes pas ?', '220°', ['140°', '320°', '50°'], 'Pour faire demi-tour, on ajoute 180°.'],
      ['Quel cap correspond au Sud-Ouest ?', '225°', ['135°', '315°', '205°'], 'Il est entre le Sud (180°) et l’Ouest (270°).'],
      ['Tu es au cap 350° et tu tournes de 30° vers la droite. Quel est ton cap ?', '20°', ['380°', '320°', '10°'], 'Après 360°, on recommence à 0°.'],
      ['Sur une horloge, 12 h indique le Nord. Quel cap indique 4 h ?', '120°', ['40°', '90°', '150°'], 'Chaque heure vaut 30° : 4 × 30 = 120.'],
      ['Un vent du Nord emporte un ballon. Vers où part-il ?', 'Vers le Sud', ['Vers le Nord', 'Vers l’Est', 'Vers l’Ouest'], 'Un vent du Nord vient du Nord.']
    ],
    4: [
      ['Un pas mesure 50 cm. Combien de pas pour faire 10 m ?', '20', ['5', '10', '50'], 'Deux pas font 1 m, donc 20 pas font 10 m.'],
      ['Tu parcours 20 m en 10 s. Quelle est ta vitesse ?', '2 m/s', ['0,5 m/s', '10 m/s', '200 m/s'], '20 ÷ 10 = 2 : tu fais 2 m chaque seconde.'],
      ['Sur une carte, 1 cm représente 5 m. Que représentent 7 cm ?', '35 m', ['12 m', '30 m', '70 m'], '7 × 5 = 35.'],
      ['Un escargot grimpe un mur de 5 m. Il monte de 3 m le jour et glisse de 2 m la nuit. Quel jour atteint-il le haut ?', 'Le 3e jour', ['Le 5e jour', 'Le 4e jour', 'Le 2e jour'], 'Il part de 2 m le 3e jour, et 2 + 3 = 5.'],
      ['Dans une course, tu doubles le deuxième. Quelle est ta place ?', 'Deuxième', ['Premier', 'Troisième', 'Dernier'], 'Tu prends sa place.']
    ]
  },

  // Séries de questions du duel : les deux équipes d'un duel ont la même série, jamais une série déjà eue.
  // Avec 3 duels au plus, 8 séries suffisent. [question, bonne réponse, mauvaises réponses]
  DUELS: [
    { nom: 'A', questions: [
      ['Sur un bateau, que veut dire « bâbord » ?', 'La gauche, en regardant vers l’avant', ['La droite, en regardant vers l’avant', 'L’avant du bateau', 'L’arrière du bateau']],
      ['Qui atteint l’Amérique en 1492 avec trois navires ?', 'Christophe Colomb', ['Magellan', 'Vasco de Gama', 'Jacques Cartier']],
      ['Quel est le plus grand océan du monde ?', 'Le Pacifique', ['L’Atlantique', 'L’océan Indien', 'L’Arctique']],
      ['Quel appareil mesure la profondeur grâce à des ultrasons ?', 'Le sonar', ['Le radar', 'Le sextant', 'Le baromètre']]
    ] },
    { nom: 'B', questions: [
      ['Comment s’appelle l’avant d’un bateau ?', 'La proue', ['La poupe', 'La quille', 'La cale']],
      ['Quel navigateur dirige au départ l’expédition du premier tour du monde, en 1519 ?', 'Magellan', ['Christophe Colomb', 'James Cook', 'Marco Polo']],
      ['Quel canal relie l’Atlantique au Pacifique ?', 'Panama', ['Suez', 'Corinthe', 'Le canal du Midi']],
      ['Dans quel pays la boussole a-t-elle été inventée ?', 'En Chine', ['En Italie', 'En Égypte', 'En Espagne']]
    ] },
    { nom: 'C', questions: [
      ['Que mesure-t-on en nœuds ?', 'La vitesse', ['La profondeur', 'La longueur des cordes', 'La force des vagues']],
      ['Quelle région Jacques Cartier explore-t-il en 1534 ?', 'Le Canada', ['Le Brésil', 'L’Inde', 'L’Australie']],
      ['Quel canal relie la Méditerranée à la mer Rouge ?', 'Suez', ['Panama', 'Corinthe', 'Kiel']],
      ['Quelle étoile indiquait le Nord aux marins ?', 'L’étoile polaire', ['Sirius', 'Bételgeuse', 'L’étoile du berger']]
    ] },
    { nom: 'D', questions: [
      ['Comment s’appelle le drapeau à tête de mort des pirates ?', 'Le Jolly Roger', ['Le Black Pearl', 'Le Barbe Noire', 'Le Corsaire']],
      ['Où Vasco de Gama arrive-t-il en 1498, après avoir contourné l’Afrique ?', 'En Inde', ['Au Brésil', 'Au Japon', 'En Australie']],
      ['D’où part le Vendée Globe ?', 'Des Sables-d’Olonne', ['De Saint-Malo', 'De Brest', 'De Marseille']],
      ['Comment écrit-on SOS en morse ?', '· · ·  — — —  · · ·', ['— — —  · · ·  — — —', '· —  · —  · —', '· · ·  · · ·  · · ·']]
    ] },
    { nom: 'E', questions: [
      ['Comment s’appelle l’arrière d’un bateau ?', 'La poupe', ['La proue', 'Le mât', 'La quille']],
      ['Quel instrument mesure la hauteur du Soleil ou des étoiles pour se repérer en mer ?', 'Le sextant', ['Le sonar', 'Le gouvernail', 'Le baromètre']],
      ['Quelle mer borde Marseille ?', 'La Méditerranée', ['La Manche', 'La mer du Nord', 'La mer Baltique']],
      ['Que veut dire « tribord » ?', 'La droite, en regardant vers l’avant', ['La gauche, en regardant vers l’avant', 'L’arrière du bateau', 'Le haut du mât']]
    ] },
    { nom: 'F', questions: [
      ['Comment appelle-t-on la montée et la descente de la mer, deux fois par jour ?', 'La marée', ['La houle', 'Le courant', 'L’écume']],
      ['Quel astre est la principale cause des marées ?', 'La Lune', ['Le Soleil', 'Mars', 'L’étoile polaire']],
      ['Quelle ligne imaginaire sépare la Terre en hémisphère Nord et hémisphère Sud ?', 'L’équateur', ['Le méridien de Greenwich', 'Le tropique du Cancer', 'Le cercle polaire']],
      ['Quel paquebot a coulé en 1912 après avoir heurté un iceberg ?', 'Le Titanic', ['Le Nautilus', 'Le Queen Mary', 'Le Black Pearl']]
    ] },
    { nom: 'G', questions: [
      ['Qu’est-ce qui oriente l’aiguille d’une boussole ?', 'Le champ magnétique de la Terre', ['La Lune', 'Le vent', 'La lumière du Soleil']],
      ['Comment s’appelle la partie sous la coque qui empêche un voilier de chavirer ?', 'La quille', ['Le mât', 'La voile', 'Le pont']],
      ['Quel océan sépare l’Europe de l’Amérique ?', 'L’Atlantique', ['Le Pacifique', 'L’océan Indien', 'L’Arctique']],
      ['Quel écrivain a imaginé le Nautilus du capitaine Nemo ?', 'Jules Verne', ['Victor Hugo', 'Alexandre Dumas', 'Hergé']]
    ] },
    { nom: 'H', questions: [
      ['Que fait-on en jetant l’ancre ?', 'On immobilise le bateau', ['On accélère', 'On change de cap', 'On hisse la voile']],
      ['Quel est le plus grand animal du monde ?', 'La baleine bleue', ['Le requin blanc', 'Le cachalot', 'L’orque']],
      ['Quel détroit sépare la France de l’Angleterre ?', 'Le pas de Calais', ['Gibraltar', 'Le Bosphore', 'Le détroit de Magellan']],
      ['À quoi sert un phare ?', 'À guider les bateaux la nuit', ['À éclairer la plage', 'À mesurer les vagues', 'À chauffer le port']]
    ] }
  ]
};
