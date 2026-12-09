// Décor de plateau propre à chaque affrontement (peuple contre peuple), de jour et de nuit.
// Images : art/web/duel_<a>_<b>_<jour|nuit>[_l].webp (art/generer-decors.mjs), le peuple `a` (premier dans
// DUEL_ORDER) à gauche. On les charge en entrant en bataille ; tant qu'elles manquent, le décor commun reste.
import type * as Phaser from 'phaser';
import type { Faction } from '../types.ts';
import { H, LAND, W } from './ui.ts';

/** Ordre des peuples dans les noms de fichiers (le même que dans art/generer-decors.mjs). */
const DUEL_ORDER: Faction[] = [
    'humains',
    'orcs',
    'squelettes',
    'elfes',
    'nains',
    'demons',
    'fees',
    'sauriens',
    'pirates',
    'dragons',
];

/** Version artifact : tout est préchargé et le nombre de fichiers est compté, on garde le décor commun. */
const BUNDLE = !!(globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE;

/**
 * Clés des deux images d'un affrontement, et s'il faut les retourner pour que le peuple du joueur soit à gauche.
 * @param mine peuple du joueur
 * @param foe peuple de l'adversaire
 */
export function duelKeys(mine: Faction, foe: Faction) {
    const flip = DUEL_ORDER.indexOf(mine) > DUEL_ORDER.indexOf(foe);
    const [a, b] = flip ? [foe, mine] : [mine, foe];
    const tail = LAND ? '_l' : '';
    return { day: `duel_${a}_${b}_jour${tail}`, night: `duel_${a}_${b}_nuit${tail}`, flip };
}

/** Pose une texture sur une image de fond et la fait couvrir tout l'écran (comme cover()). */
function fill(img: Phaser.GameObjects.Image, key: string, flip: boolean) {
    img.setTexture(key).setFlipX(flip);
    img.setScale(Math.max(W / img.width, H / img.height));
}

/**
 * Remplace le décor commun par celui de l'affrontement, dès que ses deux images sont chargées.
 * Image absente (pas encore générée) : le décor commun reste, sans erreur.
 */
export function applyDuelDecor(
    s: Phaser.Scene,
    bgDay: Phaser.GameObjects.Image,
    bgNight: Phaser.GameObjects.Image,
    mine: Faction,
    foe: Faction,
) {
    if (BUNDLE) return;
    const { day, night, flip } = duelKeys(mine, foe);
    const apply = () => {
        if (!bgDay.active || !s.textures.exists(day) || !s.textures.exists(night)) return;
        fill(bgDay, day, flip);
        fill(bgNight, night, flip);
    };
    const missing = [day, night].filter((k) => !s.textures.exists(k));
    if (!missing.length) return apply();
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    // au tour suivant : appelé pendant create(), le chargeur de la scène vide sa file juste après (fin du preload)
    s.time.delayedCall(1, () => {
        s.load.setPath('art/');
        for (const k of missing) s.load.image(k, `${k}.webp${v ? `?v=${v}` : ''}`);
        s.load.once('complete', apply);
        s.load.start();
    });
}
