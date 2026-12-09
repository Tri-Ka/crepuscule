// Test du contrôle des coups en ligne (isLegalAction, src/engine.ts) :
//   1. aucun vrai coup n'est refusé : des parties entières entre IA, chaque coup passe le contrôle avant d'être joué ;
//   2. les coups tricheurs sont refusés : attaquer deux fois, frapper le Cœur malgré un Rempart, jouer une carte trop
//      chère ou absente, viser une case hors du plateau, poser une créature sur une case occupée.
//   node server/test/legal-moves.mjs   → code de sortie 1 si une vérification échoue

import { greedyAgent, lookaheadAgent, makeStrategist, PLAN, randomAgent } from '../../src/agents.ts';
import {
    applyAction,
    autoMulligan,
    card as cardOf,
    costOf,
    isLegalAction,
    legalActions,
    mulberry32,
    newGame,
} from '../../src/engine.ts';
import { FACTION_IDS } from '../../src/factions.ts';
import { randomDeck } from '../../src/sim.ts';

const GAMES = 240;
const AGENTS = [randomAgent, greedyAgent, lookaheadAgent, makeStrategist({ ...PLAN, budget: 5 })];

let failures = 0;

/**
 * Affiche le résultat d'une vérification et compte les échecs.
 *
 * @param {string} label
 * @param {boolean} passed
 * @param {string} detail
 */
function check(label, passed, detail) {
    console.log(`${passed ? 'OK  ' : 'ÉCHEC'} ${label} — ${detail}`);

    if (!passed) {
        failures++;
    }
}

/**
 * Nouvelle partie entre deux decks tirés au hasard, mains de départ gardées.
 *
 * @param {number} seed
 */
function startGame(seed) {
    const rng = mulberry32(seed);
    const faction = (i) => FACTION_IDS[(seed + i * 3) % FACTION_IDS.length];
    const game = newGame(randomDeck(faction(0), rng).cards, randomDeck(faction(1), rng).cards, rng);

    autoMulligan(game, 0, rng);
    autoMulligan(game, 1, rng);

    return { game, rng };
}

// ---------- 1. les vrais coups passent ----------

/** Joue des parties entières ; renvoie le nombre de coups joués et la liste des coups refusés à tort. */
function playRealGames() {
    let moves = 0;
    const refused = [];

    for (let seed = 1; seed <= GAMES; seed++) {
        const { game, rng } = startGame(seed);
        const agents = [AGENTS[seed % AGENTS.length], AGENTS[(seed + 1) % AGENTS.length]];

        for (let guard = 0; game.winner === null && guard < 3000; guard++) {
            const action = agents[game.active](game, rng);

            moves++;
            if (!isLegalAction(game, JSON.parse(JSON.stringify(action)))) {
                refused.push(action);
            }
            applyAction(game, action);
        }
    }

    return { moves, refused };
}

const real = playRealGames();
check(
    'vrais coups acceptés',
    real.refused.length === 0,
    `${real.moves} coups joués, ${real.refused.length} refusé(s)${real.refused.length ? ` : ${JSON.stringify(real.refused.slice(0, 3))}` : ''}`,
);

// ---------- 2. les coups tricheurs sont refusés ----------

/**
 * Avance une partie (IA gloutonne des deux côtés) jusqu'à ce que `wanted` trouve une situation ; null sinon.
 *
 * @param {(game: any) => any} wanted  Renvoie le coup tricheur à essayer, ou null pour continuer.
 */
function findCheat(wanted) {
    for (let seed = 1; seed <= GAMES; seed++) {
        const { game, rng } = startGame(seed);

        for (let guard = 0; game.winner === null && guard < 3000; guard++) {
            const cheat = wanted(game);
            if (cheat) {
                return { game, cheat };
            }
            applyAction(game, greedyAgent(game, rng));
        }
    }

    return null;
}

/** Créature qui vient d'attaquer et attaque encore. */
const doubleAttack = findCheat((game) => {
    const attack = legalActions(game).find((action) => action.type === 'attack');
    if (!attack) {
        return null;
    }
    applyAction(game, attack);

    return game.winner === null && game.players[game.active].board[attack.attacker]?.attacked ? attack : null;
});

