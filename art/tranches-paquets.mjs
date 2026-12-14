// Couleurs de la tranche de chaque paquet (épaisseur vue de côté en 3D, voir src/game/tilt3d.ts) : une image à la
// silhouette du paquet où chaque pixel prend la couleur du sachet juste à l'intérieur de son contour noir. Vu par la
// tranche, le paquet garde ainsi ses couleurs (sertissage doré en haut et en bas, flancs de sa couleur…).
//
// Usage : node art/tranches-paquets.mjs  →  art/web/pack_tranche_<f>.webp (après art/dos-paquets.mjs)
import fs from 'node:fs';
import sharp from 'sharp';

/** Flou (px) : jusqu'où on va chercher la couleur du sachet derrière le contour noir. */
const SIGMA = 7;

/** Luminosité sous laquelle un pixel est du contour (ignoré). */
const OUTLINE = 60;

/**
 * Image de tranche d'un paquet.
 * @param {string} faction  identifiant du paquet (orcs, cadeau…)
 */
async function edgeColors(faction) {
    const src = `art/web/pack_${faction}.webp`;
    const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const n = info.width * info.height;

    // couleurs du sachet seulement (contour noir et transparent mis à zéro), et leur masque
    const color = Buffer.alloc(n * 3);
    const mask = Buffer.alloc(n);
    for (let i = 0; i < n; i++) {
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        const keep = data[i * 4 + 3] > 200 && 0.3 * r + 0.59 * g + 0.11 * b > OUTLINE;
        mask[i] = keep ? 255 : 0;
        color[i * 3] = keep ? r : 0;
        color[i * 3 + 1] = keep ? g : 0;
        color[i * 3 + 2] = keep ? b : 0;
    }

    // flou des couleurs et du masque, puis division : chaque pixel prend la moyenne des couleurs du sachet voisines
    const raw3 = { width: info.width, height: info.height, channels: 3 };
    const raw1 = { width: info.width, height: info.height, channels: 1 };
    const blurC = await sharp(color, { raw: raw3 }).blur(SIGMA).removeAlpha().raw().toBuffer();
    const blurM = await sharp(mask, { raw: raw1 }).blur(SIGMA).extractChannel(0).raw().toBuffer();
    const out = Buffer.alloc(n * 4);
    for (let i = 0; i < n; i++) {
        const m = Math.max(1, blurM[i]);
        for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.min(255, Math.round((blurC[i * 3 + c] * 255) / m));
        out[i * 4 + 3] = data[i * 4 + 3];
    }
    // silhouette du seul sachet : celle du dos illustré, retourné (sans les décors dessinés autour de la face)
    const back = `art/web/pack_dos_${faction}.webp`;
    if (fs.existsSync(back)) {
        const body = await sharp(back).ensureAlpha().flop().extractChannel(3).raw().toBuffer();
        for (let i = 0; i < n; i++) out[i * 4 + 3] = Math.min(out[i * 4 + 3], body[i]);
    }
    const file = `art/web/pack_tranche_${faction}.webp`;
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
        .webp({ quality: 85, alphaQuality: 100 })
        .toFile(file);
    console.log(`tranche : ${file}`);
}

const factions = fs
    .readdirSync('art/web')
    .filter((f) => /^pack_[a-z]+\.webp$/.test(f))
    .map((f) => f.slice(5, -5));
for (const f of factions) await edgeColors(f);
