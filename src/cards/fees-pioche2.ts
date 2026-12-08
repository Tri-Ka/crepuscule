// Extension « Pioche 2 » des Fées : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('fees');

Object.assign(NAMES_EN, {
    fe_lutin_facteur: 'Postman Sprite',
    fe_fee_contemplative: 'Stargazing Fairy',
    fe_farfadet_chapardeur: 'Pilfering Leprechaun',
    fe_papillon_songes: 'Dream Butterfly',
    fe_marraine_clairieres: 'Godmother of the Glades',
    fe_korrigan_conteur: 'Storyteller Korrigan',
    fe_souveraine_mousserons: 'Sovereign of the Toadstools',
    fe_champignon_bavard: 'Chatty Mushroom',
    fe_luciole_guide: 'Guiding Firefly',
    fe_semeur_sommeil: 'Sleep Sower',
    fe_geant_endormi: 'Sleeping Giant',
    fe_scarabee_cuirasse: 'Armored Beetle',
    fe_fee_ronces: 'Bramble Fairy',
    fe_lutin_bibliothecaire: 'Librarian Sprite',
    fe_melisande_songes: 'Mélisande, Weaver of Dreams',
    fe_s_poussiere_etoiles: 'Stardust',
    fe_s_reve_partage: 'Shared Dream',
    fe_s_berceuse_foret: 'Forest Lullaby',
    fe_s_ronde_fees: 'Fairy Round',
    fe_s_trou_memoire: 'Memory Lapse',
});

