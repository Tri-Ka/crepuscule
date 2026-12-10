import { heroSources, heroUnlocked } from '../faction-stories.ts';
// Choix du héros : portrait, nom, pouvoir. Toucher un héros disponible ouvre le deck.
import * as Phaser from 'phaser';
import { PLAYABLE_HEROES_OF, type Hero } from '../../heroes.ts';
import { FACTION_IDS } from '../../factions.ts';
import { loadLazy } from '../lazy-art.ts';
import { music } from '../audio.ts';
import { FR, pickHero, state } from '../state.ts';
import { L } from '../../i18n.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    FONT_BODY,
    H,
    LAND,
    ribbonTitle,
    roundButton,
    text,
    W,
    header,
    HEAD_Y,
    optionsButtons,
} from '../ui.ts';

/** Fenêtre de chaque cadre de portrait (fractions de l'image : gauche, haut, droite, bas), mesurée sur art/web/cadre_heros_*. */
export const HERO_WIN: Record<string, [number, number, number, number]> = {
    humains: [0.209, 0.298, 0.791, 0.817],
    orcs: [0.216, 0.303, 0.786, 0.808],
    squelettes: [0.205, 0.326, 0.797, 0.796],
    elfes: [0.217, 0.311, 0.781, 0.794],
    nains: [0.214, 0.337, 0.786, 0.788],
    demons: [0.217, 0.366, 0.783, 0.781],
    // nouvelles factions : cadres dessinés (planche cadres-heros-02), fenêtre mesurée sur art/web/cadre_heros_*
    fees: [0.212, 0.289, 0.791, 0.83],
    sauriens: [0.217, 0.298, 0.792, 0.788],
    pirates: [0.188, 0.309, 0.817, 0.825],
    dragons: [0.195, 0.273, 0.814, 0.796],
};

export class HeroScene extends Phaser.Scene {
    constructor() {
        super('heros');
    }
    preload() {
        loadLazy(
            this,
            FACTION_IDS.map((f) => `cadre_heros_${f}`),
        );
    } // téléphone : chargés ici seulement

    create() {
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.62).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.start('factions', { next: 'heros' })).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        music.play('menu');
        const headerBottom = header(this, {
            title: L(`Ton héros · ${FR[state.faction]}`, `Your hero · ${FR[state.faction]}`),
        });
        const intro = text(
            this,
            W / 2,
            headerBottom + (LAND ? 43 : 62),
            L(
                'Le pouvoir du héros s’utilise une fois par tour, en touchant son portrait.',
                'Use your hero power once per turn by tapping their portrait.',
            ),
            LAND ? 28 : 36,
            '#efe8d8',
            { align: 'center', fontFamily: FONT_BODY, fontStyle: '800' },
        );
        fit(intro, W - 140, LAND ? 60 : 100, LAND ? 28 : 36, 24);
        const top = intro.y + intro.displayHeight / 2 + 24;
        const view = { x: 128, y: top, w: W - 256, h: H - top - 26 };
        let choosing = false;
        heroCarousel(
            this,
            view,
            PLAYABLE_HEROES_OF(state.faction),
            (hero) => {
                if (choosing) return;
                choosing = true;
                pickHero(hero.id);
                this.cameras.main.fadeOut(260, 5, 6, 10);
                this.time.delayedCall(280, () => {
                    state.storyReturn = null;
                    this.scene.start('deck');
                });
            },
            undefined,
            { x: 0, y: view.y, w: W, h: view.h },
        );
    }
}

