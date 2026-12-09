// Nom de fichier d'un passage narré : une empreinte du texte affiché.
// Le même calcul sert à fabriquer les fichiers (outils/narration-textes.mjs) et à les retrouver en jeu
// (src/game/narration.ts) : aucune liste d'identifiants à tenir à jour. Si un texte change, son ancien
// enregistrement n'est simplement plus trouvé, et le passage s'affiche sans voix jusqu'à la prochaine génération.

/**
 * Empreinte FNV-1a 32 bits d'un texte, en hexadécimal sur 8 caractères.
 * @param text Le texte exact du passage, dans la langue affichée.
 * @returns La clé du fichier audio, ex. « 3fa91c02 ».
 */
export function narrationKey(text: string): string {
    let h = 0x811c9dc5;

    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }

    return h.toString(16).padStart(8, '0');
}

/**
 * Découpe un passage en phrases (après . ! ou ?, suivis d'une espace). Sert aux textes à nombre variable :
 * chaque phrase a son propre enregistrement, joués à la suite. « … » ne coupe pas (pause dans la phrase).
 * @param text Le passage affiché.
 */
export function sentences(text: string): string[] {
    return text
        .split(/(?<=[.!?])\s+/)
        .map((t) => t.trim())
        .filter(Boolean);
}
