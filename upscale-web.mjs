// Illustrations des cartes classiques : régénère art/web/<id>.webp depuis la case d'origine (art/<faction>/<id>.png,
// ~420 px), agrandie en 640 px (Lanczos + léger renforcement) pour rester nette dans la fiche en grand.
// Les légendes pleine illustration (déjà en 900 px) ne sont pas touchées.
// Usage (depuis jeu-cartes/) : node upscale-web.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { ALL_CARDS } from './src/cards/index.ts';
import { FULL_ART } from './src/cards/legendes.ts';

const DIRS = fs.readdirSync('art').filter((d) => fs.statSync(`art/${d}`).isDirectory());
let n = 0;
for (const c of ALL_CARDS) {
    if (FULL_ART.has(c.id)) continue;
    const src = DIRS.map((d) => `art/${d}/${c.id}.png`).find((p) => fs.existsSync(p));
    if (!src) continue;
    await sharp(src)
        .resize(640, 640, { fit: 'inside', kernel: 'lanczos3' })
        .sharpen({ sigma: 0.7 })
        .webp({ quality: 84 })
        .toFile(`art/web/${c.id}.webp`);
    n++;
}
console.log(`${n} illustrations agrandies`);
