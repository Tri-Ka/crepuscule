// Jour, nuit et événements : petit ciel, transition, effets de carte d'événement, pastille de l'événement en cours.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CONFIG } from '../../../config.ts';
import { currentEvent, EVENTS } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { CardView } from '../../card.ts';
import { sfx } from '../../audio.ts';
import {
    softShadow,
    fit,
    floatNum,
    FONT,
    FONT_BODY,
    fx,
    H,
    LAND,
    ms,
    panel,
    reducedMotion,
    shake,
    sparks,
    text,
    W,
} from '../../ui.ts';
import { PlayScene } from '../Play.ts';
import { bakedImage } from '../../baked.ts';
import { type Side, BOARD_CW, SHOW_CW, SLOT_STEP, CX, Y, slotX, rowY, RIGHT_X, D } from './shared.ts';

export const dayNightMethods = {
    buildSky(this: PlayScene, x: number, y: number) {
        const S = PlayScene.SKY;
        this.sky = this.add.container(x, y).setDepth(D.bar);
        this.skyGlow = this.add
            .image(0, 0, 'spark')
            .setBlendMode('ADD')
            .setDisplaySize(S * 1.9, S * 1.9)
            .setAlpha(0.5);
        this.sky.add(this.skyGlow);
        // halos : deux couches de lumière qui respirent à contretemps, et des rayons doux qui tournent (soleil)
        this.skyHalos = [0, 1].map((k) => {
            const h = this.add
                .image(0, 0, 'spark')
                .setBlendMode('ADD')
                .setDisplaySize(S * (2.6 + k * 0.9), S * (2.6 + k * 0.9))
                .setAlpha(0.3);
            this.tweens.add({
                targets: h,
                alpha: { from: 0.15, to: 0.45 - k * 0.12 },
                scale: h.scale * 1.08,
                duration: 1700 + k * 700,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
                delay: k * 600,
            });
            return h;
        });
        // rayons dessinés une fois en texture (un Graphics est retracé à chaque image, voir baked.ts)
        const rr = S * 1.05;
        this.skyRays = bakedImage(this, 0, 0, `rayons_soleil_${Math.round(S)}`, rr * 2 + 4, rr * 2 + 4, (g, cx, cy) => {
            for (let k = 0; k < 10; k++) {
                const a = (k / 10) * Math.PI * 2,
                    sp = 0.13;
                g.fillStyle(0xfff0c0, 0.16).fillTriangle(
                    cx,
                    cy,
                    cx + Math.cos(a - sp) * rr,
                    cy + Math.sin(a - sp) * rr,
                    cx + Math.cos(a + sp) * rr,
                    cy + Math.sin(a + sp) * rr,
                );
            }
        }).setBlendMode('ADD');
        this.tweens.add({ targets: this.skyRays, angle: 360, duration: 24000, repeat: -1 });
        this.sky.addAt([...this.skyHalos, this.skyRays], 0);
        // nuages de nuit, devant la lune, qui dérivent doucement (cachés le jour)
        this.skyClouds = [];
        if (this.textures.exists('fx_nuage'))
            for (const [cx, cy, k, sz] of [
                [-S * 0.5, S * 0.24, 0, 0.5],
                [S * 0.42, S * 0.3, 1, 0.42],
            ] as const) {
                const c = this.add
                    .image(cx, cy, 'fx_nuage')
                    .setDisplaySize(S * sz * 1.25, S * sz)
                    .setTint(0x8f9ccc)
                    .setVisible(false);
                this.skyClouds.push(c);
                this.tweens.add({
                    targets: c,
                    x: cx + (k ? -1 : 1) * S * 0.12,
                    duration: 3200 + k * 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            }
        this.sky.add(this.skyClouds);
        // le mot, à droite de l'astre
        this.skyWord = text(this, S * 0.62, 2, '', 40, '#ffe08a', {
            fontFamily: FONT,
            stroke: '#1a0a00',
            strokeThickness: 7,
        }).setOrigin(0, 0.5);
        this.sky.add(this.skyWord);
    },

    /** Astre et teintes du petit ciel (sans animation de passage). */
    setSky(this: PlayScene, day: boolean, anim = false) {
        const S = PlayScene.SKY,
            key = day ? 'fx_soleil' : 'fx_lune';
        if (this.skyAstre?.texture.key === key) return;
        this.skyAstre?.destroy();
        this.skyIdle?.remove();
        this.skyGlow.setTint(day ? 0xffd070 : 0x9ab8ff).setAlpha(day ? 0.55 : 0.4);
        this.skyHalos.forEach((h) => h.setTint(day ? 0xffc860 : 0x8fb0ff));
        this.skyRays.setVisible(day);
        if (!anim) this.skyClouds.forEach((c) => c.setVisible(!day).setAlpha(1)); // pendant le passage, cycleTransition les fait entrer / sortir
        this.skyWord.setText(day ? L('Jour', 'Day') : L('Nuit', 'Night')).setColor(day ? '#ffe08a' : '#c3ccff');
        fit(this.skyWord, 150, 50, 40, 20);
        if (!this.textures.exists(key)) {
            this.skyAstre = null;
            return;
        }
        this.skyAstre = this.add.image(0, 0, key).setDisplaySize(S, S);
        this.sky.addAt(this.skyAstre, this.sky.getIndex(this.skyClouds[0] ?? this.skyWord)); // devant les halos, derrière les nuages
        this.skyIdle = day
            ? this.tweens.add({ targets: this.skyAstre, angle: 360, duration: 30000, repeat: -1 })
            : this.tweens.add({
                  targets: this.skyAstre,
                  y: -4,
                  angle: 6,
                  duration: 2200,
                  yoyo: true,
                  repeat: -1,
                  ease: 'Sine.inOut',
              });
    },

    /** Passage Jour / Nuit, dans le petit ciel du haut : l'ancien astre se couche derrière les nuages, le nouveau se
     *  lève dans un halo et une onde de lumière. */
    cycleTransition(this: PlayScene, day: boolean) {
        this.cycleUntil = Date.now() + 1500;
        this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 3000); // + les « +1 / −1 » jour / nuit sur les cartes
        sfx(day ? 'astre' : 'astre_nuit'); // carillon à vent, plus grave la nuit
        const old = this.skyAstre;
        this.skyAstre = null;
        this.skyIdle?.remove();
        this.skyIdle = null;
        if (reducedMotion) {
            old?.destroy();
            this.setSky(day);
            return;
        }
        const S = PlayScene.SKY,
            tint = day ? 0xffd070 : 0x9ab8ff,
            sx = this.sky.x,
            sy = this.sky.y;
        // l'ancien astre plonge et s'éteint
        if (old)
            this.tweens.add({
                targets: old,
                y: S * 0.55,
                alpha: 0,
                angle: old.angle + (day ? -40 : 40),
                duration: 550,
                ease: 'Sine.in',
                onComplete: () => old.destroy(),
            });
        // le mot s'efface, puis revient (réécrit par setSky) avec un petit rebond
        this.tweens.add({
            targets: this.skyWord,
            alpha: 0,
            duration: 200,
            onComplete: () =>
                this.tweens.add({
                    targets: this.skyWord,
                    alpha: 1,
                    scale: { from: 1.3, to: 1 },
                    duration: 450,
                    delay: 150,
                    ease: 'Back.out',
                }),
        });
        // les halos s'éteignent puis se rallument dans la couleur de la nouvelle phase
        this.skyRays.setVisible(false);
        // nuages : ils arrivent avec la nuit, s'en vont avec le jour
        this.skyClouds.forEach((c, k) => {
            if (day)
                this.tweens.add({
                    targets: c,
                    alpha: 0,
                    duration: 450,
                    onComplete: () => c.setVisible(false).setAlpha(1),
                });
            else {
                c.setVisible(true).setAlpha(0);
                this.tweens.add({ targets: c, alpha: 1, duration: 600, delay: 400 + k * 120 });
            }
        });
        this.tweens.add({
            targets: this.skyGlow,
            alpha: 0,
            duration: 250,
            onComplete: () => {
                this.skyGlow.setTint(tint);
                this.skyHalos.forEach((h) => h.setTint(day ? 0xffc860 : 0x8fb0ff));
                this.tweens.add({ targets: this.skyGlow, alpha: { from: 1, to: day ? 0.55 : 0.4 }, duration: 900 });
            },
        });
        // onde de lumière
        const ring = this.add
            .graphics({ x: sx, y: sy })
            .setDepth(D.bar + 1)
            .setBlendMode('ADD');
        this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 700,
            delay: 350,
            ease: 'Sine.out',
            onUpdate: (t) => {
                const k = t.getValue() ?? 1;
                ring.clear()
                    .lineStyle(5 * (1 - k) + 1, tint, 0.8 * (1 - k))
                    .strokeCircle(0, 0, S * (0.45 + k * 0.9));
            },
            onComplete: () => ring.destroy(),
        });
        // le nouvel astre se lève en tournant
        this.time.delayedCall(250, () => {
            if (!this.scene.isActive()) return;
            this.setSky(day, true);
            const a = this.skyAstre;
            if (!a) return;
            this.skyIdle?.pause();
            const sc = a.scale;
            a.setPosition(0, S * 0.6)
                .setScale(sc * 0.4)
                .setAlpha(0)
                .setAngle(day ? -90 : 40);
            this.tweens.add({
                targets: a,
                y: 0,
                scale: sc,
                alpha: 1,
                angle: 0,
                duration: 650,
                ease: 'Back.out',
                onComplete: () => this.skyIdle?.resume(),
            });
            this.time.delayedCall(350, () => sparks(this, sx, sy, day ? 0xffe08a : 0xc3ccff, 10, 320));
        });
    },

    /** Animation plein écran d'un événement de bataille, jouée avant sa carte et AVANT que ses effets n'arrivent. */
    eventFx(this: PlayScene, id: string): Promise<void> {
        if (reducedMotion || !this.scene.isActive()) return Promise.resolve();
        const D0 = 1800,
            items: Phaser.GameObjects.GameObject[] = [];
        const has = (k: string) => this.textures.exists(k);
        const img = (k: string, x: number, y: number, size: number, depth = D0 + 2) => {
            const o = this.add.image(x, y, has(k) ? k : 'spark').setDepth(depth);
            o.setScale(size / Math.max(o.width, o.height));
            items.push(o);
            return o;
        };
        const veil = (col: number, a: number, dur: number, add = false) => {
            const v = this.add
                .rectangle(W / 2, H / 2, W, H, col, 0)
                .setDepth(D0)
                .setBlendMode(add ? 'ADD' : 'NORMAL');
            items.push(v);
            this.tweens.add({ targets: v, fillAlpha: a, duration: 450, yoyo: true, hold: dur, ease: 'Sine.inOut' });
        };
        const U = Math.min(W, H);
        let T = 2200;
        switch (id) {
            case 'e_pluie_fleches': {
                // Colère des cieux : l'orage gronde, les nuages noirs couvrent le haut de l'écran, puis la foudre frappe
                // chaque créature de 1re ligne (les dégâts n'arrivent qu'après)
                veil(0x070414, 0.5, 2000);
                for (let i = 0; i < 6; i++) {
                    const s = U * (0.55 + Math.random() * 0.2),
                        left = i % 2 === 0,
                        x = W * ((i + 0.5) / 6);
                    const c = img('fx_orage', left ? -s : W + s, H * 0.02 + (i % 3) * U * 0.05, s, D0 + 3)
                        .setAlpha(0)
                        .setFlipX(!left);
                    this.tweens.add({ targets: c, x, alpha: 0.95, duration: 700, delay: i * 60, ease: 'Sine.out' });
                    this.tweens.add({ targets: c, alpha: 0, duration: 500, delay: 2400 });
                }
                const spots: { x: number; y: number }[] = [];
                for (const side of [0, 1] as Side[])
                    for (const c of this.g.players[side].board)
                        if (c.row === 0)
                            spots.push({ x: slotX(c.slot, side === this.me), y: rowY(side === this.me, 0) });
                if (!spots.length)
                    for (let i = 0; i < 3; i++) spots.push({ x: slotX(i % CONFIG.ROW_SIZE), y: rowY(i % 2 === 0, 0) });
                spots
                    .sort(() => Math.random() - 0.5)
                    .forEach((sp, i) => {
                        const t = 800 + i * 170;
                        this.time.delayedCall(t, () => {
                            const k = i % 2 ? 'fx_eclair_b' : 'fx_eclair';
                            const bolt = this.add
                                .image(sp.x, sp.y, has(k) ? k : 'spark')
                                .setOrigin(0.5, 0.92)
                                .setDepth(D0 + 2);
                            const h = sp.y + U * 0.05;
                            bolt.setScale(h / bolt.height);
                            items.push(bolt);
                            this.tweens.add({
                                targets: bolt,
                                alpha: { from: 1, to: 0.3 },
                                duration: 60,
                                yoyo: true,
                                repeat: 2,
                                onComplete: () => this.tweens.add({ targets: bolt, alpha: 0, duration: 260 }),
                            });
                            const flash = this.add
                                .rectangle(W / 2, H / 2, W, H, 0xdfe8ff, 0.35)
                                .setDepth(D0 + 1)
                                .setBlendMode('ADD');
                            items.push(flash);
                            this.tweens.add({ targets: flash, fillAlpha: 0, duration: 220 });
                            sparks(this, sp.x, sp.y, 0x9fd8ff, 16, 450);
                            shake(this, 0.004);
                            sfx(i % 2 ? 'hit' : 'magic');
                        });
                    });
                T = 1000 + spots.length * 170 + 900;
                break;
            }
            case 'e_brouillard': {
                // de gros nuages arrivent des deux côtés et noient le champ de bataille, puis s'éclaircissent
                veil(0x8a94a8, 0.3, 1400);
                for (let i = 0; i < 12; i++) {
                    const left = i % 2 === 0,
                        y = H * (0.05 + (Math.floor(i / 2) / 5) * 0.9),
                        s = U * (0.5 + Math.random() * 0.2);
                    const k = i % 3 === 2 ? (i % 2 ? 'fx_brume_b' : 'fx_brume_a') : 'fx_nuage';
                    const c = img(k, left ? -s : W + s, y, s, D0 + 1 + (i % 3))
                        .setAlpha(0)
                        .setFlipX(!left);
                    this.tweens.add({
                        targets: c,
                        x: W * (left ? 0.12 + Math.random() * 0.3 : 0.58 + Math.random() * 0.3),
                        alpha: 0.85,
                        duration: 1100,
                        delay: i * 70,
                        ease: 'Sine.out',
                    });
                    this.tweens.add({
                        targets: c,
                        x: left ? W * 0.05 : W * 0.95,
                        alpha: 0,
                        duration: 900,
                        delay: 1700 + i * 40,
                        ease: 'Sine.in',
                    });
                }
                sfx('magic');
                T = 2700;
                break;
            }
            case 'e_convoi': {
                // le chariot de ravitaillement traverse l'écran en cahotant ; une carte s'envole vers chaque camp
                const s = U * 0.42,
                    y = H * 0.5;
                const c = img('fx_chariot', -s, y, s);
                this.tweens.add({ targets: c, x: W + s, duration: 2000, ease: 'Sine.inOut' });
                this.tweens.add({ targets: c, y: y - s * 0.04, angle: 2, duration: 140, yoyo: true, repeat: 7 });
                for (let i = 0; i < 6; i++)
                    this.time.delayedCall(150 + i * 280, () => {
                        if (c.active) fx(this, 'fx_poussiere', c.x - s * 0.35, y + s * 0.3, s * 0.4);
                    });
                for (const up of [true, false])
                    this.time.delayedCall(1000, () => {
                        const k = this.add.image(W / 2, y, 'dos_carte').setDepth(D0 + 3);
                        k.setScale((U * 0.12) / Math.max(k.width, k.height));
                        items.push(k);
                        this.tweens.add({
                            targets: k,
                            y: up ? -k.displayHeight : H + k.displayHeight,
                            angle: up ? -200 : 200,
                            duration: 800,
                            ease: 'Cubic.in',
                        });
                        sfx('draw');
                    });
                sfx('place');
                T = 2200;
                break;
            }
            case 'e_eclipse': {
                // la lune noire glisse sur le soleil : le ciel s'assombrit, une couronne violette s'allume
                veil(0x05030f, 0.55, 1300);
                const s = U * 0.5,
                    cy = H * 0.42;
                const g1 = img('spark', W / 2, cy, s * 2, D0 + 1)
                    .setTint(0xb070ff)
                    .setBlendMode('ADD')
                    .setAlpha(0);
                const e = img('fx_eclipse', W / 2, cy, s * 0.4, D0 + 2).setAlpha(0);
                this.tweens.add({
                    targets: e,
                    alpha: 1,
                    scale: e.scale * 2.5,
                    angle: 40,
                    duration: 1300,
                    ease: 'Sine.out',
                });
                this.tweens.add({ targets: g1, alpha: 0.7, duration: 700, yoyo: true, hold: 700, delay: 400 });
                this.tweens.add({ targets: e, alpha: 0, duration: 500, delay: 1800 });
                T = 2400;
                break;
            }
            case 'e_aube': {
                // une lumière dorée descend sur chaque Cœur
                veil(0xffd890, 0.14, 1300, true);
                for (const s of [0, 1]) {
                    const hi = this.bars[s]?.heartIcon;
                    if (!hi) continue;
                    const a = { x: hi.x, y: hi.y, r: 60 }; // sur le Cœur, pas sur le portrait
                    const r = img('fx_rayon', a.x, a.y + a.r * 0.6, U * 0.42, D0 + 2)
                        .setOrigin(0.5, 1)
                        .setAlpha(0)
                        .setBlendMode('ADD');
                    r.setScale(r.scaleX * 0.6, r.scaleY);
                    this.tweens.add({
                        targets: r,
                        alpha: 0.85,
                        duration: 600,
                        yoyo: true,
                        hold: 800,
                        ease: 'Sine.inOut',
                    });
                    this.time.delayedCall(700, () => fx(this, 'fx_soin', a.x, a.y, a.r * 2.4));
                    for (let i = 0; i < 3; i++)
                        this.time.delayedCall(300 + i * 280, () => sparks(this, a.x, a.y, 0xffe08a, 12, 500));
                }
                sfx('bless');
                T = 2100;
                break;
            }
            case 'e_terre_brulee': {
                // des flammes jaillissent du bas de l'écran, des braises montent
                veil(0x5a1800, 0.3, 1300);
                const n = 11;
                for (let i = 0; i < n; i++) {
                    const x = (i + 0.5) * (W / n),
                        s = U * (0.22 + Math.random() * 0.12);
                    const f = img('fx_flamme', x, H + s * 0.5, s, D0 + 2).setOrigin(0.5, 1);
                    f.y = H + s;
                    this.tweens.add({ targets: f, y: H + s * 0.15, duration: 500, delay: i * 50, ease: 'Back.out' });
                    this.tweens.add({
                        targets: f,
                        scaleY: f.scaleY * 1.12,
                        duration: 180,
                        yoyo: true,
                        repeat: 4,
                        delay: 500,
                    });
                    this.tweens.add({
                        targets: f,
                        y: H + s * 1.1,
                        duration: 600,
                        delay: 1500 + i * 30,
                        ease: 'Sine.in',
                    });
                }
                for (let i = 0; i < 4; i++)
                    this.time.delayedCall(300 + i * 250, () =>
                        sparks(this, Math.random() * W, H * 0.8, 0xff9030, 16, 700),
                    );
                sfx('rage');
                T = 2200;
                break;
            }
            case 'e_charge': {
                // des cavaliers traversent l'écran au galop, la terre tremble
                for (let i = 0; i < 5; i++) {
                    const s = U * (0.26 + (i % 2) * 0.06),
                        y = H * (0.22 + i * 0.15),
                        d = i * 160;
                    const c = img('fx_cavalier', -s, y, s, D0 + 2 + i);
                    this.tweens.add({ targets: c, x: W + s, duration: 1250, delay: d, ease: 'Sine.in' });
                    this.tweens.add({ targets: c, y: y - s * 0.06, duration: 120, yoyo: true, repeat: 6, delay: d });
                    for (let j = 0; j < 4; j++)
                        this.time.delayedCall(d + 250 + j * 220, () => {
                            if (c.active) fx(this, 'fx_poussiere', c.x - s * 0.3, y + s * 0.35, s * 0.45);
                        });
                }
                this.time.delayedCall(250, () => shake(this, 0.006));
                sfx('swing');
                sfx('rage', 0.4);
                T = 2200;
                break;
            }
            case 'e_marche_noir': {
                // une bourse s'ouvre au centre et des pièces d'or jaillissent
                veil(0x0b0d14, 0.3, 1300);
                const s = U * 0.3,
                    cy = H * 0.45;
                const b = img('fx_bourse', W / 2, cy, s * 0.3, D0 + 3).setAlpha(0);
                this.tweens.add({ targets: b, alpha: 1, scale: b.scale * 3.3, duration: 450, ease: 'Back.out' });
                this.tweens.add({ targets: b, alpha: 0, duration: 400, delay: 1700 });
                for (let i = 0; i < 18; i++) {
                    const p = img('fx_piece', W / 2, cy, U * 0.11, D0 + 4).setAlpha(0);
                    const ang = Math.random() * Math.PI * 2,
                        dist = U * (0.25 + Math.random() * 0.3);
                    this.tweens.add({
                        targets: p,
                        alpha: 1,
                        x: W / 2 + Math.cos(ang) * dist,
                        y: cy + Math.sin(ang) * dist - U * 0.1,
                        duration: 700,
                        delay: 350 + i * 30,
                        ease: 'Cubic.out',
                    });
                    this.tweens.add({
                        targets: p,
                        scaleX: p.scaleX * 0.3,
                        duration: 220,
                        yoyo: true,
                        repeat: 3,
                        delay: 350,
                    });
                    this.tweens.add({ targets: p, alpha: 0, y: '+=' + U * 0.15, duration: 500, delay: 1500 + i * 15 });
                }
                sfx('pack');
                T = 2200;
                break;
            }
            default:
                return Promise.resolve();
        }
        this.cycleUntil = Math.max(this.cycleUntil, Date.now() + T);
        return new Promise((res) =>
            this.time.delayedCall(T, () => {
                items.forEach((o) => o.destroy());
                res();
            }),
        );
    },

    /** Changement Jour/Nuit sur une carte qui en dépend : soleil ou lune qui surgit, bonus ou malus affiché. */
    dayNightPop(this: PlayScene, v: CardView, delta: number, day: boolean) {
        if (reducedMotion) return;
        const icon = this.add
            .image(v.x, v.y - v.cardH * 0.1, day ? 'i_jour' : 'i_nuit')
            .setDepth(920)
            .setScale(0)
            .setAlpha(0);
        const size = (BOARD_CW * 0.75) / icon.width;
        this.tweens.chain({
            targets: icon,
            tweens: [
                {
                    scale: size * 1.2,
                    alpha: 1,
                    angle: { from: -40, to: 0 },
                    duration: 260,
                    ease: 'Back.out',
                    delay: 250,
                },
                { scale: size, duration: 500 },
                { alpha: 0, y: icon.y - 60, duration: 300 },
            ],
            onComplete: () => icon.destroy(),
        });
        this.time.delayedCall(400, () => floatNum(this, v.x, v.y - 60, delta));
        if (delta > 0) fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.2, 300);
        this.tweens.add({ targets: v, scale: delta > 0 ? 1.12 : 0.9, duration: 220, yoyo: true, delay: 300 });
    },

    /** Position du badge d'événement (rappel permanent de l'événement en cours). */
    // événement en cours (Brouillard…) : ordinateur, au centre de l'écran, à mi-hauteur entre les deux camps,
    // dans l'espace libre à droite du plateau (là où le regard passe sans cesse) ; téléphone, à gauche du bandeau
    badgePos(this: PlayScene) {
        return LAND
            ? { x: (CX + SLOT_STEP + BOARD_CW / 2 + RIGHT_X - SHOW_CW / 2) / 2, y: Y.hint }
            : { x: 92, y: Y.hint };
    },

    updateEventBadge(this: PlayScene) {
        const id = currentEvent(this.g);
        if (id === this.eventShown && this.eventBadge) return;
        this.eventBadge?.destroy();
        this.eventBadge = null;
        this.eventShown = id;
        if (!id) return;
        const p = this.badgePos(),
            sz = LAND ? 120 : 110;
        const img = this.add.image(0, 0, id).setDisplaySize(sz, sz);
        const frame = this.add.rectangle(0, 0, sz + 8, sz + 8).setStrokeStyle(4, 0xf0c24b, 0.9);
        const name = text(this, 0, sz / 2 + 22, EVENTS[id].name, 22, '#f0c24b', {
            align: 'center',
            wordWrap: { width: sz + 60 },
        });
        this.eventBadge = this.add
            .container(p.x, p.y, [frame, img, name])
            .setDepth(D.bar)
            .setSize(sz, sz)
            .setInteractive({ useHandCursor: true });
        this.eventBadge.on('pointerup', () => this.revealEvent(id, false));
        this.eventBadge.on('pointerover', () =>
            this.tweens.add({ targets: this.eventBadge, scale: 1.08, duration: 100 }),
        );
        this.eventBadge.on('pointerout', () => this.tweens.add({ targets: this.eventBadge, scale: 1, duration: 100 }));
    },

    /** Illustration de l'événement, son nom sur un ruban de parchemin et son effet en dessous, par-dessus l'animation plein écran.
     *  Renvoie la fonction qui le range (il file vers la pastille de l'événement). */
    eventTitle(this: PlayScene, id: string): () => Promise<void> {
        const ev = EVENTS[id],
            src = this.textures.get('ruban_nom').getSourceImage() as { width: number; height: number };
        const rh = LAND ? 120 : 130,
            k = rh / src.height,
            rw = LAND ? 620 : Math.min(W * 0.86, 700);
        const rib = this.add
            .nineslice(0, 0, 'ruban_nom', undefined, rw / k, src.height, src.width * 0.3, src.width * 0.3, 0, 0)
            .setScale(k);
        const name = this.add
            .text(0, -rh * 0.08, ev.name, {
                fontFamily: FONT,
                fontSize: `${Math.round(rh * 0.42)}px`,
                color: '#3a2412',
            })
            .setOrigin(0.5);
        fit(name, rw - src.width * 0.42 * k, rh * 0.5, Math.round(rh * 0.42), 14);
        const desc = this.add
            .text(0, rh * 0.62, ev.text, {
                fontFamily: FONT_BODY,
                fontStyle: '800',
                fontSize: '34px',
                color: '#efe8d8',
                align: 'center',
                stroke: '#000',
                strokeThickness: 6,
                wordWrap: { width: rw * 0.95 },
            })
            .setOrigin(0.5, 0);
        fit(desc, rw * 0.95, 110, 34, 16);
        // l'illustration de l'événement au-dessus, sans cadre de bois : ombre douce et liseré doré ; le ruban mord sur son bas
        const iw = LAND ? 300 : Math.min(W * 0.6, 420),
            iy = -rh * 0.35 - iw / 2;
        const shadow = softShadow(this, 0, iy + 10, iw, iw, 12);
        const img = this.add.image(0, iy, this.textures.exists(id) ? id : 'spark').setDisplaySize(iw, iw);
        const edge = this.add.rectangle(0, iy, iw + 6, iw + 6).setStrokeStyle(4, 0xf0c24b, 0.95);
        const c = this.add
            .container(CX, LAND ? 470 : H * 0.42, [shadow, img, edge, rib, name, desc])
            .setDepth(1900)
            .setScale(0.4)
            .setAlpha(0);
        this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: ms(320), ease: 'Back.out' });
        return () =>
            new Promise<void>((resolve) => {
                const p = this.badgePos();
                this.tweens.add({
                    targets: c,
                    x: p.x,
                    y: p.y,
                    scale: 0.15,
                    alpha: 0,
                    duration: ms(420),
                    ease: 'Cubic.in',
                    onComplete: () => {
                        c.destroy();
                        resolve();
                    },
                });
            });
    },

    revealEvent(this: PlayScene, id: string, auto: boolean, silent = false): Promise<void> {
        if (this.eventCardClose) {
            this.eventCardClose();
            if (!auto) return Promise.resolve();
        } // déjà ouverte : un 2e clic la range
        return new Promise((resolve) => {
            const w = LAND ? 420 : 560;
            // cadre allongé vers le bas (haut inchangé) : la description tient sur deux lignes sans toucher la bordure
            const bg = panel(this, 0, w * 0.075, w, w * 1.4);
            // illustration dans la fenêtre du cadre (bordure de bois ≈ 9 % de chaque côté), avec un liseré doré
            const iw = w * 0.68,
                iy = -w * 0.17;
            const img = this.add.image(0, iy, id).setDisplaySize(iw, iw);
            const edge = this.add.rectangle(0, iy, iw + 6, iw + 6).setStrokeStyle(3, 0xf0c24b, 0.9);
            const t1 = text(this, 0, w * 0.32, EVENTS[id].name, Math.round(w * 0.085), '#f0c24b');
            const t2 = text(this, 0, w * 0.5, EVENTS[id].text, Math.round(w * 0.055), '#efe8d8', {
                align: 'center',
                wordWrap: { width: w * 0.84 },
            });
            fit(t2, w * 0.8, w * 0.2, Math.round(w * 0.055), 12);
            const head = text(this, 0, -w * 0.69, L('Événement', 'Event'), Math.round(w * 0.06), '#b3ab98');
            const c = this.add
                .container(CX, LAND ? 520 : H * 0.45, [bg, img, edge, t1, t2, head])
                .setDepth(990)
                .setScale(0.3, 0.3)
                .setAlpha(0)
                .setSize(w, w * 1.4)
                .setInteractive();
            sparks(this, c.x, c.y, 0xd8b0ff, 30, 600);
            if (!silent) sfx(`evt_${id}`);
            this.tweens.add({
                targets: c,
                alpha: 1,
                scaleX: 1,
                scaleY: 1,
                angle: { from: -8, to: 0 },
                duration: ms(380),
                ease: 'Back.out',
            });
            let closed = false;
            const close = () => {
                if (closed) return;
                closed = true;
                this.eventCardClose = null;
                this.input.off('pointerup', closeAnywhere);
                const p = this.badgePos();
                this.tweens.add({
                    targets: c,
                    x: p.x,
                    y: p.y,
                    scaleX: 0.2,
                    scaleY: 0.2,
                    alpha: 0,
                    duration: ms(420),
                    ease: 'Cubic.in',
                    onComplete: () => {
                        c.destroy();
                        resolve();
                    },
                });
            };
            // ouverte à la main : un toucher n'importe où la range (le badge lui-même la range aussi)
            const closeAnywhere = (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
                if (!over.includes(this.eventBadge!)) close();
            };
            this.eventCardClose = close;
            if (auto) this.time.delayedCall(ms(1900), close);
            else
                this.time.delayedCall(0, () => {
                    if (!closed) this.input.on('pointerup', closeAnywhere);
                });
        });
    },
};
