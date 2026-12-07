import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function createRoomRepo(dataDir) {
    const DIR = path.join(dataDir, 'rooms'),
        rooms = new Map();
    mkdirSync(DIR, { recursive: true });
    const fileOf = (code) => path.join(DIR, `${code}.json`);
    function get(code) {
        if (rooms.has(code)) return rooms.get(code);
        try {
            const r = JSON.parse(readFileSync(fileOf(code), 'utf8'));
            rooms.set(code, r);
            return r;
        } catch {
            return null;
        }
    }
    function save(r) {
        writeFileSync(`${fileOf(r.code)}.tmp`, JSON.stringify(r));
        renameSync(`${fileOf(r.code)}.tmp`, fileOf(r.code));
    }
    function remove(code) {
        rooms.delete(code);
        try {
            rmSync(fileOf(code));
        } catch {
            /* ignoré */
        }
    }
    return { get, save, delete: remove, cached: (code) => rooms.get(code), cache: (r) => rooms.set(r.code, r) };
}
