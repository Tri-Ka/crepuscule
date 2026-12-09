// Planches de retouche : régénère seulement les illustrations refusées à la relecture (anachronisme, scène qui ne
// colle pas au texte…), avec leur description corrigée. Les vignettes découpées remplacent les anciennes.
// Usage (depuis le dossier du jeu) :
//   node art/prompts/retouches-horizon.mjs <n° de série> <id> <id> …
//   node art/generer-planches.mjs planche-horizon-retouche-<n° de série> --parallele 2
import fs from 'node:fs';
import { writeSheets } from './planches.mjs';

const { ART_HORIZON } = await import('../../src/cards/horizon.ts');
const { ART_REFERENCES } = await import('../../src/cards/references.ts');
const { ART_PUISSANCE } = await import('../../src/cards/art-puissance.ts');

const [serie, ...ids] = process.argv.slice(2);
if (!serie || !ids.length) {
    console.error('Usage : node art/prompts/retouches-horizon.mjs <n° de série> <id> <id> …');
    process.exit(1);
}

/**
 * Toutes les descriptions connues, la plus récente l'emportant : une référence remplace l'illustration d'origine,
 * et une description « puissance » (art-puissance.ts) remplace tout le reste.
 */
const descriptions = new Map([
    ...Object.values(ART_HORIZON).flat(),
    ...ART_REFERENCES,
    ...Object.entries(ART_PUISSANCE),
]);

const art = ids.map((id) => {
    const texte = descriptions.get(id);
    if (!texte) throw new Error(`Aucune description pour ${id}`);
    return [id, texte];
});

const tags = writeSheets(`planche-horizon-retouche-${serie}`, art);
const consigne = fs.readFileSync('art/prompts/planche-horizon-pirates-01.txt', 'utf8').split('\nCertaines cases')[1];
for (const tag of tags) if (consigne) fs.appendFileSync(`art/prompts/${tag}.txt`, `\nCertaines cases${consigne}`);
console.log(tags.join('\n'));
