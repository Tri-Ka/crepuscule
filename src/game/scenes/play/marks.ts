// Emplacements marqués (pièges, bénédictions) : dessin sur le plateau, éclatement au déclenchement, visée des sorts
// de marque, explication au toucher.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import { CARD_BY_ID } from '../../../cards/index.ts';
import { freeSlots } from '../../../engine.ts';
import { isTrap, markText } from '../../../marks.ts';
import type { Card, PlacedMark, SlotMark } from '../../../types.ts';
import { L } from '../../../i18n.ts';
import { sfx } from '../../audio.ts';
import { fx, ms, sparks } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, BOARD_CW, SLOT_STEP, slotX, rowY, D } from './shared.ts';

/** Teintes de repli (tant que la dalle dédiée n'est pas dessinée) : rouge sombre pour un piège, or pour une bénédiction. */
const TRAP_TINT = 0xd0506e;
const BLESS_TINT = 0xf2d36b;
/** Hauteur d'un emplacement (proportions d'une carte). */
const SLOT_H = (BOARD_CW * 4) / 3;
/** Arrondi des coins du sol marqué, et couleur de sa fine bordure (piège / bénédiction). */
const MARK_RADIUS = BOARD_CW * 0.09;
const TRAP_EDGE = 0x8c2a3c;
const BLESS_EDGE = 0xe0b54a;

/** Sort qui vise un emplacement vide (marque) : 'enemySlot' ou 'allySlot', sinon null. */
export const slotSpell = (c: Card | null | undefined): 'enemySlot' | 'allySlot' | null =>
    c && c.kind === 'spell' && (c.target === 'enemySlot' || c.target === 'allySlot') ? c.target : null;

/**
 * Sol illustré d'une marque (art/ui/emplacement_*.png, planche art/planches/emplacements-marques.png) :
 * une par nature de piège (dégâts, poison, sommeil, malus) et de bénédiction (ATQ, PV / Armure, Raid).
 */
function markTex(m: SlotMark): string {
    if (m.dmg) return 'emplacement_piege_degats';
    if (m.poison) return 'emplacement_piege_poison';
    if (m.sleep) return 'emplacement_piege_sommeil';
    if ((m.atk ?? 0) < 0 || (m.hp ?? 0) < 0) return 'emplacement_piege_malus';
    if (m.raid) return 'emplacement_benediction_raid';
    if ((m.atk ?? 0) > 0) return 'emplacement_benediction_atq'; // puissance : rouge et or
    return 'emplacement_benediction'; // PV, Armure : feuilles d'automne dorées
}

/** Icône principale d'une marque (les dégâts et malus passent avant les bonus). */
function markIcon(m: SlotMark): string {
    if (m.dmg) return 'i_danger';
    if (m.poison) return 'i_venin';
    if (m.sleep) return 'i_sommeil';
    if (m.atk) return 'i_atq';
    if (m.hp) return 'i_pv';
    if (m.armor) return 'i_armure';
    return 'i_raid';
}

/**
 * Texture du sol d'une marque aux proportions d'un emplacement, coins arrondis (faite une fois par sol, puis gardée) :
 * l'image est mise à l'échelle pour couvrir l'emplacement sans être déformée, le débord est rogné.
 */
function roundedMarkTex(scene: PlayScene, key: string): string {
    const out = `${key}__rond`;
    if (scene.textures.exists(out)) return out;
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const w = Math.round(BOARD_CW * 2), // double résolution : net à l'écran
        h = Math.round(SLOT_H * 2);
    const tex = scene.textures.createCanvas(out, w, h)!;
    const ctx = tex.getContext();
    const sc = Math.max(w / src.width, h / src.height);
    const sw = w / sc,
        sh = h / sc;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, MARK_RADIUS * 2);
    ctx.clip();
    ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
    tex.refresh();
    return out;
}

/** Son joué quand la marque apparaît : poison, sommeil, malédiction (malus), autre piège, épée (Armure / ATQ), PV ou bénédiction (Raid). */
function markSound(m: SlotMark): string {
    if (!isTrap(m)) {
        if (m.armor || (m.atk ?? 0) > 0) return 'marque_epee'; // Armure, ATQ : épée tirée du fourreau
        return (m.hp ?? 0) > 0 ? 'marque_pv' : 'marque_benediction'; // PV seuls, sinon Raid
    }
    if (m.poison) return 'marque_poison';
    if (m.sleep && !m.dmg) return 'marque_sommeil';
    if (!m.dmg && !m.sleep && ((m.atk ?? 0) < 0 || (m.hp ?? 0) < 0)) return 'marque_malediction'; // malus pur
    return 'marque_piege';
}

