// Contrôleur des profils publics et du classement.
import { tr, send } from '../http/respond.mjs';

/** Crée les gestionnaires de profil. @param {object} services Services. @returns {object} Gestionnaires. */
export function createProfileController(services) {
    async function profile(req, res, { url }) {
        const result = await services.profile.publicProfile(url.searchParams.get('pseudo'));
        if (!result) {
            return send(res, 404, { error: tr(req, 'Joueur introuvable.', 'Player not found.') });
        }
        return send(res, 200, result);
    }
    async function ranking(req, res, { auth }) {
        const all = await services.ranking.getRanking();
        const user = auth.u;
        const position = all.findIndex((entry) => entry.pseudo === user.pseudo);
        return send(res, 200, {
            top: all.slice(0, 100),
            total: all.length,
            me: {
                pseudo: user.pseudo,
                trophies: user.trophies ?? 0,
                best: user.bestTrophies ?? 0,
                rank: position >= 0 ? position + 1 : null,
            },
        });
    }
    return { profile, ranking };
}
