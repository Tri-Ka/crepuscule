// ELFES : archers d'élite, druides soigneurs, sylvains (arbres vivants qui protègent), rôdeurs rapides,
// force sous la lune (bonus de nuit), pioche.
// Même barème que les autres factions (≈ 2c+1 points de stats pour une créature qui coûte c).

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('elfes');

// Cartes invoquées (hors deck).
const LOUP = x('loup', 'Loup des bois', 2, 1, { tags: ['bete'], kw: ['raid'] });
const SYLVAIN = x('sylvain', 'Jeune sylvain', 1, 2, { tags: ['sylvain'], kw: ['rempart'] });
const FOLLET = x('follet', 'Feu follet', 1, 1, { tags: ['esprit'] });
const FAUCON = x('faucon', 'Faucon', 1, 1, { tags: ['bete'], kw: ['raid'] });

export const ELFES = [
    LOUP,
    SYLVAIN,
    FOLLET,
    FAUCON,
    // ----- 1 -----
    c('eclaireuse', 'Éclaireuse elfe', 1, 1, 1, { tags: ['archer'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('apprentie_archere', 'Apprentie archère', 1, 0, 1, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('pousse', 'Pousse de sylvain', 1, 0, 1, { tags: ['sylvain'], kw: ['rempart'] }),
    c('lutin', 'Lutin des bois', 1, 1, 1, { tags: ['esprit'], scaling: [atk(1, { c: 'night' })] }),
    c('fauconniere', 'Fauconnière', 1, 1, 1, { tags: ['rodeur'], onPlay: [{ t: 'summon', id: sid('faucon'), n: 1 }] }),
    s('seve', 'Sève guérisseuse', 1, 'ally', [
        { t: 'healTarget', n: 3 },
        { t: 'buffTarget', atk: 0, hp: 1 },
    ]),

    // ----- 2 -----
    c('archere', 'Archère sylvestre', 2, 2, 1, { tags: ['archer'], scaling: [atk(1, { c: 'back' })] }),
    c('rodeur', 'Rôdeur', 2, 1, 1, { tags: ['rodeur'], kw: ['raid'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('druidesse', 'Druidesse', 2, 1, 2, {
        tags: ['druide'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('gardien', 'Gardien du bosquet', 2, 1, 3, { tags: ['sylvain'], kw: ['rempart'] }),
    c('danseuse', 'Danseuse de lames', 2, 2, 2, { tags: ['rodeur'], kw: ['raid'] }),
    c('chanteur', 'Chanteur de lune', 2, 2, 1, { tags: ['druide'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('dresseuse', 'Dresseuse de loups', 2, 1, 1, {
        tags: ['rodeur'],
        onPlay: [{ t: 'summon', id: sid('loup'), n: 1 }],
    }),
    s('fleche_lune', 'Flèche de lune', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),
    s('presage', 'Présage', 1, 'none', [{ t: 'draw', n: 2 }]),

    // ----- 3 -----
    c('tireuse', 'Tireuse d’élite elfe', 3, 3, 1, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('sylvain', 'Sylvain', 3, 2, 3, {
        tags: ['sylvain'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'front' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('chevaucheur_cerf', 'Chevaucheur de cerf', 3, 3, 2, {
        tags: ['rodeur'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('druide', 'Druide du cercle', 3, 2, 2, { tags: ['druide'], onPlay: [{ t: 'summon', id: sid('sylvain'), n: 1 }] }),
    c('lame_lune', 'Lame de lune', 3, 3, 3, {
        tags: ['rodeur'],
        scaling: [atk(1, { c: 'night' }), hp(1, { c: 'night' })],
    }),
    c('enchanteresse', 'Enchanteresse', 3, 2, 2, {
        tags: ['druide'],
        onPlay: [{ t: 'summon', id: sid('follet'), n: 2 }],
    }),
    c('veilleuse', 'Veilleuse des cimes', 3, 2, 2, {
        tags: ['archer'],
        onPlay: [{ t: 'draw', n: 1 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    s('ronces', 'Ronces', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'healHeart', n: 1 },
    ]),
    s('benediction', 'Bénédiction des bois', 3, 'none', [{ t: 'buffAllies', atk: 0, hp: 2 }]),

    // ----- 4 -----
    c('maitre_archer', 'Maître archer', 4, 3, 2, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('ancien', 'Ancien des forêts', 4, 3, 5, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('chasseresse', 'Chasseresse', 4, 3, 2, {
        tags: ['rodeur'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('loup'), n: 1 }],
    }),
    c('grande_druidesse', 'Grande druidesse', 4, 2, 3, {
        tags: ['druide'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    c('licorne', 'Licorne', 4, 4, 3, { tags: ['bete'], kw: ['armure'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('sentinelle', 'Sentinelle des cimes', 4, 3, 3, { tags: ['archer'], scaling: [atk(1, { c: 'back' })] }),
    s('pluie_fleches', 'Pluie de flèches', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),

    // ----- 5 -----
    c('gardien_lune', 'Gardienne de la lune', 5, 4, 4, {
        tags: ['rodeur'],
        kw: ['armure'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('treant', 'Tréant millénaire', 5, 4, 7, { tags: ['sylvain'], kw: ['rempart'] }),
    c('archimage_elfe', 'Archimage elfe', 5, 3, 3, {
        tags: ['druide'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('cavaliere_aigle', 'Cavalière à l’aigle', 5, 4, 3, { tags: ['rodeur'], kw: ['raid', 'perforant'] }),
    s('appel_foret', 'Appel de la forêt', 5, 'none', [
        { t: 'summon', id: sid('loup'), n: 2 },
        { t: 'summon', id: sid('sylvain'), n: 1 },
    ]),

    // ----- 6 -----
    c('reine_elfe', 'Ilyra, reine des elfes', 6, 3, 4, {
        tags: ['druide'],
        onPlay: [
            { t: 'healHeart', n: 2 },
            { t: 'buffAllies', atk: 1, hp: 1 },
        ],
    }),
    c('coeur_foret', 'Cœur de la forêt', 6, 4, 8, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('sylvain'), n: 1 }],
    }),
    c('archere_legendaire', 'Sylwen, l’Archère', 6, 5, 3, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    c('dragon_vert', 'Dragon des fées', 6, 5, 5, {
        tags: ['bete'],
        kw: ['raid'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }],
    }),
];
