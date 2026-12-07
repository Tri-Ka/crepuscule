// Messages d'erreur partagés par plusieurs contrôleurs (format : voir ErrorMessage dans http/respond.mjs).

export const DECK_MESSAGES = {
    deck: { status: 400, fr: 'Deck invalide.', en: 'Invalid deck.' },
    hero: { status: 400, fr: 'Héros invalide.', en: 'Invalid hero.' },
    hero_locked: { status: 403, fr: 'Ce héros n’est pas encore débloqué.', en: 'This hero is not unlocked yet.' },
    cards_missing: {
        status: 403,
        fr: 'Ton deck contient des cartes que tu ne possèdes pas.',
        en: 'Your deck contains cards you don’t own.',
    },
};

export const PASSWORD_TOO_SHORT = {
    fr: 'Mot de passe : au moins 6 caractères.',
    en: 'Password: at least 6 characters.',
};

export const BANNED = { status: 403, fr: 'Ce compte est suspendu.', en: 'This account is suspended.' };

export const TOO_MANY_TRIES = {
    fr: 'Trop d’essais, réessaie dans une minute.',
    en: 'Too many tries, try again in a minute.',
};

export const SESSION_EXPIRED = { fr: 'Session expirée : reconnecte-toi.', en: 'Session expired: please log in again.' };

export const UNKNOWN = { status: 404, fr: 'Inconnu.', en: 'Unknown.' };
