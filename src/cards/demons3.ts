// DÉMONS — extension « 3 » (20 cartes à collectionner). Même barème que src/cards/demons.ts.
// Nouvelles mécaniques : soufre qui empoisonne, démons qui grandissent la Nuit, cauchemars qui endorment,
// grimoires qui piochent, âmes qu'on arrache aux cendres.

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s } = builder('demons');

export const DEMONS3 = [
    // ----- 1 -----
    c('braise_nocturne', 'Braise nocturne', 1, 1, 1, { tags: ['demon'], grow: [grow('atk', 1, 'night')] }),
    c('diablotin_soufre', 'Diablotin soufré', 1, 1, 1, { tags: ['diablotin'], onDeath: [{ t: 'poisonEnemy' }] }),
    s('encens', 'Encens de soufre', 1, 'enemy', [{ t: 'sleepTarget' }]),

    // ----- 2 -----
    c('scribe', 'Scribe infernal', 2, 1, 2, { tags: ['demoniste'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('chauve_souris', 'Vampire de cendre', 2, 2, 3, {
        tags: ['bete'],
        grow: [grow('atk', 1, 'night')],
        sleeps: 'day',
    }),
    c('crache_soufre', 'Crache-soufre', 2, 1, 2, { tags: ['demoniste'], onPlay: [{ t: 'poisonEnemy' }] }),
    s('retour_cendres', 'Retour des cendres', 2, 'none', [{ t: 'returnFromGrave', n: 2 }]),

    // ----- 3 -----
    c('incube', 'Incube des songes', 3, 2, 3, { tags: ['demon'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('gargouille_nuit', 'Gargouille nocturne', 3, 1, 3, {
        tags: ['demon'],
        kw: ['rempart'],
        grow: [grow('atk', 1, 'night')],
    }),
    c('demon_sulfureux', 'Démon sulfureux', 3, 2, 3, { tags: ['demon'], kw: ['venin'] }),
    c('collecteur', 'Collecteur d’âmes', 3, 2, 2, { tags: ['demoniste'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),

    // ----- 4 -----
    c('molosse_minuit', 'Molosse de minuit', 4, 3, 3, {
        tags: ['bete'],
        kw: ['raid'],
        grow: [grow('atk', 1, 'night')],
    }),
    c('pestilentiel', 'Démon pestilentiel', 4, 3, 3, {
        tags: ['demon'],
        onPlay: [{ t: 'poisonEnemy' }, { t: 'hitEnemy', n: 1 }],
    }),
    c('archiviste', 'Archiviste infernal', 4, 2, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    s('pluie_soufre', 'Pluie de soufre', 4, 'none', [{ t: 'poisonAllEnemies' }, { t: 'hurtHeart', n: 1 }]),

    // ----- 5 -----
    c('seigneur_minuit', 'Seigneur de minuit', 5, 5, 6, {
        tags: ['demon'],
        kw: ['perforant'],
        grow: [grow('atk', 1, 'night')],
        sleeps: 'day',
    }),
    c('wyverne_soufre', 'Wyverne de soufre', 5, 4, 4, { tags: ['bete'], kw: ['venin'] }),
    s('grimoire', 'Grimoire interdit', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hurtHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('morphea', 'Morphéa la Songeuse', 6, 4, 4, {
        tags: ['demon'],
        grow: [grow('atk', 1, 'night')],
        onPlay: [{ t: 'sleepAllEnemies' }],
    }),
    c('azgoth', 'Azgoth le Cendreux', 6, 4, 4, {
        tags: ['demon'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_DEMONS3: Record<string, 'rare' | 'legendaire'> = {
    de_s_retour_cendres: 'rare',
    de_molosse_minuit: 'rare',
    de_s_pluie_soufre: 'rare',
    de_seigneur_minuit: 'rare',
    de_wyverne_soufre: 'rare',
    de_s_grimoire: 'rare',
    de_morphea: 'legendaire',
    de_azgoth: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_DEMONS3: Record<string, string> = {
    de_braise_nocturne: 'Night Ember',
    de_diablotin_soufre: 'Sulfur Imp',
    de_s_encens: 'Brimstone Incense',
    de_scribe: 'Infernal Scribe',
    de_chauve_souris: 'Ash Vampire',
    de_crache_soufre: 'Brimstone Spitter',
    de_s_retour_cendres: 'Back from the Ashes',
    de_incube: 'Dream Incubus',
    de_gargouille_nuit: 'Night Gargoyle',
    de_demon_sulfureux: 'Sulfur Demon',
    de_collecteur: 'Soul Collector',
    de_molosse_minuit: 'Midnight Hound',
    de_pestilentiel: 'Pestilent Demon',
    de_archiviste: 'Hell Archivist',
    de_s_pluie_soufre: 'Brimstone Rain',
    de_seigneur_minuit: 'Midnight Lord',
    de_wyverne_soufre: 'Brimstone Wyvern',
    de_s_grimoire: 'Forbidden Grimoire',
    de_morphea: 'Morphea the Dreamer',
    de_azgoth: 'Azgoth the Ashen',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_DEMONS3: [string, string][] = [
    [
        'de_braise_nocturne',
        'Braise nocturne : petite braise vivante aux grands yeux qui grossit sous un croissant de lune, air de plus en plus féroce.',
    ],
    [
        'de_diablotin_soufre',
        'Diablotin soufré : diablotin jaune qui sent mauvais, nuage vert autour de lui, mouches qui tournent, il se renifle les aisselles.',
    ],
    [
        'de_s_encens',
        "Encens de soufre (sort) : brûle-parfum démoniaque d'où monte une fumée jaune, un chevalier qui s'endort debout en ronflant.",
    ],
    [
        'de_scribe',
        'Scribe infernal : démoniste à lunettes qui écrit à toute vitesse avec une plume enflammée, parchemin qui prend feu.',
    ],
    [
        'de_chauve_souris',
        'Vampire de cendre : chauve-souris grise faite de cendres qui laisse une traînée de braises, pendue la tête en bas, elle ronfle un œil à moitié ouvert.',
    ],
    [
        'de_crache_soufre',
        'Crache-soufre : démoniste encapuchonné qui crache un jet de soufre jaune-vert comme un dragon, joues gonflées.',
    ],
    [
        'de_s_retour_cendres',
        "Retour des cendres (sort) : deux diablotins qui ressortent d'un tas de cendres en s'époussetant, tout étonnés.",
    ],
    [
        'de_incube',
        'Incube des songes : démon violet aux ailes de chauve-souris qui souffle des bulles de cauchemar, bonnet de nuit à cornes.',
    ],
    [
        'de_gargouille_nuit',
        "Gargouille nocturne : gargouille de pierre noire qui se réveille sous la pleine lune, bâille et s'étire sur un rebord.",
    ],
    [
        'de_demon_sulfureux',
        'Démon sulfureux : démon jaune aux griffes qui dégoulinent de poison vert, fumée qui sort de ses oreilles.',
    ],
    [
        'de_collecteur',
        "Collecteur d'âmes : démoniste qui aspire de petites âmes fantômes dans un bocal, étiquettes soigneusement collées.",
    ],
    [
        'de_molosse_minuit',
        'Molosse de minuit : grand chien infernal noir aux yeux rouges qui hurle à la lune, flammes violettes sur le dos.',
    ],
    [
        'de_pestilentiel',
        'Démon pestilentiel : gros démon verdâtre couvert de pustules qui éclatent, nuée de mouches, sourire satisfait.',
    ],
    [
        'de_archiviste',
        'Archiviste infernal : vieux démoniste perché sur une échelle dans une bibliothèque en flammes, pile de grimoires qui vacille.',
    ],
    [
        'de_s_pluie_soufre',
        'Pluie de soufre (sort) : nuage jaune qui déverse des gouttes vertes fumantes, ennemis qui fuient sous de petits parapluies troués.',
    ],
    [
        'de_seigneur_minuit',
        "Seigneur de minuit : grand démon noir en cape étoilée, horloge qui sonne minuit derrière lui, cornes qui s'allongent.",
    ],
    [
        'de_wyverne_soufre',
        'Wyverne de soufre : wyverne jaune et noire qui crache un nuage toxique, queue à dard qui goutte.',
    ],
    [
        'de_s_grimoire',
        "Grimoire interdit (sort) : gros livre à crocs et chaînes qui s'ouvre tout seul, pages qui s'envolent, une main griffée qui en tire des cartes.",
    ],
    [
        'de_morphea',
        "Morphéa la Songeuse : démone légendaire aux cheveux de nuit étoilée, ailes immenses, lune derrière elle, ennemis qui s'effondrent endormis.",
    ],
    [
        'de_azgoth',
        "Azgoth le Cendreux : démon géant de cendre et de braises qui renaît d'un tas de cendres, couronne de flammes, bras levés.",
    ],
];
