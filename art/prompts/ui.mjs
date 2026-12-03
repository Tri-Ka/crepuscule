// Planche d'icônes et décor (fonds, logo) : écrit les manifestes, construit les prompts et lance Codex.
// Usage (depuis jeu-cartes/) : node art/prompts/ui.mjs [icones|decor]   — puis node slice-art.mjs …
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const ONLY = process.argv[2];
const LOGDIR = path.join(ROOT, 'art/planches/logs');
fs.mkdirSync(LOGDIR, { recursive: true });

const STYLE = `Style (identique aux illustrations de cartes du jeu, original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual, formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, palette du crépuscule (violet profond, ambre, or, acier, bleu nuit pour les Humains, gris-vert et cuir brun pour les Orcs).`;

const ICONS = [
  ['raid', 'Raid (attaque dès son arrivée) : éclair doré en zigzag avec traînée de vitesse.'],
  ['venin', 'Venin (tue ce qu’il blesse) : goutte de poison vert vif avec une petite tête de mort.'],
  ['perforant', 'Perforant (l’excédent touche le Cœur) : flèche qui transperce une planche de bois.'],
  ['armure', 'Armure (absorbe le prochain dégât) : plastron d’acier rond et brillant.'],
  ['rempart', 'Rempart (doit être attaqué en premier) : petit pan de muraille crénelée en pierre.'],
  ['lueur', 'Lueur (la ressource pour jouer les cartes) : étoile à quatre branches ambre et dorée, lumineuse.'],
  ['atq', 'Attaque : épée courte en acier, poignée dorée, pointe vers le haut en diagonale.'],
  ['pv', 'Points de vie d’une créature : goutte de sang rouge rebondie et brillante.'],
  ['coeur', 'Cœur du joueur (30 PV) : gros cœur rouge en cristal facetté, serti d’or.'],
  ['jour', 'Jour : soleil doré rond et souriant.'],
  ['nuit', 'Nuit : croissant de lune crème endormi avec un bonnet de nuit bleu, petites étoiles.'],
  ['sommeil', 'Créature qui ne peut pas encore attaquer : trois « z » cartoon bleu clair empilés.'],
  ['sort', 'Carte de sort : parchemin enroulé ambre avec quelques étincelles.'],
  ['mort', 'Allié mort : petite pierre tombale arrondie grise avec une fissure.'],
  ['embleme_humains', 'Emblème des Humains : écu bleu nuit bordé d’or avec un soleil doré.'],
  ['embleme_orcs', 'Emblème des Orcs : écu en cuir brun avec un crâne d’orc à défenses et une lune.'],
];

