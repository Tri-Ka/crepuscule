import sharp from 'sharp'; import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const OUT = process.argv[2]; const data = JSON.parse(readFileSync('art/planches/histoires-data.json', 'utf8'));
const W = 384, H = 256, C = 4;
for (const s of data) {
  const items = [];
  items.push([`couv_hist_${s.faction}`, `COUVERTURE : ${s.title}`]);
  s.intro.forEach((l, i) => items.push([l.img, `PROLOGUE ${i + 1} : ${l.text}`]));
  s.chapters.forEach((c, i) => { items.push([`hist_${s.faction}_ch${i + 1}`, `CH${i + 1} OUVERTURE « ${c.title} » (adversaire ${c.foe}) : ${c.tale}`]); if (c.scene) items.push([c.scene.img, `CH${i + 1} APRÈS VICTOIRE : ${c.scene.text}`]); });
  s.epilogue.forEach((l, i) => items.push([l.img, `ÉPILOGUE ${i + 1} : ${l.text}`]));
  const rows = Math.ceil(items.length / C), comps = [];
  for (const [n, [k]] of items.entries()) {
    const src = `art/web/${k}.webp`; if (!existsSync(src)) continue;
    const img = await sharp(src).resize(W, H, { fit: 'cover' }).toBuffer();
    const x = (n % C) * W, y = Math.floor(n / C) * H;
    comps.push({ input: img, left: x, top: y }, { input: Buffer.from(`<svg width="60" height="40"><rect width="60" height="40" fill="black"/><text x="8" y="30" font-size="28" fill="yellow" font-family="sans-serif">${n + 1}</text></svg>`), left: x, top: y });
  }
  await sharp({ create: { width: W * C, height: H * rows, channels: 3, background: '#000' } }).composite(comps).jpeg({ quality: 70 }).toFile(`${OUT}/${s.faction}.jpg`);
  writeFileSync(`${OUT}/${s.faction}.txt`, items.map(([k, t], n) => `${n + 1}. [${k}] ${t}`).join('\n'));
}
console.log('ok');
