// Met chaque cadre de carte à la norme : image 3:4 dont le CORPS (rectangle de la carte, sans les ornements qui
// dépassent) occupe exactement les 84 % du centre, une marge de 8 % de chaque côté restant aux ornements.
// Le corps est mesuré sur l'image (bords opaques médians, hors coins et cimier), puis l'image est mise à l'échelle
// pour que ce corps tombe pile sur le rectangle intérieur. Sorties : art/ui/<id>.png (720 × 960) et
// art/web/<id>.webp (360 × 480).
// Usage (depuis jeu-cartes/) : node art/prompts/cadres-norme/normaliser.mjs [préfixes…]   (défaut : tous les peuples)
import fs from 'node:fs';
import sharp from 'sharp';

/** Marge réservée aux ornements, de chaque côté (fraction de l'image) ; doit rester égale à FRAME_MARGIN du jeu. */
export const MARGIN = 0.08;
const OUT_W = 720,
    OUT_H = 960;

/** Médiane d'une liste de nombres. */
const median = (list) => {
    const s = [...list].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
};

/**
 * Efface une fine bordure de la case (1,5 %) : restes de bandes noires de la planche. Aucun ornement ne doit toucher
 * le bord d'une case, et un cadre déjà à la norme a ses bords transparents : rien d'utile n'est perdu.
 */
function clearBorder(data, W, H) {
    const bx = Math.max(2, Math.round(W * 0.015)),
        by = Math.max(2, Math.round(H * 0.015));
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
            if (x < bx || x >= W - bx || y < by || y >= H - by) data[(y * W + x) * 4 + 3] = 0;
}

/**
 * Corps du cadre, en pixels : bords gauche / droit mesurés sur les rangées du milieu, haut / bas sur des colonnes
 * à gauche et à droite du centre (le cimier et l'ornement du bas sont souvent au milieu).
 */
function bodyOf(data, W, H) {
    const op = (x, y) => data[(y * W + x) * 4 + 3] > 128;
    const lefts = [],
        rights = [],
        tops = [],
        bottoms = [];
    for (let y = Math.round(H * 0.3); y < H * 0.7; y++) {
        let l = 0;
        while (l < W - 1 && !op(l, y)) l++;
        let r = W - 1;
        while (r > 0 && !op(r, y)) r--;
        lefts.push(l);
        rights.push(r + 1);
    }
    for (let x = 0; x < W; x++) {
        const f = x / W;
        if (!((f > 0.2 && f < 0.35) || (f > 0.65 && f < 0.8))) continue;
        let t = 0;
        while (t < H - 1 && !op(x, t)) t++;
        let b = H - 1;
        while (b > 0 && !op(x, b)) b--;
        tops.push(t);
        bottoms.push(b + 1);
    }
    return { l: median(lefts), r: median(rights), t: median(tops), b: median(bottoms) };
}

/**
 * Recale un cadre à la norme.
 *
 * @param id  clé du cadre (ex. cadre_h_sort)
 */
async function normalize(id) {
    const src = `art/ui/${id}.png`;
    const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    clearBorder(data, info.width, info.height);
    const body = bodyOf(data, info.width, info.height);
    const inW = OUT_W * (1 - 2 * MARGIN),
        inH = OUT_H * (1 - 2 * MARGIN);
    const sx = inW / (body.r - body.l),
        sy = inH / (body.b - body.t);
    const rw = Math.round(info.width * sx),
        rh = Math.round(info.height * sy);
    const left = Math.round(OUT_W * MARGIN - body.l * sx),
        top = Math.round(OUT_H * MARGIN - body.t * sy);
    // partie de l'image agrandie qui tombe dans le cadre de sortie
    const cx = Math.max(0, -left),
        cy = Math.max(0, -top);
    const cw = Math.min(rw - cx, OUT_W - Math.max(0, left)),
        ch = Math.min(rh - cy, OUT_H - Math.max(0, top));
    const resized = await sharp(data, { raw: info })
        .resize(rw, rh, { fit: 'fill' })
        .extract({ left: cx, top: cy, width: cw, height: ch })
        .png()
        .toBuffer();
    const out = sharp({
        create: { width: OUT_W, height: OUT_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    }).composite([{ input: resized, left: Math.max(0, left), top: Math.max(0, top) }]);
    const png = await out.png().toBuffer();
    fs.writeFileSync(src, png);
    await sharp(png).resize(360, 480).webp({ quality: 82, alphaQuality: 90 }).toFile(`art/web/${id}.webp`);
    // écart de proportion du corps mesuré (1 = déjà 3:4) : au-delà de quelques %, le cadre est déformé
    const stretch = sx / sy;
    console.log(`${id.padEnd(26)} corps ${body.r - body.l}×${body.b - body.t}  étirement ${stretch.toFixed(3)}${Math.abs(stretch - 1) > 0.05 ? '  ⚠' : ''}`);
}

const prefixes = process.argv.slice(2);
const ids = fs
    .readdirSync('art/ui')
    .filter((f) => /^cadre_(h|o|sq|el|na|de|fe|sa|pi|dr)_(creature|sort|plateau)(_rare|_leg)?\.png$/.test(f))
    .map((f) => f.replace('.png', ''))
    .filter((id) => !prefixes.length || prefixes.includes(id.split('_')[1]))
    .sort();
for (const id of ids) await normalize(id);
