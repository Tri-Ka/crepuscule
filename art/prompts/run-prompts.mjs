// Lance Codex sur des fichiers de prompt (art/prompts/<nom>.txt → art/planches/<nom>.png), 3 à la fois, puis découpe
// chaque planche réussie avec slice-art.mjs (manifeste art/planches/<nom>.json).
// Usage (depuis jeu-cartes/) : node art/prompts/run-prompts.mjs nom1 nom2 …
import fs from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
const names = process.argv.slice(2), queue = names.filter((n) => !fs.existsSync(`art/planches/${n}.png`));
fs.mkdirSync('art/planches/logs', { recursive: true });
const run = (n) => new Promise((res) => {
  const t0 = Date.now(), log = fs.openSync(`art/planches/logs/codex-${n}.log`, 'w');
  const c = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', process.cwd(), '-'], { stdio: ['pipe', log, log] });
  c.stdin.end(fs.readFileSync(`art/prompts/${n}.txt`, 'utf8'));
  c.on('close', (code) => {
    const ok = fs.existsSync(`art/planches/${n}.png`);
    console.log(`${n} : code ${code}, ${ok ? 'OK' : 'ABSENTE'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    if (ok && fs.existsSync(`art/planches/${n}.json`)) { try { execFileSync('node', ['slice-art.mjs', `art/planches/${n}.png`], { stdio: 'ignore' }); console.log(`${n} : découpée`); } catch (e) { console.log(`${n} : découpe en échec`); } }
    res();
  });
});
await Promise.all(Array.from({ length: 3 }, async () => { for (let n = queue.shift(); n; n = queue.shift()) await run(n); }));
console.log('Terminé');
