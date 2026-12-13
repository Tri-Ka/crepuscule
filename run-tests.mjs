// Tous les contrôles à passer avant une mise en ligne : types, puis les tests du serveur.
//   npm test   → code de sortie 1 au premier échec (deploy.sh refuse alors d'envoyer)

import { spawnSync } from 'node:child_process';

/** Étapes dans l'ordre : de la plus rapide à la plus longue. */
const STEPS = [
    ['types', 'npx', ['tsc', '--noEmit', '-p', '.']],
    ['versions des cartes', 'node', ['outils/versions-cartes.ts', '--verifier']],
    ['paliers conformes', 'node', ['outils/appliquer-paliers.ts', '--verifier']],
    ['cartes jumelles', 'node', ['server/test/card-twins.mjs']],
    ['coups légaux', 'node', ['server/test/legal-moves.mjs']],
    ['API (instantané)', 'node', ['server/test/api-smoke.mjs']],
    ['accès simultanés', 'node', ['server/test/concurrency.mjs']],
    ['parties contre l’ordinateur', 'node', ['server/test/bot-game.mjs']],
];

for (const [label, command, args] of STEPS) {
    const started = Date.now();
    const run = spawnSync(command, args, { stdio: 'inherit' });
    const seconds = ((Date.now() - started) / 1000).toFixed(0);

    if (run.status !== 0) {
        console.error(`\n✗ ${label} : échec (${seconds} s)`);
        process.exit(1);
    }
    console.log(`✓ ${label} (${seconds} s)\n`);
}

console.log('Tous les contrôles sont passés.');
