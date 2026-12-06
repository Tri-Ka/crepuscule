// Avatars des héros : portrait (art/heros/heros_<id>.png) recadré sur le visage, en disque cerclé aux couleurs de la faction.
// Usage : node art/prompts/avatars.mjs  →  art/web/avatar_<id>.webp
import sharp from 'sharp';
import { BOSS, BOSS2, HEROES } from '../../src/heroes.ts';

const S = 320, R = S / 2, IN = S - 36;
const RING = { boss: ['#b06bff', '#ffd8ff', '#12061e'], boss2: ['#9fd8ff', '#ffffff', '#0e1624'], humains: ['#f0c24b', '#fff3c0', '#1d2b5a'], orcs: ['#b8401f', '#ffb070', '#3a2410'], squelettes: ['#8a62d8', '#d8c8ff', '#1e1430'], elfes: ['#3fae7a', '#d0ffe8', '#10261c'], nains: ['#c8823a', '#ffe0a8', '#2a1a0e'], demons: ['#d8283c', '#ffb0a0', '#2a0a10'], fees: ['#d070e0', '#ffd8ff', '#24102e'], sauriens: ['#7cc030', '#e8ffb0', '#14260c'], pirates: ['#2a90d8', '#c8f0ff', '#0c1a2e'], dragons: ['#e07020', '#ffe0a0', '#2e140a'] };
const ONLY = process.argv[2];
for (const h of [...HEROES, BOSS, BOSS2].filter((x) => !ONLY || x.id === ONLY)) {
  const src = sharp(`art/heros/heros_${h.id}.png`);
  const { width: w, height: hh } = await src.metadata();
  const side = Math.round(Math.min(w, hh) * 0.84);
  const left = Math.round((w - side) / 2), top = Math.round(Math.max(0, hh * 0.36 - side / 2));
  const img = await sharp(`art/heros/heros_${h.id}.png`).extract({ left, top, width: side, height: side }).resize(IN, IN).toBuffer();
  const disc = Buffer.from(`<svg width="${IN}" height="${IN}"><circle cx="${IN / 2}" cy="${IN / 2}" r="${IN / 2}" fill="#fff"/></svg>`);
  const round = await sharp(img).composite([{ input: disc, blend: 'dest-in' }]).png().toBuffer();
  const [ring, light, back] = RING[h === BOSS ? 'boss' : h === BOSS2 ? 'boss2' : h.faction];
  const frame = Buffer.from(`<svg width="${S}" height="${S}">
    <circle cx="${R}" cy="${R}" r="${R - 3}" fill="${back}"/>
    <circle cx="${R}" cy="${R}" r="${R - 3}" fill="none" stroke="#000" stroke-width="6"/></svg>`);
  const over = Buffer.from(`<svg width="${S}" height="${S}">
    <circle cx="${R}" cy="${R}" r="${R - 11}" fill="none" stroke="${ring}" stroke-width="14"/>
    <circle cx="${R}" cy="${R}" r="${R - 18}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="3"/>
    <circle cx="${R}" cy="${R}" r="${R - 6}" fill="none" stroke="${light}" stroke-opacity=".8" stroke-width="2"/></svg>`);
  await sharp({ create: { width: S, height: S, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: frame }, { input: round, left: 18, top: 18 }, { input: over }])
    .webp({ quality: 88 }).toFile(`art/web/avatar_${h.id}.webp`);
  console.log(`art/web/avatar_${h.id}.webp`);
}
