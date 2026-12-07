// ELFES — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/elfes.ts.

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('elfes');

export const ELFES2 = [
    // ----- 1 -----
    c('chouette', 'Chouette messagère', 1, 1, 1, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('cueilleuse', 'Cueilleuse de baies', 1, 0, 2, { tags: ['druide'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('frondeuse', 'Frondeuse elfe', 1, 1, 1, { tags: ['archer'], kw: ['raid'] }),
    c('racine', 'Racine griffue', 1, 1, 2, { tags: ['sylvain'], scaling: [hp(1, { c: 'front' })] }),
    s('rosee', 'Rosée de l’aube', 1, 'ally', [{ t: 'buffTarget', atk: 1, hp: 1 }]),

    // ----- 2 -----
    c('pisteur', 'Pisteur', 2, 2, 1, { tags: ['rodeur'], kw: ['raid'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('archer_vent', 'Archer du vent', 2, 2, 1, { tags: ['archer'], kw: ['perforant'] }),
    c('dryade', 'Dryade', 2, 1, 3, { tags: ['druide'], onPlay: [{ t: 'summon', id: sid('follet'), n: 1 }] }),
    c('gardienne', 'Gardienne des clairières', 2, 1, 3, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('panthere', 'Panthère des ombres', 2, 3, 1, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('herboriste', 'Herboriste', 2, 1, 2, { tags: ['druide'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }),
    c('sanglier_elfe', 'Sanglier des bois', 2, 2, 1, {
        tags: ['bete'],
        scaling: [atk(1, { c: 'front' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    s('lierre', 'Lierre étrangleur', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'weakenTarget', atk: 1 },
    ]),
    s('lucioles', 'Nuée de lucioles', 2, 'none', [{ t: 'summon', id: sid('follet'), n: 2 }]),

    // ----- 3 -----
    c('sentinelle_chene', 'Sentinelle de chêne', 3, 2, 4, { tags: ['sylvain'], kw: ['rempart', 'armure'] }),
    c('archere_lune', 'Archère de la lune', 3, 2, 2, {
        tags: ['archer'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('maitre_bete', 'Maître des bêtes', 3, 2, 2, {
        tags: ['rodeur'],
        onPlay: [
            { t: 'summon', id: sid('loup'), n: 1 },
            { t: 'summon', id: sid('faucon'), n: 1 },
        ],
    }),
    c('chamane_fleurs', 'Chamane des fleurs', 3, 2, 2, {
        tags: ['druide'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'buffAllies', atk: 0, hp: 1 },
        ],
    }),
    c('lame_vent', 'Lame du vent', 3, 3, 2, { tags: ['rodeur'], kw: ['raid'] }),
    c('ours', 'Ours des montagnes', 3, 3, 3, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('flutiste', 'Flûtiste des bois', 3, 2, 3, { tags: ['druide'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('epines', 'Bouclier d’épines', 3, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 2 }]),
    s('vent', 'Vent des cimes', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 4 -----
    c('druide_ours', 'Druide-ours', 4, 4, 4, { tags: ['druide'] }),
    c('tireuse_elite', 'Œil-de-faucon', 4, 3, 2, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    c('cerf_blanc', 'Cerf blanc', 4, 3, 4, { tags: ['bete'], onPlay: [{ t: 'healHeart', n: 2 }] }),
    c('chantelame', 'Chantelame', 4, 4, 3, { tags: ['rodeur'], kw: ['raid'], scaling: [atk(1, { c: 'adjAlly' })] }),
    c('bosquet', 'Bosquet sacré', 4, 1, 6, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('sylvain'), n: 1 }],
    }),
    c('archere_montee', 'Archère montée', 4, 3, 3, { tags: ['archer'], kw: ['raid'] }),
    s('lune_pleine', 'Pleine lune', 4, 'none', [{ t: 'buffAllies', atk: 2, hp: 0 }]),

    // ----- 5 -----
    c('gardien_ancien', 'Gardien millénaire', 5, 3, 7, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 2 }],
    }),
    c('tempete', 'Mage des tempêtes', 5, 2, 4, {
        tags: ['druide'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    c('griffon_elfe', 'Griffon des cimes', 5, 5, 3, { tags: ['bete'], kw: ['raid', 'perforant'] }),
    c('meute', 'Cheffe de meute', 5, 3, 4, { tags: ['rodeur'], onPlay: [{ t: 'summon', id: sid('loup'), n: 2 }] }),
    s('renouveau', 'Renouveau', 5, 'none', [
        { t: 'healHeart', n: 2 },
        { t: 'buffAllies', atk: 1, hp: 1 },
    ]),

    // ----- 6 -----
    c('phenix', 'Phénix sylvestre', 6, 5, 4, { tags: ['bete'], kw: ['raid'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('roi_cerf', 'Le Roi Cerf', 6, 5, 6, { tags: ['bete'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }),
    c('maitresse_arc', 'Maîtresse de l’arc', 6, 3, 3, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }],
    }),
    c('arbre_monde', 'L’Arbre-Monde', 6, 3, 10, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'healHeart', n: 2 }],
    }),
    c('dragon_lune', 'Dragon de lune', 6, 6, 5, {
        tags: ['bete'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'night' })],
    }),
];
