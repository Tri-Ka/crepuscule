// Cartes des campagnes de peuple : une carte illustrée par campagne, avec le lieu de chacune de ses 5 étapes, dans le
// style des cartes de royaume de Crépuscule (image de référence). Les pastilles des étapes sont posées ensuite sur ces
// lieux (champ pos des étapes, src/campagnes/<id>.ts).
//
// Usage : node art/generer-cartes-campagnes.mjs [--parallele 3] [--refaire] [--seul humains]
//   - image : art/decor/src/carte_hist_<id>.png (prompt à côté, en .txt ; journal dans art/planches/logs/) ;
//   - jeu : art/web/carte_hist_<id>.webp (1920 px de large).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import sharp from 'sharp';

/** Durée maximale d'une génération. */
const TIMEOUT_S = 900;

/** Carte de royaume du jeu qui sert de modèle de style. */
const REFERENCE = 'art/decor/src/carte_humains_l.png';

/** Où se trouvent les 5 lieux par défaut, en fractions de l'image : un chemin qui serpente de gauche à droite. */
const SPOTS = [
    'lieu 1 : en bas à gauche (vers 15 % de la largeur, 68 % de la hauteur)',
    'lieu 2 : en haut, à gauche du centre (vers 33 % de la largeur, 36 % de la hauteur)',
    'lieu 3 : en bas, au centre (vers 50 % de la largeur, 66 % de la hauteur)',
    'lieu 4 : en haut, à droite du centre (vers 67 % de la largeur, 34 % de la hauteur)',
    'lieu 5 : à droite (vers 85 % de la largeur, 60 % de la hauteur)',
];

