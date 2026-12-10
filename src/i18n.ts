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

/**
 * Textes corrigés depuis l'espace admin, posés par le serveur avant le code du jeu (script api/texts) :
 * « français d'origine \u0000 anglais d'origine » → [français, anglais] corrigés. Un texte changé dans le code n'a
 * plus la même clé : la correction ne s'applique plus et le texte du code reprend le dessus (nouvelle version).
 */
const PATCHED = (globalThis as { CREP_TEXTS?: Record<string, [string, string]> }).CREP_TEXTS;

/** Clé d'un texte dans la table des corrections. */
export const textKey = (fr: string, en: string): string => `${fr}\u0000${en}`;

/**
 * Paires d'origine des textes déjà affichés : texte choisi → [français, anglais]. Sert à l'admin pour retrouver les
 * deux langues d'une donnée du code (nom d'un héros…) à partir du texte calculé une seule fois à l'import.
 */
const ORIGIN = new Map<string, [string, string]>();

/** Les deux langues d'un texte rendu par L() (sinon le texte lui-même dans les deux langues). */
export const pairOf = (text: string): { fr: string; en: string } => {
    const [fr, en] = ORIGIN.get(text) ?? [text, text];
    return { fr, en };
};

/** Texte selon la langue : le français, puis l'anglais (ou leur correction faite dans l'admin). */
export const L = <T>(fr: T, en: T): T => {
    if (typeof fr === 'string' && typeof en === 'string') ORIGIN.set((EN ? en : fr) as string, [fr, en]);
    if (PATCHED && typeof fr === 'string' && typeof en === 'string') {
        const patch = PATCHED[textKey(fr, en)];
        if (patch) {
            return (EN ? patch[1] : patch[0]) as T;
        }
    }

    return EN ? en : fr;
};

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
