// Deck actif sur l'accueil (façon « deck de combat » de Clash Royale) : le héros en grand médaillon, son nom sur un
// ruban, le peuple et le nom du deck dessous. Toucher la vitrine ouvre « Mes decks ».
import type * as Phaser from 'phaser';
import { L } from '../i18n.ts';
import { sfx } from './audio.ts';
import { heroAvatar } from './avatar.ts';
import { deckName, FR, state } from './state.ts';
import { HERO_BY_ID } from '../heroes.ts';
import { fit, HOVER, hoverScale, ribbonTitle, softShadow, text } from './ui.ts';

/** Taille de la vitrine à l'échelle 1 (le menu la met à l'échelle de l'écran). */
export const SHOWCASE_W = 560;
export const SHOWCASE_H = 340;

/** Diamètre du médaillon du héros, sa position, celle du ruban (sous le médaillon, qu'il chevauche un peu) et de la ligne du deck. */
const AVATAR = 230,
    AVATAR_Y = -30,
    RIBBON_Y = 100,
    DECK_Y = 160;

/**
 * Vitrine du deck actif (le deck doit déjà être chargé dans `state`, voir loadActive).
 *
 * @param s         scène
 * @param x         centre
 * @param y         centre
 * @param scale     échelle de la vitrine
 * @param playable  le deck est-il jouable ? (sinon le ruban le signale)
 * @param onOpen    toucher la vitrine : ouvrir « Mes decks »
 */
export function deckShowcase(
    s: Phaser.Scene,
    x: number,
    y: number,
    scale: number,
    playable: boolean,
    onOpen: () => void,
): Phaser.GameObjects.Container {
    const root = s.add.container(x, y).setScale(scale);

    // héros : grand médaillon rond sur son ombre, qui respire doucement
    const hero = s.add.container(0, AVATAR_Y, [
        softShadow(s, 0, 12, AVATAR * 0.9, AVATAR * 0.9, AVATAR * 0.45).setAlpha(0.8),
        heroAvatar(s, state.hero, 0, 0, AVATAR),
    ]);
    s.tweens.add({ targets: hero, y: AVATAR_Y - 6, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // ruban : nom du héros ; dessous, peuple et nom du deck (ou l'alerte s'il est incomplet)
    const heroName = HERO_BY_ID[state.hero]?.name ?? '';
    const deckLine = playable
        ? `${FR[state.faction]} · ${deckName()}`
        : `${deckName()} · ${L('incomplet', 'incomplete')}`;
    const sub = text(s, 0, DECK_Y, deckLine, 28, playable ? '#f3ead8' : '#ff8a6a', {
        stroke: '#0b0d14',
        strokeThickness: 6,
    });
    fit(sub, SHOWCASE_W, 40, 28, 16);
    root.add([hero, ribbonTitle(s, 0, RIBBON_Y, heroName, SHOWCASE_W, 34), sub]);

    // toute la vitrine se touche ; elle grossit un peu au survol
    root.setSize(SHOWCASE_W, SHOWCASE_H).setInteractive({ useHandCursor: true });
    hoverScale(root, { k: HOVER.tile, base: scale });
    root.on('pointerup', () => {
        sfx('click');
        onOpen();
    });
    return root;
}
