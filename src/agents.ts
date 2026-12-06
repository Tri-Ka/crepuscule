// Joueurs automatiques. Un agent choisit UNE action à la fois (placer une carte, attaquer, finir une phase…).

import { applyAction, boardPower, card, cloneState, isAsleep, isRanged, isReady, legalActions, muted, statsOf, type Rng } from './engine.ts';
import type { Action, GameState } from './types.ts';
import { CONFIG } from './config.ts';

export type Agent = (g: GameState, rng: Rng) => Action;

export const randomAgent: Agent = (g, rng) => {
  const acts = legalActions(g);
  return acts[Math.floor(rng() * acts.length)];
};

/** Le héros est protégé tant qu'aucune colonne n'est vide sur les deux lignes (HEART_SHIELD : brèche) ou qu'un Rempart le couvre,
 *  sinon tant que la 1re ligne tient. */
const shielded = (g: GameState, side: 0 | 1) => (CONFIG.HEART_SHIELD ? guarded(g, side) : g.players[side].board.some((c) => c.row === 0));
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

/** Létal : si assez de créatures prêtes peuvent frapper le Cœur adverse (1 PV par coup) pour l'achever ce tour-ci, on frappe le Cœur,
 *  sans s'attarder sur les créatures (la valeur « menace » de l'évaluation sous-estime sinon le coup final). */
function lethalStrike(g: GameState, acts: Action[]): Action | null {
  const hits = acts.filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack' && a.target === 'heart');
  if (!hits.length) return null;
  const strikers = new Set(hits.map((a) => a.attacker)).size;
  return strikers >= g.players[g.active === 0 ? 1 : 0].heart ? hits[0] : null;
}

