// NAINS : lents mais durs à tuer. Armure et Rempart, forgerons qui renforcent leurs voisins,
// arbalétriers et artilleurs (tir), mineurs qui piochent, bière qui soigne le Cœur.
// Même barème que les autres factions (≈ 2c+1 points de stats pour une créature qui coûte c).

import { atk, builder } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('nains');

// Cartes invoquées (hors deck).
const APPRENTI = x('apprenti', 'Apprenti nain', 1, 2, { tags: ['nain'] });
const GOLEM = x('golem', 'Golem de pierre', 2, 3, { tags: ['golem'], kw: ['rempart'] });
const BELIER = x('belier', 'Bélier de guerre', 2, 2, { tags: ['bete'], kw: ['raid'] });
const TONNELET = x('tonnelet', 'Tonnelet de poudre', 0, 2, { tags: ['artilleur'], onDeath: [{ t: 'hitEnemy', n: 1 }] });

export const NAINS = [
    APPRENTI,
    GOLEM,
    BELIER,
    TONNELET,
    // ----- 1 -----
    c('mineur', 'Mineur', 1, 1, 1, { tags: ['mineur'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('recrue', 'Recrue barbue', 1, 1, 2, { tags: ['nain'] }),
    c('arbaletrier_novice', 'Arbalétrier novice', 1, 1, 1, {
        tags: ['arbaletrier'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('apprenti_forge', 'Apprenti forgeron', 1, 1, 2, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('bouclier', 'Porte-bouclier nain', 1, 0, 1, { tags: ['nain'], kw: ['armure'] }),
    s('biere', 'Chope de bière', 1, 'none', [
        { t: 'healHeart', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 2 -----
    c('guerrier', 'Guerrier nain', 2, 2, 3, { tags: ['nain'], kw: ['armure'] }),
    c('arbaletrier', 'Arbalétrier', 2, 2, 1, { tags: ['arbaletrier'], scaling: [atk(1, { c: 'back' })] }),
    c('forgeron', 'Forgeron', 2, 1, 3, { tags: ['forgeron'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }),
    c('foreur', 'Foreur', 2, 1, 3, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('garde_pierre', 'Garde de pierre', 2, 1, 4, { tags: ['nain'], kw: ['rempart'] }),
    c('brasseur', 'Brasseur', 2, 1, 3, { tags: ['nain'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('chevaucheur', 'Chevaucheur de bélier', 2, 2, 2, { tags: ['nain'], kw: ['raid'] }),
    s('marteau', 'Coup de marteau', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),
    s('rune_pierre', 'Rune de pierre', 1, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 0, hp: 1 }]),

    // ----- 3 -----
    c('brise_fer', 'Brise-fer', 3, 3, 3, { tags: ['nain'], kw: ['perforant'], scaling: [atk(1, { c: 'front' })] }),
    c('gardien_porte', 'Gardien de la porte', 3, 2, 5, { tags: ['nain'], kw: ['rempart'] }),
    c('arbaletrier_lourd', 'Arbalétrier lourd', 3, 3, 2, { tags: ['arbaletrier'], kw: ['perforant'] }),
    c('maitre_forgeron', 'Maître forgeron', 3, 2, 2, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    c('runiste', 'Runiste', 3, 2, 3, { tags: ['runiste'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('canon_leger', 'Canon léger', 3, 3, 3, { tags: ['artilleur'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('prospecteur', 'Prospecteur', 3, 2, 2, {
        tags: ['mineur'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('tonnelier', 'Tonnelier', 3, 2, 2, { tags: ['nain'], onPlay: [{ t: 'summon', id: sid('tonnelet'), n: 1 }] }),
    s('boucliers_runiques', 'Boucliers runiques', 3, 'none', [{ t: 'buffAllies', atk: 0, hp: 2 }]),

    // ----- 4 -----
    c('champion', 'Champion nain', 4, 4, 4, { tags: ['nain'], kw: ['armure'] }),
    c('baliste', 'Baliste naine', 4, 3, 3, {
        tags: ['artilleur'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('gardien_clan', 'Gardien du clan', 4, 4, 5, { tags: ['nain'], kw: ['rempart'] }),
    c('maitre_runes', 'Maître des runes', 4, 3, 3, {
        tags: ['runiste'],
        onPlay: [
            { t: 'buffAllies', atk: 0, hp: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('eleveuse', 'Éleveur de béliers', 4, 2, 2, {
        tags: ['nain'],
        onPlay: [{ t: 'summon', id: sid('belier'), n: 1 }],
    }),
    c('ingenieur', 'Ingénieur', 4, 1, 3, {
        tags: ['artilleur'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    s('eboulement', 'Éboulement', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),

    // ----- 5 -----
    c('thane', 'Thane de fer', 5, 4, 5, { tags: ['nain'], kw: ['armure'] }),
    c('golem_runique', 'Golem runique', 5, 4, 6, { tags: ['golem'], kw: ['rempart'] }),
    c('canonniere', 'Canonnier', 5, 4, 3, {
        tags: ['artilleur'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('gyrocoptere', 'Gyrocoptère', 5, 3, 4, { tags: ['artilleur'], kw: ['raid', 'perforant'] }),
    s('chant_forge', 'Chant de la forge', 5, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('roi_montagne', 'Le Roi sous la Montagne', 6, 5, 6, {
        tags: ['nain'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }],
    }),
    c('machine_siege', 'Machine de siège', 6, 3, 4, {
        tags: ['artilleur'],
        kw: ['rempart'],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    c('ancetre_pierre', 'Ancêtre de pierre', 6, 5, 9, { tags: ['golem'], kw: ['rempart'] }),
    c('brunhilde', 'Brunnar, le Forgeron', 6, 4, 5, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
    }),
];
