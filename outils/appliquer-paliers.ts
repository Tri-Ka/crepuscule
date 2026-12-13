// Écrit src/cards/paliers.ts à partir des tours d'équilibrage (propositions/refonte-7/).
//
// Les cartes ne sont pas réécrites dans leurs fichiers d'origine : plusieurs passes les modifient déjà après coup
// (dragons-refonte.ts, cycle.ts). La refonte des paliers est donc une table appliquée EN DERNIER par
// src/cards/index.ts, avec le coût, l'ATQ et les PV finaux de chaque carte touchée. Identifiants et noms ne changent
// pas : collections et decks des joueurs restent valides.
//
// Deux garde-fous évitent l'emballement constaté en décembre 2026 (Vigie de la brume passée de 2 · 1/4 à 2 · 5/5) :
//   - l'état « avant » de chaque carte vient TOUJOURS de AVANT_PALIERS (valeurs des fichiers de cartes), jamais
//     d'un tour précédent, et une même raison n'est comptée qu'une fois ;
//   - stats selon le coût : toute créature doit valoir, au barème calé sur les cartes d'origine, à peu près son coût
//     (une marge selon sa rareté). Au-delà elle perd des points d'ATQ / de PV, en dessous elle en gagne.
//
//   npx tsx outils/appliquer-paliers.ts            → fusionne le tour courant dans cumul.json, génère src/cards/paliers.ts
//   npx tsx outils/appliquer-paliers.ts --regenerer → régénère src/cards/paliers.ts depuis cumul.json seul
//   npx tsx outils/appliquer-paliers.ts --verifier → vérifie que les cartes chargées ont les valeurs visées

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS, AVANT_PALIERS } from '../src/cards/index.ts';
import type { Card } from '../src/types.ts';
import { JUMELLES_ADMISES } from '../src/cards/jumelles.ts';
import { calerBareme } from './bareme.ts';
import type { Changement } from './proposition-paliers.ts';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const FICHIER_CHANGEMENTS = RACINE + 'propositions/refonte-7/changements.json';
/** Tous les tours d'équilibrage cumulés : état d'origine de chaque carte, et ses valeurs finales. */
const FICHIER_CUMUL = RACINE + 'propositions/refonte-7/cumul.json';
const FICHIER_TABLE = RACINE + 'src/cards/paliers.ts';

/**
 * Marge au-dessus du coût (en Lueur, au barème d'origine) qu'une créature de la table peut atteindre, selon sa
 * rareté : une carte plus rare peut être un peu plus forte, une commune reste sage.
 */
const MARGE: Record<string, number> = { commune: 0.3, rare: 0.5, epique: 0.7, legendaire: 1 };

/** Marge sous le coût (en Lueur, au barème d'origine) en dessous de laquelle une créature est remontée. */
const MARGE_BAS = 0.3;

/**
 * Décalage de la fourchette par peuple, calé par simulation (node src/cardstats.ts, peuples entre 45 et 55 %) : le
 * barème paie mal le manque d'effets des peuples « grosses créatures » (Sauriens, Dragons) et paie mal la force des
 * effets des peuples rusés (Fées, Elfes…). Variable MARGE_PEUPLE (JSON) pour essayer d'autres valeurs.
 */
const MARGE_PEUPLE: Record<string, number> = process.env.MARGE_PEUPLE
    ? JSON.parse(process.env.MARGE_PEUPLE)
    : { sauriens: 0.29, dragons: 0.53, fees: -0.41, elfes: -0.24, orcs: -0.14, squelettes: -0.3, humains: 0.06, nains: 0.08, demons: 0.03, pirates: 0.06 };

/** Rang de rareté : à règles égales, une carte plus rare doit rester au moins aussi forte qu'une plus commune. */
const RANG: Record<string, number> = { commune: 0, rare: 1, epique: 2, legendaire: 3 };

/** Stats finales d'une carte. */
type Etat = { cout: number; atk: number; pv: number };

/**
 * État d'origine d'une carte (avant toute retouche de la table).
 *
 * @param {string} id
 * @returns {Etat}
 */
