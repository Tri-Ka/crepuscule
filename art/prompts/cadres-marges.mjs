// Retrait de chaque cadre (art/web/cadre_*.webp) par rapport au bord de son image → src/game/frame-inset-data.ts (src/game/frame-inset.ts s'en sert).
// Certains cadres (Squelettes, Nains…) ont des côtés en retrait (drapés, tresses) : la tranche 3D de la carte
// (vue détaillée inclinable) est dessinée à l'intérieur de ce retrait pour ne pas dépasser autour du cadre.
// Usage (depuis jeu-cartes/) : node art/prompts/cadres-marges.mjs   — à relancer si un cadre change.
import fs from 'node:fs';
import sharp from 'sharp';
const out = {}, body = {};
for (const f of fs.readdirSync('art/web').filter((f) => /^cadre_(h|o|sq|el|na|de|fe|sa|pi|dr)_.*\.webp$/.test(f)).sort()) {
  const { data, info } = await sharp(`art/web/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, op = (x, y) => data[(y * W + x) * 4 + 3] > 128;
  // plus grand retrait des bords gauche / droit (sur la hauteur, coins exclus) et haut / bas (sur la largeur)
  let ix = 0, iy = 0;
  for (let y = Math.round(H * 0.12); y < H * 0.88; y++) {
    let l = 0; while (l < W / 4 && !op(l, y)) l++;
    let r = 0; while (r < W / 4 && !op(W - 1 - r, y)) r++;
    ix = Math.max(ix, Math.min(l, r));
  }
  for (let x = Math.round(W * 0.12); x < W * 0.88; x++) {
    let t = 0; while (t < H / 4 && !op(x, t)) t++;
    let b = 0; while (b < H / 4 && !op(x, H - 1 - b)) b++;
    iy = Math.max(iy, Math.min(t, b));
  }
  const k = (n, d) => Math.round((n / d) * 1000) / 1000;
  if (ix || iy) out[f.replace('.webp', '')] = [k(ix, W), k(iy, H)];
  // « corps » du cadre : retrait médian des côtés (20–80 %), hors coins et ornements saillants. Les cartes affichent le
  // cadre agrandi d'autant : le corps de tous les cadres tombe pile sur le bord de la carte, comme les cadres elfes.
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1], L = [], T = [];
  for (let y = Math.round(H * 0.2); y < H * 0.8; y++) { let l = 0; while (l < W / 4 && !op(l, y)) l++; let r = 0; while (r < W / 4 && !op(W - 1 - r, y)) r++; L.push(l, r); }
  for (let x = Math.round(W * 0.2); x < W * 0.8; x++) { let t = 0; while (t < H / 4 && !op(x, t)) t++; let b = 0; while (b < H / 4 && !op(x, H - 1 - b)) b++; T.push(t, b); }
  const bx = med(L), by = med(T);
  if (bx || by) body[f.replace('.webp', '')] = [k(bx, W), k(by, H)];
}
fs.writeFileSync('src/game/frame-inset-data.ts', `// Généré par art/prompts/cadres-marges.mjs : retrait des côtés de chaque cadre [horizontal, vertical], en fraction de l'image.\nexport const FRAME_INSET: Record<string, [number, number]> = ${JSON.stringify(out)};\n// retrait médian des côtés (corps du cadre, hors coins saillants) [horizontal, vertical], en fraction de l'image.\nexport const FRAME_BODY: Record<string, [number, number]> = ${JSON.stringify(body)};\n`);
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(26), v.map((x) => (x * 100).toFixed(1) + '%').join(' '));
