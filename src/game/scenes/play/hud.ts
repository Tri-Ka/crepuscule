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
import { softShadow, fit, fitLine, FONT, FONT_BODY, H, LAND, ms, panel, text, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { applyDuelDecor } from '../../duel-decor.ts';
import {
    type Side,
    cid,
    PILE_CW,
    Y,
    BADGE_DY,
    discardAt,
    deckAt,
    OPP_HAND,
    INFO,
    HERO_ROW,
    DECK_SC,
    D,
} from './shared.ts';

export const hudMethods = {
    buildBars(this: PlayScene) {
        // décor propre à l'affrontement (peuple du joueur à gauche) : ici, tous les débuts de partie passent par là
        applyDuelDecor(
            this,
            this.bgDay,
            this.bgNight,
            this.g.players[this.me].faction,
            this.g.players[1 - this.me].faction,
        );
        this.bars = [];
        for (const side of [0, 1] as Side[]) {
            const mine = side === this.me;
            const y = mine ? Y.meBar : Y.oppBar;
            const faction = mine ? state.faction : this.oppFaction;
            // bandeau à double filet doré, sans fond : avatar à gauche, puis nom, Cœur et Lueur dessus
            this.heroBand(y);
            // Héros : avatar (toucher le sien = pouvoir), son Cœur, la Lueur à droite du Cœur.
            const hero = heroOf(this.g.players[side]);
            const AD = HERO_ROW.ad;
            const hy = y;
            const apos = { x: HERO_ROW.avatar, y: hy };
            this.avatarAt[side] = {
                x: apos.x,
                y: apos.y,
                r: AD / 2,
                // chrono du tour (en ligne) : ordinateur, à gauche de l'avatar ; téléphone, en badge sur le portrait
                gx: LAND ? apos.x - AD / 2 - 50 : apos.x + AD * 0.46,
                gy: LAND ? hy : apos.y + AD * 0.31,
            };
            // Cœur : un grand cœur avec le compteur de PV
            const hs = LAND ? 92 : 100,
                room = hs;
            const cy = hy,
                my = LAND ? y + 100 : y + 58;
            const hcx = HERO_ROW.heart;
            const heroName = text(
                this,
                apos.x + AD / 2 + 22,
                hy,
                mine
                    ? hero.name
                    : this.vsHuman()
                      ? `${this.online!.opp} · ${hero.name}`
                      : LAND
                        ? L(`${hero.name} (adv.)`, `${hero.name} (opp.)`)
                        : hero.name, // téléphone : place comptée, le bandeau du haut est celui de l'adversaire
                LAND ? 32 : 34,
                '#f3ead8',
            )
                .setOrigin(0, 0.5)
                .setDepth(D.bar);
            // le nom tient entre l'avatar et le Cœur
            const nameRoom = hcx - hs / 2 - 16 - heroName.x;
            fitLine(heroName, nameRoom, LAND ? 32 : 34, 16); // police réduite, jamais mise à l'échelle (flou)
            // (ordinateur : le nom et le coût du pouvoir sont dans sa fiche, au survol du portrait)
            const heartIcon = this.add.container(hcx, cy).setDepth(D.bar);
            const hearts = [this.add.image(0, 0, 'i_coeur').setDisplaySize(hs, hs)];
            const heartTxt = text(this, 0, -2, String(this.g.players[side].heart), Math.round(hs * 0.42));
            heartIcon.add([...hearts, heartTxt]);
            heartIcon.setData('txt', heartTxt);
            // panneau danger : une brèche (colonne vide sur les deux lignes) laisse ce Cœur à portée d'attaque
            // (en haut à gauche du Cœur : c'est lui qui est menacé, pas le héros)
            const danger = this.add
                .image(hcx - hs * 0.48, cy - hs * 0.42, 'i_danger')
                .setDisplaySize(hs * 0.5, hs * 0.5)
                .setDepth(D.bar + 4)
                .setVisible(false);
            danger.setData('s0', danger.scale);
            heartIcon.setData('danger', danger);
            // Lueur : à droite du Cœur (là où le regard se pose déjà), une icône avec le chiffre dessus
            const mana = this.add.container(HERO_ROW.glim, cy).setDepth(D.bar);
            const manaTxt = text(this, 0, my, '', 40, '#ffd070').setOrigin(0, 0.5).setDepth(D.bar);
            // défausse (face visible) et pioche (face cachée) : coins de l'écran sur ordinateur, bouts de la barre sur téléphone
            const dAt = discardAt(mine),
                kAt = deckAt(mine);
            const DISCARD_X = dAt.x,
                DECK_X = kAt.x,
                py = dAt.y;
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
                    if (this.overlay.length) return; // une fenêtre est ouverte par-dessus (ex. « Capituler ? »)
                    // défausse imposée, carte déjà choisie : toucher sa défausse la jette (comme la glisser dessus)
                    if (mine && this.mustDiscard() && this.selHand) this.discardSelected();
                    else this.openGrave(side);
                });
            }
            // pioche : ordinateur, petite, au bout du bandeau du héros ; téléphone, au bout de sa barre
            const ky = kAt.y,
                kw = PILE_CW * DECK_SC; // largeur affichée d'une carte de la pioche
            const deck = this.add.container(DECK_X, ky).setDepth(D.pile).setScale(DECK_SC);
            // compteur de la pioche : même pastille ronde que la défausse, même coin
            const deckN = text(this, 0, -2, '', 30);
            this.add
                .container(DECK_X + kw * 0.46, ky + kw * BADGE_DY, [
                    this.add.image(0, 0, 'bouton_rond').setDisplaySize(58, 58),
                    deckN,
                ])
                .setDepth(D.pile + 20);
            if (mine) {
                // Ravitaillement : toucher sa pioche pour piocher (coût en Lueur, autant de fois qu'on peut payer).
                // Le coût seul, écrit sur une icône de Lueur posée sur le coin haut gauche de la pioche.
                const badge = { x: DECK_X - kw * 0.42, y: ky - kw * 0.58 },
                    bs = LAND ? 54 : 66;
                this.supplyTxt = text(this, badge.x, badge.y - 2, '', LAND ? 26 : 32)
                    .setDepth(D.pile + 24)
                    .setColor('#ffffff');
                this.supplyIcon = this.add
                    .image(badge.x, badge.y, 'i_lueur')
                    .setDisplaySize(bs, bs)
                    .setDepth(D.pile + 23)
                    .setVisible(false);
                const z = this.add
                    .zone(DECK_X, ky, kw + 40, kw * 1.6)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(D.pile + 21);
                // toucher : pioche quand c'est possible (sinon montre les cartes qui restent) ; appui long : les montre
                tapOrHold(
                    z,
                    () => '',
                    () => {
                        if (this.canSupply()) this.supply();
                        else this.openGrave(this.me, 0, true);
                    },
                    380,
                    false,
                    () => {
                        this.openGrave(this.me, 0, true);
                        return () => undefined;
                    },
                );
                if (LAND)
                    z.on('pointerover', () =>
                        this.setHint(
                            L(
                                'Pioche · clic : piocher · maintenir : voir les cartes restantes',
                                'Deck · click: draw · hold: see the cards left',
                            ),
                        ),
                    );
                z.on('pointerover', () => this.tweens.add({ targets: deck, scale: DECK_SC * 1.1, duration: 100 }));
                z.on('pointerout', () => {
                    this.tweens.add({ targets: deck, scale: DECK_SC, duration: 100 });
                    if (LAND) this.setHint(this.hintText());
                });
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
            // coût du pouvoir : en bas à droite du portrait (le panneau danger est en haut à gauche)
            const gy = 0.36;
            const gem = this.add.image(AD * 0.38, AD * gy, 'gemme_cout').setDisplaySize(AD * 0.36, AD * 0.36);
            const cost = text(this, AD * 0.38, AD * (gy + 0.01), String(pw.cost), AD * 0.21);
            const parts: Phaser.GameObjects.GameObject[] = [glow, medal, gem, cost];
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
            power.on('pointerout', () => {
                this.tweens.add({ targets: power, scale: 1, duration: 100 });
                if (LAND) this.setHint(this.hintText()); // la description du pouvoir s'efface avec le survol
            });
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

    /** Je peux piocher maintenant (mon tour, partie en cours, Lueur suffisante). */
    canSupply(this: PlayScene): boolean {
        const g = this.g;
        return g.active === this.me && g.winner === null && legalActions(g, false).some((a) => a.type === 'supply');
    },

    /**
     * Bandeau du héros, deux filets dorés sans fond, de l'avatar (qui en cache le bout arrondi)
     * jusqu'après la Lueur, où il s'effile.
     *
     * @param y hauteur du bandeau
     */
    heroBand(this: PlayScene, y: number) {
        const src = this.textures.get('bandeau_heros').getSourceImage() as { width: number; height: number };
        const h = HERO_ROW.h,
            k = h / src.height;
        const x0 = HERO_ROW.avatar,
            x1 = HERO_ROW.bandEnd;
        // étiré par le milieu : le bout arrondi (gauche) et la pointe (droite) gardent leur forme
        this.add
            .nineslice(
                (x0 + x1) / 2,
                y,
                'bandeau_heros',
                undefined,
                (x1 - x0) / k,
                src.height,
                src.width * 0.08,
                src.width * 0.18,
                0,
                0,
            )
            .setScale(k)
            .setDepth(D.bar - 1);
    },

    buildInfoPanel(this: PlayScene) {
        this.infoMat = null;
        this.infoMatF = '';
        // pas de tapis tant qu'aucune carte n'est survolée : juste une invite discrète
        this.infoPh = text(
            this,
            INFO.x,
            INFO.y,
            L('Survole une carte\npour la voir en grand', 'Hover over a card\nto see it up close'),
            26,
            '#5f5a50',
            { align: 'center' },
        ).setDepth(D.bar);
    },

    /** Tapis du cadre de détail : celui du peuple de la carte (ou du héros) montrée, en fondu. */
    setInfoMat(this: PlayScene, faction: string | undefined) {
        if (this.infoPh && this.infoId) this.infoPh.setVisible(false);
        if (!faction || this.infoMat) return;
        this.infoMatF = faction;
        // fond uni sombre et translucide, le même pour tous les peuples : la carte seule attire l'œil
        const g = this.add
            .graphics()
            .setDepth(D.bar - 1)
            .setAlpha(0);
        const { x, y, w, h } = INFO;
        g.fillStyle(0x05070d, 0.55).fillRoundedRect(x - w / 2, y - h / 2, w, h, 26);
        g.lineStyle(2, 0xffffff, 0.08).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 26);
        this.tweens.add({ targets: g, alpha: 1, duration: ms(160) });
        this.infoMat = g;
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
            .setPosition(INFO.x, INFO.y - 3)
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
        const v = this.powerSheet(side, 320, 400, false)
            .setPosition(INFO.x, INFO.y)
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
