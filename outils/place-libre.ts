// Mesure la place libre de chaque peuple : combien de nouvelles variantes de stats chaque effet peut encore accueillir.
//
// Principe du jeu : un même effet décliné sur des stats différentes est voulu. Une variante est « libre » quand :
//   - sa ligne ATQ/PV existe déjà quelque part dans le jeu à ce coût (donc plausible),
//   - elle respecte le budget de stats de l'effet à ce coût (ATQ + PV),
//   - aucune carte du peuple n'a déjà ce même effet sur cette même ligne à ce même coût.
// Les sorts sont comptés à part : ils n'ont pas de stats à décliner.
//
//   npx tsx outils/place-libre.ts            → tableau des 10 peuples
//   npx tsx outils/place-libre.ts pirates    → détail d'un peuple (effets les plus extensibles)

import { ALL_CARDS } from '../src/cards/index.ts';
import type { Card } from '../src/types.ts';

/** Coût maximal des créatures dans le jeu : on ne propose pas de variante au-delà. */
const COUT_MAX = Math.max(...ALL_CARDS.filter((c) => c.kind === 'creature').map((c) => c.cost));

/** Une variante se cherche jusqu'à un coût d'écart avec les cartes existantes de l'effet. */
const ECART_DE_COUT = 1;

/**
 * Empreinte de l'effet d'une carte : tout ce qui compte en partie, sauf le coût et les stats.
 *
 * @param {Card} card
 * @returns {string}
 */
function empreinteEffet(card: Card): string {
    return JSON.stringify([
        card.kind,
        [...card.keywords].sort(),
        card.scaling,
        card.onPlay,
        card.onDeath,
        card.grow,
        card.sleeps ?? null,
        card.target,
    ]);
}

/**
 * Lignes ATQ/PV utilisées par au moins une créature du jeu, rangées par coût puis par total ATQ + PV.
 *
 * @param {Card[]} creatures toutes les créatures à collectionner
 * @returns {Map<number, Map<number, Set<string>>>} coût → total → lignes « atk/hp »
 */
function lignesPlausibles(creatures: Card[]): Map<number, Map<number, Set<string>>> {
    const parCout = new Map<number, Map<number, Set<string>>>();

    for (const c of creatures) {
        const parTotal = parCout.get(c.cost) ?? new Map<number, Set<string>>();
        const lignes = parTotal.get(c.atk + c.hp) ?? new Set<string>();

        lignes.add(`${c.atk}/${c.hp}`);
        parTotal.set(c.atk + c.hp, lignes);
        parCout.set(c.cost, parTotal);
    }

    return parCout;
}

/**
 * Total ATQ + PV moyen d'une créature à chaque coût, sur tout le jeu.
 *
 * @param {Card[]} creatures
 * @returns {Map<number, number>} coût → total moyen
 */
function totalMoyenParCout(creatures: Card[]): Map<number, number> {
    const sommes = new Map<number, { total: number; n: number }>();

    for (const c of creatures) {
        const s = sommes.get(c.cost) ?? { total: 0, n: 0 };
        s.total += c.atk + c.hp;
        s.n += 1;
        sommes.set(c.cost, s);
    }

    return new Map([...sommes].map(([cout, s]) => [cout, s.total / s.n]));
}

/**
 * Budgets ATQ + PV admis pour un effet à un coût donné.
 * Si l'effet existe déjà à ce coût, on reprend les totaux de ses cartes ; sinon on extrapole
 * avec l'écart moyen de l'effet par rapport à la moyenne du jeu (un effet fort coûte des stats).
 *
 * @param {Card[]} cartes cartes du peuple portant cet effet
 * @param {number} cout
 * @param {Map<number, number>} moyennes total moyen par coût
 * @returns {number[]}
 */
function budgets(cartes: Card[], cout: number, moyennes: Map<number, number>): number[] {
    const aCeCout = cartes.filter((c) => c.cost === cout);

    if (aCeCout.length > 0) {
        return [...new Set(aCeCout.map((c) => c.atk + c.hp))];
    }

    const ecart = cartes.reduce((s, c) => s + (c.atk + c.hp - (moyennes.get(c.cost) ?? 0)), 0) / cartes.length;
    return [Math.round((moyennes.get(cout) ?? 0) + ecart)];
}

