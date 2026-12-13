// Interactions du joueur : cartes en main, créatures, Cœur, pouvoir, défausse imposée, déplacement, rappel.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import {
    powerAims,
    canMove as canMoveC,
    twoTargets,
    isAimed,
    costOf,
    freeSlots,
    isReady,
    heroOf,
    legalActions,
} from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import type { Action, Creature } from '../../../types.ts';
import { CardView, showPreview, tapOrHold } from '../../card.ts';
import { sfx } from '../../audio.ts';
import { fit, fx, H, LAND, ms, reducedMotion, shake, TAP_SLOP, text, tween, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, cid, handIndexOf, BOARD_CW, HAND_CW, PILE_CW, CX, Y, slotX, rowY, D } from './shared.ts';
import { slotSpell } from './marks.ts';

export const inputMethods = {
    setupHandCard(this: PlayScene, v: CardView, firstKey: string) {
        // la clé de l'exemplaire peut changer (un autre exemplaire de la même carte quitte la main) : toujours la relire
        v.meta.key = firstKey;
        const key = () => v.meta.key as string;
        tapOrHold(
            v,
            () => cid(key()),
            (afterHold) => {
                if (this.busy || v.meta.dragged) return;
                // défausse imposée : toucher choisit la carte (ou la reprend), le bouton « Jeter » confirme
                if (this.mustDiscard()) {
                    if (!afterHold) {
                        this.selHand = this.selHand === key() ? null : key();
                        sfx(this.selHand ? 'card' : 'click');
                        void this.refresh();
                    }
                    return;
                }
                const g = this.g;
                const can =
                    g.active === this.me && g.winner === null && costOf(g, cid(key())) <= g.players[this.me].mana;
                if (afterHold && !can) return; // simple consultation de la carte : rien à faire
                this.selAtt = null;
                this.selMove = null;
                this.selHand = can && (afterHold || this.selHand !== key()) ? key() : null; // après l'aperçu : la carte est prête à poser
                sfx(this.selHand ? 'card' : can ? 'click' : 'nope');
                void this.refresh();
            },
            380,
            true,
            undefined,
            () => this.handLive(key()),
        );
        v.on('dragstart', () => {
            v.meta.dragged = 0;
            if (this.busy) return;
            // défausse imposée : on peut aussi glisser la carte sur sa défausse
            if (this.mustDiscard()) {
                v.meta.dragging = 2;
                this.dragCur = true;
                this.selHand = key();
                void this.refresh();
                v.setDepth(D.fly).setAngle(0);
                return;
            }
            if (!this.canPlay(key())) return;
            v.meta.dragging = 1;
            this.dragCur = true;
            this.selHand = key();
            this.selAtt = null;
            void this.refresh();
            v.setDepth(D.fly).setAngle(0);
        });
        v.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => {
            if (!v.meta.dragging) return;
            v.meta.dragged = 1;
            v.setPosition(x, y).setScale(0.9);
            if (v.meta.dragging === 2) {
                this.discardHover(this.overDiscard(x, y));
                return;
            }
            if (CARD_BY_ID[cid(key())].kind === 'creature') this.previewPush(this.spotAt(x, y));
        });
        v.on('dragend', (p: Phaser.Input.Pointer) => {
            if (!v.meta.dragging) return;
            const discarding = v.meta.dragging === 2;
            v.meta.dragging = 0;
            this.dragCur = false;
            this.syncCursor();
            this.time.delayedCall(0, () => {
                v.meta.dragged = 0;
            });
            if (discarding) {
                this.discardHover(false);
                if (v.meta.dragged && this.overDiscard(p.worldX, p.worldY) && this.mustDiscard()) {
                    this.selHand = key();
                    this.discardSelected();
                } else if (v.meta.dragged) {
                    this.selHand = null;
                    void this.refresh();
                }
                return;
            }
            if (!v.meta.dragged) return;
            const c = CARD_BY_ID[cid(key())];
            const spot =
                c.kind === 'creature'
                    ? (this.spotAt(p.worldX, p.worldY) ?? this.nearestFree(p.worldX, p.worldY))
                    : null;
            this.previewPush(null);
            const markSpot = slotSpell(c) ? this.markSpotAt(c, p.worldX, p.worldY) : null;
            if (spot) {
                this.playCard(
                    key(),
                    { row: spot.row, slot: spot.slot, push: (spot as { push?: -1 | 1 | 'v' }).push },
                    true,
                );
            } else if (slotSpell(c)) {
                // sort de marque : lâché sur un emplacement vide visé, sinon il revient en main
                if (markSpot) this.playCard(key(), { row: markSpot.row, slot: markSpot.slot }, true);
                else void this.refresh();
            } else if (c.kind === 'spell' && c.target !== 'none') {
                const t = this.validTargets();
                const hit = [...this.creatures.values()].find(
                    (cv) =>
                        t.creatures.has(cv.meta.uid as number) &&
                        Math.abs(cv.x - p.worldX) < BOARD_CW / 2 &&
                        Math.abs(cv.y - p.worldY) < BOARD_CW * 0.67,
                );
                if (hit) {
                    const s2 = this.second?.key === key() ? this.second : null;
                    this.playCard(
                        key(),
                        s2 ? { target: s2.first, target2: hit.meta.idx as number } : { target: hit.meta.idx as number },
                        true,
                    );
                } else void this.refresh();
            } else if (c.kind === 'spell' && p.worldY < (LAND ? Y.hand - 160 : Y.buttons - 60)) {
                this.playCard(key(), {}, true);
            } else void this.refresh();
        });
    },

    /** Aperçu plein écran d'une carte ; le toucher suivant le referme. */
    openPreview(this: PlayScene, id: string, uid?: number) {
        const close = showPreview(this, id, 1000, uid !== undefined ? this.boardLive(uid) : undefined);
        // un toucher (pas un glisser : on peut faire pivoter la carte) referme l'aperçu
        const onUp = (p: Phaser.Input.Pointer) => {
            if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < TAP_SLOP) {
                this.input.off('pointerup', onUp);
                close();
            }
        };
        this.time.delayedCall(0, () => this.input.on('pointerup', onUp));
    },

    /** Une carte, une créature ou le pouvoir est sélectionné (le bouton « Annuler » est alors visible). */
    hasSelection(this: PlayScene): boolean {
        return this.selAtt !== null || this.selHand !== null || this.selMove !== null || this.selPower;
    },

    /** Le joueur est en train de choisir une cible (sélection en cours, ou carte posée qui attend sa cible). */
    choosingTarget(this: PlayScene): boolean {
        return this.hasSelection() || !!this.aimPlace;
    },

    canPlay(this: PlayScene, key: string) {
        const g = this.g;
        if (g.active !== this.me || g.winner !== null) return false;
        return legalActions(g).some((a) => a.type === 'play' && g.players[this.me].hand[a.handIdx] === cid(key));
    },

    onCreature(this: PlayScene, uid: number) {
        if (this.busy) return;
        const g = this.g;
        const v = this.creatures.get(uid);
        if (!v) return;
        const side = v.meta.side as Side,
            idx = v.meta.idx as number;
        if (g.active !== this.me || g.winner !== null) {
            if (!LAND) this.openPreview(v.card.id, uid);
            return;
        }
        const t = this.validTargets();
        if (this.aimPlace) {
            if (side !== this.me && t.creatures.has(uid)) {
                const a = this.aimPlace;
                this.clearAim(true);
                this.playCard(a.key, { row: a.row, slot: a.slot, push: a.push, target: idx }, true);
            }
            return;
        }
        if (this.selHand && t.creatures.has(uid)) {
            const s2 = this.second?.key === this.selHand ? this.second : null;
            this.playCard(this.selHand, s2 ? { target: s2.first, target2: idx } : { target: idx });
            return;
        }
        if (this.selPower) {
            const pw = heroOf(g.players[this.me]).power;
            if (t.creatures.has(uid) && pw.target === 'each') {
                // une cible par effet : on la note, puis la suivante ; la dernière lance le pouvoir
                this.powerPicks.push(idx);
                this.fillPowerPicks();
                if (this.powerPicks.length >= powerAims(pw).length)
                    this.run({ type: 'power', aims: [...this.powerPicks] });
                else {
                    sfx('click');
                    void this.refresh();
                }
            } else if (t.creatures.has(uid)) this.run({ type: 'power', idx });
            else {
                this.selPower = false;
                void this.refresh();
            }
            return;
        }
        if (side !== this.me) {
            if (this.selAtt !== null && t.creatures.has(uid)) this.attack(idx);
            else if (!LAND) this.openPreview(v.card.id, uid); // rien à faire dessus : on la montre en grand (un toucher referme)
            return;
        }
        // une de mes créatures : on la sélectionne (attaque si elle est prête, déplacement / rappel sinon)
        this.selHand = null;
        const c = g.players[side].board[idx];
        const again = this.selAtt === uid || this.selMove === uid;
        this.selAtt = !again && c && isReady(g, c) ? uid : null;
        this.selMove = !again && c ? uid : null;
        sfx('click');
        void this.refresh();
    },

    onHeart(this: PlayScene, side: Side) {
        if (this.busy || side === this.me || this.selAtt === null) return;
        if (this.validTargets().heart) this.attack('heart');
    },

    onPower(this: PlayScene) {
        if (this.busy || this.g.active !== this.me || this.g.winner !== null) return;
        if (!legalActions(this.g, false).some((a) => a.type === 'power')) {
            const p = this.g.players[this.me];
            sfx('nope');
            const pw = heroOf(p).power;
            this.setHint(
                p.powered
                    ? L('Pouvoir déjà utilisé ce tour-ci.', 'Power already used this turn.')
                    : p.mana < pw.cost
                      ? L(`${pw.name} : il faut ${pw.cost} Lueur.`, `${pw.name}: needs ${pw.cost} Glimmer.`)
                      : pw.target === 'none'
                        ? L('Plus de place sur le plateau.', 'No room left on the board.')
                        : L(`${pw.name} : aucune cible.`, `${pw.name}: no target.`),
            );
            this.tweens.add({
                targets: this.bars[this.me].power,
                angle: { from: -8, to: 8 },
                duration: 60,
                yoyo: true,
                repeat: 2,
                onComplete: () => this.bars[this.me].power.setAngle(0),
            });
            return;
        }
        if (heroOf(this.g.players[this.me]).power.target === 'none' && !this.powerPlaces()) {
            this.selHand = null;
            this.selAtt = null;
            this.selMove = null;
            this.run({ type: 'power' });
            return;
        }
        this.selPower = !this.selPower;
        this.powerPicks = [];
        if (this.selPower) this.fillPowerPicks();
        sfx(this.selPower ? 'chime' : 'click');
        this.selHand = null;
        this.selAtt = null;
        this.selMove = null;
        void this.refresh();
    },

    supply(this: PlayScene) {
        if (this.busy || this.g.active !== this.me) return;
        if (!legalActions(this.g, false).some((a) => a.type === 'supply')) return;
        this.run({ type: 'supply' });
    },

    endPhase(this: PlayScene) {
        if (this.busy || this.g.active !== this.me) return;
        this.run({ type: 'endTurn' });
    },

    playCard(
        this: PlayScene,
        id: string,
        o: { row?: 0 | 1; slot?: number; push?: -1 | 1 | 'v'; target?: number; target2?: number },
        dragged = false,
    ) {
        const me = this.g.players[this.me],
            handIdx = handIndexOf(me.hand, id);
        if (handIdx < 0) return;
        // créature rappelée ce tour-ci : elle ne revient qu'au tour suivant (sinon le rappel effacerait poison, sommeil…)
        const card0 = cid(id); // id = clé de main (« sq_zombie#0 ») : l'identifiant de carte est avant le #
        if (me.recalled.includes(card0) || costOf(this.g, card0) > me.mana) {
            sfx('nope');
            this.cameras.main.shake(120, 0.003);
            const why = me.recalled.includes(card0)
                ? L(
                      'Rappelée ce tour-ci : elle ne pourra revenir qu’au prochain tour.',
                      'Recalled this turn: it can only come back next turn.',
                  )
                : '';
            this.selHand = null;
            void this.refresh().then(() => {
                if (why) this.setHint(why);
            });
            return;
        }
        // effet d'entrée à viser : la créature attend sur son emplacement que le joueur touche sa cible
        const c0 = CARD_BY_ID[card0];
        if (
            c0.kind === 'creature' &&
            o.row !== undefined &&
            o.target === undefined &&
            isAimed(c0) &&
            this.g.players[1 - this.me].board.length
        ) {
            this.startAim(id, o.row, o.slot ?? 0, o.push);
            return;
        }
        // sort à deux effets ciblés : après la 1re cible, le joueur choisit celle du 2e effet (la même s'il veut)
        if (twoTargets(c0) && o.target !== undefined && o.target2 === undefined) {
            this.second = { key: id, first: o.target };
            this.selHand = id;
            void this.refresh(); // la consigne (hintText) annonce le 2e effet
            return;
        }
        this.second = null;
        this.run(
            {
                type: 'play',
                handIdx,
                ...(o.row !== undefined ? { row: o.row, slot: o.slot } : {}),
                ...(o.push ? { push: o.push } : {}),
                ...(o.target !== undefined
                    ? { target: { idx: o.target, ...(o.target2 !== undefined ? { idx2: o.target2 } : {}) } }
                    : {}),
            },
            dragged,
        );
    },

    /** Défausse imposée par l'adversaire : à faire avant toute autre action. */
    discardSelected(this: PlayScene) {
        if (!this.selHand || !this.mustDiscard()) return;
        const handIdx = handIndexOf(this.g.players[this.me].hand, this.selHand);
        this.selHand = null;
        if (handIdx >= 0) this.run({ type: 'discard', handIdx });
    },

    /** Le pointeur est sur ma défausse (zone large, pour un glisser au doigt). */
    overDiscard(this: PlayScene, x: number, y: number) {
        return Math.abs(x - this.myDiscard.x) < PILE_CW * 1.1 && Math.abs(y - this.myDiscard.y) < PILE_CW * 1.2;
    },

    discardHover(this: PlayScene, on: boolean) {
        const sp = this.discardSpot;
        if (!sp) return;
        sp.setData('hover', on);
        (sp.getData('ring') as Phaser.GameObjects.Image).setAngle(on ? -12 : 0);
        sp.setScale(on ? 1.15 : 1);
    },

    /** Défausse imposée : tout s'assombrit sauf ma main ; au-dessus de la main, sur le voile, la carte déchirée et
     *  « Défausse une carte ! », qui bat tant qu'il reste une carte à jeter. Les boutons Jeter / Annuler passent devant le voile. */
    discardWarning(this: PlayScene, on: boolean, n: number) {
        const lift = (up: boolean) =>
            [this.btnDiscard, this.btnCancel].forEach((b) => b.setDepth(up ? D.lifted + 2 : D.bar));
        if (!on) {
            if (this.discardWarn) {
                const w = this.discardWarn,
                    v = this.discardVeil,
                    sp = this.discardSpot;
                this.discardWarn = undefined;
                this.discardVeil = undefined;
                this.discardSpot = undefined;
                if (sp) {
                    this.tweens.killTweensOf(sp);
                    sp.destroy();
                }
                this.tweens.killTweensOf(w);
                lift(false);
                this.flySourceHome();
                this.tweens.add({
                    targets: [w, v].filter(Boolean),
                    alpha: 0,
                    duration: ms(220),
                    onComplete: () => {
                        w.destroy();
                        v?.destroy();
                    },
                });
            }
            return;
        }
        const head =
            n > 1 ? L(`Défausse ${n} cartes !`, `Discard ${n} cards!`) : L('Défausse une carte !', 'Discard a card!');
        lift(true);
        if (this.discardWarn) {
            (this.discardWarn.getData('head') as Phaser.GameObjects.Text).setText(head);
            return;
        }
        // voile sombre sur tout l'écran (plateau, barres, tapis) : seules les cartes de la main restent en pleine lumière
        const veil = this.add
            .rectangle(W / 2, H / 2, W * 3, H * 3, 0x000000, 0.62)
            .setDepth(D.hand - 1)
            .setAlpha(0);
        const pw = Math.min(W * (LAND ? 0.52 : 0.86), 760),
            ph = 230,
            icon = ph * 0.7;
        const ic = this.add.image(-pw / 2 + 30 + icon / 2, 0, 'i_defausse').setDisplaySize(icon, icon);
        const tx = -pw / 2 + 50 + icon,
            tw = pw / 2 - 34 - tx;
        const t = text(this, tx + tw / 2, -38, head, 64, '#ffcf6a');
        fit(t, tw, 74, 64, 24);
        const sub = text(
            this,
            tx + tw / 2,
            34,
            L(
                'Glisse une carte sur ta défausse, ou touche-la puis « Jeter »',
                'Drag a card onto your discard pile, or tap it then “Discard”',
            ),
            26,
            '#fff4dc',
        );
        sub.setWordWrapWidth(tw).setAlign('center');
        fit(sub, tw, 70, 26, 14);
        const py = LAND ? Y.hand - 290 : Y.hand - 360;
        // la carte adverse qui impose la défausse, au milieu du camp adverse (entre ses deux lignes), halo rouge,
        // au-dessus du voile : on voit d'où vient le coup
        const srcId = this.g.players[this.me].discardFrom;
        if (srcId && CARD_BY_ID[srcId]) {
            const sv = new CardView(this, srcId, LAND ? 290 : 360);
            sv.setPosition(CX, (Y.oppBack + Y.oppFront) / 2)
                .setGlow(0xff6a4a)
                .setDepth(D.hand - 1)
                .setData('src', srcId)
                .setScale(0.3)
                .setAlpha(0);
            this.tweens.add({ targets: sv, scale: 1, alpha: 1, duration: ms(320), ease: 'Back.out' });
            this.discardSrc = sv;
        }
        const c = this.add
            .container(CX, py, [ic, t, sub])
            .setDepth(D.hand - 1)
            .setData('head', t)
            .setScale(0.3)
            .setAlpha(0);
        this.discardWarn = c;
        this.discardVeil = veil;
        // ma défausse reste éclairée sous le voile : un cadre doré qui bat, la carte déchirée, « Glisse ici »
        {
            const { x, y } = this.myDiscard,
                cw = PILE_CW + 26,
                chh = (PILE_CW * 4) / 3 + 26;
            const hole = this.add.rectangle(0, 0, cw, chh, 0x000000, 0).setStrokeStyle(6, 0xffd070, 1);
            const ring = this.add.image(0, -chh / 2 - 6, 'i_defausse').setDisplaySize(PILE_CW * 0.55, PILE_CW * 0.55);
            const lab = text(this, 0, chh / 2 + 24, L('Glisse ici', 'Drop here'), 26, '#ffd070');
            fit(lab, cw + 60, 34, 26, 14);
            const sp = this.add
                .container(x, y, [hole, ring, lab])
                .setDepth(D.hand - 1)
                .setData('ring', ring);
            this.discardSpot = sp;
            this.tweens.add({
                targets: hole,
                alpha: 0.35,
                duration: ms(560),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        sfx('nope');
        shake(this, 0.004);
        this.tweens.add({ targets: veil, alpha: 1, duration: ms(260) });
        this.tweens.add({
            targets: c,
            scale: 1,
            alpha: 1,
            duration: ms(320),
            ease: 'Back.out',
            onComplete: () => {
                if (this.discardWarn === c)
                    this.tweens.add({
                        targets: ic,
                        angle: { from: -8, to: 8 },
                        scale: ic.scale * 1.08,
                        duration: ms(520),
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    });
            },
        });
    },

    /** Défausse faite : la carte adverse montrée au-dessus de l'avertissement rejoint sa place — sa créature sur le
     *  plateau si elle y est encore (effet d'entrée), sinon la défausse adverse (sort, ou créature morte). */
    flySourceHome(this: PlayScene) {
        const sv = this.discardSrc;
        this.discardSrc = undefined;
        if (!sv) return;
        this.tweens.killTweensOf(sv);
        sv.setAlpha(1)
            .setGlow(null)
            .setDepth(D.lifted + 3);
        const foe = this.g.players[1 - this.me];
        const onBoard = foe.board.filter((cr) => cr.cardId === sv.getData('src'));
        const view = onBoard.length ? this.creatures.get(onBoard[onBoard.length - 1].uid) : undefined;
        // position et taille à l'écran de la créature (elle peut être dans un conteneur décalé)
        const vm = view?.getWorldTransformMatrix();
        const to =
            view && vm
                ? { x: vm.tx, y: vm.ty, scale: (view.cardW / sv.cardW) * vm.scaleX, fade: false }
                : { x: this.foeDiscard.x, y: this.foeDiscard.y, scale: PILE_CW / sv.cardW, fade: true };
        this.tweens.add({
            targets: sv,
            x: to.x,
            y: to.y,
            scale: to.scale,
            angle: to.fade ? 12 : 0,
            duration: ms(520),
            delay: ms(120),
            ease: 'Cubic.inOut',
            onComplete: () =>
                this.tweens.add({
                    targets: sv,
                    alpha: 0,
                    duration: ms(to.fade ? 200 : 120),
                    onComplete: () => sv.destroy(),
                }),
        });
    },

    mustDiscard(this: PlayScene) {
        const g = this.g,
            me = g.players[this.me];
        return g.active === this.me && g.winner === null && !!me.discardDue && me.hand.length > 0;
    },

    /** La créature peut encore changer d'emplacement ce tour-ci (ni déplacée, ni déjà utilisée, une place libre). */
    canMove(this: PlayScene, c: Creature) {
        return canMoveC(this.g, c) && freeSlots(this.g.players[this.me]).length > 0;
    },

    /** La créature `c` du camp `side` peut encore agir ce tour-ci : attaquer, ou se déplacer vers un emplacement libre. */
    canAct(this: PlayScene, c: Creature, side: Side) {
        return isReady(this.g, c, side) || (canMoveC(this.g, c) && freeSlots(this.g.players[side]).length > 0);
    },

    /** Emplacement libre de mon côté sous (x, y), s'il y en a un. */
    freeSlotAt(this: PlayScene, x: number, y: number): { row: 0 | 1; slot: number } | null {
        for (const f of freeSlots(this.g.players[this.me]))
            if (Math.abs(x - slotX(f.slot)) <= BOARD_CW / 2 && Math.abs(y - rowY(true, f.row)) <= (BOARD_CW * 2) / 3)
                return f;
        return null;
    },

    moveSelected(this: PlayScene, row: 0 | 1, slot: number) {
        const idx = this.g.players[this.me].board.findIndex((c) => c.uid === this.selMove);
        const c = this.g.players[this.me].board[idx];
        if (!c) return;
        if (c.movedTurn === this.g.turn) {
            this.setHint(L('Cette créature a déjà bougé ce tour-ci.', 'This creature already moved this turn.'));
            return;
        }
        if (!canMoveC(this.g, c)) {
            this.setHint(
                L(
                    'Cette créature dort (zzz) : elle ne peut pas changer de place.',
                    'This creature is asleep (zzz): it can’t change places.',
                ),
            );
            return;
        }
        sfx('place');
        this.run({ type: 'move', idx, row, slot });
    },

    recallSelected(this: PlayScene) {
        const p = this.g.players[this.me];
        const idx = p.board.findIndex((c) => c.uid === this.selMove);
        if (idx < 0 || p.mana < CONFIG.RECALL_COST) return;
        this.run({ type: 'recall', idx });
    },

    /** Créature rappelée : elle file vers la main et y redevient une carte. */
    async backToHand(this: PlayScene, v: CardView, x = CX, y = Y.hand) {
        v.setGlow(null).setDepth(D.fly);
        // renvoi (ou rappel) : un souffle, l'icône de renvoi qui tourne, la carte s'envole — pas l'éclat ni le son du Renfort (c'est un malus)
        sfx('swing');
        sfx('card', 0.12);
        fx(this, 'fx_nuage', v.x, v.y, BOARD_CW * 1.1, 0, false);
        if (!reducedMotion) {
            const ic = this.add
                .image(v.x, v.y, 'i_renvoi')
                .setDepth(D.fly + 1)
                .setAlpha(0);
            const sz = (BOARD_CW * 0.6) / ic.width;
            this.tweens.chain({
                targets: ic,
                tweens: [
                    {
                        alpha: 1,
                        scale: { from: 0, to: sz },
                        angle: { from: 90, to: 0 },
                        duration: ms(200),
                        ease: 'Back.out',
                    },
                    { alpha: 0, angle: -180, scale: sz * 0.6, duration: ms(320), ease: 'Cubic.in' },
                ],
                onComplete: () => ic.destroy(),
            });
        }
        await tween(this, {
            targets: v,
            x,
            y,
            scale: y === Y.hand ? HAND_CW / BOARD_CW : 0.5,
            angle: 0,
            alpha: 0.2,
            duration: ms(380),
            ease: 'Cubic.in',
        });
        v.destroy();
    },

    /** Lance une action du joueur, puis laisse jouer le bot. */
    run(this: PlayScene, a: Action, dragged = false) {
        if (this.busy) return;
        if (a.type !== 'discard' && this.mustDiscard()) {
            sfx('nope');
            this.cameras.main.shake(120, 0.003);
            this.selHand = null;
            this.clearAim();
            void this.refresh();
            return;
        }
        if (this.online) {
            void this.runOnline(a, dragged);
            return;
        }
        const tutoOk = this.tuto && this.tutoAllows(a);
        if (this.tuto && !tutoOk) {
            sfx('nope');
            this.cameras.main.shake(120, 0.003);
            this.selHand = null;
            this.selAtt = null;
            this.selMove = null;
            this.selPower = false;
            void this.refresh();
            return;
        }
        this.busy = true;
        void this.perform(a, false, dragged).then(() => {
            this.busy = false;
            if (tutoOk) this.tutoAfter();
            void this.botLoop();
        });
    },
};
