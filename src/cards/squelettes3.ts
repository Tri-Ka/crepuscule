// SQUELETTES — extension 3 (20 cartes). Même barème que src/cards/squelettes.ts.
// Thèmes mis en avant : les morts reviennent (défausse → main ou plateau), peste (poison),
// sommeil éternel, pioche des sorciers, morts-vivants qui grandissent la nuit.

import { builder, grow } from './helpers.ts';

const { creature: c, spell: s } = builder('squelettes');

export const SQUELETTES3 = [
    // ----- 1 -----
    c('rat_pesteux', 'Rat pesteux', 1, 1, 1, { tags: ['bete'], onDeath: [{ t: 'poisonEnemy' }] }),
    c('corbeau', 'Corbeau du charnier', 1, 1, 1, { tags: ['bete'], grow: [grow('atk', 1, 'night')] }),
    s('berceuse', 'Berceuse funèbre', 1, 'enemy', [{ t: 'sleepTarget' }, { t: 'weakenTarget', atk: 1 }]),

    // ----- 2 -----
    c('deterreur', 'Déterreur', 2, 1, 1, { tags: ['squelette'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('pestifere', 'Pestiféré', 2, 1, 2, { tags: ['mortvivant'], kw: ['venin'] }),
    c('somnambule', 'Somnambule', 2, 3, 3, { tags: ['mortvivant'], sleeps: 'day', grow: [grow('atk', 1, 'night')] }),
    s('fiole', 'Fiole de peste', 1, 'enemy', [{ t: 'poisonTarget' }, { t: 'draw', n: 1 }]),

    // ----- 3 -----
    c('bibliothecaire', 'Bibliothécaire mort', 3, 2, 1, {
        tags: ['sorcier'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('marchand_sable', 'Marchand de sable', 3, 2, 3, { tags: ['sorcier'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('apothicaire', 'Apothicaire macabre', 3, 2, 2, { tags: ['sorcier'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('revenant', 'Revenant', 3, 4, 4, { tags: ['mortvivant'], sleeps: 'day', grow: [grow('atk', 1, 'night')] }),

    // ----- 4 -----
    c('exhumeur', 'Exhumeur', 4, 2, 2, { tags: ['sorcier'], onPlay: [{ t: 'returnFromGrave', n: 2 }] }),
    c('cocher', 'Cocher du corbillard', 4, 3, 3, { tags: ['squelette'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('araignee_crypte', 'Araignée de crypte', 4, 3, 3, { tags: ['bete'], kw: ['venin'] }),
    s('nuit_sans_reveil', 'Nuit sans réveil', 4, 'none', [{ t: 'sleepAllEnemies' }]),

    // ----- 5 -----
    c('sonneuse', 'Sonneuse de glas', 5, 3, 4, { tags: ['squelette'], onPlay: [{ t: 'reviveFromGrave', n: 1 }] }),
    c('ogre_mort', 'Ogre mort-vivant', 5, 4, 5, { tags: ['mortvivant'], grow: [grow('atk', 1, 'night')] }),
    s('fosse', 'Fosse commune', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),

    // ----- 6 -----
    c('ossiane', 'Ossiane, Fossoyeuse', 6, 3, 4, {
        tags: ['squelette'],
        onPlay: [
            { t: 'reviveFromGrave', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('dragon_peste', 'Dragon pestilentiel', 6, 4, 5, { tags: ['squelette'], onPlay: [{ t: 'poisonAllEnemies' }] }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_SQUELETTES3: Record<string, 'rare' | 'legendaire'> = {
    sq_marchand_sable: 'rare',
    sq_apothicaire: 'rare',
    sq_exhumeur: 'rare',
    sq_s_nuit_sans_reveil: 'rare',
    sq_sonneuse: 'rare',
    sq_s_fosse: 'rare',
    sq_ossiane: 'legendaire',
    sq_dragon_peste: 'legendaire',
};

/** Noms anglais (ids complets). */
export const NAMES_EN_SQUELETTES3: Record<string, string> = {
    sq_rat_pesteux: 'Plague Rat',
    sq_corbeau: 'Carrion Crow',
    sq_s_berceuse: 'Funeral Lullaby',
    sq_deterreur: 'Body Snatcher',
    sq_pestifere: 'Plague Bearer',
    sq_somnambule: 'Sleepwalker',
    sq_s_fiole: 'Plague Vial',
    sq_bibliothecaire: 'Dead Librarian',
    sq_marchand_sable: 'The Sandman',
    sq_apothicaire: 'Grim Apothecary',
    sq_revenant: 'Revenant',
    sq_exhumeur: 'Exhumer',
    sq_cocher: 'Hearse Driver',
    sq_araignee_crypte: 'Crypt Spider',
    sq_s_nuit_sans_reveil: 'Endless Slumber',
    sq_sonneuse: 'Knell Ringer',
    sq_ogre_mort: 'Undead Ogre',
    sq_s_fosse: 'Mass Grave',
    sq_ossiane: 'Ossiane, Gravekeeper',
    sq_dragon_peste: 'Plague Dragon',
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_SQUELETTES3: [string, string][] = [
    [
        'sq_rat_pesteux',
        'Rat pesteux : rat squelettique couvert de pustules vertes, il éternue un nuage verdâtre en souriant de toutes ses dents.',
    ],
    [
        'sq_corbeau',
        'Corbeau du charnier : corbeau déplumé perché sur un crâne, il gonfle fièrement le torse sous la pleine lune, un os dans le bec.',
    ],
    [
        'sq_s_berceuse',
        'Berceuse funèbre (sort) : squelette en robe qui joue d’une petite boîte à musique, un orc s’endort debout en bavant et lâche mollement son épée, des « Zzz » violets au-dessus de lui.',
    ],
    [
        'sq_deterreur',
        'Déterreur : squelette maigre qui sort un autre squelette d’une tombe en le tirant par le bras comme une carotte.',
    ],
    [
        'sq_pestifere',
        'Pestiféré : zombie verdâtre enroulé dans des bandages sales, nuage de mouches autour de lui, il tend la main pour serrer la tienne.',
    ],
    [
        'sq_somnambule',
        'Somnambule : zombie en chemise de nuit et bonnet de nuit qui marche les bras tendus, yeux fermés, une bougie fondue à la main.',
    ],
    [
        'sq_s_fiole',
        'Fiole de peste (sort) : main squelettique qui lance une petite fiole verte bouillonnante, tête de mort sur l’étiquette, éclaboussures toxiques.',
    ],
    [
        'sq_bibliothecaire',
        'Bibliothécaire mort : squelette à lunettes qui croule sous une pile de grimoires poussiéreux, il fait « chut » avec un doigt osseux.',
    ],
    [
        'sq_marchand_sable',
        'Marchand de sable : sorcier squelette au chapeau pointu qui souffle du sable violet scintillant depuis un sablier, l’air malicieux.',
    ],
    [
        'sq_apothicaire',
        'Apothicaire macabre : sorcier squelette derrière un comptoir couvert de flacons verts fumants, il mélange une potion avec un fémur.',
    ],
    [
        'sq_revenant',
        'Revenant : mort-vivant gris en haillons qui sort de sa tombe en s’étirant, un réveil-matin cassé à la main.',
    ],
    [
        'sq_exhumeur',
        'Exhumeur : sorcier squelette qui pêche à la ligne dans une tombe ouverte, deux crânes accrochés à l’hameçon.',
    ],
    [
        'sq_cocher',
        'Cocher du corbillard : squelette en haut-de-forme qui conduit un corbillard noir tiré par un cheval squelette, une lettre à la main.',
    ],
    [
        'sq_araignee_crypte',
        'Araignée de crypte : grosse araignée violette aux crocs dégoulinants de venin vert, accrochée à sa toile entre deux cercueils.',
    ],
    [
        'sq_s_nuit_sans_reveil',
        'Nuit sans réveil (sort) : brume violette sous la pleine lune, toute une rangée de chevaliers ronfle couchée dans l’herbe.',
    ],
    [
        'sq_sonneuse',
        'Sonneuse de glas : squelette accroché à la corde d’une énorme cloche de chapelle, des squelettes ressortent de terre au son du « DONG ».',
    ],
    [
        'sq_ogre_mort',
        'Ogre mort-vivant : énorme ogre zombie vert pâle couvert de points de suture, un gros os en guise de massue, langue pendante.',
    ],
    [
        'sq_s_fosse',
        'Fosse commune (sort) : une fosse dans un cimetière d’où jaillissent en vrac des squelettes qui se bousculent pour sortir, éclair violet.',
    ],
    [
        'sq_ossiane',
        'Ossiane, Fossoyeuse : grande squelette élégante en robe noire et voile de veuve, une pelle d’argent sur l’épaule, des morts se relèvent derrière elle.',
    ],
    [
        'sq_dragon_peste',
        'Dragon pestilentiel : dragon squelette ailé aux côtes pleines de fumée verte, il crache un grand nuage de peste sur le champ de bataille.',
    ],
];
