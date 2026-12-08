// Barres des joueurs (Cœur, Lueur, pioche, défausse) et panneau d'information de la carte ou du pouvoir.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { heroOf, legalActions, statsOf, handStats } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { FACTION } from '../../../factions.ts';
import { framedHero } from '../Heroes.ts';
import { CardView, tapOrHold } from '../../card.ts';
import { state } from '../../state.ts';
import { button, mat, softShadow, fit, FONT, FONT_BODY, H, LAND, ms, panel, text, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import {
    type Side,
    cid,
    PILE_CW,
    CX,
    GLIM,
    Y,
    BAR,
    BADGE_DY,
    DISCARD_X,
    DECK_X,
    pileDY,
    OPP_HAND,
    RIGHT_X,
    D,
} from './shared.ts';

export const hudMethods = {
    buildBars(this: PlayScene) {
        this.bars = [];
        for (const side of [0, 1] as Side[]) {
            const mine = side === this.me;
            const y = mine ? Y.meBar : Y.oppBar;
            const faction = mine ? state.faction : this.oppFaction;
            // tapis de jeu du peuple de ce joueur (repli : tapis commun)
            mat(
                this,
                BAR.x,
                y,
                BAR.w,
                BAR.h,
                this.textures.exists(`tapis_${faction}`) ? `tapis_${faction}` : 'tapis',
            ).setDepth(D.bar - 1);
            // Héros : avatar (toucher le sien = pouvoir), ses cœurs juste à côté (paysage : dessous), Lueur en bas.
            const hero = heroOf(this.g.players[side]);
            // paysage : le héros trône au centre, au-dessus (adversaire) ou au-dessous (toi) du plateau, ses cœurs à sa droite,
            // son nom à sa gauche ; la barre latérale garde défausse, pioche et Lueur. Portrait : tout dans la barre.
            const AD = LAND ? 116 : 172;
            const hy = mine ? Y.meHero : Y.oppHero;
            const apos = LAND ? { x: CX, y: hy } : { x: BAR.x - 290, y: y - 8 };
            this.avatarAt[side] = {
                x: apos.x,
                y: apos.y,
                r: AD / 2,
                gx: LAND ? CX + AD / 2 + 30 + 96 + 16 + GLIM + 22 + 42 : apos.x + AD * 0.46,
                gy: LAND ? hy : apos.y + AD * 0.31,
            };
            // Cœur : un grand cœur avec le compteur de PV
            const hs = LAND ? 96 : 104,
                room = hs;
            const cy = LAND ? hy : y - 10,
                my = LAND ? y + 100 : y + 58;
            const hcx = LAND ? CX + AD / 2 + 30 + hs / 2 : BAR.x - 60;
            // titre centré entre la défausse et la pioche (qui ont grossi), réduit s'il le faut pour ne pas les toucher
            if (LAND) {
                const tl = text(
                    this,
                    (DISCARD_X + DECK_X) / 2,
                    y - 100,
                    mine ? L('Toi', 'You') : L('Adversaire', 'Opponent'),
                    30,
                    '#b3ab98',
                ).setDepth(D.bar);
                const room = DECK_X - DISCARD_X - PILE_CW - 50;
                if (tl.width > room) tl.setScale(room / tl.width);
            }
            text(
                this,
                LAND ? CX - AD / 2 - 22 : hcx,
                LAND ? hy - 18 : y - 76,
                mine
                    ? hero.name
                    : this.vsHuman()
                      ? `${this.online!.opp} · ${hero.name}`
                      : L(`${hero.name} (adv.)`, `${hero.name} (opp.)`),
                LAND ? 30 : 28,
                '#e8d9b8',
            )
                .setOrigin(LAND ? 1 : 0.5, 0.5)
                .setDepth(D.bar);
            if (LAND)
                text(
                    this,
                    CX - AD / 2 - 22,
                    hy + 20,
                    L(
                        `${hero.power.name} · ${hero.power.cost} Lueur`,
                        `${hero.power.name} · ${hero.power.cost} Glimmer`,
                    ),
                    22,
                    '#f0c24b',
                )
                    .setOrigin(1, 0.5)
                    .setDepth(D.bar);
            const heartIcon = this.add.container(hcx, cy).setDepth(D.bar);
            const hearts = [this.add.image(0, 0, 'i_coeur').setDisplaySize(hs, hs)];
            const heartTxt = text(this, 0, -2, String(this.g.players[side].heart), Math.round(hs * 0.42));
            heartIcon.add([...hearts, heartTxt]);
            heartIcon.setData('txt', heartTxt);
            // panneau danger : une brèche (colonne vide sur les deux lignes) laisse ce Cœur à portée d'attaque
            const danger = this.add
                .image(apos.x - AD * 0.4, apos.y - AD * 0.38, 'i_danger')
                .setDisplaySize(AD * 0.5, AD * 0.5)
                .setDepth(D.bar + 4)
                .setVisible(false);
            danger.setData('s0', danger.scale);
            heartIcon.setData('danger', danger);
            // Lueur : à droite du Cœur (là où le regard se pose déjà), une icône avec le chiffre dessus
            const mana = this.add.container(hcx + hs / 2 + 16 + GLIM / 2, cy).setDepth(D.bar);
            const manaTxt = text(this, 0, my, '', 40, '#ffd070').setOrigin(0, 0.5).setDepth(D.bar);
            const py = y + pileDY(mine);
            if (mine) this.myDiscard = { x: DISCARD_X, y: py };
            else this.foeDiscard = { x: DISCARD_X, y: py };
            text(this, DISCARD_X, py + 2, L('défausse', 'discard'), 22, '#776f60').setDepth(D.pile - 1);
            this.add
                .rectangle(DISCARD_X, py, PILE_CW, (PILE_CW * 4) / 3)
                .setStrokeStyle(3, 0xffffff, 0.15)
                .setDepth(D.pile - 2);
            {
                // défausse touchable : ouvre la liste des cartes jouées / perdues ; un compteur rond (comme un bouton) le montre
                const dz = this.add
                    .zone(DISCARD_X, py, PILE_CW + 24, PILE_CW * 1.6)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(D.pile + 21);
                const bd = 58,
                    bx = DISCARD_X + PILE_CW * 0.46,
                    by = py + PILE_CW * BADGE_DY; // coin bas droit, comme le compteur de la pioche
                const num = text(this, 0, -2, '0', 30);
                // pastille de la défausse : une flaque de sang (les cartes mortes) ; repli sur le bouton rond
                const puddle = this.textures.exists('flaque_sang')
                    ? this.add.image(0, 2, 'flaque_sang').setDisplaySize(bd * 1.3, bd * 1.3)
                    : this.add.image(0, 0, 'bouton_rond').setDisplaySize(bd, bd);
                const badge = this.add
                    .container(bx, by, [puddle, num])
                    .setDepth(D.pile + 60)
                    .setVisible(false);
                badge.setData('txt', num);
                this.graveBadge[side] = badge;
                const hover = (on: boolean) => {
                    this.tweens.add({ targets: badge, scale: on ? 1.2 : 1, duration: 100 });
                    for (const v of this.discard[side])
                        if (v.active && !v.meta.leaving)
                            this.tweens.add({
                                targets: v,
                                scale: (PILE_CW / v.cardW) * (on ? 1.08 : 1),
                                duration: 100,
                            });
                };
                dz.on('pointerover', () => hover(true));
                dz.on('pointerout', () => hover(false));
                dz.on('pointerup', () => {
                    hover(false);
                    this.openGrave(side);
                });
            }
            const deck = this.add.container(DECK_X, py).setDepth(D.pile);
            // compteur de la pioche : même pastille ronde que la défausse, même coin
            const deckN = text(this, 0, -2, '', 30);
            this.add
                .container(DECK_X + PILE_CW * 0.46, py + PILE_CW * BADGE_DY, [
                    this.add.image(0, 0, 'bouton_rond').setDisplaySize(58, 58),
                    deckN,
                ])
                .setDepth(D.pile + 20);
            if (mine) {
                // Ravitaillement : toucher sa pioche pour piocher (coût en Lueur, autant de fois qu'on peut payer)
                this.supplyTxt = text(this, DECK_X, y - 96, '', 28, '#ffd070')
                    .setDepth(D.pile + 20)
                    .setVisible(!LAND);
                // icône de Lueur à côté du coût : piocher se paie en Lueur
                this.supplyIcon = this.add
                    .image(DECK_X, this.supplyTxt.y, 'i_lueur')
                    .setDisplaySize(40, 40)
                    .setDepth(D.pile + 20)
                    .setVisible(false);
                if (LAND) {
                    // ordinateur : un vrai bouton « Piocher · coût ★ » sous la pioche
                    const bw = 300,
                        bh = 84,
                        sc = 0.66;
                    this.supplyBtn = button(
                        this,
                        DECK_X,
                        py + (PILE_CW * 2) / 3 + 14 + (bh * sc) / 2,
                        bw,
                        '',
                        () => this.supply(),
                        true,
                        bh,
                    )
                        .setScale(sc)
                        .setDepth(D.pile + 22);
                    this.supplyBtn.add((this.supplyBtnIcon = this.add.image(0, -2, 'i_lueur').setDisplaySize(46, 46)));
                }
                const z = this.add
                    .zone(DECK_X, py, PILE_CW + 40, PILE_CW * 1.6)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(D.pile + 21);
                // ordinateur : cliquer la pioche montre les cartes qui restent (on pioche avec le bouton) ;
                // téléphone : toucher pioche quand c'est possible (sinon montre les cartes qui restent), appui long les montre toujours
                // (tutoriel : cliquer la pioche pioche aussi, pour ne jamais rester bloqué à l'étape du Ravitaillement)
                if (LAND)
                    z.on('pointerup', () => {
                        const g = this.g;
                        if (
                            this.tuto &&
                            g.active === this.me &&
                            g.winner === null &&
                            legalActions(g, false).some((a) => a.type === 'supply')
                        )
                            this.supply();
                        else this.openGrave(this.me, 0, true);
                    });
                else
                    tapOrHold(
                        z,
                        () => '',
                        () => {
                            const g = this.g,
                                can =
                                    g.active === this.me &&
                                    g.winner === null &&
                                    legalActions(g, false).some((a) => a.type === 'supply');
                            if (can) this.supply();
                            else this.openGrave(this.me, 0, true);
                        },
                        380,
                        false,
                        () => {
                            this.openGrave(this.me, 0, true);
                            return () => undefined;
                        },
                    );
                z.on('pointerover', () => this.tweens.add({ targets: deck, scale: 1.1, duration: 100 }));
                z.on('pointerout', () => this.tweens.add({ targets: deck, scale: 1, duration: 100 }));
            }
            // avatar du héros : halo (pouvoir prêt / Cœur attaquable), portrait, gemme du coût du pouvoir
            const pw = hero.power;
            const glow = this.add
                .image(0, 0, 'spark')
                .setDisplaySize(AD * 1.75, AD * 1.75)
                .setTint(FACTION[faction].glow)
                .setBlendMode('ADD')
                .setAlpha(0);
            const medal = this.add.image(0, 0, `avatar_${hero.id}`).setDisplaySize(AD, AD);
            // coût du pouvoir : en bas à droite du portrait, sauf mon héros sur ordinateur (en haut : la main est juste dessous)
            const gy = LAND && mine ? -0.36 : 0.36;
            const gem = this.add.image(AD * 0.38, AD * gy, 'gemme_cout').setDisplaySize(AD * 0.36, AD * 0.36);
            const cost = text(this, AD * 0.38, AD * (gy + 0.01), String(pw.cost), AD * 0.21);
            const parts: Phaser.GameObjects.GameObject[] = [glow, medal, gem, cost];
            if (!LAND) parts.push(text(this, 0, AD * 0.56, pw.name, 22, '#f0c24b'));
            const power = this.add
                .container(apos.x, apos.y, parts)
                .setDepth(D.bar + 2)
                .setSize(AD, AD)
                .setInteractive({ useHandCursor: true });
            power.setData('glow', glow).setData('medal', medal);
            // tap : pouvoir (le sien) ou attaque du Cœur (l'adversaire) ; appui long : fiche du pouvoir en grand
            tapOrHold(
                power,
                () => '',
                () => (mine ? this.onPower() : this.onHeart(side)),
                380,
                false,
                () => this.showPowerSheet(side),
            );
            power.on('pointerover', () => {
                this.tweens.add({ targets: power, scale: 1.08, duration: 100 });
                if (LAND) this.setPowerInfo(side);
            });
            power.on('pointerout', () => this.tweens.add({ targets: power, scale: 1, duration: 100 }));
            // zone tactile des cœurs (attaque directe)
            const zone = this.add
                .zone(hcx, cy, room + 40, hs + 40)
                .setInteractive()
                .setDepth(D.bar + 1);
            zone.on('pointerup', () => this.onHeart(side));
            this.bars[side] = { hearts, heartIcon, mana, manaTxt, deck, deckN, zone, power };
        }
        this.oppHand = this.add.container(OPP_HAND.x, OPP_HAND.y).setDepth(D.pile);
        if (!this.tuto) {
            // en ligne et contre l'ordinateur (pas dans le tutoriel) : émotes ; chrono de 60 s par tour en ligne seulement
            this.emoteButton();
            this.time.addEvent({ delay: 100, loop: true, callback: () => this.tickClock() });
        }
    },

    buildInfoPanel(this: PlayScene) {
        this.infoMat = null;
        this.infoMatF = '';
        this.setInfoMat(state.faction);
        this.infoPh = text(
            this,
            RIGHT_X,
            400,
            L('Survole une carte\npour la voir en grand', 'Hover over a card\nto see it up close'),
            30,
            '#8a8270',
            { align: 'center' },
        ).setDepth(D.bar);
    },

    /** Tapis du cadre de détail : celui du peuple de la carte (ou du héros) montrée, en fondu. */
    setInfoMat(this: PlayScene, faction: string | undefined) {
        if (this.infoPh && this.infoId) this.infoPh.setVisible(false);
        if (!faction || faction === this.infoMatF) return;
        this.infoMatF = faction;
        const key = this.textures.exists(`tapis_${faction}`) ? `tapis_${faction}` : 'tapis';
        const old = this.infoMat,
            m = mat(this, RIGHT_X, 400, 400, 440, key)
                .setDepth(D.bar - 1)
                .setAlpha(old ? 0 : 1);
        if (old) {
            this.tweens.add({ targets: m, alpha: 1, duration: ms(160) });
            this.tweens.add({ targets: old, alpha: 0, duration: ms(160), onComplete: () => old.destroy() });
        }
        this.infoMat = m;
    },

    /** Valeurs du moment d'une carte en main (clé « id#exemplaire ») : bonus « morts depuis la pioche », alliés, jour… */
    handLive(this: PlayScene, key: string) {
        const id = cid(key),
            c = CARD_BY_ID[id];
        if (c.kind !== 'creature') return undefined;
        const hs = handStats(this.g, this.me, id, Number(key.split('#')[1] ?? 0));
        const w = this.g.players[this.me].wounds?.find((x) => x.id === id);
        return { atk: hs.atk, hp: w ? Math.max(1, hs.hp - w.damage) : hs.hp, hurt: !!w?.damage };
    },

    /** Valeurs du moment d'une créature en jeu. */
    boardLive(this: PlayScene, uid: number) {
        for (const side of [0, 1] as Side[]) {
            const c = this.g.players[side].board.find((x) => x.uid === uid);
            if (c) {
                const st = statsOf(this.g, side, c);
                return { atk: st.atk, hp: Math.max(0, st.hp - c.damage), hurt: c.damage > 0 };
            }
        }
        return undefined;
    },

    /** Cadre de détail : remet à jour les valeurs de la carte montrée (elles évoluent pendant la partie). */
    refreshInfo(this: PlayScene) {
        const st = this.infoLive?.();
        if (st && this.infoCard instanceof CardView) this.infoCard.setStats(st.atk, st.hp, !!st.hurt);
    },

    setInfo(this: PlayScene, id: string, live?: () => { atk: number; hp: number; hurt?: boolean } | undefined) {
        if (!LAND) return;
        this.infoLive = live ?? null;
        if (id === this.infoId) {
            this.refreshInfo();
            return;
        }
        this.infoId = id;
        this.setInfoMat(CARD_BY_ID[id]?.faction);
        const old = this.infoCard;
        if (old) this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: () => old.destroy() });
        const v = new CardView(this, id, 270)
            .setPosition(RIGHT_X, 397)
            .setDepth(D.bar + 2)
            .setAlpha(0)
            .setScale(0.92);
        v.addAt(softShadow(this, 0, 10, v.cardW * 0.96, v.cardH * 0.96, 22), 0); // ombre portée sur le tapis
        this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(140) });
        this.infoCard = v;
        this.refreshInfo();
    },

    /** Paysage : le panneau de droite décrit le pouvoir. */
    setPowerInfo(this: PlayScene, side: Side = this.me) {
        const h = heroOf(this.g.players[side]),
            pw = h.power;
        this.setHint(
            L(
                `${h.name} · ${pw.name} (${pw.cost} Lueur) : ${pw.text}`,
                `${h.name} · ${pw.name} (${pw.cost} Glimmer): ${pw.text}`,
            ),
        );
        // ordinateur : la fiche du pouvoir dans le cadre de détail (à la place de la carte survolée)
        const id = `pouvoir:${side}`;
        if (!LAND || this.infoId === id) return;
        this.infoId = id;
        this.setInfoMat(heroOf(this.g.players[side]).faction);
        const old = this.infoCard;
        if (old) this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: () => old.destroy() });
        const v = this.powerSheet(side, 360, 410, false)
            .setPosition(RIGHT_X, 400)
            .setDepth(D.bar + 2)
            .setAlpha(0)
            .setScale(0.92);
        this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(140) });
        this.infoCard = v;
    },

    /** Fiche du pouvoir d'un héros : portrait, nom, pouvoir, coût, effet. */
    powerSheet(this: PlayScene, side: Side, w: number, h: number, border = true): Phaser.GameObjects.Container {
        const hero = heroOf(this.g.players[side]),
            pw = hero.power;
        // marge : au moins l'épaisseur du bois du panneau (coin du cadre à l'échelle), pour que rien ne déborde sur le bord
        const fk = this.textures.exists('panneau_cadre') ? 'panneau_cadre' : 'panneau';
        const fsrc = this.textures.get(fk).getSourceImage() as { width: number; height: number };
        const edge = Math.min(fsrc.height * 0.28, w / 2, h / 2);
        const top = -h / 2,
            pad = border ? Math.max(h * 0.05, edge * 0.7) : 0;
        const inner = w - 2 * (border ? Math.max(22, edge * 0.7) + 12 : 22); // largeur utile, entre les montants du cadre
        // téléphone : posée sur un panneau de bois ; ordinateur : directement sur le tapis du cadre de détail
        const parts: Phaser.GameObjects.GameObject[] = border ? [panel(this, 0, 0, w, h)] : [];
        // portrait dans le cadre ornementé du peuple (comme au choix du héros), gemme du coût sur le coin du cadre
        const fw = Math.min(w * 0.55, h * 0.4, (h * 0.5 - 2 * pad) / 1.1),
            fh = fw * 1.1,
            py = top + pad + fh / 2;
        parts.push(...framedHero(this, hero, 0, py, fw));
        const gs = fw * 0.3;
        parts.push(
            this.add.image(fw * 0.4, py + fh * 0.36, 'gemme_cout').setDisplaySize(gs, gs),
            text(this, fw * 0.4, py + fh * 0.37, String(pw.cost), Math.round(gs * 0.58)),
        );
        let y = top + pad + fh + 4;
        // nom du héros sur un ruban de parchemin (étiré par le milieu : les bouts enroulés gardent leur forme)
        const rsrc = this.textures.get('ruban_nom').getSourceImage() as { width: number; height: number };
        const rh = h * 0.15,
            k = rh / rsrc.height,
            rw = Math.min(w * 0.92, Math.max(rsrc.width * k, w * 0.8));
        const rib = this.add
            .nineslice(
                0,
                y + rh / 2,
                'ruban_nom',
                undefined,
                rw / k,
                rsrc.height,
                rsrc.width * 0.3,
                rsrc.width * 0.3,
                0,
                0,
            )
            .setScale(k);
        const hname = this.add
            .text(0, y + rh * 0.42, hero.name, {
                fontFamily: FONT,
                fontSize: `${Math.round(rh * 0.42)}px`,
                color: '#3a2412',
            })
            .setOrigin(0.5);
        fit(hname, rw - rsrc.width * 0.42 * k, rh * 0.5, Math.round(rh * 0.42), 12);
        parts.push(rib, hname);
        y += rh + 2;
        // puis le nom du pouvoir, à la couleur du peuple
        const name = text(this, 0, y, pw.name, Math.round(h * 0.07), FACTION[hero.faction].color).setOrigin(0.5, 0);
        fit(name, inner, h * 0.09, Math.round(h * 0.07), 14);
        name.setWordWrapWidth(null as unknown as number);
        y += name.height + 2;
        const fsz = Math.round(h * 0.05);
        // coût : le nombre suivi de l'icône de Lueur, centrés ensemble
        const csz = Math.round(h * 0.065);
        const foot = text(this, 0, h / 2 - pad, String(pw.cost), csz, '#f3e6b8').setOrigin(0.5, 1);
        const gem = this.add.image(0, 0, 'i_lueur');
        gem.setScale((csz * 1.3) / Math.max(gem.width, gem.height));
        const gap = 4,
            tw = foot.width + gap + gem.displayWidth;
        foot.setX(-tw / 2 + foot.width / 2);
        gem.setPosition(tw / 2 - gem.displayWidth / 2, h / 2 - pad - foot.height / 2);
        parts.push(gem);
        const bsz = Math.round(h * 0.052);
        const body = this.add
            .text(0, y, pw.text, {
                fontFamily: FONT_BODY,
                fontStyle: '800',
                fontSize: `${bsz}px`,
                color: '#efe8d8',
                align: 'center',
                stroke: '#000',
                strokeThickness: 4,
            })
            .setOrigin(0.5, 0);
        fit(body, inner, h / 2 - pad - foot.height - 6 - y, bsz, 14);
        parts.push(name, body, foot);
        return this.add.container(0, 0, parts);
    },

    /** Téléphone (appui long sur un portrait) : la fiche du pouvoir en grand, jusqu'au relâchement. */
    showPowerSheet(this: PlayScene, side: Side): () => void {
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.78)
            .setDepth(1200)
            .setAlpha(0);
        const sw = Math.min(W * 0.84, 760),
            sh = sw * 1.12;
        const v = this.powerSheet(side, sw, sh)
            .setPosition(W / 2, H * 0.42)
            .setDepth(1201)
            .setAlpha(0)
            .setScale(0.7);
        this.tweens.add({ targets: dim, alpha: 1, duration: 140 });
        this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: 200, ease: 'Back.out' });
        return () =>
            this.tweens.add({
                targets: [dim, v],
                alpha: 0,
                duration: 120,
                onComplete: () => {
                    dim.destroy();
                    v.destroy();
                },
            });
    },
};
