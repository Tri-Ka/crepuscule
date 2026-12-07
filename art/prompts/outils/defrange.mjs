// Retire la frange rose/magenta (reste du détourage) au bord des zones transparentes, sans toucher au violet voulu au centre.
import sharp from 'sharp';
const [src, out, R = '4'] = process.argv.slice(2);
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info, r = +R;
const transp = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) transp[i] = data[i * 4 + 3] < 110 ? 1 : 0;
// distance au transparent (carré r×r)
const near = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (transp[y * W + x])
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) near[Y * W + X] = 1;
  }
let n = 0;
for (let p = 0; p < W * H; p++) {
  const i = p * 4, a = data[i + 3]; if (!a || !near[p]) continue;
  const R0 = data[i], G = data[i + 1], B = data[i + 2];
  if (Math.min(R0, B) - G > 12 && B > 40) {   // teinte rose/violette en bordure
    n++;
    if (a < 200) data[i + 3] = 0;
    else { const v = Math.round((Math.min(R0, B) + G) / 2 * 0.6); data[i] = Math.min(R0, v + 20); data[i + 1] = Math.min(G, v); data[i + 2] = v; }
  }
}
const img = sharp(data, { raw: info });
await (out.endsWith('.webp') ? img.webp({ quality: 92, alphaQuality: 100 }) : img.png()).toFile(out + '.tmp');
const fs = await import('fs'); fs.renameSync(out + '.tmp', out);
console.log(out, n);