export const PIOCHE2_FEES = [
    c('lutin_facteur', 'Lutin facteur', 1, 1, 1, { tags: ['lutin'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('fee_contemplative', 'Fée contemplative', 2, 1, 2, { tags: ['fee'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('farfadet_chapardeur', 'Farfadet chapardeur', 3, 1, 2, {
        tags: ['farfadet'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'discardEnemy', n: 1 },
        ],
    }),
    c('papillon_songes', 'Papillon des songes', 3, 2, 2, {
        tags: ['papillon', 'insecte'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }],
    }),
    c('marraine_clairieres', 'Marraine des clairières', 4, 2, 3, { tags: ['fee'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('korrigan_conteur', 'Korrigan conteur', 4, 3, 3, { tags: ['korrigan'], onDeath: [{ t: 'draw', n: 2 }] }),
    c('souveraine_mousserons', 'Souveraine des mousserons', 5, 3, 4, {
        tags: ['champignon'],
        onPlay: [
            { t: 'draw', n: 2 },
            { t: 'summon', id: 'fe_x_champignon', n: 1 },
        ],
    }),
    c('champignon_bavard', 'Champignon bavard', 1, 1, 2, { tags: ['champignon'] }),
    c('luciole_guide', 'Luciole guide', 2, 1, 1, {
        tags: ['insecte'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: 'fe_x_luciole', n: 1 }],
    }),
    c('semeur_sommeil', 'Semeur de sommeil', 3, 2, 3, { tags: ['farfadet'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('geant_endormi', 'Géant endormi', 5, 7, 7, { tags: ['geant'], kw: ['rempart'], sleeps: 'day' }),
    c('scarabee_cuirasse', 'Scarabée cuirassé', 3, 2, 4, { tags: ['insecte'], kw: ['rempart'] }),
    c('fee_ronces', 'Fée des ronces', 4, 3, 3, { tags: ['fee'], kw: ['venin'] }),
    c('lutin_bibliothecaire', 'Lutin bibliothécaire', 5, 2, 3, {
        tags: ['lutin'],
        onPlay: [{ t: 'draw', n: 2 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('melisande_songes', 'Mélisande, Tisseuse de songes', 6, 4, 5, {
        tags: ['fee'],
        onPlay: [{ t: 'draw', n: 2 }, { t: 'sleepAllEnemies' }],
    }),
    s('poussiere_etoiles', 'Poussière d’étoiles', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('reve_partage', 'Rêve partagé', 3, 'none', [{ t: 'draw', n: 2 }, { t: 'sleepEnemy' }]),
    s('berceuse_foret', 'Berceuse de la forêt', 4, 'none', [{ t: 'sleepAllEnemies' }]),
    s('ronde_fees', 'Ronde des fées', 2, 'none', [
        { t: 'summon', id: 'fe_x_champignon', n: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('trou_memoire', 'Trou de mémoire', 2, 'enemy', [{ t: 'bounceTarget' }]),
];

export const RARITY_PIOCHE2_FEES: Record<string, 'rare' | 'legendaire'> = {
    fe_marraine_clairieres: 'rare',
    fe_souveraine_mousserons: 'rare',
    fe_lutin_bibliothecaire: 'rare',
    fe_s_reve_partage: 'rare',
    fe_s_berceuse_foret: 'rare',
    fe_melisande_songes: 'legendaire',
};

export const ART_PIOCHE2_FEES: [string, string][] = [
    [
        'fe_lutin_facteur',
        'Lutin facteur : lutin à casquette qui chevauche un escargot pressé, une sacoche de feuilles-lettres, vue rasante, l’air débordé.',
    ],
    [
        'fe_fee_contemplative',
        'Fée contemplative : petite fée allongée sur un nuage de pollen, les mains derrière la tête, regarde les étoiles, sourire rêveur.',
    ],
    [
        'fe_farfadet_chapardeur',
        'Farfadet chapardeur : farfadet qui s’enfuit en courant avec une bourse volée, regarde par-dessus son épaule, rire espiègle.',
    ],
    [
        'fe_papillon_songes',
        'Papillon des songes : grand papillon aux ailes couvertes d’images de rêves qui se pose sur le nez d’un soldat endormi.',
    ],
    [
        'fe_marraine_clairieres',
        'Marraine des clairières : fée âgée et ronde qui agite une baguette, des lettres lumineuses jaillissent en spirale, bienveillante.',
    ],
    [
        'fe_korrigan_conteur',
        'Korrigan conteur : korrigan assis sur un menhir, vu de dos, raconte une histoire à des lapins et des hiboux attentifs.',
    ],
    [
        'fe_souveraine_mousserons',
        'Souveraine des mousserons : reine au chapeau de champignon géant, plan large, entourée de petits champignons qui s’inclinent.',
    ],
    [
        'fe_champignon_bavard',
        'Champignon bavard : champignon à pois avec une bouche qui parle à un escargot excédé, très gros plan.',
    ],
    [
        'fe_luciole_guide',
        'Luciole guide : luciole qui ouvre la route dans une forêt noire, sa lumière éclaire un sentier, vue de derrière.',
    ],
    [
        'fe_semeur_sommeil',
        'Semeur de sommeil : farfadet barbu qui souffle du sable doré de sa paume vers le spectateur, paupières lourdes, malicieux.',
    ],
    [
        'fe_geant_endormi',
        'Géant endormi : géant couché dans une clairière, recouvert de mousse et de fleurs, des fées font la sieste sur son ventre.',
    ],
    [
        'fe_scarabee_cuirasse',
        'Scarabée cuirassé : scarabée bleu métallique qui charge tête baissée, carapace brillante, contre-plongée.',
    ],
    [
        'fe_fee_ronces',
        'Fée des ronces : fée sombre accroupie dans un buisson d’épines, une épine empoisonnée à la main, regard dur.',
    ],
    [
        'fe_lutin_bibliothecaire',
        'Lutin bibliothécaire : lutin en équilibre sur une pile de minuscules livres, en feuillette un aussi grand que lui, lunettes de travers.',
    ],
    [
        'fe_melisande_songes',
        'Mélisande, Tisseuse de songes : fée majestueuse aux ailes de nuit étoilée, tisse un fil d’argent entre ses doigts, yeux fermés, entourée de rêves flottants.',
    ],
    [
        'fe_s_poussiere_etoiles',
        'Poussière d’étoiles : main ouverte vue en gros plan, une poussière scintillante s’envole en tourbillon.',
    ],
    [
        'fe_s_reve_partage',
        'Rêve partagé : deux dormeurs dont les bulles de rêve se rejoignent en un seul grand nuage au-dessus d’eux.',
    ],
    [
        'fe_s_berceuse_foret',
        'Berceuse de la forêt : forêt entière qui chante, arbres aux yeux mi-clos, notes de musique bleues dans l’air, plan large.',
    ],
    [
        'fe_s_ronde_fees',
        'Ronde des fées : vue de dessus d’un cercle parfait de champignons qui luisent dans l’herbe la nuit.',
    ],
    [
        'fe_s_trou_memoire',
        'Trou de mémoire : guerrier ennemi qui se gratte la tête, perdu, un point d’interrogation de lumière au-dessus de lui.',
    ],
];
