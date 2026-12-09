// Mode Défi : les 10 peuples en onglets (emblèmes), et pour le peuple choisi ses 3 défis (normal, moyen, dur).
// Chaque défi : thème du deck imposé, ton héros contre le héros adverse, Cœur et Lueur de l'adversaire, récompense de la
// 1re victoire (gemmes, pack, carte exclusive et titre). « Voir le deck » montre les cartes imposées ; « Jouer » lance
// la partie (PlayScene, { challenge: id }). Le moyen s'ouvre une fois le normal gagné, le dur une fois le moyen gagné.
import * as Phaser from 'phaser';
import { music, sfx } from '../audio.ts';
import { state } from '../state.ts';
import { L } from '../../i18n.ts';
import { CARD_BY_ID } from '../../cards/index.ts';
import { FACTION, FACTION_IDS } from '../../factions.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { CONFIG } from '../../config.ts';
import { CHALLENGES, DIFF_NAME, type ChallengeDef } from '../../challenges.ts';
import type { Faction } from '../../types.ts';
import { isOpen, isWon, rewardOf, setupOf, wonCount } from '../challenges.ts';
import { CardView, RATIO, showPreview } from '../card.ts';
import {
    button,
    cover,
    fit,
    FONT,
    H,
    HEAD_Y,
    header,
    LAND,
    modal,
    optionsButtons,
    panel,
    roundButton,
    text,
    W,
} from '../ui.ts';

export class ChallengeScene extends Phaser.Scene {
    constructor() {
        super('defis');
    }
    private faction: Faction = 'humains';
    private page: Phaser.GameObjects.GameObject[] = [];
    private popup: Phaser.GameObjects.GameObject[] = [];
    private tabsBottom = 0;
    private tabs: { f: Faction; ring: Phaser.GameObjects.Image; c: Phaser.GameObjects.Container }[] = [];

    init(data: { faction?: Faction }) {
        // peuple affiché : celui demandé, sinon le premier qui a un défi ouvert pas encore gagné
        this.faction =
            data?.faction ??
            FACTION_IDS.find((f) => CHALLENGES.some((c) => c.faction === f && isOpen(c) && !isWon(c.id))) ??
            'humains';
        this.page = [];
        this.popup = [];
        this.tabs = [];
    }

