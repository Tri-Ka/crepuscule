// Proposition de refonte des paliers 1–7 : nouveau coût ou nouvelles stats pour chaque carte.
//
// Deux avis sont croisés pour juger si une carte est bien payée :
//   - le barème (outils/bareme.ts) : ce que la carte « vaut » d'après le reste du jeu ;
//   - les simulations : le taux de victoire des decks qui la contiennent, comparé à la moyenne de son peuple.
// Les deux sont combinés selon leur fiabilité (une carte peu jouée en simulation compte surtout sur le barème).
//
//   npx tsx outils/proposition-paliers.ts sim1.json [sim2.json …]   → propositions/refonte-7/{rapport.md, changements.json}
//
// Les fichiers de simulation viennent d'un script qui écrit { inc: { id: [parties, points] } }.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS } from '../src/cards/index.ts';
import { CONFIG } from '../src/config.ts';
import type { Card, Effect } from '../src/types.ts';
import { calerBareme } from './bareme.ts';

/** Écart (en Lueur) en dessous duquel on ne touche pas une carte : évite de tout bouger pour rien. */
const SEUIL_STATS = 0.9;
/** Écart au-delà duquel on change le coût plutôt que les stats. */
const SEUIL_COUT = 1.5;
/** Au-delà de cet écart, aucune correction automatique : la carte est listée pour une décision à la main. */
const SEUIL_A_LA_MAIN = 2.2;
/** Retouche de stats maximale (en points d'ATQ + PV) : au-delà, la carte changerait de nature. */
const MAX_POINTS = 2;
/** Prix d'un point de stats en Lueur, pour convertir un écart en points d'ATQ / de PV. */
const LUEUR_PAR_POINT = 0.375;
/** Valeur visée pour une carte du palier 7 : un cran au-dessus des meilleures cartes à 6. */
const VALEUR_PALIER_7 = 7.25;

/**
 * Nombre de légendaires montées au palier 7, par peuple, selon le lore :
 * Dragons « peu mais puissants » en tête, Sauriens géants ensuite, peuples rapides (Orcs, Pirates, Fées) en dessous.
 */
const PALIER_7: Record<string, number> = {
    dragons: 12,
    sauriens: 8,
    demons: 7,
    humains: 6,
    squelettes: 6,
    elfes: 6,
    nains: 6,
    orcs: 5,
    pirates: 5,
    fees: 5,
};

/** Changement proposé pour une carte. */
export interface Changement {
    id: string;
    nom: string;
    peuple: string;
    rarete: string;
    avant: { cout: number; atk: number; pv: number };
    /** Valeurs finales ; `effets` : effets retouchés d'un sort (absents : ceux du fichier de cartes). */
    apres: { cout: number; atk: number; pv: number; effets?: Effect[] };
    /** Écart corrigé (Lueur) : positif = la carte vaut plus que son coût. */
    ecart: number;
    raison: string;
}

/**
 * Additionne plusieurs fichiers de simulation : id → [parties, points].
 *
 * @param {string[]} chemins
 * @returns {Map<string, [number, number]>}
 */
function lireSimulations(chemins: string[]): Map<string, [number, number]> {
    const total = new Map<string, [number, number]>();

    for (const chemin of chemins) {
        const { inc } = JSON.parse(readFileSync(chemin, 'utf8'));
        for (const [id, [g, p]] of Object.entries(inc as Record<string, [number, number]>)) {
            const t = total.get(id) ?? [0, 0];
            total.set(id, [t[0] + g, t[1] + p]);
        }
    }
    return total;
}

/**
 * Taux de victoire de chaque peuple, additionné sur plusieurs fichiers de simulation.
 *
 * @param {string[]} chemins
 * @returns {Map<string, number>}
 */
function tauxPeuples(chemins: string[]): Map<string, number> {
    const total = new Map<string, [number, number]>();

    for (const chemin of chemins) {
        const { fac } = JSON.parse(readFileSync(chemin, 'utf8'));
        for (const [f, [g, p]] of Object.entries(fac as Record<string, [number, number]>)) {
            const t = total.get(f) ?? [0, 0];
            total.set(f, [t[0] + g, t[1] + p]);
        }
    }
    return new Map([...total].map(([f, [g, p]]) => [f, p / g]));
}

