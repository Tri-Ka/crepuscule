// Élargit des illustrations carrées au format 3:2 SANS les redessiner : « dézoomer et combler ».
//
// Pour chaque planche de 9 cartes :
//   1. on prépare art/planches/<tag>-source.png : grille 3 × 3 de cases 3:2 sur fond noir ; dans chaque case,
//      l'illustration d'origine entière, un peu réduite, au centre, entourée d'une marge MAGENTA vide ;
//   2. Codex reçoit cette image et ne fait que remplir les bandes magenta en prolongeant la scène ;
//   3. on repère les cases réellement dessinées (Codex décale un peu la grille) et on garde chacune telle quelle :
//      Codex redessine la case entière dans la continuité de l'original, recoller l'original créerait des doublons.
//
// Les légendes full art, d'or et prismatiques sont toujours écartées (portrait, style à part).
//
// Usage : node art/elargir-3-2.mjs <préfixe> <id> [<id>…]   (ou --gravite 3 : les cartes de art/a-recadrer.json)
//         options : --parallele N (planches générées en même temps, 3 par défaut), --seulement-preparer

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const sharp = createRequire(process.cwd() + '/')('sharp');

/**
 * Lance Codex en lui passant la consigne sur l'entrée standard, aussitôt refermée : avec une entrée laissée ouverte,
 * `codex exec` attend la suite de la consigne et ne démarre jamais.
 */
function runCodex(args, input, timeoutMs) {
    return new Promise((resolve, reject) => {
        const child = spawn('codex', args, { stdio: ['pipe', 'ignore', 'ignore'] });
        const timer = setTimeout(() => {
            child.kill();
            reject(new Error('délai dépassé'));
        }, timeoutMs);
        child.on('error', reject);
        child.on('close', (code) => {
            clearTimeout(timer);
            code === 0 ? resolve() : reject(new Error(`codex a quitté avec le code ${code}`));
        });
        child.stdin.end(input);
    });
}

// ---------- géométrie de la planche ----------

/** Planche paysage générée par Codex. */
const SHEET_W = 1536;
const SHEET_H = 1024;
/** Grille et bandes noires entre les cases. */
const COLS = 3;
const ROWS = 3;
const BAND_V = 14;
/** Case 3:2 : hauteur imposée par les rangées, largeur 1,5 × hauteur ; les bandes verticales absorbent le reste. */
const CELL_H = Math.floor((SHEET_H - (ROWS + 1) * BAND_V) / ROWS);
const CELL_W = Math.round(CELL_H * 1.5);
const BAND_H = Math.floor((SHEET_W - COLS * CELL_W) / (COLS + 1));
/**
 * Hauteur de l'original dans sa case : un peu moins que la case, pour laisser une marge neutre au-dessus (ciel)
 * et au-dessous (sol) ; la fenêtre des cartes en main mord sur le haut et le bas.
 */
const SQUARE_SHARE = 0.8;
/** Couleur des bandes à remplir. */
const MAGENTA = { r: 255, g: 0, b: 255 };

/** Image finale : 3:2, l'original au centre garde sa résolution (≈ 384 px de haut). */
const OUT_H = 384;
const OUT_W = OUT_H * 1.5;

/** Dossier des sources de chaque peuple (comme slice-art.mjs). */
const FACTION_DIR = {
    h: 'humains', o: 'orcs', na: 'nains', de: 'demons', fe: 'fees',
    sa: 'sauriens', pi: 'pirates', dr: 'dragons', sq: 'autres', el: 'autres',
};

/** Coin haut gauche de la case n° i (ordre de lecture). */
function cellOrigin(i) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);

    return { x: BAND_H + c * (CELL_W + BAND_H), y: BAND_V + r * (CELL_H + BAND_V) };
}

/** Illustration d'origine d'une carte (grande version si elle existe, sinon la version web). */
function originalOf(id) {
    const png = path.join('art', FACTION_DIR[id.split('_')[0]] ?? 'autres', `${id}.png`);

    return fs.existsSync(png) ? png : path.join('art/web', `${id}.webp`);
}

// ---------- 1. planche source ----------

