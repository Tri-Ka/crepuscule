// Joueurs automatiques. Un agent choisit UNE action à la fois (placer une carte, attaquer, finir une phase…).

import {
    applyAction,
    boardPower,
    card,
    cloneState,
    isAsleep,
    isRanged,
    isReady,
    legalActions,
    mulberry32,
    muted,
    RANGED_TAGS,
    statsOf,
    type Rng,
} from './engine.ts';
import type { Action, GameState, SlotMark } from './types.ts';
import { CONFIG } from './config.ts';

export type Agent = (g: GameState, rng: Rng) => Action;

export const randomAgent: Agent = (g, rng) => {
    const acts = legalActions(g);
    return acts[Math.floor(rng() * acts.length)];
};

/** Le héros est protégé tant qu'aucune colonne n'est vide sur les deux lignes (HEART_SHIELD : brèche) ou qu'un Rempart le couvre,
 *  sinon tant que la 1re ligne tient. */
const shielded = (g: GameState, side: 0 | 1) =>
    CONFIG.HEART_SHIELD ? guarded(g, side) : g.players[side].board.some((c) => c.row === 0);
/** Coups que ce camp peut porter au tour suivant (créatures capables d'attaquer depuis leur ligne). */
const hitters = (g: GameState, side: 0 | 1) =>
    g.players[side].board.filter(
        (c) =>
            (c.row === 0 || isRanged(c) || !g.players[side].board.some((x) => x.row === 0 && x.slot === c.slot)) &&
            statsOf(g, side, c).atk > 0,
    ).length;
const HEART_W = 14; // valeur d'un PV de Cœur (le Cœur n'a que quelques PV)

/**
 * Valeur d'une marque d'emplacement pour la créature qui s'y posera, en points de stats :
 * positive pour une bénédiction, négative pour un piège.
 * @param m marque
 */
function markValue(m: SlotMark): number {
    return (
        (m.atk ?? 0) +
        (m.hp ?? 0) +
        (m.armor ? 1.5 : 0) +
        (m.raid ? 1 : 0) -
        1.2 * (m.dmg ?? 0) -
        (m.poison ? 2 : 0) -
        (m.sleep ? 1.5 : 0)
    );
}

/**
 * Valeur des marques posées sur les deux plateaux, du point de vue de `me` : mes bénédictions et les pièges chez
 * l'adversaire comptent pour moi. Une marque ne sert que si une créature s'y pose : la 1re ligne, qu'on remplit
 * d'abord, compte plus que la 2e.
 */
function marksValue(g: GameState, me: 0 | 1): number {
    let s = 0;
    for (const side of [0, 1] as const)
        for (const m of g.players[side].marks ?? []) {
            const v = markValue(m) * (m.row === 0 ? 0.7 : 0.5);
            s += side === me ? v : -v;
        }
    return s;
}

/** Valeur d'un état du point de vue de `me` ; `threat` ajoute l'anticipation de la riposte adverse. */
function evaluate(g: GameState, me: 0 | 1, threat: boolean): number {
    if (g.winner !== null) {
        if (g.winner === 'draw') return 0;
        return g.winner === me ? 10000 : -10000;
    }
    const foe = me === 0 ? 1 : 0;
    const a = g.players[me];
    const b = g.players[foe];
    let s =
        HEART_W * (a.heart - b.heart) +
        (boardPower(g, me) - boardPower(g, foe)) +
        0.6 * (a.hand.length - b.hand.length) +
        marksValue(g, me);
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
    const hits = acts.filter(
        (a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack' && a.target === 'heart',
    );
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
            case 'summon': {
                const x = card(e.id);
                v += n * (x.atk + x.hp);
                break;
            }
            case 'summonFromDeck':
                v += n * 4;
                break;
            case 'hitEnemy':
            case 'hitTarget':
                v += 1.5 * n;
                break;
            case 'hitAllEnemies':
                v += 3 * n;
                break;
            case 'hurtHeart':
                v += 0.5 * HEART_W * n;
                break;
            case 'healHeart':
                v += 0.3 * HEART_W * n;
                break;
            case 'draw':
            case 'returnFromGrave':
                v += 1.5 * n;
                break;
            case 'reviveFromGrave':
                v += 3 * n;
                break;
            case 'buffAdjacent':
                v += 2 * (e.atk + e.hp);
                break;
            case 'buffAllies':
                v += 3 * (e.atk + e.hp);
                break;
            case 'buffTarget':
                v += e.atk + e.hp;
                break;
            case 'killTargetIfHpLE':
            case 'bounceEnemy':
            case 'bounceTarget':
                v += 3;
                break;
            case 'buffSelf':
                break; // le bonus repart avec la créature
            default:
                v += 1;
        }
    }
    return v;
}
// carte rappelée : effet d'arrivée à rejouer (×0,8) et corps à reposer (×0,5) ; réglé en simulation (≈ 1 rappel toutes
// les 3 parties, sur des créatures à effet d'arrivée : soin, tir, invocation…)
const RECALL_K = 0.8,
    RECALL_B = 0.5;

