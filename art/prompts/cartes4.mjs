// Planches d'illustrations de l'extension « 4 » (47 cartes de plus par faction, 150 par faction) : planches 74 et suivantes
// (cartes au cadre normal, 3×3), puis planches « pleine illustration » fullart-NN et « cartes d'or » gold-NN (3×2).
// Les descriptions viennent des fichiers de cartes (ART_<FACTION>4 dans src/cards/<faction>4.ts).
// Usage (depuis jeu-cartes/) : node art/prompts/cartes4.mjs [noms…]   — sans nom : celles dont l'image manque.
// Puis : node slice-art.mjs art/planches/planche-74.png …
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ART_HUMAINS4, FULL_ART_HUMAINS4, FULL_GOLD_HUMAINS4 } from '../../src/cards/humains4.ts';
import { ART_ORCS4, FULL_ART_ORCS4, FULL_GOLD_ORCS4 } from '../../src/cards/orcs4.ts';
import { ART_SQUELETTES4, FULL_ART_SQUELETTES4, FULL_GOLD_SQUELETTES4 } from '../../src/cards/squelettes4.ts';
import { ART_ELFES4, FULL_ART_ELFES4, FULL_GOLD_ELFES4 } from '../../src/cards/elfes4.ts';
import { ART_NAINS4, FULL_ART_NAINS4, FULL_GOLD_NAINS4 } from '../../src/cards/nains4.ts';
import { ART_DEMONS4, FULL_ART_DEMONS4, FULL_GOLD_DEMONS4 } from '../../src/cards/demons4.ts';

const ROOT = process.cwd();
const ONLY = process.argv.slice(2);
const LOGDIR = path.join(ROOT, 'art/planches/logs');
fs.mkdirSync(LOGDIR, { recursive: true });
const FIRST = 74;

// Même bloc de style que art/prompts/cartes.mjs, à l'identique.
const STYLE = `Style commun à toutes les cases (original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual. Personnages trapus aux proportions exagérées (grosse tête, petit corps), formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, expressions très marquées et un peu ridicules, petit gag visuel par case. Rendu net, lisible en très petit format. Fond simple uni ou dégradé léger aux couleurs du crépuscule (violet et ambre), sujet centré en buste ou en pied. Humains : petits soldats médiévaux bonhommes, couleurs bleu nuit, acier et or. Orcs : peau gris-vert, petites défenses, plus balourds que méchants, cuir brun et os. Squelettes : os blanc cassé, robes et lueurs violettes, rouille, plutôt rigolos que terrifiants. Elfes : élancés, longues oreilles, tons vert forêt, argent et or, ambiance de sous-bois et de lune. Nains : très trapus, barbes énormes souvent tressées, casques ronds et armures rivetées, tons acier, cuivre, or et rouge brique, ambiance de forge et de mine. Démons : diablotins et démons rouges, noirs et violets, petites cornes, ailes de chauve-souris, flammes et lave, plus espiègles que terrifiants. Pour une carte de sort, illustrer l'effet en action avec un petit personnage de la faction.`;

// Références de style par faction : 2 illustrations existantes à imiter.
const REF = {
  h: 'art/humains/h_roi.png, art/humains/h_chevalier.png', o: 'art/orcs/o_chef.png, art/orcs/o_gobelin.png',
  s: 'art/autres/sq_squelette.png, art/autres/sq_vampire.png', e: 'art/autres/el_archere.png, art/autres/el_druidesse.png',
  n: 'art/nains/na_mineur.png, art/nains/na_forgeron.png', d: 'art/demons/de_farceur.png, art/demons/de_cornu.png',
};

const FULL = new Set([...FULL_ART_HUMAINS4, ...FULL_ART_ORCS4, ...FULL_ART_SQUELETTES4, ...FULL_ART_ELFES4, ...FULL_ART_NAINS4, ...FULL_ART_DEMONS4]);
const GOLD = new Set([...FULL_GOLD_HUMAINS4, ...FULL_GOLD_ORCS4, ...FULL_GOLD_SQUELETTES4, ...FULL_GOLD_ELFES4, ...FULL_GOLD_NAINS4, ...FULL_GOLD_DEMONS4]);
const ARTS = [...ART_HUMAINS4, ...ART_ORCS4, ...ART_SQUELETTES4, ...ART_ELFES4, ...ART_NAINS4, ...ART_DEMONS4];
// cartes au cadre normal, à la suite, faction par faction, par planches de 9 (la dernière peut être plus petite)
const ALL = ARTS.filter(([id]) => !FULL.has(id) && !GOLD.has(id));
const P = [];
for (let i = 0; i < ALL.length; i += 9) {
  const cards = ALL.slice(i, i + 9);
  P.push({ tag: `planche-${FIRST + P.length}`, kind: 'carte', cols: 3, rows: Math.ceil(cards.length / 3), cards });
}
// pleine illustration (hors or) et cartes d'or : planches 3×2 de cases portrait
const FA = ARTS.filter(([id]) => FULL.has(id) && !GOLD.has(id)), GO = ARTS.filter(([id]) => GOLD.has(id));
for (let i = 0; i < FA.length; i += 6) P.push({ tag: `fullart-${String(3 + i / 6).padStart(2, '0')}`, kind: 'full', cols: 3, rows: Math.ceil(FA.slice(i, i + 6).length / 3), cards: FA.slice(i, i + 6) });
for (let i = 0; i < GO.length; i += 6) P.push({ tag: `gold-${String(2 + i / 6).padStart(2, '0')}`, kind: 'gold', cols: 3, rows: Math.ceil(GO.slice(i, i + 6).length / 3), cards: GO.slice(i, i + 6) });

