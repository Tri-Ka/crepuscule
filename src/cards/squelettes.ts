// SQUELETTES : armée de morts menée par des sorciers squelettes. Les morts reviennent (invocations à la mort),
// force qui croît avec les morts, malédictions (−ATQ), drain du Cœur, tirs de sorciers.
// Même barème que les autres factions (≈ 2c+1 points de stats pour une créature qui coûte c).

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('squelettes');

// Cartes invoquées (hors deck).
const OS = x('os', 'Squelette ranimé', 1, 1, { tags: ['squelette'] });
const SPECTRE = x('spectre', 'Spectre', 2, 1, { tags: ['esprit'], kw: ['raid'] });
const GOLEM = x('golem', 'Golem d’os', 2, 2, { tags: ['squelette'], kw: ['rempart'] });
const CHAUVE = x('chauve', 'Nuée de chauves-souris', 1, 1, { tags: ['bete'], kw: ['raid'] });

export const SQUELETTES = [
    OS,
    SPECTRE,
    GOLEM,
    CHAUVE,
    // ----- 1 -----
    c('squelette', 'Squelette', 1, 1, 1, { tags: ['squelette'] }),
    c('rampant', 'Rampant d’os', 1, 1, 1, { tags: ['squelette'], onDeath: [{ t: 'summon', id: sid('os'), n: 1 }] }),
    c('apprenti', 'Apprenti nécromant', 1, 1, 1, { tags: ['sorcier'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('vampire', 'Chauve-souris vampire', 1, 1, 1, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('crane', 'Crâne hurleur', 1, 0, 1, { tags: ['squelette'], kw: ['rempart'] }),
    s('malediction', 'Malédiction', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }]),

    // ----- 2 -----
    c('guerrier', 'Guerrier squelette', 2, 2, 1, { tags: ['squelette'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('archer', 'Archer squelette', 2, 2, 1, { tags: ['archer', 'squelette'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('fossoyeur', 'Fossoyeur maudit', 2, 1, 1, {
        tags: ['squelette'],
        onPlay: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('goule', 'Goule', 2, 2, 1, { tags: ['mortvivant'], scaling: [atk(1, { c: 'dead' })] }),
    c('porte_tombe', 'Porte-tombe', 2, 1, 2, {
        tags: ['squelette'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'front' })],
    }),
    c('acolyte', 'Acolyte de l’ombre', 2, 2, 1, { tags: ['sorcier'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('zombie', 'Zombie', 2, 2, 2, {
        tags: ['mortvivant'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
        scaling: [atk(-1, { c: 'day' })],
    }),
    s('grimoire', 'Grimoire interdit', 2, 'none', [{ t: 'draw', n: 2 }]),
    s('drain', 'Drain de vie', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 3 -----
    c('chevalier_noir', 'Chevalier noir', 3, 3, 2, {
        tags: ['squelette'],
        scaling: [atk(1, { c: 'night' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('sorcier', 'Sorcier squelette', 4, 2, 1, {
        tags: ['sorcier'],
        scaling: [atk(-1, { c: 'front' })],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'hitAllEnemies', n: 1 },
        ],
    }),
    c('banshee', 'Banshee', 3, 1, 2, { tags: ['esprit'], kw: ['raid'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('ossuaire', 'Ossuaire', 3, 0, 4, {
        tags: ['squelette'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 2 }],
    }),
    c('necrophage', 'Nécrophage', 3, 2, 2, {
        tags: ['mortvivant'],
        scaling: [atk(1, { c: 'dead' }), hp(1, { c: 'dead' })],
    }),
    c('cavalier_mort', 'Cavalier mort', 3, 3, 2, {
        tags: ['squelette'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'front' })],
    }),
    c('maitre_chauves', 'Maîtresse des nuées', 3, 2, 1, {
        tags: ['sorcier'],
        onPlay: [{ t: 'summon', id: sid('chauve'), n: 2 }],
    }),
    s('relever', 'Relever les morts', 3, 'none', [{ t: 'summon', id: sid('os'), n: 3 }]),
    s('peste', 'Souffle de peste', 3, 'enemy', [{ t: 'poisonTarget' }, { t: 'hitTarget', n: 1 }]),

    // ----- 4 -----
    c('golem_os', 'Colosse d’os', 4, 4, 4, { tags: ['squelette'], onDeath: [{ t: 'summon', id: sid('golem'), n: 1 }] }),
    c('liche_mineure', 'Liche mineure', 4, 3, 2, { tags: ['sorcier'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('faucheur', 'Faucheur', 4, 4, 2, { tags: ['esprit'], kw: ['perforant'], scaling: [atk(1, { c: 'dead' })] }),
    c('chevaliere_spectrale', 'Chevalière spectrale', 4, 3, 3, {
        tags: ['esprit'],
        kw: ['armure'],
        onPlay: [{ t: 'summon', id: sid('spectre'), n: 1 }],
    }),
    c('embaumeur', 'Embaumeur', 4, 2, 3, { tags: ['sorcier'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }),
    c('ombre', 'Ombre rampante', 4, 3, 3, { tags: ['esprit'], kw: ['raid'] }),
    s('moisson', 'Moisson d’âmes', 4, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),

    // ----- 5 -----
    c('dragon_os', 'Dragon d’os', 5, 5, 4, { tags: ['squelette'], kw: ['perforant'] }),
    c('necromancienne', 'Grande nécromancienne', 5, 3, 3, {
        tags: ['sorcier'],
        onPlay: [{ t: 'summon', id: sid('os'), n: 2 }],
        scaling: [atk(1, { c: 'allyTag', tag: 'squelette' })],
    }),
    c('chevalier_mort', 'Chevalier de la mort', 5, 4, 4, {
        tags: ['squelette'],
        kw: ['armure'],
        onDeath: [{ t: 'summon', id: sid('spectre'), n: 1 }],
    }),
    c('abomination', 'Abomination', 5, 5, 5, { tags: ['mortvivant'], kw: ['venin'] }),
    s('armee', 'Armée des morts', 5, 'none', [{ t: 'summonFromDeck', n: 2 }]),

    // ----- 6 -----
    c('liche', 'Mortifer, la Liche', 6, 4, 5, { tags: ['sorcier'], onPlay: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('roi_squelette', 'Le Roi squelette', 6, 5, 5, {
        tags: ['squelette'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'summon', id: sid('os'), n: 1 },
        ],
    }),
    c('faucheuse', 'La Grande Faucheuse', 6, 6, 4, { tags: ['esprit'], kw: ['raid', 'perforant'] }),
    c('titan_os', 'Titan des ossuaires', 6, 4, 7, {
        tags: ['squelette'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: sid('golem'), n: 2 }],
    }),
];
