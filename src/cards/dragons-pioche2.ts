// Extension « Pioche 2 » des Dragons : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('dragons');

Object.assign(NAMES_EN, {
    dr_kobold_trieur: 'Coin-Sorting Kobold',
    dr_kobold_erudit: 'Scholarly Kobold',
    dr_apprenti_dragonnier: 'Apprentice Dragon Rider',
    dr_oeuf_murmurant: 'Whispering Egg',
    dr_dragon_bibliophile: 'Bibliophile Dragon',
    dr_wyverne_courriere: 'Courier Wyvern',
    dr_vieux_dragon_sage: 'Old Sage Dragon',
    dr_gardien_tresor: 'Hoard Guardian',
    dr_kobold_artificier: 'Kobold Pyrotechnist',
    dr_dragon_solitaire_cretes: 'Lone Ridge Dragon',
    dr_wyverne_epineuse: 'Thorny Wyvern',
    dr_dragon_braise: 'Ember Dragon',
    dr_dragonniere_veterane: 'Veteran Dragon Rider',
    dr_kobold_guetteur: 'Kobold Lookout',
    dr_auryx_parchemins: 'Auryx, Dragon of a Thousand Scrolls',
    dr_s_ecaille_porte_bonheur: 'Lucky Scale',
    dr_s_magot_cache: 'Hidden Hoard',
    dr_s_souffle_brasier: 'Blazing Breath',
    dr_s_eclosion_precoce: 'Premature Hatching',
    dr_s_carte_antre: 'Map of the Forgotten Lair',
});

