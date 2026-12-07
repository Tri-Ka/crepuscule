// Lecture et mise à jour des sauvegardes.
import { MAX_SAVE } from '../config.mjs';
import { COLL, STAMP } from '../domain/save-keys.mjs';

/**
 * Crée le service des sauvegardes.
 * @param {object} deps Dépôts nécessaires.
 * @returns {object} Méthodes de sauvegarde.
 */
export function createSaveService({ repos }) {
    async function parse(s, d) {
        try {
            return JSON.parse(s) ?? d;
        } catch {
            return d;
        }
    }
    async function put(u, save, ver) {
        if (!save || typeof save !== 'object' || JSON.stringify(save).length > MAX_SAVE) {
            return { error: 'invalid' };
        }
        const cur = u.saveVer ?? 0;
        if (ver !== cur) {
            return { error: 'conflict', ver: cur };
        }
        await repos.saveHistory.keep(u);
        u.save = save;
        u.saveVer = cur + 1;
        u.savedAt = new Date().toISOString();
        await repos.users.save(u);
        return { ok: true, ver: u.saveVer };
    }
    async function setGems(u, n, self) {
        const coll = await parse(u.save?.[COLL], null);
        if (!coll) {
            return { error: 'no_save' };
        }
        const before = coll.gems;
        coll.gems = n;
        await repos.saveHistory.keep(u);
        u.save[COLL] = JSON.stringify(coll);
        u.save[STAMP] = String(Date.now());
        u.saveVer = (u.saveVer ?? 0) + 1;
        if (!self) {
            u.tokens = [];
        }
        await repos.users.save(u);
        return { before };
    }
    return { parse, put, setGems };
}
