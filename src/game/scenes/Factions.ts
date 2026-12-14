// Choix de la faction : carrousel horizontal de grandes cartes (illustration, nom dans sa police, accroche).
// Mène aux héros (Jouer) ou directement au deck (Collection).
import * as Phaser from 'phaser';
import type { Faction } from '../../types.ts';
import { beginEdit, pickFaction, state } from '../state.ts';
import { foeOf } from '../campaign.ts';
import { FACTION, FACTIONS } from '../../factions.ts';
import { loadLazy } from '../lazy-art.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { FRAMES } from '../../web/frames.ts';
import { NAME_FIT, PLATE_NAME } from '../card.ts';
import { FRAME_MARGIN } from '../frame-inset.ts';
import { frameLayoutState } from '../../frame-data.ts';
import { sfx } from '../audio.ts';
import { L } from '../../i18n.ts';
import {
    BODY_STYLE,
    clipView,
    cover,
    dragScroll,
    fit,
    fitBox,
    FONT,
    H,
    HEAD_Y,
    header,
    helpButton,
    HOVER,
    hoverScale,
    LAND,
    optionsButtons,
    OY,
    roundButton,
    scrollBar,
    soundButton,
    text,
    W,
} from '../ui.ts';

/** Marges vides de chaque cadre de faction [gauche, haut, droite, bas] (bord réel, hors cimier), en fraction de l'image. */
const BODY: Record<string, [number, number, number, number]> = {
    h: [0, 0.004, 0, 0.002],
    o: [0, 0, 0, 0],
    sq: [0.008, 0.011, 0.008, 0],
    el: [0, 0, 0.003, 0],
    na: [0.011, 0.031, 0.011, 0],
    de: [0.011, 0.008, 0.011, 0.013],
};

/** Retrait de l'illustration sous le bord du cadre, en fraction de la largeur du cadre (le bord le plus fin en fait ~5 %). */
const ART_INSET = 0.035;

/** Marge autour de l'ombre portée, pour que son flou ne soit pas coupé. */
const SHADOW_PAD = 48;

/**
 * Ombre portée d'une carte de faction, à la silhouette exacte de son cadre (cimiers, cornes, feuilles compris).
 * Texture mise en cache par cadre et par taille.
 *
 * @param s         scène
 * @param frameKey  clé de l'image du cadre
 * @param w         largeur affichée du cadre
 * @param h         hauteur affichée du cadre
 * @returns         clé de la texture (cadre centré, marge `SHADOW_PAD` autour)
 */
function frameShadow(s: Phaser.Scene, frameKey: string, w: number, h: number): string {
    const W2 = Math.round(w),
        H2 = Math.round(h),
        key = `ombre_${frameKey}@${W2}x${H2}`;
    if (s.textures.exists(key)) return key;
    const src = s.textures.get(frameKey).getSourceImage() as CanvasImageSource;
    const ct = s.textures.createCanvas(key, W2 + 2 * SHADOW_PAD, H2 + 2 * SHADOW_PAD)!,
        g = ct.context;
    // seule l'ombre est dessinée : le cadre lui-même est repoussé hors du canevas
    g.shadowColor = 'rgba(0,0,0,0.9)';
    g.shadowOffsetX = 10000;
    // deux passes : un flou large et diffus, puis un serré qui marque le contact avec le décor
    for (const blur of [28, 8]) {
        g.shadowBlur = blur;
        g.drawImage(src, SHADOW_PAD - 10000, SHADOW_PAD, W2, H2);
    }
    ct.refresh();
    return key;
}

/** Centre verticalement les lettres visibles (et non la boîte du texte) sur `y` : chaque police place ses lettres
 *  différemment dans sa boîte (Creepster très haut, Pirata One plus bas…). Texte d'origine 0,5. */
let inkCtx: CanvasRenderingContext2D | null = null;
function inkCenter(t: Phaser.GameObjects.Text, y: number) {
    inkCtx ??= document.createElement('canvas').getContext('2d');
    if (!inkCtx) return;
    inkCtx.font = (t.style as unknown as { _font: string })._font;
    const m = inkCtx.measureText(t.text),
        asc = (t.style as unknown as { metrics?: { ascent: number } }).metrics?.ascent ?? m.fontBoundingBoxAscent;
    const s = t.style.strokeThickness ?? 0;
    // depuis le haut de la boîte : ligne de base à asc + s/2 ; milieu de l'encre à (descente − montée) / 2 de la base
    const inkMid = asc + s / 2 + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
    t.setY(y - (inkMid - t.height / 2) * t.scaleY);
}

