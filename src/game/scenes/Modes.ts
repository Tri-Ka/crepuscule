// « Jouer » : choix du mode (le tutoriel en bouton dessous) — Solo (contre l'ordinateur, adversaire au choix), Campagne (deux campagnes : 18 + 12 héros), Défis (30 decks imposés), Multijoueur (inviter un ami ou une partie à code). Quatre grandes cartes illustrées.
import * as Phaser from 'phaser';
import { sfx } from '../audio.ts';
import { account } from '../account.ts';
import { state } from '../state.ts';
import { allBosses, allFoes, isBeaten } from '../campaign.ts';
import { allStories, storyWon } from '../faction-stories.ts';
import { wonCount } from '../challenges.ts';
import { CHALLENGES } from '../../challenges.ts';
import { L } from '../../i18n.ts';
import { playActive } from '../launch.ts';
import { openWelcome } from '../welcome.ts';
import {
    BODY_STYLE,
    button,
    cover,
    fit,
    H,
    HEAD_Y,
    header,
    HOVER,
    hoverScale,
    LAND,
    optionsButtons,
    OY,
    panel,
    ribbonTitle,
    roundButton,
    sparks,
    texOr,
    text,
    W,
} from '../ui.ts';

export class ModeScene extends Phaser.Scene {
    constructor() {
        super('modes');
    }

