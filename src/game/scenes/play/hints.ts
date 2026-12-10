// Consignes et cibles : ce qui est jouable maintenant, texte d'aide, emplacements d'insertion, aperçu de poussée.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import { effectText } from '../../../cards/helpers.ts';
import {
    powerAims,
    canMove as canMoveC,
    twoTargets,
    TARGETED,
    attackTargets,
    aimTargets,
    currentEvent,
    EVENTS,
    freeSlots,
    isAsleep,
    isRanged,
    isReady,
    heroOf,
    pushTarget,
    slotFree,
} from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { sfx } from '../../audio.ts';
import { shoot } from '../../projectiles.ts';
import { LAND, ms } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { slotSpell } from './marks.ts';
import { type Side, cid, isRangedId, BOARD_CW, SLOT_STEP, slotX, rowY, HINT, D } from './shared.ts';

export const hintsMethods = {
    validTargets(this: PlayScene) {
        const g = this.g,
            out = { creatures: new Set<number>(), heart: false };
        if (g.active !== this.me || g.winner !== null) return out;
        const opp = (1 - this.me) as Side;
        // effet d'entrée : les Remparts protègent les autres créatures, comme contre un tir
        if (this.aimPlace) for (const i of aimTargets(g, this.me)) out.creatures.add(g.players[opp].board[i].uid);
        if (this.selHand) {
            const c = CARD_BY_ID[cid(this.selHand)];
            if (c.kind === 'spell' && (c.target === 'enemy' || c.target === 'ally'))
                g.players[c.target === 'enemy' ? opp : this.me].board.forEach((cr) => out.creatures.add(cr.uid));
        }
        const pSide = this.powerSide();
        if (pSide) g.players[pSide === 'enemy' ? opp : this.me].board.forEach((cr) => out.creatures.add(cr.uid));
        if (this.selAtt !== null) {
            const att = g.players[this.me].board.find((c) => c.uid === this.selAtt);
            for (const t of attackTargets(g, att)) {
                if (t === 'heart') out.heart = true;
                else out.creatures.add(g.players[opp].board[t].uid);
            }
        }
        return out;
    },

    /** Consigne sur une ligne : la police rétrécit si le texte est long. */
    setHint(this: PlayScene, str: string) {
        // rien à dire : le bandeau disparaît (portrait : il ne s'affiche que pendant une sélection)
        const on = str !== '';
        this.hint.setVisible(on);
        this.hintBg.setVisible(on);
        if (!on) return;
        let size = HINT.size;
        this.hint.setFontSize(size).setText(str);
        const fits = () => this.hint.height <= HINT.h - (LAND ? 24 : 2); // téléphone : 2 lignes au plus
        while (!fits() && size > 18) this.hint.setFontSize(--size);
        // toujours trop long (journal du bot) : on coupe
        while (!fits() && str.length > 10) {
            str = str.slice(0, -2);
            this.hint.setText(str.trimEnd() + '…');
        }
    },

    hintText(this: PlayScene): string {
        const g = this.g;
        if (g.winner !== null) return '';
        if (g.active !== this.me) return LAND ? this.lastMsg : ''; // ordinateur : le dernier coup adverse
        const me = g.players[this.me];
        if (this.mustDiscard()) {
            const n = me.discardDue ?? 1;
            return L(
                `L’adversaire t’oblige à défausser ${n > 1 ? `${n} cartes` : 'une carte'} : touche celle que tu jettes, puis ta défausse (ou « Jeter »).`,
                `Your opponent forces you to discard ${n > 1 ? `${n} cards` : 'a card'}: tap the one you throw away, then your discard pile (or “Discard”).`,
            );
        }
        if (this.aimPlace) {
            const c = CARD_BY_ID[cid(this.aimPlace.key)];
            return L(
                `${c.name} arrive (${c.onPlay.map(effectText).join(', ')}) : choisis la cible (créature ennemie en surbrillance).`,
                `${c.name} arrives (${c.onPlay.map(effectText).join(', ')}): pick the target (highlighted enemy creature).`,
            );
        }
        if (this.selHand) {
            const c = CARD_BY_ID[cid(this.selHand)];
            if (c.kind === 'creature')
                return L(
                    `Emplacement : en 2e ligne, elle est protégée par la créature devant elle${isRangedId(c.id) ? ' (et tire quand même)' : ' (et n’attaque que si la case devant est libre)'}`,
                    `Pick a slot: in the back row, it’s shielded by the creature in front${isRangedId(c.id) ? ' (and still shoots)' : ' (and only attacks if the slot in front is free)'}`,
                );
            if (c.target === 'none' && !slotSpell(c))
                return L(
                    'Touche « Lancer » ou glisse le sort vers le plateau.',
                    'Tap “Cast” or drag the spell onto the board.',
                );
            if (slotSpell(c))
                return L(
                    `${c.name} : ${c.onPlay.map(effectText).join(', ')}. Touche ${c.target === 'enemySlot' ? 'un emplacement vide adverse' : 'un de tes emplacements vides'} en surbrillance, ou glisses-y le sort.`,
                    `${c.name}: ${c.onPlay.map(effectText).join(', ')}. Tap ${c.target === 'enemySlot' ? 'an empty enemy slot' : 'one of your empty slots'} that is highlighted, or drag the spell onto it.`,
                );
            // la consigne dit ce que l'effet va faire au moment de choisir sa cible
            const who =
                c.target === 'enemy'
                    ? L('touche une créature ennemie en surbrillance', 'tap a highlighted enemy creature')
                    : L('touche une de tes créatures en surbrillance', 'tap one of your highlighted creatures');
            if (twoTargets(c)) {
                const [e1, e2] = c.onPlay.filter((e) => TARGETED.has(e.t));
                return this.second?.key === this.selHand
                    ? L(
                          `${c.name}, 2e effet : ${effectText(e2)}. Choisis sa cible : ${who} (la même si tu veux).`,
                          `${c.name}, 2nd effect: ${effectText(e2)}. Choose its target: ${who} (the same one if you like).`,
                      )
                    : L(
                          `${c.name}, 1er effet : ${effectText(e1)}. Choisis sa cible : ${who}.`,
                          `${c.name}, 1st effect: ${effectText(e1)}. Choose its target: ${who}.`,
                      );
            }
            return L(
                `${c.name} : ${c.onPlay.map(effectText).join(', ')}. Pour cela, ${who}.`,
                `${c.name}: ${c.onPlay.map(effectText).join(', ')}. To do so, ${who}.`,
            );
        }
        if (this.selPower) {
            const pw = heroOf(me).power;
            if (pw.target === 'each') {
                // une cible par effet : on annonce l'effet de l'étape en cours
                const n = this.powerPicks.length,
                    aims = powerAims(pw),
                    e = pw.effects.filter((x) => TARGETED.has(x.t))[n],
                    ally = aims[n] === 'ally';
                const what = e ? effectText(e) : pw.text;
                return L(
                    `${pw.name} (${n + 1}/${aims.length}) : touche ${ally ? 'un allié' : 'une créature ennemie'} — ${what}`,
                    `${pw.name} (${n + 1}/${aims.length}): tap ${ally ? 'an ally' : 'an enemy creature'} — ${what}`,
                );
            }
            if (this.powerPlaces())
                return L(
                    `${pw.name} : touche l'emplacement vide où poser la créature.`,
                    `${pw.name}: tap the empty slot where the creature goes.`,
                );
            return L(
                `${pw.name} : touche ${pw.target === 'ally' ? 'un allié' : 'une créature ennemie'} (${pw.text})`,
                `${pw.name}: tap ${pw.target === 'ally' ? 'an ally' : 'an enemy creature'} (${pw.text})`,
            );
        }
        const sel = me.board.find((c) => c.uid === this.selAtt || c.uid === this.selMove);
        if (sel) {
            const parts: string[] = [];
            if (this.selAtt !== null) {
                const t = attackTargets(g, sel);
                const foe = g.players[1 - this.me].board;
                if (isRanged(sel)) {
                    const safe = L(', sans riposte', ', no retaliation');
                    const foeB = g.players[1 - this.me].board;
                    parts.push(
                        t.includes('heart')
                            ? L(
                                  `À distance : vise une créature ou le Cœur${safe}`,
                                  `Ranged: target a creature or the Heart${safe}`,
                              )
                            : foeB.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart'))
                              ? L(
                                    `À distance${safe} : le Rempart arrête aussi les flèches, vise une cible en rouge`,
                                    `Ranged${safe}: the Bulwark stops arrows too, pick a red target`,
                                )
                              : L(
                                    `À distance : vise n’importe quelle créature${safe}`,
                                    `Ranged: target any creature${safe}`,
                                ),
                    );
                } else
                    parts.push(
                        t.includes('heart')
                            ? L(
                                  'Ligne adverse percée : vise une créature ou le Cœur !',
                                  'Enemy line broken: target a creature or the Heart!',
                              )
                            : foe.some((c) => c.row === 0 && CARD_BY_ID[c.cardId].keywords.includes('rempart'))
                              ? L(
                                    'Rempart : il protège toutes les autres créatures, attaque-le d’abord.',
                                    'Bulwark: it shields every other creature, attack it first.',
                                )
                              : foe.some((c) => c.row === 1 && CARD_BY_ID[c.cardId].keywords.includes('rempart'))
                                ? L(
                                      'Rempart en 2e ligne : il protège le Cœur et passe avant les autres de sa ligne.',
                                      'Bulwark in the back row: it shields the Heart and must be hit before the rest of its row.',
                                  )
                                : foe.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart'))
                                  ? L(
                                        'Un Rempart protège le Cœur : attaque une créature.',
                                        'A Bulwark shields the Heart: attack a creature.',
                                    )
                                  : L(
                                        'Attaque une créature de la 1re ligne adverse.',
                                        'Attack a creature in the enemy front row.',
                                    ),
                    );
            }
            if (this.selAtt === null && currentEvent(g) === 'e_brouillard' && isRanged(sel))
                parts.push(
                    L(
                        'Brouillard : elle ne peut pas tirer ce tour-ci',
                        `${EVENTS.e_brouillard.name}: it can’t shoot this turn`,
                    ),
                );
            if (
                this.selAtt === null &&
                sel.row === 1 &&
                !isRanged(sel) &&
                me.board.some((x) => x.row === 0 && x.slot === sel.slot)
            )
                parts.push(
                    L(
                        'Bloquée : un allié est devant elle (corps à corps)',
                        'Blocked: an ally is in front of it (melee)',
                    ),
                );
            if (this.selMove !== null && canMoveC(g, sel))
                parts.push(L('ou déplace-la (emplacement bleu)', 'or move it (blue slot)'));
            // états en cours (poison, sommeil, armure, bonus) : rappelés en tête, avec ce qu'ils font
            const st: string[] = [];
            if (sel.poison && sel.poison > 0)
                st.push(
                    L(
                        `☠ Empoisonnée : −${CONFIG.POISON_DMG} PV au début de tes ${sel.poison > 1 ? `${sel.poison} prochains tours` : 'prochain tour'}`,
                        `☠ Poisoned: −${CONFIG.POISON_DMG} HP at the start of your next ${sel.poison > 1 ? `${sel.poison} turns` : 'turn'}`,
                    ),
                );
            if (isAsleep(g, sel))
                st.push(L('Endormie : elle n’attaque pas ce tour-ci', 'Asleep: it can’t attack this turn'));
            if (sel.armor) st.push(L('Armure : le prochain dégât est absorbé', 'Armor: the next damage is absorbed'));
            const sign = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
            if (sel.buffAtk || sel.buffHp)
                st.push(
                    L(
                        `Bonus : ${[sel.buffAtk ? `${sign(sel.buffAtk)} ATQ` : '', sel.buffHp ? `${sign(sel.buffHp)} PV` : ''].filter(Boolean).join(' ')}`,
                        `Bonus: ${[sel.buffAtk ? `${sign(sel.buffAtk)} ATK` : '', sel.buffHp ? `${sign(sel.buffHp)} HP` : ''].filter(Boolean).join(' ')}`,
                    ),
                );
            // pourquoi elle ne peut plus agir
            const why = sel.attacked
                ? L('Elle a déjà agi ce tour-ci.', 'It has already acted this turn.')
                : L('Elle ne peut plus agir ce tour-ci.', 'It can’t do anything else this turn.');
            const act = parts.join(' — ') || (isAsleep(g, sel) ? '' : why);
            return [st.join(' · '), act].filter(Boolean).join(' — ') || why;
        }
        // rien de sélectionné : pas de consigne, le halo vert montre déjà les créatures prêtes
        return '';
    },

    /** Emplacements libres en surbrillance : dorés pour poser la créature choisie, bleus pour déplacer. */
    drawInserts(this: PlayScene) {
        this.inserts.forEach((o) => o.destroy());
        this.inserts = [];
        const g = this.g;
        if (g.active !== this.me || g.winner !== null) return;
        const c = this.selHand ? CARD_BY_ID[cid(this.selHand)] : null;
        if (c && slotSpell(c)) return this.drawMarkTargets(c); // sort de marque ou d'invocation : emplacements vides visés
        // pouvoir qui invoque, armé : le joueur touche l'emplacement de la créature
        if (this.selPower && this.powerPlaces())
            return this.drawSlotPicks(true, (f) => this.run({ type: 'power', row: f.row, slot: f.slot }));
        const placing = !!c && c.kind === 'creature';
        const mv = this.selMove !== null ? g.players[this.me].board.find((c) => c.uid === this.selMove) : undefined;
        const moving = !!mv && canMoveC(g, mv);
        if (!placing && !moving) return;
        const color = placing ? 0xf0c24b : 0x6fb8ff;
        for (const f of freeSlots(g.players[this.me])) {
            const r = this.add
                .rectangle(slotX(f.slot), rowY(true, f.row), BOARD_CW, (BOARD_CW * 4) / 3, color, 0.22)
                .setStrokeStyle(5, color, 0.95)
                .setDepth(D.board + 5)
                .setInteractive({ useHandCursor: true });
            this.tweens.add({ targets: r, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
            r.on('pointerover', () => r.setFillStyle(color, 0.45));
            r.on('pointerout', () => r.setFillStyle(color, 0.22));
            r.on('pointerup', () => {
                if (this.aimDrag || this.moveDrag !== null) return; // glisser-déposer : géré au lâcher (scène)
                if (placing && this.selHand) this.playCard(this.selHand, { row: f.row, slot: f.slot });
                else if (moving) this.moveSelected(f.row, f.slot);
            });
            this.inserts.push(r);
        }
        // pose au toucher sur une créature : elle glisse vers le côté opposé à celui touché (si la place est libre)
        if (placing)
            for (const occ of g.players[this.me].board) {
                if (
                    pushTarget(g.players[this.me], occ.row, occ.slot, 1) === null &&
                    !slotFree(g.players[this.me], 1 - occ.row, occ.slot)
                )
                    continue;
                const r = this.add
                    .rectangle(slotX(occ.slot), rowY(true, occ.row), BOARD_CW, (BOARD_CW * 4) / 3, color, 0.08)
                    .setStrokeStyle(3, color, 0.6)
                    .setDepth(D.board + 5)
                    .setInteractive({ useHandCursor: true });
                r.on('pointerup', (p: Phaser.Input.Pointer) => {
                    const spot = this.spotAt(p.worldX, p.worldY);
                    if (spot && this.selHand)
                        this.playCard(this.selHand, { row: spot.row, slot: spot.slot, push: spot.push });
                });
                this.inserts.push(r);
            }
    },

    /** Emplacement visé par un point (glisser-déposer ou toucher) : libre, ou occupé si la créature en place peut glisser
     *  sur un emplacement voisin libre. Viser la moitié droite d'une créature la pousse à gauche, et inversement. */
    spotAt(this: PlayScene, x: number, y: number): { row: 0 | 1; slot: number; push?: -1 | 1 | 'v' } | null {
        const me = this.g.players[this.me];
        let best: { row: 0 | 1; slot: number } | null = null,
            bd = Infinity;
        for (const row of [0, 1] as const)
            for (let slot = 0; slot < CONFIG.ROW_SIZE; slot++) {
                const d = Math.hypot(slotX(slot) - x, rowY(true, row) - y);
                if (d < bd) {
                    bd = d;
                    best = { row, slot };
                }
            }
        if (!best || bd > SLOT_STEP * 0.75) return null;
        if (!me.board.some((c) => c.row === best!.row && c.slot === best!.slot)) return best;
        // viser le bord haut / bas de la créature (côté opposé à l'autre ligne) la pousse sur l'autre ligne ;
        // viser sa moitié droite / gauche la pousse à gauche / à droite
        const dx = (x - slotX(best.slot)) / (BOARD_CW / 2),
            dy = (y - rowY(true, best.row)) / ((BOARD_CW * 2) / 3);
        const otherY = rowY(true, 1 - best.row),
            away = Math.sign(rowY(true, best.row) - otherY); // côté opposé à l'autre ligne
        const vOk = slotFree(me, 1 - best.row, best.slot);
        const to = pushTarget(me, best.row, best.slot, x > slotX(best.slot) ? -1 : 1);
        const wantV = Math.abs(dy) > Math.abs(dx) && Math.sign(dy) === away;
        if (vOk && (wantV || to === null)) return { ...best, push: 'v' };
        return to === null ? null : { ...best, push: to < best.slot ? -1 : 1 };
    },

    /** Aperçu de la poussée pendant un glisser : la créature visée se décale vers sa future place. */
    previewPush(this: PlayScene, spot: { row: 0 | 1; slot: number; push?: -1 | 1 | 'v' } | null) {
        const me = this.g.players[this.me];
        const occ = spot?.push ? me.board.find((c) => c.row === spot.row && c.slot === spot.slot) : undefined;
        if (this.pushPreview && this.pushPreview.uid !== occ?.uid) {
            const v = this.creatures.get(this.pushPreview.uid);
            // l'aperçu du décalage peut encore être en cours : on l'arrête, sinon il finit APRÈS le retour et la carte reste décalée
            if (v) {
                this.tweens.killTweensOf(v);
                this.tweens.add({ targets: v, x: this.pushPreview.x, y: this.pushPreview.y, duration: ms(140) });
            }
            this.pushPreview = null;
        }
        if (occ && spot?.push && this.pushPreview && this.pushPreview.dir !== spot.push) {
            // même créature, autre sens : on la replace d'abord
            const v = this.creatures.get(occ.uid);
            if (v) {
                this.tweens.killTweensOf(v);
                v.setPosition(this.pushPreview.x, this.pushPreview.y);
            }
            this.pushPreview = null;
        }
        if (occ && spot?.push && !this.pushPreview) {
            const v = this.creatures.get(occ.uid);
            if (v) {
                this.pushPreview = { uid: occ.uid, x: v.x, y: v.y, dir: spot.push };
                const to =
                    spot.push === 'v'
                        ? { y: rowY(true, occ.row) + (rowY(true, 1 - occ.row) - rowY(true, occ.row)) * 0.55 }
                        : { x: slotX(spot.slot + spot.push * 0.55) };
                this.tweens.add({ targets: v, ...to, duration: ms(160), ease: 'Sine.out' });
                sfx('hover_carte'); // la créature en place glisse pour faire de la place
            }
        }
    },

    /** Emplacement libre de ma rangée le plus proche d'un point (glisser-déposer), ou null. */
    nearestFree(this: PlayScene, x: number, y: number) {
        let best: { row: 0 | 1; slot: number } | null = null,
            bd = Infinity;
        for (const f of freeSlots(this.g.players[this.me])) {
            const d = Math.hypot(slotX(f.slot) - x, rowY(true, f.row) - y);
            if (d < bd) {
                bd = d;
                best = f;
            }
        }
        return bd < SLOT_STEP * 0.9 ? best : null;
    },
};
