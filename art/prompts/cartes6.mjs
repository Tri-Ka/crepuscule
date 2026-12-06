// Planches d'illustrations de l'extension « 5 » : 50 cartes de plus par faction (humains5… demons5, fees2… dragons2).
// Planches planche-x5-NN (cadre normal, 3×3), fullart-x5-N et gold-x5-N (3×2).
// Usage (depuis jeu-cartes/) : node art/prompts/cartes6.mjs [noms…]   — sans nom : celles dont l'image manque.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import '../../src/cards/index.ts';
import { ART_HUMAINS5, FULL_ART_HUMAINS5, FULL_GOLD_HUMAINS5 } from '../../src/cards/humains5.ts';
import { ART_ORCS5, FULL_ART_ORCS5, FULL_GOLD_ORCS5 } from '../../src/cards/orcs5.ts';
import { ART_SQUELETTES5, FULL_ART_SQUELETTES5, FULL_GOLD_SQUELETTES5 } from '../../src/cards/squelettes5.ts';
import { ART_ELFES5, FULL_ART_ELFES5, FULL_GOLD_ELFES5 } from '../../src/cards/elfes5.ts';
import { ART_NAINS5, FULL_ART_NAINS5, FULL_GOLD_NAINS5 } from '../../src/cards/nains5.ts';
import { ART_DEMONS5, FULL_ART_DEMONS5, FULL_GOLD_DEMONS5 } from '../../src/cards/demons5.ts';
import { ART_FEES2, FULL_ART_FEES2, FULL_GOLD_FEES2 } from '../../src/cards/fees2.ts';
import { ART_SAURIENS2, FULL_ART_SAURIENS2, FULL_GOLD_SAURIENS2 } from '../../src/cards/sauriens2.ts';
import { ART_PIRATES2, FULL_ART_PIRATES2, FULL_GOLD_PIRATES2 } from '../../src/cards/pirates2.ts';
import { ART_DRAGONS2, FULL_ART_DRAGONS2, FULL_GOLD_DRAGONS2 } from '../../src/cards/dragons2.ts';

const ROOT = process.cwd();
const ONLY = process.argv.slice(2);
const LOGDIR = path.join(ROOT, 'art/planches/logs');
fs.mkdirSync(LOGDIR, { recursive: true });

// Même bloc de style que art/prompts/cartes.mjs, à l'identique.
const STYLE = `Style commun à toutes les cases (original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual. Personnages trapus aux proportions exagérées (grosse tête, petit corps), formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, expressions très marquées et un peu ridicules, petit gag visuel par case. Rendu net, lisible en très petit format. Fond simple uni ou dégradé léger aux couleurs du crépuscule (violet et ambre), sujet centré en buste ou en pied. Humains : petits soldats médiévaux bonhommes, couleurs bleu nuit, acier et or. Orcs : peau gris-vert, petites défenses, plus balourds que méchants, cuir brun et os. Squelettes : os blanc cassé, robes et lueurs violettes, rouille, plutôt rigolos que terrifiants. Elfes : élancés, longues oreilles, tons vert forêt, argent et or, ambiance de sous-bois et de lune. Nains : très trapus, barbes énormes souvent tressées, casques ronds et armures rivetées, tons acier, cuivre, or et rouge brique, ambiance de forge et de mine. Fées : petites fées et lutins rondouillards aux ailes translucides, tons rose, lilas, turquoise et or pâle, poussière scintillante, champignons et fleurs géantes, clairière au clair de lune, espiègles. Sauriens : hommes-lézards trapus à grosse tête, écailles vert vif, turquoise et jaune, crêtes colorées, parures de plumes et d'os, marais ensoleillé avec nénuphars et roseaux, langues qui dépassent et yeux globuleux. Pirates : pirates bonhommes à grosse tête, tricornes, bandeaux, jambes de bois, barbes tressées, rayures bleu et blanc, rouge vif, bois et or des trésors, ponts de navire et voiles. Dragons : dragons cartoon trapus et ronds à grosse tête, écailles rouge rubis, or, bronze ou vert émeraude, petites ailes, fumée aux naseaux ; kobolds minuscules à museau de lézard et casque trop grand ; montagnes volcaniques et grottes à trésors. Pour une carte de sort, illustrer l'effet en action avec un petit personnage de la faction.`;

// Références de style par faction : 2 illustrations existantes de la faction à imiter.
const REF = {
  h: 'art/humains/h_roi.png, art/humains/h_chevalier.png', o: 'art/orcs/o_chef.png, art/orcs/o_gobelin.png',
  sq: 'art/autres/sq_squelette.png, art/autres/sq_vampire.png', el: 'art/autres/el_archere.png, art/autres/el_druidesse.png',
  na: 'art/nains/na_mineur.png, art/nains/na_forgeron.png', de: 'art/demons/de_farceur.png, art/demons/de_cornu.png',
  fe: 'art/fees/fe_abeille.png, art/fees/fe_amanite.png', sa: 'art/sauriens/sa_ancien_ecailleux.png, art/sauriens/sa_apothicaire_ecailleux.png',
  pi: 'art/pirates/pi_abordeur.png, art/pirates/pi_abordeur_chef.png', dr: 'art/dragons/dr_chef_meute.png, art/dragons/dr_chevaucheur_dragon.png',
};

