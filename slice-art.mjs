// Découpe une planche d'illustrations (grille séparée par des bandes noires) en une image par carte.
// Usage : node slice-art.mjs art/planches/planche-01.png [...]
// Chaque planche a un manifeste voisin (même nom, .json) :
//   { "cols": 3, "rows": 3, "cards": ["h_archer", "h_vieux_soldat", …] }   // ordre : gauche→droite, haut→bas
//   options : "dir", "key", "keyNear", "keyFar", "square", "inset", "webSize", "trim" (voir plus bas)
// Sorties : art/<faction>/<id>.png (case entière, carrée) et art/web/<id>.webp (WEB_SIZE px, pour l'interface).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const WEB_SIZE = Number(process.env.WEB_SIZE ?? 384);
const DARK = 28; // luminance sous laquelle un pixel compte comme « bande noire »
const LINE = 0.9; // part de pixels sombres pour qu'une ligne/colonne soit une bande
const INSET = 0.015; // marge rognée dans chaque case, pour ne pas garder de liseré de bande

const FACTION_DIR = {
    h: 'humains',
    o: 'orcs',
    na: 'nains',
    de: 'demons',
    fe: 'fees',
    sa: 'sauriens',
    pi: 'pirates',
    dr: 'dragons',
};

/** Repère les cases le long d'un axe : segments entre les bandes sombres, sinon découpage régulier. */
function cells(profile, n) {
    // Une seule case : image entière (une scène sombre ressemblerait sinon à des bandes noires).
    if (n === 1) return { segs: [[0, profile.length - 1]], detected: true };
    const runs = [];
    let start = -1;
    profile.forEach((v, i) => {
        if (v >= LINE && start < 0) start = i;
        if ((v < LINE || i === profile.length - 1) && start >= 0) {
            runs.push([start, v >= LINE ? i : i - 1]);
            start = -1;
        }
    });
    // Ajoute des bandes virtuelles aux bords si la planche n'a pas de pourtour noir.
    if (!runs.length || runs[0][0] > 0) runs.unshift([-1, -1]);
    if (runs[runs.length - 1][1] < profile.length - 1) runs.push([profile.length, profile.length]);
    const segs = [];
    for (let i = 0; i + 1 < runs.length; i++) segs.push([runs[i][1] + 1, runs[i + 1][0] - 1]);
    const min = profile.length / n / 2;
    const kept = segs.filter(([a, b]) => b - a >= min);
    if (kept.length === n) return { segs: kept, detected: true };
    const step = profile.length / n;
    return {
        segs: Array.from({ length: n }, (_, i) => [Math.round(i * step), Math.round((i + 1) * step) - 1]),
        detected: false,
    };
}

