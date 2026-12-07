import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { keyOf } from '../../domain/pseudo.mjs';

export function createUserRepo(dataDir) {
    const USERS = path.join(dataDir, 'users');
    mkdirSync(USERS, { recursive: true });
    const fileOf = (pseudo) => path.join(USERS, `${encodeURIComponent(keyOf(pseudo))}.json`);
    function get(pseudo) {
        try {
            return JSON.parse(readFileSync(fileOf(pseudo), 'utf8'));
        } catch {
            return null;
        }
    }
    function list() {
        const out = [];
        for (const f of readdirSync(USERS)) {
            if (!f.endsWith('.json')) continue;
            try {
                out.push(JSON.parse(readFileSync(path.join(USERS, f), 'utf8')));
            } catch {
                /* fichier abîmé : ignoré */
            }
        }
        return out;
    }
    let emailIndex = null,
        codeIndex = null;
    const emails = () => {
        if (!emailIndex) {
            emailIndex = new Map();
            for (const x of list()) if (x.email) emailIndex.set(x.email, x.pseudo);
        }
        return emailIndex;
    };
    const codes = () => {
        if (!codeIndex) {
            codeIndex = new Map();
            for (const x of list()) if (x.friendCode) codeIndex.set(x.friendCode, x.pseudo);
        }
        return codeIndex;
    };
    function save(u) {
        const f = fileOf(u.pseudo),
            tmp = `${f}.tmp`;
        writeFileSync(tmp, JSON.stringify(u));
        renameSync(tmp, f);
        if (u.email) emails().set(u.email, u.pseudo);
        if (u.friendCode) codes().set(u.friendCode, u.pseudo);
    }
    function getByEmail(email) {
        const p = emails().get(email);
        const u = p ? get(p) : null;
        return u && u.email === email ? u : null;
    }
    return {
        get,
        getByEmail,
        getByFriendCode: (code) => codes().get(code),
        hasFriendCode: (code) => codes().has(code),
        list,
        save,
        delete: (pseudo) => rmSync(fileOf(pseudo)),
    };
}
