// Liste et manifestes des planches de l'extension pioche, par cases de gauche à droite puis de haut en bas.
// Après génération : node slice-art.mjs art/planches/planche-pioche-01.png ...
import fs from 'node:fs';
const factions = ['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons', 'fees', 'sauriens', 'pirates', 'dragons'];
const arts = [];
for (const faction of factions) {
  const mod = await import(`../../src/cards/${faction}-pioche.ts`);
  arts.push(...mod[`ART_PIOCHE_${faction.toUpperCase()}`]);
}
const style = `Cartoon comique et attachant de jeu mobile casual, personnages trapus à grosse tête, contours sombres épais, couleurs vives et ombrage peint, expressions marquées, gag visuel, décor simple. Grille stricte 3×3 séparée de bandes noires. Chaque case est une scène complète distincte, pose et cadrage différents ; au plus une bouche qui crie sur la planche. Aucun texte ni logo.`;
for (let i = 0; i < arts.length; i += 9) {
  const cards = arts.slice(i, i + 9);
  const tag = `planche-pioche-${String(i / 9 + 1).padStart(2, '0')}`;
  fs.writeFileSync(`art/planches/${tag}.json`, JSON.stringify({ cols: 3, rows: 3, cards: cards.map(([id]) => id) }, null, 2) + '\n');
  fs.writeFileSync(`art/prompts/${tag}.txt`, `${style}\n\n${cards.map(([, desc], j) => `${j + 1}. ${desc}`).join('\n')}\n`);
}
