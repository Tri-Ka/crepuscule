// Planches d'illustrations de l'extension « 3 » (20 cartes de plus par faction, decks de 30) : planches 59 et suivantes.
// Les descriptions viennent des fichiers de cartes (ART_<FACTION>3 dans src/cards/<faction>3.ts).
// Usage (depuis jeu-cartes/) : node art/prompts/cartes3.mjs [numéros…]   — sans numéro : celles dont l'image manque.
// Puis : node slice-art.mjs art/planches/planche-59.png …
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ART_HUMAINS3 } from '../../src/cards/humains3.ts';
import { ART_ORCS3 } from '../../src/cards/orcs3.ts';
import { ART_SQUELETTES3 } from '../../src/cards/squelettes3.ts';
import { ART_ELFES3 } from '../../src/cards/elfes3.ts';
import { ART_NAINS3 } from '../../src/cards/nains3.ts';
import { ART_DEMONS3 } from '../../src/cards/demons3.ts';

const ROOT = process.cwd();
const ONLY = process.argv.slice(2).map(Number);
const LOGDIR = path.join(ROOT, 'art/planches/logs');
fs.mkdirSync(LOGDIR, { recursive: true });
const FIRST = 59;

// Même bloc de style que art/prompts/cartes.mjs, à l'identique.
const STYLE = `Style commun à toutes les cases (original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual. Personnages trapus aux proportions exagérées (grosse tête, petit corps), formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, expressions très marquées et un peu ridicules, petit gag visuel par case. Rendu net, lisible en très petit format. Fond simple uni ou dégradé léger aux couleurs du crépuscule (violet et ambre), sujet centré en buste ou en pied. Humains : petits soldats médiévaux bonhommes, couleurs bleu nuit, acier et or. Orcs : peau gris-vert, petites défenses, plus balourds que méchants, cuir brun et os. Squelettes : os blanc cassé, robes et lueurs violettes, rouille, plutôt rigolos que terrifiants. Elfes : élancés, longues oreilles, tons vert forêt, argent et or, ambiance de sous-bois et de lune. Nains : très trapus, barbes énormes souvent tressées, casques ronds et armures rivetées, tons acier, cuivre, or et rouge brique, ambiance de forge et de mine. Démons : diablotins et démons rouges, noirs et violets, petites cornes, ailes de chauve-souris, flammes et lave, plus espiègles que terrifiants. Pour une carte de sort, illustrer l'effet en action avec un petit personnage de la faction.`;

// Références de style par faction : 2 illustrations existantes à imiter.
const REF = {
  h: 'art/humains/h_roi.png, art/humains/h_chevalier.png', o: 'art/orcs/o_chef.png, art/orcs/o_gobelin.png',
  s: 'art/autres/sq_squelette.png, art/autres/sq_vampire.png', e: 'art/autres/el_archere.png, art/autres/el_druidesse.png',
  n: 'art/nains/na_mineur.png, art/nains/na_forgeron.png', d: 'art/demons/de_farceur.png, art/demons/de_cornu.png',
};

// Toutes les cartes à la suite, faction par faction, par planches de 9 (la dernière peut être plus petite : 3×1 ou 3×2).
const ALL = [...ART_HUMAINS3, ...ART_ORCS3, ...ART_SQUELETTES3, ...ART_ELFES3, ...ART_NAINS3, ...ART_DEMONS3];
const P = [];
for (let i = 0; i < ALL.length; i += 9) {
  const cards = ALL.slice(i, i + 9);
  P.push({ n: FIRST + P.length, cols: 3, rows: Math.ceil(cards.length / 3), cards });
}

function prompt(p) {
  const file = `art/planches/planche-${String(p.n).padStart(2, '0')}.png`;
  const shape = p.cols === p.rows ? 'PNG carré, la plus grande résolution carrée disponible' : 'PNG paysage au format 3:2, la plus grande résolution disponible';
  const list = p.cards.map(([, d], i) => `${i + 1}. ${d}`).join('\n');
  const refs = [...new Set(p.cards.map(([id]) => REF[id[0]]).filter(Boolean))].join(', ');
  return `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'illustrations pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à ${file} (${shape}). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de ${p.cols} colonnes × ${p.rows} rangées, ${p.cols * p.rows} cases carrées de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque illustration reste entièrement dans sa case, rien ne déborde sur les bandes. Aucun texte, aucun numéro, aucun cadre de carte, aucun logo.

${STYLE}
Références de style (ouvre ces images et garde EXACTEMENT le même rendu) : ${refs}.

Contenu, lu de gauche à droite puis de haut en bas :
${list}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`;
}

function runCodex(p) {
  const tag = `planche-${String(p.n).padStart(2, '0')}`;
  // les cases vides d'une dernière rangée incomplète n'existent pas : la grille a exactement le bon nombre de rangées
  fs.writeFileSync(path.join(ROOT, 'art/planches', `${tag}.json`), JSON.stringify({ cols: p.cols, rows: p.rows, cards: p.cards.map(([id]) => id) }, null, 2) + '\n');
  return new Promise((resolve) => {
    const t0 = Date.now();
    const log = fs.openSync(path.join(LOGDIR, `codex-${tag}.log`), 'w');
    const child = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', ROOT, '-'], { stdio: ['pipe', log, log] });
    child.stdin.end(prompt(p));
    child.on('close', (code) => {
      const ok = fs.existsSync(path.join(ROOT, 'art/planches', `${tag}.png`));
      console.log(`${tag} : code ${code}, image ${ok ? 'OK' : 'ABSENTE'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      resolve();
    });
  });
}

const todo = P.filter((p) => (ONLY.length ? ONLY.includes(p.n) : !fs.existsSync(path.join(ROOT, 'art/planches', `planche-${String(p.n).padStart(2, '0')}.png`))));
console.log(`${ALL.length} cartes, ${P.length} planches (${FIRST}–${FIRST + P.length - 1}) ; à générer : ${todo.map((p) => p.n).join(' ') || 'aucune'}`);
if (process.env.DRY) { console.log(prompt(todo[0] ?? P[0])); process.exit(0); }
const queue = todo.slice();
await Promise.all(Array.from({ length: 3 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) await runCodex(p); }));
console.log('Terminé');
