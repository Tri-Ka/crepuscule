// Boutique : le cadeau du jour (un pack mystère offert chaque jour), puis un pack par faction (PACK_PRICE gemmes, 5 cartes). Ouverture animée : le pack tremble et éclate,
// 5 cartes face cachée (halo de la couleur de leur rareté) ; toucher une carte la retourne.
import { account } from '../account.ts';
import * as Phaser from 'phaser';
import { CARDS_OF } from '../../cards/index.ts';
import { RARITY_COLOR, RARITY_NAME, rarityLabel, editionOf } from '../../cards/rarity.ts';
import type { Faction } from '../../types.ts';
import { music, revealSound, sfx } from '../audio.ts';
import { CardView, showPreview, tapOrHold } from '../card.ts';
import {
    claimDaily,
    collection,
    dailyReady,
    LOSS_GEMS,
    msToNextDaily,
    MYSTERY,
    buyPack,
    openPendingPack,
    ownedCount,
    PACK_PRICE,
    pendingPacks,
    WIN_GEMS,
    BOT_WIN_GEMS,
    type PackCard,
    type PackKind,
} from '../collection.ts';
import { FACTIONS } from '../../factions.ts';
import { L } from '../../i18n.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    FONT,
    H,
    LAND,
    OY,
    panel,
    roundButton,
    scrollBar,
    shake,
    soundButton,
    sparks,
    text,
    tween,
    W,
    wait,
    type Button,
    helpButton,
    header,
    HEAD_Y,
    optionsButtons,
    GEM_RATIO,
    TAP_SLOP,
} from '../ui.ts';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export class ShopScene extends Phaser.Scene {
    private back = 'menu';
    private gemTxt!: Phaser.GameObjects.Text;
    private buys: Button[] = [];
    private gift: Button | null = null;
    private opening = false;

    constructor() {
        super('shop');
    }

    /** `openPending` : pack en attente (récompense de campagne) à ouvrir tout de suite en arrivant. */
    private openPending: number | null = null;
    init(data: { back?: string; openPending?: number }) {
        this.back = data?.back ?? 'menu';
        this.openPending = data?.openPending ?? null;
    }

    create() {
        music.play('menu'); // retour de bataille : fin du jingle
        this.opening = false;
        this.buys = [];
        this.gift = null;
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.6).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => {
            if (!this.opening) this.scene.start(this.back);
        }).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        header(this, { title: L('Boutique', 'Shop') });
        // compteur de gemmes au centre : seulement quand le bandeau ne l'affiche pas déjà (téléphone, hors connexion) ;
        // sinon les packs remontent sous le bandeau
        const inBar = LAND && account.online && !!account.pseudo;
        const gy = inBar ? 180 : LAND ? 205 : 290 + OY * 0.3; // sans compteur : packs centrés entre le bandeau et le bas
        this.add
            .image(W / 2 - 70, gy, 'gemme_verte')
            .setDisplaySize(68, 68 * GEM_RATIO)
            .setVisible(!inBar);
        this.gemTxt = text(this, W / 2 - 28, gy, '', 44, '#8dff7a')
            .setOrigin(0, 0.5)
            .setVisible(!inBar);
        // packs : en paysage une seule rangée qui défile horizontalement ; en portrait une grille de 2 colonnes qui défile verticalement
        const cols = LAND ? 99 : 2,
            w = LAND ? 420 : 470,
            h = LAND ? 600 : 560,
            GAP = 24;
        // portrait : la grille défile sous le bandeau, découpée net à sa zone (clipView) ; à droite, une colonne SB pour la
        // barre de défilement ; PAD : de l'air entre les packs et le haut / bas de la zone
        const SB = LAND ? 0 : 52,
            PAD = 30,
            clipY = gy + 106;
        const top = LAND ? gy + 120 : clipY + PAD,
            bottomBar = 40,
            mid = (W - SB) / 2;
        // bandeau fixe en haut (fond sombre derrière les gemmes), seulement si le compteur central est affiché
        if (!inBar) this.add.rectangle(W / 2, clipY / 2, W, clipY, 0x0b0d14, 1).setDepth(5); // rien à cacher quand les packs défilent en largeur sous le bandeau
        if (LAND && !inBar) {
            // paysage (rangée horizontale) : fondu sous le compteur de gemmes
            const fade = this.add.graphics().setDepth(5);
            fade.fillGradientStyle(0x0b0d14, 0x0b0d14, 0x0b0d14, 0x0b0d14, 1, 1, 0, 0).fillRect(0, top - 14, W, 26);
        }
        this.children.list
            .filter((o) => (o as unknown as { depth: number }).depth === 0)
            .forEach((o) => (o as unknown as { setDepth(d: number): void }).setDepth(6));
        const grid = this.add.container(0, 0);
        // en tête, le pack mystère (toutes factions mélangées), puis un pack par faction
        // tout devant : les packs gagnés en campagne, qui attendent d'être ouverts (gratuits)
        const entries: { id: PackKind; name: string; font: string; color: string; pend?: number }[] = [
            ...pendingPacks().map((id, pend) => ({
                id,
                name: L('Pack à ouvrir', 'Pack to open'),
                font: 'Lilita One',
                color: '#ffd96a',
                pend,
            })),
            { id: MYSTERY, name: L('Pack mystère', 'Mystery pack'), font: 'Lilita One', color: '#e0c8ff' },
            ...FACTIONS.map((x) => ({
                id: x.id as PackKind,
                name: L(`Pack ${x.name}`, `${x.name} pack`),
                font: x.font,
                color: x.color,
            })),
        ];
        const total = FACTIONS.reduce((n, x) => n + CARDS_OF[x.id].length, 0);
        // section « Cadeau du jour » : téléphone, bandeau pleine largeur au-dessus de la grille ; ordinateur, premier de la rangée
        const GW = LAND ? w : 2 * w + GAP,
            GH = LAND ? h : 420,
            GX = LAND ? 0 : GH + GAP; // GX : décalage de la grille (portrait)
        const n = entries.length + (LAND ? 1 : 0);
        const rowW = n * (w + GAP) - GAP,
            x0 = Math.max(80 + w / 2, W / 2 - rowW / 2 + w / 2);
        grid.add(this.giftPanel(LAND ? x0 : mid, top + GH / 2, GW, GH));
        entries.forEach((info, i) => {
            const f = info.id,
                r = Math.floor(i / cols),
                inRow = Math.min(cols, entries.length - r * cols),
                k = i - r * cols;
            const x = LAND ? x0 + (i + 1) * (w + GAP) : mid + (k - (inRow - 1) / 2) * (w + GAP),
                y = top + (LAND ? 0 : GX) + h / 2 + r * (h + GAP);
            const K = 1.5,
                bg = panel(this, x, y, w * K, h * K).setScale(1 / K);
            if (info.pend !== undefined) {
                const glow = this.add
                    .image(x, y, 'spark')
                    .setTint(0xffc94a)
                    .setBlendMode('ADD')
                    .setDisplaySize(w * 1.25, h * 1.25)
                    .setAlpha(0.35);
                this.tweens.add({
                    targets: glow,
                    alpha: 0.6,
                    duration: 1300,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
                grid.add(glow);
            }
            const pack = this.add.image(x, y - h * 0.17, `pack_${f}`);
            pack.setScale((h * 0.52) / pack.height);
            this.tweens.add({
                targets: pack,
                y: pack.y - 10,
                angle: { from: -2, to: 2 },
                duration: 1400 + i * 200,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
            // nom (police de la faction), collection, bouton : chacun dans sa bande, sans chevauchement
            const name = this.add
                .text(x, y + h * 0.13, info.name, {
                    fontFamily: `"${info.font}", ${FONT}`,
                    fontStyle: 'bold',
                    fontSize: '40px',
                    color: info.color,
                    stroke: '#000',
                    strokeThickness: 6,
                })
                .setOrigin(0.5);
            fit(name, w - 70, h * 0.1, 40, 18);
            const col = text(
                this,
                x,
                y + h * 0.22,
                info.pend !== undefined
                    ? f === MYSTERY
                        ? L('Récompense · toutes factions', 'Reward · all factions')
                        : L(
                              `Récompense · ${FACTIONS.find((x) => x.id === f)?.name ?? ''}`,
                              `Reward · ${FACTIONS.find((x) => x.id === f)?.name ?? ''}`,
                          )
                    : f === MYSTERY
                      ? L(
                            `Toutes factions · ${FACTIONS.reduce((n, x) => n + ownedCount(x.id), 0)}/${total}`,
                            `All factions · ${FACTIONS.reduce((n, x) => n + ownedCount(x.id), 0)}/${total}`,
                        )
                      : L(
                            `Collection : ${ownedCount(f)}/${CARDS_OF[f].length}`,
                            `Collection: ${ownedCount(f)}/${CARDS_OF[f].length}`,
                        ),
                24,
                '#b3ab98',
            );
            fit(col, w - 70, h * 0.06, 24, 14);
            const pend = info.pend;
            const b =
                pend !== undefined
                    ? button(
                          this,
                          x,
                          y + h * 0.35,
                          (w - 90) / 0.75,
                          L('Ouvrir', 'Open'),
                          () => void this.openPendingAt(pend),
                          true,
                          120,
                      ).setScale(0.75)
                    : button(
                          this,
                          x,
                          y + h * 0.35,
                          (w - 90) / 0.75,
                          String(PACK_PRICE),
                          () => this.buy(f),
                          true,
                          120,
                      ).setScale(0.75);
            if (pend === undefined) {
                this.withGem(b);
                this.buys.push(b);
            }
            grid.add([bg, pack, name, col, b]);
        });
        if (LAND) {
            // défilement horizontal : la rangée glisse sous deux fondus latéraux, flèches ‹ › pour la souris
            const minX = Math.min(0, W - 80 - (Math.max(80, W / 2 - rowW / 2) + rowW));
            const edge = this.add.graphics().setDepth(5);
            edge.fillGradientStyle(0x0b0d14, 0x0b0d14, 0x0b0d14, 0x0b0d14, 0.9, 0, 0.9, 0).fillRect(0, top - 14, 90, H);
            edge.fillGradientStyle(0x0b0d14, 0x0b0d14, 0x0b0d14, 0x0b0d14, 0, 0.9, 0, 0.9).fillRect(
                W - 90,
                top - 14,
                90,
                H,
            );
            if (minX < 0) {
                const sc = dragScroll(
                    this,
                    'x',
                    minX,
                    (v) => {
                        grid.x = v;
                        prev.setAlpha(v < 0 ? 1 : 0.3);
                        next.setAlpha(v > minX ? 1 : 0.3);
                    },
                    () => !this.opening,
                );
                const step = (d: number) =>
                    this.tweens.addCounter({
                        from: sc.get(),
                        to: Math.max(minX, Math.min(0, sc.get() + d * (w + GAP) * 2)),
                        duration: 380,
                        ease: 'Cubic.out',
                        onUpdate: (t) => sc.set(t.getValue() ?? 0),
                    });
                const prev = roundButton(this, 50, top + h / 2, '‹', () => step(1)).setDepth(7);
                const next = roundButton(this, W - 50, top + h / 2, '›', () => step(-1)).setDepth(7);
                sc.set(0);
            }
        } else {
            const rows = Math.ceil(entries.length / cols);
            const view = { x: 0, y: clipY, w: W - SB, h: H - clipY };
            const fullH = top + GX + rows * (h + GAP) - GAP - clipY + PAD;
            const minY = Math.min(0, view.h - fullH);
            void bottomBar;
            // l'ouverture d'un pack passe au-dessus : la grille découpée (dessinée par-dessus tout) est alors cachée
            clipView(this, grid, view, () => this.opening);
            const sc = dragScroll(
                this,
                'y',
                minY,
                (v) => {
                    grid.y = v;
                },
                () => !this.opening,
            );
            scrollBar(this, W - SB / 2 - 6, view.y + 20, view.h - 40, view.h, fullH, minY, sc.get, sc.set, 7);
        }
        this.refresh();
        if (this.openPending !== null) {
            const i = this.openPending;
            this.openPending = null;
            void this.openPendingAt(i);
        }
    }

    /** Petite gemme verte à droite du prix dans un bouton (« 100 💎 ») : le texte se décale pour laisser la place. */
    private withGem(b: Button) {
        const lbl = b.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
        if (!lbl || !this.textures.exists('gemme_verte')) return;
        const sz = lbl.displayHeight * 0.9;
        const g = this.add.image(0, -2, 'gemme_verte').setDisplaySize(sz, sz * GEM_RATIO);
        b.add(g);
        lbl.setX(lbl.x - sz * 0.58);
        g.setX(lbl.x + lbl.displayWidth / 2 + sz * 0.62);
    }

    private refresh() {
        this.gemTxt.setText(String(collection.gems));
        for (const b of this.buys) b.setEnabled(collection.gems >= PACK_PRICE && !this.opening);
        if (this.gift) {
            const ready = dailyReady();
            this.gift.setEnabled(ready && !this.opening);
            if (ready) this.gift.setLabel(L('Gratuit', 'Free'));
            else {
                const sec = Math.ceil(msToNextDaily() / 1000),
                    p2 = (n: number) => String(n).padStart(2, '0');
                const t = `${Math.floor(sec / 3600)}:${p2(Math.floor(sec / 60) % 60)}:${p2(sec % 60)}`;
                this.gift.setLabel(L(`Prochain dans ${t}`, `Next in ${t}`));
                this.gift.setAlpha(0.8); // grisé mais lisible : le compte à rebours doit se lire
            }
        }
    }

    /** Section « Cadeau du jour » : pack mystère offert, une fois par jour (renouvelé à minuit). Horizontale sur téléphone. */
    private giftPanel(x: number, y: number, w: number, h: number): Phaser.GameObjects.GameObject[] {
        const wide = w > h * 1.5,
            K = 1.5;
        const out: Phaser.GameObjects.GameObject[] = [];
        const glow = this.add
            .image(x, y, 'spark')
            .setTint(0xffc94a)
            .setBlendMode('ADD')
            .setDisplaySize(w * 1.25, h * 1.25)
            .setAlpha(0.35);
        this.tweens.add({ targets: glow, alpha: 0.6, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        const bg = panel(this, x, y, w * K, h * K).setScale(1 / K);
        out.push(glow, bg);
        const key = this.textures.exists('pack_cadeau') ? 'pack_cadeau' : `pack_${MYSTERY}`;
        // textes et bouton : colonne de droite (téléphone) ou sous le pack (ordinateur)
        const px = wide ? x - w / 2 + h * 0.5 : x,
            py = wide ? y : y - h * 0.17;
        const pack = this.add.image(px, py, key);
        pack.setScale((wide ? h * 0.68 : h * 0.45) / pack.height); // l'image du pack cadeau a moins de marge : un peu plus petite pour égaler les autres
        this.tweens.add({
            targets: pack,
            y: py - 10,
            angle: { from: -3, to: 3 },
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
        });
        const tx = wide ? x + h * 0.45 : x,
            tw = wide ? w - h - 60 : w - 70;
        const title = this.add
            .text(tx, wide ? y - h * 0.27 : y + h * 0.13, L('Cadeau du jour', 'Daily gift'), {
                fontFamily: `"Lilita One", ${FONT}`,
                fontSize: wide ? '58px' : '42px',
                color: '#ffd96a',
                stroke: '#000',
                strokeThickness: 7,
            })
            .setOrigin(0.5);
        fit(title, tw, wide ? 80 : h * 0.1, wide ? 58 : 42, 18);
        const sub = text(
            this,
            tx,
            wide ? y - h * 0.08 : y + h * 0.22,
            L('Un pack mystère offert chaque jour', 'A free mystery pack every day'),
            wide ? 30 : 24,
            '#e8dcc0',
            { align: 'center' },
        );
        fit(sub, tw, wide ? 70 : h * 0.07, wide ? 30 : 24, 14);
        const bw = wide ? Math.min(tw, 600) : w - 90;
        const b = button(
            this,
            tx,
            wide ? y + h * 0.22 : y + h * 0.35,
            bw / 0.75,
            L('Gratuit', 'Free'),
            () => void this.openGift(),
            true,
            120,
        ).setScale(0.75);
        this.gift = b;
        out.push(pack, title, sub, b);
        // le compte à rebours du prochain cadeau avance toutes les secondes (et le bouton se rallume à minuit)
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: () => {
                if (!this.opening) this.refresh();
            },
        });
        return out;
    }

    private async openGift() {
        if (this.opening) return;
        this.opening = true; // tout de suite : un double clic ne doit pas demander deux fois au serveur
        const cards = await claimDaily();
        if (!cards) {
            this.opening = false;
            sfx('nope');
            this.refresh();
            return;
        }
        this.refresh();
        await this.openAnim(MYSTERY, cards, this.textures.exists('pack_cadeau') ? 'pack_cadeau' : undefined);
    }

    /** Ouvre un pack gagné en campagne (gratuit). */
    private async openPendingAt(i: number) {
        if (this.opening) return;
        this.opening = true;
        const r = await openPendingPack(i);
        if (!r) {
            this.opening = false;
            sfx('nope');
            return;
        }
        this.refresh();
        await this.openAnim(r.kind, r.cards, undefined, true);
    }

    private async buy(f: PackKind) {
        if (this.opening) return;
        this.opening = true;
        const cards = await buyPack(f);
        if (!cards) {
            this.opening = false;
            sfx('nope');
            return;
        }
        sfx('gemmes'); // les gemmes sont dépensées
        this.refresh();
        await this.openAnim(f, cards);
    }

    /** Ouverture : pack qui tremble puis éclate, cartes face cachée à retourner. */
    private async openAnim(f: PackKind, cards: PackCard[], tex = `pack_${f}`, reward = false) {
        const layer: Phaser.GameObjects.GameObject[] = [];
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0)
            .setDepth(100)
            .setInteractive();
        layer.push(dim);
        this.tweens.add({ targets: dim, fillAlpha: 0.88, duration: 300 });
        const cx = W / 2,
            cy = LAND ? H / 2 - 30 : H * 0.42;
        const best = cards[cards.length - 1].rarity;
        const pack = this.add
            .image(cx, cy + 200, tex)
            .setDepth(110)
            .setAlpha(0);
        pack.setScale((tex === 'pack_cadeau' ? 450 : 520) / pack.height);
        layer.push(pack);
        const glow = this.add
            .image(cx, cy, 'spark')
            .setTint(RARITY_COLOR[best])
            .setBlendMode('ADD')
            .setDisplaySize(900, 900)
            .setAlpha(0)
            .setDepth(105);
        layer.push(glow);
        sfx('card');
        await tween(this, { targets: pack, y: cy, alpha: 1, duration: 420, ease: 'Back.out' });
        // le pack tremble de plus en plus, la lueur de la meilleure rareté monte
        this.tweens.add({ targets: glow, alpha: 0.8, duration: 1100 });
        sfx('paquet_plastique'); // l'emballage plastique du booster qui crisse pendant les secousses (0,6 s)
        for (let k = 0; k < 6; k++) {
            await tween(this, {
                targets: pack,
                angle: k % 2 ? 6 + k : -6 - k,
                scale: pack.scale * 1.03,
                duration: 90 - k * 6,
                ease: 'Sine.inOut',
            });
        }
        pack.setAngle(0);
        // ouverture : on déchire le haut du paquet, de gauche à droite ; la bande arrachée s'envole, la lumière jaillit
        const fw = pack.frame.width,
            fh = pack.frame.height,
            TOP = 0.17,
            cut = Math.round(fh * TOP);
        const dw = pack.displayWidth,
            dh = pack.displayHeight,
            lineY = cy - dh / 2 + dh * TOP;
        const strip = this.add
            .image(cx + dw / 2, lineY, tex)
            .setOrigin(1, TOP)
            .setScale(pack.scale)
            .setDepth(112)
            .setCrop(0, 0, fw, cut);
        layer.push(strip);
        pack.setCrop(0, cut, fw, fh - cut);
        const rip = this.add
            .image(cx - dw / 2, lineY, 'spark')
            .setTint(RARITY_COLOR[best])
            .setBlendMode('ADD')
            .setDisplaySize(140, 140)
            .setDepth(113);
        sfx('dechirure');
        // la déchirure avance : la bande se soulève par la gauche, des bouts de papier et de la lumière s'échappent de la fente
        const tear = { k: 0 };
        await tween(this, {
            targets: tear,
            k: 1,
            duration: 850,
            ease: 'Sine.inOut',
            onUpdate: () => {
                // calée sur le son de déchirure (0,85 s)
                strip.setAngle(14 * tear.k);
                rip.setX(cx - dw / 2 + dw * tear.k);
                if (Math.random() < 0.6)
                    sparks(this, rip.x, lineY, Math.random() < 0.5 ? 0xf4ead2 : RARITY_COLOR[best], 2, 260);
            },
        });
        rip.destroy();
        sfx('pack');
        shake(this, 0.008);
        this.tweens.add({
            targets: strip,
            x: strip.x + 260,
            y: strip.y - 340,
            angle: 70,
            alpha: 0,
            duration: 650,
            ease: 'Quad.out',
        });
        const flash = this.add
            .image(cx, lineY, 'spark')
            .setTint(RARITY_COLOR[best])
            .setBlendMode('ADD')
            .setDisplaySize(dw * 1.6, 260)
            .setDepth(111)
            .setAlpha(0.95);
        this.tweens.add({
            targets: flash,
            scaleY: flash.scaleY * 2.4,
            y: lineY - 120,
            alpha: 0,
            duration: 700,
            onComplete: () => flash.destroy(),
        });
        sparks(this, cx, lineY, RARITY_COLOR[best], 50, 900);
        sparks(this, cx, lineY, 0xffe0a0, 30, 700);
        // le paquet ouvert s'efface pendant que les cartes en sortent par le haut
        this.tweens.add({ targets: pack, y: pack.y + 120, alpha: 0, duration: 520, delay: 380, ease: 'Quad.in' });
        this.tweens.add({ targets: glow, alpha: 0.25, duration: 600 });

        // 5 cartes face cachée, en éventail ; halo de la couleur de leur rareté (indice avant de retourner)
        // paysage : une rangée de 5 ; portrait : 3 en haut, 2 en bas, plus grandes
        const CW = LAND ? 230 : 250,
            gap = LAND ? 40 : 60;
        const pos = (i: number) => {
            if (LAND) {
                const total = cards.length * CW + (cards.length - 1) * gap;
                return { x: cx - total / 2 + CW / 2 + i * (CW + gap), y: cy + Math.abs(i - 2) * 16 };
            }
            const row = i < 3 ? 0 : 1,
                n = row ? cards.length - 3 : 3,
                k = row ? i - 3 : i;
            return { x: cx + (k - (n - 1) / 2) * (CW + gap), y: cy + (row ? 250 : -230) };
        };
        const views: CardView[] = [];
        let revealed = 0;
        const done = new Promise<void>((resolve) => {
            cards.forEach((pc, i) => {
                const { x, y } = pos(i);
                const v = new CardView(this, pc.id, CW, { faceDown: true })
                    .setPosition(cx, lineY)
                    .setScale(0.3)
                    .setDepth(130 + i)
                    .setAngle((i - 2) * 6);
                v.setGlow(pc.rarity === 'commune' ? null : RARITY_COLOR[pc.rarity], true);
                // légendaire encore face cachée : le dos brille d'or et lâche des étincelles dorées
                if (pc.rarity === 'legendaire') {
                    const tw = this.time.addEvent({
                        delay: 260,
                        loop: true,
                        callback: () => {
                            if (!v.active || !v.faceDown) {
                                tw.remove();
                                return;
                            }
                            if (v.getData('placed'))
                                sparks(
                                    this,
                                    v.x + (Math.random() - 0.5) * CW * 0.8,
                                    v.y + (Math.random() - 0.5) * CW * 1.1,
                                    editionOf(pc.id) === 'prisme'
                                        ? [0xffffff, 0xaef0ff, 0xffc8f0][Math.floor(Math.random() * 3)]
                                        : 0xffd860,
                                    3,
                                    160,
                                );
                        },
                    });
                    layer.push(tw as unknown as Phaser.GameObjects.GameObject);
                }
                v.setInteractive({ useHandCursor: true });
                views.push(v);
                layer.push(v);
                this.time.delayedCall(120 + i * 90, () => {
                    sfx('card');
                    this.tweens.add({
                        targets: v,
                        x,
                        y,
                        scale: 1,
                        angle: (i - 2) * 3,
                        duration: 420,
                        ease: 'Back.out',
                        onComplete: () => v.setData('placed', 1),
                    });
                });
                let open = false;
                const reveal = async () => {
                    if (open) return;
                    open = true;
                    v.setGlow(null);
                    await v.flip(false);
                    revealed++;
                    const col = RARITY_COLOR[pc.rarity];
                    v.setGlow(col, pc.rarity !== 'commune');
                    revealSound(pc.rarity);
                    if (pc.rarity !== 'commune')
                        sparks(
                            this,
                            v.x,
                            v.y,
                            col,
                            pc.rarity === 'legendaire' ? 70 : 30,
                            pc.rarity === 'legendaire' ? 900 : 520,
                        );
                    if (pc.rarity === 'legendaire') {
                        shake(this, 0.01);
                        this.tweens.add({ targets: v, scale: 1.18, duration: 220, yoyo: true, ease: 'Back.out' });
                    }
                    const label = pc.isNew
                        ? L(`Nouveau · ${rarityLabel(pc.id)}`, `New · ${rarityLabel(pc.id)}`)
                        : pc.extra
                          ? L(`Double · revendable`, `Duplicate · sellable`)
                          : rarityLabel(pc.id);
                    const t = fit(
                        text(this, v.x, v.y + v.cardH / 2 + 30, label, 26, pc.extra ? '#d8b0ff' : hex(col)),
                        CW + gap - 10,
                        40,
                        26,
                        16,
                    )
                        .setDepth(140)
                        .setAlpha(0);
                    layer.push(t);
                    this.tweens.add({ targets: t, alpha: 1, y: t.y - 6, duration: 250 });
                    if (revealed === cards.length) resolve();
                };
                // survol : la carte se soulève ; carte retournée : un toucher l'ouvre en grand (on peut la faire pivoter)
                let busyHover = false;
                v.on('pointerover', () => {
                    if (busyHover || !v.getData('placed')) return;
                    this.tweens.add({ targets: v, y: y - 18, scale: 1.08, duration: 140, ease: 'Sine.out' });
                    sfx('hover_carte');
                });
                v.on('pointerout', () => {
                    if (!v.getData('placed')) return;
                    this.tweens.add({ targets: v, y, scale: 1, duration: 160, ease: 'Sine.out' });
                });
                tapOrHold(
                    v,
                    () => pc.id,
                    () => {
                        if (!open) {
                            void reveal();
                            return;
                        }
                        busyHover = true;
                        const close = showPreview(this, pc.id);
                        const onUp = (p: Phaser.Input.Pointer) => {
                            if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < TAP_SLOP) {
                                this.input.off('pointerup', onUp);
                                close();
                                busyHover = false;
                            }
                        };
                        this.time.delayedCall(0, () => this.input.on('pointerup', onUp));
                    },
                    380,
                    false,
                    () => {
                        // appui long sur une carte encore retournée : on la retourne (jamais d'aperçu de la face cachée)
                        if (!open) {
                            void reveal();
                            return () => {};
                        }
                        return showPreview(this, pc.id);
                    },
                );
                v.setData('reveal', reveal);
            });
        });
        // « Tout retourner » pour aller vite
        await wait(this, 700);
        const all = button(this, cx, H - (LAND ? 90 : 220 + OY * 0.3), 420, L('Tout retourner', 'Reveal all'), () => {
            views.forEach((v, i) => this.time.delayedCall(i * 180, () => (v.getData('reveal') as () => void)()));
        }).setDepth(150);
        layer.push(all);
        await done;
        all.destroy();
        await wait(this, 400);
        const again = button(
            this,
            cx - 230,
            H - (LAND ? 90 : 220 + OY * 0.3),
            420,
            collection.gems >= PACK_PRICE
                ? L(`Encore · ${PACK_PRICE}`, `Again · ${PACK_PRICE}`)
                : L('Plus assez de gemmes', 'Not enough gems'),
            () => {
                if (collection.gems < PACK_PRICE) return;
                layer.forEach((o) => o.destroy());
                this.opening = false;
                void this.buy(f);
            },
            true,
        )
            .setDepth(150)
            .setEnabled(collection.gems >= PACK_PRICE);
        if (collection.gems >= PACK_PRICE) this.withGem(again);
        if (reward) again.setVisible(false); // pack de récompense : pas de « Encore » (payant) à côté
        const close = button(
            this,
            reward ? cx : cx + 230,
            H - (LAND ? 90 : 220 + OY * 0.3),
            380,
            L('Terminer', 'Done'),
            () => {
                layer.forEach((o) => o.destroy());
                again.destroy();
                close.destroy();
                this.opening = false;
                this.scene.restart({ back: this.back });
            },
        ).setDepth(150);
        layer.push(again, close);
        this.refresh();
    }
}