export class FactionScene extends Phaser.Scene {
    constructor() {
        super('factions');
    }
    private next: 'heros' | 'deck' = 'heros';
    private dragged = () => false;

    /** Ouvert par « Nouveau deck » (Mes decks) : le peuple choisi reçoit un nouveau deck vide. */
    private newDeck = false;
    init(data: { next?: 'heros' | 'deck'; newDeck?: boolean }) {
        this.next = data?.next ?? 'heros';
        this.newDeck = !!data?.newDeck;
    }
    preload() {
        loadLazy(
            this,
            FACTIONS.map((f) => `faction_${f.id}`),
        );
    } // téléphone : chargées ici seulement

    create() {
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.35).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () =>
            this.scene.start(
                this.newDeck
                    ? 'decks'
                    : this.next === 'deck'
                      ? 'menu'
                      : state.mode === 'campagne' && state.campaign
                        ? 'campagne'
                        : 'modes',
                (() => {
                    // retour à la carte du royaume de l'étape choisie
                    const step = state.mode === 'campagne' ? foeOf(state.campaign) : null;
                    return step?.part ? { camp: step.camp, part: step.part } : {};
                })(),
            ),
        ).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const foe =
            state.mode === 'campagne' && state.campaign
                ? HERO_BY_ID[foeOf(state.campaign)?.hero ?? state.campaign]
                : null;
        const HB = header(this, {
            title: this.newDeck
                ? L('Nouveau deck · peuple', 'New deck · people')
                : this.next === 'deck'
                  ? L('Collection', 'Collection')
                  : foe
                    ? L(`Ta faction contre ${foe.name}`, `Your faction vs. ${foe.name}`)
                    : L('Choisis ta faction', 'Pick your faction'),
        });
        const row = this.add.container(0, 0);
        if (LAND) {
            // paysage : une rangée qui défile horizontalement
            const CW = 480,
                CH = (CW * 4) / 3,
                GAP = 44,
                cy = 190 + CH / 2 + 20;
            const total = FACTIONS.length * CW + (FACTIONS.length - 1) * GAP;
            const x0 = total <= W - 80 ? (W - total) / 2 + CW / 2 : 60 + CW / 2;
            FACTIONS.forEach((f, i) => row.add(this.faction(x0 + i * (CW + GAP), cy, f.id, CW, CH, i)));
            const minX = Math.min(0, W - 60 - (x0 - CW / 2 + total));
            const sc = dragScroll(this, 'x', minX, (v) => {
                row.x = v;
            });
            this.dragged = () => sc.moved();
            if (minX < 0) {
                // flèches ‹ › : défilent d'une carte (glissement doux) ; masquées au bout de la rangée
                const step = CW + GAP,
                    anim = { v: 0 };
                const slide = (d: number) => {
                    anim.v = sc.get();
                    const to = Math.max(minX, Math.min(0, Math.round((sc.get() - d * step) / step) * step));
                    this.tweens.add({
                        targets: anim,
                        v: to,
                        duration: 320,
                        ease: 'Cubic.out',
                        onUpdate: () => sc.set(anim.v),
                    });
                };
                const left = roundButton(this, 76, cy, '‹', () => slide(-1)).setDepth(5);
                const right = roundButton(this, W - 76, cy, '›', () => slide(1)).setDepth(5);
                const upd = () => {
                    left.setAlpha(sc.get() < -4 ? 1 : 0.3);
                    right.setAlpha(sc.get() > minX + 4 ? 1 : 0.3);
                }; // grisées au bout (restent là : un toucher ne tombe pas sur la carte dessous)
                this.events.on('update', upd);
                this.events.once('shutdown', () => this.events.off('update', upd));
                upd();
            }
        } else {
            // portrait : grille de 2 colonnes qui défile verticalement sous l'en-tête, découpée net à sa zone (clipView) ;
            // à droite, une colonne SB pour la barre de défilement
            const SB = 52,
                PAD = 34;
            const COLS = W >= 1300 ? 3 : 2,
                GAP = 40,
                CW = (W - SB - GAP * (COLS + 1)) / COLS,
                CH = (CW * 4) / 3,
                STEP = CH + 120;
            const view = { x: 0, y: HB, w: W - SB, h: H - HB };
            const top = Math.max(280 + OY * 0.3, HB + PAD);
            FACTIONS.forEach((f, i) =>
                row.add(
                    this.faction(
                        GAP + CW / 2 + (i % COLS) * (CW + GAP),
                        top + CH / 2 + Math.floor(i / COLS) * STEP,
                        f.id,
                        CW,
                        CH,
                        i,
                    ),
                ),
            );
            const rows = Math.ceil(FACTIONS.length / COLS);
            const fullH = top - HB + (rows - 1) * STEP + CH + 100 + PAD; // l'accroche (2 lignes) sous la dernière rangée
            const minY = Math.min(0, view.h - fullH);
            clipView(this, row, view);
            const sc = dragScroll(this, 'y', minY, (v) => {
                row.y = v;
            });
            this.dragged = () => sc.moved();
            scrollBar(this, W - SB / 2 - 6, view.y + 20, view.h - 40, view.h, fullH, minY, sc.get, sc.set, 9);
        }
    }

    /** Carte de faction : son illustration dans le cadre de la faction, nom dans sa police, accroche dessous. */
    private faction(cx: number, y: number, f: Faction, cw: number, ch: number, i: number) {
        const info = FACTION[f];
        const frameKey = `cadre_${info.prefix}_plateau`;
        const win = FRAMES[frameKey]?.win ?? { left: 8, top: 7, width: 84, height: 76 };
        // le cadre est agrandi de ses marges vides pour que son bord réel tombe pile sur cw × ch (cadres alignés entre factions)
        const [ml, mt, mr, mb] = BODY[info.prefix] ?? [0, 0, 0, 0];
        const fw = cw / (1 - ml - mr),
            fh = ch / (1 - mt - mb),
            fx = -cw / 2 - ml * fw,
            fy = -ch / 2 - mt * fh;
        // l'illustration déborde un peu sous le cadre (fenêtre mesurée au plus juste : sinon un liseré vide en bas chez les Nains)
        const bleed = cw * 0.025;
        // corps du cadre (hors marge des ornements) et zone où l'illustration a le droit d'aller : sous le bord, jamais au-delà
        const bx0 = fx + fw * FRAME_MARGIN,
            by0 = fy + fh * FRAME_MARGIN,
            bw = fw * (1 - 2 * FRAME_MARGIN),
            bh = fh * (1 - 2 * FRAME_MARGIN),
            inset = fw * ART_INSET;
        const left = Math.max(fx + (fw * win.left) / 100 - bleed, bx0 + inset),
            top = Math.max(fy + (fh * win.top) / 100 - bleed, by0 + inset),
            right = Math.min(fx + (fw * (win.left + win.width)) / 100 + bleed, bx0 + bw - inset),
            bottom = Math.min(fy + (fh * (win.top + win.height)) / 100 + bleed, by0 + bh - inset);
        const ww = right - left,
            wh = bottom - top,
            wx = left + ww / 2,
            wy = top + wh / 2;
        // illustration recadrée « cover » dans la fenêtre, centrée sur le haut (personnages) ; Humains : un peu plus bas (le roi était coupé)
        const key = `faction_${f}`,
            tex = this.textures.get(key),
            src = tex.getSourceImage() as { width: number; height: number };
        const fname = `fen_${Math.round(ww)}x${Math.round(wh)}`;
        if (!tex.has(fname)) {
            const sc = Math.max(ww / src.width, wh / src.height),
                cwid = Math.min(src.width, ww / sc),
                chei = Math.min(src.height, wh / sc);
            tex.add(
                fname,
                0,
                Math.round((src.width - cwid) / 2),
                Math.round((src.height - chei) * (f === 'humains' ? 0.4 : 0.12)),
                Math.round(cwid),
                Math.round(chei),
            );
        }
        const art = this.add.image(wx, wy, key, fname).setDisplaySize(ww, wh);
        const frame = this.add.image(fx + fw / 2, fy + fh / 2, frameKey).setDisplaySize(fw, fh);
        // nom dans le bandeau de parchemin du cadre (sous la fenêtre)
        // bandeau mesuré sur chaque cadre (PLATE_NAME, en % de l'image) ; à défaut, entre la fenêtre et le bas du cadre
        const band = PLATE_NAME[frameKey];
        const bandTop = band ? fy + (fh * band[0]) / 100 : fy + (fh * (win.top + win.height)) / 100;
        const bandBot = band ? fy + (fh * band[1]) / 100 : ch / 2 - ch * 0.045;
        // bords gauche / droit du bandeau réglés dans l'admin (fiche du peuple → Cadres → Sur le plateau) ; sinon la largeur
        // de l'illustration, centrée
        const sides = frameLayoutState()[frameKey]?.name;
        const ranged = sides?.left !== undefined && sides.right !== undefined;
        const nameX = ranged ? fx + (fw * (sides.left! + sides.right!)) / 200 : 0,
            nameW = ranged ? (fw * (sides.right! - sides.left!)) / 100 : ww - 30;
        const t = this.add
            .text(nameX, (bandTop + bandBot) / 2, info.name, {
                fontFamily: `"${info.font}", ${FONT}`,
                fontStyle: 'bold',
                fontSize: `${Math.round(cw * 0.12)}px`,
                color: info.color,
                stroke: '#1a1208',
                strokeThickness: 7,
            })
            .setOrigin(0.5);
        const tune = NAME_FIT[info.font] ?? { w: 1, h: 1 }; // même ajustement par police que les noms de cartes
        // la boîte du texte dépasse les lettres du contour (7 px de chaque côté) : on le rend à la zone avant d'y faire tenir le nom
        const pad = 14;
        fitBox(
            t,
            (nameW * 0.92 + pad) * tune.w,
            ((bandBot - bandTop) * 1.15 + pad) * tune.h,
            Math.round(cw * 0.12 * tune.h),
            12,
        );
        inkCenter(t, (bandTop + bandBot) / 2);
        // accroche alignée en haut (même ligne de départ pour toutes les factions, qu'elle tienne sur une ou deux lignes)
        const d = this.add
            .text(0, ch / 2 + 14, info.tagline, {
                ...BODY_STYLE,
                fontSize: `${Math.round(cw * 0.075)}px`,
                color: '#f3ead8',
                align: 'center',
                stroke: '#0b0d14',
                strokeThickness: 5,
            })
            .setOrigin(0.5, 0);
        fit(d, cw + 10, 84, Math.round(cw * 0.07), 12); // deux lignes possibles : même taille pour toutes les factions
        // ombre portée à la forme du cadre, tombant droit sous la carte ; elle s'éloigne quand la carte est survolée
        const shadowY = fy + fh / 2 + cw * 0.03;
        const shadow = this.add.image(fx + fw / 2, shadowY, frameShadow(this, frameKey, fw, fh)).setAlpha(0.85);
        const glow = this.add
            .image(0, 0, 'spark')
            .setTint(info.glow)
            .setBlendMode('ADD')
            .setDisplaySize(cw * 1.7, ch * 1.5)
            .setAlpha(0);
        const c = this.add
            .container(cx, y, [shadow, glow, art, frame, t, d])
            .setSize(cw, ch)
            .setInteractive({ useHandCursor: true })
            .setAlpha(0);
        this.tweens.add({
            targets: c,
            alpha: 1,
            y: { from: y + 50, to: y },
            duration: 480,
            delay: 120 + i * 80,
            ease: 'Cubic.out',
        });
        hoverScale(c, {
            k: HOVER.tile,
            extra: (over) => {
                // halo et ombre portée suivent le survol
                this.tweens.add({ targets: glow, alpha: over ? 0.5 : 0, duration: 160 });
                this.tweens.add({
                    targets: shadow,
                    y: over ? shadowY + cw * 0.03 : shadowY,
                    alpha: over ? 0.7 : 0.85,
                    duration: 160,
                });
            },
        });
        c.on('pointerup', () => {
            if (this.dragged()) return;
            // nouveau deck : brouillon vide, créé seulement à l'enregistrement ; Collection : le deck courant du peuple
            if (this.newDeck) beginEdit(f, -1);
            else pickFaction(f);
            state.editorAction = 'save';
            sfx('chime');
            state.browse = this.next === 'deck';
            state.deckBack = this.newDeck ? 'decks' : 'factions';
            this.tweens.add({ targets: c, scale: 1.1, duration: 140, yoyo: true });
            this.cameras.main.fadeOut(260, 5, 6, 10);
            this.time.delayedCall(280, () => this.scene.start(this.next));
        });
        return c;
    }
}
