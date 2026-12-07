// ELFES — extension 3 (20 cartes). Même barème que src/cards/elfes.ts.
// Thèmes mis en avant : sommeil (pavots, chants et songes), poison des plantes (orties, pollen, dards),
// pioche des sages, retour des âmes, arbres qui grandissent le jour et chasseurs qui grandissent la nuit.

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s } = builder('elfes');

export const ELFES3 = [
    // ----- 1 -----
    c('fee_pavot', 'Fée des pavots', 1, 0, 1, { tags: ['esprit'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('gland', 'Gland têtu', 1, 1, 1, { tags: ['sylvain'], grow: [grow('hp', 1, 'day')] }),
    s('ortie', 'Flèche d’ortie', 1, 'enemy', [{ t: 'poisonTarget' }]),

    // ----- 2 -----
    c('souffleuse', 'Souffleuse de dards', 2, 1, 2, { tags: ['archer'], kw: ['venin'] }),
    c('semeuse', 'Semeuse d’âmes', 2, 1, 1, { tags: ['druide'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('hibou', 'Hibou lunaire', 2, 3, 2, { tags: ['bete'], sleeps: 'day', grow: [grow('atk', 1, 'night')] }),
    c('liseuse', 'Liseuse d’étoiles', 2, 1, 1, { tags: ['druide'], onPlay: [{ t: 'draw', n: 1 }] }),

    // ----- 3 -----
    c('chanteuse_reves', 'Chanteuse de rêves', 3, 2, 3, { tags: ['druide'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('bouleau', 'Jeune bouleau', 3, 2, 3, { tags: ['sylvain'], grow: [grow('atk', 1, 'day')] }),
    c('rodeuse_marais', 'Rôdeuse des marais', 3, 3, 2, { tags: ['rodeur'], onPlay: [{ t: 'poisonEnemy' }] }),
    s('songe', 'Songe d’une nuit', 3, 'enemy', [{ t: 'sleepTarget' }, { t: 'draw', n: 1 }]),

    // ----- 4 -----
    c('veneur', 'Veneur de la nuit', 4, 3, 3, { tags: ['rodeur'], kw: ['raid'], grow: [grow('atk', 1, 'night')] }),
    c('archer_reve', 'Archer des songes', 4, 3, 2, {
        tags: ['archer'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'hitEnemy', n: 2 }],
    }),
    c('sage', 'Sage aux mille ans', 4, 2, 3, { tags: ['druide'], onPlay: [{ t: 'draw', n: 2 }] }),
    s('printemps', 'Retour du printemps', 4, 'none', [
        { t: 'returnFromGrave', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 5 -----
    c('grand_duc', 'Grand-duc des songes', 5, 5, 5, {
        tags: ['bete'],
        sleeps: 'day',
        onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }],
    }),
    c('chene_centenaire', 'Chêne centenaire', 5, 3, 5, {
        tags: ['sylvain'],
        kw: ['rempart'],
        grow: [grow('hp', 1, 'day')],
    }),
    s('pollen', 'Pollen toxique', 5, 'none', [{ t: 'poisonAllEnemies' }]),

    // ----- 6 -----
    c('elun', 'Elun, la Rêveuse', 6, 3, 5, { tags: ['druide'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    c('lunaria', 'Lunaria, Chasseresse', 6, 4, 4, {
        tags: ['rodeur'],
        kw: ['raid'],
        grow: [grow('atk', 1, 'night'), grow('hp', 1, 'night')],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ELFES3: Record<string, 'rare' | 'legendaire'> = {
    el_chanteuse_reves: 'rare',
    el_archer_reve: 'rare',
    el_s_printemps: 'rare',
    el_grand_duc: 'rare',
    el_chene_centenaire: 'rare',
    el_s_pollen: 'rare',
    el_elun: 'legendaire',
    el_lunaria: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_ELFES3: Record<string, string> = {
    el_fee_pavot: 'Poppy Fairy',
    el_gland: 'Stubborn Acorn',
    el_s_ortie: 'Nettle Arrow',
    el_souffleuse: 'Dart Blower',
    el_semeuse: 'Soul Sower',
    el_hibou: 'Moon Owl',
    el_liseuse: 'Stargazer',
    el_chanteuse_reves: 'Dream Singer',
    el_bouleau: 'Young Birch',
    el_rodeuse_marais: 'Swamp Ranger',
    el_s_songe: 'Midsummer Dream',
    el_veneur: 'Night Huntsman',
    el_archer_reve: 'Dreamshot Archer',
    el_sage: 'Thousand-Year Sage',
    el_s_printemps: 'Return of Spring',
    el_grand_duc: 'Great Dream Owl',
    el_chene_centenaire: 'Ancient Oak',
    el_s_pollen: 'Toxic Pollen',
    el_elun: 'Elun the Dreamer',
    el_lunaria: 'Lunaria, Huntress',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ELFES3: [string, string][] = [
    [
        'el_fee_pavot',
        'Fée des pavots : minuscule fée assise dans un pavot rouge, elle saupoudre de la poussière dorée en bâillant elle-même.',
    ],
    [
        'el_gland',
        'Gland têtu : petit gland avec des bras-brindilles et un chapeau de travers, poings sur les hanches, sourcils froncés au soleil.',
    ],
    [
        'el_s_ortie',
        'Flèche d’ortie (sort) : flèche faite d’une tige d’ortie qui se plante dans le derrière d’un orc, plaques rouges qui le démangent.',
    ],
    [
        'el_souffleuse',
        'Souffleuse de dards : elfe cachée dans les hautes herbes, joues gonflées, qui souffle dans une sarbacane en roseau.',
    ],
    [
        'el_semeuse',
        'Semeuse d’âmes : druidesse elfe qui sème des graines lumineuses, de petits elfes fantômes souriants poussent comme des fleurs.',
    ],
    [
        'el_hibou',
        'Hibou lunaire : hibou tout rond aux yeux énormes devant la pleine lune, une plume en guise de sourcil levé.',
    ],
    [
        'el_liseuse',
        'Liseuse d’étoiles : jeune elfe allongée dans l’herbe avec une longue-vue, qui pointe une étoile filante en notant dans un carnet.',
    ],
    [
        'el_chanteuse_reves',
        'Chanteuse de rêves : elfe aux cheveux bleus qui chante une berceuse, notes de musique en forme de moutons qui flottent.',
    ],
    [
        'el_bouleau',
        'Jeune bouleau : petit arbre vivant à l’écorce blanche qui fait des pompes au soleil, feuilles en sueur.',
    ],
    [
        'el_rodeuse_marais',
        'Rôdeuse des marais : elfe couverte de boue et de nénuphars, dague trempée dans une fiole verte, une grenouille sur la tête.',
    ],
    [
        'el_s_songe',
        'Songe d’une nuit (sort) : nuage rose de rêve qui enveloppe un chevalier, il ronfle debout en serrant un ours en peluche.',
    ],
    [
        'el_veneur',
        'Veneur de la nuit : chasseur elfe qui galope sous la lune sur un cerf noir, cor de chasse aux lèvres, cape qui claque.',
    ],
    [
        'el_archer_reve',
        'Archer des songes : archer elfe qui tire une flèche à bout de plume d’oreiller, la cible s’endort avant même d’être touchée.',
    ],
    [
        'el_sage',
        'Sage aux mille ans : très vieil elfe à la barbe si longue qu’elle traîne par terre, perdu dans une pile de parchemins.',
    ],
    [
        'el_s_printemps',
        'Retour du printemps (sort) : fleurs et bourgeons qui éclosent autour de deux elfes qui se relèvent en s’étirant, papillons partout.',
    ],
    [
        'el_grand_duc',
        'Grand-duc des songes : énorme hibou grand-duc en bonnet de nuit étoilé, un elfe endormi blotti dans ses plumes.',
    ],
    [
        'el_chene_centenaire',
        'Chêne centenaire : immense chêne au visage ridé et bienveillant, des écureuils dans ses branches, bras-branches croisés.',
    ],
    [
        'el_s_pollen',
        'Pollen toxique (sort) : énorme fleur violette qui éternue un nuage de pollen jaune-vert sur une armée qui tousse.',
    ],
    [
        'el_elun',
        'Elun, la Rêveuse : grande druidesse elfe flottant sur un croissant de lune, elle souffle des bulles de rêve sur tout le champ de bataille.',
    ],
    [
        'el_lunaria',
        'Lunaria, Chasseresse : chasseresse elfe aux cheveux argentés qui bondit, arc de lune bandé, un loup blanc qui hurle à ses côtés.',
    ],
];