const JOBS = {
  icones: {
    manifests: { 'planches/icones-01.json': { cols: 4, rows: 4, dir: 'icones', key: '#ff00ff', inset: 0.02, webSize: 128, cards: ICONS.map(([id]) => `i_${id}`) } },
    prompt: `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'icônes d'interface pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à art/planches/icones-01.png (PNG carré, la plus grande résolution carrée disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 4 colonnes × 4 rangées, 16 cases carrées de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Le fond de CHAQUE case est un aplat uni MAGENTA PUR (#FF00FF), sans dégradé, sans ombre portée, sans décor. Une seule icône par case, centrée, occupant environ 70 % de la case, entièrement à l'intérieur. N'utilise aucune teinte rose ou magenta dans les icônes elles-mêmes. Aucun texte, aucun chiffre, aucune lettre (sauf les « z » de l'icône sommeil).

${STYLE} Icônes de jeu très lisibles à 24 pixels : silhouette forte, peu de détails, contour sombre épais tout autour.

Contenu, lu de gauche à droite puis de haut en bas :
${ICONS.map(([, d], i) => `${i + 1}. ${d}`).join('\n')}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`,
  },
  decor: {
    manifests: {
      'decor/src/fond_menu.json': { cols: 1, rows: 1, dir: 'decor', square: false, inset: 0, webSize: 1080, cards: ['fond_menu'] },
      'decor/src/plateau_jour.json': { cols: 1, rows: 1, dir: 'decor', square: false, inset: 0, webSize: 1080, cards: ['plateau_jour'] },
      'decor/src/plateau_nuit.json': { cols: 1, rows: 1, dir: 'decor', square: false, inset: 0, webSize: 1080, cards: ['plateau_nuit'] },
      'decor/src/logo.json': { cols: 1, rows: 1, dir: 'decor', square: false, inset: 0, key: '#ff00ff', webSize: 800, cards: ['logo'] },
    },
    prompt: `Génère 4 images avec ton outil de génération d'images (une image par fichier) pour le décor du jeu de cartes original « Crépuscule » (Humains contre Orcs, cycle Jour/Nuit), puis enregistre chacune EXACTEMENT au chemin indiqué. Ne crée ni ne modifie aucun autre fichier.

${STYLE} AMBIANCE : guerre entre Humains et Orcs. Le ton reste cartoon mais rude et épique, comme un champ de bataille de dessin animé : métal cabossé, bois éclaté, étendards déchirés, fumée, braises, traces de combat. Rien de mignon : pas de fleurs, pas de soleil ou de lune qui sourient, pas de nuages en coton. Les décors sont des fonds d'écran de téléphone : centre plus sombre et peu chargé pour que les cartes et le texte restent lisibles, détails sur les bords. Aucun texte sauf dans le logo, aucun personnage au premier plan, aucune interface dessinée.

1. art/decor/src/fond_menu.png — PORTRAIT 2:3 : fond du menu. Deux armées face à face de part et d'autre d'une vallée au crépuscule, vues de loin : en haut à gauche une forteresse humaine bleu et or aux remparts garnis de lances et d'étendards, en haut à droite une horde orc avec palissade de pieux, tours de guet en os et feux de guerre ; au milieu une plaine vide couverte de fumée, ciel violet sombre déchiré de lueurs ambre. Bas de l'image sombre.
2. art/decor/src/plateau_jour.png — PORTRAIT 2:3 : fond du plateau de jeu, version JOUR, vue de dessus d'un champ de bataille : terre battue piétinée, ornières, cratères, flèches et lances plantées dans le sol, boucliers et casques abandonnés, un étendard humain bleu et or déchiré sur un bord et un étendard orc en peau et os sur l'autre bord, lumière dure d'un soleil couchant voilé de fumée. Centre dégagé et uni.
3. art/decor/src/plateau_nuit.png — PORTRAIT 2:3 : exactement le même champ de bataille et la même composition que l'image 2, mais la NUIT : lumière froide bleu-violet de lune, braises rougeoyantes et petits feux mourants, ombres profondes.
4. art/decor/src/logo.png — PAYSAGE 3:2 : logo-titre guerrier du jeu, le mot « Crépuscule » écrit lisiblement et sans faute (avec l'accent sur le é), grosses lettres en métal forgé biseauté, entaillées et cabossées, contour sombre épais. Derrière le mot, une épée humaine à garde dorée et une hache orc en fer rouillé ornée d'os se croisent ; la moitié gauche du logo tire vers l'acier bleu nuit et l'or, la moitié droite vers le fer brut, le cuir et l'os ; quelques éclats et étincelles d'impact là où les armes se croisent. Fond MAGENTA PUR (#FF00FF) uni tout autour, sans aucune teinte rose ou magenta dans le logo.

À la fin, liste les 4 chemins écrits avec dimensions et taille.`,
  },
};

function run(name, job) {
  for (const [rel, m] of Object.entries(job.manifests)) {
    const f = path.join(ROOT, 'art', rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(m, null, 2) + '\n');
  }
  return new Promise((resolve) => {
    const t0 = Date.now();
    const log = fs.openSync(path.join(LOGDIR, `codex-${name}.log`), 'w');
    const child = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', ROOT, '-'], { stdio: ['pipe', log, log] });
    child.stdin.end(job.prompt);
    child.on('close', (code) => {
      const missing = Object.keys(job.manifests).map((r) => path.join(ROOT, 'art', r.replace(/\.json$/, '.png'))).filter((p) => !fs.existsSync(p));
      console.log(`${name} : code ${code}, ${missing.length ? 'manquant : ' + missing.join(', ') : 'images OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      resolve();
    });
  });
}

await Promise.all(Object.entries(JOBS).filter(([n]) => !ONLY || n === ONLY).map(([n, j]) => run(n, j)));
console.log('Terminé');
