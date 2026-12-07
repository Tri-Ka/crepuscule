// Envoi des codes par e-mail. L'envoi ne bloque jamais la réponse : un échec est seulement noté dans le journal.

import { codeMail, mailEnabled, sendMail } from '../mail.mjs';

/**
 * @param {{ events: import('../repositories/index.mjs').EventRepo }} repos
 */
export function createMailer({ events }) {
    /**
     * Envoie un code de confirmation ('verify') ou de nouveau mot de passe ('reset').
     *
     * @param {import('../domain/types.mjs').User} user
     * @param {'verify'|'reset'} kind
     * @param {string} address  Adresse de destination.
     * @param {string} code     Code en clair.
     * @param {{ english: boolean, site: string }} context  Langue du joueur, adresse publique du site.
     */
    function sendCode(user, kind, address, code, { english, site }) {
        if (!mailEnabled()) {
            console.log(`[mail] désactivé : code ${kind} pour ${user.pseudo} non envoyé`);
            return;
        }

        const message = codeMail({ to: address, pseudo: user.pseudo, code, kind, en: english, site });

        sendMail(message)
            .then(() => events.log('mail', user.pseudo, { kind }))
            .catch((error) => {
                console.error('[mail]', error.message);
                events.log('mail_fail', user.pseudo, { kind, error: String(error.message).slice(0, 200) });
            });
    }

    return { enabled: mailEnabled, sendCode };
}
