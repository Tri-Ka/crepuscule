// Décors plein écran (art/decor/src/<id>.png) → art/web/<id>.webp : 1920 px de large en paysage (_l), 1080 en portrait.
// Usage : node art/prompts/fonds-web.mjs carte_humains carte_humains_l …
import sharp from 'sharp';
for (const id of process.argv.slice(2)) {
  const src = `art/decor/src/${id}.png`;
  const m = await sharp(src).metadata();
  await sharp(src).resize(id.endsWith('_l') ? 1920 : 1080).webp({ quality: 84 }).toFile(`art/web/${id}.webp`);
  console.log(`${id} : ${m.width}×${m.height} → art/web/${id}.webp`);
}
