// Fenêtre « Réglages » : une rangée par réglage, libellé à gauche, bouton Oui / Non à droite (or = activé).
// Langue, musique, bruitages, conteur des histoires, plein écran. Ouverte depuis le menu du compte (accueil)
// ou le menu ☰ (téléphone, autres écrans).

import * as Phaser from 'phaser';
import { L, LANG, LANGS } from '../i18n.ts';
import { musicOn, setSound, sfx, soundOn } from './audio.ts';
import { narratorOn, toggleNarrator } from './narration.ts';
import { flagKey } from './flags.ts';
import {
    button,
    FONT_BODY,
    FULLSCREEN_KEY,
    fitLine,
    LAND,
    modal,
    switchLang,
    text,
    WANTS_FULLSCREEN,
    type ModalWin,
} from './ui.ts';
import { reloadAfterSave } from './account.ts';

/** Un bouton d'une rangée : libellé, s'il est le choix actuel (bouton d'or), action, drapeau facultatif. */
type Choice = { label: string; on: boolean; fn: () => void; flag?: string };
/** Une rangée : libellé, ligne d'explication facultative, boutons. */
type Row = { title: string; sub?: string; choices: Choice[] };

/** Hauteur d'une rangée et d'un bouton. */
const RH = LAND ? 130 : 170;
const BH = LAND ? 92 : 132;
/** Largeur d'un bouton, écart entre deux boutons. */
const BW = LAND ? 230 : 300;
const GAP = 20;

/**
 * Ouvre la fenêtre des réglages. Chaque changement s'applique aussitôt ; la fenêtre se redessine à l'identique
 * (sans animation) pour montrer le nouvel état.
 */
export function openSettings(s: Phaser.Scene) {
    let win: ModalWin | null = null;
    const draw = (animate: boolean) => {
        win?.close(true);
        win = build(s, animate, () => draw(false));
    };
    draw(true);
}

/** Construit la fenêtre ; `redraw` la refait après un changement. */
function build(s: Phaser.Scene, animate: boolean, redraw: () => void): ModalWin {
    const list = rows(s, redraw);
    const m = modal(s, {
        w: LAND ? 1100 : 980,
        h: Math.min(s.scale.height - 80, list.length * RH + (LAND ? 300 : 360)),
        depth: 70,
        title: L('Réglages', 'Settings'),
        animate,
    });
    const { x, w } = m.body;
    const left = x + 30,
        right = x + w - 30;
    // écran bas : les rangées (et leurs boutons) se resserrent pour tenir au-dessus du bouton Fermer
    const rh = Math.min(RH, m.body.h / list.length),
        bh = Math.min(BH, rh * 0.74);
    list.forEach((r, i) => {
        const cy = m.body.y + rh / 2 + i * rh;
        if (i) m.add(s.add.rectangle(x + w / 2, cy - rh / 2, w - 40, 3, 0x3a3020));
        const room = right - left - r.choices.length * (BW + GAP);
        const t = text(s, left, cy - (r.sub ? rh * 0.14 : 0), r.title, LAND ? 36 : 42, '#f3ead8', {
            stroke: '#000',
            strokeThickness: 6,
        }).setOrigin(0, 0.5);
        fitLine(t, room, LAND ? 36 : 42, 18);
        m.add(t);
        if (r.sub) {
            const st = text(s, left, cy + rh * 0.2, r.sub, LAND ? 22 : 26, '#9a927f', {
                fontFamily: FONT_BODY,
            }).setOrigin(0, 0.5);
            fitLine(st, room, LAND ? 22 : 26, 12);
            m.add(st);
        }
        r.choices.forEach((c, k) => {
            const bx = right - BW / 2 - (r.choices.length - 1 - k) * (BW + GAP);
            const b = button(s, bx, cy, BW, c.label, () => (c.on ? undefined : c.fn()), c.on, bh);
            if (c.flag) {
                // drapeau à gauche du libellé, dans le bouton
                b.add(s.add.image(-BW / 2 + 48, -2, c.flag).setDisplaySize(bh * 0.48, bh * 0.48));
                (b.list[2] as Phaser.GameObjects.Text).setX(20);
            }
            m.add(b);
        });
    });
    return m;
}

/** Rangée Oui / Non : `set(true|false)` applique le réglage, puis la fenêtre est redessinée. */
function yesNo(
    title: string,
    sub: string | undefined,
    on: boolean,
    set: (v: boolean) => void,
    redraw: () => void,
): Row {
    const pick = (v: boolean) => () => {
        set(v);
        sfx('click');
        redraw();
    };
    return {
        title,
        sub,
        choices: [
            { label: L('Oui', 'Yes'), on, fn: pick(true) },
            { label: L('Non', 'No'), on: !on, fn: pick(false) },
        ],
    };
}

/** Les rangées de la fenêtre, d'après les réglages actuels. */
function rows(s: Phaser.Scene, redraw: () => void): Row[] {
    const out: Row[] = [];
    // la langue recharge la page : pas pendant une partie sur ordinateur (comme le bouton drapeau)
    if (!(LAND && s.scene.key === 'play'))
        out.push({
            title: L('Langue', 'Language'),
            choices: LANGS.map((l) => ({
                label: l.name,
                on: l.id === LANG,
                flag: flagKey(s, l.id),
                fn: () => switchLang(s, l.id),
            })),
        });
    out.push(
        yesNo(L('Musique', 'Music'), undefined, musicOn(), (v) => setSound(soundOn(), v), redraw),
        yesNo(L('Bruitages', 'Sound effects'), undefined, soundOn(), (v) => setSound(v, musicOn()), redraw),
        yesNo(
            L('Conteur', 'Narrator'),
            L('La voix qui lit les histoires', 'The voice that reads the stories'),
            narratorOn(),
            (v) => {
                if (v !== narratorOn()) toggleNarrator();
            },
            redraw,
        ),
    );
    // plein écran : la mise en page dépend de la forme de l'écran, choisie au chargement. On enregistre le choix et
    // on recharge (partie sauvegardée) : la page se refait pour l'écran entier et y passe au premier toucher.
    if (document.fullscreenEnabled)
        out.push(
            yesNo(
                L('Plein écran', 'Full screen'),
                L('Cache les barres du navigateur', 'Hides the browser bars'),
                WANTS_FULLSCREEN,
                (v) => {
                    try {
                        if (v) localStorage.setItem(FULLSCREEN_KEY, '1');
                        else localStorage.removeItem(FULLSCREEN_KEY);
                    } catch {
                        return;
                    }
                    if (!v && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
                    reloadAfterSave();
                },
                () => undefined,
            ),
        );
    return out;
}
