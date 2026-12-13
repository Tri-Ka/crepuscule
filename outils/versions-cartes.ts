// Versions des cartes du code : le « x » de la version « x.y » d'une carte (même règle que les campagnes).
//
// Chaque carte a une empreinte de ses règles telles que le code les donne (coût, stats, effets, rareté…). Quand
// l'empreinte change, sa version monte d'un cran. Une retouche de l'admin est faite sur une version x : si le code
// passe en x + 1, c'est le code qui gagne pour les règles (la retouche est « dépassée », src/cards/overrides.ts).
//
// Fichiers :
//   - outils/versions-cartes.json : id → [version, empreinte] (référence, non chargée par le jeu) ;
//   - src/cards/versions.ts       : id → version, seulement pour les cartes au-delà de la version 1 (chargé par le jeu).
//
//   node outils/versions-cartes.ts            → met les versions à jour (appelé par build-web.mjs)
//   node outils/versions-cartes.ts --verifier → code de sortie 1 si une carte a changé sans que sa version suive

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS } from '../src/cards/index.ts';
import type { Card } from '../src/types.ts';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const FICHIER_REFERENCE = RACINE + 'outils/versions-cartes.json';
const FICHIER_JEU = RACINE + 'src/cards/versions.ts';

/** id → [version, empreinte]. */
type Reference = Record<string, [number, string]>;

/**
 * Empreinte des règles d'une carte (le nom, l'illustration et les tags n'en font pas partie).
 *
 * @param {Card} c
 * @returns {string}
 */
function empreinte(c: Card): string {
    const regles = [
        c.faction,
        c.kind,
        c.rarity ?? null,
        c.cost,
        c.atk,
        c.hp,
        c.keywords,
        c.scaling,
        c.onPlay,
        c.onDeath,
        c.grow ?? [],
        c.sleeps ?? null,
        c.weapon ?? null,
        c.target,
    ];
    return createHash('sha1').update(JSON.stringify(regles)).digest('hex').slice(0, 12);
}

/**
 * Calcule les nouvelles versions à partir de la référence enregistrée.
 *
 * @returns {{ reference: Reference; changees: string[] }}
 */
function calculer(): { reference: Reference; changees: string[] } {
    const ancienne: Reference = existsSync(FICHIER_REFERENCE) ? JSON.parse(readFileSync(FICHIER_REFERENCE, 'utf8')) : {};
    const reference: Reference = {};
    const changees: string[] = [];

    for (const c of [...ALL_CARDS].sort((a, b) => a.id.localeCompare(b.id))) {
        const e = empreinte(c);
        const avant = ancienne[c.id];
        if (!avant) reference[c.id] = [1, e];
        else if (avant[1] === e) reference[c.id] = avant;
        else {
            reference[c.id] = [avant[0] + 1, e];
            changees.push(c.id);
        }
    }
    return { reference, changees };
}

/**
 * Fichier chargé par le jeu : seulement les cartes au-delà de la version 1.
 *
 * @param {Reference} reference
 * @returns {string}
 */
function fichierJeu(reference: Reference): string {
    const lignes = Object.entries(reference)
        .filter(([, [v]]) => v > 1)
        .map(([id, [v]]) => `    ${id}: ${v},`);
    return `// FICHIER GÉNÉRÉ par outils/versions-cartes.ts : version du code de chaque carte (le « x » de « x.y »).
// Une carte absente est en version 1.

/** id → version des règles de la carte dans le code (au-delà de 1). */
const VERSIONS: Record<string, number> = {
${lignes.join('\n')}
};

/**
 * Version des règles d'une carte dans le code.
 *
 * @param {string} id
 * @returns {number}
 */
export function codeVersion(id: string): number {
    return VERSIONS[id] ?? 1;
}
`;
}

const { reference, changees } = calculer();
const texte = fichierJeu(reference);
const aJour = existsSync(FICHIER_JEU) && readFileSync(FICHIER_JEU, 'utf8') === texte && existsSync(FICHIER_REFERENCE);

if (process.argv.includes('--verifier')) {
    if (changees.length || !aJour) {
        console.error(`Versions des cartes à mettre à jour (${changees.length} cartes changées) : node outils/versions-cartes.ts`);
        process.exit(1);
    }
    console.log('Versions des cartes à jour.');
} else {
    // une carte par ligne : les différences restent lisibles dans git
    const lignes = Object.entries(reference).map(([id, v]) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)}`);
    writeFileSync(FICHIER_REFERENCE, `{\n${lignes.join(',\n')}\n}\n`);
    writeFileSync(FICHIER_JEU, texte);
    console.log(`Versions des cartes : ${changees.length} cartes passent à une nouvelle version.`);
}
