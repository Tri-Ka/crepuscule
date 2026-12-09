// Décors de plateau, un par affrontement (peuple A contre peuple B), de jour et de nuit, en paysage (ordinateur)
// et en portrait (téléphone). Chaque planche Codex porte 2 affrontements × jour / nuit, en grille 2 × 2.
//
// Usage : node art/generer-decors.mjs [--parallele 3] [--refaire] [--decouper] [--seul humains-elfes]
//   - planches : art/planches/decors/<a>-<b>__<c>-<d>-<l|p>.png (journal dans art/planches/logs/) ;
//   - découpe : art/decor/duels/<a>_<b>_<jour|nuit>[_l].png (pleine taille) et art/web/duel_<a>_<b>_<jour|nuit>[_l].webp ;
//   - le peuple A (premier dans l'ordre de FACTIONS) est toujours à gauche ; le jeu retourne l'image s'il le faut.
//   - --decouper : seulement redécouper les planches déjà générées.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

/** Durée maximale d'une génération. */
const TIMEOUT_S = 900;

/** Ordre des peuples (le même que dans le jeu : src/game/duel-decor.ts). */
const FACTIONS = ['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons', 'fees', 'sauriens', 'pirates', 'dragons'];

/** Ce qu'on voit au bord du peuple : quelques objets, une bannière ; jamais de personnage. */
const MARKS = {
    humains: 'Humains du royaume (bannière bleue à fleur de lys d’or, bouclier bleu et or, tonneau, lance)',
    orcs: 'Orcs (totem de crânes de bêtes, pieux de bois taillés, tambour de guerre en peau, bannière rouge-brun griffée)',
    squelettes: 'Squelettes (pierres tombales, ossements, bannière violette déchirée, lueurs violettes)',
    elfes: 'Elfes (racines d’un vieil arbre, lanternes de feuilles, arc en bois clair et carquois, bannière verte à l’arbre)',
    nains: 'Nains (enclume, chope de bière, bannière rouge à marteaux croisés, pierre taillée à runes)',
    demons: 'Démons (rochers noirs fendus de lave, grandes cornes plantées dans le sol, brasero de flammes, bannière noire et rouge)',
    fees: 'Fées (champignons géants lumineux, fleurs, cristaux colorés, poussière scintillante, bannière rose pâle à aile de papillon)',
    sauriens: 'Sauriens (plantes de jungle, totem de pierre gravé de serpents, plumes, gros œufs de reptile, bannière verte écaillée)',
    pirates: 'Pirates (tonneaux de rhum, coffre au trésor, ancre, cordages, gouvernail, pavillon noir aux sabres croisés)',
    dragons: 'Dragons (grandes écailles et ossements de dragon, tas d’or et de trésors, brasero, bannière rouge et or au dragon)',
};

/** Ciel de chaque moment. */
const SKY = {
    jour: 'en JOUR : ciel de fin d’après-midi doré et orangé, lumière chaude',
    nuit: 'la même scène EXACTEMENT, au même endroit, mêmes objets aux mêmes places, de NUIT : ciel bleu nuit étoilé, lune, lumière froide, quelques braises',
};

const args = process.argv.slice(2);
const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
};
const parallel = Number(opt('--parallele')) || 3;
const redo = args.includes('--refaire');
const sliceOnly = args.includes('--decouper');
const only = opt('--seul');

/** Les 55 affrontements, miroirs compris : [a, b] avec a avant b dans FACTIONS. */
function matchups() {
    const out = [];
    FACTIONS.forEach((a, i) => FACTIONS.slice(i).forEach((b) => out.push([a, b])));
    return out;
}

/** Description d'un affrontement pour le prompt. */
function duelText([a, b]) {
    if (a === b)
        return `deux clans rivaux de ${MARKS[a]} se font face : à gauche et à droite les mêmes traces, mais les bannières de droite sont d’une autre couleur`;
    return `${MARKS[a]} à GAUCHE contre ${MARKS[b]} à DROITE`;
}

/** Nom de fichier d'une planche (sans extension). */
const sheetName = (pair, fmt) => `${pair.map((m) => m.join('-')).join('__')}-${fmt}`;

/** Prompt Codex d'une planche : 2 affrontements (rangées), jour puis nuit (colonnes). */
function prompt(pair, fmt) {
    const land = fmt === 'l';
    const shape = land
        ? 'au format PAYSAGE 16:9, le plus large possible. Chaque case est elle-même au format paysage 16:9'
        : 'au format PORTRAIT 2:3, le plus haut possible. Chaque case est elle-même au format PORTRAIT 9:16 (plus haute que large)';
    const lines = pair.flatMap((m, r) => [
        `- Case ${r ? 'bas' : 'haut'} gauche : ${duelText(m)}, ${SKY.jour}.`,
        `- Case ${r ? 'bas' : 'haut'} droite : ${SKY.nuit}.`,
    ]);
    return `Génère UNE image ${shape} : une PLANCHE de ${pair.length * 2} décors de fond de plateau de jeu de cartes, en grille 2 colonnes × ${pair.length} rangée(s), séparés par des bandes noir pur (#000000) bien droites d'environ 1,5 % de la largeur, et une bande noire sur tout le pourtour.
Style : exactement celui de la référence jointe (art/planches/decors-essai.png) — cartoon heroic fantasy, contours épais, couleurs riches, image NETTE. Très ÉPURÉ : un grand sol simple et sombre (terre battue, ou le sol propre à l’un des peuples : herbe rase, pierre, sable, mousse…) qui occupe tout le centre et le bas (le plateau de jeu et les cartes y seront posés par-dessus), aucun objet au centre, peu d'éléments, seulement quelques détails discrets collés aux bords gauche et droit${land ? '' : ' (étroits, car l’image est haute)'} et un horizon lointain en haut. Pas de personnage, pas de texte, pas de cadre.
Chaque décor raconte un DUEL entre deux peuples : à gauche les traces du premier, à droite celles du second, qui se font face sur un champ de bataille. Les deux côtés ont la même importance visuelle.
${lines.join('\n')}
Enregistre-la exactement à jeu-cartes/art/planches/decors/${sheetName(pair, fmt)}.png. Ne crée ni ne modifie aucun autre fichier.`;
}

