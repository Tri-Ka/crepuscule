// Boutique : le cadeau du jour (un pack mystère offert chaque jour), puis un pack par faction (PACK_PRICE gemmes, 5 cartes).
// Ouverture : le paquet en 3D se déchire à la main (pack-opening.ts), puis les cartes défilent en pile (pack-reveal.ts).
import { account } from '../account.ts';
import * as Phaser from 'phaser';
import { CARDS_OF } from '../../cards/index.ts';
import { RARITY_COLOR } from '../../cards/rarity.ts';
import type { Faction } from '../../types.ts';
import { music, sfx } from '../audio.ts';
import { tearOpen } from '../pack-opening.ts';
import { revealStack } from '../pack-reveal.ts';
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
    type Button,
    clipView,
    confirmBox,
    cover,
    dragScroll,
    fit,
    FONT,
    GEM_RATIO,
    withGem,
    H,
    HEAD_Y,
    header,
    helpButton,
    LAND,
    optionsButtons,
    OY,
    panel,
    roundButton,
    scrollBar,
    soundButton,
    texOr,
    text,
    tween,
    W,
    wait,
} from '../ui.ts';

export class ShopScene extends Phaser.Scene {
    private back = 'menu';
    /** Données passées à l'écran de retour (ex. le livre d'histoire ouvert sur la suite du chapitre). */
    private backData: object | undefined = undefined;
    private gemTxt!: Phaser.GameObjects.Text;
    private buys: Button[] = [];
    private gift: Button | null = null;
    private opening = false;

    constructor() {
        super('shop');
    }

    /** `openPending` : pack en attente (récompense de campagne) à ouvrir tout de suite en arrivant. */
    private openPending: number | null = null;
    init(data: { back?: string; backData?: object; openPending?: number }) {
        this.back = data?.back ?? 'menu';
        this.backData = data?.backData;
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
            if (!this.opening) this.scene.start(this.back, this.backData);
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
                          () => this.askBuy(f),
                          true,
                          120,
                      ).setScale(0.75);
            if (pend === undefined) {
                withGem(this, b);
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
        const key = texOr(this, 'pack_cadeau', `pack_${MYSTERY}`);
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

    /**
     * Demande confirmation avant de dépenser des gemmes pour un paquet : prix, solde restant, image du paquet.
     *
     * @param f  paquet à acheter
     */
    private askBuy(f: PackKind) {
        if (this.opening) return;
        const name =
            f === MYSTERY
                ? L('un paquet mystère', 'a mystery pack')
                : L(
                      `un paquet ${FACTIONS.find((x) => x.id === f)?.name ?? ''}`,
                      `a ${FACTIONS.find((x) => x.id === f)?.name ?? ''} pack`,
                  );
        const left = collection.gems - PACK_PRICE;
        confirmBox(this, {
            title: L('Acheter ce paquet ?', 'Buy this pack?'),
            text: L(
                `Ouvrir ${name} pour ${PACK_PRICE} gemmes ? Il t’en restera ${left}.`,
                `Open ${name} for ${PACK_PRICE} gems? You’ll have ${left} left.`,
            ),
            ok: L(`Acheter · ${PACK_PRICE}`, `Buy · ${PACK_PRICE}`),
            img: `pack_${f}`,
            gem: true,
            onYes: () => void this.buy(f),
        });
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
        const glow = this.add
            .image(cx, cy, 'spark')
            .setTint(RARITY_COLOR[best])
            .setBlendMode('ADD')
            .setDisplaySize(900, 900)
            .setAlpha(0)
            .setDepth(105);
        layer.push(glow);
        sfx('card');
        this.tweens.add({ targets: glow, alpha: 0.55, duration: 1100 });
        // le paquet en 3D : on l'incline, on le fait tourner (il garde son élan), puis on le déchire à la main
        const { lineY, pack } = await tearOpen(this, tex, RARITY_COLOR[best], cx, cy, 110);
        // le paquet ouvert s'efface pendant que les cartes en sortent par le haut
        this.tweens.addCounter({
            from: 1,
            to: 0,
            duration: 520,
            delay: 380,
            ease: 'Quad.in',
            onUpdate: (tw) => {
                pack.setAlpha(tw.getValue() ?? 0);
                pack.y = cy + (1 - (tw.getValue() ?? 0)) * 120;
            },
            onComplete: () => pack.destroy(),
        });
        this.tweens.add({ targets: glow, alpha: 0.25, duration: 600 });

        // les cartes en pile, une par une (la dernière, la meilleure, de dos), puis le récapitulatif
        await revealStack(this, cards, lineY, cx, cy, layer);
        this.tweens.add({ targets: glow, alpha: 0, duration: 500 });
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
                this.askBuy(f);
            },
            true,
        )
            .setDepth(150)
            .setEnabled(collection.gems >= PACK_PRICE);
        if (collection.gems >= PACK_PRICE) withGem(this, again);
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
