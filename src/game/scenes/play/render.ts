// Rendu : synchronise l'affichage avec l'état du moteur et anime ce qui change (plateau, mains, pioches).
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import {
    recallable,
    costOf,
    currentEvent,
    isAsleep,
    isDay,
    isRanged,
    isReady,
    heroOf,
    legalActions,
    freeSlots,
    placesCreature,
    statsOf,
    supplyCost,
} from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { FACTION } from '../../../factions.ts';
import { backKey, cardBack, CardView, RATIO, tapOrHold } from '../../card.ts';
import { music, sfx, ouch } from '../../audio.ts';
import { freeForBattle, LAZY_ON, loadLazy } from '../../lazy-art.ts';
import { impact } from '../../projectiles.ts';
import { jitter, state } from '../../state.ts';
import { floatNum, fx, H, LAND, ms, reducedMotion, shake, sparks, text, tween, W, wait } from '../../ui.ts';
import { PlayScene } from '../Play.ts';
import {
    OPP_FAN,
    victimOf,
    type Side,
    cid,
    handKeys,
    type Snap,
    BOARD_CW,
    HAND_CW,
    PILE_CW,
    CX,
    GLIM,
    Y,
    slotX,
    rowY,
    DECK_SC,
    D,
} from './shared.ts';

/** Appui long (ms) avant d'ouvrir une créature en grand pendant le choix d'une cible. */
const HOLD_WHILE_AIMING = 1500;

/** Téléphone : au-delà de ce nombre de cartes, la main passe sur deux rangées. */
const HAND_ROWS_FROM = 12;
/** Téléphone, main sur deux rangées : la rangée du fond remonte un peu (les boutons sont juste au-dessus),
 *  celle de devant descend (le bas de ses cartes passe sous l'écran ; touchée, une carte remonte en entier). */
const HAND_BACK_RISE = 20;
const HAND_FRONT_DROP = 95;

/**
 * Position d'une carte dans un éventail de n cartes. Main ordinaire (jusqu'à 7 cartes) : 4° et une courbure de plus
 * par carte ; grosse main : l'éventail s'aplatit (angle et courbure bornés) pour que toutes les cartes restent à l'écran.
 */
function fanSlot(i: number, n: number) {
    const spacing = n > 1 ? Math.min(LAND ? 205 : 190, (LAND ? 1100 : 760) / (n - 1)) : 0;
    const half = (n - 1) / 2,
        off = i - half,
        t = half > 0 ? off / half : 0; // -1 (bord gauche) … 1 (bord droit)
    const maxAngle = Math.min(4 * half, 16),
        maxDrop = Math.min(7 * half * half, 70);
    return { x: CX + off * spacing, y: Y.hand + t * t * maxDrop, angle: t * maxAngle };
}

/** Largeur des dos de la main adverse. */
const OPP_BACK_W = 62;
/** Force de la teinte rouge des colonnes ouvertes : légère, les cartes restent le sujet. */
const BREACH_ALPHA = 0.16;
/**
 * Hauteur d'une carte de ma main soulevée (survol ; sur ordinateur, aussi une fois choisie) : assez haut pour qu'elle
 * soit entière à l'écran, pastilles ATQ/PV comprises (la main déborde sous le bord), et au moins 70 plus haut qu'au repos.
 *
 * @param restY hauteur de la carte au repos dans la main
 * @param scale grossissement de la carte soulevée
 */
function liftedY(restY: number, scale: number): number {
    const half = (HAND_CW * RATIO * scale) / 2,
        badges = 34; // les pastilles débordent sous le cadre
    return Math.min(restY - 70, H - half - badges);
}

/** Cartes dessinées au plus sur une pile de pioche. */
const PILE_MAX = 12;

/**
 * Place d'une carte dessinée sur une pile de pioche, par rapport au centre de la pile.
 *
 * @param side
 * @param card   Rang de la carte dans la pioche (0 : celle du fond) : son biais (décalage, inclinaison) lui est propre,
 *               si bien que le dessus de la pile change à chaque carte piochée, même quand la pile est plafonnée.
 * @param level  Étage dessiné (0 : en bas de la pile dessinée) : la hauteur.
 */
function pileSlot(side: Side, card: number, level: number) {
    const s = side * 1000 + card * 7;

    return { x: jitter(s + 1) * 10, y: -level * 2.2 + jitter(s + 2) * 4, angle: jitter(s + 3) * 22 };
}

