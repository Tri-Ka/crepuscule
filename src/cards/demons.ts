// DÉMONS : feu et chaos. Diablotins qui explosent en mourant, démonistes (tir), feu sur tout le plateau,
// démons plus forts quand ton Cœur est bas (pacte).
// Même barème que les autres factions (≈ 2c+1 points de stats pour une créature qui coûte c).

import { atk, builder } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('demons');

// Cartes invoquées (hors deck).
const DIABLOTIN = x('diablotin', 'Diablotin', 1, 1, { tags: ['diablotin'], onDeath: [{ t: 'hitEnemy', n: 1 }] });
const MOLOSSE = x('molosse', 'Molosse infernal', 2, 1, { tags: ['bete'], kw: ['raid'] });

export const DEMONS = [
    DIABLOTIN,
    MOLOSSE,
    // ----- 1 -----
    c('farceur', 'Diablotin farceur', 1, 1, 1, { tags: ['diablotin'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('cultiste', 'Cultiste', 1, 1, 1, { tags: ['demoniste'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('larve', 'Larve de feu', 1, 2, 1, { tags: ['demon'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('chapardeur', 'Diablotin chapardeur', 1, 0, 1, { tags: ['diablotin'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('chien', 'Chien des enfers', 1, 1, 1, { tags: ['bete'], kw: ['raid'] }),
    s('brasier', 'Brasier', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),

    // ----- 2 -----
    c('demon_mineur', 'Démon mineur', 2, 2, 3, { tags: ['demon'], scaling: [atk(1, { c: 'heartLE', n: 6 })] }),
    c('demoniste_novice', 'Démoniste novice', 2, 1, 2, { tags: ['demoniste'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('invocatrice', 'Invocatrice', 2, 1, 1, {
        tags: ['demoniste'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 1 }],
    }),
    c('gardien_flammes', 'Gardien des flammes', 2, 1, 3, { tags: ['demon'], kw: ['rempart'] }),
    c('pyromane', 'Pyromane', 2, 2, 1, { tags: ['diablotin'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('molosse', 'Molosse', 2, 3, 1, { tags: ['bete'], kw: ['raid'] }),
    c('succube', 'Succube', 2, 2, 2, { tags: ['demon'], scaling: [atk(1, { c: 'enemies' })] }),
    s('pacte', 'Pacte', 2, 'none', [{ t: 'draw', n: 2 }]),
    s('boule_feu', 'Boule de feu', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),

    // ----- 3 -----
    c('cornu', 'Démon cornu', 3, 4, 4, { tags: ['demon'] }),
    c('demoniste', 'Démoniste', 3, 1, 2, {
        tags: ['demoniste'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('garde_infernal', 'Garde infernal', 3, 2, 4, { tags: ['demon'], kw: ['rempart'] }),
    c('explosif', 'Démon explosif', 3, 2, 2, { tags: ['demon'], onDeath: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('maitre_diablotins', 'Maître des diablotins', 3, 1, 1, {
        tags: ['demoniste'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 2 }],
    }),
    c('ecorcheur', 'Écorcheur', 3, 3, 2, { tags: ['demon'], kw: ['raid', 'perforant'] }),
    c('chevaucheur', 'Chevaucheur infernal', 3, 3, 2, {
        tags: ['demon'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'heartLE', n: 4 })],
    }),
    s('pluie_feu', 'Pluie de feu', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),
    s('rage', 'Rage infernale', 3, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }]),

    // ----- 4 -----
    c('demon_fosses', 'Démon des fosses', 4, 5, 5, { tags: ['demon'] }),
    c('seigneur_diablotin', 'Seigneur diablotin', 4, 3, 3, {
        tags: ['diablotin'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 1 }],
    }),
    c('sorciere_chaos', 'Sorcière du chaos', 4, 2, 3, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('cerbere', 'Cerbère', 4, 4, 4, { tags: ['bete'], kw: ['raid'] }),
    c('bourreau', 'Bourreau', 4, 4, 4, { tags: ['demon'], kw: ['perforant'] }),
    c('gargouille', 'Gargouille', 4, 3, 5, { tags: ['demon'], kw: ['rempart'] }),
    s('flammes_enfer', 'Flammes de l’enfer', 5, 'none', [{ t: 'hitAllEnemies', n: 2 }]),

    // ----- 5 -----
    c('demon_aile', 'Démon ailé', 5, 5, 4, { tags: ['demon'], kw: ['raid'] }),
    c('archidemoniste', 'Archidémoniste', 5, 3, 3, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'hurtHeart', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('colosse_soufre', 'Colosse de soufre', 5, 4, 6, { tags: ['demon'], kw: ['rempart'] }),
    c('mere_diablotins', 'Mère des diablotins', 5, 2, 4, {
        tags: ['diablotin'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 2 }],
    }),
    s('portail', 'Portail infernal', 5, 'none', [
        { t: 'summon', id: sid('molosse'), n: 2 },
        { t: 'summon', id: sid('diablotin'), n: 1 },
    ]),

    // ----- 6 -----
    c('seigneur_abimes', 'Le Seigneur des abîmes', 6, 6, 6, {
        tags: ['demon'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'heartLE', n: 4 })],
    }),
    c('titan_lave', 'Titan de lave', 6, 5, 7, {
        tags: ['demon'],
        kw: ['rempart'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('reine_succube', 'Vesper, reine des succubes', 6, 4, 5, {
        tags: ['demon'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    c('dragon_infernal', 'Dragon infernal', 6, 5, 5, {
        tags: ['bete'],
        kw: ['raid'],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
];
