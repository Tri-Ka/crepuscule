// Colonne du deck de l'éditeur : la liste des cartes du deck, une rangée par carte (gemme de coût, nom, bande
// d'illustration, nombre d'exemplaires), triée par coût, et la courbe de mana (combien de cartes à chaque coût).
// Toucher une rangée retire un exemplaire ; un appui long montre la carte en grand.
import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../cards/index.ts';
import { maxCopies, rarityOf } from '../cards/rarity.ts';
import { needArt } from './art-loader.ts';
import { showPreview, tapOrHold } from './card.ts';
import { clipView, dragScroll, fit, scrollBar, text } from './ui.ts';
import { L } from '../i18n.ts';

/** Hauteur d'une rangée par défaut (ordinateur) et écart entre deux rangées. */
const ROW_H = 60,
    ROW_GAP = 8;

/**
 * Coût moyen d'un deck, à un chiffre après la virgule (« – » s'il est vide).
 *
 * @param deck  identifiants des cartes du deck
 */
export function avgCost(deck: string[]): string {
    if (!deck.length) return '–';
    const total = deck.reduce((t, id) => t + CARD_BY_ID[id].cost, 0);
    return (total / deck.length).toFixed(1);
}
/** Coûts de la courbe de mana : 1 à 6, puis « 7 et plus ». */
const CURVE = [1, 2, 3, 4, 5, 6, 7];

/** Couleur du liseré gauche d'une rangée selon la rareté (lecture rapide du deck). */
const RARITY_TINT: Record<string, number> = {
    commune: 0x8a8f99,
    rare: 0x4aa3ff,
    epique: 0xb46cff,
    legendaire: 0xf0a030,
};

/**
 * Dégradé horizontal (opaque à gauche → transparent à droite), dessiné une fois : il fond la bande d'illustration
 * dans le fond de la rangée, pour que le nom reste lisible.
 */
function fadeTex(s: Phaser.Scene): string {
    const key = 'degrade_rangee_deck';
    if (s.textures.exists(key)) return key;
    const t = s.textures.createCanvas(key, 256, 4)!;
    const ctx = t.getContext(),
        g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(22,25,34,1)');
    g.addColorStop(0.45, 'rgba(22,25,34,0.85)');
    g.addColorStop(1, 'rgba(22,25,34,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 4);
    t.refresh();
    return key;
}

/** Nombre d'exemplaires de chaque carte du deck, dans l'ordre d'affichage (coût, puis nom). */
export function deckEntries(deck: string[]): { id: string; n: number }[] {
    const n = new Map<string, number>();
    for (const id of deck) n.set(id, (n.get(id) ?? 0) + 1);
    return [...n.entries()]
        .map(([id, k]) => ({ id, n: k }))
        .sort(
            (a, b) =>
                CARD_BY_ID[a.id].cost - CARD_BY_ID[b.id].cost ||
                CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name, L('fr', 'en')),
        );
}

/**
 * Courbe de mana : une barre par coût (1 à 6, puis 7 et plus), hauteur proportionnelle au nombre de cartes,
 * nombre au-dessus de la barre et coût dessous.
 *
 * @param s  scène
 * @param x  bord gauche
 * @param y  bas des barres
 * @param w  largeur totale
 * @param h  hauteur maximale des barres
 * @param depth profondeur d'affichage
 * @returns `set(deck)` pour redessiner la courbe, et ses objets (`parts`)
 */
export function manaCurve(s: Phaser.Scene, x: number, y: number, w: number, h: number, depth = 10) {
    const step = w / CURVE.length,
        bw = step * 0.62;
    const g = s.add.graphics().setDepth(depth);
    const nums = CURVE.map((_, i) =>
        text(s, x + step * (i + 0.5), y, '', 20, '#f0c24b')
            .setOrigin(0.5, 1)
            .setDepth(depth + 1),
    );
    const labels = CURVE.map((c, i) =>
        text(s, x + step * (i + 0.5), y + 16, c === 7 ? '7+' : String(c), 20, '#9a927f').setDepth(depth + 1),
    );
    return {
        /** Objets de la courbe (pour les détruire avec la fenêtre qui la montre). */
        parts: [g, ...nums, ...labels] as Phaser.GameObjects.GameObject[],
        set(deck: string[]) {
            const per = CURVE.map(() => 0);
            for (const id of deck) per[Math.min(CURVE.length, Math.max(1, CARD_BY_ID[id].cost)) - 1]++;
            const top = Math.max(4, ...per);
            g.clear();
            per.forEach((k, i) => {
                const bx = x + step * i + (step - bw) / 2,
                    bh = Math.max(4, (h - 26) * (k / top));
                g.fillStyle(0x2a2f3c, 1).fillRoundedRect(bx, y - (h - 26), bw, h - 26, 5);
                if (k) g.fillStyle(0xf0c24b, 1).fillRoundedRect(bx, y - bh, bw, bh, 5);
                nums[i].setText(k ? String(k) : '').setY(y - bh - 4);
            });
        },
    };
}

