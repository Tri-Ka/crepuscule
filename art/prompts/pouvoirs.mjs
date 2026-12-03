// Médaillons des pouvoirs de faction : illustration de carte recadrée en disque, cerclée d'or (ou de rouge sang).
// Usage : node art/prompts/pouvoirs.mjs  →  art/web/pouvoir_humains.webp, art/web/pouvoir_orcs.webp
import sharp from 'sharp';

const S = 256, R = S / 2;
const SRC = { humains: ['h_s_benediction', '#f0c24b', '#fff3c0'], orcs: ['o_s_rage', '#c2402c', '#ffb070'] };
for (const [f, [art, ring, light]] of Object.entries(SRC)) {
  const img = await sharp(`art/web/${art}.webp`).resize(S - 28, S - 28, { fit: 'cover', position: 'attention' }).toBuffer();
  const disc = Buffer.from(`<svg width="${S - 28}" height="${S - 28}"><circle cx="${(S - 28) / 2}" cy="${(S - 28) / 2}" r="${(S - 28) / 2}" fill="#fff"/></svg>`);
  const round = await sharp(img).composite([{ input: disc, blend: 'dest-in' }]).png().toBuffer();
  const frame = Buffer.from(`<svg width="${S}" height="${S}">
    <circle cx="${R}" cy="${R}" r="${R - 4}" fill="#1a1208"/>
    <circle cx="${R}" cy="${R}" r="${R - 9}" fill="none" stroke="${ring}" stroke-width="12"/>
    <circle cx="${R}" cy="${R}" r="${R - 4}" fill="none" stroke="#000" stroke-width="5"/>
    <circle cx="${R}" cy="${R}" r="${R - 15}" fill="none" stroke="${light}" stroke-opacity=".7" stroke-width="3"/></svg>`);
  await sharp({ create: { width: S, height: S, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: frame }, { input: round, left: 14, top: 14 }, { input: Buffer.from(`<svg width="${S}" height="${S}"><circle cx="${R}" cy="${R}" r="${R - 14}" fill="none" stroke="${ring}" stroke-width="5"/></svg>`) }])
    .webp({ quality: 88 }).toFile(`art/web/pouvoir_${f}.webp`);
  console.log(`art/web/pouvoir_${f}.webp`);
}