/**
 * Écart de taux de victoire de chaque carte par rapport à la moyenne de son peuple, avec son incertitude.
 *
 * @param {Card[]} cartes
 * @param {Map<string, [number, number]>} sims
 * @returns {Map<string, { d: number; se: number }>}
 */
function ecartsSimulation(cartes: Card[], sims: Map<string, [number, number]>) {
    const taux = (c: Card) => {
        const s = sims.get(c.id);
        return s && s[0] ? s[1] / s[0] : NaN;
    };
    const moyennes = new Map<string, number>();

    for (const f of new Set(cartes.map((c) => c.faction))) {
        const t = cartes.filter((c) => c.faction === f).map(taux).filter((x) => !Number.isNaN(x));
        moyennes.set(f, t.reduce((a, b) => a + b, 0) / t.length);
    }

    const res = new Map<string, { d: number; se: number }>();
    for (const c of cartes) {
        const g = sims.get(c.id)?.[0] ?? 0;
        if (g < 50) continue;
        res.set(c.id, { d: taux(c) - moyennes.get(c.faction)!, se: Math.sqrt(0.25 / g) });
    }
    return res;
}

/**
 * Pente « points de taux de victoire par Lueur d'écart du barème » (régression par l'origine).
 * Sert à traduire un écart de simulation en Lueur.
 *
 * @param {Card[]} cartes
 * @param {(c: Card) => number} ecartBareme
 * @param {Map<string, { d: number; se: number }>} sim
 * @returns {number}
 */
function penteSimulation(cartes: Card[], ecartBareme: (c: Card) => number, sim: Map<string, { d: number }>): number {
    let xy = 0;
    let xx = 0;

    for (const c of cartes) {
        const s = sim.get(c.id);
        if (!s) continue;
        const u = ecartBareme(c);
        xy += u * s.d;
        xx += u * u;
    }
    return xy / xx;
}

/**
 * Ajuste les stats d'une créature d'un nombre de points (négatif = affaiblir), sans descendre sous 1 PV / 0 ATQ.
 * On retire d'abord des PV aux cartes solides et de l'ATQ aux cartes offensives, pour garder leur caractère.
 *
 * @param {Card} c
 * @param {number} points
 * @returns {{ atk: number; pv: number }}
 */
function ajusterStats(c: Card, points: number): { atk: number; pv: number } {
    let atk = c.atk;
    let pv = c.hp;

    for (let i = 0; i < Math.abs(points); i++) {
        if (points < 0) {
            // Une créature qui attaquait garde au moins 1 ATQ (sinon Raid, Perforant… n'ont plus de sens).
            const atkMin = c.atk > 0 ? 1 : 0;
            if (pv > atk && pv > 1) pv--;
            else if (atk > atkMin) atk--;
            else if (pv > 1) pv--;
        } else if (pv <= atk) pv++;
        else atk++;
    }
    return { atk, pv };
}

/**
 * La carte blesse-t-elle des créatures ennemies (à l'arrivée, en sort ou à la mort) ?
 *
 * @param {Card} c
 * @returns {boolean}
 */
function infligeDegats(c: Card): boolean {
    const degats = new Set(['hitEnemy', 'hitAllEnemies', 'hitTarget']);
    return [...c.onPlay, ...c.onDeath].some((e) => degats.has(e.t));
}

/**
 * Décide le changement d'une carte à partir de son écart corrigé.
 *
 * @param {Card} c
 * @param {number} ecart Lueur d'écart (positif = sous-payée)
 * @param {boolean} accord le barème et la simulation vont dans le même sens (ou pas de simulation)
 * @param {boolean} palier7 la carte fait partie des légendaires choisies pour le palier 7
 * @returns {Changement | null}
 */