/**
 * Construit la planche source : chaque original au centre de sa case 3:2, bandes magenta sur les côtés.
 *
 * @param {string} tag  nom de la planche
 * @param {string[]} ids cartes (9 au plus)
 */
async function buildSource(tag, ids) {
    const layers = [];

    for (const [i, id] of ids.entries()) {
        const { x, y } = cellOrigin(i);
        const size = Math.round(CELL_H * SQUARE_SHARE);
        const magenta = await sharp({ create: { width: CELL_W, height: CELL_H, channels: 3, background: MAGENTA } }).png().toBuffer();
        const square = await sharp(originalOf(id)).resize(size, size).png().toBuffer();
        layers.push(
            { input: magenta, left: x, top: y },
            { input: square, left: x + Math.round((CELL_W - size) / 2), top: y + Math.round((CELL_H - size) / 2) },
        );
    }

    // cases inutilisées : simple fond sombre (la grille reste entière)
    for (let i = ids.length; i < COLS * ROWS; i++) {
        const { x, y } = cellOrigin(i);
        const empty = await sharp({ create: { width: CELL_W, height: CELL_H, channels: 3, background: '#2a1d3d' } }).png().toBuffer();
        layers.push({ input: empty, left: x, top: y });
    }

    await sharp({ create: { width: SHEET_W, height: SHEET_H, channels: 3, background: '#000' } })
        .composite(layers)
        .png()
        .toFile(`art/planches/${tag}-source.png`);
}

/**
 * Exception pour les cartes dont les figurants ont l'air de sortir du sol (option --jambes) : leurs corps s'arrêtent
 * déjà dans l'original, la marge seule ne suffit pas, Codex a le droit de redessiner le bas du carré.
 */
const FIX_LEGS = ", SAUF le bas : là, redessine le bas des personnages qui ont l'air enfoncés dans le sol, dans un tas ou dans un plancher (soldats, squelettes, figurants…) pour qu'on voie leurs jambes et leurs pieds posés sur le sol ; au besoin, remonte un peu le sol. Ne touche ni à leurs visages ni au haut de l'image";

/** Consigne donnée à Codex. */
function prompt(tag) {
    return `Retouche d'image (pas une nouvelle illustration). L'image jointe art/planches/${tag}-source.png est une planche de 9 cases séparées par des bandes noires. Dans chaque case, le CARRÉ du milieu est une illustration terminée d'un jeu de cartes (style cartoon, contours sombres épais) ; tout autour de ce carré (à gauche, à droite, au-dessus et au-dessous), une marge MAGENTA (#FF00FF) est vide.

Ta tâche : produire la même planche où chaque marge magenta est remplie en PROLONGEANT la scène de son carré dans toutes les directions : continuer le fond, le ciel, le sol, le décor, et ce que le bord du carré coupe (une tête, des cornes, un bras, une aile, une queue, un objet, une foule…), dans exactement le même style, les mêmes couleurs et la même lumière. Quand le bord du carré coupe un personnage, surtout en bas, COMPLÈTE son corps dans la marge : jambes, pieds et bas du vêtement entiers, posés SUR le sol ; un personnage ne doit jamais avoir l'air enfoncé dans le sol, dans un mur ou dans une foule, ni coupé net au niveau de la taille. Au-dessus, mets un espace calme et neutre (ciel, voûte, fond simple) ; au-dessous, un sol simple et dégagé : ces deux bandes doivent rester sobres, sans nouvel élément important, car l'affichage du jeu peut les rogner. N'ajoute aucun nouveau personnage important ni aucun texte.

Impératif :
- ne zoome pas, ne recadre pas, ne redessine pas le carré du milieu : il doit rester identique, à la même place et à la même taille (ne le grossis pas pour remplir la case)${fixLegs ? FIX_LEGS : ''} ;
- garde exactement la même grille, les mêmes bandes noires et la même position de chaque case ;
- il ne doit rester AUCUN pixel magenta, ni aucune démarcation visible autour du carré : le ciel, les couleurs et la lumière se prolongent sans ligne, sans cadre et sans changement de teinte ;
- les cases sans carré (fond uni sombre) restent telles quelles.

Utilise ton outil de génération d'images avec l'image jointe comme base, et enregistre le résultat exactement à art/planches/${tag}.png (PNG paysage 1536 × 1024). Ne crée ni ne modifie aucun autre fichier.`;
}

