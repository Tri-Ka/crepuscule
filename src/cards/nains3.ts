// NAINS — extension « 3 » (20 cartes à collectionner). Même barème que src/cards/nains.ts.
// Nouvelles mécaniques : forgerons qui grandissent le Jour, grisou qui empoisonne, bière qui endort,
// mineurs qui piochent, ancêtres qu'on ramène de la tombe.

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s } = builder('nains');

export const NAINS3 = [
    // ----- 1 -----
    c('forgeronne_aube', 'Forgeron de l’aube', 1, 1, 1, { tags: ['forgeron'], grow: [grow('atk', 1, 'day')] }),
    c('goute_tonneau', 'Goûte-tonneau', 1, 0, 1, { tags: ['nain'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('berceuse', 'Berceuse de taverne', 1, 'enemy', [{ t: 'sleepTarget' }]),

    // ----- 2 -----
    c('enclumier', 'Enclumier', 2, 3, 3, { tags: ['forgeron'], grow: [grow('atk', 1, 'day')], sleeps: 'night' }),
    c('brancardier', 'Brancardier', 2, 1, 2, { tags: ['nain'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('souffle_grisou', 'Souffleur de grisou', 2, 1, 2, { tags: ['artilleur'], onPlay: [{ t: 'poisonEnemy' }] }),
    s('carte_tresor', 'Carte au trésor', 2, 'none', [{ t: 'draw', n: 2 }]),

    // ----- 3 -----
    c('geologue', 'Géologue', 3, 2, 2, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('forgeron_midi', 'Forgeron de midi', 3, 3, 3, {
        tags: ['forgeron'],
        kw: ['armure'],
        grow: [grow('atk', 1, 'day')],
        sleeps: 'night',
    }),
    c('barde_berceur', 'Barde berceur', 3, 2, 3, { tags: ['nain'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('tireuse_vitriol', 'Tireur au vitriol', 3, 2, 2, { tags: ['arbaletrier'], kw: ['venin'] }),

    // ----- 4 -----
    c('golem_solaire', 'Golem solaire', 4, 2, 4, { tags: ['golem'], kw: ['rempart'], grow: [grow('atk', 1, 'day')] }),
    c('taupe', 'Taupe mécanique', 4, 3, 4, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('gardien_tombes', 'Gardien des tombes', 4, 2, 3, {
        tags: ['nain'],
        kw: ['rempart'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
    }),
    s('gaz', 'Gaz des profondeurs', 4, 'none', [{ t: 'poisonAllEnemies' }]),

    // ----- 5 -----
    c('haut_fourneau', 'Haut-fourneau', 5, 3, 5, { tags: ['golem'], kw: ['rempart'], grow: [grow('atk', 1, 'day')] }),
    c('brasseuse_oubli', 'Brasseur de l’oubli', 5, 3, 5, {
        tags: ['nain'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'healHeart', n: 1 }],
    }),
    s('reveil', 'Réveil des ancêtres', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),

    // ----- 6 -----
    c('grimbald', 'Grimbald l’Enclume', 6, 4, 5, {
        tags: ['forgeron'],
        kw: ['armure'],
        grow: [grow('atk', 1, 'day')],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('hilda', 'Hildor le Brasseur', 6, 3, 5, {
        tags: ['nain'],
        onPlay: [{ t: 'sleepAllEnemies' }, { t: 'healHeart', n: 1 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_NAINS3: Record<string, 'rare' | 'legendaire'> = {
    na_forgeron_midi: 'rare',
    na_golem_solaire: 'rare',
    na_haut_fourneau: 'rare',
    na_brasseuse_oubli: 'rare',
    na_s_gaz: 'rare',
    na_s_reveil: 'rare',
    na_grimbald: 'legendaire',
    na_hilda: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_NAINS3: Record<string, string> = {
    na_forgeronne_aube: 'Dawn Smith',
    na_goute_tonneau: 'Keg Taster',
    na_s_berceuse: 'Tavern Lullaby',
    na_enclumier: 'Anvil Pounder',
    na_brancardier: 'Stretcher-Bearer',
    na_souffle_grisou: 'Firedamp Blower',
    na_s_carte_tresor: 'Treasure Map',
    na_geologue: 'Geologist',
    na_forgeron_midi: 'Noon Smith',
    na_barde_berceur: 'Lullaby Bard',
    na_tireuse_vitriol: 'Vitriol Shooter',
    na_golem_solaire: 'Sun Golem',
    na_taupe: 'Mechanical Mole',
    na_gardien_tombes: 'Tomb Warden',
    na_s_gaz: 'Deep Gas',
    na_haut_fourneau: 'Blast Furnace',
    na_brasseuse_oubli: 'Oblivion Brewer',
    na_s_reveil: 'Ancestors Awaken',
    na_grimbald: 'Grimbald the Anvil',
    na_hilda: 'Hildor the Brewer',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_NAINS3: [string, string][] = [
    [
        'na_forgeronne_aube',
        "Forgeron de l'aube : nain barbu aux tresses rousses qui bat le fer au lever du soleil, un coq perché sur son enclume qui chante.",
    ],
    [
        'na_goute_tonneau',
        'Goûte-tonneau : petit nain au nez tout rouge, la tête plongée dans un tonneau, seules ses bottes dépassent.',
    ],
    [
        'na_s_berceuse',
        'Berceuse de taverne (sort) : nain barbu qui chante une berceuse au luth, un orc qui ronfle affalé sur la table, bulles de sommeil.',
    ],
    [
        'na_enclumier',
        'Enclumier : nain trapu qui porte une enclume sur la tête comme un chapeau, gros marteau, bonnet de nuit qui dépasse de sa poche.',
    ],
    [
        'na_brancardier',
        'Brancardier : deux nains qui courent avec une civière, un nain blessé assis dessus qui fait coucou.',
    ],
    [
        'na_souffle_grisou',
        'Souffleur de grisou : nain aux joues gonflées qui souffle dans un tube un nuage de gaz vert, masque de cuir sur le nez.',
    ],
    [
        'na_s_carte_tresor',
        'Carte au trésor (sort) : nain émerveillé qui déroule une carte bien plus longue que lui, croix rouge et gemmes dessinées.',
    ],
    [
        'na_geologue',
        'Géologue : nain à lunettes rondes qui examine un caillou à la loupe, sac rempli de pierres, sourire ravi.',
    ],
    [
        'na_forgeron_midi',
        'Forgeron de midi : nain en armure qui forge en plein soleil, sueur qui gicle, épée chauffée à blanc, oreiller ficelé dans le dos.',
    ],
    [
        'na_barde_berceur',
        'Barde berceur : nain en bonnet de nuit qui joue de la cornemuse, notes de musique qui forment des petits Z.',
    ],
    [
        'na_tireuse_vitriol',
        'Tireur au vitriol : nain arbalétrier barbu qui trempe ses carreaux dans une fiole verte fumante, grimace dégoûtée.',
    ],
    [
        'na_golem_solaire',
        'Golem solaire : golem de pierre dorée avec un soleil gravé sur le ventre, qui prend un bain de soleil bras ouverts.',
    ],
    [
        'na_taupe',
        'Taupe mécanique : grosse machine à foreuse en forme de taupe en cuivre, un nain pilote dépasse du hublot, lunettes de pilote.',
    ],
    [
        'na_gardien_tombes',
        'Gardien des tombes : vieux nain en armure devant des tombeaux de pierre, pelle et bouclier, lanterne à la ceinture.',
    ],
    [
        'na_s_gaz',
        "Gaz des profondeurs (sort) : nuage de gaz vert qui sort d'un puits de mine, ennemis qui toussent et se bouchent le nez.",
    ],
    [
        'na_haut_fourneau',
        'Haut-fourneau : golem géant en forme de fourneau, flammes qui sortent de la bouche, nains qui pelletent du charbon dans son ventre.',
    ],
    [
        'na_brasseuse_oubli',
        "Brasseur de l'oubli : nain barbu costaud qui sert une chope mousseuse violette, client qui s'endort la tête dans la mousse.",
    ],
    [
        'na_s_reveil',
        "Réveil des ancêtres (sort) : fantômes de vieux nains barbus qui sortent de leurs tombeaux en s'étirant et en bâillant.",
    ],
    [
        'na_grimbald',
        "Grimbald l’Enclume : nain légendaire immense aux bras de fer, marteau rougeoyant, barbe tressée de fils d'or, soleil derrière lui.",
    ],
    [
        'na_hilda',
        'Hildor le Brasseur : roi nain barbu jovial assis sur un tonneau géant, chope énorme levée, armée ennemie endormie à ses pieds.',
    ],
];
