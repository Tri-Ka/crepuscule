// Sauvegarde du jeu, versionnée. La sauvegarde du serveur est la seule qui compte : une nouvelle version n'est
// acceptée que si elle part de la version actuelle. Un onglet ou un appareil resté sur une version plus ancienne
// est refusé et doit recharger : il ne peut plus écraser une progression plus récente.

import { markSeen } from '../domain/account-view.mjs';
import { fail, ok } from '../domain/result.mjs';
import { cleanSave, isAcceptableSave, SAVE_KEYS } from '../domain/save.mjs';
import { keepServerWallet, readWallet, writeWallet } from '../domain/wallet.mjs';

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */

export class SaveService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./auth-service.mjs').AuthService} deps.auth
     */
    constructor({ repos, auth }) {
        this.users = repos.users;
        this.events = repos.events;
        this.history = repos.saveHistory;
        this.auth = auth;
    }

    /**
     * Sauvegarde à charger au lancement du jeu. Une session reprise compte comme une connexion pour l'historique.
     *
     * @param {User} user
     * @param {import('./auth-service.mjs').RequestContext} context
     */
    async load(user, context) {
        markSeen(user, context.ip);
        await this.users.save(user);
        this.events.log('session', user.pseudo, { ip: context.ip, device: context.device });

        return { ...this.auth.view(user), trophies: user.trophies ?? 0, save: user.save, ver: user.saveVer ?? 0 };
    }

    /**
     * Version actuelle (le jeu la demande toutes les 20 s ; plus récente que la sienne, il recharge).
     *
     * @param {User} user
     */
    version(user) {
        return { ver: user.saveVer ?? 0 };
    }

    /**
     * Remplace la sauvegarde, si elle part bien de la version actuelle.
     *
     * @param {User} user
     * @param {{ save?: unknown, ver?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async replace(user, { save, ver }) {
        if (!isAcceptableSave(save)) {
            return fail('save_invalid');
        }

        const current = user.saveVer ?? 0;
        if (ver !== current) {
            return fail('save_outdated', { ver: current });
        }

        // copie de l'ancienne sauvegarde, écrite en arrière-plan (elle est figée dès cet appel) ; pas d'attente
        // ici : entre le contrôle de version et le remplacement, aucune autre requête ne doit pouvoir passer
        void this.history.keep(user);

        const { save: cleaned, repaired } = cleanSave(save, user.save);
        if (repaired.length) {
            this.events.log('save_repaired', user.pseudo, { keys: repaired });
        }

        keepServerWallet(cleaned, user.save); // gemmes et cartes : celles du serveur, jamais celles envoyées
        user.save = cleaned;
        user.saveVer = current + 1;
        user.savedAt = new Date().toISOString();
        await this.users.save(user);

        return ok({ ok: true, ver: user.saveVer });
    }

    /**
     * Fixe le solde de gemmes d'un compte (admin). La version augmente : un jeu ouvert sur l'ancienne recharge.
     * L'appelant enregistre le compte.
     *
     * @param {User} user
     * @param {number} gems
     * @returns {{ before: number }|null} null si le compte n'a pas encore de sauvegarde.
     */
    setGems(user, gems) {
        const wallet = readWallet(user.save);
        if (!wallet) {
            return null;
        }

        const before = wallet.gems;
        wallet.gems = gems;

        void this.history.keep(user); // copie figée dès cet appel, écrite en arrière-plan
        writeWallet(user, wallet);
        user.save[SAVE_KEYS.stamp] = String(Date.now());
        user.saveVer = (user.saveVer ?? 0) + 1;

        return { before };
    }

    /**
     * Ajoute (ou retire, si `delta` est négatif) des exemplaires d'une carte à un compte (admin). La version
     * augmente : un jeu ouvert sur l'ancienne recharge. L'appelant enregistre le compte.
     *
     * @param {User} user
     * @param {string} cardId
     * @param {number} delta
     * @returns {{ before: number, after: number }|null} null si le compte n'a pas encore de sauvegarde.
     */
    changeCards(user, cardId, delta) {
        const wallet = readWallet(user.save);
        if (!wallet) {
            return null;
        }

        const before = Number(wallet.owned[cardId]) || 0;
        const after = Math.max(0, before + delta);

        if (after > 0) {
            wallet.owned[cardId] = after;
        } else {
            delete wallet.owned[cardId];
        }

        void this.history.keep(user); // copie figée dès cet appel, écrite en arrière-plan
        writeWallet(user, wallet);
        user.save[SAVE_KEYS.stamp] = String(Date.now());
        user.saveVer = (user.saveVer ?? 0) + 1;

        return { before, after };
    }
}
