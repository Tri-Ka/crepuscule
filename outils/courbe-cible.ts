// Courbe des coûts par peuple : chaque peuple a sa propre répartition de cartes par coût, tirée de son identité
// (Orcs et Pirates rapides, Dragons et Nains lents…). Avant cet outil, les dix courbes étaient presque identiques.
//
// Seules les créatures changent de coût : leurs effets restent les mêmes, et leurs stats sont ajustées selon le
// barème (outils/bareme.ts) pour que la carte garde sa force relative à son nouveau coût. Les sorts ne bougent pas.
// Écrit un tour d'équilibrage dans propositions/refonte-7/changements.json ; ensuite : node outils/appliquer-paliers.ts
//
//   node outils/courbe-cible.ts            → recote les créatures et écrit changements.json
//   node outils/courbe-cible.ts --verifier → écart de chaque peuple à sa courbe cible (code 1 si plus de 3 cartes)

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS } from '../src/cards/index.ts';
import { CONFIG } from '../src/config.ts';
import type { Card } from '../src/types.ts';
import { calerBareme } from './bareme.ts';
import type { Changement } from './proposition-paliers.ts';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const FICHIER_CHANGEMENTS = RACINE + 'propositions/refonte-7/changements.json';

/** Part visée (en %) des cartes de chaque peuple aux coûts 1 à 7. */
export const COURBES: Record<string, number[]> = {
    orcs: [16, 28, 24, 15, 9, 6, 2],
    pirates: [15, 27, 24, 16, 10, 6, 2],
    squelettes: [15, 26, 24, 16, 10, 6, 3],
    fees: [14, 26, 25, 17, 10, 6, 2],
    humains: [10, 24, 26, 18, 12, 7, 3],
    elfes: [10, 23, 26, 19, 12, 7, 3],
    sauriens: [8, 20, 25, 21, 14, 8, 4],
    demons: [7, 18, 22, 21, 16, 10, 6],
    nains: [6, 17, 22, 22, 17, 10, 6],
    dragons: [5, 14, 18, 20, 18, 14, 11],
};

const MAX = CONFIG.MAX_MANA;
const { valeur, prix } = calerBareme();

const PRIX_ATK = prix.get('stat:atk')!;
const PRIX_PV = prix.get('stat:pv')!;

/**
 * Mots du nom et tags d'illustration (src/cards/tags) qui donnent l'allure d'une créature : une carte qui monte doit
 * avoir l'air redoutable, une carte qui descend l'air modeste (le nom et l'image doivent coller à la puissance).
 */
const GRAND_NOM =
    /\b(ancien|antique|seigneur|roi|reine|titan|colosse|géant|grand|champion|maître|mastodonte|béhémoth|léviathan|archi|haut|vétéran|chef|général|capitaine|mère|père|patriarche|matriarche|aîné|terreur|fléau|tyran|primordial|légendaire|immense|gardien|démon|dragon|seigneurs|élite|baron|duc|prince|princesse|amiral|commandant|abomination|horreur|monstre|bête|mammouth|ogre|troll|hydre|kraken|wyrm|ours|cyclope|minotaure|golem|rhinocéros|éléphant|baleine|liche|juggernaut|mastodonte|sphinx)\b/i;
const PETIT_NOM =
    /\b(jeune|petit|petite|apprenti|apprentie|novice|mousse|moussaillon|bébé|œuf|dragonnet|larve|recrue|écuyer|gamin|rat|gobelin|lutin|diablotin|éclaireur|éclaireuse|marmiton|page|farfadet|têtard|oisillon|chaton|souris|insecte|grenouille|crapaud|papillon|luciole|kobold|serviteur|servante|paysan|paysanne|vigie|mousse)\b/i;
const GRANDS_TAGS = new Set([
    'geant',
    'golem',
    'brute',
    'chevalier',
    'capitaine',
    'roi',
    'navire',
    'wyverne',
    'crocodile',
    'croco',
    'gargouille',
    'tortue',
]);
const PETITS_TAGS = new Set([
    'paysan',
    'lutin',
    'diablotin',
    'kobold',
    'gobelin',
    'moussaillon',
    'perroquet',
    'grenouille',
    'insecte',
    'papillon',
    'oeuf',
    'farfadet',
    'champignon',
    'lezard',
    'vigie',
    'cuisinier',
    'artisan',
]);

/** Allure de la créature d'après son nom et son illustration : +1 redoutable, −1 modeste, 0 neutre. */
export function allure(c: Card): number {
    let a = 0;
    if (GRAND_NOM.test(c.name) || c.tags.some((t) => GRANDS_TAGS.has(t))) a++;
    if (PETIT_NOM.test(c.name) || c.tags.some((t) => PETITS_TAGS.has(t))) a--;
    if (c.rarity === 'legendaire') a++;
    return a;
}

/** Stats et coût de travail d'une créature. */
type Etat = { cout: number; atk: number; hp: number };

/**
 * Nombre de cartes visé à chaque coût : parts de la courbe × nombre de cartes, arrondies au plus fort reste pour que
 * le total tombe juste.
 *
 * @param {number[]} parts
 * @param {number} total
 * @returns {number[]}
 */
