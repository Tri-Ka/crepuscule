// SQUELETTES — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/squelettes.ts
// (créatures à 1 PV de moins que le barème de base : la faction se relève de ses morts).

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('squelettes');

export const SQUELETTES2 = [
    // ----- 1 -----
    c('rat_mort', 'Rat crevé', 1, 1, 1, { tags: ['bete'], onDeath: [{ t: 'summon', id: sid('chauve'), n: 1 }] }),
    c('main', 'Main rampante', 1, 2, 1, { tags: ['squelette'], kw: ['raid'] }),
    c('cierge', 'Porte-cierge noir', 1, 0, 2, { tags: ['sorcier'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }),
    c('feu_fatuel', 'Feu fatuel', 1, 1, 1, { tags: ['esprit'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('frisson', 'Frisson glacial', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),

    // ----- 2 -----
    c('lancier_os', 'Lancier d’os', 2, 2, 1, {
        tags: ['squelette'],
        scaling: [atk(1, { c: 'front' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('fantome', 'Fantôme errant', 2, 2, 1, { tags: ['esprit'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('croque_mort', 'Croque-mort', 2, 1, 2, { tags: ['mortvivant'], onDeath: [{ t: 'summon', id: sid('os'), n: 2 }] }),
    c('chaman_os', 'Chaman des os', 2, 1, 2, { tags: ['sorcier'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('archer_maudit', 'Archer maudit', 2, 2, 1, { tags: ['archer', 'squelette'], kw: ['venin'] }),
    c('rempart_os', 'Muraille d’os', 2, 0, 3, {
        tags: ['squelette'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('chien_os', 'Chien squelette', 2, 2, 2, { tags: ['bete'], kw: ['raid'] }),
    s('cercueil', 'Cercueil piégé', 2, 'none', [{ t: 'summon', id: sid('spectre'), n: 1 }]),
    s('affaiblir', 'Toucher de la tombe', 2, 'enemy', [{ t: 'weakenTarget', atk: 3 }]),

    // ----- 3 -----
    c('garde_crypte', 'Garde de la crypte', 3, 2, 3, {
        tags: ['squelette'],
        kw: ['rempart', 'armure'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('sorciere_os', 'Sorcière des ossements', 3, 2, 2, { tags: ['sorcier'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('vampire_noble', 'Vampire noble', 3, 3, 2, {
        tags: ['mortvivant'],
        onPlay: [{ t: 'healHeart', n: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('cavalier_spectral', 'Cavalier spectral', 3, 3, 2, { tags: ['esprit'], kw: ['raid', 'perforant'] }),
    c('pretre_mort', 'Prêtre des morts', 3, 2, 2, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'summon', id: sid('os'), n: 1 },
            { t: 'buffAllies', atk: 0, hp: 1 },
        ],
    }),
    c('marionnettiste', 'Marionnettiste', 3, 1, 3, {
        tags: ['sorcier'],
        scaling: [atk(1, { c: 'allyTag', tag: 'squelette' })],
    }),
    c('porte_banniere', 'Porte-bannière mort', 3, 2, 3, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    s('nuit_eternelle', 'Nuit éternelle', 3, 'none', [
        { t: 'buffAllies', atk: 1, hp: 0 },
        { t: 'draw', n: 1 },
    ]),
    s('cimetiere', 'Cimetière vivant', 3, 'none', [
        { t: 'summon', id: sid('os'), n: 2 },
        { t: 'summon', id: sid('chauve'), n: 1 },
    ]),

    // ----- 4 -----
    c('baron', 'Baron vampire', 4, 4, 3, { tags: ['mortvivant'], onPlay: [{ t: 'summon', id: sid('chauve'), n: 2 }] }),
    c('golem_chair', 'Golem de chair', 4, 4, 5, { tags: ['mortvivant'], scaling: [hp(1, { c: 'dead' })] }),
    c('hurleuse', 'Hurleuse des tombes', 4, 3, 3, { tags: ['esprit'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('bourreau', 'Bourreau squelette', 4, 4, 2, {
        tags: ['squelette'],
        kw: ['perforant'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('oracle', 'Oracle des ombres', 4, 2, 3, { tags: ['sorcier'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('spectre_glace', 'Spectre de glace', 4, 3, 3, { tags: ['esprit'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    s('tempete_os', 'Tempête d’os', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'summon', id: sid('os'), n: 1 },
    ]),

    // ----- 5 -----
    c('archiliche', 'Archiliche', 5, 3, 4, { tags: ['sorcier'], onPlay: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('cavalerie', 'Cavalerie des morts', 5, 4, 3, {
        tags: ['squelette'],
        kw: ['raid'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'summon', id: sid('spectre'), n: 1 },
        ],
    }),
    c('wyrm_spectral', 'Wyrm spectral', 5, 5, 4, { tags: ['esprit'], kw: ['venin'] }),
    c('reine_vampire', 'Reine vampire', 5, 4, 4, { tags: ['mortvivant'], onPlay: [{ t: 'healHeart', n: 2 }] }),
    s('apocalypse', 'Danse macabre', 5, 'none', [
        { t: 'summonFromDeck', n: 1 },
        { t: 'buffAllies', atk: 1, hp: 1 },
    ]),

    // ----- 6 -----
    c('dracoliche', 'Dracoliche', 6, 6, 5, {
        tags: ['squelette'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('comte', 'Le Comte Sanguin', 6, 5, 5, {
        tags: ['mortvivant'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('chauve'), n: 2 }],
    }),
    c('gardien_portes', 'Gardien des portes', 6, 3, 9, { tags: ['squelette'], kw: ['rempart', 'armure'] }),
    c('esprit_ancien', 'Esprit des anciens rois', 6, 4, 6, {
        tags: ['esprit'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('ossuaire_vivant', 'Nécropole vivante', 6, 2, 7, {
        tags: ['squelette'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('golem'), n: 2 }],
    }),
];