function decider(c: Card, ecart: number, accord: boolean, palier7: boolean): Changement | null {
    const avant = { cout: c.cost, atk: c.atk, pv: c.hp };
    const base = { id: c.id, nom: c.name, peuple: c.faction, rarete: c.rarity ?? '', avant, ecart };
    const creature = c.kind === 'creature';

    // Palier 7 : renforcée si besoin pour dépasser nettement les meilleures cartes à 6.
    if (palier7) {
        const manque = Math.max(0, Math.round((VALEUR_PALIER_7 - (c.cost + ecart)) / LUEUR_PAR_POINT));
        const stats = creature ? ajusterStats(c, manque) : { atk: c.atk, pv: c.hp };
        return { ...base, apres: { cout: 7, ...stats }, raison: 'palier 7' };
    }

    // Le barème seul peut se tromper (synergies, tags) : on ne touche que si la simulation confirme.
    if (!accord || Math.abs(ecart) < SEUIL_STATS) return null;
    // Un sort n'a pas de stats à retoucher : seul un gros écart justifie de changer son coût.
    if (!creature && Math.abs(ecart) < SEUIL_COUT) return null;

    // Écart énorme : le calcul ne suffit plus (effet mal estimé, synergie…), on décide à la main.
    if (Math.abs(ecart) > SEUIL_A_LA_MAIN) {
        // Exception décidée le 2026-12-09 : les petites cartes qui infligent des dégâts en arrivant (ou en mourant)
        // gagnent bien plus que leur coût dans tous les peuples. Elles prennent un cran de coût.
        if (ecart > 0 && infligeDegats(c)) {
            return { ...base, apres: { ...avant, cout: Math.min(Math.max(6, c.cost), c.cost + 1) }, raison: 'coût +' };
        }
        return { ...base, apres: { ...avant }, raison: 'à revoir' };
    }

    // Gros écart (ou sort, qui n'a pas de stats) : on change le coût, d'un cran au plus.
    if (Math.abs(ecart) >= SEUIL_COUT || !creature) {
        const cout = Math.min(Math.max(6, c.cost), Math.max(1, c.cost + Math.sign(ecart)));
        if (cout === c.cost) return null;
        return { ...base, apres: { cout, atk: c.atk, pv: c.hp }, raison: ecart > 0 ? 'coût +' : 'coût −' };
    }

    // Petit écart : on retouche les stats en gardant le coût.
    const brut = -Math.round(ecart / LUEUR_PAR_POINT);
    const points = Math.max(-MAX_POINTS, Math.min(MAX_POINTS, brut));
    const stats = ajusterStats(c, points);
    if (stats.atk === c.atk && stats.pv === c.hp) return null;
    return { ...base, apres: { cout: c.cost, ...stats }, raison: ecart > 0 ? 'stats −' : 'stats +' };
}

/**
 * Empreinte des règles d'une carte avec un coût et des stats donnés (mêmes champs que server/test/card-twins.mjs).
 *
 * @param {Card} c
 * @param {number} cout
 * @param {number} atk
 * @param {number} pv
 * @returns {string}
 */
function empreinte(c: Card, cout: number, atk: number, pv: number): string {
    return JSON.stringify([
        c.faction, c.kind, cout, atk, pv, c.keywords, c.scaling, c.onPlay, c.onDeath, c.grow, c.sleeps ?? null, c.target,
    ]);
}

/**
 * Garde un changement seulement s'il ne crée pas de jumelle. Sinon, essaie de répartir autrement les mêmes points
 * entre ATQ et PV ; si rien ne marche, la carte reste telle quelle. Met à jour les empreintes prises.
 *
 * @param {Card} c
 * @param {Changement} ch
 * @param {Map<string, number>} prises empreinte → nombre de cartes
 * @returns {Changement | null}
 */
function sansJumelle(c: Card, ch: Changement, prises: Map<string, number>): Changement | null {
    if (ch.raison === 'à revoir') return ch;

    const total = ch.apres.atk + ch.apres.pv;
    const essais = [ch.apres, { ...ch.apres, atk: ch.apres.atk + 1, pv: ch.apres.pv - 1 }, { ...ch.apres, atk: ch.apres.atk - 1, pv: ch.apres.pv + 1 }];
    const ancienne = empreinte(c, c.cost, c.atk, c.hp);

    // Un sort n'a pas de stats à répartir : seul le changement de coût est essayé.
    for (const e of c.kind === 'spell' ? [ch.apres] : essais) {
        if (c.kind === 'creature' && (e.pv < 1 || e.atk < 0 || e.atk + e.pv !== total)) continue;
        if (c.atk > 0 && e.atk < 1) continue;
        const k = empreinte(c, e.cout, e.atk, e.pv);
        if (prises.get(k)) continue;
        prises.set(ancienne, (prises.get(ancienne) ?? 1) - 1);
        prises.set(k, 1);
        return { ...ch, apres: e };
    }
    return null;
}

