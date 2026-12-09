// Extension « Pioche 2 » des Elfes : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('elfes');

Object.assign(NAMES_EN, {
    el_messagere_sylvaine: 'Sylvan Messenger',
    el_druidesse_glands: 'Acorn Druid',
    el_archere_croissant: 'Crescent Archer',
    el_renard_messager: 'Messenger Fox',
    el_sage_ecorce: 'Barkskin Sage',
    el_rodeur_sentiers: 'Ranger of Forgotten Trails',
    el_ancien_chene_creux: 'Elder of the Hollow Oak',
    el_chouette_savante: 'Learned Owl',
    el_tisseuse_racines: 'Root Weaver',
    el_sentinelle_canopee: 'Canopy Sentinel',
    el_loup_argent: 'Silver Wolf',
    el_tireur_brume: 'Mist Marksman',
    el_cerf_ancestral: 'Ancestral Stag',
    el_follet_curieux: 'Curious Wisp',
    el_ithiel_arbre_memoire: 'Ithiel, Keeper of the Memory Tree',
    el_s_lecture_feuilles: 'Leaf Reading',
    el_s_chant_saisons: 'Song of the Seasons',
    el_s_averse_fleches: 'Arrow Shower',
    el_s_conseil_anciens: 'Council of Elders',
    el_s_fleche_messagere: 'Messenger Arrow',
});

export const PIOCHE2_ELFES = [
    c('messagere_sylvaine', 'Messagère sylvaine', 1, 1, 1, { tags: ['sylvain'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('druidesse_glands', 'Druidesse aux glands', 2, 1, 2, { tags: ['druide'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('archere_croissant', 'Archère du croissant', 3, 2, 2, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('renard_messager', 'Renard messager', 2, 1, 1, {
        tags: ['bete'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('sage_ecorce', 'Sage à l’écorce', 4, 2, 4, { tags: ['druide', 'sylvain'], kw: ['rempart'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('rodeur_sentiers', 'Rôdeur des sentiers oubliés', 4, 3, 3, {
        tags: ['rodeur'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('ancien_chene_creux', 'Ancien du chêne creux', 6, 3, 5, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('chouette_savante', 'Chouette savante', 3, 1, 3, {
        tags: ['bete'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('tisseuse_racines', 'Tisseuse de racines', 5, 3, 4, {
        tags: ['druide'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('sentinelle_canopee', 'Sentinelle de la canopée', 2, 2, 3, { tags: ['archer'], kw: ['rempart'] }),
    c('loup_argent', 'Loup d’argent', 3, 3, 2, { tags: ['bete'], kw: ['raid'] }),
    c('tireur_brume', 'Tireur de la brume', 4, 3, 3, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('cerf_ancestral', 'Cerf ancestral', 5, 4, 6, { tags: ['bete', 'esprit'], kw: ['rempart'] }),
    c('follet_curieux', 'Follet curieux', 1, 1, 2, { tags: ['esprit'] }),
    c('ithiel_arbre_memoire', 'Ithiel, Gardienne de l’Arbre-mémoire', 6, 4, 6, {
        tags: ['druide', 'sylvain'],
        onPlay: [
            { t: 'draw', n: 2 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    s('lecture_feuilles', 'Lecture des feuilles', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('chant_saisons', 'Chant des saisons', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('averse_fleches', 'Averse de flèches', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }]),
    s('conseil_anciens', 'Conseil des anciens', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('fleche_messagere', 'Flèche messagère', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'draw', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_ELFES: Record<string, 'rare' | 'legendaire'> = {
    el_sage_ecorce: 'rare',
    el_ancien_chene_creux: 'rare',
    el_tisseuse_racines: 'rare',
    el_cerf_ancestral: 'rare',
    el_s_conseil_anciens: 'rare',
    el_ithiel_arbre_memoire: 'legendaire',
};

export const ART_PIOCHE2_ELFES: [string, string][] = [
    [
        'el_messagere_sylvaine',
        'Messagère sylvaine : petite elfe aux cheveux de feuilles qui saute de branche en branche, vue d’en bas, un rouleau de lierre à la main.',
    ],
    [
        'el_druidesse_glands',
        'Druidesse aux glands : druidesse assise au pied d’un chêne, compte des glands dans sa paume, un écureuil sur l’épaule, sourire paisible.',
    ],
    [
        'el_archere_croissant',
        'Archère du croissant : elfe archère debout sur une branche, de dos, bande son arc vers une immense lune, silhouette élancée.',
    ],
    [
        'el_renard_messager',
        'Renard messager : renard roux qui file entre les fougères, une enveloppe dans la gueule, oreilles plaquées, vue rasante.',
    ],
    [
        'el_sage_ecorce',
        'Sage à l’écorce : vieil elfe dont la peau devient écorce, assis immobile, des champignons poussent sur ses genoux, yeux fermés.',
    ],
    [
        'el_rodeur_sentiers',
        'Rôdeur des sentiers oubliés : rôdeur encapuchonné accroupi qui examine une empreinte dans la boue, vu de trois quarts, méfiant.',
    ],
    [
        'el_ancien_chene_creux',
        'Ancien du chêne creux : immense chêne vivant au visage ridé, plan large, des petits elfes s’abritent dans son tronc creux.',
    ],
    [
        'el_chouette_savante',
        'Chouette savante : chouette à lunettes perchée sur une pile de feuilles reliées, une aile levée comme pour faire la leçon.',
    ],
    [
        'el_tisseuse_racines',
        'Tisseuse de racines : elfe agenouillée qui tresse des racines lumineuses sortant du sol, mains en mouvement, regard tendre.',
    ],
    [
        'el_sentinelle_canopee',
        'Sentinelle de la canopée : elfe en armure de feuilles allongée sur une plateforme dans les arbres, guette au loin, très calme.',
    ],
    [
        'el_loup_argent',
        'Loup d’argent : loup argenté qui hurle sur un rocher sous les étoiles, vu de profil, fourrure qui brille.',
    ],
    [
        'el_tireur_brume',
        'Tireur de la brume : seuls les yeux et la pointe d’une flèche dépassent d’un banc de brume, cadrage serré, inquiétant.',
    ],
    [
        'el_cerf_ancestral',
        'Cerf ancestral : cerf géant aux bois couverts de mousse et de lucioles qui traverse une rivière, plan large, majestueux.',
    ],
    [
        'el_follet_curieux',
        'Follet curieux : petite boule de lumière à grands yeux qui inspecte une fleur de près, la tête penchée.',
    ],
    [
        'el_ithiel_arbre_memoire',
        'Ithiel, Gardienne de l’Arbre-mémoire : elfe aux longs cheveux blancs, la main posée sur un arbre gigantesque dont les feuilles sont des pages lumineuses, sereine.',
    ],
    [
        'el_s_lecture_feuilles',
        'Lecture des feuilles : gros plan sur une feuille d’automne dont les nervures forment des lettres dorées.',
    ],
    [
        'el_s_chant_saisons',
        'Chant des saisons : quatre arbres en cercle, chacun d’une saison différente, une elfe chante au centre, vue de dessus.',
    ],
    [
        'el_s_averse_fleches',
        'Averse de flèches : ciel crépusculaire rempli de flèches qui tombent en pluie sur une colline, plan très large.',
    ],
    [
        'el_s_conseil_anciens',
        'Conseil des anciens : vieux elfes assis en demi-cercle sur des racines, débattent gravement à la lueur de lucioles.',
    ],
    [
        'el_s_fleche_messagere',
        'Flèche messagère : flèche en plein vol avec un parchemin enroulé autour du fût, traînée de feuilles derrière elle.',
    ],
];
