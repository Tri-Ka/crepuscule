// Curseurs de souris : art/curseurs/<id>.png (découpés par slice-art.mjs depuis art/planches/curseurs-01.png)
// → art/curseurs/web/<id>.png (32 px, la taille que tous les navigateurs acceptent) + hotspots.json.
// Le point actif (hotspot) est le pixel opaque le plus proche du coin haut-gauche : le bout de l'index ou de l'épée.
// Usage : node make-cursors.mjs   (puis node build-web.mjs, qui les copie dans dist/art/cur/ et écrit le CSS)
import fs from 'node:fs';
import sharp from 'sharp';

const SRC = 'art/curseurs',
    DST = 'art/curseurs/web',
    SIZE = 32;
fs.mkdirSync(DST, { recursive: true });
const hot = {};
for (const f of fs.readdirSync(SRC).filter((f) => /^cur_.*\.png$/.test(f))) {
    const id = f.replace(/\.png$/, '');
    // rognage des marges transparentes, puis réduction dans un carré de SIZE px collé en haut à gauche
    // bord de la case effacé (restes de la bande noire de la planche) ; liseré magenta du détourage rendu transparent
    const raw = await sharp(`${SRC}/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = raw.info,
        px = raw.data,
        E = Math.round(w * 0.03);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4,
                [r, g, b] = [px[i], px[i + 1], px[i + 2]];
            if (x < E || y < E || x >= w - E || y >= h - E || (r > 150 && b > 150 && g < 110)) px[i + 3] = 0;
        }
    const clean = await sharp(px, { raw: { width: w, height: h, channels: 4 } })
        .png()
        .toBuffer();
    const trimmed = await sharp(clean).trim({ threshold: 1 }).png().toBuffer();
    const img = await sharp(trimmed)
        .resize(SIZE, SIZE, {
            fit: 'contain',
            position: 'left top',
            background: { r: 0, g: 0, b: 0, alpha: 0 },
            kernel: 'lanczos3',
        })
        .png()
        .toBuffer();
    const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let best = [0, 0],
        bd = Infinity;
    for (let y = 0; y < info.height; y++)
        for (let x = 0; x < info.width; x++) {
            if (data[(y * info.width + x) * 4 + 3] < 128) continue;
            if (x + y < bd) {
                bd = x + y;
                best = [x, y];
            }
        }
    fs.writeFileSync(`${DST}/${id}.png`, img);
    hot[id] = best;
    console.log(id, 'hotspot', best.join(','));
}
fs.writeFileSync(`${DST}/hotspots.json`, JSON.stringify(hot));

// Version « doigt appuyé » des mains (bouton enfoncé) : la main s'enfonce vers le bout du doigt (réduite à 86 %,
// collée au même point actif), un peu assombrie, avec trois petits traits d'impact dorés autour du bout du doigt.
const HANDS = [
    'cur_defaut',
    'cur_humains',
    'cur_orcs',
    'cur_squelettes',
    'cur_elfes',
    'cur_nains',
    'cur_demons',
    'cur_fees',
    'cur_sauriens',
    'cur_pirates',
    'cur_dragons',
];
for (const id of HANDS) {
    if (!hot[id]) continue;
    const [hx, hy] = hot[id],
        K = 0.86,
        s = Math.round(SIZE * K);
    const hand = await sharp(`${DST}/${id}.png`)
        .resize(s, s, { kernel: 'lanczos3' })
        .modulate({ brightness: 0.88 })
        .png()
        .toBuffer();
    // le bout du doigt reste au même endroit, décalé de 2 px vers le bas-droite pour laisser la place aux traits
    const ox = 2,
        oy = 2;
    const sparks = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <g stroke-linecap="round" fill="none">
      ${[
          [ox + 6, oy - 1, ox + 10, oy - 2],
          [ox - 1, oy + 6, ox - 2, oy + 10],
          [ox + 6, oy + 6, ox + 8, oy + 8],
      ]
          .map(
              ([a, b, c, d]) =>
                  `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#2a1a05" stroke-width="3.2"/><line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#fff3b0" stroke-width="1.6"/>`,
          )
          .join('')}
    </g></svg>`);
    const out = await sharp({
        create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
        .composite([
            { input: hand, left: ox + Math.round(hx * (1 - K)), top: oy + Math.round(hy * (1 - K)) },
            { input: sparks, left: 0, top: 0 },
        ])
        .png()
        .toBuffer();
    fs.writeFileSync(`${DST}/${id}_appui.png`, out);
    hot[`${id}_appui`] = [hx + ox, hy + oy];
}
fs.writeFileSync(`${DST}/hotspots.json`, JSON.stringify(hot));