    create() {
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.55).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.start('menu')).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        header(this, { title: L('Jouer', 'Play') });
        const online = account.online && !!account.pseudo;
        const modes: {
            key: 'solo' | 'campagne' | 'multi' | 'defi';
            img: string;
            title: string;
            sub: string;
            /** phrase courte, pour le téléphone */
            short: string;
            extra?: string;
            off?: boolean;
        }[] = [
            {
                key: 'solo',
                img: 'mode_solo',
                title: L('Solo', 'Solo'),
                sub: L(
                    'Un champ de bataille, un adversaire, et le crépuscule qui tombe. Choisis qui affronter… ou laisse le destin décider.',
                    'One battlefield, one foe, and the falling dusk. Choose who you face… or let fate decide.',
                ),
                short: L(
                    'Un adversaire, un champ de bataille : à toi de jouer.',
                    'One foe, one battlefield: your move.',
                ),
            },
            {
                key: 'campagne',
                img: 'mode_campagne',
                title: L('Campagnes', 'Campaigns'),
                sub: L(
                    'Des royaumes en guerre, des héros égarés, et une ombre qui veille. Pars à l’aventure et découvre ce qui se trame.',
                    'Kingdoms at war, lost heroes, and a watching shadow. Set out on the adventure and uncover what lies beneath.',
                ),
                short: L('Des royaumes en guerre et une ombre qui veille.', 'Kingdoms at war and a watching shadow.'),
                extra: (() => {
                    const chapters = allStories().flatMap((s) => s.chapters);
                    const steps = [...allFoes(), ...allBosses()];
                    const won =
                            chapters.filter((c) => storyWon(c.id)).length + steps.filter((f) => isBeaten(f.id)).length,
                        tot = steps.length + chapters.length,
                        pc = Math.floor((100 * won) / tot);
                    return L(`Progression : ${pc} %`, `Progress: ${pc}%`);
                })(),
            }, // combats de campagne gagnés (héros + boss) ; TODO : ajouter les chapitres des campagnes des factions
            {
                key: 'defi',
                img: 'mode_defi',
                title: L('Défis', 'Challenges'),
                sub: L(
                    'Les vieux maîtres de guerre te mettent à l’épreuve : leurs troupes, leurs règles. Les vainqueurs repartent avec des trésors que nul marchand ne vend.',
                    'The old war masters put you to the test: their troops, their rules. The victors leave with treasures no merchant sells.',
                ),
                short: L(
                    'Les vieux maîtres de guerre te mettent à l’épreuve.',
                    'The old war masters put you to the test.',
                ),
                extra: (() => {
                    const pc = Math.floor((100 * wonCount()) / Math.max(1, CHALLENGES.length));
                    return L(`Progression : ${pc} %`, `Progress: ${pc}%`);
                })(),
            },
            {
                key: 'multi',
                img: 'mode_multi',
                title: L('Multijoueur', 'Multiplayer'),
                sub: online
                    ? L(
                          'Une lettre scellée, un rendez-vous au crépuscule. Défie un ami, et que le meilleur stratège l’emporte.',
                          'A sealed letter, a meeting at dusk. Challenge a friend, and may the best strategist win.',
                      )
                    : L('Connecte-toi pour jouer en ligne.', 'Log in to play online.'),
                short: online
                    ? L('Défie un ami au crépuscule.', 'Challenge a friend at dusk.')
                    : L('Connecte-toi pour jouer en ligne.', 'Log in to play online.'),
                off: !online,
            },
        ];
        const top = LAND ? 200 : 260 + OY * 0.4,
            gap = LAND ? 44 : 34;
        // sous les modes : le tutoriel, en simple bouton (place gardée en bas de l'écran)
        const TUTO_H = LAND ? 100 : 132,
            reserve = TUTO_H + (LAND ? 30 : 40);
        this.tutorialButton(H - (LAND ? 36 : 50) - TUTO_H / 2, TUTO_H);
        modes.forEach((m, i) => {
            const N = modes.length,
                w = LAND ? Math.min(500, (W - 140 - gap * (N - 1)) / N) : W - 120;
            const h = LAND
                ? Math.min(760, H - top - 60 - reserve)
                : Math.min(440, (H - top - 56 - reserve - gap * (N - 1)) / N);
            const x = LAND ? W / 2 + (i - (N - 1) / 2) * (w + gap) : W / 2,
                y = LAND ? top + h / 2 + 20 : top + h / 2 + i * (h + gap);
            const K = 1.4,
                bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
            const items: Phaser.GameObjects.GameObject[] = [bg];
            const tex = texOr(this, m.img, 'fin_coupe');
            const copyStyle = BODY_STYLE;
            if (LAND) {
                const img = this.add.image(0, -h * 0.22, tex);
                img.setScale(Math.min((h * 0.35) / img.height, (w - 76) / img.width));
                const t = ribbonTitle(this, 0, h * 0.045, m.title, w - 54, 42);
                const s = text(this, 0, h * 0.22, m.sub, 28, '#e8dcc0', { ...copyStyle, align: 'center' });
                fit(s, w - 80, h * 0.22, 28, 18);
                items.push(img, t, s);
                if (m.extra) {
                    const e = text(this, 0, h / 2 - 82, m.extra, 30, '#8dff9a');
                    fit(e, w - 60, 44, 30, 16);
                    items.push(e);
                }
            } else {
                const artW = Math.min(w * 0.38, h * 0.9);
                const img = this.add.image(-w / 2 + 34 + artW / 2, 0, tex);
                img.setScale(Math.min((h * 0.72) / img.height, artW / img.width));
                const tx = -w / 2 + 64 + artW,
                    tw = w / 2 - tx - 42;
                const t = ribbonTitle(this, tx, -h * 0.29, m.title, tw, 52);
                t.x += t.width / 2;
                // téléphone : la phrase courte, en grand (la longue y deviendrait illisible)
                const s = text(this, tx, h * 0.045, m.short, 44, '#e8dcc0', copyStyle).setOrigin(0, 0.5);
                fit(s, tw, h * 0.36, 44, 30);
                items.push(img, t, s);
                if (m.extra) {
                    const e = this.add
                        .text(tx, h * 0.33, m.extra, {
                            fontFamily: '"Lilita One", system-ui',
                            fontSize: '42px',
                            color: '#8dff9a',
                            stroke: '#000',
                            strokeThickness: 5,
                        })
                        .setOrigin(0, 0.5);
                    fit(e, tw, 56, 42, 24);
                    items.push(e);
                }
            }
            const c = this.add.container(x, y, items).setSize(w, h).setAlpha(0);
            this.tweens.add({
                targets: c,
                alpha: m.off ? 0.5 : 1,
                y: { from: y + 40, to: y },
                duration: 420,
                delay: 80 + i * 100,
                ease: 'Cubic.out',
            });
            if (m.off) return;
            c.setInteractive({ useHandCursor: true });
            hoverScale(c, { k: HOVER.tile });
            c.on('pointerup', () => {
                sfx('click');
                state.mode = m.key;
                state.campaign = '';
                state.duel = null;
                sparks(this, x, y, 0xffd070, 24, 500);
                // solo et multijoueur : directement avec le deck actif (choix de l'adversaire ou partie en ligne)
                if (m.key === 'solo' || m.key === 'multi') {
                    playActive(this);
                    return;
                }
                // campagne et défis : leurs écrans
                this.cameras.main.fadeOut(240, 5, 6, 10);
                this.time.delayedCall(250, () => this.scene.start(m.key === 'campagne' ? 'campagne' : 'defis'));
            });
        });
    }

    /**
     * Bouton « Tutoriel » (chouette du tutoriel) centré en bas : la visite guidée, puis la partie d'apprentissage.
     *
     * @param y  centre vertical
     * @param h  hauteur du bouton
     */
    private tutorialButton(y: number, h: number) {
        const w = LAND ? 420 : 520;
        const b = button(
            this,
            W / 2,
            y,
            w,
            L('Tutoriel', 'Tutorial'),
            () => openWelcome(this, { onPlay: () => this.scene.start('play', { tuto: true }) }),
            false,
            h,
        ).setDepth(20);
        const k = ['nav_tutoriel', 'i_chronique'].find((t) => this.textures.exists(t));
        if (k) b.add(this.add.image(-w / 2 + 20, -6, k).setDisplaySize(h, h));
    }
}
