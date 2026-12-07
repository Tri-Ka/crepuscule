// ORCS : agressivité, Venin, Perforant, rage quand le Cœur est bas, force qui croît avec les morts.
// Même barème que les Humains (≈ 2c+1 points de stats par créature qui coûte c mana).

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('orcs');

// Cartes invoquées (hors deck).
const GOB = x('gobelin', 'Gobelin de service', 1, 1, { tags: ['gobelin'] });
const LOUVETEAU = x('louveteau', 'Louveteau', 2, 1, { tags: ['bete'], kw: ['raid'] });
const REJETON = x('rejeton', 'Rejeton', 2, 2, { tags: ['grunt'] });

export const ORCS = [
    GOB,
    LOUVETEAU,
    REJETON,
    // ----- valeur 1 -----
    c('gobelin', 'Gobelin pillard', 1, 1, 1, { tags: ['gobelin'], kw: ['raid'] }),
    c('grouillot', 'Grouillot', 1, 2, 1, { tags: ['gobelin', 'lanceur'] }),
    c('charognard', 'Charognard', 1, 0, 1, { tags: ['bete'], scaling: [atk(1, { c: 'dead' })] }),
    c('aboyeur', 'Aboyeur', 1, 1, 1, { tags: ['grunt'], onDeath: [{ t: 'hurtHeart', n: 1 }] }),
    c('petard', 'Pétard gobelin', 1, 1, 1, { tags: ['gobelin', 'lanceur'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),

    // ----- valeur 2 -----
    c('grunt', 'Grunt', 2, 3, 1, { tags: ['grunt'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('pillard', 'Pillard', 2, 2, 2, { tags: ['grunt'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('loup', 'Loup des cendres', 2, 2, 1, {
        tags: ['bete'],
        scaling: [atk(1, { c: 'night' }), atk(1, { c: 'allyTag', tag: 'bete' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('enrage', 'Enragé', 2, 2, 2, { tags: ['grunt'], scaling: [atk(2, { c: 'heartLE', n: 2 })] }),
    c('empoisonneur', 'Gobelin empoisonneur', 2, 1, 1, { tags: ['gobelin'], kw: ['venin'] }),
    c('chaman', 'Chaman du clan', 2, 1, 1, {
        tags: ['chaman'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAdjacent', atk: 1, hp: 0 },
        ],
        scaling: [hp(1, { c: 'back' }), atk(1, { c: 'night' })],
    }),
    c('lanceur', 'Lanceur de javelots', 2, 2, 1, {
        tags: ['archer', 'grunt'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        scaling: [atk(1, { c: 'back' }), hp(1, { c: 'night' })],
    }),
    c('fossoyeur', 'Fossoyeur', 2, 1, 2, { tags: ['grunt'], scaling: [atk(1, { c: 'dead' })] }),
    c('nid', 'Nid de gobelins', 2, 1, 2, {
        tags: ['gobelin'],
        onDeath: [{ t: 'summon', id: sid('gobelin'), n: 2 }],
        scaling: [hp(1, { c: 'night' })],
    }),
    c('jeune_brute', 'Jeune brute', 2, 2, 2, { tags: ['brute'], scaling: [atk(1, { c: 'adjAlly' })] }),

    // ----- valeur 3 -----
    c('brute', 'Brute', 3, 3, 2, {
        tags: ['brute'],
        scaling: [atk(1, { c: 'front' })],
        kw: ['rempart'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('cavalier', 'Cavalier de loups', 3, 3, 3, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('chef', 'Chef de guerre', 3, 2, 3, { tags: ['grunt'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }),
    c('assassin', 'Assassin gobelin', 3, 2, 1, { tags: ['gobelin'], kw: ['venin', 'raid'] }),
    c('necro', 'Nécromancien orc', 3, 2, 3, {
        tags: ['chaman'],
        scaling: [hp(1, { c: 'back' }), atk(1, { c: 'dead' })],
    }),
    c('hurleur', 'Hurleur', 3, 3, 3, {
        tags: ['grunt'],
        onPlay: [{ t: 'hurtHeart', n: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('berserker', 'Berserker', 3, 2, 2, {
        tags: ['grunt'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'front' }), atk(1, { c: 'night' }), atk(2, { c: 'heartLE', n: 2 })],
    }),
    c('ecraseur', 'Écraseur', 3, 3, 3, {
        tags: ['brute'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        scaling: [hp(1, { c: 'night' })],
    }),
    c('dresseur', 'Dresseur de loups', 3, 2, 2, {
        tags: ['grunt'],
        onPlay: [{ t: 'summon', id: sid('louveteau'), n: 1 }],
    }),

    // ----- valeur 4 -----
    c('ogre', 'Ogre', 4, 5, 5, { tags: ['brute'], scaling: [atk(1, { c: 'front' })] }),
    c('boucher', 'Boucher', 4, 3, 3, { tags: ['brute'], scaling: [atk(1, { c: 'dead' })] }),
    c('maitre_poison', 'Maître des poisons', 4, 2, 3, {
        tags: ['chaman'],
        scaling: [hp(1, { c: 'back' })],
        kw: ['venin'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('wyvern', 'Wyvern', 4, 3, 3, { tags: ['bete'], kw: ['raid', 'perforant'], scaling: [atk(1, { c: 'night' })] }),
    c('bombardier', 'Bombardier gobelin', 5, 2, 2, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }],
    }),
    c('matriarche', 'Matriarche', 4, 3, 4, { tags: ['bete'], onPlay: [{ t: 'summon', id: sid('rejeton'), n: 1 }] }),

    // ----- valeur 5 -----
    c('seigneur_horde', 'Seigneur de la horde', 5, 4, 4, {
        tags: ['grunt'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 0 },
            { t: 'summon', id: sid('gobelin'), n: 1 },
        ],
    }),
    c('chef_meute', 'Chef de meute', 5, 3, 4, { tags: ['bete'], onPlay: [{ t: 'summonFromDeck', n: 1 }] }),
    c('troll', 'Troll des cavernes', 5, 4, 4, { tags: ['brute'], scaling: [hp(1, { c: 'front' })], kw: ['rempart'] }),
    c('devoreur', "Dévoreur d'âmes", 5, 3, 4, {
        tags: ['brute'],
        scaling: [atk(1, { c: 'dead' }), hp(1, { c: 'dead' })],
    }),

    // ----- sorts -----
    s('butin', 'Butin de guerre', 1, 'ally', [
        { t: 'buffTarget', atk: 1, hp: 0 },
        { t: 'draw', n: 1 },
    ]),
    s('hache', 'Lancer de hache', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),
    c('detrousseur', 'Détrousseur gobelin', 2, 2, 2, { tags: ['gobelin'], onDeath: [{ t: 'draw', n: 1 }] }),
    s('poison', 'Lame empoisonnée', 2, 'enemy', [{ t: 'killTargetIfHpLE', n: 2 }]),
    s('pillage', 'Pillage', 1, 'none', [
        { t: 'hurtHeart', n: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('massacre', 'Massacre', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),
];
