// HUMAINS : voisinage, Rempart, Armure, soins, renforts invoqués.
// Barème de départ (à ajuster par simulation) : une créature qui coûte c mana a ≈ 2c+1 points
// de stats (ATQ+PV) ; les mots-clés et effets se paient en points de stats.

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, summoned: x, sid } = builder('humains');

// Cartes invoquées (hors deck) — à définir avant les cartes qui les invoquent.
const RECRUE = x('recrue', 'Recrue', 1, 1, { tags: ['soldat'] });
const CHIEN = x('chien', 'Chien de guerre', 2, 1, { tags: ['chien'], kw: ['raid'] });
const ESPRIT = x('esprit', 'Esprit gardien', 1, 1, { tags: ['esprit'], kw: ['armure'] });
const POULE = x('poule', 'Poule guerrière', 1, 1, { tags: ['soldat'] }); // celle du Fermier : mêmes stats que la Recrue

export const HUMAINS = [
    RECRUE,
    CHIEN,
    ESPRIT,
    POULE,
    // ----- valeur 1 -----
    c('milicien', 'Milicien', 1, 1, 1, { tags: ['soldat'], scaling: [atk(1, { c: 'adjTag', tag: 'soldat' })] }),
    c('novice', "Novice de l'ordre", 1, 1, 2, {
        tags: ['clerc'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
        scaling: [atk(1, { c: 'day' })],
    }),
    c('archer_novice', 'Archer novice', 1, 1, 1, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),

    // ----- valeur 2 -----
    c('fantassin', 'Fantassin', 2, 2, 3, { tags: ['soldat'], scaling: [atk(1, { c: 'day' })] }),
    c('garde', 'Garde de la cité', 2, 1, 3, { tags: ['soldat'], scaling: [hp(1, { c: 'front' })], kw: ['rempart'] }),
    c('archer', 'Archer de la tour', 2, 1, 2, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('clerc', 'Clerc de guerre', 2, 2, 2, {
        tags: ['clerc'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAdjacent', atk: 0, hp: 1 },
        ],
    }),
    c('ecuyer', 'Écuyer', 2, 2, 2, { tags: ['soldat'], kw: ['raid'] }),
    c('porte_bouclier', 'Porte-bouclier', 2, 0, 1, { tags: ['soldat'], kw: ['armure', 'rempart'] }),
    c('fermier', 'Fermier', 2, 1, 2, {
        tags: ['paysan'],
        onPlay: [{ t: 'summon', id: sid('poule'), n: 1 }],
        scaling: [atk(1, { c: 'day' })],
    }),
    c('maitre_chien', 'Maître-chien', 2, 1, 1, { tags: ['soldat'], onPlay: [{ t: 'summon', id: sid('chien'), n: 1 }] }),
    c('vieux_soldat', 'Vieux soldat', 2, 2, 1, {
        tags: ['soldat'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'summon', id: sid('recrue'), n: 1 },
        ],
    }),
    c('heraut', 'Héraut', 3, 1, 2, {
        tags: ['clerc'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 0 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('maitre_armes', "Maître d'armes", 2, 2, 2, {
        tags: ['soldat'],
        scaling: [atk(1, { c: 'allyTag', tag: 'soldat' })],
    }),
    c('infirmier', 'Infirmier', 2, 2, 3, { tags: ['clerc'], onDeath: [{ t: 'healHeart', n: 1 }] }),

    // ----- valeur 3 -----
    c('chevalier', 'Chevalier', 3, 3, 4, { tags: ['chevalier'], scaling: [atk(1, { c: 'day' })] }),
    c('cavalier', 'Cavalier', 3, 3, 3, { tags: ['chevalier'], scaling: [atk(1, { c: 'front' })], kw: ['raid'] }),
    c('templier', 'Templier', 3, 2, 3, { tags: ['chevalier'], kw: ['armure'], scaling: [atk(1, { c: 'day' })] }),
    c('mage', 'Mage de bataille', 3, 1, 2, {
        tags: ['mage'],
        scaling: [hp(-1, { c: 'front' })],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('invocatrice', 'Invocatrice', 3, 2, 2, {
        tags: ['mage'],
        onPlay: [{ t: 'summon', id: sid('esprit'), n: 1 }],
        scaling: [hp(-1, { c: 'front' }), atk(1, { c: 'day' })],
    }),
    c('phalange', 'Phalange', 3, 2, 4, { tags: ['soldat'], scaling: [hp(1, { c: 'front' })], kw: ['rempart'] }),
    c('capitaine', 'Capitaine', 3, 2, 2, {
        tags: ['soldat'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAdjacent', atk: 1, hp: 0 },
        ],
    }),
    c('tireur', "Tireur d'élite", 3, 3, 2, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),

    // ----- valeur 4 -----
    c('garde_royal', 'Garde royal', 4, 3, 3, {
        tags: ['soldat'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'front' }), atk(1, { c: 'day' })],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('paladin', 'Paladin', 4, 3, 4, { tags: ['chevalier'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('archimage', 'Archimage', 5, 2, 2, {
        tags: ['mage'],
        scaling: [hp(-1, { c: 'front' })],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }],
    }),
    c('heros', 'Héros du royaume', 4, 3, 3, {
        tags: ['chevalier'],
        scaling: [atk(1, { c: 'adjAlly' }), hp(1, { c: 'adjAlly' })],
    }),
    c('baliste', 'Baliste', 4, 4, 3, { tags: ['archer'], scaling: [atk(1, { c: 'back' })], kw: ['perforant'] }),
    c('capitaine_garde', 'Capitaine de la garde', 4, 3, 4, {
        tags: ['soldat'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('recrue'), n: 1 }],
    }),

    // ----- valeur 5 -----
    c('champion', "Champion de l'aube", 5, 4, 3, {
        tags: ['chevalier'],
        scaling: [atk(1, { c: 'front' })],
        kw: ['armure', 'raid'],
    }),
    c('dragon', 'Chevalier-dragon', 5, 5, 5, { tags: ['chevalier'], kw: ['perforant'] }),
    c('roi', 'Le Roi', 5, 3, 4, { tags: ['roi'], scaling: [atk(1, { c: 'allies' }), hp(1, { c: 'allies' })] }),
    c('archipretre', 'Archiprêtre', 5, 3, 3, {
        tags: ['clerc'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'summon', id: sid('esprit'), n: 1 },
        ],
    }),
    c('general', 'Le Général', 5, 3, 4, { tags: ['soldat'], onPlay: [{ t: 'summonFromDeck', n: 1 }] }),

    // ----- sorts -----
    c('eclaireur', 'Éclaireur', 1, 1, 1, { tags: ['archer'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('soin', 'Mains guérisseuses', 1, 'ally', [
        { t: 'healTarget', n: 3 },
        { t: 'buffTarget', atk: 0, hp: 1 },
    ]),
    s('javelot', 'Javelot', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),
    s('depeche', 'Dépêche royale', 1, 'none', [{ t: 'draw', n: 2 }]),
    s('edit', 'Édit royal', 3, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }]),
    s('jugement', 'Jugement', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
];