function origine(id: string): Etat {
    const b = AVANT_PALIERS.get(id)!;
    return { cout: b.cost, atk: b.atk, pv: b.hp };
}

/**
 * Entrée de table vierge pour une carte encore à son état d'origine.
 *
 * @param {Card} c
 * @returns {Changement}
 */
function nouveauChangement(c: Card): Changement {
    const o = origine(c.id);
    return { id: c.id, nom: c.name, peuple: c.faction, rarete: c.rarity ?? 'commune', avant: o, apres: o, ecart: 0, raison: '' };
}

/**
 * Lit un fichier de changements.
 *
 * @param {string} chemin
 * @returns {Changement[]}
 */
function lire(chemin: string): Changement[] {
    return existsSync(chemin) ? JSON.parse(readFileSync(chemin, 'utf8')) : [];
}

/**
 * Réunit deux listes de raisons sans doublon (« stats +, stats + » → « stats + »).
 *
 * @param {string[]} raisons
 * @returns {string}
 */
function joindreRaisons(...raisons: string[]): string {
    const toutes = raisons.flatMap((r) => r.split(', ')).filter(Boolean);
    return [...new Set(toutes)].join(', ');
}

/**
 * Une carte est-elle encore différente de son état d'origine ?
 *
 * @param {Changement} ch
 * @returns {boolean}
 */
function modifiee(ch: Changement): boolean {
    return ch.avant.cout !== ch.apres.cout || ch.avant.atk !== ch.apres.atk || ch.avant.pv !== ch.apres.pv;
}

/**
 * Fusionne le tour d'équilibrage courant (changements.json) dans le cumul : l'état « avant » est toujours celui des
 * fichiers de cartes, les valeurs « après » sont celles du dernier tour. Une carte revenue à son état d'origine sort
 * de la table.
 *
 * @param {boolean} avecTour faux : ne relit que le cumul (régénération)
 * @returns {Changement[]} cumul des cartes réellement modifiées
 */
function fusionner(avecTour: boolean): Changement[] {
    const cumul = new Map<string, Changement>(lire(FICHIER_CUMUL).map((ch) => [ch.id, ch]));
    const tour = avecTour ? lire(FICHIER_CHANGEMENTS) : [];

    for (const ch of tour) {
        // Une carte « à revoir » attend une décision à la main : on n'y touche pas.
        if (ch.raison === 'à revoir') continue;
        const ancien = cumul.get(ch.id);
        cumul.set(ch.id, { ...ch, raison: joindreRaisons(ancien?.raison ?? '', ch.raison) });
    }

    // L'origine est recalculée à chaque fois : un cumul abîmé par un ancien tour se répare tout seul.
    const propres = [...cumul.values()]
        .filter((ch) => AVANT_PALIERS.has(ch.id))
        .map((ch) => ({ ...ch, avant: origine(ch.id), raison: joindreRaisons(ch.raison) }));
    return propres.filter(modifiee);
}

/**
 * Valeur d'une créature au barème calé sur les cartes d'origine, pour un état donné (coût exclu : c'est ce qu'on compare).
 *
 * @returns {(c: Card, e: Etat) => number}
 */
function evaluateur(): (c: Card, e: Etat) => number {
    const base = (c: Card): Card => {
        const o = AVANT_PALIERS.get(c.id)!;
        return { ...c, cost: o.cost, atk: o.atk, hp: o.hp };
    };
    const { valeur, prix } = calerBareme(ALL_CARDS.filter((c) => c.collectible).map(base));
    const prixAtk = prix.get('stat:atk')!;
    const prixPv = prix.get('stat:pv')!;
    return (c, e) => {
        const o = base(c);
        return valeur(o) + (e.atk - o.atk) * prixAtk + (e.pv - o.hp) * prixPv;
    };
}

/**
 * Stats selon le coût : toute créature à collectionner doit valoir, au barème, entre son coût − MARGE_BAS et son coût
 * + la marge de sa rareté. Trop forte, elle perd d'abord sur sa stat la plus haute (les PV à égalité) ; trop faible,
 * elle gagne sur sa stat la plus basse (l'ATQ à égalité). Jamais sous 1 PV, jamais sous 1 ATQ pour une créature qui
 * attaquait ; un mur (0 ATQ) ne gagne que des PV. Les cartes touchées entrent dans la table.
 *
 * @param {Changement[]} changements modifiés sur place (une carte peut y être ajoutée)
 */
