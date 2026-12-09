// HUMAINS — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/humains.ts.
// Raretés : src/cards/rarity.ts.

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('humains');

export const HUMAINS2 = [
    // ----- 1 -----
    c('tambour', 'Petit tambour', 1, 0, 2, { tags: ['soldat'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }),
    c('sentinelle', 'Sentinelle', 1, 1, 2, { tags: ['soldat'], kw: ['rempart'] }),
    c('apprentie', 'Apprentie mage', 1, 1, 1, { tags: ['mage'], scaling: [atk(1, { c: 'back' })] }),
    c('page', 'Page du roi', 1, 1, 2, { tags: ['paysan'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }),
    c('porte_lanterne', 'Porte-lanterne', 1, 1, 2, { tags: ['paysan'], scaling: [atk(1, { c: 'night' })] }),
    s('priere', 'Prière', 1, 'ally', [{ t: 'armorTarget' }, { t: 'healTarget', n: 1 }]),

    // ----- 2 -----
    c('arbaletrier', 'Arbalétrier', 2, 2, 2, { tags: ['archer'], kw: ['perforant'] }),
    c('soeur', 'Sœur hospitalière', 2, 1, 3, { tags: ['clerc'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('porte_etendard', 'Porte-étendard', 2, 1, 3, { tags: ['soldat'], onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }] }),
    c('lancier', 'Lancier', 2, 2, 1, {
        tags: ['soldat'],
        scaling: [atk(1, { c: 'front' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('veilleur', 'Veilleur de nuit', 2, 1, 3, { tags: ['soldat'], kw: ['rempart'], scaling: [atk(1, { c: 'night' })] }),
    c('fauconnier', 'Fauconnier', 2, 2, 1, { tags: ['archer'], kw: ['raid'] }),
    s('barricade', 'Barricade', 2, 'ally', [{ t: 'buffTarget', atk: 0, hp: 3 }]),
    s('fleches', 'Volée de flèches', 2, 'none', [{ t: 'hitAllEnemies', n: 1 }]),

    // ----- 3 -----
    c('moine', 'Moine guerrier', 3, 3, 2, {
        tags: ['clerc'],
        scaling: [hp(1, { c: 'day' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('chapelain', 'Chapelain', 3, 2, 2, {
        tags: ['clerc'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAdjacent', atk: 0, hp: 2 },
        ],
    }),
    c('sergent', 'Sergent recruteur', 3, 2, 3, {
        tags: ['soldat'],
        onPlay: [{ t: 'summon', id: sid('recrue'), n: 1 }],
        scaling: [atk(1, { c: 'adjTag', tag: 'soldat' })],
    }),
    c('eclaireuse', 'Éclaireuse montée', 3, 3, 2, { tags: ['chevalier'], kw: ['raid'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('ingenieur', 'Ingénieur des remparts', 3, 1, 4, {
        tags: ['soldat'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('arquebusier', 'Arquebusier', 3, 2, 2, { tags: ['archer'], kw: ['perforant'], scaling: [atk(1, { c: 'back' })] }),
    c('forgeron', 'Forgeron', 3, 2, 3, { tags: ['paysan'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] }),
    s('lumiere', 'Lumière sacrée', 2, 'ally', [
        { t: 'healTarget', n: 4 },
        { t: 'buffTarget', atk: 1, hp: 1 },
    ]),
    s('charge', 'Charge héroïque', 3, 'none', [{ t: 'buffAllies', atk: 2, hp: 0 }]),

    // ----- 4 -----
    c('chevalier_lion', 'Chevalier du Lion', 4, 4, 5, { tags: ['chevalier'], scaling: [atk(1, { c: 'day' })] }),
    c('inquisiteur', 'Inquisiteur', 4, 3, 3, { tags: ['clerc'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('pyromancienne', 'Pyromancienne', 4, 2, 3, {
        tags: ['mage'],
        scaling: [hp(-1, { c: 'front' })],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    c('bastion', 'Bastion vivant', 4, 2, 7, { tags: ['soldat'], kw: ['rempart', 'armure'] }),
    c('espion', 'Maître espion', 3, 2, 2, { tags: ['paysan'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('guerisseuse', 'Grande guérisseuse', 4, 2, 4, {
        tags: ['clerc'],
        onPlay: [{ t: 'healHeart', n: 1 }],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    s('pluie', 'Pluie de feu', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),

    // ----- 5 -----
    c('griffon', 'Chevaucheur de griffon', 5, 4, 4, { tags: ['chevalier'], kw: ['raid', 'perforant'] }),
    c('commandant', 'Commandant', 5, 3, 5, { tags: ['soldat'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }),
    c('sainte', 'Sainte guerrière', 5, 4, 4, { tags: ['clerc'], kw: ['armure'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('catapulte', 'Catapulte', 5, 4, 4, { tags: ['archer'], scaling: [atk(1, { c: 'back' })] }),
    c('paladine', "Lumière de l'aube", 5, 4, 5, {
        tags: ['chevalier'],
        onPlay: [
            { t: 'buffAllies', atk: 0, hp: 2 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    s('levee', 'Levée en masse', 4, 'none', [{ t: 'summon', id: sid('recrue'), n: 3 }]),

    // ----- 6 -----
    c('reine', 'La Reine', 6, 4, 6, {
        tags: ['roi'],
        onPlay: [
            { t: 'healHeart', n: 2 },
            { t: 'buffAllies', atk: 1, hp: 1 },
        ],
    }),
    c('grand_maitre', "Grand Maître de l'Ordre", 6, 5, 6, { tags: ['chevalier'], kw: ['armure', 'rempart'] }),
    c('archange', 'Archange', 6, 5, 5, { tags: ['esprit'], kw: ['raid', 'armure'] }),
    c('mage_supreme', 'Mage suprême', 6, 3, 4, {
        tags: ['mage'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
];