async function slice(planche) {
    const manifest = JSON.parse(fs.readFileSync(planche.replace(/\.png$/, '.json'), 'utf8'));
    const { cols, rows, cards } = manifest;
    if (cards.length > cols * rows) throw new Error(`${planche} : ${cards.length} ids pour ${cols}×${rows} cases`);

    const { data, info } = await sharp(planche).greyscale().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    const colProfile = Array.from({ length: W }, (_, x) => {
        let d = 0;
        for (let y = 0; y < H; y++) if (data[y * W + x] < DARK) d++;
        return d / H;
    });
    const rowProfile = Array.from({ length: H }, (_, y) => {
        let d = 0;
        for (let x = 0; x < W; x++) if (data[y * W + x] < DARK) d++;
        return d / W;
    });
    const cx = cells(colProfile, cols);
    const cy = cells(rowProfile, rows);
    console.log(
        `${planche} : ${W}×${H}, bandes ${cx.detected && cy.detected ? 'détectées' : 'NON détectées (découpage régulier)'}`,
    );

    // Options du manifeste : dir (sous-dossier de art/ au lieu de la faction), key (couleur de fond à rendre
    // transparente, ex. "#ff00ff"), square (false = garder la case entière), inset, webSize.
    const inset = manifest.inset ?? INSET;
    const webSize = manifest.webSize ?? WEB_SIZE;
    fs.mkdirSync('art/web', { recursive: true });
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const id = cards[r * cols + c];
            if (!id) continue; // dernière rangée incomplète : cases vides
            const [x0, x1] = cx.segs[c];
            const [y0, y1] = cy.segs[r];
            let width = x1 - x0 + 1,
                height = y1 - y0 + 1;
            if (manifest.square !== false) width = height = Math.min(width, height);
            width = Math.floor(width * (1 - 2 * inset));
            height = Math.floor(height * (1 - 2 * inset));
            const left = Math.round((x0 + x1 + 1 - width) / 2);
            const top = Math.round((y0 + y1 + 1 - height) / 2);
            const dir = path.join('art', manifest.dir ?? FACTION_DIR[id.split('_')[0]] ?? 'autres');
            fs.mkdirSync(dir, { recursive: true });
            let cell = sharp(planche).extract({ left, top, width, height });
            if (manifest.key) cell = await chromaKey(cell, manifest.key, manifest.keyNear, manifest.keyFar);
            if (manifest.clearEdges) cell = await clearEdges(cell);
            // trim : rogne les marges devenues transparentes (boutons, rubans… plus larges que hauts).
            if (manifest.trim) cell = sharp(await cell.png().trim({ threshold: 1 }).toBuffer());
            await cell
                .clone()
                .png()
                .toFile(path.join(dir, `${id}.png`));
            await cell
                .clone()
                .resize({ width: webSize })
                .webp({ quality: 82, alphaQuality: 90 })
                .toFile(path.join('art/web', `${id}.webp`));
            console.log(`  ${id.padEnd(20)} ${width}×${height} px  (x ${left}, y ${top})`);
        }
    }
}

/** clearEdges : rend transparent le noir (reste des bandes, coins arrondis) relié au bord de la case. */
async function clearEdges(img) {
    const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    // Noir quasi pur et opaque uniquement : ne traverse ni les contours sombres du dessin ni les zones déjà transparentes.
    const dark = (i) => data[i * 4 + 3] >= 128 && data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 40;
    const seen = new Uint8Array(W * H);
    const stack = [];
    for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
    while (stack.length) {
        const i = stack.pop();
        if (seen[i] || !dark(i)) continue;
        seen[i] = 1;
        data[i * 4 + 3] = 0;
        const x = i % W,
            y = (i / W) | 0;
        if (x > 0) stack.push(i - 1);
        if (x < W - 1) stack.push(i + 1);
        if (y > 0) stack.push(i - W);
        if (y < H - 1) stack.push(i + W);
    }
    return sharp(data, { raw: info });
}

/** Rend transparente la couleur de fond `hex` (bord adouci, débordement de couleur atténué). */
async function chromaKey(img, hex, near = 70, far = 150) {
    const k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // distance RVB : en dessous de NEAR transparent, au-delà de FAR opaque (réglable par planche : keyNear, keyFar,
    // à resserrer quand les sujets ont des violets proches de la couleur clé)
    const NEAR = near,
        FAR = far;
    for (let i = 0; i < data.length; i += 4) {
        const d = Math.hypot(data[i] - k[0], data[i + 1] - k[1], data[i + 2] - k[2]);
        if (d >= FAR) continue;
        const a = d <= NEAR ? 0 : (d - NEAR) / (FAR - NEAR);
        data[i + 3] = Math.round(255 * a);
        // Atténue le liseré de la couleur clé sur les pixels de bord.
        for (let ch = 0; ch < 3; ch++) if (k[ch] > 128) data[i + ch] = Math.round(data[i + ch] * (0.6 + 0.4 * a));
    }
    return sharp(data, { raw: info });
}

for (const p of process.argv.slice(2)) await slice(p);
