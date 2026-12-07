// NAINS — extension « 4 » (47 cartes à collectionner). Même barème que src/cards/nains.ts.
// Nouvelles mécaniques : geysers de vapeur, explosions de poudre et trappes de mine qui renvoient
// l'ennemi en main ; contrôleur des impôts qui fait défausser l'adversaire.

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_NAINS4: Record<string, string> = {
    na_tete_dure: 'Hardhead',
    na_souffle_forge: 'Bellows Boy',
    na_tireur_dimanche: 'Sunday Shooter',
    na_golemet: 'Pebble Golem',
    na_s_etincelle: 'Anvil Spark',
    na_mineur_minuit: 'Midnight Miner',
    na_porteur_tonnelet: 'Keg Carrier',
    na_guetteuse: 'Battlement Lookout',
    na_barbe_tressee: 'Braidbeard',
    na_golem_cuivre: 'Copper Golem',
    na_controleur: 'Dwarven Tax Collector',
    na_orpailleuse: 'Gold Panner',
    na_s_geyser: 'Steam Geyser',
    na_s_lampe_grisou: 'Firedamp Lamp',
    na_s_forge_volee: 'Quick Forging',
    na_sentinelle: 'Crossbow Sentry',
    na_golem_tonneau: 'Barrel Golem',
    na_graveur: 'Rune Carver',
    na_artificiere: 'Blast Engineer',
    na_ferronnier: 'Midnight Ironworker',
    na_canon_vapeur: 'Steam Cannon',
    na_golemiste: 'Little Golemist',
    na_pinte: 'Father Pint, Innkeeper',
    na_s_wagonnet: 'Runaway Minecart',
    na_s_futaille: 'Spare Cask',
    na_s_coffre: 'Clan Coffer',
    na_barbe_grise: 'Greybeard',
    na_arb_remparts: 'Rampart Crossbowman',
    na_pont_levis: 'Living Drawbridge',
    na_runiste_tonnerre: 'Thunder Runesmith',
    na_forge_ambulante: 'Walking Forge',
    na_tavernier: 'Midnight Tavernkeeper',
    na_dynamiteur: 'Dynamiter',
    na_ottilie: 'Ottmar, Crossbow King',
    na_s_barrage: 'Barrage Fire',
    na_s_cor: 'Clan Horn',
    na_golem_charbon: 'Coal Golem',
    na_canon_double: 'Double Cannon',
    na_wagon: 'Armored Wagon',
    na_gorm: 'Gorm, Master of Trapdoors',
    na_brokk: 'Brokk Copperbeard',
    na_gondebald: 'Gondebald, Grand Goldsmith',
    na_s_coulee: 'Molten Pour',
    na_forteresse: 'The Walking Fortress',
    na_valda: 'Valdor, King of the Deep',
    na_grand_foreur: 'The Great Drill',
    na_ragnhild: 'Ragnard Goldbeard',
};
Object.assign(NAMES_EN, NAMES_EN_NAINS4);

const { creature: c, spell: s, sid } = builder('nains');

