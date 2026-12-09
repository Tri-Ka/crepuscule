// Écrit src/cards/paliers.ts à partir de propositions/refonte-7/changements.json.
//
// Les cartes ne sont pas réécrites dans leurs fichiers d'origine : plusieurs passes les modifient déjà après coup
// (dragons-refonte.ts, cycle.ts). La refonte des paliers est donc une table appliquée EN DERNIER par
// src/cards/index.ts, avec le coût, l'ATQ et les PV finaux de chaque carte touchée. Identifiants et noms ne changent
// pas : collections et decks des joueurs restent valides.
//
//   npx tsx outils/appliquer-paliers.ts            → fusionne le tour courant dans cumul.json, génère src/cards/paliers.ts
//   npx tsx outils/appliquer-paliers.ts --verifier → vérifie que les cartes chargées ont les valeurs visées

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Changement } from './proposition-paliers.ts';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const FICHIER_CHANGEMENTS = RACINE + 'propositions/refonte-7/changements.json';
/** Tous les tours d'équilibrage cumulés : état d'origine de chaque carte, et ses valeurs finales. */
const FICHIER_CUMUL = RACINE + 'propositions/refonte-7/cumul.json';
const FICHIER_TABLE = RACINE + 'src/cards/paliers.ts';

/**
 * Fusionne le tour d'équilibrage courant (changements.json) dans le cumul : l'état « avant » reste celui d'origine,
 * les valeurs « après » sont celles du dernier tour. Une carte revenue à son état d'origine sort de la table.
 *
 * @returns {Changement[]} cumul des cartes réellement modifiées
 */
function fusionner(): Changement[] {
    const tour: Changement[] = JSON.parse(readFileSync(FICHIER_CHANGEMENTS, 'utf8'));
    const cumul = new Map<string, Changement>(
        existsSync(FICHIER_CUMUL)
            ? (JSON.parse(readFileSync(FICHIER_CUMUL, 'utf8')) as Changement[]).map((ch) => [ch.id, ch])
            : [],
    );

    for (const ch of tour) {
        const ancien = cumul.get(ch.id);
        // Une carte « à revoir » attend une décision à la main : on n'y touche pas.
        if (ch.raison === 'à revoir') continue;
        cumul.set(ch.id, ancien ? { ...ch, avant: ancien.avant, raison: `${ancien.raison}, ${ch.raison}` } : ch);
    }

    const modifiees = [...cumul.values()].filter(
        (ch) => ch.avant.cout !== ch.apres.cout || ch.avant.atk !== ch.apres.atk || ch.avant.pv !== ch.apres.pv,
    );
    writeFileSync(FICHIER_CUMUL, JSON.stringify(modifiees, null, 2));
    return modifiees;
}

/**
 * Lit le cumul déjà fusionné.
 *
 * @returns {Changement[]}
 */
function lireCumul(): Changement[] {
    return JSON.parse(readFileSync(FICHIER_CUMUL, 'utf8'));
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

/** Génère le fichier de table, groupé par peuple. */
function generer() {
    const changements = fusionner();
    const peuples = [...new Set(changements.map((ch) => ch.peuple))];
    const blocs = peuples.map((p) => {
        const lignes = changements.filter((ch) => ch.peuple === p).map(ligne);
        return `    // ----- ${p} -----\n${lignes.join('\n')}`;
    });

    const code = `// Refonte des paliers de coût 1–7 (Lueur max 7) : coût, ATQ et PV finaux des cartes touchées.
// FICHIER GÉNÉRÉ par outils/appliquer-paliers.ts à partir de propositions/refonte-7/changements.json :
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
    console.log(`${changements.length} cartes dans src/cards/paliers.ts`);
}

/** Recharge les cartes et vérifie que chaque changement est bien en place. */
async function verifier() {
    const { CARD_BY_ID } = await import('../src/cards/index.ts');
    const erreurs = lireCumul().filter((ch) => {
        const c = CARD_BY_ID[ch.id];
        return c.cost !== ch.apres.cout || c.atk !== ch.apres.atk || c.hp !== ch.apres.pv;
    });
    console.log(erreurs.length ? `${erreurs.length} écarts : ${erreurs.map((e) => e.id).join(', ')}` : 'Toutes les cartes sont conformes.');
}

if (process.argv.includes('--verifier')) await verifier();
else generer();
