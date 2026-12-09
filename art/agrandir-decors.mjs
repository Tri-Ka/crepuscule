// Agrandit les décors d'affrontement découpés (art/decor/duels/*.png, ~800 px de large) avec Real-ESRGAN (×4, sur la
// carte graphique), puis écrit les images du jeu : art/web/duel_<a>_<b>_<jour|nuit>[_l].webp en 1920 × 1080
// (ordinateur) ou 1080 × 1620 (téléphone).
//
// Usage : node art/agrandir-decors.mjs [--refaire]
//   - saute les décors déjà agrandis (art/decor/duels/x4/<id>.png plus récent que la découpe), sauf avec --refaire ;
//   - outil : ~/outils/agrandir/agrandir.py (modèle RealESRGAN_x4plus_anime_6B), lancé avec le Python de
//     ~/outils/narration/venv (PyTorch + CUDA).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const TOOL = path.join(os.homedir(), 'outils/agrandir/agrandir.py');
const PYTHON = path.join(os.homedir(), 'outils/narration/venv/bin/python');
const SRC = 'art/decor/duels';
const X4 = `${SRC}/x4`;

const redo = process.argv.includes('--refaire');

/** Décors à agrandir : découpe présente, agrandissement absent ou plus ancien. */
function todo() {
    return fs
        .readdirSync(SRC)
        .filter((f) => f.endsWith('.png'))
        .filter((f) => {
            const out = `${X4}/${f}`;
            return redo || !fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(`${SRC}/${f}`).mtimeMs;
        });
}

/** Image du jeu, à la taille de l'écran (paysage si l'id finit par _l). */
async function toWeb(file) {
    const id = file.slice(0, -4);
    const [w, h] = id.endsWith('_l') ? [1920, 1080] : [1080, 1620];
    await sharp(`${X4}/${file}`)
        .resize(w, h, { fit: 'cover', kernel: 'lanczos3' })
        .webp({ quality: 84 })
        .toFile(`art/web/duel_${id}.webp`);
}

async function main() {
    fs.mkdirSync(X4, { recursive: true });
    const files = todo();
    console.log(`${files.length} décor(s) à agrandir`);
    if (!files.length) return;
    // un seul lancement de Python pour tout le lot (le modèle n'est chargé qu'une fois)
    const args = files.flatMap((f) => [`${SRC}/${f}`, `${X4}/${f}`]);
    const r = spawnSync(PYTHON, [TOOL, ...args], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('agrandissement en échec');
    for (const f of files) await toWeb(f);
    console.log('Terminé. Reconstruire le jeu : npm run build:web');
}

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); // depuis jeu-cartes/
await main();
