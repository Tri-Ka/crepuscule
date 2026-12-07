// Version artifact (claude.ai) : dist/ → dist-artifact/. L'artifact accepte 512 fichiers au plus :
// les illustrations de cartes sont regroupées par faction (art/cartes-<faction>.json, data URI WebP recompressées),
// la page déclare window.CREP_BUNDLE pour que le chargement (Boot.ts) les y cherche.
// Usage (depuis jeu-cartes/, après node build-web.mjs) : node build-artifact.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { ALL_CARDS } from './src/cards/index.ts';
import { FACTION_IDS } from './src/factions.ts';
import { FULL_ART } from './src/cards/legendes.ts';

const OUT = 'dist-artifact';
fs.rmSync(`${OUT}/art`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/art`, { recursive: true });
const cardIds = new Set(ALL_CARDS.map((c) => c.id));
// tout dist/art sauf les cartes
for (const f of fs.readdirSync('dist/art', { recursive: true })) {
    const src = `dist/art/${f}`;
    if (fs.statSync(src).isDirectory()) {
        fs.mkdirSync(`${OUT}/art/${f}`, { recursive: true });
        continue;
    }
    if (f.endsWith('.webp') && cardIds.has(f.slice(0, -5))) continue;
    fs.copyFileSync(src, `${OUT}/art/${f}`);
}
// cartes : une archive JSON par faction
let total = 0;
for (const fac of FACTION_IDS) {
    const out = {};
    for (const c of ALL_CARDS.filter((x) => x.faction === fac)) {
        const big = FULL_ART.has(c.id); // légendes pleine illustration : gardées grandes
        const buf = await sharp(`dist/art/${c.id}.webp`)
            .resize(big ? 720 : 480, big ? 980 : 480, { fit: 'inside' })
            .webp({ quality: big ? 82 : 78 })
            .toBuffer();
        out[c.id] = `data:image/webp;base64,${buf.toString('base64')}`;
    }
    const json = JSON.stringify(out);
    fs.writeFileSync(`${OUT}/art/cartes-${fac}.json`, json);
    total += json.length;
    console.log(`cartes-${fac}.json : ${Object.keys(out).length} cartes, ${(json.length / 1e6).toFixed(1)} Mo`);
}
// page : titre, méta, style, #app, drapeau, script (format attendu par l'outil Artifact)
const d = fs.readFileSync('dist/index.html', 'utf8');
const style = d.match(/<style>[\s\S]*?<\/style>/)[0];
const script = d.match(/<body>[\s\S]*?(<script[\s\S]*<\/script>)/)[1]; // scripts du corps (pas celui de l'en-tête, langue)
for (const r of ['regles', 'regles-en'])
    if (fs.existsSync(`dist/${r}.html`)) fs.copyFileSync(`dist/${r}.html`, `${OUT}/${r}.html`); // pages de règles (fr, en)
fs.writeFileSync(
    `${OUT}/index.html`,
    `<title>Crépuscule</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n${style}\n<div id="app"></div>\n<script>window.CREP_BUNDLE = true;</script>\n${script}\n`,
);
const files = fs
    .readdirSync(`${OUT}/art`, { recursive: true })
    .filter((f) => !fs.statSync(`${OUT}/art/${f}`).isDirectory());
const size = files.reduce((a, f) => a + fs.statSync(`${OUT}/art/${f}`).size, 0) + fs.statSync(`${OUT}/index.html`).size;
console.log(`${OUT} : ${files.length + 1} fichiers, ${(size / 1e6).toFixed(1)} Mo`);