/** Lance une commande ; sa sortie va dans le journal. */
function run(command, log) {
    return new Promise((resolve) => {
        const child = spawn('bash', ['-c', command], { stdio: ['ignore', 'pipe', 'pipe'] });
        child.stdout.pipe(log, { end: false });
        child.stderr.pipe(log, { end: false });
        child.on('close', (code) => resolve(code ?? 1));
    });
}

/** Segments clairs (hors bandes noires) d'un profil, les `n` plus longs, dans l'ordre. */
function segments(profile, n) {
    const segs = [];
    let start = -1;
    profile.forEach((dark, i) => {
        const band = dark > 0.85;
        if (!band && start < 0) start = i;
        if ((band || i === profile.length - 1) && start >= 0) {
            segs.push([start, band ? i - 1 : i]);
            start = -1;
        }
    });
    return segs
        .sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
        .slice(0, n)
        .sort((a, b) => a[0] - b[0]);
}

/** Découpe une planche en décors : rangée = affrontement, colonne = jour / nuit. */
async function slice(pair, fmt) {
    const file = `art/planches/decors/${sheetName(pair, fmt)}.png`;
    const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    const dark = (x, y) => data[y * W + x] < 18;
    const cols = Array.from({ length: W }, (_, x) => {
        let d = 0;
        for (let y = 0; y < H; y += 2) d += dark(x, y) ? 1 : 0;
        return d / (H / 2);
    });
    const rows = Array.from({ length: H }, (_, y) => {
        let d = 0;
        for (let x = 0; x < W; x += 2) d += dark(x, y) ? 1 : 0;
        return d / (W / 2);
    });
    const cx = segments(cols, 2),
        cy = segments(rows, pair.length);
    if (cx.length < 2 || cy.length < pair.length) throw new Error(`${file} : bandes non trouvées`);
    const outW = fmt === 'l' ? 1920 : 1080,
        outH = fmt === 'l' ? 1080 : 1620;
    fs.mkdirSync('art/decor/duels', { recursive: true });
    for (const [r, [a, b]] of pair.entries())
        for (const [c, moment] of ['jour', 'nuit'].entries()) {
            const [x0, x1] = cx[c],
                [y0, y1] = cy[r];
            const m = 6; // rogne le liseré de la bande noire
            const cell = sharp(file).extract({ left: x0 + m, top: y0 + m, width: x1 - x0 - 2 * m, height: y1 - y0 - 2 * m });
            const id = `${a}_${b}_${moment}${fmt === 'l' ? '_l' : ''}`;
            await cell.clone().png().toFile(`art/decor/duels/${id}.png`);
            await cell
                .clone()
                .resize(outW, outH, { fit: 'cover', kernel: 'lanczos3' })
                .sharpen({ sigma: 0.8 })
                .webp({ quality: 80 })
                .toFile(`art/web/duel_${id}.webp`);
        }
}

/** Génère (si besoin) puis découpe une planche. */
async function makeSheet(pair, fmt) {
    const tag = sheetName(pair, fmt);
    const file = `art/planches/decors/${tag}.png`;
    if (!sliceOnly && (redo || !fs.existsSync(file))) {
        fs.mkdirSync('art/planches/logs', { recursive: true });
        fs.writeFileSync(`art/planches/decors/${tag}.txt`, prompt(pair, fmt));
        const log = fs.createWriteStream(`art/planches/logs/${tag}.log`);
        fs.rmSync(file, { force: true });
        await run(
            `source ~/.nvm/nvm.sh >/dev/null 2>&1; timeout ${TIMEOUT_S} codex exec --skip-git-repo-check ` +
                `-s workspace-write -C "${path.resolve('..')}" -i art/planches/decors-essai.png ` +
                `- < "art/planches/decors/${tag}.txt"`,
            log,
        );
        log.end();
    }
    if (!fs.existsSync(file)) return `ÉCHEC ${tag} (voir art/planches/logs/${tag}.log)`;
    try {
        await slice(pair, fmt);
        return `OK ${tag}`;
    } catch (e) {
        return `DÉCOUPE KO ${tag} : ${e.message}`;
    }
}

async function main() {
    fs.mkdirSync('art/planches/decors', { recursive: true });
    let all = matchups();
    if (only) all = all.filter((m) => m.join('-') === only);
    const pairs = [];
    for (let i = 0; i < all.length; i += 2) pairs.push(all.slice(i, i + 2));
    const queue = pairs.flatMap((p) => [[p, 'l'], [p, 'p']]);
    console.log(`${queue.length} planche(s), ${parallel} à la fois`);
    const worker = async () => {
        for (let job = queue.shift(); job; job = queue.shift()) console.log(await makeSheet(...job));
    };
    await Promise.all(Array.from({ length: parallel }, worker));
    console.log('Terminé. Reconstruire le jeu : npm run build:web');
}

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); // depuis jeu-cartes/
await main();