/** Valeur d'une carte en main. */
// (essais : compter le coût ou l'effet d'entrée d'une carte en main affaiblit le bot ; une valeur fixe joue mieux)
const handValue = (_id: string) => 0.6;

/** Créature que l'adversaire pourra sans doute abattre à son prochain tour (atteignable, et assez de force en face). */
function doomed(g: GameState, side: 0 | 1, i: number): boolean {
    const foe = side === 0 ? 1 : 0,
        mine = g.players[side].board,
        c = mine[i];
    const hp = statsOf(g, side, c).hp - c.damage;
    const exposed = c.row === 0 || !mine.some((x) => x.row === 0 && x.slot === c.slot);
    let best = 0;
    for (const f of g.players[foe].board) {
        if (!exposed && !isRanged(f)) continue;
        best = Math.max(best, statsOf(g, foe, f).atk);
    }
    return best >= hp;
}

/** Réglages de l'évaluation du tacticien (comparés en simulation). */
interface TacticOpts {
    smart: boolean;
    lo: number;
    dw: number;
}

/** Valeur du Cœur adverse selon ses PV : un PV retiré à un Cœur plein compte moins qu'un PV qui le rapproche de la
 *  mort (on ne fonce pas sur le Cœur à tout prix quand une créature dangereuse est à abattre). */
function foeHeartValue(h: number, lo = 0.55): number {
    const H0 = CONFIG.HEART; // valeur marginale : `lo` d'un PV à Cœur plein, 100 % près de zéro
    if (h <= H0) return HEART_W * (h - ((1 - lo) * h * h) / (2 * H0));
    return HEART_W * ((H0 * (1 + lo)) / 2) + HEART_W * lo * (h - H0);
}

/** Danger d'une créature au-delà de ses stats : ce qu'elle fera au prochain tour (force de frappe, mots-clés, croissance). */
function danger(g: GameState, side: 0 | 1, i: number): number {
    const c = g.players[side].board[i],
        cd = card(c.cardId),
        st = statsOf(g, side, c);
    let d = 0.5 * st.atk;
    for (const k of cd.keywords)
        d += k === 'venin' ? 1.5 : k === 'perforant' ? 1 : k === 'armure' ? 1 : k === 'rempart' ? 0.8 : 0.3;
    if (isRanged(c)) d += 0.5 * st.atk; // un tireur frappe sans riposte, de loin
    if ((cd.grow ?? []).length) d += 1.5;
    if (cd.onDeath.length) d -= 0.5; // la tuer déclenche son effet de mort
    return Math.max(0, d);
}