/**
 * Variantes libres d'un effet : lignes plausibles, dans le budget, pas encore prises par cet effet.
 *
 * @param {Card[]} cartes cartes du peuple portant cet effet (créatures)
 * @param {Map<number, Map<number, Set<string>>>} plausibles
 * @param {Map<number, number>} moyennes
 * @returns {{ cout: number; ligne: string }[]}
 */
function variantesLibres(
    cartes: Card[],
    plausibles: Map<number, Map<number, Set<string>>>,
    moyennes: Map<number, number>,
): { cout: number; ligne: string }[] {
    const prises = new Set(cartes.map((c) => `${c.cost}:${c.atk}/${c.hp}`));
    const couts = cartes.map((c) => c.cost);
    const debut = Math.max(1, Math.min(...couts) - ECART_DE_COUT);
    const fin = Math.min(COUT_MAX, Math.max(...couts) + ECART_DE_COUT);
    const libres: { cout: number; ligne: string }[] = [];

    for (let cout = debut; cout <= fin; cout++) {
        for (const total of budgets(cartes, cout, moyennes)) {
            for (const ligne of plausibles.get(cout)?.get(total) ?? []) {
                if (!prises.has(`${cout}:${ligne}`)) libres.push({ cout, ligne });
            }
        }
    }

    return libres;
}

/**
 * Regroupe des cartes par empreinte d'effet.
 *
 * @param {Card[]} cartes
 * @returns {Map<string, Card[]>}
 */
function grouperParEffet(cartes: Card[]): Map<string, Card[]> {
    const groupes = new Map<string, Card[]>();

    for (const c of cartes) {
        const cle = empreinteEffet(c);
        groupes.set(cle, [...(groupes.get(cle) ?? []), c]);
    }

    return groupes;
}

/**
 * Mesure complète d'un peuple.
 *
 * @param {string} peuple
 * @param {Map<number, Map<number, Set<string>>>} plausibles
 * @param {Map<number, number>} moyennes
 */
function mesurerPeuple(
    peuple: string,
    plausibles: Map<number, Map<number, Set<string>>>,
    moyennes: Map<number, number>,
) {
    const cartes = ALL_CARDS.filter((c) => c.collectible && c.faction === peuple);
    const creatures = cartes.filter((c) => c.kind === 'creature');
    const groupes = grouperParEffet(creatures);

    const effets = [...groupes.values()].map((g) => ({
        exemple: g[0].name,
        cartes: g.length,
        libres: variantesLibres(g, plausibles, moyennes),
    }));

    const toutesLibres = effets.flatMap((e) => e.libres);

    return {
        peuple,
        cartes: cartes.length,
        sorts: cartes.length - creatures.length,
        effets: effets.length,
        effetsSeuls: effets.filter((e) => e.cartes === 1).length,
        libres: toutesLibres.length,
        libresBas: toutesLibres.filter((v) => v.cout <= 3).length,
        libresHaut: toutesLibres.filter((v) => v.cout >= 4).length,
        effetsDetail: effets.sort((a, b) => b.libres.length - a.libres.length),
    };
}

/** Point d'entrée : tableau général, ou détail d'un peuple passé en argument. */
function main() {
    const creatures = ALL_CARDS.filter((c) => c.collectible && c.kind === 'creature');
    const plausibles = lignesPlausibles(creatures);
    const moyennes = totalMoyenParCout(creatures);
    const peuples = [...new Set(ALL_CARDS.filter((c) => c.collectible).map((c) => c.faction))];
    const demande = process.argv[2];

    if (demande) {
        const m = mesurerPeuple(demande, plausibles, moyennes);
        console.log(`${m.peuple} : ${m.libres} variantes libres. Effets les plus extensibles :`);
        for (const e of m.effetsDetail.slice(0, 15)) {
            const lignes = e.libres.map((v) => `${v.cout}:${v.ligne}`).join(' ');
            console.log(`  ${e.exemple.padEnd(28)} ${String(e.cartes).padStart(2)} carte(s) → ${e.libres.length} libres  ${lignes}`);
        }
        return;
    }

    console.log('peuple      cartes  sorts  effets  effets-à-1  libres  coût≤3  coût≥4');
    for (const p of peuples) {
        const m = mesurerPeuple(p, plausibles, moyennes);
        console.log(
            [m.peuple.padEnd(10), m.cartes, m.sorts, m.effets, m.effetsSeuls, m.libres, m.libresBas, m.libresHaut]
                .map((v, i) => (i === 0 ? v : String(v).padStart(7)))
                .join(' '),
        );
    }
}

main();