/** Chaque campagne : son pays, puis ses 5 lieux dans l'ordre des étapes. */
const CAMPAIGNS = {
    humains: {
        land: 'le royaume humain assiégé de Hautemure : collines, champs, une grande forêt elfe à droite. UNE SEULE forteresse sur toute la carte : Hautemure, à gauche ; aucun autre château',
        // aller-retour : on sort de Hautemure par la porte nord, et on revient sur ses remparts
        route: 'le chemin fait un ALLER-RETOUR en boucle : il part de la porte nord de Hautemure (à gauche), s’éloigne vers la droite par le haut de la carte jusqu’à la forêt elfe, puis revient vers la gauche par le bas de la carte jusqu’à l’arrière de la MÊME forteresse de Hautemure. Le lieu 1 et le lieu 5 sont deux endroits de la même forteresse',
        spots: [
            'lieu 1 : à gauche, en haut (vers 22 % de la largeur, 38 % de la hauteur)',
            'lieu 2 : en haut, au centre (vers 50 % de la largeur, 32 % de la hauteur)',
            'lieu 3 : à droite (vers 82 % de la largeur, 50 % de la hauteur)',
            'lieu 4 : en bas, au centre (vers 52 % de la largeur, 72 % de la hauteur)',
            'lieu 5 : à gauche, en bas (vers 20 % de la largeur, 68 % de la hauteur)',
        ],
        places: [
            'la porte nord de la grande forteresse de Hautemure (murailles grises, bannières bleues à fleur de lys), un camp de tentes orques devant elle',
            'des champs de bataille boueux et dévastés, tombes ouvertes, lueurs violettes au ras du sol',
            'la lisière d’une forêt elfe aux arbres argentés, dont une partie a été brûlée autrefois',
            'un chemin creux bordé de fourrés et une vieille tour de guet en bois, sur le retour',
            'les remparts arrière de la même forteresse de Hautemure, en flammes, fumée noire, un petit escalier de service',
        ],
    },
    orcs: {
        land: 'les terres de l’Alliance vues depuis la steppe orque : steppe rouge à gauche, puis forêts, montagnes et la capitale humaine',
        places: [
            'une riche cité marchande humaine aux toits bleus, entourée de champs dorés',
            'une forêt d’arbres pâles argentés avec un sanctuaire elfe lumineux en son centre',
            'une forteresse de pierre massive qui ferme un col de montagne',
            'un vallon si boisé qu’il est plongé dans l’ombre, sentier étroit entre les arbres',
            'la capitale de l’Alliance, hautes murailles blanches et bannières dorées, sur une colline',
        ],
    },
    squelettes: {
        land: 'une ancienne route de guerre envahie d’herbes, qui traverse plusieurs royaumes jusqu’à une tour de sorcier',
        places: [
            'une cité humaine bâtie sur une ancienne nécropole, bornes de pierre au bord de la route',
            'une montagne naine creusée de galeries, entrées de mines et forges rougeoyantes',
            'des vergers sacrés elfes en fleurs, plantés sur un champ de stèles anciennes',
            'un palais des fées sur un lac noyé de brume, lanternes colorées',
            'une haute tour de sorcier sur une route en lacets, éclairs et lueur bleue aux fenêtres, ciel de crépuscule',
        ],
    },
    elfes: {
        land: 'une forêt elfe au pied d’un volcan, sous une grande lune fissurée qui flotte dans le ciel',
        places: [
            'des ruines elfes envahies de ronces où dorment des dragons, petites cabanes de kobolds',
            'un défilé de cendres grises au pied d’un volcan fumant',
            'un sanctuaire lunaire en ruines, mosaïque de croissant de lune griffée, nid de dragon',
            'une route pavée argentée qui monte vers le ciel, éclats de pierre qui tombent',
            'une prison de pierre flottant au bord de la lune fissurée, poussière de lune qui tourbillonne',
        ],
    },
    nains: {
        land: 'une montagne naine vue en coupe : cité souterraine, galeries et cavernes de plus en plus profondes vers la droite et le bas',
        places: [
            'de nouvelles galeries de mine aux lampes abandonnées, fumée jaune de soufre',
            'des grottes chaudes de lave et de bassins fumants où vivent des Sauriens, gros œufs de reptile',
            'un grand pont de pierre au-dessus d’un gouffre, reliant les forges rougeoyantes au reste de la cité',
            'des archives enfouies : salles de pierre à runes pleines de tablettes, à demi éboulées',
            'une immense brèche au plus profond de la montagne qui s’ouvre sur un gouffre de feu',
        ],
    },
    demons: {
        land: 'le royaume humain de Valdor envahi par les flammes des Enfers : vignes, villages, une capitale et une citadelle',
        places: [
            'un village de vendanges en fête, cuves de raisin, grand-place fendue d’une faille de feu',
            'la capitale assiégée de nuit, murailles escaladées, lueurs rouges',
            'une grande cathédrale gothique où brille une relique solaire dorée',
            'un camp démoniaque aux tentes noires et rouges, grandes jarres d’âmes lumineuses',
            'la Citadelle du jour, forteresse blanche et dorée sur un rocher, dernier rempart',
        ],
    },
    pirates: {
        land: 'un archipel tropical et une haute mer, de la côte des mangroves jusqu’à une fosse marine sombre',
        places: [
            'des mangroves des Sauriens, pirogues, racines dans l’eau verte',
            'une mer calme où dérive un vieux galion couvert d’algues, voiles déchirées',
            'des récifs dans la brume avec de faux feux follets colorés',
            'une forteresse démoniaque sur un rocher volcanique, navire de fer rougeoyant à quai',
            'une fosse marine sombre qui bouillonne, cloches d’épaves, ombre immense d’un serpent de mer géant sous l’eau',
        ],
    },
    fees: {
        land: 'une forêt féerique qui s’assombrit vers la droite jusqu’au royaume des morts',
        places: [
            'une allée entre de grands arbres noirs, lanternes féeriques éteintes',
            'une rivière noire traversée par un pont d’ossements',
            'un champ de stèles penchées à perte de vue, brume au sol',
            'les grandes portes de pierre d’une nécropole, rangées de boucliers et de lances',
            'au cœur de la nécropole, une fosse immense et un clocher ancien',
        ],
    },
    sauriens: {
        land: 'une jungle tropicale au pied d’un volcan sacré, une baie cachée sur la côte',
        places: [
            'la lisière de la jungle abattue, machines de siège orques en bois et en fer, camp de toile',
            'une baie cachée où un navire pirate décharge des caisses sur une plage',
            'des tunnels creusés dans le flanc du volcan, parois brûlantes',
            'les pentes du volcan couvertes de bannières de la horde orque, fumée qui jaillit du sol',
            'le cratère du volcan sacré, lave et grande tête de pierre d’un dieu endormi',
        ],
    },
    dragons: {
        land: 'une côte noire, une mer de brume, puis le royaume nain dans les montagnes',
        places: [
            'une côte de roches noires avec une chaloupe sur la plage',
            'une mer de brume épaisse où vogue un navire pirate',
            'un port nain fortifié : quais de granit, chaîne tendue en travers de la passe, canons sur les remparts',
            'd’immenses portes de fer creusées dans la montagne',
            'une forge géante au cœur de la montagne, grande enclume rougeoyante',
        ],
    },
};