function cibles(parts: number[], total: number): number[] {
    const somme = parts.reduce((a, b) => a + b, 0);
    const brut = parts.map((p) => (p * total) / somme);
    const n = brut.map(Math.floor);
    const restes = brut.map((b, i) => [b - n[i], i]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; n.reduce((a, b) => a + b, 0) < total; k++) n[restes[k][1]]++;
    return n;
}

/**
 * Points de stats par Lueur, calés par simulation (node src/cardstats.ts, peuples entre 45 et 55 %) : une créature qui
 * descend perd 3 points par Lueur, une qui monte en gagne 4 (une carte chère doit compenser le tour où elle ne sort
 * pas). Exceptions par peuple pour rester dans la zone.
 */
const POINTS_DESCENTE = Number(process.env.POINTS_DESCENTE ?? 3);
const POINTS_MONTEE: Record<string, number> = {
    nains: Number(process.env.MONTEE_NAINS ?? 3),
    sauriens: Number(process.env.MONTEE_SAURIENS ?? 5),
    dragons: Number(process.env.MONTEE_DRAGONS ?? 5),
};
const pointsMontee = (peuple: string) => POINTS_MONTEE[peuple] ?? Number(process.env.POINTS_MONTEE ?? 4);

/** Une carte ne bouge jamais de plus de 2 crans : au-delà, son nom et son illustration ne collent plus. */
const CRANS_MAX = 2;

/**
 * Ajuste les stats d'une créature à son nouveau coût (points par Lueur ci-dessus). On monte la stat la plus basse (ATQ à
 * égalité), on baisse la plus haute (PV à égalité) ; jamais sous 1 PV, jamais sous 1 ATQ pour une créature qui
 * attaquait ; une créature à 0 ATQ (un mur) ne gagne que des PV.
 *
 * @param {Card} c carte d'origine
 * @param {number} cout coût final
 * @returns {Etat}
 */
function ajusterStats(c: Card, cout: number): Etat {
    const e: Etat = { cout, atk: c.atk, hp: c.hp };
    const atkMin = c.atk > 0 ? 1 : 0;
    let points = (cout - c.cost) * (cout > c.cost ? pointsMontee(c.faction) : POINTS_DESCENTE);

    for (; points > 0; points--) {
        if (e.atk <= e.hp && c.atk > 0) e.atk++;
        else e.hp++;
    }
    for (; points < 0; points++) {
        if ((e.hp >= e.atk || e.atk <= atkMin) && e.hp > 1) e.hp--;
        else if (e.atk > atkMin) e.atk--;
    }
    return e;
}

/** Une créature peut-elle perdre une Lueur ? Il lui faut assez de stats à retirer et en garder au moins 2 au total. */
const peutDescendre = (c: Card, cout: number) => {
    const e = ajusterStats(c, cout - 1);
    return e.atk + e.hp === c.atk + c.hp - (c.cost - cout + 1) * POINTS_DESCENTE && e.atk + e.hp >= 2;
};

/** Valeur au barème de la carte avec ses nouvelles stats. */
const valeurApres = (c: Card, e: Etat) => valeur(c) + (e.atk - c.atk) * PRIX_ATK + (e.hp - c.hp) * PRIX_PV;

/**
 * Recote les créatures d'un peuple vers sa courbe cible, frontière de coût par frontière de coût (1|2, puis 2|3…) :
 * un excès à un coût monte d'un cran les créatures à l'allure la plus redoutable (nom, illustration), puis les plus
 * « sous-payées » ; un manque fait descendre d'un cran les plus modestes, puis les plus « sur-payées », du coût
 * au-dessus. Une créature modeste ne monte jamais, une redoutable ne descend jamais. Une créature peut monter
 * plusieurs crans de suite.
 *
 * @param {string} peuple
 * @returns {Map<string, number>} id → coût final (créatures déplacées seulement)
 */
function recoter(peuple: string): Map<string, number> {
    const cartes = ALL_CARDS.filter((c) => c.faction === peuple && c.collectible);
    const visees = cibles(COURBES[peuple], cartes.length);
    const cout = new Map(cartes.map((c) => [c.id, Math.min(MAX, Math.max(1, c.cost))]));
    const ecart = (c: Card) => valeur(c) - c.cost;
    const descendues = new Set<string>();
    const a = (k: number) => cartes.filter((c) => cout.get(c.id) === k);

    for (let k = 1; k < MAX; k++) {
        let exces = a(k).length - visees[k - 1];
        if (exces > 0) {
            const candidats = a(k)
                .filter(
                    (c) => c.kind !== 'spell' && !descendues.has(c.id) && allure(c) >= 0 && k + 1 - c.cost <= CRANS_MAX,
                )
                .sort((x, y) => y.cost - x.cost || allure(y) - allure(x) || ecart(y) - ecart(x));
            for (const c of candidats.slice(0, exces)) cout.set(c.id, k + 1);
        } else if (exces < 0) {
            const candidats = a(k + 1)
                .filter(
                    (c) =>
                        c.kind !== 'spell' &&
                        cout.get(c.id)! <= c.cost &&
                        allure(c) <= 0 &&
                        peutDescendre(c, cout.get(c.id)!),
                )
                .sort((x, y) => allure(x) - allure(y) || ecart(x) - ecart(y));
            for (const c of candidats.slice(0, -exces)) {
                cout.set(c.id, k);
                descendues.add(c.id);
            }
        }
    }
    return new Map(cartes.filter((c) => cout.get(c.id) !== c.cost).map((c) => [c.id, cout.get(c.id)!]));
}