function ajusterAuCout(changements: Changement[]) {
    const v = evaluateur();
    const parId = new Map(changements.map((ch) => [ch.id, ch]));

    for (const c of ALL_CARDS) {
        if (c.kind !== 'creature' || !c.collectible || !AVANT_PALIERS.has(c.id)) continue;
        const o = origine(c.id);
        const actuel = parId.get(c.id)?.apres ?? o;
        const e = { ...actuel };
        const decalage = MARGE_PEUPLE[c.faction] ?? 0;
        const haut = e.cout + decalage + (MARGE[c.rarity ?? 'commune'] ?? MARGE.commune);
        const bas = e.cout + decalage - MARGE_BAS;
        const atkMin = o.atk > 0 ? 1 : 0;

        while (v(c, e) > haut) {
            if (e.pv > 1 && (e.pv >= e.atk || e.atk <= atkMin)) e.pv--;
            else if (e.atk > atkMin) e.atk--;
            else break;
        }
        while (v(c, e) < bas) {
            if (atkMin && e.atk <= e.pv) e.atk++;
            else e.pv++;
        }
        if (e.atk === actuel.atk && e.pv === actuel.pv) continue;

        const ch = parId.get(c.id) ?? nouveauChangement(c);
        ch.apres = e;
        ch.raison = joindreRaisons(ch.raison, 'stats selon le coût');
        if (!parId.has(c.id)) {
            parId.set(c.id, ch);
            changements.push(ch);
        }
    }
}

/**
 * Règles d'une créature hors stats et hors bonus conditionnels (même empreinte que outils/rarete-coherente.ts).
 *
 * @param {Card} c
 * @param {number} cout coût final
 * @returns {string}
 */
function empreinte(c: Card, cout: number): string {
    return JSON.stringify([c.faction, cout, c.keywords ?? [], c.onPlay ?? [], c.onDeath ?? [], c.grow ?? null]);
}

/**
 * Après l'ajustement au coût, une rare ne doit pas se retrouver dominée par une commune aux mêmes règles (ni plus d'ATQ, ni plus
 * de PV, ni plus de bonus, ni l'avantage de rester éveillée) : elle reçoit le point qui suffit à s'en distinguer,
 * sur la stat qui coûte le moins de points.
 *
 * @param {Changement[]} changements modifiés sur place (une carte de la table peut y être ajoutée)
 */
function garderRarete(changements: Changement[]) {
    const parId = new Map(changements.map((ch) => [ch.id, ch]));
    const etat = (c: Card): Etat => parId.get(c.id)?.apres ?? origine(c.id);
    const creatures = ALL_CARDS.filter((c) => c.kind === 'creature' && c.collectible && AVANT_PALIERS.has(c.id));
    const groupes = new Map<string, Card[]>();
    for (const c of creatures) {
        const k = empreinte(c, etat(c).cout);
        groupes.set(k, [...(groupes.get(k) ?? []), c]);
    }

    for (const groupe of groupes.values()) {
        groupe.sort((x, y) => (RANG[x.rarity ?? 'commune'] ?? 0) - (RANG[y.rarity ?? 'commune'] ?? 0));
        for (const a of groupe)
            for (const b of groupe) {
                if ((RANG[a.rarity ?? 'commune'] ?? 0) <= (RANG[b.rarity ?? 'commune'] ?? 0)) continue;
                const ea = etat(a);
                const eb = etat(b);
                const plusDeBonus = (a.scaling?.length ?? 0) > (b.scaling?.length ?? 0);
                const resteEveillee = !a.sleeps && !!b.sleeps;
                if (ea.atk > eb.atk || ea.pv > eb.pv || plusDeBonus || resteEveillee) continue;
                const pourAtk = eb.atk + 1 - ea.atk;
                const pourPv = eb.pv + 1 - ea.pv;
                const apres = pourPv <= pourAtk || a.atk === 0 ? { ...ea, pv: eb.pv + 1 } : { ...ea, atk: eb.atk + 1 };
                const ch = parId.get(a.id) ?? nouveauChangement(a);
                ch.apres = apres;
                ch.raison = joindreRaisons(ch.raison, 'rareté : plus forte que la commune équivalente');
                if (!parId.has(a.id)) {
                    parId.set(a.id, ch);
                    changements.push(ch);
                }
            }
    }
}