/** Rangée de héros commune au choix libre et à la préparation d'un chapitre. */
export function heroCarousel(
    s: Phaser.Scene,
    view: { x: number; y: number; w: number; h: number },
    heroes: Hero[],
    choose: (hero: Hero) => void,
    isOpponent?: (hero: Hero) => boolean,
    clipRect?: { x: number; y: number; w: number; h: number },
) {
    const list = s.add.container(0, 0);
    // découpe : par défaut la zone de la rangée ; l'écran de choix la découpe à toute la largeur (les héros voisins
    // restent visibles sur les bords et passent sous les flèches, comme les factions)
    const clip = clipView(s, list, clipRect ?? view),
        baseX = list.x;
    const gap = LAND ? 70 : 46,
        inset = LAND ? 18 : 59;
    const w = LAND ? Math.min(540, Math.floor((view.w - 2 * inset - 2 * gap) / 3)) : view.w - 2 * inset;
    const h = Math.min(view.h - 18, LAND ? 720 : 1110);
    const step = w + gap,
        total = heroes.length * step - gap;
    const min = Math.min(0, view.w - total - 2 * inset);
    const left = view.x + (min < 0 ? inset : (view.w - total) / 2),
        top = view.y + (view.h - h) / 2;
    const sc = dragScroll(s, 'x', min, (x) => {
        list.x = baseX + x;
    });
    heroes.forEach((hero, i) => {
        const x = left + w / 2 + i * step,
            locked = !heroUnlocked(hero),
            opponent = isOpponent?.(hero);
        const portrait = framedHero(s, hero, x, top + h * 0.245, Math.min(w * 0.85, h * 0.38));
        const label = locked ? L('Héros verrouillé', 'Locked hero') : hero.name;
        const name = ribbonTitle(s, x, top + h * 0.535, label, w - 24, LAND ? 36 : 50);
        list.add([...portrait, name]);
        if (locked) {
            const face = portrait[0].setTint(0x171820);
            // l'étape de campagne qui l'offre (la première, s'il y en a plusieurs)
            const source = heroSources(hero)[0];
            const tr = (t: { fr: string; en: string }) => L(t.fr, t.en || t.fr);
            const message = source
                ? L(
                      `Bats « ${tr(source.step)} » (campagne ${tr(source.campaign)}) pour débloquer ce héros.`,
                      `Beat “${tr(source.step)}” (${tr(source.campaign)} campaign) to unlock this hero.`,
                  )
                : L('Campagne à venir', 'Campaign coming soon');
            const hint = text(s, x, top + h * 0.745, message, LAND ? 28 : 36, '#efe8d8', {
                fontFamily: FONT_BODY,
                fontStyle: '800',
                align: 'center',
            });
            fit(hint, w - 32, h * 0.22, LAND ? 28 : 36, 22);
            list.add([text(s, face.x, face.y, '?', LAND ? 86 : 116, '#efe8d8'), hint]);
            return;
        }
        if (opponent) {
            for (const image of portrait) {
                image.setAlpha(0.7);
                try {
                    image.enableFilters();
                    image.filters!.internal.addColorMatrix().colorMatrix.grayscale(1);
                } catch {
                    image.setTint(0x828282);
                }
            }
            const notice = text(
                s,
                x,
                top + h * 0.745,
                L('Adversaire dans cette campagne', 'Opponent in this campaign'),
                LAND ? 28 : 36,
                '#d0c3a9',
                { fontFamily: FONT_BODY, fontStyle: '800', align: 'center' },
            );
            fit(notice, w - 32, h * 0.22, LAND ? 28 : 36, 22);
            list.add(notice);
            return;
        }
        const { name: power, cost, text: effect } = hero.power;
        const title = text(s, x, top + h * 0.635, hero.title, LAND ? 26 : 34, '#d0c3a9', {
            fontFamily: FONT_BODY,
            fontStyle: '800',
            align: 'center',
        });
        const powerLabel = text(
            s,
            x,
            top + h * 0.72,
            L(`${power} · ${cost} Lueur`, `${power} · ${cost} Glimmer`),
            LAND ? 31 : 42,
            '#f0c24b',
            { align: 'center' },
        );
        const desc = text(s, x, top + h * 0.81, effect, LAND ? 27 : 36, '#efe8d8', {
            fontFamily: FONT_BODY,
            fontStyle: '800',
            align: 'center',
        });
        fit(title, w - 32, h * 0.075, LAND ? 26 : 34, 20);
        fit(powerLabel, w - 32, h * 0.08, LAND ? 31 : 42, 20);
        fit(desc, w - 32, h * 0.105, LAND ? 27 : 36, 20);
        const select = () => {
            if (!sc.moved()) choose(hero);
        };
        const portraitHit = s.add
            .zone(x, top + h * 0.28, Math.min(w, h * 0.44), h * 0.5)
            .setInteractive({ useHandCursor: true });
        portraitHit.on('pointerup', select);
        const confirm = button(
            s,
            x,
            top + h * 0.937,
            Math.min(w - 64, LAND ? 320 : 520),
            L('Choisir', 'Choose'),
            select,
            true,
            LAND ? 68 : 150,
        );
        list.add([title, powerLabel, desc, portraitHit, confirm]);
    });

    const arrows: Phaser.GameObjects.Container[] = [];
    if (min < 0) {
        const anim = { x: 0 };
        const slide = (dir: number) => {
            s.tweens.killTweensOf(anim);
            anim.x = sc.get();
            const to = Math.max(min, Math.min(0, anim.x - dir * step));
            s.tweens.add({ targets: anim, x: to, duration: 300, ease: 'Cubic.out', onUpdate: () => sc.set(anim.x) });
        };
        const y = top + h * 0.34;
        const prev = roundButton(s, view.x - 48, y, '‹', () => slide(-1), 82).setDepth(47);
        const next = roundButton(s, view.x + view.w + 48, y, '›', () => slide(1), 82).setDepth(47);
        arrows.push(prev, next);
        const updateArrows = () => {
            prev.setAlpha(sc.get() < -4 ? 1 : 0.35);
            next.setAlpha(sc.get() > min + 4 ? 1 : 0.35);
        };
        s.events.on('update', updateArrows);
        prev.once('destroy', () => {
            s.events.off('update', updateArrows);
            s.tweens.killTweensOf(anim);
        });
        updateArrows();
    }
    return {
        arrows,
        destroy: () => {
            sc.destroy();
            clip.destroy();
            list.destroy();
        },
    };
}

/** Portrait du héros dans le cadre ornementé de sa faction (cadre_heros_*), centré en (x, y) ; fw : largeur du cadre.
 *  Sans le cadre (pas encore chargé) : le portrait seul. Sert aussi à la fiche du pouvoir en partie. */
export function framedHero(s: Phaser.Scene, h: Hero, x: number, y: number, fw: number): Phaser.GameObjects.Image[] {
    const key = `cadre_heros_${h.faction}`;
    if (!s.textures.exists(key)) return [s.add.image(x, y, `heros_${h.id}`).setDisplaySize(fw * 0.85, fw * 0.85)];
    const fr = s.add.image(x, y, key);
    fr.setScale(fw / fr.width);
    const fh = fr.displayHeight,
        [l, t, r, b] = HERO_WIN[h.faction] ?? [0.2, 0.3, 0.8, 0.8];
    const wx = x - fw / 2 + ((l + r) / 2) * fw,
        wy = y - fh / 2 + ((t + b) / 2) * fh;
    const side = Math.max((r - l) * fw, (b - t) * fh) * 1.06; // un peu plus grand que la fenêtre : les bords passent sous le cadre
    const p = s.add.image(wx, wy, `heros_${h.id}`).setDisplaySize(side, side);
    return [p, fr];
}
