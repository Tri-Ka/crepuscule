// Petit serveur statique pour jouer à dist/ (Phaser charge les images par requêtes HTTP : file:// ne suffit pas).
// Usage : node serve.mjs [port=8080]   — écoute aussi sur le réseau local (téléphone sur le même Wi-Fi).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.argv[2] ?? 8080);
const ROOT = join(import.meta.dirname, 'dist');
const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
};

createServer(async (req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
    if (!file.startsWith(ROOT)) {
        res.writeHead(403).end();
        return;
    }
    try {
        const body = await readFile(file);
        res.writeHead(200, {
            'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
            'Cache-Control': 'no-cache',
        }).end(body);
    } catch {
        res.writeHead(404).end('introuvable');
    }
}).listen(PORT, '0.0.0.0', () => {
    console.log(`Crépuscule : http://localhost:${PORT}/`);
    for (const ifs of Object.values(networkInterfaces()))
        for (const i of ifs ?? [])
            if (i.family === 'IPv4' && !i.internal) console.log(`  réseau local : http://${i.address}:${PORT}/`);
});
