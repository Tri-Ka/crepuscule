// ORCS — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/orcs.ts.
// Raretés : src/cards/rarity.ts.

import { atk, builder } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('orcs');

export const ORCS2 = [
    // ----- 1 -----
    c('rat', 'Rat des tranchées', 1, 1, 1, { tags: ['bete'], kw: ['raid'] }),
    c('frondeur', 'Frondeur gobelin', 1, 1, 1, { tags: ['gobelin', 'lanceur'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('tambourineur', 'Tambour de guerre', 1, 0, 2, {
        tags: ['grunt'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('larbin', 'Larbin', 1, 1, 1, { tags: ['gobelin'], onDeath: [{ t: 'summon', id: sid('gobelin'), n: 1 }] }),
    s('grog', 'Grog', 1, 'ally', [{ t: 'buffTarget', atk: 2, hp: 1 }]),

    // ----- 2 -----
    c('hyene', 'Hyène', 2, 2, 1, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('saccageur', 'Saccageur', 2, 3, 2, { tags: ['grunt'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('sorciere', 'Sorcière des marais', 2, 1, 2, { tags: ['grunt'], kw: ['venin'] }),
    c('porte_crane', 'Porte-crâne', 2, 2, 2, {
        tags: ['grunt'],
        scaling: [atk(1, { c: 'dead' })],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('eclaireur_loup', 'Éclaireur loup', 2, 2, 2, { tags: ['bete'], kw: ['raid'] }),
    c('chaman_sang', 'Chaman de sang', 2, 2, 2, { tags: ['chaman'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('mineur', 'Mineur gobelin', 2, 1, 3, { tags: ['gobelin'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('cri', 'Cri de guerre', 2, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }]),
    s('lancer', 'Hache volante', 2, 'enemy', [{ t: 'hitTarget', n: 2 }]),

    // ----- 3 -----
    c('guerrier_os', 'Guerrier des os', 3, 3, 4, { tags: ['grunt'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('sanglier', 'Chevaucheur de sanglier', 3, 3, 2, { tags: ['bete'], kw: ['raid', 'perforant'] }),
    c('totem', 'Totem de guerre', 3, 0, 5, {
        tags: ['chaman'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('artificier', 'Artificier gobelin', 3, 2, 2, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('brute_cuirassee', 'Brute cuirassée', 3, 2, 4, { tags: ['brute'], kw: ['armure', 'rempart'] }),
    c('vautour', 'Vautour charognard', 3, 2, 2, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'dead' })] }),
    c('ecorcheur', 'Écorcheur', 3, 4, 3, { tags: ['brute'] }),
    s('fureur', 'Fureur sanguinaire', 2, 'ally', [{ t: 'buffTarget', atk: 3, hp: 2 }]),
    s('rage_noire', 'Rage noire', 3, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }, { t: 'armorTarget' }]),

    // ----- 4 -----
    c('chef_clan', 'Chef de clan', 4, 3, 3, {
        tags: ['grunt'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAdjacent', atk: 1, hp: 1 },
        ],
    }),
    c('chamane_tempete', 'Chamane des tempêtes', 5, 2, 3, {
        tags: ['chaman'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('geant', 'Géant des collines', 4, 5, 5, { tags: ['brute'] }),
    c('chasseur_tetes', 'Chasseur de têtes', 4, 3, 3, { tags: ['grunt'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('alpha', 'Alpha de la meute', 4, 3, 3, { tags: ['bete'], onPlay: [{ t: 'summon', id: sid('louveteau'), n: 2 }] }),
    c('necromancienne', 'Nécromancienne', 4, 2, 3, {
        tags: ['chaman'],
        onDeath: [{ t: 'summon', id: sid('rejeton'), n: 1 }],
    }),
    c('lame_ombre', "Lame de l'ombre", 4, 3, 2, {
        tags: ['gobelin'],
        kw: ['venin', 'raid'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    s('embuscade', 'Embuscade', 3, 'none', [{ t: 'summon', id: sid('gobelin'), n: 3 }]),

    // ----- 5 -----
    c('mammouth', 'Mammouth de guerre', 5, 5, 7, { tags: ['bete'], kw: ['rempart'] }),
    c('berserker_ancien', 'Berserker ancien', 5, 5, 4, {
        tags: ['brute'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'heartLE', n: 4 })],
    }),
    c('tyran', 'Tyran gobelin', 5, 3, 4, {
        tags: ['gobelin'],
        scaling: [atk(1, { c: 'allyTag', tag: 'gobelin' })],
        onPlay: [{ t: 'summon', id: sid('gobelin'), n: 2 }],
    }),
    c('wyrm', 'Wyrm des cendres', 5, 4, 4, { tags: ['bete'], kw: ['venin', 'raid'] }),
    s('horde', 'Appel de la horde', 3, 'none', [
        { t: 'summon', id: sid('gobelin'), n: 2 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),

    // ----- 6 -----
    c('roi_orc', 'Gorr, roi des Orcs', 6, 6, 6, { tags: ['grunt'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }),
    c('dragon_noir', 'Dragon noir', 6, 6, 5, { tags: ['bete'], kw: ['perforant', 'raid'] }),
    c('grand_mere_os', 'Grand-mère Os', 6, 4, 5, { tags: ['chaman'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('titan', 'Titan de fer', 6, 4, 9, { tags: ['brute'], kw: ['armure', 'rempart'] }),
];
