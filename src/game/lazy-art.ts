// Téléphone : mémoire graphique. Une image affichée est décompressée en pixels bruts (le WebP n'allège que le
// téléchargement) : charger tous les décors au démarrage dépassait 800 Mo et faisait ramer tous les écrans.
//   - les images propres à un écran (cartes du royaume, pages de faction, émotes…) ne sont plus chargées au démarrage :
//     chaque écran les charge dans son preload() (déjà en cache, c'est rapide) ;
//   - en entrant en bataille, on libère ces images et les illustrations de cartes absentes de la partie (elles reviennent
//     à la demande : art-loader pour les cartes, preload() des écrans pour le reste).
// Ordinateur (LAND) : les décors restent chargés, mais les illustrations de cartes absentes de la partie sont aussi
// libérées en entrant en bataille (toutes chargées, elles pesaient 2 Go de mémoire graphique et faisaient ramer).
// Version artifact : rien ne change, tout reste chargé.
import { hasArt } from './art-missing.ts';
import type * as Phaser from 'phaser';
import { CARD_BY_ID } from '../cards/index.ts';
import { LAND } from './ui.ts';
import { visualFile, visualsState } from '../visuals.ts';

const BUNDLE = !!(globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE;
/** Chargement à la demande actif (téléphone, hors artifact). */
export const LAZY_ON = !LAND && !BUNDLE;
/** Images d'écran chargées à la demande sur téléphone. */
export const LAZY = /^(carte_|faction_|emote_|couv_camp|fond_campagne|fond_eclipse|fond_profil|cadre_heros_)/;

/** À appeler dans le preload() d'un écran : met en file les images manquantes (émotes : version réduite m/). */
export function loadLazy(s: Phaser.Scene, keys: string[]) {
    if (!LAZY_ON) return;
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    s.load.setPath('art/');
    for (const k of keys)
        if (s.textures.exists(k)) continue;
        // image remplacée dans l'admin (carte du peuple, cadre du héros…) : la version envoyée
        else if (visualsState()[k]) s.load.image(k, visualFile(k));
        else if (hasArt(k)) s.load.image(k, `${k.startsWith('emote_') ? 'm/' : ''}${k}.webp${v ? `?v=${v}` : ''}`);
}

/** Entrée en bataille : libère les images des autres écrans et les cartes qui ne sont pas dans la partie. */
export function freeForBattle(s: Phaser.Scene, keepCards: Set<string>) {
    if (BUNDLE) return;
    for (const key of Object.keys(s.textures.list)) {
        const decor = LAZY_ON && (key === 'chargement' || (LAZY.test(key) && !key.startsWith('emote_')));
        if (decor || (CARD_BY_ID[key] && !keepCards.has(key))) s.textures.remove(key);
    }
}