function evaluateTactic(g: GameState, me: 0 | 1, o: TacticOpts = { smart: true, lo: 0.55, dw: 1 }): number {
    if (g.winner !== null) return g.winner === 'draw' ? 0 : g.winner === me ? 10000 : -10000;
    const foe = me === 0 ? 1 : 0,
        a = g.players[me],
        b = g.players[foe];
    // course : qui achèvera l'autre le premier, au rythme actuel ? En tête, on presse le Cœur ; derrière, on reprend
    // d'abord le plateau en abattant les créatures dangereuses
    const ahead = b.heart / Math.max(1, hitters(g, me)) <= a.heart / Math.max(1, hitters(g, foe));
    let s = o.smart
        ? HEART_W * a.heart -
          foeHeartValue(b.heart, ahead ? 0.8 : o.lo) +
          (boardPower(g, me) - boardPower(g, foe)) +
          0.5 * a.board.reduce((t, _c, i) => t + danger(g, me, i), 0) -
          o.dw * b.board.reduce((t, _c, i) => t + danger(g, foe, i), 0)
        : HEART_W * (a.heart - b.heart) + (boardPower(g, me) - boardPower(g, foe));
    s += a.hand.reduce((t, id) => t + handValue(id), 0) - 0.6 * b.hand.length;
    s += marksValue(g, me); // pièges chez l'adversaire, bénédictions chez moi
    // carte rappelée ce tour-ci : son effet d'arrivée pourra être rejoué (moins la Lueur qu'il faudra pour la reposer)
    for (const id of a.recalled ?? [])
        if (a.hand.includes(id))
            s += Math.max(
                0,
                RECALL_K * onPlayValue(id) + RECALL_B * (card(id).atk + card(id).hp) - 0.4 * card(id).cost,
            );
    // brèches : un Cœur à découvert prend des coups
    const meOpen = !guarded(g, me),
        foeOpen = !guarded(g, foe);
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
        const st = statsOf(g, me, c),
            v = st.atk + Math.max(0, st.hp - c.damage);
        // créature promise à la mort : elle ne vaut plus que la moitié (le rappel la sauve dans la main)
        if (c.row === 0 || !isRanged(c)) {
            if (doomed(g, me, i)) s -= 0.25 * v;
        } else if (doomed(g, me, i)) s -= 0.15 * v;
        // placement : un tireur est mieux derrière, un combattant devant (ou derrière avec la voie libre)
        if (isRanged(c) && c.row === 0) s -= 1.2;
        if (!isRanged(c) && c.row === 1 && a.board.some((x) => x.row === 0 && x.slot === c.slot)) s -= 0.8;
        // Rempart : devant, il force toutes les attaques sur lui (il protège tout le camp) ; derrière, seulement la 2e ligne
        if (card(c.cardId).keywords.includes('rempart') && c.row === 1)
            s -= a.board.some((x) => x.row === 0 && x.slot === c.slot) ? 0.6 : 2.5;
        // affaiblie (malédiction) ou endormie : moins utile qu'il n'y paraît
        if (c.buffAtk < 0) s -= 0.5 * -c.buffAtk;
        if (isAsleep(g, c)) s -= 0.4 * st.atk;
    });
    return s;
}

/** Prudent qui déplace et rappelle ses créatures à bon escient : il comble ses brèches, met ses tireurs à l'abri,
 *  et rappelle en fin de tour une créature condamnée, affaiblie ou dont l'effet d'entrée vaut d'être rejoué.
 *  Il n'en déplace ni n'en rappelle une qui peut encore attaquer ce tour-ci. */
const makeTactician =
    (o: TacticOpts, noise: number): Agent =>
    (g, rng) =>
        muted(() => {
            const me = g.active,
                board = g.players[me].board;
            const acts = legalActions(g, true).filter(
                (a) => (a.type !== 'move' && a.type !== 'recall') || !isReady(g, board[a.idx]),
            );
            if (acts.length === 1) return acts[0];
            const kill = lethalStrike(g, acts);
            if (kill) return kill;
            let best = acts[0],
                bestScore = -Infinity;
            for (const a of acts) {
                let score: number;
                if (a.type === 'endTurn') score = evaluateTactic(g, me, o);
                else {
                    const sim = cloneState(g);
                    applyAction(sim, a);
                    score = evaluateTactic(sim, me, o);
                }
                if (a.type === 'move' || a.type === 'recall') score -= 0.3; // pas de va-et-vient pour rien
                score += rng() * noise; // un peu de jeu : entre deux coups presque égaux, pas toujours le même
                if (score > bestScore) {
                    bestScore = score;
                    best = a;
                }
            }
            return best;
        });
export const tacticianAgent: Agent = makeTactician({ smart: true, lo: 0.55, dw: 1 }, 1);
/** Ancienne version (comparaison en simulation). */
export const tacticianOldAgent: Agent = makeTactician({ smart: false, lo: 1, dw: 0 }, 0.01);
export const tacticianTest = (lo: number, dw: number, noise: number): Agent =>
    makeTactician({ smart: true, lo, dw }, noise);

// ---------- Stratège : planifie tout son tour et anticipe la riposte adverse ----------
// Plutôt que de choisir chaque action isolément (glouton), il cherche la meilleure SUITE d'actions du tour (recherche
// en faisceau), puis, pour les meilleurs plans, joue la riposte probable de l'adversaire (tacticien rapide) et garde le
// plan qui laisse la meilleure position APRÈS cette riposte. Une créature dangereuse laissée en vie frappe pendant la
// riposte : il apprend ainsi tout seul à l'abattre, au lieu de foncer sur le Cœur par réflexe.
// Il ne triche pas : la main adverse est inconnue (tirée au hasard dans ses cartes restantes) et l'ordre de son propre
// deck aussi.