export const renderMethods = {
    freeMem(this: PlayScene) {
        if (!LAZY_ON || !this.g || this.memDone === this.g) return;
        this.memDone = this.g;
        freeForBattle(this, new Set(JSON.stringify(this.g).match(/[a-z]{1,2}_[a-z0-9_]+/g) ?? []));
        const fs = [...new Set(this.g.players.map((p) => heroOf(p).faction))];
        loadLazy(this, [
            ...fs.flatMap((f) => PlayScene.EMOTES.map((e) => `emote_${f}_${e.id}`)),
            ...fs.map((f) => `cadre_heros_${f}`),
        ]); // cadres de portrait : fiche du pouvoir
        this.load.start();
    },

    refresh(this: PlayScene): Promise<void> {
        this.freeMem();
        this.refreshInfo();
        const g = this.g;
        // visée annulée (autre carte, bouton Annuler, coup joué, tour fini) : le fantôme disparaît
        if (this.aimPlace && (this.selHand !== this.aimPlace.key || g.active !== this.me)) this.clearAim();
        const jobs: Promise<void>[] = [];
        const day = isDay(g);
        const phaseFlipped = this.prevDay !== null && this.prevDay !== day;

        // --- fond Jour / Nuit
        if (this.prevDay === null || phaseFlipped) music.setNight(!day);
        if (this.prevDay === null) this.bgNight.setAlpha(day ? 0 : 1);
        else if (phaseFlipped) {
            this.cycleTransition(day);
            this.tweens.add({ targets: this.bgNight, alpha: day ? 0 : 1, duration: ms(1400), delay: ms(500) });
        }

        // --- créatures
        const cur = new Map<number, Snap>();
        g.players.forEach((p, s) =>
            p.board.forEach((c) => {
                const st = statsOf(g, s as Side, c);
                cur.set(c.uid, {
                    side: s as Side,
                    cardId: c.cardId,
                    atk: st.atk,
                    max: st.hp,
                    left: st.hp - c.damage,
                    armor: c.armor,
                    buff: c.buffAtk + c.buffHp,
                    buffAtk: c.buffAtk,
                    poison: c.poison ?? 0,
                    asleep: isAsleep(g, c),
                });
            }),
        );
        // mortes : impact puis envol vers la défausse
        for (const [uid, v] of this.creatures) {
            if (cur.has(uid)) continue;
            this.creatures.delete(uid);
            const snap = this.prev.get(uid);
            // rappelée, ou renvoyée en main par un effet : elle vole vers la main de son camp (la tienne en bas,
            // l'adverse en haut)
            const recalled = this.recalling.delete(uid);
            if (recalled || g.bounced?.includes(uid)) {
                jobs.push(
                    (snap?.side ?? v.meta.side) === this.me
                        ? this.backToHand(v)
                        : this.backToHand(v, this.oppHand.x, this.oppHand.y),
                );
                continue;
            }
            jobs.push(this.dies(v, snap?.side ?? (v.meta.side as Side), this.hitFx === 'fx_poison' && !!snap?.poison));
        }
        const targets = this.validTargets();
        for (const side of [0, 1] as Side[]) {
            g.players[side].board.forEach((c, idx) => {
                const s = cur.get(c.uid)!;
                let v = this.creatures.get(c.uid);
                // créature poussée par une carte posée qui attend sa cible : elle laisse déjà la place
                const sh = side === this.me ? this.aimShift(c) : null;
                const x = slotX(sh?.slot ?? c.slot, side === this.me),
                    y = rowY(side === this.me, sh?.row ?? c.row);
                if (!v) {
                    v = new CardView(this, c.cardId, BOARD_CW, { compact: true })
                        .setPosition(x, y)
                        .setDepth(D.board)
                        .setInteractive({ useHandCursor: true });
                    v.meta = { uid: c.uid, side };
                    const uid = c.uid;
                    tapOrHold(
                        v,
                        () => c.cardId,
                        () => {
                            this.setInfo(c.cardId, () => this.boardLive(uid));
                            this.onCreature(uid);
                        },
                        // pendant le choix d'une cible, l'aperçu n'arrive qu'après 1,5 s : un toucher un peu lent sur
                        // la cible lance l'effet au lieu d'ouvrir la carte en grand
                        () => (this.choosingTarget() ? HOLD_WHILE_AIMING : 380),
                        false,
                        undefined,
                        () => this.boardLive(uid),
                    );
                    if (side === this.me)
                        v.on('pointerdown', (p: Phaser.Input.Pointer) => {
                            this.aimDown = { uid, x: p.worldX, y: p.worldY };
                        });
                    const view = v;
                    v.on('pointerover', () => {
                        this.setInfo(c.cardId, () => this.boardLive(uid));
                        sfx('hover_carte');
                        if (!view.meta.busy) {
                            view.setDepth(D.board + 3);
                            this.tweens.add({ targets: view, scale: 1.08, duration: ms(110), ease: 'Sine.out' });
                        }
                    });
                    v.on('pointerout', () => {
                        if (!view.meta.busy) {
                            view.setDepth(D.board);
                            this.tweens.add({
                                targets: view,
                                scale: this.selAtt === uid || this.selMove === uid ? 1.07 : 1,
                                duration: ms(110),
                            });
                        }
                    });
                    this.creatures.set(c.uid, v);
                    if (c.uid === this.pendingUid) v.setAlpha(0);
                    else if (this.prev.size || this.prevHeart) this.popIn(v); // invocation : apparition
                }
                v.meta.idx = idx;
                if (c.uid !== this.pendingUid && (Math.abs(v.x - x) > 1 || Math.abs(v.y - y) > 1))
                    this.tweens.add({ targets: v, x, y, duration: ms(220), ease: 'Cubic.out' });
                const sleeping = g.active === side && !c.attacked && !isReady(g, c, side) && c.summonedTurn === g.turn;
                const asleep = isAsleep(g, c); // sommeil infligé, épuisée par le Jour / la Nuit, diurne / nocturne qui dort
                const kw = CARD_BY_ID[c.cardId].keywords.filter((k) => k !== 'armure');
                const dn = CARD_BY_ID[c.cardId].scaling.find((x2) => x2.when.c === 'day' || x2.when.c === 'night');
                const eclipse = currentEvent(g) === 'e_eclipse';
                const dnOn = !!dn && (eclipse || (dn.when.c === 'day') === day);
                // états dus à l'événement de la manche : Brouillard (tireur de 2e ligne bloqué), Charge (Raid pour tous)
                const evNow = currentEvent(g);
                // seulement pour le camp qui joue : les créatures de l'autre camp ne sont voilées que si elles dorment
                const fog = evNow === 'e_brouillard' && isRanged(c) && g.active === side;
                const charge = evNow === 'e_charge' && !kw.includes('raid');
                v.setStats(s.atk, s.left, c.damage > 0)
                    .setKeywords([...(charge ? ['raid'] : []), ...(eclipse && dn ? ['eclipse'] : []), ...kw])
                    .setCycle(day, eclipse)
                    .setArmor(c.armor)
                    .setPoison(c.poison ?? 0);
                // états
                const mine = side === this.me;
                const myTurn = g.active === this.me && g.winner === null;
                const ready = mine && myTurn && isReady(g, c, side);
                const def = CARD_BY_ID[c.cardId];
                const boost = def.scaling.some((x2) => (x2.when.c === 'day' && day) || (x2.when.c === 'night' && !day));
                const isTarget = targets.creatures.has(c.uid);
                const sel = this.selAtt === c.uid || this.selMove === c.uid;
                const movable = mine && myTurn && !this.selHand && this.selMove === null;
                v.setGlow(
                    sel ? 0xffffff : isTarget ? 0xff4a3a : ready ? 0x58d27a : boost ? 0xf0c24b : null,
                    isTarget || ready,
                );
                v.meta.movable = movable ? 1 : 0;
                // 2e ligne au corps à corps : bloquée tant qu'un allié occupe l'emplacement devant elle
                const blocked =
                    c.row === 1 && !isRanged(c) && g.players[side].board.some((x) => x.row === 0 && x.slot === c.slot);
                v.setAlpha(c.uid === this.pendingUid ? 0 : 1);
                // voilée avec une grosse icône qui dit pourquoi elle ne peut pas attaquer : nuage (brouillard), panneau interdit (allié devant
                // elle en 2e ligne), « zzz » (vient d'arriver)
                const wall = mine && myTurn && blocked && !c.attacked;
                // pendant que je choisis une cible : les créatures ennemies qu'un Rempart protège sont grisées, icône Rempart dessus
                const shielded =
                    !mine &&
                    this.selAtt !== null &&
                    !isTarget &&
                    !def.keywords.includes('rempart') &&
                    g.players[side].board.some((x) => CARD_BY_ID[x.cardId].keywords.includes('rempart'));
                // grisée : créature du camp qui joue n'ayant plus rien à faire ce tour-ci (ni attaque, ni déplacement),
                // chez moi comme chez l'adversaire ; elle reprend ses couleurs quand elle redevient une cible (attaque, soin…)
                const spent = g.active === side && g.winner === null && !this.canAct(c, side);
                // grosse icône d'état au centre (sommeil, Rempart, Brouillard…) : elle remplace le petit « zzz » d'une carte qui a agi
                const veiled = !isTarget && (shielded || asleep || (sleeping && !blocked) || fog || wall);
                v.setSpent(!isTarget && spent && !veiled).setSleeping(
                    veiled,
                    shielded
                        ? 'i_rempart'
                        : asleep
                          ? 'i_sommeil'
                          : fog
                            ? 'i_brouillard'
                            : wall
                              ? 'i_bloque'
                              : 'i_sommeil',
                );
                if (c.uid !== this.pendingUid)
                    this.tweens.add({ targets: v, scale: sel ? 1.07 : 1, duration: ms(120) });
                // changements depuis le rendu précédent
                const before = this.prev.get(c.uid);
                if (before) {
                    // PV perdus seulement parce que le Jour / la Nuit baisse les PV max : montré par le malus de phase, pas comme une blessure ;
                    // l'éclaboussure verte n'est que pour le poison
                    const phaseLoss =
                        phaseFlipped &&
                        s.max < before.max &&
                        before.left - s.left <= before.max - s.max &&
                        !before.poison;
                    const own = this.hitFxFor.get(c.uid) ?? this.hitFx;
                    const hitK = own === 'fx_poison' && !before.poison ? null : own;
                    if (s.left < before.left && !phaseLoss) {
                        floatNum(this, v.x, v.y - 40, s.left - before.left);
                        this.hitShake(v);
                        ouch(victimOf(c.cardId) === 'monstre' ? 'monstre' : 'humain');
                        if (hitK) fx(this, hitK, v.x, v.y, BOARD_CW * 1.2);
                    } else if (s.left > before.left && s.max === before.max) {
                        floatNum(this, v.x, v.y - 40, s.left - before.left);
                        fx(this, 'fx_soin', v.x, v.y, BOARD_CW * 1.25);
                    }
                    // croissance (début de manche) : comptée à part du bonus Jour / Nuit
                    const grown = phaseFlipped ? s.buff - before.buff : 0;
                    if (
                        phaseFlipped &&
                        (s.atk !== before.atk || s.max !== before.max) &&
                        s.atk - before.atk + (s.max - before.max) !== grown
                    ) {
                        const d = s.atk - before.atk + (s.max - before.max) - grown;
                        this.time.delayedCall(reducedMotion ? 0 : 2600, () => {
                            if (v.active) this.dayNightPop(v, d, day);
                        });
                    } // après la ronde des astres, bien visible
                    if (grown > 0) {
                        const ga = c.buffAtk - before.buffAtk,
                            view = v;
                        this.time.delayedCall(reducedMotion ? 0 : 3300, () => {
                            if (view.active) this.growPop(view, ga, grown - ga);
                        });
                    }
                    // poison : dégâts de début de tour (bulles qui éclatent) ; empoisonnement (effet vert)
                    if (s.poison < before.poison && s.left < before.left) sparks(this, v.x, v.y, 0x90ff50, 16, 300);
                    if (s.poison > before.poison && c.uid !== this.powerFxUid) {
                        fx(this, 'fx_poison', v.x, v.y, BOARD_CW * 1.3, 60);
                        sparks(this, v.x, v.y, 0x90ff50, 14, 320);
                    }
                    // endormie par un effet : des « z » s'envolent
                    if (s.asleep && !before.asleep) this.sleepPop(v);
                    if (!phaseFlipped && c.uid !== this.powerFxUid && (s.atk > before.atk || s.max > before.max)) {
                        fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.15, 80);
                        this.tweens.add({ targets: v, scale: 1.1, duration: ms(140), yoyo: true });
                    }
                    if (s.armor && !before.armor) fx(this, 'fx_armure', v.x, v.y, BOARD_CW * 1.1);
                    if (!s.armor && before.armor) {
                        sfx('armure_casse', 0.08);
                        sparks(this, v.x, v.y, 0xd8e0f0, 22, 480);
                    } // l'Armure vole en éclats
                }
            });
        }
        this.hitFx = 'fx_epee';
        this.hitFxFor.clear();

        // --- barres : Cœur, Lueur, pioche
        const hearts: [number, number] = [g.players[0].heart, g.players[1].heart];
        for (const side of [0, 1] as Side[]) {
            const p = g.players[side],
                b = this.bars[side];
            const ht = b.heartIcon.getData('txt') as Phaser.GameObjects.Text;
            const danger = b.heartIcon.getData('danger') as Phaser.GameObjects.Image;
            const breaches = this.openColumns(side);
            this.showBreaches(side, breaches);
            const open = breaches.length > 0;
            if (open && !danger.visible) {
                danger.setVisible(true).setScale(0);
                this.tweens.add({
                    targets: danger,
                    scale: (danger.getData('s0') as number) ?? danger.scale,
                    duration: ms(260),
                    ease: 'Back.out',
                });
            }
            if (open && !danger.getData('pulse'))
                danger.setData(
                    'pulse',
                    this.tweens.add({
                        targets: danger,
                        angle: { from: -8, to: 8 },
                        duration: 600,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    }),
                );
            if (!open && danger.visible) {
                (danger.getData('pulse') as Phaser.Tweens.Tween | null)?.remove();
                danger.setData('pulse', null).setVisible(false).setAngle(0);
            }
            ht.setText(String(Math.max(0, p.heart))).setColor(p.heart <= 3 ? '#ffd0c8' : '#ffffff');
            b.hearts[0].setTint(p.heart <= 0 && b.hearts[0].texture.key !== 'coeur_vide' ? 0x2a2530 : 0xffffff);
            if (this.prevHeart) {
                const d = hearts[side] - this.prevHeart[side];
                const h = b.hearts[0],
                    hx = b.heartIcon.x,
                    hy = b.heartIcon.y;
                if (d < 0 && p.heart <= 0 && this.textures.exists('coeur_casse_4')) this.heartBreak(h, hx, hy, d);
                else if (d < 0) {
                    fx(this, 'fx_explosion', hx, hy, 220, 0, false);
                    sfx('verre'); // chaque coup sur le Cœur : bruit de verre
                    sparks(this, hx, hy, 0xff5040, 30, 560);
                    this.tweens.add({
                        targets: h,
                        scale: { from: h.scale * 1.5, to: h.scale },
                        angle: { from: -20, to: 0 },
                        duration: ms(420),
                        ease: 'Back.out',
                    });
                    floatNum(this, hx, hy - 70, d);
                    shake(this, 0.009);
                } else if (d > 0) {
                    fx(this, 'fx_soin', hx, hy, 200);
                    this.tweens.add({
                        targets: h,
                        scale: { from: h.scale * 1.3, to: h.scale },
                        duration: ms(420),
                        ease: 'Back.out',
                    });
                    floatNum(this, hx, hy - 70, d);
                }
            }
            // gemmes de Lueur
            const prevMana = b.mana.getData('mana') as number | undefined;
            b.mana.removeAll(true);
            // une seule icône, la Lueur disponible écrite dessus (pâlie à 0) ; elle rebondit quand la valeur change
            const ic = this.add
                .image(0, 0, 'i_lueur')
                .setDisplaySize(GLIM, GLIM)
                .setAlpha(p.mana ? 1 : 0.55);
            const t = text(this, 0, -2, String(p.mana), Math.round(GLIM * 0.44), p.mana ? '#ffffff' : '#b9b3c8');
            b.mana.add([ic, t]).setData('mana', p.mana);
            b.manaTxt.setVisible(false);
            if (prevMana !== undefined && prevMana !== p.mana)
                this.tweens.add({
                    targets: b.mana,
                    scale: { from: p.mana > prevMana ? 1.35 : 0.8, to: 1 },
                    duration: ms(340),
                    ease: 'Back.out',
                });
            this.drawDeck(side);
            if (side === this.me) {
                const can = this.canSupply();
                // le coût seul, écrit sur l'icône de Lueur posée sur la pioche
                this.supplyTxt.setText(can ? String(supplyCost(g)) : '');
                this.supplyIcon.setVisible(can);
                // badge fixe (sans pulsation : il clignotait à chaque rafraîchissement)
            }
            // pouvoir : brille s'il est utilisable, s'éteint une fois utilisé ou trop cher
            {
                const pp = g.players[side];
                const ready =
                    g.active === side && g.winner === null && legalActions(g, false).some((a) => a.type === 'power');
                const medal = b.power.getData('medal') as Phaser.GameObjects.Image,
                    glow = b.power.getData('glow') as Phaser.GameObjects.Image;
                // grisé seulement pendant son propre tour (pouvoir déjà utilisé ou trop cher) ; jamais pendant le tour de l'autre
                medal.setTint(g.active === side && (pp.powered || !ready) ? 0xb4ada0 : 0xffffff);
                // pouvoir déjà utilisé : portrait grisé (jamais transparent : le bandeau est sans fond, le décor passerait à travers)
                b.power.setAlpha(1);
                const armed = side === this.me && this.selPower;
                glow.setTint(FACTION[pp.faction].glow); // Cœur attaquable : c'est le Cœur qui pulse, pas le portrait
                if ((ready && side === this.me) || armed) {
                    if (!glow.getData('pulse'))
                        glow.setData(
                            'pulse',
                            this.tweens.add({
                                targets: glow,
                                alpha: { from: 0.25, to: armed ? 1 : 0.7 },
                                duration: armed ? 300 : 700,
                                yoyo: true,
                                repeat: -1,
                            }),
                        );
                } else if (glow.getData('pulse')) {
                    (glow.getData('pulse') as Phaser.Tweens.Tween).remove();
                    glow.setData('pulse', null).setAlpha(0);
                }
                b.power.setScale(armed ? 1.12 : 1);
            }
            // Cœur ciblable
            const canHit = targets.heart && side !== this.me;
            if (canHit && !b.heartIcon.getData('pulse'))
                b.heartIcon.setData(
                    'pulse',
                    this.tweens.add({ targets: b.heartIcon, scale: 1.15, duration: 500, yoyo: true, repeat: -1 }),
                );
            if (!canHit && b.heartIcon.getData('pulse')) {
                (b.heartIcon.getData('pulse') as Phaser.Tweens.Tween).remove();
                b.heartIcon.setData('pulse', null).setScale(1);
            }
        }

        this.syncReticles(targets);
        this.tutoPoint();
        this.syncCursor();

        // --- mains
        jobs.push(this.layoutHand());
        jobs.push(this.layoutOppHand());

        // --- haut d'écran, consigne, boutons, insertion
        const myTurn = g.active === this.me && g.winner === null;
        const tn = Math.floor(g.turn / 2) + 1;
        this.turnTxt
            .setText(`${L('Tour', 'Turn')} ${tn}${CONFIG.MAX_TURNS_EACH ? `/${CONFIG.MAX_TURNS_EACH}` : ''}`)
            .setColor(CONFIG.MAX_TURNS_EACH && tn >= CONFIG.MAX_TURNS_EACH - 1 ? '#ff8a7a' : '#f3ead8');
        if (!phaseFlipped) this.setSky(day); // au changement, c'est cycleTransition qui fait passer les astres
        this.statusPill.set(
            myTurn ? L('À toi', 'Your turn') : L('Adversaire', 'Opponent'),
            myTurn ? '#a8f0bd' : '#f6e7cc',
        );
        this.statusPill.setPosition(...this.statusAt(myTurn));
        this.setHint(this.hintText());
        const sel = this.selHand ? CARD_BY_ID[cid(this.selHand)] : null;
        this.btnEnd.setVisible(myTurn).setLabel(L('Fin du tour', 'End turn'));
        this.btnCancel.setVisible(myTurn && this.hasSelection());
        // sort sans cible : bouton « Lancer », sauf s'il invoque et qu'il reste une place (on touche alors l'emplacement)
        const placing = !!sel && placesCreature(sel.onPlay) && freeSlots(g.players[this.me]).length > 0;
        this.btnCast.setVisible(
            myTurn && !!sel && sel.kind === 'spell' && sel.target === 'none' && !placing && !this.mustDiscard(),
        );
        this.btnDiscard.setVisible(myTurn && !!this.selHand && this.mustDiscard());
        this.discardWarning(myTurn && this.mustDiscard(), g.players[this.me].discardDue ?? 1);
        const moving = this.selMove !== null ? g.players[this.me].board.find((c) => c.uid === this.selMove) : undefined;
        this.btnRecall
            .setVisible(myTurn && !sel && !!moving && recallable(moving.cardId))
            .setEnabled(g.players[this.me].mana >= CONFIG.RECALL_COST);
        this.drawInserts();
        this.drawMarks();
        this.updateEventBadge();

        // --- défausse : tas reconstruit à la reprise d'une partie, cartes reparties de la défausse retirées du tas, compteur
        if (this.prevHeart === null) this.rebuildPiles();
        for (const side of [0, 1] as Side[]) this.syncPile(side);
        if (this.graveUi) this.refreshGrave();

        // --- mémorise
        this.prev = cur;
        this.prevHeart = hearts;
        this.prevDay = day;
        if (g.winner !== null) this.time.delayedCall(ms(900), () => this.gameOver());
        return Promise.all(jobs).then(() => undefined);
    },

    /** Viseur rouge sur chaque créature ciblable : on voit d'un coup d'œil qui on peut toucher. */
    /** Curseur de souris (CSS, voir build-web.mjs) : celui de ma faction, poing fermé en glissant une carte,
     *  épée quand une de mes créatures (ou une créature qui vient d'arriver) choisit sa cible. */
    syncCursor(this: PlayScene) {
        const aiming = this.selAtt !== null || !!this.aimPlace;
        document.body.dataset.cur = this.dragCur ? 'saisir' : aiming ? 'attaque' : state.faction;
    },

    syncReticles(this: PlayScene, targets: { creatures: Set<number>; heart?: boolean }) {
        // clé -1 : le Cœur adverse, quand il est une cible possible (mêmes coins rouges que les créatures)
        const HEART = -1,
            hb = this.bars[1 - this.me];
        const pos = (k: number) => {
            if (k === HEART)
                return hb
                    ? {
                          x: hb.heartIcon.x,
                          y: hb.heartIcon.y,
                          hw: (hb.hearts[0].displayWidth / 2) * 0.95 + 8,
                          hh: (hb.hearts[0].displayHeight / 2) * 0.95 + 8,
                      }
                    : null;
            const v = this.creatures.get(k);
            return v ? { x: v.x, y: v.y, hw: BOARD_CW / 2 + 8, hh: v.cardH / 2 + 8 } : null;
        };
        const want = new Set(targets.creatures);
        if (targets.heart) want.add(HEART);
        for (const [k, r] of this.reticles)
            if (!want.has(k) || !pos(k)) {
                this.tweens.killTweensOf(r);
                this.tweens.killTweensOf(r.list);
                r.destroy();
                this.reticles.delete(k);
            }
        for (const k of want) {
            const p = pos(k);
            if (!p) continue;
            let r = this.reticles.get(k);
            if (!r) {
                // quatre coins « verrouillage de cible » autour de la cible (pas un rond barré : ça dirait « interdit »)
                const { hw, hh } = p,
                    len = k === HEART ? Math.min(hw, hh) * 0.4 : BOARD_CW * 0.26,
                    g = this.add.graphics();
                const draw = (w: number, col: number, a: number) => {
                    g.lineStyle(w, col, a);
                    for (const [sx, sy] of [
                        [-1, -1],
                        [1, -1],
                        [-1, 1],
                        [1, 1],
                    ]) {
                        g.beginPath();
                        g.moveTo(sx * hw, sy * (hh - len));
                        g.lineTo(sx * hw, sy * hh);
                        g.lineTo(sx * (hw - len), sy * hh);
                        g.strokePath();
                    }
                };
                draw(14, 0x000000, 0.5);
                draw(7, 0xff4a3a, 1);
                r = this.add
                    .container(p.x, p.y, [g])
                    .setDepth(k === HEART ? D.bar + 1 : D.board + 5)
                    .setScale(0.6)
                    .setAlpha(0);
                this.tweens.add({ targets: r, alpha: 1, scale: 1, duration: ms(160), ease: 'Back.out' });
                if (!reducedMotion) {
                    this.tweens.add({
                        targets: g,
                        scale: 1.07,
                        duration: 480,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    });
                }
                r.disableInteractive();
                this.reticles.set(k, r);
            }
            r.setPosition(p.x, p.y);
        }
    },

    /** Recale une créature exactement sur son emplacement (après une animation). */
    snapToSlot(this: PlayScene, v: CardView) {
        for (const side of [0, 1] as Side[]) {
            const c = this.g.players[side].board.find((x) => x.uid === v.meta.uid);
            if (c && v.active) {
                this.tweens.killTweensOf(v);
                v.setPosition(slotX(c.slot, side === this.me), rowY(side === this.me, c.row))
                    .setAngle(0)
                    .setScale(this.selAtt === c.uid ? 1.07 : 1);
            }
        }
    },

    hitShake(this: PlayScene, v: CardView) {
        if (reducedMotion) return;
        // on secoue le contenu de la carte (toujours en 0,0), pas sa position : elle peut être en plein élan
        this.tweens.add({
            targets: v.list,
            x: 12,
            duration: 45,
            yoyo: true,
            repeat: 3,
            onComplete: () => v.list.forEach((o) => ((o as unknown as { x: number }).x = 0)),
        });
    },

    popIn(this: PlayScene, v: CardView) {
        v.setScale(0.2).setAlpha(0);
        this.tweens.add({ targets: v, scale: 1, alpha: 1, duration: ms(380), ease: 'Back.out' });
        fx(this, 'fx_poussiere', v.x, v.y + v.cardH * 0.3, BOARD_CW * 1.3, 0, false);
        sfx('pose', 0.12);
    },

    /** Colonnes vides (deux lignes) d'un joueur, par où son Cœur est à portée ; aucune si un Rempart le protège. */
    openColumns(this: PlayScene, side: Side): number[] {
        const { board } = this.g.players[side];
        if (!CONFIG.HEART_SHIELD || board.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart'))) return [];
        return Array.from({ length: CONFIG.ROW_SIZE }, (_, slot) => slot).filter(
            (slot) => !board.some((c) => c.slot === slot),
        );
    },

    /** Rougit légèrement les emplacements des colonnes ouvertes d'un joueur (même règle que le panneau de son Cœur). */
    showBreaches(this: PlayScene, side: Side, columns: number[]) {
        for (const tint of this.breachTints) {
            if (tint.mine !== (side === this.me)) continue;
            const on = columns.includes(tint.slot);
            if (on === tint.on) continue;
            tint.on = on;
            this.tweens.killTweensOf(tint.veil);
            this.tweens.add({ targets: tint.veil, alpha: on ? BREACH_ALPHA : 0, duration: ms(300) });
        }
    },

    /** Dos des cartes de ce joueur : celui du peuple de son héros. */
    backOf(this: PlayScene, side: Side): string {
        return backKey(this, heroOf(this.g.players[side]).faction);
    },

    /**
     * D'où part une carte piochée : la place de la carte du dessus de la pile, telle qu'elle était avant la pioche
     * (la pile, déjà redessinée, a une carte de moins : la piochée était juste au-dessus).
     */
    pileTop(this: PlayScene, side: Side) {
        const deck = this.bars[side].deck;
        const left = this.g.players[side].deck.length;
        const slot = pileSlot(side, left, Math.min(left + 1, PILE_MAX) - 1);

        return { x: deck.x + slot.x * deck.scale, y: deck.y + slot.y * deck.scale, angle: slot.angle };
    },

    /**
     * Le pointeur est dans la colonne d'une carte de la main soulevée : sur la carte ou dessous (jusqu'au bas de l'écran).
     *
     * @param view la carte de la main
     * @param p le pointeur
     */
    inHandColumn(this: PlayScene, view: CardView, p: Phaser.Input.Pointer): boolean {
        const halfW = (view.cardW * view.scale) / 2,
            top = view.y - (view.cardH * view.scale) / 2;
        return Math.abs(p.worldX - view.x) < halfW && p.worldY > top;
    },

    /**
     * Garde une carte de la main soulevée tant que le pointeur reste dans sa colonne, puis la laisse retomber.
     *
     * @param view la carte de la main
     * @param drop la fait retomber à sa place
     */
    watchHandLeave(this: PlayScene, view: CardView, drop: () => void) {
        if (view.meta.watching) return; // déjà surveillée
        view.meta.watching = 1;
        const stop = () => {
            this.input.off('pointermove', onMove);
            this.events.off('hand-hover', onOther);
            view.meta.watching = 0;
            if (view.active) drop();
        };
        const onMove = (p: Phaser.Input.Pointer) => {
            if (!view.active || !this.inHandColumn(view, p)) stop();
        };
        // une carte voisine (les cartes de l'éventail se chevauchent) est survolée : celle-ci retombe
        const onOther = (other: CardView) => {
            if (other !== view) stop();
        };
        this.input.on('pointermove', onMove);
        this.events.on('hand-hover', onOther);
    },

    /** Pile de pioche : dos de cartes empilés de travers. */
    drawDeck(this: PlayScene, side: Side) {
        const b = this.bars[side],
            n = this.g.players[side].deck.length;
        b.deck.removeAll(true);
        const back = this.backOf(side);
        const shown = Math.min(n, PILE_MAX);
        for (let i = 0; i < shown; i++) {
            const slot = pileSlot(side, n - shown + i, i);
            b.deck.add(cardBack(this, slot.x, slot.y, back, PILE_CW).setAngle(slot.angle));
        }
        b.deckN.setText(String(n));
    },

    /** Position d'une carte de ma main (voir fanSlot). */
    handSlot(this: PlayScene, i: number, n: number) {
        // téléphone, grosse main : deux rangées ; celle du fond (premières cartes, dessous) laisse voir le haut de ses
        // cartes (coût, nom) au-dessus de celle de devant, et chaque carte garde deux fois plus de largeur
        if (!LAND && n > HAND_ROWS_FROM) {
            const back = Math.ceil(n / 2),
                inBack = i < back;
            const slot = fanSlot(inBack ? i : i - back, inBack ? back : n - back);
            return { ...slot, y: slot.y + (inBack ? -HAND_BACK_RISE : HAND_FRONT_DROP) };
        }
        return fanSlot(i, n);
    },

    layoutHand(this: PlayScene): Promise<void> {
        const g = this.g,
            me = g.players[this.me],
            day = isDay(g);
        const jobs: Promise<void>[] = [];
        const ids = handKeys(me.hand);
        // cartes jouées / disparues
        for (const [id, v] of this.hand)
            if (!ids.includes(id)) {
                if (!v.meta.flying) v.destroy();
                this.hand.delete(id);
            }
        const myTurn = g.active === this.me && g.winner === null;
        const legal = myTurn ? legalActions(g) : [];
        let drawIdx = 0;
        // créatures rappelées blessées : leurs PV restants s'affichent en rouge sur la carte en main
        const wounds = (me.wounds ?? []).slice();
        // carte posée qui attend la cible de son effet d'entrée : elle a quitté la main (sa place se referme)
        const lay = ids.filter((k) => k !== this.aimPlace?.key);
        ids.forEach((id) => {
            if (id === this.aimPlace?.key) return;
            const i = lay.indexOf(id);
            const slot = this.handSlot(i, lay.length);
            let v = this.hand.get(id);
            // carte rendue à la main (visée annulée, coup refusé) : elle redevient visible
            if (v && !v.meta.flying && (!v.visible || v.alpha < 1)) v.setVisible(true).setAlpha(1);
            const isNew = !v;
            if (!v) {
                v = new CardView(this, cid(id), HAND_CW, { faceDown: !this.known[this.me].has(id), print: true });
                v.setInteractive({ useHandCursor: true, draggable: true });
                this.setupHandCard(v, id);
                const view = v;
                v.on('pointerover', () => {
                    if (view.faceDown) return;
                    this.events.emit('hand-hover', view);
                    this.setInfo(cid(view.meta.key as string), () => this.handLive(view.meta.key as string));
                    if (view.meta.dragging || view.meta.flying || this.selHand === view.meta.key) return;
                    view.setDepth(D.lifted - 1);
                    sfx('hover_carte'); // petit glissement de carte, comme au survol des cartes de la boutique
                    this.tweens.add({
                        targets: view,
                        y: liftedY(view.meta.hy as number, 1.12), // entière à l'écran, pastilles comprises
                        scale: 1.12,
                        angle: 0,
                        duration: ms(130),
                        ease: 'Sine.out',
                    });
                });
                /** La carte retombe à sa place dans la main. */
                const drop = () => {
                    if (view.meta.dragging || view.meta.flying || this.selHand === view.meta.key) return;
                    view.setDepth(D.hand + (view.meta.hi as number));
                    this.tweens.add({
                        targets: view,
                        y: view.meta.hy as number,
                        scale: 1,
                        angle: view.meta.ha as number,
                        duration: ms(150),
                        ease: 'Sine.out',
                    });
                };
                v.on('pointerout', (p: Phaser.Input.Pointer) => {
                    // soulevée, la carte quitte le pointeur resté en bas : elle ne retombe qu'une fois sortie de sa
                    // colonne (sinon elle redescendrait sous le doigt, remonterait… et tremblerait)
                    if (this.inHandColumn(view, p)) this.watchHandLeave(view, drop);
                    else drop();
                });
                this.hand.set(id, v);
            }
            v.meta.key = id;
            {
                const wi = wounds.findIndex((w) => w.id === cid(id)),
                    c = CARD_BY_ID[cid(id)];
                if (c.kind === 'creature' && (wi >= 0 || v.meta.wounded)) {
                    const w = wi >= 0 ? wounds.splice(wi, 1)[0] : null;
                    v.setStats(c.atk, w ? Math.max(1, c.hp - w.damage) : c.hp, !!w?.damage);
                    v.meta.wounded = w ? 1 : 0;
                }
            }
            const playable = legal.some((a) => a.type === 'play' && me.hand[a.handIdx] === cid(id));
            const discarding = legal.some((a) => a.type === 'discard'); // défausse imposée : toute la main est jetable
            const sel = this.selHand === id;
            v.setGlow(sel ? 0xf0c24b : discarding ? 0xff6a4a : playable ? 0x58d27a : null).setDim(
                myTurn && !playable && !discarding && (costOf(g, cid(id)) > me.mana || me.recalled.includes(cid(id))),
            );
            v.setDepth(sel ? D.lifted : D.hand + i).setCycle(day, currentEvent(g) === 'e_eclipse'); // marque Jour / Nuit active allumée
            // créature en main : ses valeurs suivent la partie (morts, alliés, jour / nuit…), en vert si elles montent
            const cd = CARD_BY_ID[cid(id)];
            if (cd.kind === 'creature' && !v.faceDown) {
                const hs = this.handLive(id)!;
                v.setStats(hs.atk, hs.hp, hs.hurt); // bonus du moment (morts depuis la pioche…) et blessures du rappel
                v.setKeywords(currentEvent(g) === 'e_terre_brulee' ? ['terre_brulee'] : []).setCost(costOf(g, cd.id)); // Terre brûlée : coûte 1 Lueur de plus, coût en rouge
            }
            // carte choisie : en paysage le cadre de droite la montre en grand ; en portrait (pas de survol au doigt),
            // elle se soulève et grossit pour qu'on la lise sans appui long
            const big = LAND ? 1.1 : 1.12,
                bx = Math.min(W - HAND_CW * big * 0.55, Math.max(HAND_CW * big * 0.55, slot.x));
            const target = sel
                ? {
                      x: LAND ? slot.x : bx,
                      y: LAND ? liftedY(slot.y, big) : Math.min(slot.y, Y.hand) - 12,
                      angle: 0,
                      scale: big,
                  } /* téléphone : reste sous la rangée de boutons (Annuler, Lancer, Fin) */
                : { x: slot.x, y: slot.y, angle: slot.angle, scale: 1 };
            v.meta.hy = slot.y;
            v.meta.ha = slot.angle;
            v.meta.hi = i;
            if (isNew && !this.known[this.me].has(id)) {
                // pioche : part du tas, se retourne en route
                const top = this.pileTop(this.me);
                v.setPosition(top.x, top.y)
                    .setScale((PILE_CW * DECK_SC) / HAND_CW)
                    .setAngle(top.angle)
                    .setDepth(D.fly + i);
                const delay = drawIdx++ * 150;
                jobs.push(
                    (async () => {
                        await wait(this, delay);
                        sfx('draw'); // chaque carte a son glissement, au moment où elle part vers la main (une à une, comme l'animation)
                        await Promise.all([
                            tween(this, {
                                targets: v,
                                x: target.x,
                                y: target.y - 80,
                                angle: target.angle,
                                scale: 1,
                                duration: ms(420),
                                ease: 'Cubic.out',
                            }),
                            wait(this, 140).then(() => v!.flip(false)),
                        ]);
                        await tween(this, { targets: v, y: target.y, duration: ms(160), ease: 'Back.out' });
                        v!.setDepth(D.hand + i);
                    })(),
                );
                this.known[this.me].add(id);
            } else if (!v.meta.dragging && !v.meta.flying) {
                this.tweens.add({ targets: v, ...target, duration: ms(200), ease: 'Cubic.out' });
            }
        });
        return Promise.all(jobs).then(() => undefined);
    },

    /** Main adverse : éventail de dos de cartes ; les nouvelles arrivent depuis sa pioche. */
    layoutOppHand(this: PlayScene): Promise<void> {
        const n = this.g.players[1 - this.me].hand.length;
        const drawn = Math.max(0, n - this.oppHandShown);
        const back = this.backOf((1 - this.me) as Side);
        const redraw = () => {
            this.oppHand.removeAll(true);
            // éventail serré : passé quelques cartes, il garde la même largeur (les dos se chevauchent davantage)
            const half = (n - 1) / 2,
                step = half > 0 ? Math.min(26, OPP_FAN / half) : 0,
                tilt = half > 0 ? Math.min(8, 28 / half) : 0;
            for (let i = 0; i < n; i++) {
                const off = i - half;
                this.oppHand.add(
                    cardBack(this, off * step, Math.abs(off * step) * 0.12, back, OPP_BACK_W).setAngle(off * tilt),
                );
            }
        };
        if (!drawn || reducedMotion) {
            redraw();
            this.oppHandShown = n;
            return Promise.resolve();
        }
        const top = this.pileTop((1 - this.me) as Side);
        const jobs: Promise<void>[] = [];
        for (let k = 0; k < drawn; k++) {
            const img = cardBack(this, top.x, top.y, back, PILE_CW * DECK_SC)
                .setAngle(top.angle)
                .setDepth(D.fly);
            jobs.push(
                wait(this, k * 150)
                    .then(() =>
                        tween(this, {
                            targets: img,
                            x: this.oppHand.x,
                            y: this.oppHand.y,
                            scale: OPP_BACK_W / (PILE_CW * DECK_SC),
                            angle: jitter(k) * 30,
                            duration: ms(400),
                            ease: 'Cubic.out',
                        }),
                    )
                    .then(() => img.destroy()),
            );
        }
        this.oppHandShown = n;
        return Promise.all(jobs).then(redraw);
    },
};
