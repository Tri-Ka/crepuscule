// Barème de valeur des cartes, calculé à partir du jeu existant.
//
// Chaque carte est décrite par des « caractéristiques » chiffrées (ATQ, PV, mots-clés, effets avec leur force).
// Une régression (moindres carrés, légèrement régularisée) trouve combien de Lueur vaut chaque caractéristique
// pour expliquer au mieux les coûts actuels. La valeur d'une carte est alors la somme de ses caractéristiques
// × leur prix : une carte dont la valeur dépasse nettement son coût est sous-payée, et inversement.
//
//   npx tsx outils/bareme.ts          → prix de chaque caractéristique, précision, cartes les plus mal payées

import { ALL_CARDS, CARD_BY_ID } from '../src/cards/index.ts';
import type { Card, Effect, SlotMark } from '../src/types.ts';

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

/** Affichage : prix des caractéristiques et cartes les plus éloignées de leur coût. */
function main() {
    const cartes = ALL_CARDS.filter((c) => c.collectible);
    const { prix, valeur, r2 } = calerBareme(cartes);
    const usage = new Map<string, number>();
    for (const c of cartes) for (const nom of traits(c).keys()) usage.set(nom, (usage.get(nom) ?? 0) + 1);

    console.log(`Barème calé sur ${cartes.length} cartes — précision R² = ${r2.toFixed(3)}\n`);
    console.log('Prix en Lueur (par unité de force) :');
    for (const [nom, p] of [...prix].sort((a, b) => b[1] - a[1])) {
        console.log(`  ${nom.padEnd(28)} ${p.toFixed(2).padStart(6)}   (${usage.get(nom)} cartes)`);
    }

    const ecarts = cartes.map((c) => ({ c, e: valeur(c) - c.cost })).sort((a, b) => b.e - a.e);
    const ligne = ({ c, e }: { c: Card; e: number }) =>
        `  ${(e > 0 ? '+' : '') + e.toFixed(1)}  ${c.faction.padEnd(10)} c${c.cost} ${c.name}`;
    console.log('\nLes plus sous-payées (valent plus que leur coût) :');
    ecarts.slice(0, 15).forEach((x) => console.log(ligne(x)));
    console.log('\nLes plus sur-payées :');
    ecarts.slice(-15).forEach((x) => console.log(ligne(x)));
    const fortes = cartes.filter((c) => valeur(c) > 6.5);
    console.log(`\nCartes qui valent plus de 6,5 Lueur : ${fortes.length}`);
}

if (process.argv[1]?.endsWith('bareme.ts')) main();
