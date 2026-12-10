// Retraits des cadres et échelle d'affichage des cadres. Les mesures viennent de frame-inset-data.ts, généré par
// art/prompts/cadres-marges.mjs.
import { FRAME_BODY, FRAME_INSET } from './frame-inset-data.ts';

export { FRAME_BODY, FRAME_INSET };

/**
 * Marge des cadres à la norme (art/prompts/cadres-norme/normaliser.mjs) : image 3:4 dont le corps occupe les 84 % du
 * centre, une marge de 8 % de chaque côté restant aux ornements qui dépassent (cimiers, plumes, cornes…).
 */
export const FRAME_MARGIN = 0.08;

/** Cadres des peuples du jeu, tous à la norme. */
const NORMALIZED = /^cadre_(h|o|sq|el|na|de|fe|sa|pi|dr)_(creature|sort|plateau)(_rare|_leg)?$/;

// Cadres à la norme : agrandis pour que leur corps couvre exactement la carte, les ornements débordant autour.
// Autres cadres (peuples créés dans l'admin) : à la dimension des cadres elfes, d'après le retrait de leur corps.
export const frameScale = (key: string): [number, number] => {
    if (NORMALIZED.test(key)) {
        const k = 1 / (1 - 2 * FRAME_MARGIN);
        return [k, k];
    }
    const [bx, by] = FRAME_BODY[key] ?? [0, 0],
        [ex, ey] = FRAME_BODY[key.replace(/^cadre_[a-z]+_/, 'cadre_el_')] ?? [0, 0];
    return [(1 - 2 * ex) / (1 - 2 * bx), (1 - 2 * ey) / (1 - 2 * by)];
};
