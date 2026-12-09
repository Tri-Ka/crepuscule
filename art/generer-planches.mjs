// Génère des planches d'illustrations avec Codex, puis les découpe en cartes (slice-art.mjs).
//
// Chaîne complète pour une nouvelle extension :
//   1. décrire l'illustration de chaque carte dans son fichier (tableau ART_… de src/cards/<fichier>.ts) ;
//   2. écrire les prompts et manifestes : node art/prompts/cartes-terres.mjs (ou le script de l'extension), qui
//      ajoute à chaque case une carte existante proche comme modèle (art/prompts/planches.mjs) ;
//   3. générer et découper : node art/generer-planches.mjs planche-terres
//   4. reconstruire le jeu : node build-web.mjs (une carte sans illustration reste jouable en attendant).
//
// Usage : node art/generer-planches.mjs <début du nom des planches> [--parallele 3] [--refaire]
//   - traite chaque art/prompts/<nom>*.txt qui a un manifeste art/planches/<nom>.json ;
//   - saute les planches déjà générées (art/planches/<nom>.png), sauf avec --refaire ;
//   - journal de chaque planche : art/planches/logs/<nom>.log.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Durée maximale d'une génération (une planche prend d'ordinaire 3 à 8 minutes). */
const TIMEOUT_S = 900;

/** Nombre d'essais quand Codex ne respecte pas la grille demandée (ex. 4 rangées au lieu de 3). */
const ESSAIS_GRILLE = 2;

const args = process.argv.slice(2);
const iPar = args.indexOf('--parallele');
const parallel = iPar >= 0 ? Number(args[iPar + 1]) || 3 : 3;
const prefix = args.find((a, i) => !a.startsWith('--') && (iPar < 0 || i !== iPar + 1));
const redo = args.includes('--refaire');
if (!prefix) {
    console.error('Usage : node art/generer-planches.mjs <début du nom des planches> [--parallele 3] [--refaire]');
    process.exit(1);
}

/** Planches à traiter : un prompt et un manifeste, et pas encore d'image (sauf --refaire). */
function sheetsToDo() {
    return fs
        .readdirSync('art/prompts')
        .filter((f) => f.startsWith(prefix) && f.endsWith('.txt'))
        .map((f) => f.slice(0, -4))
        .filter((tag) => fs.existsSync(`art/planches/${tag}.json`))
        .filter((tag) => redo || !fs.existsSync(`art/planches/${tag}.png`))
        .sort();
}

/**
 * Lance une commande et attend sa fin ; sa sortie va dans le journal.
 * @returns {Promise<number>} code de sortie
 */
function run(command, log) {
    return new Promise((resolve) => {
        const child = spawn('bash', ['-c', command], { stdio: ['ignore', 'pipe', 'pipe'] });
        child.stdout.pipe(log, { end: false });
        child.stderr.pipe(log, { end: false });
        child.on('close', (code) => resolve(code ?? 1));
    });
}

/**
 * Compte les bandes noires internes d'une planche, pour vérifier qu'elle a bien la grille du manifeste.
 * @returns {Promise<{ cols: number, rows: number }>} colonnes et rangées détectées
 */
async function detectGrid(file) {
    const sharp = (await import('sharp')).default;
    const size = 400;
    const { data } = await sharp(file).greyscale().resize(size, size, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });

    /** Nombre de bandes presque entièrement noires, sur les lignes (rows) ou les colonnes. */
    const countBands = (alongRows) => {
        let bands = 0;
        let inBand = false;
        for (let i = 8; i < size - 8; i++) {
            let dark = 0;
            for (let j = 0; j < size; j++) {
                const value = alongRows ? data[i * size + j] : data[j * size + i];
                if (value < 30) dark++;
            }
            const isBand = dark / size > 0.85;
            if (isBand && !inBand) bands++;
            inBand = isBand;
        }
        return bands;
    };

    return { rows: countBands(true) + 1, cols: countBands(false) + 1 };
}

/** Génère une planche avec Codex (prompt envoyé sur l'entrée standard), vérifie sa grille, puis la découpe. */
async function makeSheet(tag) {
    fs.mkdirSync('art/planches/logs', { recursive: true });
    const log = fs.createWriteStream(`art/planches/logs/${tag}.log`);
    const image = `art/planches/${tag}.png`;
    const expected = JSON.parse(fs.readFileSync(`art/planches/${tag}.json`, 'utf8'));
    const codex =
        `source ~/.nvm/nvm.sh >/dev/null 2>&1; timeout ${TIMEOUT_S} codex exec --skip-git-repo-check ` +
        `-s workspace-write -C "${process.cwd()}" - < "art/prompts/${tag}.txt"`;

    for (let essai = 1; essai <= ESSAIS_GRILLE; essai++) {
        if (redo || essai > 1) fs.rmSync(image, { force: true });
        await run(codex, log);
        if (!fs.existsSync(image)) break;
        const grid = await detectGrid(image);
        if (grid.cols === expected.cols && grid.rows === expected.rows) break;
        log.write(`\nGrille ${grid.cols}×${grid.rows} au lieu de ${expected.cols}×${expected.rows} (essai ${essai})\n`);
        if (essai === ESSAIS_GRILLE) {
            log.end();
            return `GRILLE KO ${tag} (${grid.cols}×${grid.rows}, non découpée)`;
        }
    }
    if (!fs.existsSync(image)) {
        log.end();
        return `ÉCHEC ${tag} (aucune image, voir art/planches/logs/${tag}.log)`;
    }
    const sliced = await run(`node slice-art.mjs "art/planches/${tag}.png"`, log);
    log.end();
    return sliced === 0 ? `OK ${tag}` : `DÉCOUPE KO ${tag}`;
}

/** Traite les planches, `parallel` à la fois. */
async function main() {
    const queue = sheetsToDo();
    console.log(`${queue.length} planche(s) à générer, ${parallel} à la fois`);
    const worker = async () => {
        for (let tag = queue.shift(); tag; tag = queue.shift()) console.log(await makeSheet(tag));
    };
    await Promise.all(Array.from({ length: parallel }, worker));
    console.log('Terminé. Reconstruire le jeu : node build-web.mjs');
}

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); // depuis jeu-cartes/
await main();