/** Liste défilante des cartes du deck (voir l'en-tête du fichier). */
export class DeckList {
    private list: Phaser.GameObjects.Container;
    private rows = new Map<string, Phaser.GameObjects.Container>();
    private scroll: ReturnType<typeof dragScroll> | null = null;
    private bar: Phaser.GameObjects.GameObject[] = [];
    private empty: Phaser.GameObjects.Text;
    private pos = 0;
    private previewOpen = false;

    /**
     * @param s        scène
     * @param box      zone de la liste (coordonnées écran)
     * @param onRemove toucher une rangée : retirer un exemplaire de cette carte
     * @param blocked  vrai quand une fenêtre est ouverte par-dessus (liste figée et cachée)
     * @param rowH     hauteur d'une rangée (le téléphone les veut plus hautes : texte lisible au doigt)
     */
    constructor(
        private s: Phaser.Scene,
        private box: { x: number; y: number; w: number; h: number },
        private onRemove: (id: string) => void,
        private blocked: () => boolean = () => false,
        private rowH = ROW_H,
    ) {
        this.list = s.add.container(0, 0).setDepth(11);
        clipView(s, this.list, box, () => this.blocked());
        this.empty = text(
            s,
            box.x + box.w / 2,
            box.y + 70,
            L('Touche une carte pour l’ajouter au deck.', 'Tap a card to add it to the deck.'),
            26,
            '#9a927f',
        ).setDepth(11);
        this.empty.setWordWrapWidth(box.w - 40);
    }

    /** Position écran (centre) de la rangée d'une carte, s'il y en a une, pour y faire voler une carte ajoutée. */
    rowAt(id: string): { x: number; y: number } | null {
        const r = this.rows.get(id);
        if (!r) return null;
        const y = Math.max(
            this.box.y + this.rowH / 2,
            Math.min(this.box.y + this.box.h - this.rowH / 2, r.y + this.list.y),
        );
        return { x: this.box.x + this.box.w / 2, y };
    }

    /** Redessine la liste d'après `deck` ; `flash` : la rangée de cette carte s'illumine (carte qui vient d'arriver). */
    set(deck: string[], flash?: string) {
        const entries = deckEntries(deck);
        this.list.removeAll(true);
        this.rows.clear();
        this.empty.setVisible(!entries.length);
        entries.forEach((e, i) => {
            const r = this.row(e.id, e.n);
            r.setPosition(
                this.box.x + this.box.w / 2,
                this.box.y + ROW_GAP + this.rowH / 2 + i * (this.rowH + ROW_GAP),
            );
            this.list.add(r);
            this.rows.set(e.id, r);
        });
        // défilement : recréé à chaque fois (la hauteur de la liste change)
        this.scroll?.destroy();
        this.bar.forEach((o) => o.destroy());
        const full = ROW_GAP + entries.length * (this.rowH + ROW_GAP),
            min = Math.min(0, this.box.h - full);
        this.pos = Math.max(min, Math.min(0, this.pos));
        this.list.y = this.pos;
        this.scroll = dragScroll(
            this.s,
            'y',
            min,
            (v) => {
                this.pos = v;
                this.list.y = v;
            },
            () => !this.blocked(),
            this.box,
        );
        this.scroll.set(this.pos);
        this.bar = scrollBar(
            this.s,
            this.box.x + this.box.w + 12,
            this.box.y + 6,
            this.box.h - 12,
            this.box.h,
            full,
            min,
            this.scroll.get,
            this.scroll.set,
            12,
        );
        // nouvelle carte : la liste la montre, puis la rangée s'illumine
        const r = flash ? this.rows.get(flash) : undefined;
        if (r) {
            const want = this.box.y + this.box.h / 2 - r.y;
            if (r.y + this.pos < this.box.y || r.y + this.pos > this.box.y + this.box.h - this.rowH)
                this.scroll.set(Math.max(min, Math.min(0, want)));
            r.setScale(1.06);
            this.s.tweens.add({ targets: r, scale: 1, duration: 260, ease: 'Back.out' });
            const glow = r.getByName('lueur') as Phaser.GameObjects.Graphics;
            glow.setAlpha(1);
            this.s.tweens.add({ targets: glow, alpha: 0, duration: 650, delay: 120 });
        }
    }

