// OBSOLÈTE : ancien recolorage provisoire des cadres des 4 nouvelles factions, remplacé par de vrais cadres dessinés
// (planches cadres-med-<p>, cadres-sort-<p>, cadres-heros-02). Ne plus lancer (écraserait les cadres).
// Usage (depuis jeu-cartes/) : node art/prompts/cadres-recolor.mjs
import sharp from 'sharp';
import { FRAMES } from '../../src/web/frames.ts';

export const RECOLOR = { fe: ['el', 300], sa: ['o', 60], pi: ['h', 120], dr: ['de', 35] };
const PLATE = { h: [85.2, 93.3], o: [86.7, 93.1], el: [85.4, 92.1], de: [84.3, 90.4] };
const KINDS = ['creature', 'creature_rare', 'creature_leg', 'sort', 'sort_rare', 'sort_leg', 'plateau'];

const ONLY = process.env.ONLY?.split(',');
for (const [to, [from, hue]] of Object.entries(RECOLOR)) {
  if (ONLY && !ONLY.includes(to)) continue;
  for (const k of KINDS) {
    const src = `art/web/cadre_${from}_${k}.webp`, out = `art/web/cadre_${to}_${k}.webp`;
    const img = sharp(src), { width: W, height: H } = await img.metadata();
    const F = FRAMES[`cadre_${from}_${k}`] ?? FRAMES[`cadre_${from}_${k.replace(/_(rare|leg)$/, '')}`];
    // zone gardée telle quelle : parchemin (nom + texte) des cadres pleins, bandeau du nom des cadres de plateau
    let keep = null;
    if (F?.win) {
      const x0 = F.win.left, x1 = F.win.left + F.win.width;
      // mesure ratée des cadres de créature orcs (encart arrêté vers 71 % alors que le parchemin descend vers 89 %)
      const tb = F.text?.bottom ?? 90, short = F.text && tb - F.text.top < 15;
      const [y0, y1] = k === 'plateau' ? PLATE[from] : [F.text?.name?.top ?? F.text?.top ?? 50, short ? 89 : tb];
      keep = { left: Math.round((x0 / 100) * W), top: Math.round((y0 / 100) * H), width: Math.round(((x1 - x0) / 100) * W), height: Math.round(((y1 - y0) / 100) * H) };
    }
    const base = await sharp(src).modulate({ hue }).toBuffer();
    const layers = keep ? [{ input: await sharp(src).extract(keep).toBuffer(), left: keep.left, top: keep.top }] : [];
    await sharp(base).composite(layers).webp({ quality: 90, alphaQuality: 90 }).toFile(out);
    console.log(out, keep ? 'parchemin gardé' : 'sans zone gardée');
  }
}

// cadres de portrait des héros (mêmes correspondances)
const FAC = { el: 'elfes', o: 'orcs', h: 'humains', de: 'demons' }, NEW = { fe: 'fees', sa: 'sauriens', pi: 'pirates', dr: 'dragons' };
for (const [to, [from, hue]] of Object.entries(RECOLOR)) {
  await sharp(`art/web/cadre_heros_${FAC[from]}.webp`).modulate({ hue }).webp({ quality: 90, alphaQuality: 90 }).toFile(`art/web/cadre_heros_${NEW[to]}.webp`);
  console.log(`art/web/cadre_heros_${NEW[to]}.webp`);
}
