// Planches d'interface « jeu » : cadres de cartes, éléments d'UI, effets visuels. Écrit les manifestes,
// construit les prompts et lance Codex (un appel par planche, en parallèle).
// Usage (depuis jeu-cartes/) : node art/prompts/interface.mjs [cadres|ui|effets]   — puis node slice-art.mjs …
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const ONLY = process.argv[2];
const LOGDIR = path.join(ROOT, 'art/planches/logs');
fs.mkdirSync(LOGDIR, { recursive: true });

const STYLE = `Style (identique aux illustrations du jeu, original, à ne pas copier d'un jeu existant) : interface de jeu mobile fantasy cartoon, rendu peint net et propre, contours sombres épais, volumes doux, matériaux crédibles et un peu usés par la bataille. Humains : acier bleu nuit, or, pierre claire. Orcs : bois brut, fer rouillé, cuir cousu, os. Neutre : bronze sombre et violet du crépuscule. Lisible en petit format sur téléphone.`;
const MAGENTA = `Le fond de CHAQUE case est un aplat uni MAGENTA PUR (#FF00FF), sans dégradé ni ombre portée ; n'utilise aucune teinte rose ou magenta dans les éléments eux-mêmes.`;
const GRID = (cols, rows, shape) => `Mise en page (impératif) : grille stricte de ${cols} colonnes × ${rows} rangées, ${cols * rows} cases de même taille (${shape}), séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque élément reste entièrement dans sa case. Aucun texte, aucun chiffre, aucune lettre, aucun logo.`;

const list = (items) => items.map(([, d], i) => `${i + 1}. ${d}`).join('\n');

const CADRES = [
  ['cadre_h_creature', "Cadre de carte CRÉATURE HUMAINE (carte complète) : bordure d'acier bleu nuit filetée d'or ; en haut une grande FENÊTRE vide (≈ 55 % de la hauteur) remplie de MAGENTA PUR, destinée à l'illustration ; juste sous la fenêtre un bandeau de nom en parchemin vierge ; en bas un encart de texte en parchemin clair vierge. Coins sans décor chargé (une gemme de coût et des badges seront posés par-dessus)."],
  ['cadre_o_creature', "Cadre de carte CRÉATURE ORC (carte complète), même disposition exacte que le 1 : bordure en bois brut et fer rouillé, clous et lanières de cuir, petites dents d'os aux coins ; fenêtre en MAGENTA PUR, bandeau de nom en cuir clair vierge, encart de texte en peau tannée claire vierge."],
  ['cadre_h_sort', "Cadre de carte SORT HUMAIN, même disposition que le 1 mais fenêtre aux coins arrondis en arche, bordure blanche et or rayonnante, parchemins enroulés sur les côtés ; fenêtre en MAGENTA PUR, bandeau et encart vierges."],
  ['cadre_o_sort', "Cadre de carte SORT ORC, même disposition que le 2 mais fenêtre en arche brute, bordure d'os et de cuir avec runes peintes, fumée verte discrète aux coins ; fenêtre en MAGENTA PUR, bandeau et encart vierges."],
  ['cadre_h_plateau', "Cadre COMPACT de créature humaine posée sur le plateau : bordure d'acier bleu nuit et or, fenêtre en MAGENTA PUR qui occupe presque toute la carte, fin bandeau de nom vierge en bas ; aucun encart de texte."],
  ['cadre_o_plateau', "Cadre COMPACT de créature orc posée sur le plateau, même disposition que le 5 : bois, fer rouillé et os, fenêtre en MAGENTA PUR, fin bandeau de nom vierge en bas."],
  ['dos_carte', "Dos de carte NEUTRE (sans fenêtre, entièrement opaque) : motif symétrique bronze sombre et violet crépuscule, au centre une épée et une hache croisées devant un soleil couchant coupé par un croissant de lune, ornements géométriques ; ni fleur de lys ni crâne, rien qui appartienne à une seule faction."],
  ['emplacement', "Emplacement de carte VIDE sur le plateau : dalle de pierre sombre légèrement creusée avec un fin liseré gravé, aux proportions d'une carte, discrète."],
];

const UI = [
  ['gemme_cout', 'Gemme de coût : médaillon rond en violet profond serti d’or, centre lisse et plat (un chiffre sera écrit dessus), petite étoile ambre gravée en haut.'],
  ['badge_atq', 'Badge d’attaque : plaque ronde en fer orangé avec deux épées croisées gravées en relief sur le pourtour, centre lisse et plat pour un chiffre.'],
  ['badge_pv', 'Badge de points de vie : goutte rouge sang épaisse et brillante, centre lisse et plat pour un chiffre.'],
  ['ruban_nom', 'Ruban de nom horizontal (environ 4 fois plus large que haut) en parchemin aux extrémités repliées, centre lisse vierge.'],
  ['panneau', "Cadre de panneau carré : bordure épaisse de bois sombre renforcée de coins en fer riveté, centre rempli d'un aplat UNI bleu-noir très sombre (#141822), sans motif, pour y écrire du texte."],
  ['bouton_principal', 'Bouton principal horizontal (environ 3 fois plus large que haut) en or et ambre forgé, biseauté et brillant, bords renforcés, centre lisse vierge pour un texte.'],
  ['bouton_secondaire', 'Bouton secondaire horizontal (même forme que le 6) en fer sombre et pierre, rivets aux bords, centre lisse vierge.'],
  ['etiquette', 'Petite étiquette horizontale en cuir cousu en forme de capsule (environ 3 fois plus large que haute), centre vierge.'],
  ['bouton_rond', 'Bouton rond en forme de petit bouclier circulaire de fer et bois, centre lisse vierge.'],
  ['separateur', 'Séparateur ornemental horizontal très allongé : une lame d’épée et une hache se rejoignant au centre autour d’une petite gemme ambre.'],
  ['tablette_main', 'Tablette horizontale (environ 4 fois plus large que haute) en planches de bois sombre cerclées de fer, sur laquelle on pose les cartes de la main.'],
  ['banniere_tour', 'Grande bannière horizontale de tissu violet crépuscule bordée d’or, extrémités en queue d’aronde, centre vierge pour une annonce.'],
];