function makeGreedy(threat: boolean, repositioning = false): Agent {
  return (g, rng) =>
    muted(() => {
      const acts = legalActions(g, repositioning);
      if (acts.length === 1) return acts[0];
      const kill = lethalStrike(g, acts);
      if (kill) return kill;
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
// ---------- Tacticien : sait où placer ses créatures et quand les rappeler ----------


/** Cœur à l'abri : aucune colonne vide sur les deux lignes (brèche), ou un Rempart qui couvre le Cœur. */
function guarded(g: GameState, side: 0 | 1): boolean {
  const b = g.players[side].board;
  if (b.some((c) => card(c.cardId).keywords.includes('rempart'))) return true;
  for (let s = 0; s < CONFIG.ROW_SIZE; s++) if (!b.some((c) => c.slot === s)) return false;
  return true;
}

/** Ce que rapporte l'effet d'arrivée d'une carte (rejoué si on la rappelle puis la repose), en points de stats. */
function onPlayValue(id: string): number {
  let v = 0;
  for (const e of card(id).onPlay ?? []) {
    const n = 'n' in e ? e.n : 1;
    switch (e.t) {
      case 'summon': { const x = card(e.id); v += n * (x.atk + x.hp); break; }
      case 'summonFromDeck': v += n * 4; break;
      case 'hitEnemy': case 'hitTarget': v += 1.5 * n; break;
      case 'hitAllEnemies': v += 3 * n; break;
      case 'hurtHeart': v += 0.5 * HEART_W * n; break;
      case 'healHeart': v += 0.3 * HEART_W * n; break;
      case 'draw': case 'returnFromGrave': v += 1.5 * n; break;
      case 'reviveFromGrave': v += 3 * n; break;
      case 'buffAdjacent': v += 2 * (e.atk + e.hp); break;
      case 'buffAllies': v += 3 * (e.atk + e.hp); break;
      case 'buffTarget': v += e.atk + e.hp; break;
      case 'killTargetIfHpLE': case 'bounceEnemy': case 'bounceTarget': v += 3; break;
      case 'buffSelf': break;   // le bonus repart avec la créature
      default: v += 1;
    }
  }
  return v;
}
// carte rappelée : effet d'arrivée à rejouer (×0,8) et corps à reposer (×0,5) ; réglé en simulation (≈ 1 rappel toutes
// les 3 parties, sur des créatures à effet d'arrivée : soin, tir, invocation…)
const RECALL_K = 0.8, RECALL_B = 0.5;

/** Valeur d'une carte en main. */
// (essais : compter le coût ou l'effet d'entrée d'une carte en main affaiblit le bot ; une valeur fixe joue mieux)
const handValue = (_id: string) => 0.6;

/** Créature que l'adversaire pourra sans doute abattre à son prochain tour (atteignable, et assez de force en face). */
function doomed(g: GameState, side: 0 | 1, i: number): boolean {
  const foe = side === 0 ? 1 : 0, mine = g.players[side].board, c = mine[i];
  const hp = statsOf(g, side, c).hp - c.damage;
  const exposed = c.row === 0 || !mine.some((x) => x.row === 0 && x.slot === c.slot);
  let best = 0;
  for (const f of g.players[foe].board) {
    if (!exposed && !isRanged(f)) continue;
    best = Math.max(best, statsOf(g, foe, f).atk);
  }
  return best >= hp;
}

function evaluateTactic(g: GameState, me: 0 | 1): number {
  if (g.winner !== null) return g.winner === 'draw' ? 0 : g.winner === me ? 10000 : -10000;
  const foe = me === 0 ? 1 : 0, a = g.players[me], b = g.players[foe];
  let s = HEART_W * (a.heart - b.heart) + (boardPower(g, me) - boardPower(g, foe));
  s += a.hand.reduce((t, id) => t + handValue(id), 0) - 0.6 * b.hand.length;
  // carte rappelée ce tour-ci : son effet d'arrivée pourra être rejoué (moins la Lueur qu'il faudra pour la reposer)
  for (const id of a.recalled ?? []) if (a.hand.includes(id)) s += Math.max(0, RECALL_K * onPlayValue(id) + RECALL_B * (card(id).atk + card(id).hp) - 0.4 * card(id).cost);
  // brèches : un Cœur à découvert prend des coups
  const meOpen = !guarded(g, me), foeOpen = !guarded(g, foe);
  s += (meOpen ? -6 : 2) - (foeOpen ? -6 : 2);
  if (meOpen) {
    const foeHits = hitters(g, foe);
    s -= 0.8 * HEART_W * Math.min(foeHits, a.heart);
    if (foeHits >= a.heart) s -= 80;
  }
  if (foeOpen) {
    const myHits = hitters(g, me);
    s += 0.4 * HEART_W * Math.min(myHits, b.heart);
    if (myHits >= b.heart) s += 30;
  }
  a.board.forEach((c, i) => {
    const st = statsOf(g, me, c), v = st.atk + Math.max(0, st.hp - c.damage);
    // créature promise à la mort : elle ne vaut plus que la moitié (le rappel la sauve dans la main)
    if (c.row === 0 || !isRanged(c)) { if (doomed(g, me, i)) s -= 0.25 * v; }
    else if (doomed(g, me, i)) s -= 0.15 * v;
    // placement : un tireur est mieux derrière, un combattant devant (ou derrière avec la voie libre)
    if (isRanged(c) && c.row === 0) s -= 1.2;
    if (!isRanged(c) && c.row === 1 && a.board.some((x) => x.row === 0 && x.slot === c.slot)) s -= 0.8;
    if (card(c.cardId).keywords.includes('rempart') && c.row === 1) s -= 0.6;
    // affaiblie (malédiction) ou endormie : moins utile qu'il n'y paraît
    if (c.buffAtk < 0) s -= 0.5 * -c.buffAtk;
    if (isAsleep(g, c)) s -= 0.4 * st.atk;
  });
  return s;
}

/** Prudent qui déplace et rappelle ses créatures à bon escient : il comble ses brèches, met ses tireurs à l'abri,
 *  et rappelle en fin de tour une créature condamnée, affaiblie ou dont l'effet d'entrée vaut d'être rejoué.
 *  Il n'en déplace ni n'en rappelle une qui peut encore attaquer ce tour-ci. */
export const tacticianAgent: Agent = (g, rng) =>
  muted(() => {
    const me = g.active, board = g.players[me].board;
    const acts = legalActions(g, true).filter((a) => (a.type !== 'move' && a.type !== 'recall') || !isReady(g, board[a.idx]));
    if (acts.length === 1) return acts[0];
    const kill = lethalStrike(g, acts);
    if (kill) return kill;
    let best = acts[0], bestScore = -Infinity;
    for (const a of acts) {
      let score: number;
      if (a.type === 'endTurn') score = evaluateTactic(g, me);
      else { const sim = cloneState(g); applyAction(sim, a); score = evaluateTactic(sim, me); }
      if (a.type === 'move' || a.type === 'recall') score -= 0.3;   // pas de va-et-vient pour rien
      score += rng() * 0.01;
      if (score > bestScore) { bestScore = score; best = a; }
    }
    return best;
  });