// ---------- 2. génération ----------

/** Lance Codex sur une planche (l'image source est jointe). */
async function generate(tag) {
    const out = `art/planches/${tag}.png`;
    fs.rmSync(out, { force: true });

    await runCodex(
        ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', process.cwd(), '-i', `art/planches/${tag}-source.png`, '-'],
        prompt(tag),
        15 * 60 * 1000,
    );

    if (!fs.existsSync(out)) {
        throw new Error(`${tag} : aucune image produite`);
    }
}

// ---------- 3. recollage ----------

/**
 * Repère les cases réellement dessinées par Codex : il garde la grille mais la décale ou l'agrandit de quelques pixels.
 * On cherche, ligne par ligne et colonne par colonne, les bandes presque entièrement noires qui séparent les cases.
 *
 * @returns {{x: number, y: number, w: number, h: number}[]} les cases, dans l'ordre de lecture
 */
async function findCells(sheet) {
    const { data, info } = await sharp(sheet).greyscale().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    const darkCols = [];
    const darkRows = [];

    for (let x = 0; x < W; x++) {
        let dark = 0;
        for (let y = 0; y < H; y++) if (data[y * W + x] < 28) dark++;
        darkCols.push(dark / H > 0.9);
    }
    for (let y = 0; y < H; y++) {
        let dark = 0;
        for (let x = 0; x < W; x++) if (data[y * W + x] < 28) dark++;
        darkRows.push(dark / W > 0.9);
    }

    const cols = spans(darkCols, COLS, CELL_W);
    const rows = spans(darkRows, ROWS, CELL_H);
    const cells = [];
    for (const r of rows) for (const c of cols) cells.push({ x: c.start, y: r.start, w: c.end - c.start, h: r.end - r.start });

    return cells;
}

/**
 * Plages claires (non noires) d'un profil : on garde les `count` plus longues, dans l'ordre. Repli sur la grille
 * théorique si la détection échoue.
 */
function spans(dark, count, expected) {
    const found = [];
    let start = -1;
    dark.forEach((isDark, i) => {
        if (!isDark && start < 0) start = i;
        if ((isDark || i === dark.length - 1) && start >= 0) {
            found.push({ start, end: isDark ? i : i + 1 });
            start = -1;
        }
    });
    const best = found
        .filter((s) => s.end - s.start > expected * 0.7)
        .sort((a, b) => b.end - b.start - (a.end - a.start))
        .slice(0, count)
        .sort((a, b) => a.start - b.start);

    if (best.length === count) return best;

    const band = count === COLS ? BAND_H : BAND_V;
    return Array.from({ length: count }, (_, i) => ({ start: band + i * (expected + band), end: band + i * (expected + band) + expected }));
}

/** Part de pixels encore magenta dans une image (0 à 1). */
async function magentaShare(buffer) {
    const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let count = 0;
    for (let k = 0; k < data.length; k += 3) {
        if (data[k] > 200 && data[k + 1] < 80 && data[k + 2] > 200) count++;
    }

    return count / (info.width * info.height);
}

/**
 * Découpe chaque case générée (rognée de 3 px pour ne garder aucun liseré noir) et l'écrit en 3:2
 * (source et version web). Codex a redessiné la case entière dans la continuité de l'original : on la garde telle
 * quelle, recoller l'original par-dessus créerait des doublons de contours.
 *
 * @returns {string[]} une ligne de compte rendu par carte
 */