/**
 * Empreinte complète des règles d'une carte avec un état donné (même calcul que server/test/card-twins.mjs).
 *
 * @param {Card} c
 * @param {Etat} e
 * @returns {string}
 */
function regles(c: Card, e: Etat): string {
    return JSON.stringify([
        c.faction, c.kind, e.cout, e.atk, e.pv, c.keywords, c.scaling, c.onPlay, c.onDeath, c.grow, c.sleeps ?? null, c.target,
    ]);
}

/**
 * Deux cartes d'un peuple arrivées aux mêmes règles seraient jumelles (interdit, sauf groupes de src/cards/jumelles.ts) :
 * la carte retouchée bascule un point d'une stat vers l'autre, puis gagne ou perd un point si ça ne suffit pas.
 *
 * @param {Changement[]} changements modifiés sur place
 */
function separerJumelles(changements: Changement[]) {
    const parId = new Map(changements.map((ch) => [ch.id, ch]));
    const cartes = ALL_CARDS.filter((c) => c.collectible && AVANT_PALIERS.has(c.id));
    const etat = (c: Card): Etat => parId.get(c.id)?.apres ?? origine(c.id);
    // jumelles admises : une carte peut partager ses règles avec les autres cartes de son groupe, pas avec une autre
    const groupeAdmis = new Map<string, Set<string>>();
    for (const g of JUMELLES_ADMISES) for (const id of g) groupeAdmis.set(id, new Set(g));
    const prises = new Map<string, string[]>();
    const prendre = (c: Card, e: Etat) => prises.set(regles(c, e), [...(prises.get(regles(c, e)) ?? []), c.id]);
    const libre = (c: Card, e: Etat) => (prises.get(regles(c, e)) ?? []).every((id) => groupeAdmis.get(c.id)?.has(id));

    // les cartes non retouchées gardent leur place ; les retouchées, et celles qui tombent sur une place prise, s'écartent
    const aPlacer: Card[] = [];
    for (const c of cartes) {
        if (c.kind === 'creature' && (parId.has(c.id) || !libre(c, etat(c)))) aPlacer.push(c);
        else prendre(c, etat(c));
    }

    for (const c of aPlacer) {
        const e = etat(c);
        const atkMin = origine(c.id).atk > 0 ? 1 : 0;
        const essais: Etat[] = [
            e,
            { ...e, atk: e.atk - 1, pv: e.pv + 1 },
            { ...e, atk: e.atk + 1, pv: e.pv - 1 },
            { ...e, pv: e.pv + 1 },
            { ...e, pv: e.pv - 1 },
            { ...e, atk: e.atk + 1 },
            { ...e, atk: e.atk - 1 },
            { ...e, atk: e.atk - 2, pv: e.pv + 2 },
            { ...e, atk: e.atk + 2, pv: e.pv - 2 },
            { ...e, atk: e.atk + 1, pv: e.pv + 1 },
            { ...e, pv: e.pv + 2 },
            { ...e, atk: e.atk + 2 },
        ].filter((x) => x.pv >= 1 && x.atk >= atkMin && (atkMin > 0 || x.atk === 0));
        const place = essais.find((x) => libre(c, x)) ?? e;
        prendre(c, place);
        if (place !== e) {
            const ch = parId.get(c.id) ?? nouveauChangement(c);
            if (!parId.has(c.id)) {
                parId.set(c.id, ch);
                changements.push(ch);
            }
            ch.apres = place;
            ch.raison = joindreRaisons(ch.raison, 'pas de jumelle');
        }
    }
}

/**
 * Une ligne de la table : valeurs finales, et l'ancien état en commentaire pour la relecture.
 *
 * @param {Changement} ch
 * @returns {string}
 */
