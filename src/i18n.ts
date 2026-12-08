// Langue du jeu : français (langue d'origine du code) ou anglais.
// Choisie au chargement de la page : préférence enregistrée, sinon langue du navigateur. Changer de langue
// recharge la page (les textes des cartes sont calculés une seule fois, à l'import des modules).
// Côté Node (serveur, simulations) : toujours le français.
//
// Usage : L('Jouer', 'Play') — le texte français et sa traduction côte à côte dans le code.

export type Lang = 'fr' | 'en';
export const LANGS: { id: Lang; name: string }[] = [
    { id: 'fr', name: 'Français' },
    { id: 'en', name: 'English' },
];

const KEY = 'crep-lang';

/** Langue du jeu : celle choisie par le joueur (drapeaux), sinon le français, quelle que soit la langue du navigateur. */
function detect(): Lang {
    try {
        const saved = localStorage.getItem(KEY);
        if (saved === 'fr' || saved === 'en') return saved;
    } catch {
        /* Node ou stockage bloqué */
    }
    return 'fr';
}

export const LANG: Lang = typeof window === 'undefined' ? 'fr' : detect();
export const EN = LANG === 'en';

/** Texte selon la langue : le français, puis l'anglais. */
export const L = <T>(fr: T, en: T): T => (EN ? en : fr);

/** Pluriel simple : `${n} ${P(n, 'carte', 'cartes', 'card', 'cards')}`. */
export const P = (n: number, fr1: string, frN: string, en1: string, enN: string) =>
    EN ? (n === 1 ? en1 : enN) : n > 1 ? frN : fr1;

/** Change la langue et recharge la page. */
export function setLang(l: Lang) {
    if (l === LANG) return;
    try {
        localStorage.setItem(KEY, l);
    } catch {
        /* ignoré */
    }
    location.reload();
}
