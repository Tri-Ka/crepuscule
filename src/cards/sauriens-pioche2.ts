// Extension « Pioche 2 » des Sauriens : 20 cartes. Le peuple qui piochait le moins en reçoit le plus (16 sur 20).
// Modèle : humains-pioche2.ts.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('sauriens');

Object.assign(NAMES_EN, {
    sa_tetard_curieux: 'Curious Tadpole',
    sa_chamane_roseaux: 'Reed Shaman',
    sa_grenouille_bondissante: 'Leaping Frog',
    sa_tortue_anciens_recits: 'Tortoise of Old Tales',
    sa_cracheur_fouineur: 'Snooping Spitter',
    sa_sage_lezard_temple: 'Temple Lizard Sage',
    sa_crocodile_glouton: 'Gluttonous Crocodile',
    sa_pretre_soleil_levant: 'Priest of the Rising Sun',
    sa_gardien_pyramide: 'Pyramid Guardian',
    sa_raptor_eclaireur: 'Raptor Scout',
    sa_dresseur_caimans: 'Caiman Tamer',
    sa_serpent_sentinelle: 'Sentinel Serpent',
    sa_iguane_dore: 'Golden Iguana',
    sa_crocodile_eaux_noires: 'Blackwater Crocodile',
    sa_tzalmeq_glyphes: 'Tzalmeq, Keeper of Glyphs',
    sa_s_eau_cenote: 'Sacred Cenote Water',
    sa_s_rite_mue: 'Rite of Shedding',
    sa_s_oracle_etoiles: 'Oracle of the Marsh Stars',
    sa_s_venin_partage: 'Shared Venom',
    sa_s_brume_putride: 'Putrid Marsh Fog',
});