const FULL_TXT = `Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées, 6 cases PORTRAIT au format 3:4 de même taille, séparées par des bandes NOIR PUR (#000000) bien droites, avec la même bande noire sur le pourtour. Chaque illustration remplit toute sa case (scène complète avec décor, de bord à bord). Aucun texte, aucun cadre, aucun logo.

Composition : ces images couvriront toute la carte ; le personnage principal occupe la MOITIÉ SUPÉRIEURE (tête bien visible en haut, pas coupée), et le TIERS INFÉRIEUR reste un décor plus calme et plus sombre (le texte de la carte s'y affiche). Ambiance épique, éclairage spectaculaire, mais dans le style du jeu.

STYLE (impératif) — un ENTRE-DEUX entre les cartes ordinaires du jeu et une illustration épique. Ouvre et étudie ces références avant de dessiner : art/humains/h_aldric.png et art/orcs/o_shaka.png (le bon équilibre, à imiter en priorité), art/humains/h_roi.png et art/orcs/o_chef.png (le style des cartes ordinaires). Personnages CARTOON du jeu : grosse tête, corps trapu, formes rondes, expressions très marquées et un peu comiques, contours sombres nets. Mais rendu plus riche que les cartes ordinaires : volumes modelés, éclairage spectaculaire, reflets, particules lumineuses, décor détaillé mais lisible, ciel de crépuscule violet et ambre. Pas de rendu réaliste ni de proportions héroïques réalistes, pas de personnage minuscule perdu dans le décor : le personnage est GRAND, cadré en buste ou en pied, il occupe la moitié supérieure. Original, à ne copier d'aucun jeu existant.`;
const GOLD_TXT = `Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées, 6 cases PORTRAIT au format 3:4 de même taille, séparées par des bandes NOIR PUR (#000000) bien droites, avec la même bande noire sur le pourtour. Chaque illustration remplit toute sa case de bord à bord. Aucun texte, aucun cadre, aucun logo.

STYLE (impératif, identique pour les 6 cases) — un ENTRE-DEUX : les personnages CARTOON du jeu (grosse tête, corps trapu, formes rondes, expressions marquées et un peu comiques ; références de style : art/humains/h_roi.png, art/orcs/o_chef.png, art/humains/h_aldric.png), rendus comme une plaque d'OR richement ciselée en haut relief (référence de matière et de richesse : art/humains/h_valeria.png, art/demons/de_mammon.png). Illustration ENTIÈREMENT MONOCHROME OR : une seule teinte, du doré très clair au bronze doré profond, aucune autre couleur. Relief profond et détaillé (drapés, armures, fourrures, cheveux finement sculptés), reflets métalliques intenses ; derrière, rosaces, rayons et arabesques gravés qui remplissent la case, volutes ornementales en bas. Pas de proportions réalistes : ce sont bien les personnages du jeu, mais en or massif. Personnage GRAND dans la moitié supérieure, tête bien visible ; le tiers inférieur montre surtout les ornements. Original, à ne copier d'aucun jeu existant.`;

function prompt(p) {
  const file = `art/planches/${p.tag}.png`;
  const list = p.cards.map(([, d], i) => `${i + 1}. ${d}`).join('\n');
  if (p.kind !== 'carte') {
    const what = p.kind === 'gold' ? `une planche de ${p.cards.length} illustrations « carte d'or » pleine carte` : `une planche de ${p.cards.length} illustrations « pleine carte » (full art) pour de nouvelles cartes LÉGENDAIRES`;
    return `Génère UNE SEULE image avec ton outil de génération d'images : ${what} du jeu de cartes original « Crépuscule ». Enregistre-la exactement à ${file} (PNG, la plus grande résolution disponible, format proche du carré). Ne crée ni ne modifie aucun autre fichier.

${p.kind === 'gold' ? GOLD_TXT : FULL_TXT}

Contenu, lu de gauche à droite puis de haut en bas :
${list}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`;
  }
  const shape = p.cols === p.rows ? 'PNG carré, la plus grande résolution carrée disponible' : 'PNG paysage au format 3:2, la plus grande résolution disponible';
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
  const tag = p.tag;
  // les cases vides d'une dernière rangée incomplète n'existent pas : la grille a exactement le bon nombre de rangées
  const meta = p.kind === 'carte' ? { cols: p.cols, rows: p.rows } : { cols: p.cols, rows: p.rows, square: false, inset: 0.01, webSize: 560 };
  fs.writeFileSync(path.join(ROOT, 'art/planches', `${tag}.json`), JSON.stringify({ ...meta, cards: p.cards.map(([id]) => id) }, null, 2) + '\n');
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

const todo = P.filter((p) => (ONLY.length ? ONLY.includes(p.tag) : !fs.existsSync(path.join(ROOT, 'art/planches', `${p.tag}.png`))));
console.log(`${ARTS.length} cartes, ${P.length} planches (${P.map((p) => p.tag).join(' ')}) ; à générer : ${todo.map((p) => p.tag).join(' ') || 'aucune'}`);
if (process.env.DRY) { console.log(prompt(todo[0] ?? P[0])); process.exit(0); }
const queue = todo.slice();
await Promise.all(Array.from({ length: 3 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) await runCodex(p); }));
console.log('Terminé');
