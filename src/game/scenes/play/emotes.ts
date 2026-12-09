// Émotes et répliques : bulles au-dessus des héros, menu d'autocollants, phrases de début et de fin.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { heroOf } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { sfx } from '../../audio.ts';
import { call } from '../../account.ts';
import { type Line } from '../../campaign.ts';
import { dialogue } from '../../dialogue.ts';
import { BARKS } from '../../hero-barks.ts';
import { fit, FONT_BODY, H, LAND, roundButton, text, W } from '../../ui.ts';
import { PlayScene } from '../Play.ts';
import { type Side, D } from './shared.ts';

export const emotesMethods = {
    /** Émotes reçues : à la première synchro on ne rejoue pas les anciennes ; ensuite, celles de l'adversaire s'affichent. */
    takeEmotes(this: PlayScene, list: { seat: number; id: string; n: number }[]) {
        const top = list.reduce((m, e) => Math.max(m, e.n), 0);
        if (this.emoteSeen < 0) {
            this.emoteSeen = top;
            return;
        }
        for (const e of list)
            if (e.n > this.emoteSeen && e.seat !== this.me && !this.emoteMute) this.showEmote(e.seat as Side, e.id);
        this.emoteSeen = Math.max(this.emoteSeen, top);
    },

    /** Bulle au-dessus (ou à côté) du portrait du héros, 2,6 s. */
    showEmote(this: PlayScene, side: Side, id: string) {
        const em = PlayScene.EMOTES.find((x) => x.id === id),
            a = this.avatarAt[side];
        if (!em || !a) return;
        this.emoteBubble[side]?.destroy();
        const mine = side === this.me;
        const key = `emote_${heroOf(this.g.players[side]).faction}_${id}`; // émotes de la faction du joueur
        if (this.textures.exists(key)) {
            // autocollant illustré (la chouette), avec son petit mot dessous
            const S = LAND ? 190 : 220;
            const im = this.add.image(0, 0, key);
            im.setScale(S / Math.max(im.width, im.height));
            const t = this.add
                .text(0, S / 2 + 6, em.text, {
                    fontFamily: FONT_BODY,
                    fontStyle: '900',
                    fontSize: '28px',
                    color: '#fff3d6',
                    stroke: '#0b0d14',
                    strokeThickness: 6,
                })
                .setOrigin(0.5, 0);
            fit(t, S + 60, 40, 28, 16);
            t.setWordWrapWidth(null as unknown as number);
            const x = LAND ? a.x + (mine ? -1 : 1) * 0 : a.x + a.r + 40 + S / 2,
                y = LAND ? (mine ? a.y - a.r - S / 2 - 50 : a.y + a.r + S / 2 + 20) : a.y - 20;
            const c = this.add.container(x, y, [im, t]).setDepth(1300).setScale(0.2).setAlpha(0);
            this.emoteBubble[side] = c;
            sfx('click');
            this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
            this.tweens.add({
                targets: c,
                alpha: 0,
                scale: 0.8,
                delay: 2800,
                duration: 300,
                onComplete: () => {
                    if (this.emoteBubble[side] === c) this.emoteBubble[side] = null;
                    c.destroy();
                },
            });
            return;
        }
        this.sayBubble(side, em.text);
    },

    /** Bulle de parole au portrait d'un héros (émotes) ; `long` : jusqu'à deux lignes, plus longtemps à l'écran. */
    sayBubble(this: PlayScene, side: Side, str: string, long = false) {
        const a = this.avatarAt[side];
        if (!a) return;
        this.emoteBubble[side]?.destroy();
        const mine = side === this.me;
        const t = this.add
            .text(0, 0, str, {
                fontFamily: FONT_BODY,
                fontStyle: '900',
                fontSize: long ? '30px' : '34px',
                color: '#2a1a04',
                align: 'center',
                ...(long ? { wordWrap: { width: LAND ? 470 : 430 } } : {}),
            })
            .setOrigin(0.5);
        if (long) fit(t, LAND ? 470 : 430, 84, 30, 18);
        else {
            fit(t, 300, 50, 34, 18);
            t.setWordWrapWidth(null as unknown as number);
        }
        const bw = t.displayWidth + 48,
            bh = Math.max(74, t.displayHeight + 30);
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.3).fillRoundedRect(-bw / 2 + 3, -bh / 2 + 5, bw, bh, 24);
        g.fillStyle(0xfff3d6, 1)
            .fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 24)
            .lineStyle(4, 0x6b4708, 1)
            .strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 24);
        // pointe vers le portrait (ordinateur : bulle au-dessus pour moi, au-dessous pour l'adversaire ; téléphone : à droite)
        const tipDown = LAND ? mine : false;
        if (LAND) {
            const y0 = tipDown ? bh / 2 - 2 : -bh / 2 + 2,
                y1 = tipDown ? bh / 2 + 20 : -bh / 2 - 20;
            g.fillStyle(0xfff3d6, 1).fillTriangle(-14, y0, 14, y0, 0, y1);
        } else g.fillStyle(0xfff3d6, 1).fillTriangle(-bw / 2 + 2, -12, -bw / 2 + 2, 12, -bw / 2 - 20, 0);
        const x = LAND ? Math.min(W - bw / 2 - 16, Math.max(bw / 2 + 16, a.x)) : a.x + a.r + 30 + bw / 2,
            y = LAND ? (mine ? a.y - a.r - 23 - bh / 2 : a.y + a.r + 23 + bh / 2) : a.y;
        const c = this.add.container(x, y, [g, t]).setDepth(1300).setScale(0.4).setAlpha(0);
        this.emoteBubble[side] = c;
        sfx('click');
        this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
        this.tweens.add({
            targets: c,
            alpha: 0,
            delay: long ? 3400 : 2600,
            duration: 300,
            onComplete: () => {
                if (this.emoteBubble[side] === c) this.emoteBubble[side] = null;
                c.destroy();
            },
        });
    },

    /** Combat standard (ni tutoriel, ni campagne, ni histoire) : court échange dans la boîte de dialogue des campagnes,
     *  chaque héros dit une de ses répliques (tirée au hasard) l'un après l'autre ; un toucher passe à la suivante.
     *  Avant : celui qui parle le premier est tiré au sort ; après : le vaincu d'abord, le vainqueur a le dernier mot. */
    barkLines(this: PlayScene, when: 'start' | 'end'): Line[] {
        if (this.tuto || this.start.campaign) return [];
        const g = this.g;
        if (when === 'end' && (g.winner === null || g.winner === 'draw')) return [];
        const first = (when === 'end' ? 1 - (g.winner as Side) : Math.random() < 0.5 ? 0 : 1) as Side;
        const out: Line[] = [];
        for (const side of [first, (1 - first) as Side]) {
            const id = heroOf(g.players[side]).id,
                b = BARKS[id];
            const list = !b ? [] : when === 'start' ? b.start : g.winner === side ? b.win : b.lose;
            if (list.length)
                out.push({ who: id, me: side === this.me, text: list[Math.floor(Math.random() * list.length)] });
        }
        return out;
    },

    /** Bouton « bulle » (parties en ligne) : ouvre le choix des émotes. */
    emoteButton(this: PlayScene) {
        // en badge sur le portrait de son héros, en haut à droite (danger en haut à gauche, coût du pouvoir en bas)
        const a = this.avatarAt[this.me];
        const x = a.x + a.r * 0.82,
            y = a.y - a.r * 0.78;
        const b = roundButton(this, x, y, '', () => this.toggleEmoteMenu(x, y))
            .setDepth(D.bar + 6)
            .setScale(LAND ? 0.5 : 0.62);
        const g = this.add.graphics(); // bulle dessinée (pas d'emoji : police de secours sur téléphone)
        // contour sombre épais (comme les autres icônes des boutons ronds), puis la bulle claire
        const o = 5;
        g.fillStyle(0x0b0d14, 1)
            .fillRoundedRect(-30 - o, -26 - o, 60 + 2 * o, 40 + 2 * o, 14 + o)
            .fillTriangle(-14 - o * 1.4, 10, 4 + o * 1.6, 10, -20 - o * 0.6, 30 + o * 1.6);
        g.fillStyle(0xf3ead8, 1).fillRoundedRect(-30, -26, 60, 40, 14).fillTriangle(-14, 12, 4, 12, -20, 30);
        g.fillStyle(0x3b2604, 1).fillCircle(-14, -6, 5).fillCircle(0, -6, 5).fillCircle(14, -6, 5);
        b.add(g);
    },

    toggleEmoteMenu(this: PlayScene, bx: number, by: number) {
        if (this.emoteMenu.length) {
            this.emoteMenu.forEach((o) => o.destroy());
            this.emoteMenu = [];
            return;
        }
        const mf = heroOf(this.g.players[this.me]).faction;
        const art = PlayScene.EMOTES.every((e) => this.textures.exists(`emote_${mf}_${e.id}`));
        if (art) {
            this.emoteStickerMenu(bx, by);
            return;
        }
        const cols = 2,
            BW = 260,
            BH = 78,
            GAP = 14,
            rows = Math.ceil(PlayScene.EMOTES.length / cols);
        const pw = cols * BW + (cols + 1) * GAP,
            ph = (rows + 1) * BH + (rows + 2) * GAP;
        const px = Phaser.Math.Clamp(bx, pw / 2 + 16, W - pw / 2 - 16),
            py = by - 70 - ph / 2; // s'ouvre au-dessus du bouton
        const close = () => {
            this.emoteMenu.forEach((o) => o.destroy());
            this.emoteMenu = [];
        };
        const shield = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1349).setInteractive();
        shield.on('pointerup', close);
        const bg = this.add.graphics().setDepth(1350);
        bg.fillStyle(0x161b27, 0.97)
            .fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 22)
            .lineStyle(4, 0xf0c24b, 1)
            .strokeRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 22);
        const items: Phaser.GameObjects.GameObject[] = [shield, bg];
        const chip = (cx: number, cy: number, w: number, label: string, color: number, fn: () => void) => {
            const g = this.add.graphics();
            g.fillStyle(color, 1)
                .fillRoundedRect(-w / 2, -BH / 2, w, BH, 18)
                .lineStyle(3, 0x6b4708, 1)
                .strokeRoundedRect(-w / 2, -BH / 2, w, BH, 18);
            const t = this.add
                .text(0, 0, label, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#2a1a04' })
                .setOrigin(0.5);
            fit(t, w - 24, BH - 14, 30, 14);
            const c = this.add
                .container(cx, cy, [g, t])
                .setSize(w, BH)
                .setDepth(1351)
                .setInteractive({ useHandCursor: true });
            c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.05, duration: 90 }));
            c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 90 }));
            c.on('pointerup', fn);
            items.push(c);
        };
        PlayScene.EMOTES.forEach((em, i) => {
            const r = Math.floor(i / cols),
                k = i % cols;
            chip(
                px - pw / 2 + GAP + BW / 2 + k * (BW + GAP),
                py - ph / 2 + GAP + BH / 2 + r * (BH + GAP),
                BW,
                em.text,
                0xf0c24b,
                () => {
                    close();
                    this.sendEmote(em.id);
                },
            );
        });
        chip(
            px,
            py + ph / 2 - GAP - BH / 2,
            pw - 2 * GAP,
            this.emoteMute
                ? L('Afficher ses émotes', 'Show their emotes')
                : L('Masquer ses émotes', 'Hide their emotes'),
            0x8a8270,
            () => {
                this.emoteMute = !this.emoteMute;
                close();
            },
        );
        this.emoteMenu = items;
    },

    /** Choix des émotes illustrées : une roue d'autocollants autour d'un rond central « Masquer ses émotes » (celles de l'adversaire). */
    emoteStickerMenu(this: PlayScene, bx: number, by: number) {
        const n = PlayScene.EMOTES.length,
            R = LAND ? 245 : 300,
            S = LAND ? 150 : 180,
            C = LAND ? 86 : 104;
        const ext = R + S / 2 + 24; // rayon total (autocollant + libellé)
        const cx = Phaser.Math.Clamp(bx, ext + 10, W - ext - 10),
            cy = Phaser.Math.Clamp(by - R - 30, ext + 10, by - 40);
        const close = () => {
            this.emoteMenu.forEach((o) => o.destroy());
            this.emoteMenu = [];
        };
        const shield = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1349).setInteractive();
        shield.on('pointerup', close);
        const bg = this.add.graphics().setDepth(1350);
        bg.fillStyle(0x000000, 0.35).fillRect(0, 0, W, H);
        bg.fillStyle(0x161b27, 0.92).fillCircle(cx, cy, ext).lineStyle(4, 0xf0c24b, 1).strokeCircle(cx, cy, ext);
        bg.lineStyle(2, 0xf0c24b, 0.35).strokeCircle(cx, cy, R);
        const items: Phaser.GameObjects.GameObject[] = [shield, bg];
        const mf = heroOf(this.g.players[this.me]).faction;
        PlayScene.EMOTES.forEach((em, i) => {
            const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
            const x = cx + Math.cos(ang) * R,
                y = cy + Math.sin(ang) * R;
            const im = this.add.image(0, -8, `emote_${mf}_${em.id}`);
            im.setScale((S * 0.9) / Math.max(im.width, im.height));
            const t = this.add
                .text(0, S / 2 - 4, em.text, {
                    fontFamily: FONT_BODY,
                    fontStyle: '900',
                    fontSize: '22px',
                    color: '#f3ead8',
                    stroke: '#0b0d14',
                    strokeThickness: 5,
                })
                .setOrigin(0.5);
            fit(t, S + 10, 30, 22, 12);
            t.setWordWrapWidth(null as unknown as number);
            const c = this.add
                .container(cx, cy, [im, t])
                .setSize(S, S + 20)
                .setDepth(1351)
                .setInteractive({ useHandCursor: true })
                .setScale(0.3)
                .setAlpha(0);
            this.tweens.add({ targets: c, x, y, scale: 1, alpha: 1, duration: 260, delay: i * 25, ease: 'Back.out' });
            c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.12, duration: 90 }));
            c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 90 }));
            c.on('pointerup', () => {
                close();
                this.sendEmote(em.id);
            });
            items.push(c);
        });
        // centre : couper / réactiver les émotes de l'adversaire
        const g = this.add.graphics();
        g.fillStyle(this.emoteMute ? 0x3a6b3a : 0x5a5446, 1)
            .fillCircle(0, 0, C)
            .lineStyle(4, 0xf0c24b, 1)
            .strokeCircle(0, 0, C);
        const mt = this.add
            .text(
                0,
                0,
                this.emoteMute
                    ? L('Afficher\nses émotes', 'Show their\nemotes')
                    : L('Masquer\nses émotes', 'Hide their\nemotes'),
                { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '24px', color: '#f3ead8', align: 'center' },
            )
            .setOrigin(0.5);
        fit(mt, C * 1.6, C * 1.2, 24, 12);
        const m = this.add
            .container(cx, cy, [g, mt])
            .setSize(C * 2, C * 2)
            .setDepth(1351)
            .setInteractive({ useHandCursor: true });
        m.on('pointerover', () => this.tweens.add({ targets: m, scale: 1.06, duration: 90 }));
        m.on('pointerout', () => this.tweens.add({ targets: m, scale: 1, duration: 90 }));
        m.on('pointerup', () => {
            this.emoteMute = !this.emoteMute;
            close();
        });
        items.push(m);
        this.emoteMenu = items;
    },

    sendEmote(this: PlayScene, id: string) {
        if (Date.now() - this.emoteSentAt < 2500) {
            sfx('nope');
            return;
        }
        this.emoteSentAt = Date.now();
        this.showEmote(this.me, id);
        if (this.vsHuman()) {
            void call(`room/emote?code=${this.online!.code}`, 'POST', { id }).catch(() => null);
            return;
        }
        // contre l'ordinateur : il répond souvent, avec les émotes de sa race
        const REPLY: Record<string, string[]> = {
            salut: ['salut'],
            bravo: ['merci'],
            merci: ['salut', 'bravo'],
            oups: ['rire', 'bravo'],
            rire: ['grr', 'rire'], // on se moque de lui : il râle ou se moque en retour
            grr: ['grr', 'oups', 'hein'],
            attends: ['oups', 'grr'], // on le presse : il s'excuse ou râle
            hein: ['hein', 'oups'],
        };
        if (this.emoteMute || this.g.winner !== null || Math.random() > 0.7) return;
        const opp = (1 - this.me) as Side,
            r = REPLY[id] ?? ['salut'];
        this.time.delayedCall(1100 + Math.random() * 900, () => {
            if (!this.emoteMute && this.scene.isActive()) this.showEmote(opp, r[Math.floor(Math.random() * r.length)]);
        });
    },
};