export const PIOCHE2_SAURIENS = [
    c('tetard_curieux', 'Têtard curieux', 1, 1, 1, {
        tags: ['saurien', 'grenouille'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('chamane_roseaux', 'Chamane des roseaux', 2, 1, 2, {
        tags: ['saurien', 'chaman'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('grenouille_bondissante', 'Grenouille bondissante', 2, 1, 1, {
        tags: ['saurien', 'grenouille'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('tortue_anciens_recits', 'Tortue des anciens récits', 3, 1, 3, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('cracheur_fouineur', 'Cracheur fouineur', 3, 1, 2, {
        tags: ['saurien', 'cracheur'],
        onPlay: [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }],
    }),
    c('sage_lezard_temple', 'Sage lézard du temple', 4, 2, 3, {
        tags: ['saurien', 'chaman'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('crocodile_glouton', 'Crocodile glouton', 4, 3, 3, {
        tags: ['saurien', 'croco'],
        onDeath: [{ t: 'draw', n: 2 }],
    }),
    c('pretre_soleil_levant', 'Prêtre du soleil levant', 5, 2, 4, {
        tags: ['saurien', 'chaman'],
        scaling: [{ stat: 'hp', amount: 1, when: { c: 'day' } }],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('gardien_pyramide', 'Gardien de la pyramide', 6, 3, 5, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('raptor_eclaireur', 'Raptor éclaireur', 3, 2, 2, {
        tags: ['saurien', 'bete'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('dresseur_caimans', 'Dresseur de caïmans', 5, 3, 3, {
        tags: ['saurien'],
        onPlay: [
            { t: 'summon', id: 'sa_x_crocodileau', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('serpent_sentinelle', 'Serpent sentinelle', 2, 1, 2, { tags: ['saurien'], kw: ['venin'] }),
    c('iguane_dore', 'Iguane doré', 1, 2, 1, {
        tags: ['saurien'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'day' } }],
    }),
    c('crocodile_eaux_noires', 'Crocodile des eaux noires', 5, 7, 6, {
        tags: ['saurien', 'croco'],
        kw: ['rempart'],
        sleeps: 'night',
    }),
    c('tzalmeq_glyphes', 'Tzalmeq, Gardien des glyphes', 6, 4, 6, {
        tags: ['saurien', 'chaman'],
        onPlay: [{ t: 'draw', n: 3 }],
    }),
    s('eau_cenote', 'Eau sacrée du cénote', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('rite_mue', 'Rite de la mue', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('oracle_etoiles', 'Oracle des étoiles du marais', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('venin_partage', 'Venin partagé', 3, 'enemy', [{ t: 'poisonTarget' }, { t: 'draw', n: 1 }]),
    s('brume_putride', 'Brume du marais putride', 5, 'none', [{ t: 'poisonAllEnemies' }]),
];

export const RARITY_PIOCHE2_SAURIENS: Record<string, 'rare' | 'legendaire'> = {
    sa_sage_lezard_temple: 'rare',
    sa_pretre_soleil_levant: 'rare',
    sa_gardien_pyramide: 'rare',
    sa_dresseur_caimans: 'rare',
    sa_s_oracle_etoiles: 'rare',
    sa_tzalmeq_glyphes: 'legendaire',
};

export const ART_PIOCHE2_SAURIENS: [string, string][] = [
    [
        'sa_tetard_curieux',
        'Têtard curieux : têtard aux grands yeux qui colle son visage contre une bulle et regarde le spectateur, très gros plan sous l’eau.',
    ],
    [
        'sa_chamane_roseaux',
        'Chamane des roseaux : lézarde chamane debout dans les roseaux jusqu’à la taille, souffle dans une flûte de roseau, yeux fermés.',
    ],
    [
        'sa_grenouille_bondissante',
        'Grenouille bondissante : grenouille guerrière en plein saut au-dessus d’un nénuphar, pattes étirées, vue de dessous.',
    ],
    [
        'sa_tortue_anciens_recits',
        'Tortue des anciens récits : très vieille tortue dont la carapace est gravée de glyphes, avance lentement, de profil, regard sage.',
    ],
    [
        'sa_cracheur_fouineur',
        'Cracheur fouineur : lézard cracheur qui fouille un panier renversé, la tête dedans, une goutte de venin au bout de la langue.',
    ],
    [
        'sa_sage_lezard_temple',
        'Sage lézard du temple : vieux lézard en robe assis en lotus sur les marches d’un temple de pierre, plan large, jungle autour.',
    ],
    [
        'sa_crocodile_glouton',
        'Crocodile glouton : crocodile au ventre énorme allongé sur le dos au bord de l’eau, repus, un rouleau de parchemin dépasse de sa gueule.',
    ],
    [
        'sa_pretre_soleil_levant',
        'Prêtre du soleil levant : prêtre saurien en coiffe de plumes, vu de dos, bras levés vers le soleil qui se lève sur la jungle.',
    ],
    [
        'sa_gardien_pyramide',
        'Gardien de la pyramide : tortue géante en armure de pierre assise devant l’entrée d’une pyramide, contre-plongée, immobile et sévère.',
    ],
    [
        'sa_raptor_eclaireur',
        'Raptor éclaireur : raptor à plumes qui court à travers la jungle, les feuilles s’écartent devant lui, vue de face, regard perçant.',
    ],
    [
        'sa_dresseur_caimans',
        'Dresseur de caïmans : saurien musclé qui tient trois jeunes caïmans en laisse qui tirent dans tous les sens, débordé.',
    ],
    [
        'sa_serpent_sentinelle',
        'Serpent sentinelle : serpent enroulé autour d’une statue, tête dressée, langue sortie, observe le spectateur.',
    ],
    [
        'sa_iguane_dore',
        'Iguane doré : iguane couleur or qui prend le soleil sur un rocher, les yeux fermés, satisfait.',
    ],
    [
        'sa_crocodile_eaux_noires',
        'Crocodile des eaux noires : seuls les yeux et le dos d’un crocodile énorme dépassent d’une eau noire, menaçant.',
    ],
    [
        'sa_tzalmeq_glyphes',
        'Tzalmeq, Gardien des glyphes : saurien couronné de plumes devant une stèle géante couverte de glyphes lumineux, une main posée dessus, solennel.',
    ],
    [
        'sa_s_eau_cenote',
        'Eau sacrée du cénote : puits naturel dans la jungle vu de haut, l’eau turquoise brille, un rayon de lumière y plonge.',
    ],
    [
        'sa_s_rite_mue',
        'Rite de la mue : lézard qui sort de son ancienne peau comme d’un vêtement, peau neuve brillante, gros plan.',
    ],
    [
        'sa_s_oracle_etoiles',
        'Oracle des étoiles du marais : marais la nuit dont l’eau reflète des constellations en forme d’animaux, plan large.',
    ],
    [
        'sa_s_venin_partage',
        'Venin partagé : coupe de pierre où plusieurs serpents versent une goutte de venin vert, vue de côté.',
    ],
    [
        'sa_s_brume_putride',
        'Brume du marais putride : nuage vert épais qui roule sur une plaine, des ennemis s’enfuient en se bouchant le nez.',
    ],
];