export const PIOCHE2_DRAGONS = [
    c('kobold_trieur', 'Kobold trieur de pièces', 1, 1, 1, { tags: ['kobold'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('kobold_erudit', 'Kobold érudit', 2, 1, 2, { tags: ['kobold'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('apprenti_dragonnier', 'Apprenti dragonnier', 3, 2, 2, {
        tags: ['dragonnier'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'summon', id: 'dr_x_kobold', n: 1 },
        ],
    }),
    c('oeuf_murmurant', 'Œuf murmurant', 2, 0, 2, { tags: ['oeuf'], onDeath: [{ t: 'draw', n: 2 }] }),
    c('dragon_bibliophile', 'Dragon bibliophile', 4, 2, 3, { tags: ['dragon'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('wyverne_courriere', 'Wyverne courrière', 3, 2, 2, {
        tags: ['wyverne'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('vieux_dragon_sage', 'Vieux dragon sage', 6, 3, 5, {
        tags: ['dragon'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'alone' } }],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('gardien_tresor', 'Gardien du trésor', 5, 3, 4, {
        tags: ['dragon', 'tresor'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('kobold_artificier', 'Kobold artificier', 2, 2, 1, { tags: ['kobold'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('dragon_solitaire_cretes', 'Dragon solitaire des crêtes', 4, 3, 4, {
        tags: ['dragon'],
        scaling: [{ stat: 'atk', amount: 2, when: { c: 'alone' } }],
    }),
    c('wyverne_epineuse', 'Wyverne épineuse', 3, 3, 2, { tags: ['wyverne'], kw: ['venin'] }),
    c('dragon_braise', 'Dragon de braise', 5, 5, 4, { tags: ['dragon'], kw: ['raid'] }),
    c('dragonniere_veterane', 'Dragonnière vétérane', 4, 2, 3, {
        tags: ['dragonnier'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('kobold_guetteur', 'Kobold guetteur', 1, 1, 2, { tags: ['kobold'] }),
    c('auryx_parchemins', 'Auryx, le Dragon aux mille parchemins', 6, 5, 6, {
        tags: ['dragon'],
        scaling: [{ stat: 'atk', amount: 2, when: { c: 'alone' } }],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('ecaille_porte_bonheur', 'Écaille porte-bonheur', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('magot_cache', 'Magot caché', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'summon', id: 'dr_x_kobold', n: 1 },
    ]),
    s('souffle_brasier', 'Souffle du brasier', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),
    s('eclosion_precoce', 'Éclosion précoce', 2, 'none', [
        { t: 'summon', id: 'dr_x_dragonnet', n: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('carte_antre', 'Carte de l’antre oublié', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'healHeart', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_DRAGONS: Record<string, 'rare' | 'legendaire'> = {
    dr_dragon_bibliophile: 'rare',
    dr_vieux_dragon_sage: 'rare',
    dr_gardien_tresor: 'rare',
    dr_s_magot_cache: 'rare',
    dr_s_carte_antre: 'rare',
    dr_auryx_parchemins: 'legendaire',
};

export const ART_PIOCHE2_DRAGONS: [string, string][] = [
    [
        'dr_kobold_trieur',
        'Kobold trieur de pièces : kobold assis au milieu d’une montagne d’or, trie les pièces en petites piles, langue tirée, très appliqué.',
    ],
    [
        'dr_kobold_erudit',
        'Kobold érudit : kobold à monocle qui lit un parchemin plus long que lui, déroulé jusqu’au sol, vu de face.',
    ],
    [
        'dr_apprenti_dragonnier',
        'Apprenti dragonnier : jeune dragonnier suspendu à la patte d’un dragonneau qui décolle, les jambes dans le vide, terrifié.',
    ],
    [
        'dr_oeuf_murmurant',
        'Œuf murmurant : œuf de dragon fendu posé dans un nid de braises, une lueur et des murmures en volutes s’échappent de la fissure.',
    ],
    [
        'dr_dragon_bibliophile',
        'Dragon bibliophile : dragon roulé en boule autour d’une pile de livres au lieu d’un trésor, lit avec des lunettes minuscules.',
    ],
    [
        'dr_wyverne_courriere',
        'Wyverne courrière : wyverne qui plonge en piqué au-dessus des nuages, une sacoche postale attachée au cou, vue de dessus.',
    ],
    [
        'dr_vieux_dragon_sage',
        'Vieux dragon sage : très vieux dragon à barbiche blanche couché au sommet d’une montagne, regard lointain et triste, plan large.',
    ],
    [
        'dr_gardien_tresor',
        'Gardien du trésor : dragon trapu couché en travers d’une porte de coffre-fort, un œil ouvert qui surveille, queue enroulée autour d’un coffre.',
    ],
    [
        'dr_kobold_artificier',
        'Kobold artificier : kobold qui allume une fusée trop grande pour lui, les écailles déjà roussies, vu de dos.',
    ],
    [
        'dr_dragon_solitaire_cretes',
        'Dragon solitaire des crêtes : dragon perché seul sur une crête rocheuse dans le vent, ailes repliées, contre-jour du crépuscule.',
    ],
    [
        'dr_wyverne_epineuse',
        'Wyverne épineuse : wyverne hérissée d’épines qui rugit en battant des ailes, vue en contre-plongée.',
    ],
    [
        'dr_dragon_braise',
        'Dragon de braise : dragon rouge vif en plein vol rasant au-dessus d’une forêt, laisse un sillage d’étincelles, de profil.',
    ],
    [
        'dr_dragonniere_veterane',
        'Dragonnière vétérane : dragonnière balafrée assise sur la tête de son dragon couché, ajuste ses gants, calme et aguerrie.',
    ],
    [
        'dr_kobold_guetteur',
        'Kobold guetteur : kobold caché dans un trou de rocher, seule sa tête dépasse avec une longue-vue.',
    ],
    [
        'dr_auryx_parchemins',
        'Auryx, le Dragon aux mille parchemins : immense dragon doré dont les ailes sont faites de parchemins couverts d’écritures, il surplombe une bibliothèque en ruine, majestueux.',
    ],
    [
        'dr_s_ecaille_porte_bonheur',
        'Écaille porte-bonheur : gros plan sur une écaille dorée suspendue à une ficelle, qui brille dans une main de kobold.',
    ],
    [
        'dr_s_magot_cache',
        'Magot caché : paroi de grotte qui pivote et révèle une salle secrète pleine d’or, des kobolds émerveillés à l’entrée.',
    ],
    [
        'dr_s_souffle_brasier',
        'Souffle du brasier : flot de flammes énorme qui balaie un champ de bataille, vu depuis l’arrière de la tête du dragon.',
    ],
    [
        'dr_s_eclosion_precoce',
        'Éclosion précoce : dragonneau qui sort d’un œuf la coquille encore sur la tête, cligne des yeux, étonné.',
    ],
    [
        'dr_s_carte_antre',
        'Carte de l’antre oublié : vieille carte en peau posée sur un rocher, le chemin tracé mène à une tête de dragon dessinée, bougie à côté.',
    ],
];
