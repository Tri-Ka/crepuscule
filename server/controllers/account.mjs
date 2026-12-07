// Contrôleur du compte et de la sauvegarde.
import { tr, send, readBody, ipOf, deviceOf } from '../http/respond.mjs';

/** Crée les gestionnaires du compte. @param {object} services Services. @returns {object} Gestionnaires. */
export function createAccountController(services) {
    async function load(req, res, { auth }) {
        return send(res, 200, await services.auth.loadSave(auth.u, ipOf(req), deviceOf(req)));
    }
    async function version(req, res, { auth }) {
        return send(res, 200, { ver: auth.u.saveVer ?? 0 });
    }
    async function account(req, res, { auth }) {
        const user = auth.u;
        return send(res, 200, {
            ...(await services.auth.me(user)),
            question: user.secretQ ?? null,
            trophies: user.trophies ?? 0,
        });
    }
    async function save(req, res, { auth }) {
        const { save: data, ver } = await readBody(req);
        const result = await services.save.put(auth.u, data, ver);
        if (result.error === 'invalid') {
            return send(res, 400, { error: tr(req, 'Sauvegarde invalide.', 'Invalid save.') });
        }
        if (result.error === 'conflict') {
            return send(res, 409, {
                error: tr(
                    req,
                    'Ta progression a changé ailleurs (autre onglet ou appareil).',
                    'Your progress changed elsewhere (another tab or device).',
                ),
                ver: result.ver,
            });
        }
        return send(res, 200, result);
    }
    return { load, version, account, save };
}