    /** Une rangée : liseré de rareté, bande d'illustration, gemme de coût, nom, nombre d'exemplaires. */
    private row(id: string, n: number): Phaser.GameObjects.Container {
        const s = this.s,
            c = CARD_BY_ID[id],
            w = this.box.w,
            h = this.rowH,
            hw = w / 2,
            k = h / ROW_H; // textes et pastille à l'échelle de la rangée
        const bg = s.add.graphics();
        bg.fillStyle(0x161922, 1).fillRoundedRect(-hw, -h / 2, w, h, 12);
        // bande d'illustration à droite, fondue dans le fond
        const artW = w * 0.62,
            artX = hw - artW / 2 - 4;
        const art = s.add
            .image(artX, 0, '__WHITE')
            .setDisplaySize(artW, h - 8)
            .setAlpha(0);
        const paint = () => {
            if (!art.scene || !s.textures.exists(id)) return;
            const tex = s.textures.get(id),
                src = tex.getSourceImage() as { width: number; height: number },
                fname = `rangee_${Math.round(artW)}x${h}`;
            if (!tex.has(fname)) {
                const fw = src.width,
                    fh = Math.min(src.height, (fw * (h - 8)) / artW);
                tex.add(fname, 0, 0, Math.round((src.height - fh) * 0.3), Math.round(fw), Math.round(fh));
            }
            art.setTexture(id, fname).setDisplaySize(artW, h - 8);
            s.tweens.add({ targets: art, alpha: 0.9, duration: 180 });
        };
        needArt(s, id, paint);
        const fade = s.add
            .image(artX - artW / 2, 0, fadeTex(s))
            .setOrigin(0, 0.5)
            .setDisplaySize(artW, h - 8);
        const frame = s.add.graphics();
        frame.lineStyle(2, 0x3a3f4c, 1).strokeRoundedRect(-hw, -h / 2, w, h, 12);
        frame.fillStyle(RARITY_TINT[rarityOf(id)] ?? 0x8a8f99, 1).fillRoundedRect(-hw, -h / 2, 6, h, 3);
        const glow = s.add.graphics().setName('lueur').setAlpha(0);
        glow.lineStyle(4, 0xf0c24b, 1).strokeRoundedRect(-hw, -h / 2, w, h, 12);
        // gemme de coût
        const gd = h - 10,
            gx = -hw + 14 + gd / 2;
        const gem = s.add.image(gx, 0, 'gemme_cout').setDisplaySize(gd, gd);
        const cost = text(s, gx, -1, String(c.cost), Math.round(28 * k));
        // nom
        const name = text(s, gx + gd / 2 + 12 * k, 0, c.name, Math.round(24 * k)).setOrigin(0, 0.5);
        fit(name, w - gd - 110 * k, h - 8, Math.round(24 * k), 14);
        const parts: Phaser.GameObjects.GameObject[] = [bg, art, fade, frame, glow, gem, cost, name];
        // exemplaires : « ×2 » (ou une étoile pour une carte limitée à un exemplaire)
        if (n > 1 || maxCopies(id) === 1) {
            const lbl = maxCopies(id) === 1 ? '★' : `×${n}`;
            const badge = s.add.graphics();
            badge.fillStyle(0x0b0d14, 0.85).fillRoundedRect(hw - 58 * k, -18 * k, 46 * k, 36 * k, 10);
            parts.push(badge, text(s, hw - 35 * k, -1, lbl, Math.round(24 * k), '#f0c24b'));
        }
        const r = s.add.container(0, 0, parts);
        r.setSize(w, h).setInteractive({ useHandCursor: true });
        r.on('pointerover', () => frame.setAlpha(0.6)).on('pointerout', () => frame.setAlpha(1));
        tapOrHold(
            r,
            () => id,
            () => {
                if (this.scroll?.moved() || this.blocked()) return;
                this.onRemove(id);
            },
            380,
            false,
            () => {
                this.previewOpen = true;
                const shut = showPreview(s, id);
                return () => {
                    this.previewOpen = false;
                    shut();
                };
            },
        );
        return r;
    }

    /** Retire la liste (fenêtre refermée) : rangées, défilement, barre et caméra de découpe. */
    destroy() {
        this.scroll?.destroy();
        this.bar.forEach((o) => o.destroy());
        this.list.destroy();
        this.empty.destroy();
    }

    /** Vrai pendant l'aperçu en grand d'une carte (appui long sur une rangée). */
    previewing() {
        return this.previewOpen;
    }
}
