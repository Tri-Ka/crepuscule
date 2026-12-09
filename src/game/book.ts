// Le livre ouvert des récits : une double page par étape (paysage, art/ui/livre_ouvert) ou une page (téléphone,
// art/ui/livre_page), des marque-pages, des flèches tracées à la plume, et des pages qui tournent en vraie 3D (le contenu
// est rendu dans une texture posée sur un maillage pivoté en perspective autour du dos, comme les cartes) — au clic,
// au clavier ou au doigt (la feuille suit le geste).
// Sert aux histoires de faction (chapitres) et aux écrans de narration des campagnes.
import * as Phaser from 'phaser';
import { sfx } from './audio.ts';
import { L } from '../i18n.ts';
import { narratorOn, toggleNarrator } from './narration.ts';
import { fit, FONT_BODY, LAND, panel, text, W } from './ui.ts';

type Scene = Phaser.Scene;
type GO = Phaser.GameObjects.GameObject;
export type Rect = { x: number; y: number; w: number; h: number };

/** Outils pour écrire à l'encre sur les pages (zones A = page de gauche, B = page de droite ; au téléphone : haut / bas). */
export interface BookKit {
    A: Rect;
    B: Rect;
    INK: string;
    INK2: string;
    RED: string;
    ink: (
        x: number,
        y: number,
        s: string,
        size: number,
        color?: string,
        o?: Phaser.Types.GameObjects.Text.TextStyle,
    ) => Phaser.GameObjects.Text;
    prose: (x: number, y: number, s: string, size: number, w: number, italic?: boolean) => Phaser.GameObjects.Text;
    rule: (x: number, y: number, w: number) => Phaser.GameObjects.Rectangle;
    picture: (key: string, r: Rect, maxH: number) => { h: number; objs: GO[] };
    blank: (r: Rect, title: string, sub: string) => GO[];
    /** texte de récit : même taille de police dans tous les livres (storySize) */
    story: (x: number, y: number, s: string, w: number, h: number) => Phaser.GameObjects.Text;
}

/** Taille unique des textes de récit dans les livres (prologues, récits, narration) : la même dans tous les livres.
 *  Téléphone : une seule page à la fois et l'écran est petit, donc une taille plus grande (toujours la même partout). */
export const storySize = () => (LAND ? 22 : 30);
/** téléphone : facteur d'agrandissement du contenu d'une page */
const ZOOM = 1.3;

export interface BookOpts {
    /** zone verticale disponible pour le livre (marque-pages compris) */
    top: number;
    bottom: number;
    /** profondeur de base (0 dans une scène, au-dessus d'une fenêtre sinon) */
    depth?: number;
    pages: number;
    start: number;
    /** Téléphone (une page à la fois) : ouvrir sur la page de droite de la double page `start`. */
    startRight?: boolean;
    /** contenu de la double page k : [page de gauche, page de droite] */
    build: (k: number, kit: BookKit) => [GO[], GO[]];
    canGo?: (k: number, cur: number) => boolean;
    /** la page de droite de la double page k est vide (téléphone : on la saute) */
    blankRight?: (k: number) => boolean;
    /** marque-pages (paysage) */
    /** label null : pas de marque-page (page de suite, rattachée au marque-page précédent) */
    tabs?: { label: (k: number) => string | null; locked: (k: number) => boolean };
    /** téléphone : où l'on en est, sous la page */
    where?: (k: number) => string;
    /** vrai quand une fenêtre recouvre le livre (on ne tourne pas les pages) */
    blocked?: () => boolean;
    /** image recadrée pour remplir w × h (par défaut : coverIn ci-dessous) */
    coverIn?: (key: string, x: number, y: number, w: number, h: number) => GO;
    /**
     * La double page k vient d'être affichée (à l'ouverture, puis à chaque page tournée jusqu'au bout).
     * side : ce que le lecteur voit, les deux pages (paysage) ou une seule (téléphone).
     */
    onShow?: (k: number, side: 'both' | 'left' | 'right') => void;
    /** Les pages sont lues par le conteur : icône de son à la plume en haut à droite, pour couper ou rendre la voix. */
    voice?: boolean;
}