interface PlanOpts {
    beam: number;
    depth: number;
    replies: number;
    samples: number; // hypothèses sur la main adverse (et l'ordre des pioches) pour juger chaque plan
    followUp: boolean; // après la riposte, joue aussi son propre tour suivant : voit les combos sur deux tours
    risk: number; // 0 = moyenne des hypothèses, 1 = pire cas : joue autour des réponses possibles
    smartReply: boolean; // riposte adverse jouée par le tacticien complet (sinon version rapide)
    budget?: number; // temps de réflexion max (ms) : au-delà, les plans les moins prometteurs ne sont pas joués jusqu'au bout
    roll?: number; // si > 0 : joue la suite de la partie sur autant de tours (Infinity = jusqu'au bout) et compte les victoires
}
const PLAN: PlanOpts = {
    beam: 5,
    depth: 10,
    replies: 12,
    samples: 16,
    followUp: false,
    risk: 0,
    smartReply: false,
    roll: 4,
    budget: 250,
};
export { PLAN };
/** Ancien réglage (un tour + riposte rapide, une seule hypothèse) : comparaison en simulation. */
const PLAN_OLD: PlanOpts = { beam: 5, depth: 10, replies: 6, samples: 1, followUp: false, risk: 0, smartReply: false };

/** Copie de l'état où ce que `me` ne peut pas savoir est tiré au hasard : main adverse, ordre des decks.
 *  Les cartes déjà jouées (plateau, cimetière) sont exclues : il compte les cartes, la main adverse est tirée dans ce qui reste. */
function determinize(g: GameState, me: 0 | 1, rng: Rng): GameState {
    const s = cloneState(g),
        f = s.players[me === 0 ? 1 : 0],
        m = s.players[me];
    const pool = shuffleCopy([...f.hand, ...f.deck], rng);
    f.hand = pool.slice(0, f.hand.length);
    f.deck = pool.slice(f.hand.length);
    m.deck = shuffleCopy(m.deck, rng);
    return s;
}
function shuffleCopy<T>(a: T[], rng: Rng): T[] {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
}
/** Actions examinées pendant la planification : pas de déplacement / rappel d'une créature qui peut encore attaquer. */
function planActs(g: GameState): Action[] {
    const p = g.players[g.active],
        board = p.board;
    // un tireur se pose derrière quand la case de 2e ligne de sa colonne est libre (même protection du Cœur, et la
    // 1re ligne reste aux combattants) : sinon les tirages au hasard du plan le mettent devant une fois sur deux.
    // Exceptions : Rempart (il protège mieux devant) et les cartes qui gagnent à être devant.
    const backOnly = (id: string) => {
        const c = card(id);
        return (
            c.kind === 'creature' &&
            c.tags.some((t) => RANGED_TAGS.includes(t)) &&
            !c.keywords.includes('rempart') &&
            !JSON.stringify(c.scaling ?? []).includes('front')
        );
    };
    const free = (slot: number) => !board.some((x) => x.row === 1 && x.slot === slot);
    return legalActions(g, true).filter((a) => {
        if ((a.type === 'move' || a.type === 'recall') && isReady(g, board[a.idx])) return false;
        if (a.type === 'play' && a.row === 0 && a.slot !== undefined && backOnly(p.hand[a.handIdx]) && free(a.slot))
            return false;
        return true;
    });
}
const quickFoe = makeTactician({ smart: false, lo: 1, dw: 0 }, 0);
const smartFoe = makeTactician({ smart: true, lo: 0.55, dw: 1 }, 0.2);
const followMe = makeTactician({ smart: true, lo: 0.55, dw: 1 }, 0);
const rollAgent = makeTactician({ smart: true, lo: 0.55, dw: 1 }, 0.15);
/** Joue la suite de la partie (tacticiens des deux côtés) sur `turns` tours au plus. */
function rollout(s: GameState, turns: number, rng: Rng): GameState {
    let t = 0,
        guard = 0;
    while (s.winner === null && t < turns && guard++ < 600) {
        const side = s.active;
        applyAction(s, rollAgent(s, rng));
        if (s.active !== side) t++;
    }
    return s;
}
/** Joue les actions de `agent` tant que c'est au camp `side` de jouer. */
function playSide(s: GameState, side: 0 | 1, agent: Agent, rng: Rng): GameState {
    let guard = 0;
    while (s.winner === null && s.active === side && guard++ < 40) applyAction(s, agent(s, rng));
    return s;
}
/** Joue la riposte de l'adversaire jusqu'à ce que la main revienne à `me`. */
function playReply(s: GameState, me: 0 | 1, rng: Rng, smart = false): GameState {
    return playSide(s, me === 0 ? 1 : 0, smart ? smartFoe : quickFoe, rng);
}