/** Attaque du Cœur alors que le moteur ne l'autorise pas (un Rempart ou la 1re ligne le protège). */
const heartThroughWall = findCheat((game) => {
    const me = game.players[game.active];
    const legal = legalActions(game);
    const attacker = legal.find((action) => action.type === 'attack')?.attacker;
    const heartAllowed = legal.some(
        (action) => action.type === 'attack' && action.attacker === attacker && action.target === 'heart',
    );

    return attacker !== undefined && !heartAllowed && me.board[attacker]
        ? { type: 'attack', attacker, target: 'heart' }
        : null;
});

/** Carte trop chère pour la Lueur restante. */
const tooExpensive = findCheat((game) => {
    const me = game.players[game.active];
    const handIdx = me.hand.findIndex((id) => costOf(game, id) > me.mana);

    return handIdx >= 0 ? { type: 'play', handIdx, row: 0, slot: 0 } : null;
});

/** Sort de marque en main (piège ou bénédiction d'emplacement) et Lueur suffisante. */
function markSpellInHand(game) {
    const me = game.players[game.active];
    const handIdx = me.hand.findIndex(
        (id) => /^(enemySlot|allySlot)$/.test(cardOf(id).target) && costOf(game, id) <= me.mana,
    );

    return handIdx >= 0 ? { handIdx, target: cardOf(me.hand[handIdx]).target } : null;
}

/** Sort de marque visant un emplacement OCCUPÉ (la marque ne se pose que sur un emplacement vide). */
const markOnOccupied = findCheat((game) => {
    const spell = markSpellInHand(game);
    if (!spell) {
        return null;
    }
    const owner = game.players[spell.target === 'enemySlot' ? 1 - game.active : game.active];
    const occupied = owner.board[0];

    return occupied ? { type: 'play', handIdx: spell.handIdx, row: occupied.row, slot: occupied.slot } : null;
});

/** Sort de marque hors du plateau, ou sans emplacement. */
const markOffBoard = findCheat((game) => {
    const spell = markSpellInHand(game);

    return spell ? { type: 'play', handIdx: spell.handIdx, row: 1, slot: 7 } : null;
});
const markNoSlot = findCheat((game) => {
    const spell = markSpellInHand(game);

    return spell ? { type: 'play', handIdx: spell.handIdx } : null;
});

/** Créature posée par-dessus une de ses créatures (avec ou sans poussée) : seul un emplacement libre est permis. */
function creatureOnOccupied(push) {
    return findCheat((game) => {
        const me = game.players[game.active];
        const handIdx = me.hand.findIndex(
            (id) => cardOf(id).kind === 'creature' && costOf(game, id) <= me.mana && !me.recalled.includes(id),
        );
        const occupied = me.board[0];

        return handIdx >= 0 && occupied
            ? { type: 'play', handIdx, row: occupied.row, slot: occupied.slot, ...(push ? { push } : {}) }
            : null;
    });
}

const cheats = [
    ['créature sur un emplacement occupé', creatureOnOccupied()],
    ['créature poussant une alliée sur l\'autre ligne', creatureOnOccupied('v')],
    ['créature poussant une alliée de côté', creatureOnOccupied(1)],
    ['attaquer deux fois', doubleAttack],
    ['marque sur un emplacement occupé', markOnOccupied],
    ['marque hors du plateau', markOffBoard],
    ['marque sans emplacement', markNoSlot],
    ['frapper le Cœur malgré la défense', heartThroughWall],
    ['carte trop chère', tooExpensive],
];

for (const [label, found] of cheats) {
    check(
        `refus : ${label}`,
        Boolean(found) && !isLegalAction(found.game, found.cheat),
        found ? 'refusé' : 'situation introuvable',
    );
}

const { game } = startGame(7);
const absent = { type: 'play', handIdx: 99, row: 0, slot: 0 };
const offBoard = { type: 'move', idx: 0, row: 0, slot: 42 };
const unknown = { type: 'gagner' };
check('refus : carte absente', !isLegalAction(game, absent), 'refusé');
check('refus : case hors du plateau', !isLegalAction(game, offBoard), 'refusé');
check('refus : coup inconnu', !isLegalAction(game, unknown) && !isLegalAction(game, null), 'refusé');

process.exit(failures ? 1 : 0);