/** Écart de chaque peuple à sa courbe : cartes en trop ou en moins, tous coûts confondus (÷ 2). */
function verifier(): number {
    let pire = 0;
    for (const peuple of Object.keys(COURBES)) {
        const cartes = ALL_CARDS.filter((c) => c.faction === peuple && c.collectible);
        const visees = cibles(COURBES[peuple], cartes.length);
        const n = visees.map((_, i) => cartes.filter((c) => Math.min(MAX, Math.max(1, c.cost)) === i + 1).length);
        const hors = n.reduce((s, x, i) => s + Math.abs(x - visees[i]), 0) / 2;
        const moy = cartes.reduce((s, c) => s + c.cost, 0) / cartes.length;
        console.log(
            `${peuple.padEnd(11)} moy ${moy.toFixed(2)} | ${n.join(' ')} | visé ${visees.join(' ')} | ${hors} hors courbe`,
        );
        pire = Math.max(pire, hors);
    }
    return pire;
}

/** Empreinte des règles d'une carte avec ses stats finales (même calcul que server/test/card-twins.mjs). */
const regles = (c: Card, e: Etat) =>
    JSON.stringify([
        c.faction,
        c.kind,
        e.cout,
        e.atk,
        e.hp,
        c.keywords,
        c.scaling,
        c.onPlay,
        c.onDeath,
        c.grow,
        c.sleeps ?? null,
        c.target,
    ]);

/**
 * Deux cartes arrivées au même coût avec les mêmes stats et les mêmes effets seraient jumelles (interdit) : la carte
 * recotée bascule un point d'une stat vers l'autre (ATQ → PV, ou l'inverse), puis en ajoute un si ça ne suffit pas.
 *
 * @param {Map<string, Etat>} recotees id → état final des cartes recotées (modifié sur place)
 */
function separerJumelles(recotees: Map<string, Etat>) {
    const vus = new Set<string>();
    for (const c of ALL_CARDS)
        if (c.collectible && !recotees.has(c.id)) vus.add(regles(c, { cout: c.cost, atk: c.atk, hp: c.hp }));

    for (const [id, e] of recotees) {
        const c = ALL_CARDS.find((x) => x.id === id)!;
        const atkMin = c.atk > 0 ? 1 : 0;
        const essais = [
            e,
            { ...e, atk: e.atk - 1, hp: e.hp + 1 },
            { ...e, atk: e.atk + 1, hp: e.hp - 1 },
            { ...e, hp: e.hp + 1 },
            { ...e, atk: e.atk + (atkMin ? 1 : 0), hp: e.hp + (atkMin ? 0 : 2) },
        ].filter((x) => x.hp >= 1 && x.atk >= atkMin && (atkMin || x.atk === 0));
        const ok = essais.find((x) => !vus.has(regles(c, x))) ?? e;
        recotees.set(id, ok);
        vus.add(regles(c, ok));
    }
}

function main() {
    if (process.argv.includes('--verifier')) {
        process.exit(verifier() > 3 ? 1 : 0);
    }

    const recotees = new Map<string, Etat>();
    for (const peuple of Object.keys(COURBES)) {
        for (const [id, cout] of recoter(peuple))
            recotees.set(
                id,
                ajusterStats(
                    ALL_CARDS.find((x) => x.id === id)!,
                    cout,
                ),
            );
    }
    separerJumelles(recotees);

    const tour: Changement[] = [...recotees].map(([id, e]) => {
        const c = ALL_CARDS.find((x) => x.id === id)!;
        return {
            id,
            nom: c.name,
            peuple: c.faction,
            rarete: c.rarity ?? 'commune',
            avant: { cout: c.cost, atk: c.atk, pv: c.hp },
            apres: { cout: e.cout, atk: e.atk, pv: e.hp },
            ecart: Math.round((valeurApres(c, e) - e.cout) * 100) / 100,
            raison: 'courbe du peuple',
        };
    });
    for (const peuple of Object.keys(COURBES)) {
        const n = tour.filter((t) => t.peuple === peuple);
        const montees = n.filter((t) => t.apres.cout > t.avant.cout).length;
        console.log(`${peuple.padEnd(11)} ${String(n.length).padStart(3)} créatures recotées (${montees} montées)`);
    }
    writeFileSync(FICHIER_CHANGEMENTS, JSON.stringify(tour, null, 4) + '\n');
    console.log(`${tour.length} cartes → ${FICHIER_CHANGEMENTS}`);
}

main();