async function assemble(tag, ids) {
    const sheet = await sharp(`art/planches/${tag}.png`).resize(SHEET_W, SHEET_H, { fit: 'fill' }).png().toBuffer();
    const cells = await findCells(sheet);
    const report = [];

    for (const [i, id] of ids.entries()) {
        const { x, y, w, h } = cells[i];
        const inset = 3;
        const final = await sharp(sheet)
            .extract({ left: x + inset, top: y + inset, width: w - 2 * inset, height: h - 2 * inset })
            .resize(OUT_W, OUT_H, { fit: 'cover' })
            .png()
            .toBuffer();

        const magenta = await magentaShare(final);
        const dir = path.join('art', FACTION_DIR[id.split('_')[0]] ?? 'autres');
        await sharp(final).toFile(path.join(dir, `${id}.png`));
        await sharp(final).webp({ quality: 85 }).toFile(path.join('art/web', `${id}.webp`));

        const ratio = (w / h).toFixed(2);
        const flag = magenta > 0.002 ? '  ⚠ magenta restant' : Math.abs(w / h - 1.5) > 0.12 ? '  ⚠ case déformée' : '';
        report.push(`  ${id.padEnd(28)} case ${w}×${h} (${ratio})  magenta ${(magenta * 100).toFixed(2)} %${flag}`);
    }

    return report;
}

// ---------- programme ----------

const args = process.argv.slice(2);
const option = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const parallel = Number(option('--parallele', 3));
const gravity = option('--gravite', null);
const assembleOnly = args.includes('--seulement-decouper') && args.splice(args.indexOf('--seulement-decouper'), 1);
const fixLegs = args.includes('--jambes') && args.splice(args.indexOf('--jambes'), 1);
const prepareOnly = args.includes('--seulement-preparer') && args.splice(args.indexOf('--seulement-preparer'), 1);
const prefix = args.shift();
let ids = args;

if (gravity) {
    const list = JSON.parse(fs.readFileSync('art/a-recadrer.json', 'utf8'));
    ids = [...new Set(list.filter((x) => x.gravite >= Number(gravity)).map((x) => x.id))];
}

if (!prefix || !ids.length) {
    console.error('Usage : node art/elargir-3-2.mjs <préfixe> <id>… | --gravite 3');
    process.exit(1);
}

// légendes illustrées (full art), d'or et prismatiques : format portrait et style à part, jamais élargies
const { FULL_ART, FULL_GOLD, FULL_PRISM } = await import('../src/cards/legendes.ts');
const special = ids.filter((id) => FULL_ART.has(id) || FULL_GOLD.has(id) || FULL_PRISM.has(id));
if (special.length) console.log(`Écartées (full art, or, prismatique) : ${special.join(', ')}`);
ids = ids.filter((id) => !special.includes(id));

// cartes déjà en 3:2 : rien à faire
const square = [];
for (const id of ids) {
    const meta = await sharp(originalOf(id)).metadata();
    if (Math.abs(meta.width / meta.height - 1) < 0.05) square.push(id);
}

const sheets = [];
for (let i = 0; i < square.length; i += COLS * ROWS) {
    sheets.push({ tag: `${prefix}-${String(sheets.length + 1).padStart(2, '0')}`, ids: square.slice(i, i + COLS * ROWS) });
}
console.log(`${square.length} illustrations carrées, ${sheets.length} planches`);

for (const s of sheets) {
    await buildSource(s.tag, s.ids);
    fs.writeFileSync(`art/planches/${s.tag}.json`, JSON.stringify({ elargir: true, cards: s.ids }, null, 2) + '\n');
}

if (prepareOnly) process.exit(0);

// redécoupe des planches déjà générées, sans rappeler Codex
if (assembleOnly) {
    for (const sh of sheets) console.log(`${sh.tag}\n${(await assemble(sh.tag, sh.ids)).join('\n')}`);
    process.exit(0);
}

/** Traite une planche : génération puis recollage (une seconde tentative si Codex échoue). */
async function processSheet(s) {
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            await generate(s.tag);
            const report = await assemble(s.tag, s.ids);
            console.log(`OK ${s.tag}\n${report.join('\n')}`);
            return;
        } catch (error) {
            console.log(`${s.tag} : essai ${attempt} raté (${error.message})`);
        }
    }
    console.log(`ÉCHEC ${s.tag}`);
}

const queue = [...sheets];
await Promise.all(
    Array.from({ length: Math.min(parallel, queue.length) }, async () => {
        while (queue.length) await processSheet(queue.shift());
    }),
);
console.log('Terminé. Reconstruire le jeu : node build-web.mjs');