const FULL = new Set([...FULL_ART_HUMAINS5, ...FULL_ART_ORCS5, ...FULL_ART_SQUELETTES5, ...FULL_ART_ELFES5, ...FULL_ART_NAINS5, ...FULL_ART_DEMONS5, ...FULL_ART_FEES2, ...FULL_ART_SAURIENS2, ...FULL_ART_PIRATES2, ...FULL_ART_DRAGONS2]);
const GOLD = new Set([...FULL_GOLD_HUMAINS5, ...FULL_GOLD_ORCS5, ...FULL_GOLD_SQUELETTES5, ...FULL_GOLD_ELFES5, ...FULL_GOLD_NAINS5, ...FULL_GOLD_DEMONS5, ...FULL_GOLD_FEES2, ...FULL_GOLD_SAURIENS2, ...FULL_GOLD_PIRATES2, ...FULL_GOLD_DRAGONS2]);
const ARTS = [...ART_HUMAINS5, ...ART_ORCS5, ...ART_SQUELETTES5, ...ART_ELFES5, ...ART_NAINS5, ...ART_DEMONS5, ...ART_FEES2, ...ART_SAURIENS2, ...ART_PIRATES2, ...ART_DRAGONS2];
const P = [], NORM = [], FA = [], GO = [];
for (const [pre, arts] of [['h5', ART_HUMAINS5], ['o5', ART_ORCS5], ['sq5', ART_SQUELETTES5], ['el5', ART_ELFES5], ['na5', ART_NAINS5], ['de5', ART_DEMONS5], ['fe5', ART_FEES2], ['sa5', ART_SAURIENS2], ['pi5', ART_PIRATES2], ['dr5', ART_DRAGONS2]]) {
  NORM.push(...arts.filter(([id]) => !FULL.has(id) && !GOLD.has(id)));
  FA.push(...arts.filter(([id]) => FULL.has(id) && !GOLD.has(id))); GO.push(...arts.filter(([id]) => GOLD.has(id)));
}
// cartes ordinaires : à la suite, faction après faction, par 9 (une planche peut chevaucher deux factions)
for (let i = 0; i < NORM.length; i += 9) { const cards = NORM.slice(i, i + 9); P.push({ tag: `planche-x5-${String(1 + i / 9).padStart(2, '0')}`, kind: 'carte', cols: 3, rows: Math.ceil(cards.length / 3), cards }); }
// pleines illustrations et cartes d'or : toutes factions confondues, par 6 (3×2 ; la dernière planche peut être plus petite)
const grid = (n) => (n > 3 ? [3, 2] : [n, 1]);
for (let i = 0; i < FA.length; i += 6) { const cards = FA.slice(i, i + 6), [cols, rows] = grid(cards.length); P.push({ tag: `fullart-x5-${1 + i / 6}`, kind: 'full', cols, rows, cards }); }
for (let i = 0; i < GO.length; i += 6) { const cards = GO.slice(i, i + 6), [cols, rows] = grid(cards.length); P.push({ tag: `gold-x5-${1 + i / 6}`, kind: 'gold', cols, rows, cards }); }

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

${(p.kind === 'gold' ? GOLD_TXT : FULL_TXT).replace('3 colonnes × 2 rangées, 6 cases', `${p.cols} colonne${p.cols > 1 ? 's' : ''} × ${p.rows} rangée${p.rows > 1 ? 's' : ''}, ${p.cols * p.rows} cases`).replace('les 6 cases', `les ${p.cols * p.rows} cases`)}

Contenu, lu de gauche à droite puis de haut en bas :
${list}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`;
  }
  const shape = p.cols === p.rows ? 'PNG carré, la plus grande résolution carrée disponible' : 'PNG paysage au format 3:2, la plus grande résolution disponible';
  const refs = [...new Set(p.cards.map(([id]) => REF[id.split('_')[0]]).filter(Boolean))].join(', ');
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

// correctifs : IDS=a,b,c node art/prompts/cartes6.mjs  → une planche planche-x5-fixN avec ces cartes (rappel anatomie/faction)
if (process.env.IDS) {
  const ids = process.env.IDS.split(','), cards = ids.map((id) => ARTS.find(([x]) => x === id)).filter(Boolean)
    .map(([id, d]) => [id, `${d} (IMPÉRATIF : chaque personnage a exactement deux bras et deux mains ; les personnages sont bien de la faction indiquée par la description, sans humains ni orcs à la place)`]);
  P.length = 0;
  P.push({ tag: `planche-x5-fix${process.env.FIX ?? 1}`, kind: 'carte', cols: 3, rows: Math.ceil(cards.length / 3), cards });
}
const ONLYF = (process.env.FACTIONS ?? '').split(',').filter(Boolean);
const todo = P.filter((p) => !ONLYF.length || ONLYF.some((f) => p.tag.includes(`-${f}-`))).filter((p) => (ONLY.length ? ONLY.includes(p.tag) : !fs.existsSync(path.join(ROOT, 'art/planches', `${p.tag}.png`))));
console.log(`${ARTS.length} cartes, ${P.length} planches (${P.map((p) => p.tag).join(' ')}) ; à générer : ${todo.map((p) => p.tag).join(' ') || 'aucune'}`);
if (process.env.DRY) { console.log(prompt(todo[0] ?? P[0])); process.exit(0); }
const queue = todo.slice();
await Promise.all(Array.from({ length: 4 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) await runCodex(p); }));
console.log('Terminé');
