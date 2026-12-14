// Solo : choix de l'adversaire avant la partie — au hasard, ou une faction et l'un de ses héros.
// Fenêtre du jeu (modal() de ui.ts, comme toutes les fenêtres) : un rang par faction, ses héros en médaillons.
import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { FACTIONS } from '../factions.ts';
import { PLAYABLE_HEROES_OF } from '../heroes.ts';
import { heroAvatar } from './avatar.ts';
import { heroUnlocked } from './faction-stories.ts';
import { sfx } from './audio.ts';
import { button, fit, hoverScale, HOVER, LAND, modal, type ModalWin, text, W } from './ui.ts';

/** Hauteur d'un rang de faction (nom au-dessus, médaillons et noms des héros dessous). */
const ROW_H = LAND ? 230 : 300;

/** Diamètre des médaillons de héros. */
const AVATAR = LAND ? 120 : 150;

/**
 * Ouvre le choix de l'adversaire.
 *
 * @param scene  scène où poser la fenêtre
 * @param pick   héros adverse choisi, ou null pour « au hasard »
 */
export function chooseOpponent(scene: Phaser.Scene, pick: (hero: string | null) => void) {
    const headH = LAND ? 130 : 170;
    const m = modal(scene, {
        w: LAND ? 1100 : W,
        h: LAND ? 960 : 1700,
        title: L('Ton adversaire', 'Your opponent'),
        headerH: headH,
        scroll: true,
    });
    const choose = (hero: string | null) => {
        if (m.moved()) return;
        sfx('click');
        m.close();
        pick(hero);
    };

    // en tête : « Adversaire au hasard », hors du corps qui défile
    const rand = button(
        scene,
        m.cx,
        m.headY + headH / 2 - 10,
        Math.min(620, m.body.w),
        L('Adversaire au hasard', 'Random opponent'),
        () => choose(null),
        true,
        LAND ? 100 : 130,
    );
    m.track(rand.setDepth(m.depth + 4));

    // un rang par faction
    let y = m.body.y + m.pad;
    for (const f of FACTIONS) {
        const heroes = PLAYABLE_HEROES_OF(f.id).filter(heroUnlocked);
        if (!heroes.length) continue;
        factionRow(scene, m, f, heroes, y, choose);
        y += ROW_H;
    }
    m.setScroll(y);
}

/**
 * Un rang de faction : son nom (couleur et police de la faction), puis ses héros côte à côte.
 *
 * @param y       haut du rang (coordonnées du contenu)
 * @param choose  appelé avec l'identifiant du héros touché
 */
function factionRow(
    scene: Phaser.Scene,
    m: ModalWin,
    f: (typeof FACTIONS)[number],
    heroes: { id: string; name: string }[],
    y: number,
    choose: (hero: string) => void,
) {
    // centre de la zone utile (la barre de défilement est à droite du corps : m.cx serait décalé)
    const mid = m.body.x + m.body.w / 2;
    const name = text(scene, mid, y + 28, f.name, LAND ? 42 : 54, f.color, {
        fontFamily: `"${f.font}", "Lilita One", system-ui`,
        stroke: '#0b0d14',
        strokeThickness: 7,
    });
    fit(name, m.body.w - 40, 64, LAND ? 42 : 54, 24);
    m.add(name);

    const cellW = Math.min(LAND ? 260 : 320, m.body.w / heroes.length);
    const x0 = mid - (cellW * (heroes.length - 1)) / 2;
    heroes.forEach((h, i) => {
        const x = x0 + i * cellW;
        const cy = y + 76 + AVATAR / 2;
        const av = heroAvatar(scene, h.id, x, cy, AVATAR);
        const label = text(scene, x, cy + AVATAR / 2 + 26, h.name, LAND ? 26 : 32, '#f3ead8', {
            stroke: '#0b0d14',
            strokeThickness: 6,
            align: 'center',
        });
        fit(label, cellW - 16, 70, LAND ? 26 : 32, 16);
        av.setInteractive({ useHandCursor: true });
        hoverScale(av, { k: HOVER.icon, base: av.scale });
        av.on('pointerup', () => choose(h.id));
        m.add(av, label);
    });
}