const EFFETS = [
  ['fx_impact', 'Impact de coup : éclat d’étoile blanc-jaune avec traits de choc rayonnants et quelques éclats.'],
  ['fx_explosion', 'Explosion : boule de feu orange et jaune avec fumée sombre et étincelles.'],
  ['fx_soin', 'Soin : spirale de lumière verte et dorée avec petites croix et étincelles qui montent.'],
  ['fx_renfort', 'Renfort : flèches dorées pointées vers le haut dans un halo de lumière ambre.'],
  ['fx_poison', 'Poison : nuage vert toxique bouillonnant avec bulles et petite tête de mort de fumée.'],
  ['fx_armure', 'Armure : bouclier translucide bleu acier qui scintille, éclats de lumière sur le bord.'],
  ['fx_lumiere', 'Rayon sacré : colonne de lumière dorée verticale avec halo et particules.'],
  ['fx_entaille', 'Entaille : trois griffures / coups de lame en diagonale, traînées blanches et rouges.'],
  ['fx_poussiere', 'Poussière de pose : nuage de poussière et petits cailloux qui s’écrasent au sol en anneau aplati.'],
];

const JOBS = {
  cadres: {
    file: 'planches/cadres-01',
    manifest: { cols: 4, rows: 2, dir: 'ui', key: '#ff00ff', clearEdges: true, square: false, inset: 0.004, webSize: 360, cards: CADRES.map(([id]) => id) },
    prompt: `Génère UNE SEULE image avec ton outil de génération d'images : une planche de cadres de cartes pour le jeu de cartes original « Crépuscule » (Humains contre Orcs). Enregistre-la exactement à art/planches/cadres-01.png (PNG PAYSAGE au format 3:2, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

${GRID(4, 2, 'cases PORTRAIT au format 3:4')} Chaque cadre occupe toute sa case (de bord à bord, aux proportions d'une carte à jouer 3:4) avec des coins légèrement arrondis. ${MAGENTA} Les FENÊTRES d'illustration des cadres sont aussi remplies de MAGENTA PUR uni.

${STYLE}

Contenu, lu de gauche à droite puis de haut en bas :
${list(CADRES)}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`,
  },
  ui: {
    file: 'planches/ui-01',
    manifest: { cols: 4, rows: 3, dir: 'ui', key: '#ff00ff', trim: true, inset: 0.02, webSize: 320, cards: UI.map(([id]) => id) },
    prompt: `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'éléments d'interface pour le jeu de cartes original « Crépuscule » (Humains contre Orcs). Enregistre-la exactement à art/planches/ui-01.png (PNG PAYSAGE au format 4:3 si possible, sinon carré, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

${GRID(4, 3, 'cases de même taille')} Chaque élément est centré dans sa case avec une petite marge, vu de face, à plat (pas de perspective). ${MAGENTA}

${STYLE}

Contenu, lu de gauche à droite puis de haut en bas :
${list(UI)}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`,
  },
  effets: {
    file: 'planches/effets-01',
    manifest: { cols: 3, rows: 3, dir: 'effets', key: '#ff00ff', trim: true, inset: 0.02, webSize: 256, cards: EFFETS.map(([id]) => id) },
    prompt: `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'effets visuels (sprites) pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à art/planches/effets-01.png (PNG carré, la plus grande résolution carrée disponible). Ne crée ni ne modifie aucun autre fichier.

${GRID(3, 3, 'cases carrées')} Chaque effet est centré dans sa case, occupe environ 75 % de la case et reste entièrement à l'intérieur, sans décor. ${MAGENTA}

${STYLE} Effets de jeu cartoon très lumineux et dynamiques, silhouettes nettes, couleurs saturées, contour sombre fin.

Contenu, lu de gauche à droite puis de haut en bas :
${list(EFFETS)}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`,
  },
};

function run(name, job) {
  fs.writeFileSync(path.join(ROOT, 'art', job.file + '.json'), JSON.stringify(job.manifest, null, 2) + '\n');
  return new Promise((resolve) => {
    const t0 = Date.now();
    const log = fs.openSync(path.join(LOGDIR, `codex-${name}.log`), 'w');
    const child = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', ROOT, '-'], { stdio: ['pipe', log, log] });
    child.stdin.end(job.prompt);
    child.on('close', (code) => {
      const ok = fs.existsSync(path.join(ROOT, 'art', job.file + '.png'));
      console.log(`${name} : code ${code}, image ${ok ? 'OK' : 'ABSENTE'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      resolve();
    });
  });
}

await Promise.all(Object.entries(JOBS).filter(([n]) => !ONLY || n === ONLY).map(([n, j]) => run(n, j)));
console.log('Terminé');