/** Meilleur plan de tour (suite d'actions terminée par endTurn) depuis `g`. */
function planTurn(g: GameState, rng: Rng, o: PlanOpts): Action[] {
    const me = g.active;
    type Node = { st: GameState; acts: Action[]; score: number };
    const finals: Node[] = [];
    let beam: Node[] = [{ st: g, acts: [], score: evaluateTactic(g, me) }];
    for (let d = 0; d < o.depth && beam.length; d++) {
        const next: Node[] = [];
        for (const n of beam) {
            const legal = planActs(n.st);
            if (legal.some((a) => a.type === 'endTurn'))
                finals.push({ st: n.st, acts: [...n.acts, { type: 'endTurn' }], score: n.score });
            for (const a of legal) {
                if (a.type === 'endTurn') continue;
                const st = cloneState(n.st);
                applyAction(st, a);
                if (st.winner === me) return [...n.acts, a];
                const acts = [...n.acts, a];
                if (st.active !== me || st.winner !== null) {
                    finals.push({ st, acts, score: evaluateTactic(st, me) });
                    continue;
                }
                let score = evaluateTactic(st, me);
                if (a.type === 'move' || a.type === 'recall') score -= 0.3;
                next.push({ st, acts, score });
            }
        }
        next.sort((x, y) => y.score - x.score);
        // pas deux fois le même état (ordres différents des mêmes actions) : clé grossière
        const seen = new Set<string>();
        beam = [];
        for (const n of next) {
            const p = n.st.players[me],
                f = n.st.players[me === 0 ? 1 : 0];
            const k = `${p.mana}|${p.hand.join()}|${p.board.map((c) => `${c.cardId}${c.row}${c.slot}${c.damage}${c.attacked ? 1 : 0}`).join()}|${f.heart}|${f.board.map((c) => `${c.cardId}${c.damage}`).join()}`;
            if (seen.has(k)) continue;
            seen.add(k);
            beam.push(n);
            if (beam.length >= o.beam) break;
        }
    }
    for (const n of beam)
        if (planActs(n.st).some((a) => a.type === 'endTurn'))
            finals.push({ st: n.st, acts: [...n.acts, { type: 'endTurn' }], score: n.score });
    if (!finals.length) return [planActs(g)[0]];
    // les meilleurs plans « à plat », puis la riposte adverse les départage
    finals.sort((x, y) => y.score - x.score);
    let best = finals[0],
        bestScore = -Infinity;
    // mêmes hypothèses et mêmes tirages pour chaque plan : on les compare à conditions égales
    const seeds = Array.from({ length: o.samples }, () => Math.floor(rng() * 2 ** 31));
    const t0 = performance.now();
    for (const [i, n] of finals.slice(0, o.replies).entries()) {
        if (i > 0 && o.budget && performance.now() - t0 > o.budget) break; // le jeu ne doit pas geler
        let end = n.st;
        if (n.acts[n.acts.length - 1]?.type === 'endTurn') {
            end = cloneState(n.st);
            applyAction(end, { type: 'endTurn' });
        }
        if (end.winner !== null) {
            const v = evaluateTactic(end, me);
            if (v > bestScore) {
                bestScore = v;
                best = n;
            }
            continue;
        }
        // chaque hypothèse sur la main adverse : sa meilleure riposte, puis notre tour suivant
        let sum = 0,
            worst = Infinity;
        for (let k = 0; k < o.samples; k++) {
            let v: number;
            if (o.roll) {
                const r = mulberry32(seeds[k]);
                const s = rollout(determinize(end, me, r), o.roll, r);
                v =
                    s.winner !== null
                        ? s.winner === me
                            ? 1
                            : s.winner === 'draw'
                              ? 0
                              : -1
                        : Math.tanh(evaluateTactic(s, me) / 60);
            } else {
                const s = playReply(o.samples > 1 ? determinize(end, me, rng) : cloneState(end), me, rng, o.smartReply);
                if (o.followUp && s.winner === null) playSide(s, me, followMe, rng);
                v = evaluateTactic(s, me);
            }
            sum += v;
            worst = Math.min(worst, v);
        }
        const v = (1 - o.risk) * (sum / o.samples) + o.risk * worst + rng() * (o.roll ? 0.001 : 0.5);
        if (v > bestScore) {
            bestScore = v;
            best = n;
        }
    }
    return best.acts;
}

