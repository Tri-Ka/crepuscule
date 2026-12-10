// Effets visuels : percée, bénédiction, rage, Cœur brisé, croissance, sommeil, annonces de quêtes et de hauts faits, confettis.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { piercePath } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { CardView } from '../../card.ts';
import { sfx } from '../../audio.ts';
import { heartShatter } from '../../projectiles.ts';
import { medalOf, type Badge } from '../../achievements.ts';
import { questText, type Quest } from '../../quests.ts';
import {
    fit,
    floatNum,
    FONT_BODY,
    fx,
    H,
    LAND,
    ms,
    reducedMotion,
    shake,
    sparks,
    text,
    tween,
    W,
    GEM_RATIO,
} from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, BOARD_CW, Y, D } from './shared.ts';

export const effectsMethods = {
    /** Bandeau « Haut fait » : médaille du palier gagné, nom du badge (après ceux des quêtes). */
    badgeToasts(this: PlayScene, list: { badge: Badge; tier: number }[], delay = 0) {
        const TIER = [L('', ''), L('bronze', 'bronze'), L('argent', 'silver'), L('or', 'gold')];
        list.slice(0, 4).forEach(({ badge, tier }, i) =>
            this.time.delayedCall(delay + i * 2000, () => {
                if (!this.scene.isActive()) return;
                const med = medalOf(badge, tier),
                    single = badge.steps.length === 1;
                const label = single
                    ? L(`Haut fait : ${badge.name}`, `Achievement: ${badge.name}`)
                    : L(`Haut fait : ${badge.name} (${TIER[tier]})`, `Achievement: ${badge.name} (${TIER[tier]})`);
                const t = this.add
                    .text(0, 0, label, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#f3ead8' })
                    .setOrigin(0, 0.5);
                fit(t, W - 320, 44, 30, 16);
                t.setWordWrapWidth(null as unknown as number);
                const D = 84,
                    bw = t.width + D + 70,
                    bh = 92,
                    gr = this.add.graphics();
                gr.fillStyle(0x1d1530, 0.96)
                    .fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 26)
                    .lineStyle(4, 0xf0c24b, 1)
                    .strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 26);
                const mx = -bw / 2 + 20 + D / 2;
                const parts: Phaser.GameObjects.GameObject[] = [gr];
                if (this.textures.exists(med)) parts.push(this.add.image(mx, 0, med).setDisplaySize(D, D));
                if (this.textures.exists(`bd_${badge.id}`))
                    parts.push(this.add.image(mx, 0, `bd_${badge.id}`).setDisplaySize(D * 0.6, D * 0.6));
                t.setX(mx + D / 2 + 18);
                parts.push(t);
                const y = LAND ? 160 : Y.top + 130;
                const c = this.add
                    .container(W / 2, y - 40, parts)
                    .setDepth(1600)
                    .setAlpha(0);
                sfx('medaille');
                this.tweens.add({ targets: c, y, alpha: 1, duration: 300, ease: 'Back.out' });
                this.tweens.add({
                    targets: c,
                    alpha: 0,
                    y: y - 30,
                    delay: 3000,
                    duration: 300,
                    onComplete: () => c.destroy(),
                });
            }),
        );
    },

    /** Petit bandeau « Quête accomplie » en haut de l'écran. */
    questToasts(this: PlayScene, list: Quest[], delay = 0) {
        list.forEach((q, i) =>
            this.time.delayedCall(delay + i * 1600, () => {
                if (!this.scene.isActive()) return;
                const t = this.add
                    .text(
                        0,
                        0,
                        L(
                            `Quête accomplie : ${questText(q)}  ·  +${q.gems}`,
                            `Quest complete: ${questText(q)}  ·  +${q.gems}`,
                        ),
                        { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#2a1a04' },
                    )
                    .setOrigin(0.5);
                fit(t, W - 260, 44, 30, 16);
                t.setWordWrapWidth(null as unknown as number);
                const gem = this.add.image(t.width / 2 + 30, 0, 'gemme_verte').setDisplaySize(40, 40 * GEM_RATIO);
                t.setX(-22);
                gem.setX(t.width / 2 + 8);
                const bw = t.width + 100,
                    bh = 70,
                    gr = this.add.graphics();
                gr.fillStyle(0xf0c24b, 1)
                    .fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22)
                    .lineStyle(4, 0x6b4708, 1)
                    .strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
                const y = LAND ? 150 : Y.top + 120;
                const c = this.add
                    .container(W / 2, y - 40, [gr, t, gem])
                    .setDepth(1600)
                    .setAlpha(0);
                sfx('chime');
                this.tweens.add({ targets: c, y, alpha: 1, duration: 260, ease: 'Back.out' });
                this.tweens.add({
                    targets: c,
                    alpha: 0,
                    y: y - 30,
                    delay: 2600,
                    duration: 300,
                    onComplete: () => c.destroy(),
                });
            }),
        );
    },

    /** Perforant : un trait de lumière part de la cible, traverse jusqu'à la créature de 2e ligne derrière elle, puis jusqu'au
     *  Cœur s'il reste de l'excédent ; s'il est arrêté (PV ou Armure de la créature de derrière), il s'éteint sur elle. */
    async pierceFx(this: PlayScene, pp: ReturnType<typeof piercePath>, side: Side, tx: number, ty: number) {
        if (!pp || reducedMotion) return;
        const pts = [{ x: tx, y: ty }];
        if (pp.back) {
            const bv = this.creatures.get(pp.back.uid);
            if (bv) pts.push({ x: bv.x, y: bv.y });
        }
        if (pp.heart) {
            const hi = this.bars[(1 - side) as Side].heartIcon;
            pts.push({ x: hi.x, y: hi.y });
        }
        if (pts.length < 2) return;
        const col = 0xff7a40;
        const gfx = this.add
            .graphics()
            .setDepth(D.fly + 2)
            .setBlendMode('ADD');
        const head = this.add
            .image(tx, ty, 'spark')
            .setTint(col)
            .setBlendMode('ADD')
            .setDisplaySize(70, 70)
            .setDepth(D.fly + 3);
        const icon = this.textures.exists('i_perforant')
            ? this.add
                  .image(tx, ty - 10, 'i_perforant')
                  .setDisplaySize(64, 64)
                  .setDepth(D.fly + 4)
            : null;
        const draw = (upto: number, x: number, y: number) => {
            gfx.clear();
            for (const [w, c, al] of [
                [16, col, 0.3],
                [5, 0xffe6c0, 0.95],
            ] as const) {
                gfx.lineStyle(w, c, al);
                gfx.beginPath();
                gfx.moveTo(pts[0].x, pts[0].y);
                for (let k = 1; k <= upto; k++) gfx.lineTo(pts[k].x, pts[k].y);
                gfx.lineTo(x, y);
                gfx.strokePath();
            }
        };
        sfx('arrow');
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1],
                b = pts[i],
                p = { t: 0 };
            await tween(this, {
                targets: p,
                t: 1,
                duration: 190,
                ease: 'Sine.in',
                onUpdate: () => {
                    const x = a.x + (b.x - a.x) * p.t,
                        y = a.y + (b.y - a.y) * p.t;
                    head.setPosition(x, y);
                    draw(i - 1, x, y);
                },
            });
            const last = i === pts.length - 1;
            sparks(this, b.x, b.y, last && !pp.heart ? 0xb0b0b0 : col, last && !pp.heart ? 10 : 14);
            if (last && pp.heart) {
                sfx('heart');
                shake(this, 0.003);
            } else sfx('hit');
        }
        head.destroy();
        if (icon)
            void tween(this, { targets: icon, y: icon.y - 40, alpha: 0, duration: 500, ease: 'Sine.out' }).then(() =>
                icon.destroy(),
            );
        void tween(this, { targets: gfx, alpha: 0, duration: 350, delay: 120 }).then(() => gfx.destroy());
    },

    /** Bénédiction : rayon de lumière dorée, anneau qui s'élargit, étincelles qui montent, la carte s'élève. */
    async blessFx(this: PlayScene, v: CardView, col: number) {
        sfx('bless');
        const foot = v.y + v.cardH / 2;
        const beam = this.add
            .rectangle(v.x, foot, BOARD_CW * 0.9, foot + 40, 0xfff0b0)
            .setOrigin(0.5, 1)
            .setBlendMode('ADD')
            .setAlpha(0)
            .setDepth(930);
        beam.scaleX = 0.15;
        const core = this.add
            .rectangle(v.x, foot, BOARD_CW * 0.3, foot + 40, 0xffffff)
            .setOrigin(0.5, 1)
            .setBlendMode('ADD')
            .setAlpha(0)
            .setDepth(931);
        this.tweens.chain({
            targets: beam,
            tweens: [
                { alpha: 0.55, scaleX: 1, duration: 220, ease: 'Sine.out' },
                { alpha: 0, scaleX: 0.2, duration: 600, delay: 350, ease: 'Sine.in' },
            ],
            onComplete: () => beam.destroy(),
        });
        this.tweens.chain({
            targets: core,
            tweens: [
                { alpha: 0.8, duration: 160 },
                { alpha: 0, duration: 500, delay: 300 },
            ],
            onComplete: () => core.destroy(),
        });
        fx(this, 'fx_lumiere', v.x, v.y, BOARD_CW * 1.7, 80);
        for (const [d, w] of [
            [0, 10],
            [180, 6],
        ] as const) {
            const ring = this.add
                .circle(v.x, v.y, BOARD_CW * 0.5)
                .setStrokeStyle(w, col)
                .setDepth(935)
                .setScale(0.3)
                .setAlpha(1);
            this.tweens.add({
                targets: ring,
                scale: 1.7,
                alpha: 0,
                duration: 700,
                delay: 120 + d,
                ease: 'Sine.out',
                onComplete: () => ring.destroy(),
            });
        }
        const rise = this.add
            .particles(v.x, v.y + v.cardH * 0.3, 'spark', {
                x: { min: -BOARD_CW * 0.45, max: BOARD_CW * 0.45 },
                speedY: { min: -260, max: -120 },
                speedX: { min: -20, max: 20 },
                lifespan: { min: 500, max: 900 },
                scale: { start: 0.8, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [col, 0xffffff],
                blendMode: 'ADD',
                frequency: 18,
            })
            .setDepth(936);
        this.time.delayedCall(650, () => rise.stop());
        this.time.delayedCall(1600, () => rise.destroy());
        const y0 = v.y;
        await tween(this, { targets: v, y: y0 - 26, scale: 1.16, duration: 260, ease: 'Sine.out' });
        await tween(this, { targets: v, y: y0, scale: 1, duration: 320, ease: 'Bounce.out' });
        this.snapToSlot(v);
    },

    /** Rage : onde de choc rouge, explosion, la carte tremble et gonfle, l'écran secoue. */
    /** Le Cœur de cristal tombe à 0 : il éclate (projectiles.heartShatter), il ne reste que le cadre vide. */
    heartBreak(this: PlayScene, h: Phaser.GameObjects.Image, hx: number, hy: number, d: number) {
        const size = h.displayWidth * (h.parentContainer?.scale ?? 1),
            hs = h.displayWidth;
        h.setAlpha(0);
        floatNum(this, hx, hy - 70, d);
        heartShatter(this, hx, hy, size, () => {
            h.setTexture('coeur_vide').setDisplaySize(hs, hs).clearTint();
            this.tweens.add({ targets: h, alpha: 1, duration: ms(300), delay: ms(150) });
        });
    },

    /** Émoji de rage qui jaillit au-dessus de la créature, tremble de colère puis s'efface. */
    rageEmoji(this: PlayScene, x: number, y: number, size: number) {
        if (!this.textures.exists('fx_rage')) return;
        const e = this.add
            .image(x, y + size * 0.3, 'fx_rage')
            .setDepth(940)
            .setAlpha(0);
        const k = size / Math.max(e.width, e.height);
        e.setScale(k * 0.2);
        this.tweens.chain({
            targets: e,
            tweens: [
                { scale: k * 1.15, alpha: 1, y, duration: ms(220), ease: 'Back.out' },
                { angle: { from: -9, to: 9 }, duration: ms(60), yoyo: true, repeat: 4 },
                {
                    scale: k * 0.9,
                    alpha: 0,
                    y: y - size * 0.35,
                    angle: 0,
                    duration: ms(380),
                    delay: ms(250),
                    ease: 'Sine.in',
                },
            ],
            onComplete: () => e.destroy(),
        });
    },

    async rageFx(this: PlayScene, v: CardView, col: number) {
        sfx('rage');
        shake(this, 0.009);
        const boom = this.add.image(v.x, v.y, 'fx_explosion').setTint(0xff5a30).setDepth(930).setAlpha(0);
        const base = (BOARD_CW * 1.7) / Math.max(boom.width, boom.height);
        boom.setScale(base * 0.3);
        this.tweens.chain({
            targets: boom,
            tweens: [
                { scale: base * 1.1, alpha: 1, duration: 140, ease: 'Back.out' },
                { scale: base * 1.35, alpha: 0, angle: 20, duration: 480, ease: 'Sine.in' },
            ],
            onComplete: () => boom.destroy(),
        });
        for (const [d, w] of [
            [0, 14],
            [110, 8],
            [220, 5],
        ] as const) {
            const ring = this.add
                .circle(v.x, v.y, BOARD_CW * 0.45)
                .setStrokeStyle(w, d ? 0xffa040 : col)
                .setDepth(935)
                .setScale(0.2);
            this.tweens.add({
                targets: ring,
                scale: 2,
                alpha: 0,
                duration: 520,
                delay: d,
                ease: 'Cubic.out',
                onComplete: () => ring.destroy(),
            });
        }
        const flash = this.add
            .rectangle(v.x, v.y, v.cardW * 1.02, v.cardH * 1.02, 0xff2a10)
            .setBlendMode('ADD')
            .setDepth(D.fly + 1)
            .setAlpha(0.85);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            duration: 700,
            ease: 'Sine.in',
            onComplete: () => flash.destroy(),
        });
        sparks(this, v.x, v.y, col, 30, 620);
        sparks(this, v.x, v.y, 0xffc060, 16, 420);
        this.rageEmoji(v.x, v.y - v.cardH * 0.1, BOARD_CW * 0.62);
        // vapeur de colère : bouffées qui montent des épaules
        const fume = this.add
            .particles(v.x, v.y - v.cardH * 0.35, 'spark', {
                x: { min: -BOARD_CW * 0.4, max: BOARD_CW * 0.4 },
                speedY: { min: -200, max: -90 },
                lifespan: 600,
                scale: { start: 0.6, end: 1.6 },
                alpha: { start: 0.5, end: 0 },
                tint: 0xff7050,
                frequency: 30,
            })
            .setDepth(936);
        this.time.delayedCall(700, () => fume.stop());
        this.time.delayedCall(1400, () => fume.destroy());
        v.setDepth(D.fly);
        await tween(this, { targets: v, scale: 1.28, duration: 120, ease: 'Back.out' });
        await tween(this, { targets: v, angle: { from: -7, to: 7 }, duration: 50, yoyo: true, repeat: 4 });
        await tween(this, { targets: v, scale: 1, angle: 0, duration: 260, ease: 'Back.out' });
        v.setDepth(D.board);
        this.snapToSlot(v);
    },

    /** Croissance (début de manche) : la carte pulse, éclat de renfort, « +1 ATQ » vert qui monte. */
    growPop(this: PlayScene, v: CardView, atk: number, hp: number) {
        fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.2);
        this.tweens.add({ targets: v, scale: 1.14, duration: ms(180), yoyo: true, repeat: 1, ease: 'Sine.inOut' });
        sparks(this, v.x, v.y + v.cardH * 0.2, 0x8dff9a, 14, 300);
        if (reducedMotion) return;
        const parts = [
            ...(atk > 0 ? [L(`+${atk} ATQ`, `+${atk} ATK`)] : []),
            ...(hp > 0 ? [L(`+${hp} PV`, `+${hp} HP`)] : []),
        ];
        const t = text(this, v.x, v.y - v.cardH * 0.2, parts.join('  '), 52, '#8dff9a')
            .setDepth(950)
            .setScale(0.5);
        this.tweens.chain({
            targets: t,
            tweens: [
                { scale: 1.15, duration: 170, ease: 'Back.out' },
                { y: t.y - 120, alpha: 0, scale: 1, duration: 950, delay: 250, ease: 'Sine.in' },
            ],
            onComplete: () => t.destroy(),
        });
    },

    /** Endormie par un effet : des « z » s'envolent de la carte, petit tintement magique. */
    sleepPop(this: PlayScene, v: CardView) {
        sfx('magic');
        this.tweens.add({ targets: v, scale: 0.92, duration: ms(160), yoyo: true, ease: 'Sine.inOut' });
        if (reducedMotion) return;
        for (let i = 0; i < 3; i++) {
            const z = this.add
                .image(v.x - BOARD_CW * 0.15, v.y - v.cardH * 0.1, 'i_sommeil')
                .setDepth(930)
                .setAlpha(0);
            const sc = (BOARD_CW * (0.3 + i * 0.1)) / z.width;
            z.setScale(sc * 0.3);
            this.tweens.chain({
                targets: z,
                tweens: [
                    {
                        alpha: 1,
                        scale: sc,
                        x: z.x + BOARD_CW * (0.15 + i * 0.12),
                        y: z.y - BOARD_CW * (0.3 + i * 0.25),
                        duration: 380,
                        delay: i * 180,
                        ease: 'Back.out',
                    },
                    { alpha: 0, y: `-=${BOARD_CW * 0.4}`, x: `+=${BOARD_CW * 0.15}`, duration: 500, ease: 'Sine.in' },
                ],
                onComplete: () => z.destroy(),
            });
        }
        sparks(this, v.x, v.y, 0xb8c4ff, 12, 260);
    },

    /** Cotillons : confettis de couleur qui tombent en tournoyant pendant quelques secondes. */
    confetti(this: PlayScene) {
        if (reducedMotion) return;
        const colors = [0xf0c24b, 0xff5a5a, 0x5ad1ff, 0x8dff7a, 0xd48cff, 0xffffff];
        const e = this.add
            .particles(0, -30, 'confetti', {
                x: { min: 0, max: W },
                lifespan: 4200,
                speedY: { min: 220, max: 520 },
                speedX: { min: -120, max: 120 },
                gravityY: 160,
                rotate: { start: 0, end: 720 },
                scaleX: { start: 1, end: 0.3 },
                scaleY: { min: 0.6, max: 1.2 },
                tint: colors,
                alpha: { start: 1, end: 0.6 },
                quantity: 4,
                frequency: 40,
            })
            .setDepth(1150);
        // deux canons latéraux
        const burst = (x: number, ang: [number, number]) => {
            const b = this.add
                .particles(x, H * 0.75, 'confetti', {
                    angle: { min: ang[0], max: ang[1] },
                    speed: { min: 700, max: 1300 },
                    gravityY: 900,
                    lifespan: 2600,
                    rotate: { start: 0, end: 900 },
                    tint: colors,
                    quantity: 60,
                    emitting: false,
                })
                .setDepth(1150);
            b.explode(70);
            this.time.delayedCall(3000, () => b.destroy());
        };
        burst(0, [-80, -50]);
        burst(W, [-130, -100]);
        sfx('pack');
        this.time.delayedCall(2600, () => e.stop());
        this.time.delayedCall(7200, () => e.destroy());
    },
};