/** Image `key` recadrée pour remplir exactement w × h, centrée en (x, y) ; fy : ancrage vertical du recadrage. */
export function coverIn(s: Scene, key: string, x: number, y: number, w: number, h: number, fy = 0.5) {
    const img = s.add.image(x, y, s.textures.exists(key) ? key : 'fond_menu');
    const sc = Math.max(w / img.width, h / img.height),
        cw = w / sc,
        chh = h / sc;
    // setCrop garde l'image centrée sur (x, y) : décaler pour recentrer la partie gardée
    const cy = (img.height - chh) * fy;
    img.setCrop((img.width - cw) / 2, cy, cw, chh).setScale(sc);
    return img.setY(y - (cy + chh / 2 - img.height / 2) * sc);
}

/** Géométrie du livre (sans rien dessiner) : zones de contenu A / B. Sert aussi à mesurer un texte avant d'ouvrir le livre. */
export function bookLayout(s: Scene, top0: number, bottom: number, tabs: boolean) {
    // --- le livre et ses zones de contenu (fractions de la texture, réglées sur art/ui/livre_ouvert) ---
    const BOOK = { l: [0.085, 0.455], r: [0.545, 0.915], y: [0.1, 0.85] };
    const PAGE1 = { x: [0.1, 0.9], y: [0.06, 0.88] }; // téléphone : une page (art/ui/livre_page) ; en bas, les flèches
    const tabsH = LAND && tabs ? 90 : 0,
        top = top0 + tabsH,
        availW = W - (LAND ? 300 : 30),
        availH = bottom - top;
    const bx = W / 2;
    let by: number,
        bw: number,
        bh: number,
        A: Rect,
        B: Rect,
        spineX: number,
        pcx = 0,
        pcy = 0;
    const tsz = (k: string, dw: number, dh: number) => {
        if (!s.textures.exists(k)) return dw / dh;
        const im = s.textures.get(k).getSourceImage() as { width: number; height: number };
        return im.width / im.height;
    };
    if (LAND) {
        const asp = tsz('livre_ouvert', 16, 10);
        bw = Math.min(availW, availH * asp);
        bh = bw / asp;
        by = top + bh / 2;
        const fx = (a: number) => bx - bw / 2 + a * bw,
            fy = (a: number) => by - bh / 2 + a * bh;
        A = { x: fx(BOOK.l[0]), y: fy(BOOK.y[0]), w: (BOOK.l[1] - BOOK.l[0]) * bw, h: (BOOK.y[1] - BOOK.y[0]) * bh };
        B = { x: fx(BOOK.r[0]), y: fy(BOOK.y[0]), w: (BOOK.r[1] - BOOK.r[0]) * bw, h: (BOOK.y[1] - BOOK.y[0]) * bh };
        spineX = bx;
    } else {
        const asp = tsz('livre_page', 3, 4);
        bw = Math.min(availW, availH * asp);
        bh = bw / asp;
        by = top + availH / 2; // centré dans la place disponible
        const P: Rect = {
            x: bx - bw / 2 + PAGE1.x[0] * bw,
            y: by - bh / 2 + PAGE1.y[0] * bh,
            w: (PAGE1.x[1] - PAGE1.x[0]) * bw,
            h: (PAGE1.y[1] - PAGE1.y[0]) * bh,
        };
        // chaque côté de la double page occupe la page entière ; le contenu est mis en page dans une page virtuelle plus
        // petite (÷ ZOOM) puis agrandi autour du centre : texte et images plus gros sur l'écran du téléphone
        pcx = P.x + P.w / 2;
        pcy = P.y + P.h / 2;
        const V: Rect = { x: pcx - P.w / (2 * ZOOM), y: pcy - P.h / (2 * ZOOM), w: P.w / ZOOM, h: P.h / ZOOM };
        A = V;
        B = V;
        spineX = bx - bw / 2;
    }
    return { A, B, bx, by, bw, bh, spineX, pcx, pcy };
}

