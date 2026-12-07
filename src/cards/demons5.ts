// DÉMONS — extension « 5 » (50 cartes à débloquer dans les packs). Même barème que src/cards/demons.ts.
// Thèmes : la bureaucratie infernale (guichets, huissiers, contrôles fiscaux : défausse adverse, pioche, renvoi en main),
// les damnés qui aiment avoir mal (plus fort quand ton Cœur est bas), le grand feu d'artifice des diablotins
// (explosions à la mort, diablotins en gerbe), et les bêtes de minuit qui grandissent la Nuit.

import { atk, builder, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_DEMONS5: Record<string, string> = {
    de_tamponneur: 'Rubber-Stamp Imp',
    de_damne: 'Little Damned Soul',
    de_ver_braise: 'Ember Worm',
    de_stagiaire: 'Warlock Intern',
    de_ramoneur: 'Chimney-Sweep Imp',
    de_s_coup_tampon: 'Stamp of Rejection',
    de_s_formulaire: 'Form B-666',
    de_guichetier: 'Hell Clerk',
    de_huissier: 'Infernal Bailiff',
    de_feu_joie: 'Bonfire Imp',
    de_masochiste: 'Masochist Demon',
    de_chaton: 'Hell Kitten',
    de_comptable: 'Infernal Accountant',
    de_tisonnier: 'Poker Imp',
    de_crapaud: 'Brimstone Toad',
    de_s_paperasse: 'Red Tape',
    de_s_coup_sang: 'Blood Rush',
    de_greffier: 'Court Clerk of Hell',
    de_flagellant: 'Damned Flagellant',
    de_meche_courte: 'Short-Fuse Imp',
    de_salamandre: 'Midnight Salamander',
    de_receveur: 'Soul Receiver',
    de_hypnotiseur: 'Infernal Hypnotist',
    de_pompier: 'Arsonist Fireman',
    de_s_controle: 'Infernal Tax Audit',
    de_s_feu_artifice: 'Fireworks',
    de_impots: 'Tax Demon',
    de_martyr: 'Ardent Martyr',
    de_rotisseur: 'Hell Roaster',
    de_chimere: 'Cinder Chimera',
    de_avocate: "The Devil's Advocate",
    de_forgeron: 'Hell Blacksmith',
    de_belial: 'Belial, Grand Pen-Pusher',
    de_s_bouquet: 'Grand Finale',
    de_s_expulsion: 'Eviction Notice',
    de_drh: 'Director of Inhuman Resources',
    de_forcene: 'Abyssal Madman',
    de_hydre: 'Magma Hydra',
    de_maitre_artificier: 'Master Pyrotechnist',
    de_contremaitre: 'Forge Foreman',
    de_belzebuth: 'Beelzebub, Lord of the Flies',
    de_s_liquidation: 'Clearance Sale',
    de_colosse_cendres: 'Cinder Colossus',
    de_mangeur: 'Contract Eater',
    de_pazuzu: 'Pazuzu, Midnight Wind',
    de_abaddon: 'Abaddon, Lord of Fireworks',
    de_s_faillite: 'Infernal Bankruptcy',
    de_behemoth: 'Brimstone Behemoth',
    de_moloch: 'Moloch, the Hungry Furnace',
    de_satanas: 'Satanas, the Grand Director',
};
Object.assign(NAMES_EN, NAMES_EN_DEMONS5);

const { creature: c, spell: s, sid } = builder('demons');

export const DEMONS5 = [
    // ----- 1 -----
    // le tamponneur meurt en tamponnant « REFUSÉ » sur une carte adverse
    c('tamponneur', 'Diablotin tamponneur', 1, 0, 1, { tags: ['diablotin'], onDeath: [{ t: 'discardEnemy', n: 1 }] }),
    c('damne', 'Petit damné', 1, 1, 2, { tags: ['demon'], scaling: [atk(1, { c: 'heartLE', n: 6 })] }),
    c('ver_braise', 'Ver de braise', 1, 1, 1, { tags: ['bete'], grow: [grow('hp', 1, 'night')] }),
    c('stagiaire', 'Démoniste stagiaire', 1, 1, 1, { tags: ['demoniste'], scaling: [atk(1, { c: 'back' })] }),
    // un coup de suie dans les yeux : l'ennemi ciblé pique du nez
    c('ramoneur', 'Diablotin ramoneur', 1, 1, 1, { tags: ['diablotin'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('coup_tampon', 'Coup de tampon', 1, 'enemy', [
        { t: 'hitTarget', n: 1 },
        { t: 'weakenTarget', atk: 1 },
    ]),
    s('formulaire', 'Formulaire B-666', 1, 'none', [{ t: 'discardEnemy', n: 1 }]),

    // ----- 2 -----
    c('guichetier', 'Guichetier des enfers', 2, 1, 3, { tags: ['demon'], kw: ['rempart'] }),
    c('huissier', 'Huissier infernal', 2, 1, 2, { tags: ['demon'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('feu_joie', 'Diablotin feu-de-joie', 2, 1, 1, { tags: ['diablotin'], onDeath: [{ t: 'hurtHeart', n: 1 }] }),
    c('masochiste', 'Démon masochiste', 2, 2, 2, { tags: ['demon'], scaling: [atk(1, { c: 'heartLE', n: 5 })] }),
    c('chaton', 'Chaton des enfers', 2, 2, 2, { tags: ['bete'], scaling: [atk(1, { c: 'night' })] }),
    c('comptable', 'Comptable des enfers', 2, 1, 2, { tags: ['demoniste'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('tisonnier', 'Diablotin tisonnier', 2, 2, 2, { tags: ['diablotin'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('crapaud', 'Crapaud de soufre', 2, 1, 2, { tags: ['bete'], kw: ['venin'] }),
    // noyé sous les formulaires, l'ennemi s'endort ; une carte de sa main part au broyeur
    s('paperasse', 'Paperasse infernale', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'discardEnemy', n: 1 }]),
    s('coup_sang', 'Coup de sang', 2, 'ally', [{ t: 'buffTarget', atk: 3, hp: 1 }]),

    // ----- 3 -----
    c('greffier', 'Greffier des enfers', 3, 2, 3, { tags: ['demoniste'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('flagellant', 'Damné flagellant', 3, 2, 3, { tags: ['demon'], scaling: [atk(2, { c: 'heartLE', n: 5 })] }),
    c('meche_courte', 'Diablotin à mèche courte', 3, 3, 3, { tags: ['diablotin'], onDeath: [{ t: 'hitEnemy', n: 2 }] }),
    c('salamandre', 'Salamandre de minuit', 3, 2, 2, {
        tags: ['bete'],
        grow: [grow('atk', 1, 'night'), grow('hp', 1, 'night')],
    }),
    c('receveur', 'Receveur des âmes', 3, 2, 2, { tags: ['demon'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('hypnotiseur', 'Hypnotiseur infernal', 3, 2, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'hitEnemy', n: 1 }],
    }),
    c('pompier', 'Pompier pyromane', 3, 3, 2, { tags: ['demon'], kw: ['armure'] }),
    s('controle', 'Contrôle fiscal infernal', 3, 'none', [{ t: 'discardEnemy', n: 2 }]),
    s('feu_artifice', "Feu d'artifice", 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hitEnemy', n: 3 },
    ]),

    // ----- 4 -----
    c('impots', 'Démon des impôts', 4, 3, 4, { tags: ['demon'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('martyr', 'Martyr ardent', 4, 3, 3, {
        tags: ['demon'],
        kw: ['rempart'],
        scaling: [atk(1, { c: 'heartLE', n: 5 })],
    }),
    c('rotisseur', 'Rôtisseur des enfers', 4, 4, 4, { tags: ['demon'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('chimere', 'Chimère de cendre', 4, 5, 6, { tags: ['bete'], grow: [grow('atk', 1, 'night')], sleeps: 'day' }),
    // « Objection ! » : l'avocate fait acquitter ta dernière créature morte (retour en main)
    c('avocate', 'Avocate du diable', 4, 3, 4, { tags: ['demon'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('forgeron', 'Forgeron des enfers', 4, 3, 3, { tags: ['demon'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] }),
    c('belial', 'Bélial, Grand Gratte-papier', 4, 3, 4, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    s('bouquet', 'Bouquet final', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'summon', id: sid('diablotin'), n: 2 },
    ]),
    s('expulsion', "Avis d'expulsion", 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),

    // ----- 5 -----
    // le DRH « libère » le plus gros ennemi de ses fonctions
    c('drh', 'Directeur des ressources inhumaines', 5, 4, 4, { tags: ['demon'], onPlay: [{ t: 'bounceEnemy' }] }),
    c('forcene', 'Forcené des abîmes', 5, 5, 4, {
        tags: ['demon'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'heartLE', n: 5 })],
    }),
    c('hydre', 'Hydre de magma', 5, 4, 6, { tags: ['bete'], kw: ['rempart'] }),
    c('maitre_artificier', 'Maître artificier', 5, 2, 4, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'summon', id: sid('diablotin'), n: 2 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('contremaitre', 'Contremaître des forges', 5, 4, 5, {
        tags: ['demon'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('belzebuth', 'Belzébuth, Seigneur des mouches', 5, 4, 4, {
        tags: ['demon'],
        onPlay: [{ t: 'poisonAllEnemies' }],
    }),
    s('liquidation', 'Liquidation totale', 5, 'none', [
        { t: 'discardEnemy', n: 1 },
        { t: 'hitAllEnemies', n: 1 },
        { t: 'draw', n: 2 },
    ]),

    // ----- 6 -----
    c('colosse_cendres', 'Colosse de cendres', 6, 6, 7, { tags: ['demon'], kw: ['rempart'] }),
    c('mangeur', 'Mangeur de contrats', 6, 5, 6, { tags: ['demon'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('pazuzu', 'Pazuzu, Vent de minuit', 6, 4, 5, {
        tags: ['demon'],
        grow: [grow('atk', 1, 'night')],
        onPlay: [{ t: 'sleepAllEnemies' }],
    }),
    c('abaddon', "Abaddon, Maître des feux d'artifice", 6, 4, 5, {
        tags: ['demon'],
        onPlay: [
            { t: 'summon', id: sid('diablotin'), n: 2 },
            { t: 'hitAllEnemies', n: 1 },
        ],
    }),
    s('faillite', 'Faillite infernale', 6, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'discardEnemy', n: 2 },
    ]),

    // ----- 7 -----
    c('behemoth', 'Béhémoth de soufre', 6, 6, 6, { tags: ['bete'], kw: ['rempart'] }),
    c('moloch', 'Moloch, le Brasier affamé', 6, 6, 5, {
        tags: ['demon'],
        kw: ['perforant'],
        scaling: [atk(2, { c: 'heartLE', n: 6 })],
    }),
    // le Grand Directeur licencie : l'adversaire jette deux cartes de sa main
    c('satanas', 'Satanas, le Grand Directeur', 6, 5, 5, {
        tags: ['demon'],
        kw: ['rempart'],
        onPlay: [{ t: 'discardEnemy', n: 2 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_DEMONS5: Record<string, 'rare' | 'legendaire'> = {
    de_ramoneur: 'rare',
    de_huissier: 'rare',
    de_feu_joie: 'rare',
    de_s_paperasse: 'rare',
    de_salamandre: 'rare',
    de_receveur: 'rare',
    de_s_controle: 'rare',
    de_chimere: 'rare',
    de_avocate: 'rare',
    de_s_bouquet: 'rare',
    de_s_expulsion: 'rare',
    de_drh: 'rare',
    de_maitre_artificier: 'rare',
    de_s_liquidation: 'rare',
    de_s_faillite: 'rare',
    de_belial: 'legendaire',
    de_belzebuth: 'legendaire',
    de_pazuzu: 'legendaire',
    de_abaddon: 'legendaire',
    de_moloch: 'legendaire',
    de_satanas: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_DEMONS5 = new Set<string>(['de_pazuzu', 'de_abaddon', 'de_moloch', 'de_satanas']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_DEMONS5 = new Set<string>(['de_moloch', 'de_satanas']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_DEMONS5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    de_stagiaire: ['atk', 1, 'night'], // révise ses incantations à la bougie
    de_guichetier: ['hp', 1, 'day'], // guichet ouvert aux heures de bureau, il tient bon
    de_tisonnier: ['atk', 1, 'night'], // ses braises rougeoient mieux dans le noir
    de_pompier: ['atk', 1, 'night'], // les incendies de nuit, c'est sa spécialité
    de_rotisseur: ['hp', 1, 'day'], // coup de feu du service de midi
    de_hydre: ['hp', 1, 'night'], // la lave refroidit et durcit sa peau la nuit
    de_colosse_cendres: ['atk', -1, 'day'], // le soleil fait pâlir ses braises
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_DEMONS5: [string, string][] = [
    [
        'de_tamponneur',
        "Diablotin tamponneur : petit diablotin rouge derrière un bureau minuscule qui abat un énorme tampon « REFUSÉ » sur une carte, l'encre rouge gicle partout, langue tirée de concentration.",
    ],
    [
        'de_damne',
        'Petit damné : petit démon gris tout chétif avec un pansement sur la corne, qui serre les poings et devient tout rouge de colère, une goutte de sueur sur le front.',
    ],
    [
        'de_ver_braise',
        "Ver de braise : gros ver luisant fait de charbon incandescent qui sort d'un tas de cendres sous la lune, bâille comme au réveil, une petite fumée sur la tête.",
    ],
    [
        'de_stagiaire',
        "Démoniste stagiaire : jeune démoniste encapuchonné avec un badge « STAGIAIRE », qui lit un grimoire à l'envers, une boule de feu ratée lui fume entre les mains.",
    ],
    [
        'de_ramoneur',
        "Diablotin ramoneur : diablotin noir de suie avec un chapeau haut-de-forme et un hérisson de ramoneur, qui souffle un nuage de suie au visage d'un chevalier qui bâille.",
    ],
    [
        'de_s_coup_tampon',
        "Coup de tampon (sort) : tampon géant marqué « REFUSÉ » qui s'écrase sur le casque d'un soldat, son épée plie sous le choc, étoiles autour de sa tête.",
    ],
    [
        'de_s_formulaire',
        "Formulaire B-666 (sort) : parchemin interminable couvert de petites cases qui se déroule jusqu'à terre, une carte ennemie déchiquetée dans un broyeur à papier qui fume.",
    ],
    [
        'de_guichetier',
        "Guichetier des enfers : démon blasé derrière un guichet en fer avec un panneau « FERMÉ », menton dans la main, une longue file d'âmes qui attendent en soupirant.",
    ],
    [
        'de_huissier',
        'Huissier infernal : démon maigre en costume noir et chapeau melon qui colle une étiquette « SAISI » sur une carte, sourire pincé, mallette à la main.',
    ],
    [
        'de_feu_joie',
        'Diablotin feu-de-joie : diablotin bras ouverts assis sur un tas de bûches, une mèche allumée sur la tête, qui sourit béatement en attendant le grand boum.',
    ],
    [
        'de_masochiste',
        "Démon masochiste : démon rose qui se donne des coups de marteau sur l'orteil avec un grand sourire ravi, des petits cœurs qui flottent autour de lui.",
    ],
    [
        'de_chaton',
        'Chaton des enfers : petit chat noir aux cornes minuscules et à la queue fourchue, qui fait le gros dos sous la lune, yeux rouges brillants et poils qui fument.',
    ],
    [
        'de_comptable',
        'Comptable des enfers : démoniste à lunettes et visière verte qui tape sur un boulier en os à toute vitesse, une pile de registres en flammes à côté de lui.',
    ],
    [
        'de_tisonnier',
        "Diablotin tisonnier : diablotin qui pique avec un tisonnier rougi le derrière d'un ennemi qui sursaute, une gerbe d'étincelles s'envole, il ricane.",
    ],
    [
        'de_crapaud',
        'Crapaud de soufre : gros crapaud jaune couvert de pustules fumantes, assis sur un caillou, qui tire une langue verte dégoulinante de poison.',
    ],
    [
        'de_s_paperasse',
        'Paperasse infernale (sort) : un guerrier ennemi enseveli sous une montagne de formulaires, seule sa main dépasse, un oreiller tamponné posé sur le dessus, il ronfle.',
    ],
    [
        'de_s_coup_sang',
        "Coup de sang (sort) : démon dont le visage devient écarlate, de la vapeur qui lui sort des oreilles comme une cocotte-minute, muscles qui gonflent d'un coup.",
    ],
    [
        'de_greffier',
        "Greffier des enfers : démoniste voûté à la plume d'oie enflammée qui note tout dans un énorme registre, une carte ennemie prend feu au moment où il raye son nom.",
    ],
    [
        'de_flagellant',
        "Damné flagellant : démon décharné en pagne qui se fouette le dos avec un martinet de flammes, l'air extatique, auréole de braises au-dessus des cornes.",
    ],
    [
        'de_meche_courte',
        "Diablotin à mèche courte : diablotin tout rond comme une bombe, mèche allumée qui grésille sur sa tête, qui court vers l'ennemi les yeux exorbités.",
    ],
    [
        'de_salamandre',
        "Salamandre de minuit : salamandre noire aux taches de lave qui grossit à vue d'œil sous la pleine lune, sa peau craque et laisse voir le feu dessous.",
    ],
    [
        'de_receveur',
        'Receveur des âmes : démon en uniforme de receveur des postes qui tend la main par un guichet, un cœur de pierre fissuré lui glisse un tribut en tremblant.',
    ],
    [
        'de_hypnotiseur',
        'Hypnotiseur infernal : démoniste à moustache en croc qui balance une montre à gousset enflammée devant un orc aux yeux en spirale, qui se pique le doigt dessus.',
    ],
    [
        'de_pompier',
        "Pompier pyromane : démon en casque de pompier et veste ignifugée qui arrose une maison avec une lance d'où sort de la lave, air très fier de son travail.",
    ],
    [
        'de_s_controle',
        "Contrôle fiscal infernal (sort) : deux démons en costume gris qui vident les poches d'un chevalier la tête en bas, des cartes qui tombent et brûlent dans une corbeille.",
    ],
    [
        'de_s_feu_artifice',
        "Feu d'artifice (sort) : gerbes de fusées rouges et dorées qui explosent au-dessus d'une armée ennemie, une grosse fusée qui tombe pile sur la tête du chef.",
    ],
    [
        'de_impots',
        "Démon des impôts : gros démon en gilet et monocle qui pèse une carte sur une balance en or, l'adversaire en pleurs qui lui tend sa main à vider.",
    ],
    [
        'de_martyr',
        'Martyr ardent : démon couvert de bandages qui brûlent, planté devant ses alliés bras écartés, qui crie « encore ! » quand les flèches le touchent.',
    ],
    [
        'de_rotisseur',
        "Rôtisseur des enfers : démon ventru en tablier qui fait tourner une broche géante au-dessus d'un feu de lave, des saucisses explosent en éclaboussant les ennemis.",
    ],
    [
        'de_chimere',
        'Chimère de cendre : chimère grise à tête de lion, de bouc et de serpent qui dort roulée en boule au soleil, une seule tête entrouvre un œil rouge.',
    ],
    [
        'de_avocate',
        "Avocate du diable : démone élégante en robe noire et rabat blanc, cornes vernies, qui pointe du doigt en criant « Objection ! », un petit démon libéré sort d'une cage derrière elle.",
    ],
    [
        'de_forgeron',
        'Forgeron des enfers : démon musclé au tablier de cuir qui martèle une armure rougeoyante sur une enclume de lave, deux diablotins tiennent le soufflet.',
    ],
    [
        'de_belial',
        'Bélial, Grand Gratte-papier : démoniste légendaire à six bras, lunettes sur le bout du nez, qui tamponne, signe et classe des parchemins en même temps, assis sur une tour de dossiers.',
    ],
    [
        'de_s_bouquet',
        'Bouquet final (sort) : énorme fusée qui explose en gerbe géante au-dessus du champ de bataille, deux diablotins en descendent en parachute en riant.',
    ],
    [
        'de_s_expulsion',
        "Avis d'expulsion (sort) : avis officiel cloué sur une porte, une nuée de petites créatures ennemies jetées dehors avec leurs valises par une grande botte rouge.",
    ],
    [
        'de_drh',
        'Directeur des ressources inhumaines : démon en costume trois-pièces derrière un bureau, qui tend une boîte en carton à un géant ennemi tout penaud avec un sourire glacial.',
    ],
    [
        'de_forcene',
        'Forcené des abîmes : démon couvert de cicatrices qui charge en hurlant, une flèche plantée dans chaque corne, de la bave de lave qui lui coule des crocs.',
    ],
    [
        'de_hydre',
        "Hydre de magma : hydre à trois têtes faites de roche et de lave, couchée en travers d'un pont, une tête qui bâille, une qui grogne, une qui mâchonne une lance.",
    ],
    [
        'de_maitre_artificier',
        "Maître artificier : vieux démoniste à barbe roussie, lunettes de protection, qui allume une batterie de fusées d'où jaillissent deux diablotins casqués.",
    ],
    [
        'de_contremaitre',
        'Contremaître des forges : grand démon en casque de chantier entre les cornes qui hurle dans un porte-voix, des diablotins ouvriers qui accélèrent la cadence.',
    ],
    [
        'de_belzebuth',
        "Belzébuth, Seigneur des mouches : démon ventru légendaire à tête de mouche géante et couronne rouillée, assis sur un trône de détritus, nuée de mouches vertes qui fond sur l'ennemi.",
    ],
    [
        'de_s_liquidation',
        "Liquidation totale (sort) : étal de foire infernal couvert d'affiches « TOUT DOIT BRÛLER », un démon vendeur qui jette des cartes enflammées dans la foule ennemie.",
    ],
    [
        'de_colosse_cendres',
        "Colosse de cendres : géant fait de cendres grises et de braises qui se tient en rempart, une moitié du corps qui s'effrite au vent, regard fatigué mais têtu.",
    ],
    [
        'de_mangeur',
        'Mangeur de contrats : gros démon à la bouche immense qui avale des parchemins comme des spaghettis, un petit bout de contrat signé qui dépasse encore de ses lèvres.',
    ],
    [
        'de_pazuzu',
        "Pazuzu, Vent de minuit : dans la moitié haute, un démon légendaire à quatre ailes immenses et tête de lion cornue qui plane devant une lune énorme, soufflant un vent violet étoilé ; en bas, une plaine nocturne où toute une armée ennemie s'endort en ronflant, tentes arrachées qui s'envolent.",
    ],
    [
        'de_abaddon',
        "Abaddon, Maître des feux d'artifice : dans la moitié haute, un démon légendaire en redingote rouge à épaulettes dorées, bras levés comme un chef d'orchestre, au milieu de fusées qui explosent en gerbes géantes et de diablotins qui tombent du ciel en riant ; en bas, une ville fortifiée ennemie illuminée de feu, soldats qui courent sous la pluie d'étincelles.",
    ],
    [
        'de_s_faillite',
        "Faillite infernale (sort) : coffre-fort qui explose en plein champ de bataille, pièces en fusion et cartes enflammées qui pleuvent sur les ennemis qui s'enfuient.",
    ],
    [
        'de_behemoth',
        "Béhémoth de soufre : bête colossale jaune et noire comme un hippopotame cornu, qui avance au milieu d'un nuage de soufre, un diablotin minuscule assis sur sa tête.",
    ],
    [
        'de_moloch',
        'Moloch, le Brasier affamé : démon titanesque à tête de taureau, debout de face, cornes immenses, le ventre ouvert comme une fournaise rougeoyante, poings serrés, naseaux qui crachent de la fumée, regard affamé.',
    ],
    [
        'de_satanas',
        "Satanas, le Grand Directeur : démon majestueux en costume noir et longue cape rouge, cornes en couronne, debout de trois quarts, une plume enflammée à la main et un long contrat déroulé qui traîne jusqu'au sol, sourire en coin, menton levé.",
    ],
];
