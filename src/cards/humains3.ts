// HUMAINS — extension « 3 » (20 cartes à débloquer dans les packs). Même barème que src/cards/humains.ts.
// Thèmes : apothicaires et archers au curare (poison), berceuses et couvre-feu (sommeil), clercs qui
// relèvent les blessés (retour de la défausse), recrues qui s'aguerrissent au Jour (croissance).

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('humains');

export const HUMAINS3 = [
    // ----- 1 -----
    c('apothicaire', 'Apothicaire', 1, 0, 1, { tags: ['paysan'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('recrue_zelee', 'Recrue zélée', 1, 1, 1, { tags: ['soldat'], grow: [grow('atk', 1, 'day')] }),
    s('berceuse', 'Berceuse', 1, 'enemy', [{ t: 'sleepTarget' }, { t: 'draw', n: 1 }]),

    // ----- 2 -----
    c('crieur', 'Crieur public', 2, 1, 2, { tags: ['paysan'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('archere_marais', 'Archère des marais', 2, 1, 1, { tags: ['archer'], kw: ['venin'] }),
    c('eleve', 'Élève chevalier', 2, 2, 1, { tags: ['chevalier'], grow: [grow('atk', 1, 'day')] }),
    s('seconde_chance', 'Seconde chance', 2, 'none', [{ t: 'returnFromGrave', n: 2 }]),

    // ----- 3 -----
    c('menestrel', 'Ménestrel', 3, 2, 3, { tags: ['paysan'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('brancardier', 'Brancardier', 3, 2, 2, { tags: ['clerc'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('garde_beffroi', 'Garde du beffroi', 3, 1, 3, {
        tags: ['soldat'],
        kw: ['rempart'],
        grow: [grow('atk', 1, 'day')],
    }),
    c('cartographe', 'Cartographe', 3, 2, 4, { tags: ['paysan'], onPlay: [{ t: 'draw', n: 1 }] }),

    // ----- 4 -----
    c('alchimiste', 'Alchimiste royal', 4, 2, 3, { tags: ['mage'], onPlay: [{ t: 'poisonAllEnemies' }] }),
    c('chevalier_errant', 'Chevalier errant', 4, 5, 5, {
        tags: ['chevalier'],
        grow: [grow('atk', 1, 'day')],
        sleeps: 'night',
    }),
    c('sergent_armes', "Sergent d'armes", 4, 3, 3, {
        tags: ['soldat'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    s('couvre_feu', 'Couvre-feu', 3, 'none', [{ t: 'sleepAllEnemies' }, { t: 'draw', n: 1 }]),

    // ----- 5 -----
    c('marechal', 'Maréchal', 5, 5, 5, {
        tags: ['soldat'],
        sleeps: 'night',
        onPlay: [{ t: 'summon', id: sid('recrue'), n: 2 }],
    }),
    c('tireur_curare', 'Tireur au curare', 5, 4, 4, { tags: ['archer'], kw: ['venin'] }),
    s('banquet', 'Banquet royal', 5, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'healHeart', n: 2 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 6 -----
    c('abbesse', "L'Abbesse éternelle", 6, 3, 3, { tags: ['clerc'], onPlay: [{ t: 'reviveFromGrave', n: 2 }] }),
    c('chevalier_solaire', 'Le Chevalier solaire', 6, 5, 6, {
        tags: ['chevalier'],
        grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_HUMAINS3: Record<string, 'rare' | 'legendaire'> = {
    h_menestrel: 'rare',
    h_brancardier: 'rare',
    h_alchimiste: 'rare',
    h_s_couvre_feu: 'rare',
    h_tireur_curare: 'rare',
    h_s_banquet: 'rare',
    h_abbesse: 'legendaire',
    h_chevalier_solaire: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_HUMAINS3: Record<string, string> = {
    h_apothicaire: 'Apothecary',
    h_recrue_zelee: 'Eager Recruit',
    h_s_berceuse: 'Lullaby',
    h_crieur: 'Town Crier',
    h_archere_marais: 'Marsh Archer',
    h_eleve: 'Knight Cadet',
    h_s_seconde_chance: 'Second Chance',
    h_menestrel: 'Minstrel',
    h_brancardier: 'Stretcher-Bearer',
    h_garde_beffroi: 'Belfry Guard',
    h_cartographe: 'Cartographer',
    h_alchimiste: 'Royal Alchemist',
    h_chevalier_errant: 'Knight-Errant',
    h_sergent_armes: 'Sergeant-at-Arms',
    h_s_couvre_feu: 'Curfew',
    h_marechal: 'Marshal',
    h_tireur_curare: 'Curare Marksman',
    h_s_banquet: 'Royal Feast',
    h_abbesse: 'The Eternal Abbess',
    h_chevalier_solaire: 'The Sun Knight',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_HUMAINS3: [string, string][] = [
    [
        'h_apothicaire',
        "Apothicaire : petit apothicaire humain à lunettes rondes qui débouche une fiole verte fumante, une tête de mort s'échappe de la fumée et il recule le nez pincé.",
    ],
    [
        'h_recrue_zelee',
        "Recrue zélée : toute jeune recrue humaine qui fait des pompes au soleil levant, casque trop grand, une pile d'haltères en pierre à côté.",
    ],
    [
        'h_s_berceuse',
        "Berceuse (sort) : notes de musique bleues et petites étoiles qui flottent autour d'un orc qui s'endort debout en suçant son pouce, bonnet de nuit sur la tête.",
    ],
    [
        'h_crieur',
        'Crieur public : crieur humain en tricorne qui agite une cloche et lit un long parchemin qui traîne jusqu’au sol, bouche grande ouverte.',
    ],
    [
        'h_archere_marais',
        'Archère des marais : archère humaine dans les roseaux, bottes dans la boue, trempe sa flèche dans un pot vert où une grenouille louche.',
    ],
    [
        'h_eleve',
        'Élève chevalier : jeune élève chevalier humain qui frappe un mannequin de paille avec une épée en bois, le mannequin a déjà perdu la tête.',
    ],
    [
        'h_s_seconde_chance',
        "Seconde chance (sort) : deux petits soldats humains en bandages qui ressortent d'une tente d'infirmerie lumineuse, pouces levés, un clerc fier derrière.",
    ],
    [
        'h_menestrel',
        "Ménestrel : ménestrel humain à chapeau à plume qui joue du luth en bâillant, des « zzz » sortent de l'instrument.",
    ],
    [
        'h_brancardier',
        'Brancardier : deux petits clercs humains qui courent avec un brancard où un soldat assommé fait coucou de la main.',
    ],
    [
        'h_garde_beffroi',
        'Garde du beffroi : garde humain planté devant une cloche géante de beffroi, bouclier levé, les oreilles qui vibrent sous le « DONG ».',
    ],
    [
        'h_cartographe',
        "Cartographe : cartographe humain empêtré dans une immense carte dépliée, boussole sur la tête, plume derrière l'oreille.",
    ],
    [
        'h_alchimiste',
        "Alchimiste royal : alchimiste humain en robe bleue et or qui lance une fiole d'où jaillit un gros nuage vert, ses sourcils ont fondu.",
    ],
    [
        'h_chevalier_errant',
        'Chevalier errant : chevalier humain costaud sur la route au soleil, baluchon au bout de sa lance, une tente pliée et un oreiller sanglés dans le dos.',
    ],
    [
        'h_sergent_armes',
        "Sergent d'armes : sergent humain moustachu qui hurle « garde à vous ! » et tape sur les épaules de deux petits soldats au garde-à-vous.",
    ],
    [
        'h_s_couvre_feu',
        "Couvre-feu (sort) : héraut humain qui sonne la cloche du soir, tous les orcs d'en face ronflent par terre avec des bonnets de nuit.",
    ],
    [
        'h_marechal',
        'Maréchal : vieux maréchal humain couvert de médailles qui pointe une carte de campagne avec sa canne, deux petites recrues courent derrière lui, bonnet de nuit qui dépasse déjà de sa poche.',
    ],
    [
        'h_tireur_curare',
        "Tireur au curare : arbalétrier humain encapuchonné qui vise d'un œil, carreau dégoulinant de poison vert, gants épais de jardinier.",
    ],
    [
        'h_s_banquet',
        "Banquet royal (sort) : grande table royale chargée de poulets rôtis et de tartes, petits soldats humains qui trinquent, l'un a la tête dans le gâteau.",
    ],
    [
        'h_abbesse',
        "L'Abbesse éternelle : vieille abbesse humaine en robe blanche et or, halo immense, qui soulève d'un geste deux soldats lumineux qui se relèvent tout étonnés.",
    ],
    [
        'h_chevalier_solaire',
        'Le Chevalier solaire : chevalier humain en armure dorée éclatante, casque en forme de soleil, qui bronze les bras écartés sous un soleil qui le fait grandir.',
    ],
];