/**
 * Courbe de coûts d'un peuple (nombre de cartes par coût 1 à 7).
 *
 * @param {{ cost: number }[]} cartes
 * @returns {number[]}
 */
function courbe(cartes: { cost: number }[]): number[] {
    return [1, 2, 3, 4, 5, 6, 7].map((k) => cartes.filter((c) => c.cost === k).length);
}

/** Point d'entrée : calcule les changements et écrit le rapport. */
function main() {
    const chemins = process.argv.slice(2);
    if (!chemins.length) throw new Error('donner au moins un fichier de simulation');

    const cartes = ALL_CARDS.filter((c) => c.collectible);
    const { valeur } = calerBareme(cartes);
    const ecartBareme = (c: Card) => valeur(c) - c.cost;
    const sim = ecartsSimulation(cartes, lireSimulations(chemins));
    const pente = penteSimulation(cartes, ecartBareme, sim);

    // Incertitude du barème : écart-type de ses résidus.
    const sigmaB = Math.sqrt(cartes.reduce((s, c) => s + ecartBareme(c) ** 2, 0) / cartes.length);

    // Écart corrigé de chaque carte : barème et simulation pondérés par leur fiabilité.
    const ecarts = new Map<string, { ecart: number; accord: boolean }>();
    for (const c of cartes) {
        const uB = ecartBareme(c);
        const s = sim.get(c.id);
        if (!s || pente <= 0) {
            ecarts.set(c.id, { ecart: uB, accord: true });
            continue;
        }
        const uS = s.d / pente;
        const sigmaS = s.se / pente;
        const ecart = (uB / sigmaB ** 2 + uS / sigmaS ** 2) / (1 / sigmaB ** 2 + 1 / sigmaS ** 2);
        ecarts.set(c.id, { ecart, accord: Math.sign(uS) === Math.sign(uB) });
    }

    // Peuple trop fort ou trop faible : toutes ses cartes glissent un peu dans le même sens. L'écart du peuple est
    // réparti sur un tiers de deck (≈ les cartes qu'on joue vraiment dans une partie), pour que les cartes proches
    // d'un seuil basculent. Mesuré : réparti sur le deck entier, c'était trop faible pour ramener un peuple à 50 %.
    const peuples = tauxPeuples(chemins);
    for (const c of cartes) {
        const wr = peuples.get(c.faction);
        const e = ecarts.get(c.id)!;
        if (wr !== undefined && pente > 0) e.ecart += (wr - 0.5) / ((CONFIG.DECK_SIZE / 3) * pente);
    }

    // Palier 7 : dans chaque peuple, les légendaires à 6 qui valent le plus.
    const palier7 = new Set<string>();
    for (const [peuple, n] of Object.entries(PALIER_7)) {
        const dejaA7 = cartes.filter((c) => c.faction === peuple && c.cost === 7).length;
        cartes
            .filter((c) => c.faction === peuple && c.cost === 6 && c.rarity === 'legendaire')
            .sort((a, b) => ecarts.get(b.id)!.ecart - ecarts.get(a.id)!.ecart)
            .slice(0, Math.max(0, n - dejaA7))
            .forEach((c) => palier7.add(c.id));
    }

    // Empreintes de règles déjà prises : une retouche ne doit pas créer de cartes jumelles (test card-twins).
    const prises = new Map<string, number>();
    for (const c of cartes) prises.set(empreinte(c, c.cost, c.atk, c.hp), (prises.get(empreinte(c, c.cost, c.atk, c.hp)) ?? 0) + 1);

    const changements: Changement[] = [];
    for (const c of cartes) {
        const { ecart, accord } = ecarts.get(c.id)!;
        const ch = decider(c, ecart, accord, palier7.has(c.id));
        if (!ch) continue;
        const libre = sansJumelle(c, ch, prises);
        if (libre) changements.push(libre);
    }

    const dossier = fileURLToPath(new URL('../propositions/refonte-7/', import.meta.url));
    mkdirSync(dossier, { recursive: true });
    writeFileSync(dossier + 'changements.json', JSON.stringify(changements, null, 2));
    writeFileSync(dossier + 'rapport.md', rapport(cartes, changements, pente, sigmaB, sim.size));
    console.log(`${changements.length} changements → ${dossier}`);
}