export const marksMethods = {
    /** Dessine les marques des deux plateaux (refaites à chaque refresh) et fait éclater celles qui viennent de servir. */
    drawMarks(this: PlayScene) {
        this.markViews.forEach((o) => o.destroy());
        this.markViews = [];
        const seen = new Set<string>();
        for (const side of [0, 1] as Side[])
            for (const m of this.g.players[side].marks ?? []) {
                const key = `${side}:${m.row}:${m.slot}:${m.src}`;
                seen.add(key);
                // marque toute neuve (ou qui en remplace une autre) : elle apparaît avec un éclat (pas à la reprise)
                this.drawMarkSlot(side, m, this.prevMarks !== null && !this.prevMarks.has(key));
            }
        this.prevMarks = seen;
        this.burstMarks();
    },

    /**
     * Un emplacement marqué (une seule marque par emplacement) : le sol illustré de la marque le recouvre en entier,
     * coins arrondis et fine bordure (rouge sourd pour un piège, dorée pour une bénédiction), avec une petite icône
     * dans le coin. Touchable pour l'explication.
     */
    drawMarkSlot(this: PlayScene, side: Side, m: PlacedMark, fresh = false) {
        const x = slotX(m.slot, side === this.me),
            y = rowY(side === this.me, m.row);
        const trap = isTrap(m);
        const key = markTex(m);
        // sol dessiné ; en attendant son dessin, la dalle d'emplacement teintée
        const img = this.textures.exists(key)
            ? this.add.image(x, y, roundedMarkTex(this, key))
            : this.add.image(x, y, 'emplacement').setTint(trap ? TRAP_TINT : BLESS_TINT);
        img.setDisplaySize(BOARD_CW, SLOT_H).setDepth(D.slot + 1);
        const edge = this.add.graphics().setDepth(D.slot + 2);
        edge.lineStyle(3, trap ? TRAP_EDGE : BLESS_EDGE, 0.9);
        edge.strokeRoundedRect(x - BOARD_CW / 2 + 1.5, y - SLOT_H / 2 + 1.5, BOARD_CW - 3, SLOT_H - 3, MARK_RADIUS);
        // petite icône dans le coin bas droit : précise l'effet sans cacher le motif
        const size = BOARD_CW * 0.26;
        const icon = this.add
            .image(x + BOARD_CW / 2 - size * 0.7, y + SLOT_H / 2 - size * 0.7, markIcon(m))
            .setDepth(D.slot + 2);
        icon.setScale(size / Math.max(icon.width, icon.height));
        img.setInteractive({ useHandCursor: true }).on('pointerup', () => this.showMarkInfo(side, [m]));
        this.markViews.push(img, edge, icon);
        if (fresh) {
            // marque toute neuve : son propre à sa nature (l'éclat lumineux est muet, sinon les deux sons se mêlent)
            sfx(markSound(m));
            fx(this, trap ? 'fx_ombre' : 'fx_lumiere', x, y, BOARD_CW * 1.2, 0, false);
        }
    },

    /** Toucher un emplacement marqué : la consigne dit ce qui attend la prochaine créature posée là. */
    showMarkInfo(this: PlayScene, side: Side, list: PlacedMark[]) {
        const mine = side === this.me;
        const parts = list.map((m) => `${CARD_BY_ID[m.src]?.name ?? '?'} (${markText(m)})`);
        const whose = mine
            ? L('la prochaine de tes créatures posée ici', 'your next creature placed here')
            : L('la prochaine créature adverse posée ici', 'the next enemy creature placed here');
        const kind = list.some(isTrap)
            ? list.every(isTrap)
                ? L('Piège', 'Trap')
                : L('Piège et bénédiction', 'Trap and blessing')
            : L('Bénédiction', 'Blessing');
        sfx('hover_carte');
        this.setHint(`${kind} : ${parts.join(' + ')} → ${whose}.`);
    },

    /** Éclatement des marques déclenchées par la dernière action (une seule fois par déclenchement). */
    burstMarks(this: PlayScene) {
        const t = this.g.triggered ?? [];
        const key = t.length ? `${this.g.turn}|${JSON.stringify(t)}|${this.g.players.map((p) => p.board.length)}` : '';
        if (!t.length || key === this.lastBurst) return;
        this.lastBurst = key;
        for (const b of t) {
            const x = slotX(b.slot, b.side === this.me),
                y = rowY(b.side === this.me, b.row);
            fx(this, b.trap ? 'fx_explosion' : 'fx_lumiere', x, y, BOARD_CW * 1.3, ms(120));
            sparks(this, x, y, b.trap ? TRAP_TINT : BLESS_TINT, 22);
        }
    },

    /** Emplacements vides que peut viser le sort de marque choisi : surbrillance touchable (ou cible d'un glisser). */
    drawMarkTargets(this: PlayScene, c: Card) {
        const kind = slotSpell(c);
        if (!kind) return;
        const mine = kind === 'allySlot';
        const color = mine ? 0xf0c24b : 0xc0587a;
        for (const f of freeSlots(this.g.players[mine ? this.me : 1 - this.me])) {
            const r = this.add
                .rectangle(slotX(f.slot, mine), rowY(mine, f.row), BOARD_CW, SLOT_H, color, 0.22)
                .setStrokeStyle(5, color, 0.95)
                .setDepth(D.board + 5)
                .setInteractive({ useHandCursor: true });
            this.tweens.add({ targets: r, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
            r.on('pointerover', () => r.setFillStyle(color, 0.45));
            r.on('pointerout', () => r.setFillStyle(color, 0.22));
            r.on('pointerup', () => {
                if (this.selHand) this.playCard(this.selHand, { row: f.row, slot: f.slot });
            });
            this.inserts.push(r);
        }
    },

    /** Emplacement vide visé par un glisser de sort de marque (le plus proche du point lâché), ou null. */
    markSpotAt(this: PlayScene, c: Card, x: number, y: number): { row: 0 | 1; slot: number } | null {
        const kind = slotSpell(c);
        if (!kind) return null;
        const mine = kind === 'allySlot';
        let best: { row: 0 | 1; slot: number } | null = null,
            bd = Infinity;
        for (const f of freeSlots(this.g.players[mine ? this.me : 1 - this.me])) {
            const d = Math.hypot(slotX(f.slot, mine) - x, rowY(mine, f.row) - y);
            if (d < bd) {
                bd = d;
                best = f;
            }
        }
        return bd < SLOT_STEP * 0.75 ? best : null;
    },
};
