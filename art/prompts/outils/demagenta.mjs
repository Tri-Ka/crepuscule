import sharp from 'sharp';
const [src, out] = process.argv.slice(2);
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let n = 0;
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
  if (!a) continue;
  const mag = Math.min(r, b) - g;   // rose / magenta : rouge et bleu au-dessus du vert
  if (mag > 25 && r > 60 && b > 50) {
    n++;
    if (a < 230) data[i + 3] = 0;   // frange semi-transparente : effacée
    else { data[i] = Math.round(g * 0.9); data[i + 2] = Math.round(g * 0.9); }   // pixel plein : ramené au sombre
  }
}
const img = sharp(data, { raw: info });
await (out.endsWith('.webp') ? img.webp({ quality: 92, alphaQuality: 100 }) : img.png()).toFile(out);
console.log(out, n, 'pixels');
