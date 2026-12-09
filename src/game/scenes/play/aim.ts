// Flèche de visée : de la créature (ou de la carte posée) vers sa cible, avec mire, sens interdit et rétraction.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import { heroOf, pushTarget, slotFree } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { CardView } from '../../card.ts';
import { sfx } from '../../audio.ts';
import { elemOf } from '../../elements.ts';
import { fx, H, LAND, ms, reducedMotion, text, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { slotSpell } from './marks.ts';
import { type Side, cid, BOARD_CW, HAND_CW, slotX, rowY, D } from './shared.ts';

export const aimMethods = {
    startAim(this: PlayScene, key: string, row: 0 | 1, slot: number, push?: -1 | 1 | 'v') {
        this.clearAim();
        // la carte quitte la main et se pose sur son emplacement ; son effet d'entrée attend qu'on touche sa cible
        const hv = this.hand.get(key);
        const x = slotX(slot),
            y = rowY(true, row);
        const ghost = new CardView(this, cid(key), BOARD_CW, { compact: true, still: true })
            .setPosition(hv?.x ?? x, hv?.y ?? y)
            .setDepth(D.fly - 1)
            .setGlow(0xf0c24b, true);
        if (hv) {
            this.tweens.killTweensOf(hv);
            hv.setVisible(false);
        }
        this.tweens.add({
            targets: ghost,
            x,
            y,
            duration: reducedMotion ? 0 : ms(220),
            ease: 'Cubic.out',
            onComplete: () => {
                if (!reducedMotion) fx(this, 'fx_poussiere', x, y + ghost.cardH * 0.3, BOARD_CW * 1.3);
            },
        });
        this.aimPlace = { key, row, slot, push, ghost };
        // emplacement occupé : la créature en place glisse tout de suite sur sa nouvelle case (comme une fois la carte jouée)
        this.pushPreview = null;
        const occ = push ? this.g.players[this.me].board.find((c) => c.row === row && c.slot === slot) : undefined;
        const sh = occ ? this.aimShift(occ) : null,
            ov = occ ? this.creatures.get(occ.uid) : undefined;
        if (sh && ov) {
            this.tweens.killTweensOf(ov);
            this.tweens.add({
                targets: ov,
                x: slotX(sh.slot),
                y: rowY(true, sh.row),
                duration: reducedMotion ? 0 : ms(200),
                ease: 'Cubic.out',
            });
        }
        this.selHand = key;
        this.selAtt = null;
        this.selMove = null;
        this.selPower = false;
        sfx('place');
        void this.refresh().then(() => {
            if (this.tuto && this.aimPlace) this.tutoShow();
        });
    },

    /** Pendant la visée d'un effet d'entrée posé sur un emplacement occupé : où la créature déjà là est poussée. */
    aimShift(this: PlayScene, c: { row: 0 | 1; slot: number }): { row: 0 | 1; slot: number } | null {
        const a = this.aimPlace;
        if (!a?.push || c.row !== a.row || c.slot !== a.slot) return null;
        const me = this.g.players[this.me];
        if (a.push === 'v') return slotFree(me, 1 - a.row, a.slot) ? { row: (1 - a.row) as 0 | 1, slot: a.slot } : null;
        const to = pushTarget(me, a.row, a.slot, a.push);
        return to === null ? null : { row: a.row, slot: to };
    },

    /** Visée abandonnée : la carte revient dans la main. `played` : le coup part, la carte est déjà à sa place. */
    clearAim(this: PlayScene, played = false) {
        if (!this.aimPlace) return;
        const { key, ghost } = this.aimPlace;
        this.tweens.killTweensOf(ghost);
        const hv = this.hand.get(key);
        if (hv) {
            // jouée : la carte de main prend la place de la carte posée (toujours visible) et lance son effet depuis son emplacement
            if (played)
                hv.setPosition(ghost.x, ghost.y)
                    .setScale(BOARD_CW / HAND_CW)
                    .setAngle(0)
                    .setAlpha(1)
                    .setVisible(true);
            else
                hv.setPosition(ghost.x, ghost.y)
                    .setScale(BOARD_CW / HAND_CW)
                    .setVisible(true);
        }
        ghost.destroy();
        this.aimPlace = null;
        if (this.tuto && !played) this.time.delayedCall(0, () => this.tutoShow()); // le repère du tutoriel revient sur la main
    },

    /** Cible valable sous le pointeur pendant la visée : créature ennemie en surbrillance, ou le Cœur (portrait / cœurs). */
    aimTargetAt(
        this: PlayScene,
        x: number,
        y: number,
    ): { target: number | 'heart'; x: number; y: number; ally?: boolean } | null {
        const t = this.validTargets(),
            opp = (1 - this.me) as Side;
        let hit: { target: number | 'heart'; x: number; y: number; ally?: boolean } | null = null;
        for (const side of [opp, this.me])
            this.g.players[side].board.forEach((c, idx) => {
                const v = this.creatures.get(c.uid);
                if (!hit && v && t.creatures.has(c.uid) && v.getBounds().contains(x, y))
                    hit = { target: idx, x: v.x, y: v.y, ally: side === this.me };
            });
        if (!hit && t.heart) {
            const b = this.bars[opp];
            if (b.power.getBounds().contains(x, y) || b.zone.getBounds().contains(x, y))
                hit = { target: 'heart', x: b.heartIcon.x, y: b.heartIcon.y }; // on vise le Cœur, pas le portrait
        }
        return hit;
    },

    /** Désélection : la flèche affichée repart vers sa base en un éclair (rien si aucune flèche n'était visible). */
    retractAim(this: PlayScene): boolean {
        const src = this.aimSource(),
            end = this.aimEnd;
        if (!src || !end || (!LAND && !this.aimDrag)) return false;
        this.aimRetract = { sx: src.x, sy: src.y, fx: end.x, fy: end.y, t0: this.time.now };
        return true;
    },

    /** Clic dans le vide avec une flèche : une petite onomatopée de BD surgit là où on a cliqué. */
    onomatopoeia(this: PlayScene, x: number, y: number) {
        const words = [
            L('Rien !', 'Nothing!'),
            L('Raté !', 'Missed!'),
            L('Aïe !', 'Ouch!'),
            L('Oups !', 'Oops!'),
            L('Pouf !', 'Poof!'),
            L('Dans le vent !', 'Whiff!'),
        ];
        const w = words[Math.floor(Math.random() * words.length)];
        x = Math.max(180, Math.min(W - 180, x));
        y = Math.max(120, Math.min(H - 60, y)); // jamais coupée par le bord
        const t = text(this, x, y, w, 46, '#ffe08a')
            .setDepth(D.fly + 6)
            .setStroke('#24120a', 10)
            .setAngle(Math.random() * 16 - 8)
            .setScale(0.3);
        this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.out' });
        this.tweens.add({
            targets: t,
            y: y - 70,
            alpha: 0,
            delay: 380,
            duration: 420,
            ease: 'Sine.in',
            onComplete: () => t.destroy(),
        });
    },

    /** D'où part la flèche de visée : la créature qui attaque, le portrait (pouvoir), le sort choisi en main, ou la
     *  créature qui vient d'être posée et attend la cible de son effet. Rien si aucune cible n'est à choisir. */
    aimSource(this: PlayScene): { x: number; y: number } | null {
        if (this.selAtt !== null) {
            const v = this.creatures.get(this.selAtt);
            return v ? { x: v.x, y: v.y - 20 } : null;
        }
        if (this.aimPlace) return { x: this.aimPlace.ghost.x, y: this.aimPlace.ghost.y - 20 };
        if (this.selPower && heroOf(this.g.players[this.me]).power.target !== 'none') {
            const pw = this.bars[this.me].power;
            return { x: pw.x, y: pw.y };
        }
        if (this.selHand) {
            const c = CARD_BY_ID[cid(this.selHand)],
                v = this.hand.get(this.selHand);
            if (((c.kind === 'spell' && c.target !== 'none') || c.kind === 'creature') && v && !v.meta.dragging)
                return { x: v.x, y: v.y - 40 };
        }
        return null;
    },

    /** Le pointeur est sur le plateau (une créature, une case, un portrait) sans cible valide : le coup n'y est pas possible. */
    blockedAt(this: PlayScene, x: number, y: number): boolean {
        for (const v of this.creatures.values()) if (v.active && v.getBounds().contains(x, y)) return true;
        const hw = BOARD_CW / 2 + 6,
            hh = (BOARD_CW * 4) / 3 / 2 + 6;
        for (const mine of [true, false])
            for (const row of [0, 1])
                for (let sl = 0; sl < CONFIG.ROW_SIZE; sl++)
                    if (Math.abs(x - slotX(sl)) < hw && Math.abs(y - rowY(mine, row)) < hh) return true;
        return this.bars.some((b) => b.power.getBounds().contains(x, y));
    },

    /** Pose d'une créature choisie en main, ou déplacement d'une créature : emplacement libre visé (la flèche s'y accroche). */
    placeTargetAt(this: PlayScene, x: number, y: number): { x: number; y: number; place: true } | null {
        // créature choisie sur le plateau (glissée ou cliquée) et encore libre de bouger : un emplacement libre (bleu) est une cible
        if (this.selMove !== null && !this.selHand) {
            const f = this.freeSlotAt(x, y);
            return f ? { x: slotX(f.slot), y: rowY(true, f.row), place: true } : null;
        }
        if (!this.selHand || this.aimPlace) return null;
        const card = CARD_BY_ID[cid(this.selHand)];
        // sort de marque : l'emplacement vide visé (chez moi ou chez l'adversaire) est une cible, pas un « interdit »
        const kind = slotSpell(card);
        if (kind) {
            const m = this.markSpotAt(card, x, y);
            const mine = kind === 'allySlot';
            return m ? { x: slotX(m.slot, mine), y: rowY(mine, m.row), place: true } : null;
        }
        if (card.kind !== 'creature') return null;
        const f = this.spotAt(x, y);
        return f ? { x: slotX(f.slot), y: rowY(true, f.row), place: true } : null;
    },

    /** Dessine la flèche de visée : une courbe de chevrons dorés qui défilent, rouge avec une mire quand elle vise une cible. */
    drawAim(this: PlayScene) {
        const gx = this.aimGfx;
        if (!gx) return;
        gx.clear();
        this.noEntry?.setVisible(false);
        const was = this.aimEnd;
        this.aimEnd = null;
        // pose d'une créature choisie en main (ordinateur) : survoler une créature en place montre où elle sera poussée
        const hv = this.selHand ? this.hand.get(this.selHand) : undefined;
        const placing =
            LAND &&
            !this.touchPtr &&
            !this.busy &&
            !this.aimPlace &&
            this.g.active === this.me &&
            this.g.winner === null &&
            !!this.selHand &&
            CARD_BY_ID[cid(this.selHand)].kind === 'creature' &&
            !!hv &&
            !hv.meta.dragging;
        if (placing) {
            this.previewPush(this.spotAt(this.aimPtr.x, this.aimPtr.y));
            this.aimPushing = true;
        } else if (this.aimPushing) {
            this.aimPushing = false;
            if (!hv?.meta.dragging) this.previewPush(null);
        }
        const now = this.time.now;
        const live =
            this.busy ||
            this.g.active !== this.me ||
            this.g.winner !== null ||
            ((!LAND || this.touchPtr) && !this.aimDrag)
                ? null
                : this.aimSource();
        let src = live,
            ex = this.aimPtr.x,
            ey = this.aimPtr.y,
            t: ReturnType<typeof this.aimTargetAt> | ReturnType<typeof this.placeTargetAt> = null;
        const r = this.aimRetract;
        if (r && (live || this.busy || now - r.t0 >= 90))
            this.aimRetract = null; // fini, ou une nouvelle visée commence
        else if (r) {
            const e = ((now - r.t0) / 90) ** 2;
            src = { x: r.sx, y: r.sy };
            ex = r.fx + (r.sx - r.fx) * e;
            ey = r.fy + (r.sy - r.fy) * e;
        }
        if (!src) return;
        if (src === live) t = this.aimTargetAt(ex, ey) ?? this.placeTargetAt(ex, ey);
        // le bout de la flèche reste sous le pointeur (pas de saut vers la cible) ; la cible survolée a sa mire
        const key = t ? `${t.x},${t.y}` : '';
        const since = was && was.key === key ? was.since : now;
        // rien à faire ici (carte adverse sous une créature à poser, case pleine, cible non valide) : sens interdit
        if (!t && src === live && this.noEntry && this.blockedAt(ex, ey)) {
            this.noEntry.setPosition(ex + 34, ey - 34).setVisible(true);
        }
        if (key && src === live && was?.key !== key && !this.pushPreview) sfx('hover'); // la mire se pose sur une nouvelle cible : petit déclic (glissement si une créature se pousse)
        this.aimEnd = { x: ex, y: ey, t: now, key, since };
        const x0 = src.x,
            y0 = src.y;
        const dist = Math.hypot(ex - x0, ey - y0);
        if (dist < 60) return;
        // couleurs : face, tranche (dessous en relief), reflet — or neutre, rouge ennemi, vert allié, or pâle pour poser
        // attaque ou sort de poison : flèche vert acide (vert venin, plus jaune que le vert « allié ») dès qu'elle vise un ennemi
        const srcId =
            this.selAtt !== null
                ? this.g.players[this.me].board.find((c) => c.uid === this.selAtt)?.cardId
                : this.selHand && !this.aimPlace
                  ? cid(this.selHand)
                  : undefined;
        const venom =
            !!srcId &&
            (['poison', 'crachat', 'fleche_poison'].includes(elemOf(srcId)) ||
                CARD_BY_ID[srcId]?.keywords.includes('venin'));
        const pal = !t
            ? [0xffc23a, 0xa05a0a, 0xfff2b8]
            : 'place' in t
              ? [0xf6cf55, 0x94650e, 0xfff6d0]
              : t.ally
                ? [0x5ad66e, 0x1e7434, 0xd4ffd9]
                : venom
                  ? [0xa8e82a, 0x3f6a0c, 0xf0ffc0]
                  : [0xff5038, 0x8c1a0e, 0xffc6b8];
        const [col, side, light] = pal,
            ink = 0x24120a;
        const mx = (x0 + ex) / 2,
            my = (y0 + ey) / 2 - Math.min(140, dist * 0.22);
        const at = (k: number) => ({
            x: (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * ex,
            y: (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * ey,
        });
        const dir = (k: number) => {
            const a = at(Math.max(0, k - 0.01)),
                b = at(Math.min(1, k + 0.01)),
                l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
        };
        // une forme (points en repère local : u le long de la flèche, v en travers) posée en k, taille s, décalée de (ox, oy)
        const shape = (pts: number[][], k: number, s: number, sc: number, ox: number, oy: number, c: number, a = 1) => {
            const p = at(k),
                d = dir(k);
            gx.fillStyle(c, a);
            gx.fillPoints(
                pts.map(
                    ([u, v]) =>
                        new Phaser.Math.Vector2(
                            p.x + ox + (d.x * u - d.y * v) * s * sc,
                            p.y + oy + (d.y * u + d.x * v) * s * sc,
                        ),
                ),
                true,
            );
        };
        // relief en aplats : contour sombre, tranche décalée vers le bas, face, reflet clair sur la moitié haute
        const solid = (pts: number[][], hi: number[][], k: number, s: number) => {
            const depth = s * 0.22;
            shape(pts, k, s, 1.16, 0, depth, ink, 0.9);
            shape(pts, k, s, 1.16, 0, 0, ink, 0.9);
            shape(pts, k, s, 1, 0, depth, side);
            shape(pts, k, s, 1, 0, 0, col);
            shape(hi, k, s, 1, 0, 0, light, 0.85);
        };
        const HEAD = [
            [1, 0],
            [-0.5, -1],
            [-0.22, 0],
            [-0.5, 1],
        ];
        const HEAD_HI = [
            [0.8, -0.08],
            [-0.34, -0.82],
            [-0.17, -0.08],
        ];
        // corps : un seul ruban qui s'étire de la source à la pointe (fin au départ, large au bout), en relief comme la pointe
        const headK = 1 - 50 / dist,
            N = 28;
        const band = (w0: number, w1: number, ox: number, oy: number, c: number, a: number, off = 0) => {
            const L: Phaser.Math.Vector2[] = [],
                R: Phaser.Math.Vector2[] = [];
            for (let i = 0; i <= N; i++) {
                const k = (i / N) * headK,
                    p = at(k),
                    d = dir(k),
                    n = { x: -d.y, y: d.x },
                    w = w0 + (w1 - w0) * (i / N);
                const up = n.y <= 0 ? 1 : -1; // côté « haut » de l'écran, pour le reflet
                const a1 = off ? off * up * w : w / 2,
                    a2 = off ? (off - 0.22) * up * w : -w / 2;
                L.push(new Phaser.Math.Vector2(p.x + ox + n.x * a1, p.y + oy + n.y * a1));
                R.push(new Phaser.Math.Vector2(p.x + ox + n.x * a2, p.y + oy + n.y * a2));
            }
            gx.fillStyle(c, a);
            gx.fillPoints([...L, ...R.reverse()], true);
        };
        const W0 = 14,
            W1 = 38,
            depth = 7;
        // base : un disque en relief d'où part la flèche (pas de pointe fine qui flotte sur la carte)
        const b0 = at(0),
            BR = 22;
        gx.fillStyle(ink, 0.9);
        gx.fillCircle(b0.x, b0.y + depth, BR + 5);
        gx.fillCircle(b0.x, b0.y, BR + 5);
        gx.fillStyle(side, 1);
        gx.fillCircle(b0.x, b0.y + depth, BR);
        band(W0 + 9, W1 + 10, 0, depth, ink, 0.9);
        band(W0 + 9, W1 + 10, 0, 0, ink, 0.9);
        band(W0, W1, 0, depth, side, 1);
        band(W0, W1, 0, 0, col, 1);
        band(W0, W1, 0, 0, light, 0.7, 0.36); // reflet le long du bord haut
        gx.fillStyle(col, 1);
        gx.fillCircle(b0.x, b0.y, BR);
        gx.fillStyle(light, 0.8);
        gx.fillCircle(b0.x - BR * 0.25, b0.y - BR * 0.3, BR * 0.45);
        gx.fillStyle(side, 1);
        gx.fillCircle(b0.x, b0.y + 2, BR * 0.32);
        // quelques segments marqués, toujours en même nombre : ils s'allongent quand la flèche s'étire
        gx.lineStyle(3, side, 0.75);
        for (let i = 1; i <= 4; i++) {
            const k = (i / 5) * headK,
                p = at(k),
                d = dir(k),
                n = { x: -d.y, y: d.x },
                w = (W0 + (W1 - W0) * (i / 5)) / 2;
            gx.lineBetween(p.x + n.x * w, p.y + n.y * w, p.x - n.x * w, p.y - n.y * w);
        }
        solid(HEAD, HEAD_HI, headK, 58);
        if (t) {
            // mire sur la cible
            const grow = 1 - (1 - Math.min(1, (now - since) / 180)) ** 3; // la mire se referme sur la cible
            const pulse = (1 + 0.5 * (1 - grow)) * (1 + 0.06 * Math.sin(now / 90));
            gx.lineStyle(12, ink, 0.85 * grow);
            gx.strokeCircle(t.x, t.y + 4, 62 * pulse);
            gx.lineStyle(8, side, grow);
            gx.strokeCircle(t.x, t.y + 4, 62 * pulse);
            gx.lineStyle(8, col, grow);
            gx.strokeCircle(t.x, t.y, 62 * pulse);
            gx.lineStyle(3, light, 0.9 * grow);
            gx.strokeCircle(t.x, t.y - 2, 60 * pulse);
        }
    },

    attack(this: PlayScene, target: number | 'heart') {
        this.aimDrag = false;
        this.aimGfx?.clear();
        const att = this.g.players[this.me].board.findIndex((c) => c.uid === this.selAtt);
        if (att < 0) return;
        this.run({ type: 'attack', attacker: att, target });
    },
};
