// ORCS — extension « 3 » (20 cartes à débloquer dans les packs). Même barème que src/cards/orcs.ts.
// Thèmes : venin partout (crapauds, marais, miasmes), coups de gourdin qui assomment (sommeil),
// chamans qui rappellent les morts du clan (défausse), loups et noctambules qui grandissent la Nuit.

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s } = builder('orcs');

export const ORCS3 = [
    // ----- 1 -----
    c('crapaud', 'Crapaud venimeux', 1, 0, 1, { tags: ['bete'], kw: ['venin'] }),
    c('louveteau_affame', 'Louveteau affamé', 1, 1, 1, { tags: ['bete'], grow: [grow('atk', 1, 'night')] }),
    s('flechette', 'Fléchette toxique', 1, 'enemy', [{ t: 'poisonTarget' }]),

    // ----- 2 -----
    c('assommeur', 'Gobelin assommeur', 2, 2, 2, { tags: ['gobelin'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('fouineur', 'Gobelin fouineur', 2, 1, 2, { tags: ['gobelin'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('noctambule', 'Orc noctambule', 2, 2, 1, { tags: ['grunt'], grow: [grow('atk', 1, 'night')] }),
    s('gourdin', 'Coup de gourdin', 2, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'sleepTarget' }]),

    // ----- 3 -----
    c('chaman_tombes', 'Chaman des tombes', 3, 2, 2, { tags: ['chaman'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('touilleur', 'Touilleur de venin', 3, 2, 3, { tags: ['chaman'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('loup_hurlune', 'Loup hurle-lune', 3, 5, 4, { tags: ['bete'], grow: [grow('atk', 1, 'night')], sleeps: 'day' }),
    c('ramasse_butin', 'Ramasse-butin', 3, 2, 2, { tags: ['gobelin'], kw: ['raid'], onDeath: [{ t: 'draw', n: 1 }] }),

    // ----- 4 -----
    c('chamane_miasmes', 'Chamane des miasmes', 4, 2, 3, { tags: ['chaman'], onPlay: [{ t: 'poisonAllEnemies' }] }),
    c('batteur_morts', 'Batteur des morts', 4, 2, 3, { tags: ['grunt'], onPlay: [{ t: 'reviveFromGrave', n: 1 }] }),
    c('chef_razzia', 'Chef de razzia', 4, 3, 3, { tags: ['grunt'], kw: ['raid'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('nuage', 'Nuage toxique', 4, 'none', [{ t: 'poisonAllEnemies' }, { t: 'hitAllEnemies', n: 1 }]),

    // ----- 5 -----
    c('ogre_marais', 'Ogre des marais', 5, 4, 5, { tags: ['brute'], kw: ['venin'] }),
    c('sonneur_gong', 'Sonneur de gong', 5, 3, 4, { tags: ['grunt'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    s('ancetres', 'Cri des ancêtres', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),

    // ----- 6 -----
    c('zogga', 'Zogga la Vipère', 6, 5, 5, { tags: ['chaman'], kw: ['venin'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('grul', "Grul, l'Ogre-lune", 6, 7, 7, {
        tags: ['brute'],
        kw: ['perforant'],
        grow: [grow('atk', 1, 'night')],
        sleeps: 'day',
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ORCS3: Record<string, 'rare' | 'legendaire'> = {
    o_touilleur: 'rare',
    o_chamane_miasmes: 'rare',
    o_batteur_morts: 'rare',
    o_s_nuage: 'rare',
    o_sonneur_gong: 'rare',
    o_s_ancetres: 'rare',
    o_zogga: 'legendaire',
    o_grul: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_ORCS3: Record<string, string> = {
    o_crapaud: 'Venom Toad',
    o_louveteau_affame: 'Hungry Pup',
    o_s_flechette: 'Toxic Dart',
    o_assommeur: 'Goblin Bonker',
    o_fouineur: 'Snooping Goblin',
    o_noctambule: 'Night-Owl Orc',
    o_s_gourdin: 'Club to the Head',
    o_chaman_tombes: 'Grave Shaman',
    o_touilleur: 'Venom Stirrer',
    o_loup_hurlune: 'Moon Howler',
    o_ramasse_butin: 'Loot Grabber',
    o_chamane_miasmes: 'Miasma Shaman',
    o_batteur_morts: 'Deathbeat Drummer',
    o_chef_razzia: 'Raid Chief',
    o_s_nuage: 'Toxic Cloud',
    o_ogre_marais: 'Swamp Ogre',
    o_sonneur_gong: 'Gong Smasher',
    o_s_ancetres: 'Call of the Ancestors',
    o_zogga: 'Zogga the Viper',
    o_grul: 'Grul, the Moon Ogre',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ORCS3: [string, string][] = [
    [
        'o_crapaud',
        'Crapaud venimeux : gros crapaud vert pustuleux assis sur un nénuphar, langue tirée dégoulinante de bave verte, une mouche tombe raide à côté.',
    ],
    [
        'o_louveteau_affame',
        'Louveteau affamé : louveteau gris maigrichon qui hurle à la lune en tenant un os plus gros que lui, ventre qui gargouille.',
    ],
    [
        'o_s_flechette',
        "Fléchette toxique (sort) : gobelin caché dans un buisson qui souffle dans une sarbacane, la fléchette verte file vers les fesses d'un soldat humain qui sursaute.",
    ],
    [
        'o_assommeur',
        "Gobelin assommeur : gobelin sournois perché sur une caisse qui assène un coup de gourdin, des petites étoiles et des oiseaux tournent dans l'air.",
    ],
    [
        'o_fouineur',
        'Gobelin fouineur : gobelin au long nez qui fouille un coffre la tête la première, seuls ses pieds dépassent, cartes et pièces qui volent.',
    ],
    [
        'o_noctambule',
        'Orc noctambule : orc aux yeux cernés en chemise de nuit, hache à la main, qui part en guerre sous la lune une bougie sur le casque.',
    ],
    [
        'o_s_gourdin',
        "Coup de gourdin (sort) : énorme gourdin orc qui s'abat sur le casque d'un soldat humain, qui s'endort aussitôt en ronflant, étoiles autour.",
    ],
    [
        'o_chaman_tombes',
        "Chaman des tombes : chaman orc à masque de crâne qui tire par le bras un orc tout poussiéreux hors d'une tombe, comme on tire un ami d'un trou.",
    ],
    [
        'o_touilleur',
        'Touilleur de venin : chaman orc ventru qui touille un chaudron de venin vert bouillonnant avec une grande louche, il goûte et grimace.',
    ],
    [
        'o_loup_hurlune',
        "Loup hurle-lune : grand loup gris cendré qui hurle à pleins poumons vers une énorme pleine lune, ses muscles gonflent à vue d'œil ; un petit soleil derrière lui porte un masque de nuit.",
    ],
    [
        'o_ramasse_butin',
        'Ramasse-butin : gobelin qui court ventre à terre avec un sac de butin, des casques, une poêle et une couronne débordent du sac.',
    ],
    [
        'o_chamane_miasmes',
        "Chamane des miasmes : vieille chamane orc dans un marais qui souffle dans une corne d'où sort un gros nuage vert à tête de mort ricanante.",
    ],
    [
        'o_batteur_morts',
        'Batteur des morts : orc maigre qui tape à tour de bras sur un tambour en peau, des orcs fantômes ressortent de terre en dansant.',
    ],
    [
        'o_chef_razzia',
        "Chef de razzia : chef orc à casque à cornes qui charge sur un sanglier en brandissant une carte au trésor, poules qui s'envolent.",
    ],
    [
        'o_s_nuage',
        'Nuage toxique (sort) : nuage vert épais qui roule sur des soldats humains qui toussent, se bouchent le nez et ont la langue verte.',
    ],
    [
        'o_ogre_marais',
        "Ogre des marais : ogre gris-vert énorme couvert de vase et de lentilles d'eau, une grenouille sur la tête, massue moussue dégoulinante de venin.",
    ],
    [
        'o_sonneur_gong',
        'Sonneur de gong : orc musclé qui frappe un gong géant en bronze, ondes sonores visibles, les ennemis tombent endormis comme des dominos.',
    ],
    [
        'o_s_ancetres',
        'Cri des ancêtres (sort) : chaman orc qui hurle vers le ciel, deux guerriers orcs fantômes verts surgissent de la terre, hache levée et sourire ravi.',
    ],
    [
        'o_zogga',
        "Zogga la Vipère : chamane orc légendaire coiffée d'un serpent vivant en guise de chignon, deux dagues dégoulinantes de venin, clin d'œil complice au serpent.",
    ],
    [
        'o_grul',
        "Grul, l'Ogre-lune : ogre colossal à la peau bleutée sous la pleine lune, qui grandit tellement que son casque éclate, croissant de lune peint sur le ventre, un bonnet de nuit et des bouchons d'oreille pour le jour accrochés à la ceinture.",
    ],
];
