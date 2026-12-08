// Planches de l'extension « Terres marquées » (30 cartes par peuple, src/cards/terres.ts → ART_TERRES) : écrit un
// prompt complet et un manifeste par planche. Chaque peuple a 3 planches 3 × 3 (27 cartes) ; les 3 cartes restantes
// de chaque peuple sont regroupées dans les planches « mix » (même style, références de chaque peuple concerné).
// Usage (depuis jeu-cartes/) :
//   node art/prompts/cartes-terres.mjs
//   puis générer chaque planche à partir de art/prompts/planche-terres-*.txt (codex exec, une planche par appel)
//   puis node slice-art.mjs art/planches/planche-terres-<peuple>-NN.png … (découpe vers art/<dossier>/<id>.png)
import { writeSheets } from './planches.mjs';

const { ART_TERRES } = await import('../../src/cards/terres.ts');

const PER_FACTION = 27; // 3 planches pleines par peuple
const tags = [];
const rest = [];
for (const [faction, art] of Object.entries(ART_TERRES)) {
    tags.push(...writeSheets(`planche-terres-${faction}`, art.slice(0, PER_FACTION)));
    rest.push(...art.slice(PER_FACTION));
}
tags.push(...writeSheets('planche-terres-mix', rest));

console.log(`${Object.values(ART_TERRES).flat().length} illustrations, ${tags.length} planches :`);
console.log(tags.join('\n'));
