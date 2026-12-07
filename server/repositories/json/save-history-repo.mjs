import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function createSaveHistoryRepo(dataDir) {
    const SAVES = path.join(dataDir, 'saves');
    mkdirSync(SAVES, { recursive: true });
    function keep(u) {
        if (!u.save || !Object.keys(u.save).length) return;
        const dir = path.join(
            SAVES,
            String(u.pseudo)
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, '_'),
        );
        try {
            mkdirSync(dir, { recursive: true });
            const files = readdirSync(dir)
                .filter((f) => f.endsWith('.json'))
                .sort();
            const last = files[files.length - 1];
            if (last && Date.now() - statSync(path.join(dir, last)).mtimeMs < 10 * 60_000) return;
            writeFileSync(
                path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`),
                JSON.stringify({ ver: u.saveVer ?? 0, savedAt: u.savedAt ?? null, save: u.save }),
            );
            for (const f of files.slice(0, Math.max(0, files.length + 1 - 60)))
                rmSync(path.join(dir, f), { force: true });
        } catch {
            /* l'historique ne doit jamais bloquer une sauvegarde */
        }
    }
    return { keep };
}