export const NAINS4 = [
    // ----- 1 -----
    c('tete_dure', 'Tête-dure', 1, 1, 1, { tags: ['nain'], kw: ['armure'] }),
    c('souffle_forge', 'Gamin du soufflet', 1, 1, 1, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('tireur_dimanche', 'Tireur du dimanche', 1, 2, 1, { tags: ['arbaletrier'] }),
    c('golemet', 'Caillou-golem', 1, 0, 2, { tags: ['golem'], kw: ['rempart'] }),
    c('mineur_minuit', 'Mineur de minuit', 1, 1, 1, { tags: ['mineur'], grow: [grow('atk', 1, 'night')] }),
    s('etincelle', 'Étincelle d’enclume', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),

    // ----- 2 -----
    c('porteur_tonnelet', 'Porteur de tonnelet', 2, 1, 2, {
        tags: ['nain'],
        onPlay: [{ t: 'summon', id: sid('tonnelet'), n: 1 }],
    }),
    c('guetteuse', 'Guetteur de créneau', 2, 2, 2, { tags: ['arbaletrier'], scaling: [atk(1, { c: 'night' })] }),
    c('barbe_tressee', 'Barbe-Tressée', 2, 1, 3, { tags: ['nain'], kw: ['rempart'] }),
    c('golem_cuivre', 'Golem de cuivre', 2, 2, 2, { tags: ['golem'], grow: [grow('hp', 1, 'day')] }),
    c('controleur', 'Contrôleur des impôts nain', 2, 1, 2, { tags: ['nain'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('orpailleuse', 'Orpailleur', 2, 0, 1, {
        tags: ['mineur'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    s('geyser', 'Geyser de vapeur', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('lampe_grisou', 'Lampe à grisou', 2, 'enemy', [{ t: 'poisonTarget' }]),
    s('forge_volee', 'Forge à la volée', 2, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }]),

    // ----- 3 -----
    c('sentinelle', 'Sentinelle à l’arbalète', 3, 2, 3, { tags: ['arbaletrier'], scaling: [atk(1, { c: 'day' })] }),
    c('golem_tonneau', 'Golem-tonneau', 3, 1, 3, {
        tags: ['golem'],
        kw: ['rempart'],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    c('graveur', 'Graveur de runes', 3, 2, 2, {
        tags: ['runiste'],
        onPlay: [
            { t: 'buffAdjacent', atk: 0, hp: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('artificiere', 'Artificier du souffle', 3, 2, 2, { tags: ['artilleur'], onPlay: [{ t: 'bounceEnemy' }] }),
    c('ferronnier', 'Ferronnier de minuit', 3, 2, 3, { tags: ['forgeron'], grow: [grow('atk', 1, 'night')] }),
    c('canon_vapeur', 'Canon à vapeur', 3, 3, 2, {
        tags: ['artilleur'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('golemiste', 'Petit golémiste', 3, 0, 1, {
        tags: ['forgeron'],
        onPlay: [{ t: 'summon', id: sid('golem'), n: 1 }],
    }),
    c('pinte', 'Père Pinte, l’aubergiste', 3, 2, 4, {
        tags: ['nain'],
        onPlay: [{ t: 'healHeart', n: 1 }, { t: 'sleepEnemy' }],
    }),
    s('wagonnet', 'Wagonnet fou', 3, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('futaille', 'Futaille de réserve', 3, 'none', [{ t: 'healHeart', n: 2 }]),
    s('coffre', 'Coffre du clan', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 4 -----
    c('barbe_grise', 'Barbe-Grise', 4, 4, 4, { tags: ['nain'], scaling: [hp(1, { c: 'front' })] }),
    c('arb_remparts', 'Arbalétrier des remparts', 4, 3, 3, {
        tags: ['arbaletrier'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('pont_levis', 'Pont-levis vivant', 4, 2, 6, { tags: ['golem'], kw: ['rempart'] }),
    c('runiste_tonnerre', 'Runiste du tonnerre', 4, 2, 3, { tags: ['runiste'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('forge_ambulante', 'Forge ambulante', 4, 2, 4, {
        tags: ['golem'],
        grow: [grow('atk', 1, 'day')],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('tavernier', 'Tavernier de minuit', 4, 2, 3, {
        tags: ['nain'],
        grow: [grow('hp', 1, 'night')],
        onPlay: [{ t: 'healHeart', n: 1 }],
    }),
    c('dynamiteur', 'Dynamiteur', 4, 3, 4, { tags: ['artilleur'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('ottilie', 'Ottmar, Roi des arbalètes', 4, 3, 4, {
        tags: ['arbaletrier'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    s('barrage', 'Tir de barrage', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hitEnemy', n: 2 },
    ]),
    s('cor', 'Cor du clan', 4, 'none', [
        { t: 'summon', id: sid('golem'), n: 1 },
        { t: 'summon', id: sid('apprenti'), n: 1 },
    ]),

    // ----- 5 -----
    c('golem_charbon', 'Golem à charbon', 5, 4, 5, { tags: ['golem'], grow: [grow('atk', 1, 'day')] }),
    c('canon_double', 'Double canon', 5, 4, 4, {
        tags: ['artilleur'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('wagon', 'Wagon blindé', 5, 3, 5, { tags: ['mineur'], kw: ['armure', 'raid'] }),
    c('gorm', 'Gorm, maître des trappes', 5, 3, 4, {
        tags: ['mineur'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
    }),
    c('brokk', 'Brokk Barbe-de-Cuivre', 5, 4, 5, {
        tags: ['forgeron'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    c('gondebald', 'Gondebald, le Grand Orfèvre', 5, 4, 4, {
        tags: ['forgeron'],
        kw: ['armure'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 0 },
            { t: 'draw', n: 1 },
        ],
    }),
    s('coulee', 'Coulée de métal', 5, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('forteresse', 'La Forteresse ambulante', 6, 4, 7, {
        tags: ['golem'],
        kw: ['rempart', 'armure'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('valda', 'Valdor, Roi des Profondeurs', 6, 4, 5, {
        tags: ['mineur'],
        grow: [grow('atk', 1, 'night')],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('grand_foreur', 'Le Grand Foreur', 6, 5, 6, { tags: ['golem'], kw: ['armure'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('ragnhild', 'Ragnard Barbe-d’Or', 6, 5, 5, {
        tags: ['nain'],
        kw: ['armure'],
        onPlay: [
            { t: 'buffAllies', atk: 0, hp: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_NAINS4: Record<string, 'rare' | 'legendaire'> = {
    na_mineur_minuit: 'rare',
    na_controleur: 'rare',
    na_orpailleuse: 'rare',
    na_s_forge_volee: 'rare',
    na_artificiere: 'rare',
    na_ferronnier: 'rare',
    na_canon_vapeur: 'rare',
    na_golemiste: 'rare',
    na_s_coffre: 'rare',
    na_runiste_tonnerre: 'rare',
    na_forge_ambulante: 'rare',
    na_tavernier: 'rare',
    na_dynamiteur: 'rare',
    na_s_cor: 'rare',
    na_canon_double: 'rare',
    na_s_coulee: 'rare',
    na_pinte: 'legendaire',
    na_ottilie: 'legendaire',
    na_gorm: 'legendaire',
    na_brokk: 'legendaire',
    na_grand_foreur: 'legendaire',
    na_forteresse: 'legendaire',
    na_valda: 'legendaire',
    na_gondebald: 'legendaire',
    na_ragnhild: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_NAINS4 = new Set<string>(['na_forteresse', 'na_valda', 'na_gondebald', 'na_ragnhild']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_NAINS4 = new Set<string>(['na_gondebald', 'na_ragnhild']);

/** Réaction au cycle Jour / Nuit (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_NAINS4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    na_tete_dure: ['hp', 1, 'day'],
    na_barbe_tressee: ['hp', 1, 'night'],
    na_porteur_tonnelet: ['atk', 1, 'night'],
    na_dynamiteur: ['atk', 1, 'night'],
    na_canon_double: ['atk', -1, 'night'],
    na_barbe_grise: ['atk', -1, 'night'],
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_NAINS4: [string, string][] = [
    [
        'na_tete_dure',
        'Tête-dure : petit nain trapu qui fonce tête la première dans un mur de pierre, casque rond cabossé, le mur se fissure, lui sourit.',
    ],
    [
        'na_souffle_forge',
        'Gamin du soufflet : nain tout jeune, barbe naissante, qui actionne un soufflet de forge plus grand que lui, les joues noires de suie.',
    ],
    [
        'na_tireur_dimanche',
        'Tireur du dimanche : nain en pantoufles et bretelles qui vise avec une arbalète, carreau planté dans son propre chapeau, air surpris.',
    ],
    [
        'na_golemet',
        'Caillou-golem : minuscule golem fait de trois cailloux empilés, bouclier en capsule de bière, air très sérieux.',
    ],
    [
        'na_mineur_minuit',
        'Mineur de minuit : nain en bonnet de nuit et pioche, bougie fixée sur le casque, qui creuse sous un croissant de lune.',
    ],
    [
        'na_s_etincelle',
        "Étincelle d'enclume (sort) : marteau qui frappe une enclume, une grosse étincelle file droit sur le derrière d'un gobelin qui sursaute.",
    ],
    [
        'na_porteur_tonnelet',
        'Porteur de tonnelet : nain courbé sous un tonnelet de poudre fumant, mèche allumée qui grésille juste derrière sa barbe.',
    ],
    [
        'na_guetteuse',
        'Guetteur de créneau : nain arbalétrier barbu qui dépasse à peine du créneau, perché sur une pile de caisses, lune derrière lui.',
    ],
    [
        'na_barbe_tressee',
        'Barbe-Tressée : nain dont la barbe tressée immense sert de rempart, enroulée en mur devant lui, flèches plantées dedans.',
    ],
    [
        'na_golem_cuivre',
        'Golem de cuivre : golem de cuivre rutilant qui se fait astiquer au soleil par un petit nain armé d’un chiffon.',
    ],
    [
        'na_controleur',
        "Contrôleur des impôts nain : nain sévère à lunettes et registre géant, qui confisque une carte des mains d'un ennemi éploré, tampon « PAYÉ » levé.",
    ],
    [
        'na_orpailleuse',
        'Orpailleur : nain barbu accroupi dans un ruisseau, batée remplie de pépites d’or, les yeux qui brillent en forme de pièces.',
    ],
    [
        'na_s_geyser',
        'Geyser de vapeur (sort) : un geyser de vapeur jaillit d’une grille de mine et projette un orc dans les airs, bottes en l’air.',
    ],
    [
        'na_s_lampe_grisou',
        'Lampe à grisou (sort) : lanterne de mine qui crache un nuage verdâtre au nez d’un ennemi qui verdit, la flamme devient verte.',
    ],
    [
        'na_s_forge_volee',
        'Forge à la volée (sort) : forgeron nain qui martèle une armure directement sur un guerrier pendant qu’il court, étincelles partout.',
    ],
    [
        'na_sentinelle',
        'Sentinelle à l’arbalète : nain en armure qui vise du haut d’une tour au soleil, lunettes de soleil sur le casque rond.',
    ],
    [
        'na_golem_tonneau',
        'Golem-tonneau : golem fait de tonneaux cerclés de fer, un robinet sur le ventre qui fuit de la bière mousseuse.',
    ],
    [
        'na_graveur',
        'Graveur de runes : vieux nain à loupe qui grave une rune lumineuse sur un bouclier, la langue tirée de concentration.',
    ],
    [
        'na_artificiere',
        'Artificier du souffle : nain barbu aux cheveux roussis qui allume un pétard géant, le souffle de l’explosion envoie valser un ennemi hors du cadre.',
    ],
    [
        'na_ferronnier',
        'Ferronnier de minuit : nain forgeron qui travaille à la lueur de la forge en pleine nuit, chouette perchée sur son marteau.',
    ],
    [
        'na_canon_vapeur',
        'Canon à vapeur : canon en cuivre monté sur une chaudière qui siffle, un nain tient son chapeau envolé par la vapeur.',
    ],
    [
        'na_golemiste',
        'Petit golémiste : nain barbu minuscule qui tient la télécommande à manivelle d’un énorme golem de pierre, air fier.',
    ],
    [
        'na_pinte',
        'Père Pinte, l’aubergiste : nain barbu corpulent au tablier rouge brique qui porte dix chopes d’un coup, un ennemi endormi le nez dans sa soupe.',
    ],
    [
        'na_s_wagonnet',
        'Wagonnet fou (sort) : wagonnet de mine lancé à pleine vitesse sur les rails, nain cramponné hurlant, ennemi renversé comme une quille.',
    ],
    [
        'na_s_futaille',
        'Futaille de réserve (sort) : nain qui sort une vieille futaille poussiéreuse de la cave, les copains accourent chopes tendues.',
    ],
    [
        'na_s_coffre',
        'Coffre du clan (sort) : coffre de fer qui s’ouvre dans une lumière dorée, deux nains se disputent le même parchemin.',
    ],
    [
        'na_barbe_grise',
        'Barbe-Grise : vieux nain à la barbe grise qui traîne par terre, hache sur l’épaule, qui fait la leçon à une jeune recrue.',
    ],
    [
        'na_arb_remparts',
        'Arbalétrier des remparts : nain à l’abri derrière un créneau de pierre, arbalète à manivelle géante, carreaux en éventail.',
    ],
    [
        'na_pont_levis',
        'Pont-levis vivant : pont-levis de bois et de fer avec deux bras et des yeux, qui croise les bras devant la porte du château.',
    ],
    [
        'na_runiste_tonnerre',
        'Runiste du tonnerre : nain aux cheveux dressés d’électricité, marteau runique qui fait tomber la foudre, barbe qui fume.',
    ],
    [
        'na_forge_ambulante',
        'Forge ambulante : forge de pierre sur deux grosses jambes de golem, cheminée qui fume, un nain qui y martèle en marchant.',
    ],
    [
        'na_tavernier',
        'Tavernier de minuit : nain bedonnant qui essuie une chope sous une lanterne, enseigne de taverne en forme de lune.',
    ],
    [
        'na_dynamiteur',
        'Dynamiteur : nain bardé de bâtons de dynamite, mèches allumées partout, sourire innocent et sourcils déjà brûlés.',
    ],
    [
        'na_ottilie',
        'Ottmar, Roi des arbalètes : roi nain barbu aux tresses blondes et couronne de carreaux, arbalète dorée à trois coups, clin d’œil.',
    ],
    [
        'na_s_barrage',
        'Tir de barrage (sort) : rangée de nains arbalétriers qui tirent tous en même temps, nuée de carreaux qui obscurcit le ciel.',
    ],
    [
        'na_s_cor',
        'Cor du clan (sort) : nain aux joues gonflées qui souffle dans un cor immense, un golem et un apprenti accourent en courant.',
    ],
    [
        'na_golem_charbon',
        'Golem à charbon : golem noir de suie au ventre rougeoyant, un nain lui pellette du charbon dans la bouche, rot de fumée.',
    ],
    [
        'na_canon_double',
        'Double canon : canon à deux bouches jumelles sur roues de fer, deux nains canonniers qui se bouchent les oreilles.',
    ],
    [
        'na_wagon',
        'Wagon blindé : wagonnet de mine blindé de plaques d’acier, nain au casque rond qui pilote en hurlant, étincelles sur les rails.',
    ],
    [
        'na_gorm',
        'Gorm, maître des trappes : vieux nain rusé à la barbe nouée qui tire un levier, plusieurs trappes s’ouvrent sous des ennemis qui tombent.',
    ],
    [
        'na_brokk',
        'Brokk Barbe-de-Cuivre : forgeron nain colossal à la barbe de fils de cuivre, marteau dans chaque main, enclume fumante.',
    ],
    [
        'na_gondebald',
        'Gondebald, le Grand Orfèvre : nain très trapu à la barbe tressée de bijoux, qui brandit fièrement un marteau d’orfèvre et une couronne qu’il vient de forger, pose triomphante.',
    ],
    [
        'na_s_coulee',
        'Coulée de métal (sort) : immense creuset qui se renverse, rivière de métal en fusion qui déferle, ennemis qui sautillent sur place.',
    ],
    [
        'na_forteresse',
        'La Forteresse ambulante : immense golem-forteresse de pierre et d’acier avec tours et canons sur le dos, qui avance sur une plaine fumante au crépuscule, nains minuscules aux créneaux, ennemis qui fuient en bas.',
    ],
    [
        'na_valda',
        'Valdor, Roi des Profondeurs : roi nain barbu à la couronne de cristaux, lanterne levée, debout sur un pont suspendu au-dessus d’une gigantesque caverne illuminée de gemmes, rivière souterraine en contrebas.',
    ],
    [
        'na_grand_foreur',
        'Le Grand Foreur : machine-golem géante à foreuse sur la tête qui perce la montagne, nains pilotes dans la cabine, gravats qui volent.',
    ],
    [
        'na_ragnhild',
        'Ragnard Barbe-d’Or : guerrier nain à la barbe d’or tressée jusqu’aux genoux, casque rond à cornes courtes, bouclier levé et hache dressée, pose de défi.',
    ],
];
