// Cadre « panneau » évidé : le fond sombre du milieu devient transparent, pour poser le cadre PAR-DESSUS une illustration.
// Usage : node art/prompts/cadre-vide.mjs  →  art/web/cadre_vide.webp
import sharp from 'sharp';
const { data, info } = await sharp('art/web/panneau.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
// part du centre et efface, de proche en proche, tous les pixels sombres et bleutés du fond (le bois et le fer restent)
const dark = (i) => data[i] < 70 && data[i + 1] < 75 && data[i + 2] < 95 && data[i + 2] >= data[i] - 4;
const seen = new Uint8Array(w * h), stack = [[w >> 1, h >> 1]];
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= w || y >= h || seen[y * w + x]) continue;
  seen[y * w + x] = 1;
  const i = (y * w + x) * 4;
  if (!dark(i)) continue;
  data[i + 3] = 0;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// bord adouci : les pixels voisins d'un trou deviennent semi-transparents s'ils sont encore assez sombres
await sharp(data, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile('art/web/cadre_vide.webp');
console.log('art/web/cadre_vide.webp', w, h);