/** Coup mortel : cherche toutes les suites d'actions de ce tour (déplacements compris, rappels exclus) qui achèvent l'adversaire — y compris
 *  « tuer un gardien pour ouvrir une brèche, puis frapper le Cœur ». Si l'IA peut gagner ce tour-ci, elle le fait, sans
 *  s'attarder sur les autres cartes. Recherche en profondeur, états déjà vus écartés, bornée en nœuds et en temps. */
/** Sort qui piège un emplacement adverse : sans effet avant le tour adverse, inutile pour un létal. */
const trapPlay = (g: GameState, a: Action) =>
    a.type === 'play' && card(g.players[g.active].hand[a.handIdx]).target === 'enemySlot';

export function findLethal(g: GameState, maxNodes = 6000, maxMs = 80): Action[] | null {
    const me = g.active,
        t0 = performance.now();
    const seen = new Set<string>();
    let nodes = 0;
    const order = (a: Action) =>
        a.type === 'attack' && a.target === 'heart' ? 0 : a.type === 'attack' ? 1 : a.type === 'power' ? 2 : 3;
    const dfs = (st: GameState, acts: Action[]): Action[] | null => {
        if (++nodes > maxNodes || (nodes % 64 === 0 && performance.now() - t0 > maxMs)) return null;
        const k = stateKey(st);
        if (seen.has(k)) return null;
        seen.add(k);
        const legal = legalActions(st, true)
            .filter((a) => a.type !== 'endTurn' && a.type !== 'recall' && !trapPlay(st, a))
            .sort((a, b) => order(a) - order(b));
        for (const a of legal) {
            const nx = cloneState(st);
            applyAction(nx, a);
            if (nx.winner === me) return [...acts, a];
            if (nx.winner !== null || nx.active !== me) continue;
            const r = dfs(nx, [...acts, a]);
            if (r) return r;
            if (nodes > maxNodes) return null;
        }
        return null;
    };
    return dfs(g, []);
}

/** Le plan en cours est suivi tant que l'état reste celui prévu (sinon on replanifie). */
let cache: { key: string; acts: Action[] } | null = null;
const stateKey = (g: GameState) => {
    const p = g.players[g.active],
        f = g.players[g.active === 0 ? 1 : 0];
    return `${g.turn}|${g.active}|${p.mana}|${p.hand.join()}|${p.board.map((c) => `${c.uid}:${c.row}${c.slot}${c.damage}${c.attacked ? 1 : 0}`).join()}|${f.heart}|${f.board.map((c) => `${c.uid}:${c.damage}`).join()}`;
};
const sameAct = (a: Action, b: Action) => JSON.stringify(a) === JSON.stringify(b);

export const makeStrategist =
    (o: PlanOpts = PLAN): Agent =>
    (g, rng) =>
        muted(() => {
            const acts = planActs(g);
            if (acts.length === 1) return acts[0];
            const kill = lethalStrike(g, acts);
            if (kill) return kill;
            const key = stateKey(g);
            if (!cache || cache.key !== key || !cache.acts.length || !acts.some((a) => sameAct(a, cache!.acts[0]))) {
                const view = determinize(g, g.active, rng);
                // peut-il gagner ce tour-ci ? alors c'est le plan, sans rien chercher d'autre
                cache = { key, acts: findLethal(view) ?? planTurn(view, rng, o) };
                if (!acts.some((a) => sameAct(a, cache!.acts[0])))
                    return acts.find((a) => a.type === 'endTurn') ?? acts[0];
            }
            const next = cache.acts.shift()!;
            // état attendu après cette action (le plan reste valable tant que rien d'imprévu ne survient)
            const sim = cloneState(g);
            applyAction(sim, next);
            cache.key = sim.active === g.active ? stateKey(sim) : '';
            return next;
        });
export const strategistAgent: Agent = makeStrategist();
export const strategistOldAgent: Agent = makeStrategist(PLAN_OLD);
