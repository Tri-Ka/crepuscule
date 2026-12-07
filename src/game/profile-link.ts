// Ouvrir le profil d'un joueur depuis une fenêtre HTML (Classement, liste d'amis) : main.ts branche ici l'ouverture
// de la scène « profil » (pas pendant une partie).
let opener: ((pseudo: string) => void) | null = null;
export const setProfileOpener = (f: (pseudo: string) => void) => {
    opener = f;
};
export const openPlayerProfile = (pseudo: string) => opener?.(pseudo);
