// Barème de valeur des cartes, calculé à partir du jeu existant.
//
// Chaque carte est décrite par des « caractéristiques » chiffrées (ATQ, PV, mots-clés, effets avec leur force).
// Une régression (moindres carrés, légèrement régularisée) trouve combien de Lueur vaut chaque caractéristique
// pour expliquer au mieux les coûts actuels. La valeur d'une carte est alors la somme de ses caractéristiques
// × leur prix : une carte dont la valeur dépasse nettement son coût est sous-payée, et inversement.
//
// Partagé par les outils d'équilibrage (outils/bareme.ts, outils/appliquer-paliers.ts) et l'admin (colonne « Valeur »
// du tableau des cartes). Affichage en ligne de commande : npx tsx outils/bareme.ts

import { ALL_CARDS, AVANT_PALIERS, CARD_BY_ID } from './index.ts';
import type { Card, Effect, SlotMark } from '../types.ts';

/** Régularisation : empêche une caractéristique rare (1 ou 2 cartes) de prendre un prix absurde. */
const LAMBDA = 0.5;

/** Caractéristiques d'une carte : nom → quantité. */
export type Traits = Map<string, number>;

/**
 * Force d'une marque d'emplacement : ce qu'elle donne (ou retire) à la créature qui s'y pose.
 *
 * @param {SlotMark} m
 * @returns {number}
 */
function forceMarque(m: SlotMark): number {
    let f = Math.abs(m.atk ?? 0) + Math.abs(m.hp ?? 0) + (m.dmg ?? 0);
    if (m.armor) f += 2;
    if (m.poison) f += 2;
    if (m.sleep) f += 1;
    if (m.raid) f += 1;
    return f;
}

/**
 * Force d'un effet : le chiffre qui le rend plus ou moins puissant (dégâts, pioche, stats données…).
 *
 * @param {Effect} e
 * @returns {number}
 */
function forceEffet(e: Effect): number {
    const x = e as any;

    if ('mark' in x) return forceMarque(x.mark);
    if (x.t === 'summon') {
        const jeton = CARD_BY_ID[x.id];
        return x.n * (jeton.atk + jeton.hp + 1.5 * jeton.keywords.length);
    }
    if ('atk' in x && 'hp' in x) return x.atk + x.hp;
    if (x.t === 'weakenTarget') return x.atk;
    if (x.t === 'bounceAllEnemies') return x.maxCost;
    if ('n' in x) return x.n;
    return 1;
}

/**
 * Ajoute une quantité à une caractéristique.
 *
 * @param {Traits} t
 * @param {string} nom
 * @param {number} q
 */
function ajouter(t: Traits, nom: string, q: number) {
    if (q !== 0) t.set(nom, (t.get(nom) ?? 0) + q);
}

/**
 * Caractéristiques chiffrées d'une carte (le coût n'en fait pas partie : c'est ce qu'on cherche à expliquer).
 *
 * @param {Card} c
 * @returns {Traits}
 */
export function traits(c: Card): Traits {
    const t: Traits = new Map();
    const sort = c.kind === 'spell';

    ajouter(t, sort ? 'base:sort' : 'base:créature', 1);
    ajouter(t, 'stat:atk', c.atk);
    ajouter(t, 'stat:pv', c.hp);
    for (const k of c.keywords) ajouter(t, `mot:${k}`, 1);
    for (const s of c.scaling) ajouter(t, `bonus:${s.when.c}`, Math.abs(s.amount));
    for (const g of c.grow) ajouter(t, 'croissance', g.amount);
    if (c.sleeps) ajouter(t, 'dort', c.atk + c.hp);
    for (const e of c.onPlay) ajouter(t, `${sort ? 'sort' : 'arrivée'}:${e.t}`, forceEffet(e));
    for (const e of c.onDeath) ajouter(t, `mort:${e.t}`, forceEffet(e));

    return t;
}

/**
 * Résout un système linéaire carré par élimination de Gauss (pivot partiel).
 *
 * @param {number[][]} a matrice (modifiée sur place)
 * @param {number[]} b second membre (modifié sur place)
 * @returns {number[]}
 */
