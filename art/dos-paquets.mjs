// Ajuste les dos de paquets générés (art/web/pack_dos_<f>.webp, découpés depuis les planches packs-dos-*) sur la
// silhouette exacte de leur face avant, retournée en miroir : retourné en 3D, le dos tombe pile dans le contour du
// paquet (et de sa tranche, dessinée d'après la face avant).
//
// Usage : node art/dos-paquets.mjs
import fs from 'node:fs';
import sharp from 'sharp';

/**
 * Boîte du corps du paquet : la plage opaque continue qui passe par le centre de l'image, en largeur (rangée du milieu)
 * et en hauteur (colonne du milieu). Les décors autour du sachet (lucioles, flammes, étincelles) n'en font pas partie.
 */
function bodyBox(data, w, h, rowAt = 0.5) {
    const opaque = (x, y) => data[(y * w + x) * 4 + 3] > 40;
    const cx = Math.floor(w / 2);
    const cy = Math.floor(h * rowAt);
    let x0 = cx;
    let x1 = cx;
    let y0 = cy;
    let y1 = cy;
    while (x0 > 0 && opaque(x0 - 1, cy)) x0--;
    while (x1 < w - 1 && opaque(x1 + 1, cy)) x1++;
    y0 = y1 = Math.floor(h / 2); // hauteur : toujours la colonne du milieu, depuis le centre
    while (y0 > 0 && opaque(cx, y0 - 1)) y0--;
    while (y1 < h - 1 && opaque(cx, y1 + 1)) y1++;
    return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/**
 * Pose le dos d'un paquet sur la silhouette retournée de sa face avant, à la même taille d'image.
 * @param {string} faction  identifiant du paquet (orcs, cadeau…)
 */
async function fitBack(faction) {
    const front = `art/web/pack_${faction}.webp`;
    const back = `art/web/pack_dos_${faction}.webp`;
    if (!fs.existsSync(back)) {
        console.log(`(pas de dos pour ${faction})`);
        return;
    }

    // silhouette : la face avant en miroir
    const mirrored = await sharp(front).ensureAlpha().flop().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = mirrored.info;
    const box = bodyBox(mirrored.data, W, H, 0.72); // largeur prise sous les décors (flammes collées au sachet…)

    // dos : rogné à son propre corps (largeur mesurée bas sur le sachet, sous les décors latéraux : un éclat dessiné
    // sur le côté du dos généré reste dehors), étiré sur la boîte de la silhouette
    const raw = await sharp(back).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const own = bodyBox(raw.data, raw.info.width, raw.info.height, 0.72);
    const art = await sharp(back)
        .ensureAlpha()
        .extract(own)
        .resize(box.width, box.height, { fit: 'fill' })
        .png()
        .toBuffer();
    const placed = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: art, left: box.left, top: box.top }])
        .png()
        .toBuffer();

    // découpe à la silhouette exacte (alpha de la face avant retournée), limitée au dos lui-même : les décors
    // dessinés autour de la face avant ne laissent pas de taches autour du dos
    const rgba = await sharp(placed).ensureAlpha().raw().toBuffer();
    for (let i = 0; i < W * H; i++) rgba[i * 4 + 3] = Math.min(rgba[i * 4 + 3], mirrored.data[i * 4 + 3]);
    keepMainPiece(rgba, W, H);
    const out = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 100 }).toBuffer();
    fs.writeFileSync(back, out);
    console.log(`dos ajusté : ${back} (${W}×${H})`);
}

const factions = fs
    .readdirSync('art/web')
    .filter((f) => /^pack_[a-z]+\.webp$/.test(f) && !f.startsWith('pack_dos_'))
    .map((f) => f.slice(5, -5));
for (const f of factions) await fitBack(f);

/**
 * Ne garde que le morceau d'un seul tenant qui contient le centre de l'image : les éclats détachés (reste d'un décor
 * de la face avant, recoupé par le miroir) deviennent transparents.
 * @param {Buffer} rgba  pixels RGBA, modifiés sur place
 * @param {number} W     largeur
 * @param {number} H     hauteur
 */
function keepMainPiece(rgba, W, H) {
    const solid = (i) => rgba[i * 4 + 3] > 20;
    const seen = new Uint8Array(W * H);
    const start = Math.floor(H / 2) * W + Math.floor(W / 2);
    if (!solid(start)) return;
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
        const i = stack.pop();
        const x = i % W,
            y = (i - x) / W;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx,
                ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const j = ny * W + nx;
            if (!seen[j] && solid(j)) {
                seen[j] = 1;
                stack.push(j);
            }
        }
    }
    for (let i = 0; i < W * H; i++) if (!seen[i]) rgba[i * 4 + 3] = 0;
}