function ligne(ch: Changement): string {
    const sort = ch.avant.atk === 0 && ch.avant.pv === 0 && ch.apres.atk === 0 && ch.apres.pv === 0;
    const valeurs = sort
        ? `{ cost: ${ch.apres.cout} }`
        : `{ cost: ${ch.apres.cout}, atk: ${ch.apres.atk}, hp: ${ch.apres.pv} }`;
    const avant = sort ? `${ch.avant.cout}` : `${ch.avant.cout} · ${ch.avant.atk}/${ch.avant.pv}`;
    return `    ${ch.id}: ${valeurs}, // ${ch.nom} — avant ${avant} (${ch.raison})`;
}

/**
 * Génère le fichier de table, groupé par peuple, et réécrit le cumul nettoyé.
 *
 * @param {boolean} avecTour fusionner aussi changements.json
 */
function generer(avecTour: boolean) {
    const changements = fusionner(avecTour);
    ajusterAuCout(changements);
    // rareté et jumelles se corrigent l'une l'autre : quelques passes jusqu'à ce que plus rien ne bouge
    for (let passe = 0; passe < 4; passe++) {
        const avant = JSON.stringify(changements.map((ch) => ch.apres));
        garderRarete(changements);
        separerJumelles(changements);
        if (JSON.stringify(changements.map((ch) => ch.apres)) === avant) break;
    }
    const gardes = changements.filter(modifiee);
    writeFileSync(FICHIER_CUMUL, JSON.stringify(gardes, null, 2) + '\n');

    const peuples = [...new Set(gardes.map((ch) => ch.peuple))];
    const blocs = peuples.map((p) => {
        const lignes = gardes.filter((ch) => ch.peuple === p).map(ligne);
        return `    // ----- ${p} -----\n${lignes.join('\n')}`;
    });

    const code = `// Refonte des paliers de coût 1–7 (Lueur max 7) : coût, ATQ et PV finaux des cartes touchées.
// FICHIER GÉNÉRÉ par outils/appliquer-paliers.ts à partir de propositions/refonte-7/cumul.json :
// modifier la proposition puis régénérer, plutôt que d'éditer à la main.
//
// Appliqué EN DERNIER (après dragons-refonte.ts et cycle.ts) : ces valeurs sont celles que voit le joueur.

import type { Card } from '../types.ts';

/** Nouvelles valeurs d'une carte. */
interface Palier {
    cost: number;
    atk?: number;
    hp?: number;
}

export const PALIERS: Record<string, Palier> = {
${blocs.join('\n\n')}
};

/**
 * Applique la refonte des paliers aux cartes (coût, puis stats des créatures).
 *
 * @param {Card[]} cards toutes les cartes du jeu
 */
export function applyPaliers(cards: Card[]) {
    for (const c of cards) {
        const p = PALIERS[c.id];
        if (!p) continue;
        c.cost = p.cost;
        if (p.atk !== undefined) c.atk = p.atk;
        if (p.hp !== undefined) c.hp = p.hp;
    }
}
`;
    writeFileSync(FICHIER_TABLE, code);
    const ajustees = gardes.filter((ch) => ch.raison.includes('selon le coût')).length;
    console.log(`${gardes.length} cartes dans src/cards/paliers.ts (${ajustees} ajustées à leur coût)`);
}

/** Recharge les cartes et vérifie que chaque changement est bien en place. */
async function verifier() {
    const { CARD_BY_ID } = await import('../src/cards/index.ts');
    const erreurs = lire(FICHIER_CUMUL).filter((ch) => {
        const c = CARD_BY_ID[ch.id];
        return c.cost !== ch.apres.cout || c.atk !== ch.apres.atk || c.hp !== ch.apres.pv;
    });
    console.log(erreurs.length ? `${erreurs.length} écarts : ${erreurs.map((e) => e.id).join(', ')}` : 'Toutes les cartes sont conformes.');
    if (erreurs.length) process.exit(1);
}

if (process.argv.includes('--verifier')) await verifier();
else generer(!process.argv.includes('--regenerer'));
