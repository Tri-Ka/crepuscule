// « Jouer » : choix du mode — Solo (contre l'ordinateur, adversaire au choix), Campagne (deux campagnes : 18 + 12 héros), Défis (30 decks imposés), Multijoueur (inviter un ami ou une partie à code). Quatre grandes cartes illustrées.
import * as Phaser from 'phaser';
import { sfx } from '../audio.ts';
import { account } from '../account.ts';
import { state } from '../state.ts';
import { beatenCount, bossOf, FOES, FOES2, isBeaten } from '../campaign.ts';
import { allStories, storyWon } from '../faction-stories.ts';
import { wonCount } from '../challenges.ts';
import { CHALLENGES } from '../../challenges.ts';
import { L } from '../../i18n.ts';
import {
    cover,
    fit,
    FONT_BODY,
    H,
    header,
    HEAD_Y,
    LAND,
    OY,
    optionsButtons,
    panel,
    ribbonTitle,
    roundButton,
    sparks,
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
            },
            {
                key: 'campagne',
                img: 'mode_campagne',
                title: L('Campagnes', 'Campaigns'),
                sub: L(
                    'Des royaumes en guerre, des héros égarés, et une ombre qui veille. Pars à l’aventure et découvre ce qui se trame.',
                    'Kingdoms at war, lost heroes, and a watching shadow. Set out on the adventure and uncover what lies beneath.',
                ),
                extra: (() => {
                    const chapters = allStories().flatMap((s) => s.chapters);
                    const won =
                            chapters.filter((c) => storyWon(c.id)).length +
                            beatenCount(1) +
                            beatenCount(2) +
                            [1, 2].filter((c) => isBeaten(bossOf(c as 1 | 2).id)).length,
                        tot = FOES.length + FOES2.length + 2 + chapters.length,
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
                off: !online,
            },
        ];
        const top = LAND ? 200 : 260 + OY * 0.4,
            gap = LAND ? 44 : 34;
        modes.forEach((m, i) => {
            const N = modes.length,
                w = LAND ? Math.min(500, (W - 140 - gap * (N - 1)) / N) : W - 120;
            const h = LAND ? Math.min(760, H - top - 60) : Math.min(440, (H - top - 56 - gap * (N - 1)) / N);
            const x = LAND ? W / 2 + (i - (N - 1) / 2) * (w + gap) : W / 2,
                y = LAND ? top + h / 2 + 20 : top + h / 2 + i * (h + gap);
            const K = 1.4,
                bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
            const items: Phaser.GameObjects.GameObject[] = [bg];
            const tex = this.textures.exists(m.img) ? m.img : 'fin_coupe';
            const copyStyle = { fontFamily: FONT_BODY, fontStyle: '800' };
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
                const t = ribbonTitle(this, tx, -h * 0.29, m.title, tw, 42);
                t.x += t.width / 2;
                const s = text(this, tx, h * 0.045, m.sub, 34, '#e8dcc0', copyStyle).setOrigin(0, 0.5);
                fit(s, tw, h * 0.34, 34, 22);
                items.push(img, t, s);
                if (m.extra) {
                    const e = this.add
                        .text(tx, h * 0.33, m.extra, {
                            fontFamily: '"Lilita One", system-ui',
                            fontSize: '36px',
                            color: '#8dff9a',
                            stroke: '#000',
                            strokeThickness: 5,
                        })
                        .setOrigin(0, 0.5);
                    fit(e, tw, 50, 36, 18);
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
            c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.03, duration: 100 }));
            c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
            c.on('pointerup', () => {
                sfx('click');
                state.mode = m.key;
                state.campaign = '';
                state.duel = null;
                sparks(this, x, y, 0xffd070, 24, 500);
                this.cameras.main.fadeOut(240, 5, 6, 10);
                this.time.delayedCall(250, () =>
                    this.scene.start(m.key === 'campagne' ? 'campagne' : m.key === 'defi' ? 'defis' : 'factions', {
                        next: 'heros',
                    }),
                );
            });
        });
    }
}