export function openBook(s: Scene, o: BookOpts) {
    // téléphone : chaque page de la double page se lit seule, l'une après l'autre (page 2k = gauche, 2k + 1 = droite) ;
    // `cur` compte ces pages, spread() donne la double page correspondante
    const d = o.depth ?? 0,
        pages = o.pages,
        blocked = o.blocked ?? (() => false);
    const N = LAND ? pages : pages * 2,
        spread = (v: number) => (LAND ? v : Math.floor(v / 2)),
        first = (k: number) => (LAND ? k : k * 2);
    const empty = (v: number) => !LAND && v % 2 === 1 && !!o.blankRight?.(spread(v));
    /** page voisine dans le sens d (±1), pages vides sautées */
    const step = (d: number) => {
        let v = cur + d;
        while (empty(v)) v += d;
        return v;
    };
    const canGo = (v: number) =>
        v >= 0 && v < N && (spread(v) === spread(cur) || (o.canGo ? o.canGo(spread(v), spread(cur)) : true));
    const own: GO[] = [];
    const keep = <T extends GO>(g: T) => {
        own.push(g);
        return g;
    };
    let cur = first(o.start) + (!LAND && o.startRight ? 1 : 0);

    const { A, B, bx, by, bw, bh, spineX, pcx, pcy } = bookLayout(s, o.top, o.bottom, !!o.tabs);
    if (LAND) {
        if (s.textures.exists('livre_ouvert'))
            keep(s.add.image(bx, by, 'livre_ouvert').setDisplaySize(bw, bh).setDepth(d));
        else {
            keep(panel(s, bx, by, bw, bh).setDepth(d));
            keep(s.add.rectangle(bx, by, bw - 90, bh - 90, 0xeadfc2).setDepth(d));
        }
    } else {
        if (s.textures.exists('livre_page')) keep(s.add.image(bx, by, 'livre_page').setDisplaySize(bw, bh).setDepth(d));
        else {
            keep(panel(s, bx, by, bw + 40, bh + 40).setDepth(d));
            keep(s.add.rectangle(bx, by, bw - 40, bh - 40, 0xeadfc2).setDepth(d));
        }
    }

    // --- encre sur parchemin ---
    const INK = '#3a2412',
        INK2 = '#7a5634',
        RED = '#9a2a1a';
    const ink: BookKit['ink'] = (x, y, str, size, color = INK, so = {}) =>
        text(s, x, y, str, size, color, { strokeThickness: 0, ...so });
    const prose: BookKit['prose'] = (x, y, str, size, w, italic = true) =>
        s.add
            .text(x, y, str, {
                fontFamily: FONT_BODY,
                fontSize: `${size}px`,
                color: INK,
                fontStyle: italic ? 'italic 700' : '700',
                wordWrap: { width: w },
                lineSpacing: 5,
            })
            .setOrigin(0, 0);
    const rule: BookKit['rule'] = (x, y, w) => s.add.rectangle(x + w / 2, y, w, 2, 0x7a5634, 0.45);
    const picture: BookKit['picture'] = (key, r, maxH) => {
        // téléphone : l'illustration prend toute la largeur de la page, avec de l'air dessous
        const ih = LAND ? Math.min(r.w / 1.5, maxH) : r.w / 1.5,
            iw = ih * 1.5,
            cx = r.x + r.w / 2,
            cy = r.y + ih / 2;
        return {
            h: ih + (LAND ? 0 : 24),
            objs: [
                (
                    o.coverIn ??
                    ((k2: string, x2: number, y2: number, w2: number, h2: number) => coverIn(s, k2, x2, y2, w2, h2))
                )(key, cx, cy, iw, ih),
                s.add.rectangle(cx, cy, iw, ih).setStrokeStyle(3, 0x3a2412, 0.7),
            ],
        };
    };
    const blank: BookKit['blank'] = (r, title, sub) => {
        const objs: GO[] = [];
        // titre, grand cadenas puis texte d'explication : le bloc entier centré verticalement dans la page
        const LK = Math.round(Math.min(200, r.w * 0.32)),
            GAP1 = 50,
            GAP2 = 40;
        const t = ink(r.x + r.w / 2, 0, title, 46, INK2)
            .setOrigin(0.5, 0)
            .setAlpha(0.55);
        fit(t, r.w - 20, 70, 46, 18);
        const st = prose(r.x + 20, 0, sub, 28, r.w - 40);
        st.setAlign('center').setColor(INK2);
        fit(st, r.w - 40, r.h * 0.3, 28, 14);
        const hasLock = s.textures.exists('i_verrou'),
            total = t.displayHeight + (hasLock ? GAP1 + LK : 0) + GAP2 + st.displayHeight;
        let y = r.y + (r.h - total) / 2;
        t.setY(y);
        objs.push(t);
        y += t.displayHeight;
        if (hasLock) {
            y += GAP1;
            objs.push(
                s.add
                    .image(r.x + r.w / 2, y + LK / 2, 'i_verrou')
                    .setDisplaySize(LK, LK)
                    .setAlpha(0.8),
            );
            y += LK;
        }
        st.setY(y + GAP2);
        objs.push(st);
        return objs;
    };
    const story: BookKit['story'] = (x, y, str, w, h) => {
        const t = prose(x, y, str, storySize(), w);
        // en dernier recours seulement (le texte doit tenir à cette taille) : on réduit, et on le signale
        if (t.displayHeight > h + 1) {
            console.warn('[livre] récit trop long pour sa page :', str.slice(0, 50));
            fit(t, w, h, storySize(), 14);
        }
        return t;
    };
    const kit: BookKit = { A, B, INK, INK2, RED, ink, prose, rule, picture, blank, story };
    const build = (v: number): [Phaser.GameObjects.Container, Phaser.GameObjects.Container] => {
        // une page qui plante ne doit pas casser tout le livre (flèches, onglets, glisser) : on la laisse blanche
        let l0: GO[] = [],
            r0: GO[] = [];
        try {
            [l0, r0] = o.build(spread(v), kit);
        } catch (e) {
            console.error('[livre] page', spread(v), e);
        }
        const box = (list: GO[]) => {
            const c = s.add.container(0, 0, list).setDepth(d + 2);
            if (!LAND) c.setScale(ZOOM).setPosition(pcx * (1 - ZOOM), pcy * (1 - ZOOM));
            return c;
        };
        if (LAND) return [box(l0), box(r0)];
        const side = v % 2 === 0 ? l0 : r0;
        (side === l0 ? r0 : l0).forEach((g) => g.destroy());
        return [box(side), box([])];
    };

    // --- marque-pages (paysage) : un par double page au-dessus du livre, celui de la page ouverte remonte ---
    const tabs: Phaser.GameObjects.Container[] = [],
        tabK: number[] = [];
    const tabbed = o.tabs ? Array.from({ length: pages }, (_, k) => k).filter((k) => o.tabs!.label(k) !== null) : [];
    const nT = Math.max(1, tabbed.length);
    const tw = Math.min(86, (bw * 0.8) / nT - 10);
    const tabY = (on: boolean) => by - bh / 2 + tw * 1.1 - 56 - (on ? 24 : 0);
    const slideTab = (t: Phaser.GameObjects.Container, y: number, ms: number) => {
        s.tweens.killTweensOf(t);
        if (Math.abs(t.y - y) > 0.5)
            s.tweens.add({ targets: t, y, duration: ms, ease: y < t.y ? 'Back.out' : 'Quad.out' });
    };
    // le marque-page levé : celui de la page ouverte, ou du dernier marque-page avant elle
    const onTab = () => {
        let at = tabK[0];
        for (const k of tabK) if (k <= spread(cur)) at = k;
        return at;
    };
    const markTabs = () => {
        const at = onTab();
        tabs.forEach((t, j) => slideTab(t, tabY(tabK[j] === at), 260));
    };
    if (LAND && o.tabs) {
        tabbed.forEach((k, j) => {
            const x = bx - bw * 0.4 + (j + 0.5) * ((bw * 0.8) / nT),
                locked = o.tabs!.locked(k);
            const bgT = s.textures.exists('livre_onglet')
                ? s.add.image(0, 0, 'livre_onglet').setDisplaySize(tw, tw * 2.2)
                : s.add.rectangle(0, 0, tw, tw * 2.2, 0x7a1e1e).setStrokeStyle(3, 0xd9b45a);
            const lt = text(s, 0, -tw * 1.1 + 30, o.tabs!.label(k)!, 32, '#f6e7c0');
            const t = keep(
                s.add
                    .container(x, tabY(false), [bgT, lt])
                    .setSize(tw, tw * 2.2)
                    .setDepth(d - 0.5)
                    .setAlpha(locked ? 0.55 : 1),
            );
            if (!locked) {
                t.setInteractive({ useHandCursor: true });
                t.on('pointerup', () => turnTo(k));
                t.on('pointerover', () => {
                    if (k !== onTab()) slideTab(t, tabY(false) - 10, 120);
                });
                t.on('pointerout', () => markTabs());
            }
            tabs.push(t);
            tabK.push(k);
        });
        {
            const at = onTab();
            tabs.forEach((t, j) => t.setY(tabY(tabK[j] === at)));
        }
    }

    // --- navigation : paysage, flèches à la plume aux coins extérieurs des pages ; téléphone, boutons ronds ---
    const handArrow = (x: number, y: number, label: string, ox: number, go: () => void) => {
        const key = ox === 0 ? 'fleche_encre_g' : 'fleche_encre_d';
        let t: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
        if (s.textures.exists(key)) {
            const im = s.add.image(x, y, key);
            im.setScale(120 / im.width).setOrigin(ox, 0.5);
            t = im;
        } else
            t = s.add
                .text(x, y, label, {
                    fontFamily: FONT_BODY,
                    fontSize: '32px',
                    fontStyle: 'italic 800',
                    color: '#5a1e0a',
                })
                .setOrigin(ox, 0.5);
        const s0 = t.scale;
        t.setDepth(d + 20).setInteractive({ useHandCursor: true });
        t.on('pointerover', () => {
            s.tweens.add({ targets: t, scale: s0 * 1.15, duration: 110 });
            if (t instanceof Phaser.GameObjects.Image) t.setTint(0xa04020);
            else t.setColor('#9a2a1a');
        });
        t.on('pointerout', () => {
            s.tweens.add({ targets: t, scale: s0, duration: 110 });
            if (t instanceof Phaser.GameObjects.Image) t.clearTint();
            else t.setColor('#5a1e0a');
        });
        t.on('pointerup', go);
        return keep(t);
    };
    const footY = by - bh / 2 + bh * (LAND ? 0.862 : 0.915);
    const prev = handArrow(
        bx - bw / 2 + bw * (LAND ? 0.072 : 0.1),
        footY,
        L('← page précédente', '← previous page'),
        0,
        () => go(step(-1)),
    );
    const nxt = handArrow(bx - bw / 2 + bw * (LAND ? 0.928 : 0.9), footY, L('page suivante →', 'next page →'), 1, () =>
        go(step(1)),
    );
    // téléphone : où l'on en est, à l'encre entre les deux flèches
    const where =
        !LAND && o.where ? keep(text(s, W / 2, footY, '', 30, INK2, { strokeThickness: 0 }).setDepth(d + 20)) : null;
    const refresh = () => {
        prev.setVisible(step(-1) >= 0);
        nxt.setVisible(step(1) < N);
        markTabs();
        if (where && o.where) {
            where.setText(o.where(spread(cur)));
            fit(where, bw * 0.45, 44, 30, 14);
        }
    };

    let [left, right] = build(cur),
        busy = false;
    /** Prévient l'appelant de la page désormais visible (voir BookOpts.onShow). */
    const shown = () => o.onShow?.(spread(cur), LAND ? 'both' : cur % 2 ? 'right' : 'left');
    s.time.delayedCall(0, shown); // après le retour d'openBook : l'appelant a fini de se préparer
    if (o.voice) voiceToggle();

    /** Icône du conteur en haut à droite de la page (barrée quand la voix est coupée) ; rendue, la voix reprend la page. */
    function voiceToggle() {
        if (!s.textures.exists('son_encre')) return;
        // paysage : coin haut droit de la page de droite, au-dessus du titre ; téléphone : à cheval sur le coin haut
        // droit du contenu (page agrandie autour de son centre). Toujours sur un rond couleur papier, qui la garde
        // lisible quand une illustration passe dessous
        const size = LAND ? 60 : 64;
        const right = LAND ? B.x + B.w : pcx + (B.w * ZOOM) / 2,
            top = LAND ? B.y : pcy - (B.h * ZOOM) / 2,
            x = right + size * (LAND ? -0.4 : -0.15),
            y = top + size * (LAND ? 0.1 : 0.1);
        keep(s.add.circle(x, y, size * 0.66, 0xfbe0ac).setDepth(d + 3));
        const icon = keep(
            s.add
                .image(x, y, narratorOn() ? 'son_encre' : 'son_encre_coupe')
                .setDisplaySize(size, size)
                .setDepth(d + 3)
                .setInteractive({ useHandCursor: true }),
        );
        icon.on('pointerup', () => {
            const on = toggleNarrator();
            icon.setTexture(on ? 'son_encre' : 'son_encre_coupe').setDisplaySize(size, size);
            sfx('click');
            if (on) shown();
        });
    }
    // --- la page qui tourne : le recto porte l'ancienne page, le verso la nouvelle ---
    const PX = [0.5, 0.935],
        PY = [0.05, 0.895]; // feuille de droite dans art/ui/livre_ouvert (la gauche en est le miroir)
    const snap = (x0: number, y0: number, w: number, h: number, bg: string, objs: GO[]) => {
        const key = `feuille_${Math.random().toString(36).slice(2)}`;
        const dt = s.textures.addDynamicTexture(key, Math.ceil(w), Math.ceil(h));
        if (!dt) return null;
        if (s.textures.exists(bg)) {
            const im = s.make
                .image({ x: 0, y: 0, key: bg } as Phaser.Types.GameObjects.Sprite.SpriteConfig, false)
                .setOrigin(0, 0)
                .setDisplaySize(bw, bh);
            dt.draw(im, bx - bw / 2 - x0, by - bh / 2 - y0);
            s.time.delayedCall(50, () => im.destroy()); // le dessin est différé : on garde l'image jusqu'au rendu
        } else dt.fill(0xeadfc2);
        // capture (transform local) et non draw : draw ajoute une seconde fois la position d'un conteneur déjà affiché
        // (téléphone : pages zoomées décalées vers le haut à gauche pendant qu'elles tournent)
        for (const g of objs) {
            const c = g as Phaser.GameObjects.Container;
            dt.capture(g, { x: (c.x ?? 0) - x0, y: (c.y ?? 0) - y0, transform: 'local' });
        }
        dt.render();
        return key;
    };
    /** Feuille 3D pivotant autour de x = hinge. front : recto (dos à gauche) ; back : verso (dos à droite).
     *  dir : sens du mouvement (1 : de droite à gauche), pour le retard du bord libre. */
    const sheet3d = (
        hinge: number,
        y0: number,
        pw: number,
        ph: number,
        front: string | null,
        back: string | null,
        dir: 1 | -1,
        fade: boolean,
    ) => {
        const NX = 18,
            NY = 4,
            D = bw * (LAND ? 2.2 : 8),
            cy = y0 + ph / 2;
        const mk = (key: string | null, verso: boolean) => {
            const verts: number[] = [],
                idx: number[] = [];
            for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) verts.push(0, 0, i / NX, j / NY);
            for (let j = 0; j < NY; j++)
                for (let i = 0; i < NX; i++) {
                    const a = j * (NX + 1) + i,
                        b = a + 1,
                        c = a + NX + 1,
                        e = c + 1;
                    idx.push(a, b, c, 0, b, e, c, 0);
                }
            const m = key ? s.add.mesh2d(hinge, cy, key, verts, idx, true).setDepth(d + 30) : null;
            m?.buildOrderedIndices(1, true);
            return { m, verts, verso };
        };
        const faces = [mk(front, false), mk(back, true)];
        const shade = s.add.graphics().setDepth(d + 29);
        const pos = new Array<{ x: number; z: number }>(NX + 1);
        const place = (th: number) => {
            // la feuille ploie un peu : le bord libre suit le dos avec du retard
            const sn = Math.sin(th);
            pos[0] = { x: 0, z: 0 };
            for (let i = 1; i <= NX; i++) {
                const u = (i - 0.5) / NX,
                    a = Phaser.Math.Clamp(th - dir * 0.45 * u * sn, 0, Math.PI),
                    p = pos[i - 1];
                pos[i] = { x: p.x + (pw / NX) * Math.cos(a), z: p.z - (pw / NX) * Math.sin(a) };
            }
            const recto = th < Math.PI / 2;
            for (const fc of faces) {
                if (!fc.m) continue;
                fc.m.setVisible(fc.verso !== recto);
                for (let n = 0; n < fc.verts.length; n += 4) {
                    const u = fc.verts[n + 2],
                        col = Math.round((fc.verso ? 1 - u : u) * NX),
                        p = pos[col];
                    const f = D / (D + p.z),
                        py = (fc.verts[n + 3] - 0.5) * ph;
                    fc.verts[n] = p.x * f;
                    fc.verts[n + 1] = py * f;
                }
                // lumière : la feuille s'assombrit quand elle se dresse face au lecteur
                const c = Math.round(255 * (1 - 0.35 * sn));
                (fc.m as unknown as { tint: number }).tint = Phaser.Display.Color.GetColor(c, c, Math.round(c * 0.96));
                if (fade)
                    fc.m.setAlpha(th > 0.25 * Math.PI ? Math.max(0, 1 - (th - 0.25 * Math.PI) / (0.25 * Math.PI)) : 1);
            }
            // ombre portée sur la page en dessous
            const tip = pos[NX].x;
            shade.clear().fillStyle(0x000000, 0.22 * sn);
            if (tip > 0) shade.fillRect(hinge, y0, Math.min(pw, tip * 1.15 + 20), ph);
            else if (!fade)
                shade.fillRect(hinge + Math.max(-pw, tip * 1.15 - 20), y0, Math.min(pw, -tip * 1.15 + 20), ph);
        };
        const free = () => {
            for (const fc of faces) fc.m?.destroy();
            shade.destroy();
            for (const k of [front, back]) if (k) s.textures.remove(k);
        };
        return { place, free };
    };
    /** Commence à tourner vers la double page k ; set(p) règle l'avancée (0 → 1), settle(true) la fait retomber de
     *  l'autre côté, settle(false) la ramène. */
    const begin = (k: number) => {
        if (busy || blocked() || k === cur || !canGo(k)) return null;
        busy = true;
        sfx('page');
        const fwd = k > cur,
            [nl, nr] = build(k);
        let sh: ReturnType<typeof sheet3d>, hidden: Phaser.GameObjects.Container[];
        if (LAND) {
            const pw = (PX[1] - PX[0]) * bw,
                ph = (PY[1] - PY[0]) * bh,
                y0 = by - bh / 2 + PY[0] * bh;
            const rect = snap(spineX, y0, pw, ph, 'livre_ouvert', [fwd ? right : nr]);
            const verso = snap(spineX - pw, y0, pw, ph, 'livre_ouvert', [fwd ? nl : left]);
            hidden = fwd ? [right, nl] : [left, nr];
            sh = sheet3d(spineX, y0, pw, ph, rect, verso, fwd ? 1 : -1, false);
        } else {
            // téléphone : en avant, la feuille se soulève par la gauche et part ; en arrière, la précédente revient dessus
            const rect = snap(bx - bw / 2, by - bh / 2, bw, bh, 'livre_page', fwd ? [left, right] : [nl, nr]);
            const verso = snap(bx - bw / 2, by - bh / 2, bw, bh, 'livre_page', []);
            hidden = fwd ? [left, right] : [nl, nr];
            sh = sheet3d(spineX, by - bh / 2, bw, bh, rect, verso, fwd ? 1 : -1, true);
        }
        // téléphone : la feuille se replie jusqu'au dos en s'effaçant, sans jamais sortir de la page (ni de l'écran)
        const th = (p: number) => (fwd ? p : 1 - p) * (LAND ? Math.PI : Math.PI / 2);
        hidden.forEach((h) => h.setVisible(false));
        const st = { p: 0 };
        sh.place(th(0));
        return {
            fwd,
            set: (p: number) => {
                st.p = Phaser.Math.Clamp(p, 0, 1);
                sh.place(th(st.p));
            },
            settle: (commit: boolean) => {
                const to = commit ? 1 : 0,
                    ms = (LAND ? 700 : 520) * Math.max(0.25, Math.abs(to - st.p));
                s.tweens.add({
                    targets: st,
                    p: to,
                    duration: ms,
                    ease: st.p === 0 ? 'Sine.inOut' : 'Sine.out',
                    onUpdate: () => sh.place(th(st.p)),
                    onComplete: () => {
                        sh.free();
                        if (commit) {
                            left.destroy();
                            right.destroy();
                            nl.setVisible(true);
                            nr.setVisible(true);
                            left = nl;
                            right = nr;
                            cur = k;
                            refresh();
                            shown();
                        } else {
                            nl.destroy();
                            nr.destroy();
                            [left, right].forEach((c) => c.setVisible(true));
                        }
                        busy = false;
                    },
                });
            },
        };
    };
    const go = (v: number) => {
        begin(v)?.settle(true);
    };
    /** ouvre la double page k (au téléphone : sa page de gauche) */
    function turnTo(k: number) {
        go(first(k));
    }
    refresh();

    // --- clavier et doigt : la feuille suit le geste ; lâchée après le milieu (ou d'un geste vif) elle tombe de l'autre
    // côté, sinon elle revient. Son bord suit le doigt : verticale quand le doigt passe au dos, à plat de l'autre côté
    // quand il atteint le point symétrique de celui où on l'a saisie (téléphone, en arrière : simple glissé) ---
    const onRight = () => go(step(1)),
        onLeft = () => go(step(-1));
    s.input.keyboard?.on('keydown-RIGHT', onRight);
    s.input.keyboard?.on('keydown-LEFT', onLeft);
    type Drag = { x0: number; y0: number; lx: number; lt: number; v: number; p: number; t: ReturnType<typeof begin> };
    let drag: Drag | null = null;
    const span = LAND ? (PX[1] - PX[0]) * bw * 1.6 : bw * 0.9;
    const onDown = (p: Phaser.Input.Pointer) => {
        if (busy || blocked() || Math.abs(p.worldX - bx) > bw / 2 || Math.abs(p.worldY - by) > bh / 2) return;
        drag = { x0: p.worldX, y0: p.worldY, lx: p.worldX, lt: p.time, v: 0, p: 0, t: null };
    };
    const onMove = (p: Phaser.Input.Pointer) => {
        if (!drag || !p.isDown) return;
        const dx = p.worldX - drag.x0,
            dy = p.worldY - drag.y0;
        if (!drag.t) {
            if (Math.abs(dx) < 24 || Math.abs(dx) < Math.abs(dy)) return;
            drag.t = begin(step(dx < 0 ? 1 : -1));
            if (!drag.t) {
                drag = null;
                return;
            }
        }
        const dt = Math.max(1, p.time - drag.lt);
        drag.v = (p.worldX - drag.lx) / dt;
        drag.lx = p.worldX;
        drag.lt = p.time;
        if (LAND) {
            const lim = (LAND ? (PX[1] - PX[0]) * bw : bw) * 0.25;
            let d0 = drag.x0 - spineX;
            if (Math.abs(d0) < lim) d0 = (d0 < 0 ? -1 : 1) * lim;
            drag.p = Math.acos(Phaser.Math.Clamp((p.worldX - spineX) / d0, -1, 1)) / Math.PI;
        } else drag.p = (Math.abs(dx) - 24) / span;
        drag.t.set(drag.p);
    };
    const release = () => {
        if (!drag) return;
        const dr = drag;
        drag = null;
        if (!dr.t) return;
        const flick = (dr.t.fwd ? -dr.v : dr.v) > 0.6; // px/ms dans le sens du geste
        dr.t.settle(dr.p > 0.5 || (flick && dr.p > 0.05));
    };
    s.input.on('pointerdown', onDown);
    s.input.on('pointermove', onMove);
    s.input.on('pointerup', release);
    s.input.on('pointerupoutside', release);
    const off = () => {
        s.input.keyboard?.off('keydown-RIGHT', onRight);
        s.input.keyboard?.off('keydown-LEFT', onLeft);
        s.input.off('pointerdown', onDown);
        s.input.off('pointermove', onMove);
        s.input.off('pointerup', release);
        s.input.off('pointerupoutside', release);
    };
    s.events.once('shutdown', off);

    return {
        turnTo,
        cur: () => spread(cur),
        rect: { x: bx, y: by, w: bw, h: bh },
        /** tous les objets du livre (pour un fondu d'ouverture ou de fermeture) */
        objects: () => [...own, left, right] as GO[],
        destroy: () => {
            off();
            s.events.off('shutdown', off);
            [...own, left, right].forEach((g) => g.destroy());
        },
    };
}