function resoudre(a: number[][], b: number[]): number[] {
    const n = b.length;

    for (let col = 0; col < n; col++) {
        let pivot = col;
        for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
        [a[col], a[pivot]] = [a[pivot], a[col]];
        [b[col], b[pivot]] = [b[pivot], b[col]];

        for (let r = col + 1; r < n; r++) {
            const f = a[r][col] / a[col][col];
            for (let k = col; k < n; k++) a[r][k] -= f * a[col][k];
            b[r] -= f * b[col];
        }
    }

    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
        let s = b[r];
        for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k];
        x[r] = s / a[r][r];
    }
    return x;
}

/** Résultat du calage : prix de chaque caractéristique, et valeur de n'importe quelle carte. */
export interface Bareme {
    prix: Map<string, number>;
    valeur: (c: Card) => number;
    r2: number;
}

/**
 * Cale le barème sur les cartes à collectionner : prix de chaque caractéristique en Lueur.
 *
 * @param {Card[]} cartes
 * @returns {Bareme}
 */
export function calerBareme(cartes: Card[] = ALL_CARDS.filter((c) => c.collectible)): Bareme {
    const lignes = cartes.map(traits);
    const noms = [...new Set(lignes.flatMap((t) => [...t.keys()]))].sort();
    const n = noms.length;
    const xtx = noms.map(() => new Array(n).fill(0));
    const xty = new Array(n).fill(0);

    lignes.forEach((t, i) => {
        const v = noms.map((nom) => t.get(nom) ?? 0);
        for (let a = 0; a < n; a++) {
            if (!v[a]) continue;
            xty[a] += v[a] * cartes[i].cost;
            for (let b = 0; b < n; b++) xtx[a][b] += v[a] * v[b];
        }
    });
    noms.forEach((nom, a) => {
        if (!nom.startsWith('base:')) xtx[a][a] += LAMBDA;
    });

    const w = resoudre(xtx, xty);
    const prix = new Map(noms.map((nom, a) => [nom, w[a]]));
    const valeur = (c: Card) => [...traits(c)].reduce((s, [nom, q]) => s + q * (prix.get(nom) ?? 0), 0);

    const moyenne = cartes.reduce((s, c) => s + c.cost, 0) / cartes.length;
    const res = cartes.reduce((s, c) => s + (c.cost - valeur(c)) ** 2, 0);
    const tot = cartes.reduce((s, c) => s + (c.cost - moyenne) ** 2, 0);

    return { prix, valeur, r2: 1 - res / tot };
}

// ---------- équilibre coût / valeur ----------
//
// Score d'une carte = ratio valeur / référence, où la référence est la valeur médiane des cartes d'origine du même
// coût et du même type (créature ou sort) : 1,00 = une carte typique de son coût, 1,20 = 20 % au-dessus. Comparer au
// même coût corrige le biais du barème linéaire (une carte à 1 vaut en moyenne 1,47 au barème, pas 1).

/** Écart au-dessus de la référence toléré selon la rareté : une carte plus rare peut être un peu plus forte. */
export const TOLERANCE_HAUT: Record<string, number> = { commune: 0.12, rare: 0.18, epique: 0.24, legendaire: 0.3 };

/** Écart sous la référence en dessous duquel une carte est trop faible. */
export const TOLERANCE_BAS = 0.15;

/**
 * Décalage de la référence par peuple (en part de la référence), calé par simulation (node src/cardstats.ts, peuples
 * entre 45 et 55 %) : le barème paie mal le manque d'effets des peuples « grosses créatures » (Sauriens, Dragons) et
 * paie mal la force des effets des peuples rusés (Fées, Elfes, Squelettes).
 */
export const DECALAGE_PEUPLE: Record<string, number> = {
    sauriens: 0.104,
    dragons: 0.076,
    fees: -0.095,
    elfes: -0.053,
    orcs: -0.03,
    squelettes: -0.034,
    humains: -0.014,
    nains: -0.033,
    demons: 0.022,
    pirates: 0.029,
};

