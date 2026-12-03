// Nettoie le détourage des cadres (art/ui/cadre_*.png et art/web/cadre_*.webp) : efface les fragments isolés
// (pixels parasites laissés par la découpe, hors du cadre) et la poussière quasi transparente.
// On garde chaque morceau d'au moins 1 % de la taille du plus grand (gemmes détachées éventuelles).
// Originaux : art/planches/old/cadres/. Usage (depuis jeu-cartes/) : node art/prompts/cadres-nettoyage.mjs
import fs from 'node:fs';
import sharp from 'sharp';
async function clean(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H, lab = new Int32Array(N).fill(-1), sizes = [];
  const on = (i) => data[i * 4 + 3] > 12;
  for (let s = 0; s < N; s++) {
    if (!on(s) || lab[s] >= 0) continue;
    const id = sizes.length, st = [s]; lab[s] = id; let n = 0;
    while (st.length) {
      const i = st.pop(); n++;
      const x = i % W, y = (i / W) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
        if (j >= 0 && lab[j] < 0 && on(j)) { lab[j] = id; st.push(j); }
    }
    sizes.push(n);
  }
  const big = Math.max(...sizes), keep = sizes.map((n) => n >= big * 0.01);
  // extérieur = tout ce qu'on atteint depuis les bords de l'image sans traverser un morceau gardé :
  // seuls les fragments extérieurs sont effacés (ceux enfermés dans le cadre, fenêtre ou encart, restent).
  const ext = new Uint8Array(N), st = [], kept = (i) => lab[i] >= 0 && keep[lab[i]];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) {
    const i = st.pop(); if (ext[i] || kept(i)) continue; ext[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W);
  }
  let k = 0;
  for (let i = 0; i < N; i++) if (data[i * 4 + 3] && ext[i]) { data[i * 4 + 3] = 0; k++; }
  if (!k) return 0;
  const img = sharp(data, { raw: { width: W, height: H, channels: 4 } });
  await (file.endsWith('.png') ? img.png() : img.webp({ quality: 90, alphaQuality: 100 })).toFile(file + '.tmp');
  fs.renameSync(file + '.tmp', file);
  return k;
}
for (const dir of ['art/ui', 'art/web'])
  for (const f of fs.readdirSync(dir).filter((f) => /^cadre_.*\.(png|webp)$/.test(f)).sort()) {
    const k = await clean(`${dir}/${f}`);
    if (k) console.log(`${dir}/${f} : ${k} pixels parasites effacés`);
  }