const args = process.argv.slice(2);
const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
};
const parallel = Number(opt('--parallele')) || 3;
const redo = args.includes('--refaire');
const only = opt('--seul');

/** Prompt d'une carte. */
function prompt(id) {
    const c = CAMPAIGNS[id];
    const out = `art/decor/src/carte_hist_${id}.png`;

    return `Génère UNE image avec ton outil de génération d'images, puis copie-la dans ${out} (format paysage 1536 × 1024).

Sujet : la carte illustrée d'une campagne d'un jeu de cartes heroic fantasy : ${c.land}.
Style : EXACTEMENT celui de l'image de référence jointe (carte de royaume du même jeu) : vue de haut légèrement inclinée, cartoon PEINT, ombrage doux, contours épais, couleurs vives, beaucoup de détails, ambiance de fin de jour aux teintes violettes et ambrées. Médiéval-fantastique, aucun anachronisme.

Le chemin : c'est un parcours de jeu, comme une carte de niveaux. UN SEUL chemin de terre bien visible et continu, sans aucun embranchement, sans route parallèle, sans impasse, qui relie les cinq lieux DANS L'ORDRE 1 → 2 → 3 → 4 → 5 et s'arrête au lieu 5. ${c.route ?? 'Il part du lieu 1 et serpente doucement de gauche à droite.'}
Sur ce chemin, exactement cinq haltes (une petite place ronde dégagée devant chaque lieu), et aucune autre place ronde ailleurs.

Les cinq lieux, bien distincts et faciles à reconnaître :
${c.places.map((p, i) => `- ${(c.spots ?? SPOTS)[i]} : ${p}`).join('\n')}

Contraintes :
- aucun texte, aucune lettre, aucun chiffre, aucun numéro, aucune légende, aucun cadre, aucune rose des vents ;
- aucun personnage en gros plan (au plus de toutes petites silhouettes au loin) ;
- chaque lieu au centre d'un espace dégagé (une pastille ronde y sera posée par-dessus), rien d'important dans les 10 % du haut et du bas de l'image ;
- l'image remplit tout le cadre, sans bord blanc.`;
}

/** Lance une commande, journal dans `log`. */
function run(command, log) {
    return new Promise((resolve) => {
        const child = spawn('bash', ['-c', command], { stdio: ['ignore', 'pipe', 'pipe'] });
        child.stdout.pipe(log, { end: false });
        child.stderr.pipe(log, { end: false });
        child.on('close', (code) => resolve(code ?? 1));
    });
}

/** Génère (si besoin) la carte d'une campagne, puis sa version du jeu. */
async function makeMap(id) {
    const file = `art/decor/src/carte_hist_${id}.png`;
    if (redo || !fs.existsSync(file)) {
        fs.mkdirSync('art/planches/logs', { recursive: true });
        fs.writeFileSync(file.replace(/\.png$/, '.txt'), prompt(id));
        const log = fs.createWriteStream(`art/planches/logs/carte_hist_${id}.log`);
        fs.rmSync(file, { force: true });
        await run(
            `source ~/.nvm/nvm.sh >/dev/null 2>&1; timeout ${TIMEOUT_S} codex exec --skip-git-repo-check ` +
                `-s workspace-write -C "${path.resolve('.')}" -i ${REFERENCE} ` +
                `- < "${file.replace(/\.png$/, '.txt')}"`,
            log,
        );
        log.end();
    }
    if (!fs.existsSync(file)) return `ÉCHEC ${id} (voir art/planches/logs/carte_hist_${id}.log)`;

    await sharp(file).resize({ width: 1920 }).webp({ quality: 84 }).toFile(`art/web/carte_hist_${id}.webp`);
    return `OK ${id}`;
}

const ids = only ? [only] : Object.keys(CAMPAIGNS);
const queue = [...ids];
await Promise.all(
    Array.from({ length: Math.min(parallel, queue.length) }, async () => {
        for (let id = queue.shift(); id; id = queue.shift()) console.log(await makeMap(id));
    }),
);