    create() {
        music.play('menu'); // retour de bataille : fin du jingle, reprise de la musique de menu
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.6).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => {
            if (this.popup.length) return;
            this.scene.start('modes');
        }).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const top = header(this, { title: L('Défis', 'Challenges') });
        const prog = text(
            this,
            W / 2,
            top + (LAND ? 24 : 34),
            L(
                `${wonCount()}/${CHALLENGES.length} défis réussis`,
                `${wonCount()}/${CHALLENGES.length} challenges completed`,
            ),
            LAND ? 30 : 36,
            '#8dff9a',
            { stroke: '#000', strokeThickness: 5 },
        );
        fit(prog, W - 300, 50, LAND ? 30 : 36, 16);
        this.buildTabs(top + (LAND ? 110 : 120));
        this.show(this.faction);
    }

    /** Les 10 emblèmes (une rangée en paysage, deux en portrait), avec le nombre de défis gagnés. */
    private buildTabs(y0: number) {
        const per = LAND ? 10 : 5,
            size = LAND ? Math.min(118, (W - 260) / 10 - 22) : 120,
            gap = LAND ? size + 26 : size + 60;
        const step = size + 66;
        this.tabsBottom = y0 + Math.floor((FACTION_IDS.length - 1) / per) * step + size / 2 + 50;
        FACTION_IDS.forEach((f, i) => {
            const row = Math.floor(i / per),
                col = i % per;
            const x = W / 2 + (col - (per - 1) / 2) * gap,
                y = y0 + row * step;
            const ring = this.add
                .image(0, 0, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(size * 1.8, size * 1.8)
                .setAlpha(0);
            const key = this.textures.exists(`i_embleme_${f}`) ? `i_embleme_${f}` : `embleme_${f}`;
            const em = this.add.image(0, 0, key);
            em.setScale(size / Math.max(em.width, em.height));
            const n = CHALLENGES.filter((c) => c.faction === f && isWon(c.id)).length;
            const stars = text(
                this,
                0,
                size / 2 + 22,
                '★'.repeat(n) + '☆'.repeat(3 - n),
                LAND ? 26 : 32,
                n === 3 ? '#ffd24a' : '#c9bea4',
                { stroke: '#000', strokeThickness: 5 },
            );
            const c = this.add
                .container(x, y, [ring, em, stars])
                .setSize(size, size + 40)
                .setInteractive({ useHandCursor: true });
            c.on('pointerup', () => {
                if (this.popup.length || f === this.faction) return;
                sfx('click');
                this.show(f);
            });
            c.on('pointerover', () => {
                if (f !== this.faction) this.tweens.add({ targets: c, scale: 1.08, duration: 100 });
            });
            c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
            this.tabs.push({ f, ring, c });
        });
    }

    private show(f: Faction) {
        this.faction = f;
        for (const t of this.tabs) {
            const on = t.f === f;
            this.tweens.killTweensOf(t.ring);
            t.ring.setAlpha(on ? 0.75 : 0);
            if (on)
                this.tweens.add({
                    targets: t.ring,
                    alpha: 0.4,
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            t.c.setScale(on ? 1.12 : 1);
        }
        this.page.forEach((o) => o.destroy());
        this.page = [];
        const list = CHALLENGES.filter((c) => c.faction === f);
        const top = LAND ? 400 : this.tabsBottom + 16,
            bottom = H - (LAND ? 30 : 36),
            gapY = 18;
        const w = LAND ? Math.min(640, (W - 160) / 3 - 30) : W - 70,
            h = LAND ? bottom - top : Math.min(620, (bottom - top - 2 * gapY) / 3);
        const y0 = LAND ? top : top + (bottom - top - 3 * h - 2 * gapY) / 2;
        list.forEach((c, i) => {
            const x = LAND ? W / 2 + (i - 1) * (w + 30) : W / 2,
                y = LAND ? top + h / 2 : y0 + h / 2 + i * (h + gapY);
            const box = this.card(c, w, h)
                .setPosition(x, y + 30)
                .setAlpha(0);
            this.tweens.add({ targets: box, alpha: 1, y, duration: 320, delay: i * 80, ease: 'Cubic.out' });
            this.page.push(box);
        });
    }

    /** Panneau d'un défi. Paysage : une colonne haute ; téléphone : compact (titre en haut, à gauche les deux héros,
     *  à droite la récompense et le Cœur adverse, boutons en bas). */
    private card(c: ChallengeDef, w: number, h: number) {
        const open = isOpen(c),
            won = isWon(c.id),
            cs = setupOf(c.id),
            fi = FACTION[c.faction];
        const K = 1.4,
            items: Phaser.GameObjects.GameObject[] = [panel(this, 0, 0, w * K, h * K).setScale(1 / K)];
        const pad = LAND ? 56 : 58,
            iw = w - pad * 2; // le cadre (≈ 60 px) passe par-dessus les bords
        const dcol = ['#9fe08a', '#ffb36b', '#ff7a6a'][c.diff];
        const me = HERO_BY_ID[cs.hero],
            foe = HERO_BY_ID[c.foe],
            r = rewardOf(c);
        const extra = cs.mana
            ? L(` · Lueur max ${CONFIG.MAX_MANA + cs.mana}`, ` · Max Glimmer ${CONFIG.MAX_MANA + cs.mana}`)
            : '';
        const heartTxt = L(`Cœur adverse : ${cs.heart} PV${extra}`, `Enemy Heart: ${cs.heart} HP${extra}`);
        const rewTxt = won
            ? L('Récompense reçue', 'Reward claimed')
            : r.title
              ? L(`1re victoire : + titre « ${r.title} »`, `First win: + title “${r.title}”`)
              : L('Récompense de la 1re victoire', 'First-win reward');
        const rewCol = won ? '#8dff9a' : r.title ? '#ffe08a' : '#c9bea4';
        const por = (id: string, x: number, y: number, ps: number) =>
            this.add
                .image(x, y, this.textures.exists(`avatar_${id}`) ? `avatar_${id}` : `heros_${id}`)
                .setDisplaySize(ps, ps);
        let by: number;
        if (LAND) {
            // de haut en bas : difficulté, titre, description ; puis, ancrés au-dessus des boutons (hors du bois du cadre) :
            // récompense, intitulé de récompense, Cœur adverse ; les portraits prennent la place qui reste
            let y = -h / 2 + 70;
            const dt = text(this, 0, y, `${'★'.repeat(c.diff + 1)}  ${DIFF_NAME[c.diff]}`, 30, dcol, {
                stroke: '#000',
                strokeThickness: 5,
            });
            fit(dt, iw, 44, 30, 14);
            y += 48;
            const t = this.add
                .text(0, y, c.title, {
                    fontFamily: `"Lilita One", ${FONT}`,
                    fontSize: '48px',
                    color: '#f0c24b',
                    stroke: '#000',
                    strokeThickness: 8,
                })
                .setOrigin(0.5);
            fit(t, iw, 60, 48, 20);
            y += 36;
            const d = text(this, 0, y, c.desc, 24, '#e8dcc0', { align: 'center', wordWrap: { width: iw } }).setOrigin(
                0.5,
                0,
            );
            fit(d, iw, 60, 24, 14);
            items.push(dt, t, d);
            y += Math.min(60, d.displayHeight) + 12;
            by = h / 2 - 116;
            const rowY = by - 90,
                rlY = rowY - 46,
                hlY = rlY - 36;
            // ton héros contre le héros adverse
            const ps = Math.max(56, Math.min(150, hlY - 26 - 34 - y)),
                vy = y + ps / 2;
            const vs = text(this, 0, vy, 'VS', 46, '#ff8a6a', {
                fontFamily: `"Lilita One", ${FONT}`,
                stroke: '#000',
                strokeThickness: 8,
            });
            const nmW = iw / 2 - 30;
            const n1 = text(this, -iw / 4 - 10, vy + ps / 2 + 18, me.name, 24, fi.color, {
                stroke: '#000',
                strokeThickness: 5,
            });
            fit(n1, nmW, 30, 24, 12);
            const n2 = text(this, iw / 4 + 10, vy + ps / 2 + 18, foe.name, 24, FACTION[foe.faction].color, {
                stroke: '#000',
                strokeThickness: 5,
            });
            fit(n2, nmW, 34, 24, 12);
            items.push(por(cs.hero, -iw / 4 - 10, vy, ps), por(c.foe, iw / 4 + 10, vy, ps), vs, n1, n2);
            const hl = text(this, 0, hlY, heartTxt, 24, '#ffb0a0', { stroke: '#000', strokeThickness: 5 });
            fit(hl, iw, 36, 24, 12);
            const rl = text(this, 0, rlY, rewTxt, 22, rewCol, { stroke: '#000', strokeThickness: 4 });
            fit(rl, iw, 32, 22, 12);
            items.push(hl, rl);
            this.rewardRow(r, 0, rowY + 4, 0.8, won, items);
        } else {
            // en-tête : difficulté et titre sur une ligne, description dessous
            const top = -h / 2 + 30;
            const dt = text(this, -iw / 2, top + 22, `${'★'.repeat(c.diff + 1)} ${DIFF_NAME[c.diff]}`, 28, dcol, {
                stroke: '#000',
                strokeThickness: 5,
            }).setOrigin(0, 0.5);
            fit(dt, 200, 40, 28, 14);
            const t = this.add
                .text(0, top + 26, c.title, {
                    fontFamily: `"Lilita One", ${FONT}`,
                    fontSize: '50px',
                    color: '#f0c24b',
                    stroke: '#000',
                    strokeThickness: 8,
                })
                .setOrigin(0.5);
            fit(t, iw - 2 * (dt.displayWidth + 20), 60, 50, 22);
            const d = text(this, 0, top + 62, c.desc, 26, '#e8dcc0', {
                align: 'center',
                wordWrap: { width: iw },
            }).setOrigin(0.5, 0);
            fit(d, iw, 66, 26, 16);
            items.push(dt, t, d);
            by = h / 2 - 96;
            // bas du contenu : au-dessus des boutons (132 px de haut au minimum sur téléphone, voir button())
            const mTop = top + 62 + Math.min(66, d.displayHeight) + 14,
                mBot = by - 86;
            // à gauche : les deux héros
            const lx = -iw / 4 - 10,
                ps = Math.min(140, mBot - mTop - 40),
                vy = mTop + ps / 2 + 4,
                dx = ps / 2 + 42;
            const vs = text(this, lx, vy, 'VS', 42, '#ff8a6a', {
                fontFamily: `"Lilita One", ${FONT}`,
                stroke: '#000',
                strokeThickness: 8,
            });
            const nmW = dx * 2 - 10;
            const n1 = text(this, lx - dx, vy + ps / 2 + 20, me.name, 24, fi.color, {
                stroke: '#000',
                strokeThickness: 5,
            });
            fit(n1, nmW, 32, 24, 12);
            const n2 = text(this, lx + dx, vy + ps / 2 + 20, foe.name, 24, FACTION[foe.faction].color, {
                stroke: '#000',
                strokeThickness: 5,
            });
            fit(n2, nmW, 32, 24, 12);
            items.push(por(cs.hero, lx - dx, vy, ps), por(c.foe, lx + dx, vy, ps), vs, n1, n2);
            // à droite : récompense puis Cœur adverse
            const rx = iw / 4 + 10,
                rw = iw / 2 - 20,
                mid = (mTop + mBot) / 2;
            const rl = text(this, rx, mTop + 16, rewTxt, 24, rewCol, {
                stroke: '#000',
                strokeThickness: 4,
                align: 'center',
                wordWrap: { width: rw },
            });
            fit(rl, rw, 60, 24, 12);
            const hl = text(this, rx, mBot - 14, heartTxt, 26, '#ffb0a0', {
                stroke: '#000',
                strokeThickness: 5,
                align: 'center',
                wordWrap: { width: rw },
            });
            fit(hl, rw, 60, 26, 12);
            items.push(rl, hl);
            this.rewardRow(r, rx, mid + 4, 0.9, won, items);
        }
        // boutons
        const bh = LAND ? 90 : 74;
        if (open) {
            const bw = (iw - 70) / 2; // marge : les boutons ne touchent pas le bois du cadre
            items.push(
                button(
                    this,
                    -bw / 2 - 10,
                    by,
                    bw,
                    L('Voir le deck', 'See the deck'),
                    () => {
                        if (!this.popup.length) this.deckOf(c);
                    },
                    false,
                    bh,
                ),
            );
            items.push(
                button(
                    this,
                    bw / 2 + 10,
                    by,
                    bw,
                    won ? L('Rejouer', 'Replay') : L('Jouer', 'Play'),
                    () => {
                        if (!this.popup.length) this.play(c);
                    },
                    !won,
                    bh,
                ),
            );
        }
        const box = this.add.container(0, 0, items).setSize(w, h);
        if (!open) {
            box.setAlpha(0.9);
            const veil = this.add.rectangle(0, 0, w - 24, h - 24, 0x05060a, 0.55);
            const lock = this.add.image(0, LAND ? -h * 0.05 : -12, 'i_verrou');
            lock.setScale((LAND ? 200 : Math.min(170, h * 0.4)) / lock.height); // gros cadenas par-dessus la carte
            box.add([veil, lock]);
            // le message reste au-dessus du voile
            const lk = text(
                this,
                0,
                by,
                L(`Gagne d’abord le défi ${DIFF_NAME[c.diff - 1]}`, `Win the ${DIFF_NAME[c.diff - 1]} challenge first`),
                28,
                '#e8dcc0',
                { stroke: '#000', strokeThickness: 5 },
            );
            fit(lk, iw, 40, 28, 12);
            box.add(lk);
        } else if (won) {
            const stamp = this.add.image(w / 2 - 44, -h / 2 + 44, 'i_vaincu');
            stamp.setScale((LAND ? 96 : 84) / stamp.height).setAngle(-12);
            box.add(stamp);
        }
        return box;
    }

    /** Rangée de la récompense (gemmes, pack, carte exclusive), centrée en cx. */
    private rewardRow(
        r: ReturnType<typeof rewardOf>,
        cx: number,
        ry: number,
        S: number,
        won: boolean,
        items: Phaser.GameObjects.GameObject[],
    ) {
        const row: { o: Phaser.GameObjects.GameObject & { x: number; y: number }; w: number }[] = [];
        const gem = this.add.image(0, ry, 'gemme_verte');
        gem.setScale((44 * S) / gem.height);
        const gt = text(this, 0, ry, `+${r.gems}`, 32 * S, '#8dff7a').setOrigin(0, 0.5);
        row.push({ o: gem, w: gem.displayWidth }, { o: gt, w: gt.width });
        if (r.pack && this.textures.exists(`pack_${r.pack}`)) {
            const p = this.add.image(0, ry, `pack_${r.pack}`);
            p.setScale((84 * S) / p.height);
            row.push({ o: p, w: p.displayWidth });
        }
        if (r.card) {
            const CW = 62 * S,
                v = new CardView(this, r.card, CW, { still: true }).setPosition(0, ry).setSize(CW, CW * RATIO);
            v.setInteractive({ useHandCursor: true }).on('pointerup', () => {
                if (this.popup.length) return;
                sfx('click');
                this.preview(r.card!);
            });
            row.push({ o: v, w: CW });
        }
        const tot = row.reduce((a, b) => a + b.w, 0) + 18 * (row.length - 1);
        let rx = cx - tot / 2;
        for (const it of row) {
            it.o.x = rx + (it.o instanceof Phaser.GameObjects.Text ? 0 : it.w / 2);
            rx += it.w + 18;
            items.push(it.o);
        }
        if (won) row.forEach((it) => (it.o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha?.(0.5));
    }

    private play(c: ChallengeDef) {
        sfx('click');
        state.campaign = '';
        state.duel = null;
        this.cameras.main.fadeOut(240, 5, 6, 10);
        this.time.delayedCall(250, () => this.scene.start('play', { challenge: c.id }));
    }

    private preview(id: string) {
        const close = showPreview(this, id, 80);
        const veil = this.add
            .rectangle(W / 2, H / 2, W, H, 0, 0)
            .setDepth(200)
            .setInteractive();
        this.popup.push(veil);
        this.time.delayedCall(50, () =>
            veil.once('pointerup', () => {
                close();
                veil.destroy();
                this.popup = this.popup.filter((o) => o !== veil);
            }),
        );
    }

    /** Le deck imposé : une carte par sorte, avec le nombre d'exemplaires (toucher pour agrandir). */
    private deckOf(c: ChallengeDef) {
        sfx('click');
        const cs = setupOf(c.id),
            n: Record<string, number> = {};
        for (const id of cs.cards) n[id] = (n[id] ?? 0) + 1;
        const ids = Object.keys(n).sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
        const PW = Math.min(W - 60, LAND ? 1700 : W - 40),
            PH = Math.min(H - 40, LAND ? 1040 : 1750);
        const COLS = LAND ? Math.ceil(ids.length / 3) : 4,
            ROWS = Math.ceil(ids.length / COLS);
        // fenêtre commune (ui.modal) : ruban de titre, la grille des cartes (toucher pour agrandir), Fermer
        const m = modal(this, {
            w: PW,
            h: PH,
            depth: 60,
            title: L(`Deck imposé · ${c.title}`, `Set deck · ${c.title}`),
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        const B = m.body,
            gridTop = B.y + 6,
            gridH = B.h - 12,
            cellW = B.w / COLS,
            cellH = gridH / ROWS;
        const cw = Math.min(cellW - 16, (cellH - 50) / RATIO);
        ids.forEach((id, i) => {
            const x = B.x + cellW * (i % COLS) + cellW / 2,
                y = gridTop + cellH * Math.floor(i / COLS) + cellH / 2 - 14;
            const v = new CardView(this, id, cw, { still: true }).setPosition(x, y);
            v.setSize(cw, cw * RATIO).setInteractive({ useHandCursor: true });
            v.on('pointerup', () => {
                sfx('click');
                const close = showPreview(this, id, 90);
                const veil = this.add
                    .rectangle(W / 2, H / 2, W, H, 0, 0)
                    .setDepth(300)
                    .setInteractive();
                this.time.delayedCall(50, () =>
                    veil.once('pointerup', () => {
                        close();
                        veil.destroy();
                    }),
                );
            });
            const k = text(this, x, y + (cw * RATIO) / 2 + 22, `×${n[id]}`, 30, '#ffe08a', {
                stroke: '#000',
                strokeThickness: 5,
            });
            m.add(v, k);
        });
        this.popup = m.objs;
    }
}