let origine: Bareme | null = null;
let references: Record<string, number[]> | null = null;

/** Cartes à collectionner telles que dans leurs fichiers (avant la table des paliers). */
function cartesOrigine(): Card[] {
    return ALL_CARDS.filter((c) => c.collectible && AVANT_PALIERS.has(c.id)).map((c) => {
        const o = AVANT_PALIERS.get(c.id)!;
        return { ...c, cost: o.cost, atk: o.atk, hp: o.hp, onPlay: o.onPlay };
    });
}

/**
 * Barème calé une fois pour toutes sur les cartes d'origine : la référence de la règle « stats selon le coût ».
 *
 * @returns {Bareme}
 */
export function baremeOrigine(): Bareme {
    origine ??= calerBareme(cartesOrigine());
    return origine;
}

/**
 * Médiane d'une liste de nombres.
 *
 * @param {number[]} valeurs
 * @returns {number}
 */
function mediane(valeurs: number[]): number {
    const triees = [...valeurs].sort((a, b) => a - b);
    return triees[Math.floor(triees.length / 2)];
}

/**
 * Valeur de référence d'une carte typique à ce coût : médiane des cartes d'origine du même type et du même coût.
 * Un coût sans assez de cartes (moins de 5) prolonge la pente des deux coûts précédents.
 *
 * @param {'creature' | 'spell'} kind
 * @param {number} cout
 * @returns {number}
 */
export function reference(kind: Card['kind'], cout: number): number {
    if (!references) {
        const { valeur } = baremeOrigine();
        const base = cartesOrigine();
        references = {};
        for (const k of ['creature', 'spell']) {
            const parCout: number[] = [];
            for (let c = 1; c <= 10; c++) {
                const v = base.filter((x) => x.kind === k && x.cost === c).map(valeur);
                parCout[c] = v.length >= 5 ? mediane(v) : 2 * parCout[c - 1] - parCout[c - 2];
            }
            references[k] = parCout;
        }
    }
    return references[kind][Math.max(1, Math.min(10, cout))];
}

/**
 * Fourchette de valeur visée pour une carte à un coût donné (en Lueur au barème) :
 * référence du coût × (1 + décalage du peuple), à − TOLERANCE_BAS et + TOLERANCE_HAUT (selon la rareté) près.
 *
 * @param {Card} c
 * @param {number} cout coût (par défaut celui de la carte)
 * @returns {{ bas: number; haut: number; ref: number }}
 */
export function fourchette(c: Card, cout = c.cost): { bas: number; haut: number; ref: number } {
    const ref = reference(c.kind, cout) * (1 + (DECALAGE_PEUPLE[c.faction] ?? 0));
    const tolerance = TOLERANCE_HAUT[c.rarity ?? 'commune'] ?? TOLERANCE_HAUT.commune;
    return { bas: ref * (1 - TOLERANCE_BAS), haut: ref * (1 + tolerance), ref };
}

/** Résultat du calcul d'équilibre d'une carte. */
export interface Equilibre {
    /** Valeur au barème (en Lueur). */
    valeur: number;
    /** Ratio valeur / référence de son coût (décalage du peuple compris) : 1 = carte typique de son coût. */
    ratio: number;
    /** Dans la fourchette, trop forte ou trop faible. */
    verdict: 'ok' | 'forte' | 'faible';
}

/**
 * Équilibre coût / valeur d'une carte telle qu'elle est (retouches de l'admin comprises).
 *
 * @param {Card} c
 * @returns {Equilibre}
 */
export function equilibre(c: Card): Equilibre {
    const valeur = baremeOrigine().valeur(c);
    const { bas, haut, ref } = fourchette(c);
    // tolérance d'arrondi des calculs à virgule
    const verdict = valeur > haut + 0.01 ? 'forte' : valeur < bas - 0.01 ? 'faible' : 'ok';
    return { valeur, ratio: valeur / ref, verdict };
}