/**
 * Rapport lisible : résumé par peuple, courbes avant/après, cartes au palier 7, plus gros changements.
 *
 * @returns {string}
 */
function rapport(cartes: Card[], ch: Changement[], pente: number, sigmaB: number, nSim: number): string {
    const parId = new Map(ch.map((x) => [x.id, x]));
    const apres = (c: Card) => parId.get(c.id)?.apres.cout ?? c.cost;
    const peuples = [...new Set(cartes.map((c) => c.faction))];
    const fmt = (x: { cout: number; atk: number; pv: number }, sort: boolean) =>
        sort ? `${x.cout}` : `${x.cout} · ${x.atk}/${x.pv}`;
    const estSort = (x: Changement) => cartes.find((c) => c.id === x.id)!.kind === 'spell';
    const lignes: string[] = [];

    lignes.push('# Refonte des paliers 1–7 — proposition', '');
    lignes.push(
        `Calcul : barème calé sur ${cartes.length} cartes (incertitude ±${sigmaB.toFixed(2)} Lueur), croisé avec ` +
            `${nSim} cartes mesurées en simulation (1 Lueur d'écart ≈ ${(100 * pente).toFixed(1)} points de victoire).`,
        '',
    );
    lignes.push(`**${ch.length} cartes changent** sur ${cartes.length}.`, '');

    lignes.push('## Résumé par peuple', '');
    lignes.push('| Peuple | Palier 7 | Coût changé | Stats retouchées | Courbe avant (1→6) | Courbe après (1→7) |');
    lignes.push('|---|---|---|---|---|---|');
    for (const p of peuples) {
        const cp = cartes.filter((c) => c.faction === p);
        const chp = ch.filter((x) => x.peuple === p);
        const n = (r: (x: Changement) => boolean) => chp.filter(r).length;
        lignes.push(
            `| ${p} | ${n((x) => x.raison === 'palier 7')} | ${n((x) => x.raison.startsWith('coût'))} | ` +
                `${n((x) => x.raison.startsWith('stats'))} | ${courbe(cp).slice(0, 6).join(' / ')} | ` +
                `${courbe(cp.map((c) => ({ cost: apres(c) }))).join(' / ')} |`,
        );
    }

    lignes.push('', '## Cartes au palier 7', '');
    for (const p of peuples) {
        const sept = ch.filter((x) => x.peuple === p && x.raison === 'palier 7');
        if (!sept.length) continue;
        lignes.push(`**${p}** : ` + sept.map((x) => `${x.nom} (${fmt(x.apres, estSort(x))})`).join(' · '), '');
    }

    lignes.push('## Changements de coût', '');
    lignes.push('| Peuple | Carte | Avant | Après | Écart |', '|---|---|---|---|---|');
    for (const x of ch.filter((x) => x.raison.startsWith('coût')).sort((a, b) => b.ecart - a.ecart)) {
        lignes.push(
            `| ${x.peuple} | ${x.nom} | ${fmt(x.avant, estSort(x))} | ${fmt(x.apres, estSort(x))} | ${x.ecart > 0 ? '+' : ''}${x.ecart.toFixed(1)} |`,
        );
    }

    lignes.push('', '## À revoir à la main', '');
    lignes.push('Écart trop grand pour une correction automatique : le calcul estime sans doute mal leur effet.', '');
    lignes.push('| Peuple | Carte | Actuel | Écart |', '|---|---|---|---|');
    for (const x of ch.filter((x) => x.raison === 'à revoir').sort((a, b) => b.ecart - a.ecart)) {
        lignes.push(`| ${x.peuple} | ${x.nom} | ${fmt(x.avant, estSort(x))} | ${x.ecart > 0 ? '+' : ''}${x.ecart.toFixed(1)} |`);
    }

    lignes.push('', '## Stats retouchées (coût inchangé)', '');
    lignes.push('| Peuple | Carte | Avant | Après |', '|---|---|---|---|');
    for (const x of ch.filter((x) => x.raison.startsWith('stats'))) {
        lignes.push(`| ${x.peuple} | ${x.nom} | ${fmt(x.avant, false)} | ${fmt(x.apres, false)} |`);
    }

    return lignes.join('\n') + '\n';
}

main();
