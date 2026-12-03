// Joueurs automatiques. Un agent choisit UNE action à la fois (placer une carte, attaquer, finir une phase…).

import { applyAction, boardPower, cloneState, isRanged, legalActions, muted, statsOf, type Rng } from './engine.ts';
import type { Action, GameState } from './types.ts';
import { CONFIG } from './config.ts';

export type Agent = (g: GameState, rng: Rng) => Action;

export const randomAgent: Agent = (g, rng) => {
  const acts = legalActions(g);
  return acts[Math.floor(rng() * acts.length)];
};

/** Le héros est protégé tant qu'il reste une créature (HEART_SHIELD), sinon tant que la 1re ligne tient. */
const shielded = (g: GameState, side: 0 | 1) => (CONFIG.HEART_SHIELD ? g.players[side].board.length > 0 : g.players[side].board.some((c) => c.row === 0));
/** Coups que ce camp peut porter au tour suivant (créatures capables d'attaquer depuis leur ligne). */
const hitters = (g: GameState, side: 0 | 1) => g.players[side].board.filter((c) => (c.row === 0 || isRanged(c) || !g.players[side].board.some((x) => x.row === 0 && x.slot === c.slot)) && statsOf(g, side, c).atk > 0).length;
const HEART_W = 14;   // valeur d'un PV de Cœur (le Cœur n'a que quelques PV)

/** Valeur d'un état du point de vue de `me` ; `threat` ajoute l'anticipation de la riposte adverse. */
function evaluate(g: GameState, me: 0 | 1, threat: boolean): number {
  if (g.winner !== null) {
    if (g.winner === 'draw') return 0;
    return g.winner === me ? 10000 : -10000;
  }
  const foe = me === 0 ? 1 : 0;
  const a = g.players[me];
  const b = g.players[foe];
  let s = HEART_W * (a.heart - b.heart) + (boardPower(g, me) - boardPower(g, foe)) + 0.6 * (a.hand.length - b.hand.length);
  // une 1re ligne tenue vaut quelque chose en soi : elle protège le Cœur et les tireurs
  s += 2 * (shielded(g, me) ? 1 : 0) - 2 * (shielded(g, foe) ? 1 : 0);
  if (threat) {
    if (!shielded(g, me)) {
      const foeHits = hitters(g, foe);
      s -= 0.4 * HEART_W * Math.min(foeHits, a.heart);
      if (foeHits >= a.heart) s -= 60; // létal possible pour l'adversaire au prochain tour
    }
    if (!shielded(g, foe)) {
      const myHits = hitters(g, me);
      s += 0.25 * HEART_W * Math.min(myHits, b.heart);
      if (myHits >= b.heart) s += 30;
    }
  }
  return s;
}

function makeGreedy(threat: boolean, repositioning = false): Agent {
  return (g, rng) =>
    muted(() => {
      const acts = legalActions(g, repositioning);
      if (acts.length === 1) return acts[0];
      const me = g.active;
      let best = acts[0];
      let bestScore = -Infinity;
      for (const a of acts) {
        let score: number;
        if (a.type === 'endTurn') {
          score = evaluate(g, me, threat); // s'arrêter là : valeur de l'état actuel
        } else {
          const sim = cloneState(g);
          applyAction(sim, a);
          score = evaluate(sim, me, threat);
        }
        score += rng() * 0.01; // départage aléatoire des égalités
        if (score > bestScore) {
          bestScore = score;
          best = a;
        }
      }
      return best;
    });
}

/** Glouton : choisit l'action qui donne le meilleur état immédiat. */
export const greedyAgent: Agent = makeGreedy(false);
/** Prudent : pareil, mais tient aussi compte de la menace adverse (létal, Rempart). */
export const lookaheadAgent: Agent = makeGreedy(true);
/** Prudent qui envisage aussi de déplacer et de rappeler ses créatures. */
export const tacticianAgent: Agent = makeGreedy(true, true);
