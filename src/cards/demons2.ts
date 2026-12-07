// DÉMONS — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/demons.ts.

import { atk, builder } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('demons');

export const DEMONS2 = [
    // ----- 1 -----
    c('flammeche', 'Flammèche', 1, 2, 1, { tags: ['demon'] }),
    c('kamikaze', 'Diablotin kamikaze', 1, 0, 1, { tags: ['diablotin'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('acolyte', 'Acolyte du chaos', 1, 1, 1, { tags: ['demoniste'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('espion', 'Espion ailé', 1, 1, 1, { tags: ['diablotin'], onDeath: [{ t: 'draw', n: 1 }] }),
    s('marque', 'Marque du démon', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }]),

    // ----- 2 -----
    c('brute', 'Brute infernale', 2, 3, 3, { tags: ['demon'] }),
    c('pretresse', 'Prêtresse du chaos', 2, 1, 1, { tags: ['demoniste'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('artificier', 'Diablotin artificier', 2, 1, 1, {
        tags: ['diablotin'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 1 }],
    }),
    c('lezard', 'Lézard de lave', 2, 2, 3, { tags: ['bete'] }),
    c('enrage', 'Enragé des abîmes', 2, 2, 2, { tags: ['demon'], scaling: [atk(1, { c: 'heartLE', n: 4 })] }),
    c('harpie', 'Harpie', 2, 2, 2, { tags: ['demon'], kw: ['raid'] }),
    c('gardienne', 'Gardienne du seuil', 2, 0, 4, { tags: ['demon'], kw: ['rempart'] }),
    s('soufre', 'Nuage de soufre', 2, 'none', [{ t: 'hitAllEnemies', n: 1 }]),
    s('offrande', 'Offrande', 2, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }]),

    // ----- 3 -----
    c('lanceur_flammes', 'Lanceur de flammes', 3, 2, 2, { tags: ['demoniste'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('tourmenteur', 'Tourmenteur', 3, 3, 3, { tags: ['demon'], scaling: [atk(1, { c: 'enemies' })] }),
    c('diablotin_geant', 'Diablotin géant', 3, 3, 2, {
        tags: ['diablotin'],
        onDeath: [{ t: 'summon', id: sid('diablotin'), n: 1 }],
    }),
    c('golem_magma', 'Golem de magma', 3, 2, 4, { tags: ['demon'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('chasseur_ames', 'Chasseur d’âmes', 3, 2, 2, { tags: ['demon'], kw: ['raid'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('cauchemar', 'Cauchemar', 3, 4, 2, { tags: ['bete'], kw: ['raid'] }),
    c('invocateur', 'Invocateur du chaos', 3, 1, 2, {
        tags: ['demoniste'],
        onPlay: [{ t: 'summon', id: sid('molosse'), n: 1 }],
    }),
    c('garde_lave', 'Garde de lave', 3, 3, 3, { tags: ['demon'], kw: ['armure'] }),
    s('fournaise', 'Fournaise', 3, 'enemy', [{ t: 'hitTarget', n: 4 }]),
    s('contrat', 'Contrat infernal', 3, 'none', [
        { t: 'summon', id: sid('diablotin'), n: 2 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 4 -----
    c('eventreur', 'Éventreur', 4, 5, 3, { tags: ['demon'], kw: ['raid'] }),
    c('sorcier_abysses', 'Sorcier des abysses', 4, 2, 3, { tags: ['demoniste'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('bete_gouffre', 'Bête du gouffre', 4, 4, 5, { tags: ['bete'] }),
    c('faucheur', 'Faucheur infernal', 4, 3, 4, {
        tags: ['demon'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'heartLE', n: 6 })],
    }),
    c('geolier', 'Démon geôlier', 4, 2, 6, { tags: ['demon'], kw: ['rempart'] }),
    c('prince_diablotin', 'Prince diablotin', 4, 2, 2, {
        tags: ['diablotin'],
        onPlay: [{ t: 'summon', id: sid('diablotin'), n: 2 }],
    }),
    s('rituel', 'Rituel de sang', 4, 'none', [{ t: 'buffAllies', atk: 2, hp: 0 }]),

    // ----- 5 -----
    c('seigneur_flammes', 'Seigneur des flammes', 5, 5, 5, {
        tags: ['demon'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('quatre_bras', 'Démon à quatre bras', 5, 5, 4, { tags: ['demon'], kw: ['perforant'] }),
    c('haute_demoniste', 'Haute démoniste', 5, 2, 4, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('chevaucheur_cauchemar', 'Chevaucheur de cauchemar', 5, 4, 4, { tags: ['demon'], kw: ['raid', 'perforant'] }),
    s('invasion', 'Invasion', 5, 'none', [
        { t: 'summon', id: sid('molosse'), n: 2 },
        { t: 'summon', id: sid('diablotin'), n: 2 },
    ]),

    // ----- 6 -----
    c('prince_tenebres', 'Le Prince des ténèbres', 6, 6, 6, {
        tags: ['demon'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'enemies' })],
    }),
    c('devoreur', 'Dévoreur d’âmes', 6, 5, 5, { tags: ['demon'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('malva', 'Malva, grande sorcière', 6, 2, 3, { tags: ['demoniste'], onPlay: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('wyrm_feu', 'Wyrm de feu', 6, 5, 5, { tags: ['bete'], onDeath: [{ t: 'hitAllEnemies', n: 2 }] }),
];
