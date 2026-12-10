// Mesure la fenêtre d'illustration de chaque cadre de carte (zone transparente fermée, non reliée au bord)
// et écrit src/web/frames.ts (rectangles en % du cadre), utilisé par l'interface.
// Usage (depuis jeu-cartes/) : node art/prompts/fenetres.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const IDS = ['h', 'o', 'sq', 'el', 'na', 'de', 'fe', 'sa', 'pi', 'dr'].flatMap((f) => ['creature', 'sort'].flatMap((k) => ['', '_rare', '_leg'].map((r) => `cadre_${f}_${k}${r}`)))
  .concat(['cadre_h_plateau', 'cadre_o_plateau', 'cadre_sq_plateau', 'cadre_el_plateau', 'cadre_na_plateau', 'cadre_de_plateau', 'cadre_fe_plateau', 'cadre_sa_plateau', 'cadre_pi_plateau', 'cadre_dr_plateau']);
const out = {};
for (const id of IDS) {
  const { data, info } = await sharp(`art/ui/${id}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // transparent « fermé » : on bouche les interstices de quelques pixels entre les ornements (sinon la fenêtre
  // communique avec l'extérieur et n'est pas trouvée)
  const op = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) op[i] = data[i * 4 + 3] >= 128 ? 1 : 0;
  const R = Math.max(2, Math.round(W * 0.006));
  const dil = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!op[y * W + x]) continue;
    for (let dy = -R; dy <= R; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -R; dx <= R; dx++) { const xx = x + dx; if (xx >= 0 && xx < W) dil[yy * W + xx] = 1; } }
  }
  const clear = (i) => !dil[i];
  // Remplissage depuis les bords : tout le transparent extérieur.
  const outside = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (outside[i] || !clear(i)) continue;
    outside[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  // Fenêtre = transparent intérieur ; carte = tout ce qui n'est pas extérieur.
  let wx0 = W, wy0 = H, wx1 = -1, wy1 = -1, cx0 = W, cy0 = H, cx1 = -1, cy1 = -1, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!outside[i]) { cx0 = Math.min(cx0, x); cy0 = Math.min(cy0, y); cx1 = Math.max(cx1, x); cy1 = Math.max(cy1, y); }
  }
  // fenêtre = PLUS GRANDE zone transparente intérieure (ignore les petites poches entre les ornements)
  const lab = new Uint8Array(W * H);
  for (let s0 = 0; s0 < W * H; s0++) {
    if (lab[s0] || outside[s0] || !clear(s0)) continue;
    let m = 0, ax0 = W, ay0 = H, ax1 = -1, ay1 = -1;
    const st = [s0]; lab[s0] = 1;
    while (st.length) {
      const i = st.pop(); m++;
      const x = i % W, y = (i / W) | 0;
      ax0 = Math.min(ax0, x); ay0 = Math.min(ay0, y); ax1 = Math.max(ax1, x); ay1 = Math.max(ay1, y);
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (j < 0 || lab[j] || outside[j] || !clear(j)) continue;
        lab[j] = 1; st.push(j);
      }
    }
    if (m > n) { n = m; wx0 = ax0; wy0 = ay0; wx1 = ax1; wy1 = ay1; }
  }
  const pct = (v, t) => +(100 * v / t).toFixed(1);
  const win = n > W * H * 0.05
    ? { left: pct(wx0, W), top: pct(wy0, H), width: pct(wx1 - wx0 + 1, W), height: pct(wy1 - wy0 + 1, H) }
    : null;
  // médaillon de type (cadres de créature) : disque sombre dans la bordure gauche, à hauteur de la fenêtre
  let socket = null;
  if (id.includes('creature') && win) {
    // plus grande tache sombre connexe dans la bordure gauche, à hauteur de la fenêtre : le creux du médaillon
    // médaillon sur le bord haut, à droite du coin haut-gauche (cadres de 2026-12 ; l'ancien était dans la bordure gauche)
    const x0 = Math.round(W * 0.12), x1 = Math.round(W * 0.55), ya = 0, yb = Math.round(H * 0.16);
    const dark = (x, y) => { const i = y * W + x, a = data[i * 4 + 3]; return a > 200 && data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 150; };
    const seen = new Uint8Array(W * H);
    let best = null;
    for (let y = ya; y < yb; y++) for (let x = x0; x < x1; x++) {
      if (seen[y * W + x] || !dark(x, y)) continue;
      let n = 0, bx0 = x, bx1 = x, by0 = y, by1 = y;
      const st = [[x, y]]; seen[y * W + x] = 1;
      while (st.length) {
        const [cx, cy] = st.pop(); n++;
        bx0 = Math.min(bx0, cx); bx1 = Math.max(bx1, cx); by0 = Math.min(by0, cy); by1 = Math.max(by1, cy);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < x0 || nx >= x1 || ny < ya || ny >= yb || seen[ny * W + nx] || !dark(nx, ny)) continue;
          seen[ny * W + nx] = 1; st.push([nx, ny]);
        }
      }
      const w = bx1 - bx0 + 1, h = by1 - by0 + 1, round = Math.min(w, h) / Math.max(w, h);
      if (round > 0.7 && n > 0.5 * w * h && (!best || n > best.n)) best = { n, cx: (bx0 + bx1) / 2, cy: (by0 + by1) / 2, d: Math.max(w, h) };
    }
    if (best) socket = { x: pct(best.cx, W), y: pct(best.cy, H), d: pct(best.d, W) };
  }
  // encart de texte (cartes complètes) : plus longue bande de parchemin clair sous la fenêtre, mesurée sur 3 colonnes ;
  // la colonne du milieu tient compte d'une éventuelle gemme décorative en bas
  let text = null;
  if (win && !id.includes('plateau')) {
    const light = (x, y) => { const i = (y * W + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3]; return a > 200 && r > 170 && g > 140 && b > 90 && r >= b; };
    const runs = [0.3, 0.5, 0.7].map((fx) => {
      const x = Math.round(W * fx);
      let best = [0, 0], start = -1;
      for (let y = Math.round(H * 0.6); y < H; y++) {
        if (light(x, y)) { if (start < 0) start = y; }
        else if (start >= 0) { if (y - start > best[1] - best[0]) best = [start, y]; start = -1; }
      }
      if (start >= 0 && H - start > best[1] - best[0]) best = [start, H];
      return best;
    });
    const tops = runs.map((r) => r[0]).sort((a, b) => a - b);
    const top = tops[1], bottom = Math.min(...runs.map((r) => r[1]));   // haut : médiane (un ornement peut fausser une colonne)
    if (bottom - top > H * 0.08) text = { top: pct(top, H), bottom: pct(bottom, H) };
    // bandeau de nom : bande claire entre le bas de la fenêtre et l'encart, au centre
    if (text) {
      const x = Math.round(W / 2), y0 = Math.round(H * (win.top + win.height) / 100) + 2, y1 = top - 2;
      let best = [0, 0], st = -1;
      for (let y = y0; y < y1; y++) {
        if (light(x, y)) { if (st < 0) st = y; } else if (st >= 0) { if (y - st > best[1] - best[0]) best = [st, y]; st = -1; }
      }
      if (st >= 0 && y1 - st > best[1] - best[0]) best = [st, y1];
      if (best[1] - best[0] > H * 0.03) text.name = { top: pct(best[0], H), bottom: pct(best[1], H) };
    }
  }
  out[id] = { win, socket, text, card: { left: pct(cx0, W), top: pct(cy0, H), width: pct(cx1 - cx0 + 1, W), height: pct(cy1 - cy0 + 1, H) }, ratio: +(W / H).toFixed(3) };
  console.log(id.padEnd(22), 'fenêtre', win ? JSON.stringify(win) : 'NON TROUVÉE', text ? 'texte ' + JSON.stringify(text) : '');
}
// fenêtre introuvable (le magenta a fui vers le bord) : celle d'un cadre voisin de même forme
for (const [id, v] of Object.entries(out)) if (!v.win) {
  const twin = Object.keys(out).find((k) => k !== id && out[k].win && k.replace(/_(rare|leg)$/, '') === id.replace(/_(rare|leg)$/, ''));
  if (twin) { v.win = out[twin].win; v.text ??= out[twin].text; console.log(`${id} : fenêtre reprise de ${twin}`); }
}
fs.writeFileSync('src/web/frames.ts',
  `// Généré par art/prompts/fenetres.mjs : fenêtre d'illustration de chaque cadre, en % du cadre.\n` +
  `export const FRAMES: Record<string, { win: { left: number; top: number; width: number; height: number } | null; socket?: { x: number; y: number; d: number } | null; text?: ({ top: number; bottom: number; left?: number; right?: number } & { name?: { top: number; bottom: number; left?: number; right?: number } }) | null; ratio: number }> = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { win: v.win, socket: v.socket, text: v.text, ratio: v.ratio }])), null, 2)};\n`);
console.log('src/web/frames.ts écrit');
