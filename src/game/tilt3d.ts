// Objet plat en 3D, avec une épaisseur : un recto et un verso (conteneurs Phaser ordinaires) rendus chaque image dans
// une texture, posés sur un maillage incliné en perspective. Derrière, une tranche faite de couches à la silhouette de
// l'objet (bord arrondi, dégradé métallique) : vu par la tranche, il a l'épaisseur d'un vrai paquet. On le fait pivoter
// au doigt dans tous les sens ; il garde son élan et se pose sur une face. Sert partout où un objet est montré en 3D :
// paquets de la boutique, cartes qui en sortent, cartes en grand (CardView.enableTilt, card.ts).

import Phaser from 'phaser';
import { RES } from './ui.ts';

/** Finesse du maillage (N × N carreaux) : assez pour une perspective sans cassure. */
const N = 12;

/** Inclinaison maximale au doigt (radians, ≈ 30°). */
export const MAX_TILT = 0.55;

/**
 * Tranche : écart maximal entre deux couches (pixels à l'écran, pour qu'elles se touchent : pas de rayures), bornes du
 * nombre de couches, nombre de teintes cuites (partagées entre les couches) et résolution de leurs textures (fraction
 * de celle de l'écran : la tranche est fine, floue ne se voit pas).
 */
const EDGE_GAP = 1.2,
    EDGE_MIN = 8,
    EDGE_MAX = 48,
    EDGE_SHADES = 6,
    EDGE_RES = 0.5;

/** Options de l'épaisseur. */
export interface Thickness {
    /** Image dont la silhouette (pixels opaques) donne la forme de la tranche, centrée et à la taille de l'objet. */
    silhouette: Phaser.GameObjects.Image;
    /** Épaisseur (unités du jeu). */
    depth: number;
    /**
     * Part de l'épaisseur selon la hauteur (0 = haut de la zone, 1 = bas ; résultat 0 → 1). Absent : partout la même.
     * Un sachet est bombé au milieu et plat à ses soudures : la tranche s'y amincit, centrée, et les faces suivent.
     */
    profile?: (v: number) => number;
    /**
     * Couleurs de la tranche, du bord avant au milieu (reprises en miroir jusqu'au bord arrière) : bord arrondi.
     * Absentes : la tranche garde les couleurs de l'image `silhouette`, ombrées en arrondi (sombres aux bords,
     * claires au milieu).
     */
    colors?: number[];
}

/** Une couche de tranche : son maillage, sa texture et sa profondeur dans l'objet. */
interface Layer {
    mesh: Phaser.GameObjects.Mesh2D;
    verts: number[];
    key: string;
    z: number;
}

/** Sommets et triangles d'un maillage N × N couvrant toute sa texture. */
function grid(): { verts: number[]; idx: number[] } {
    const verts: number[] = [],
        idx: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) verts.push(0, 0, i / N, j / N);
    for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
            const a = j * (N + 1) + i,
                b = a + 1,
                c = a + N + 1,
                d = c + 1;
            idx.push(a, b, c, 0, b, d, c, 0);
        }
    return { verts, idx };
}

/**
 * Silhouette d'un objet en rectangle arrondi (une carte…), pour sa tranche : image blanche créée une fois par taille.
 * @param w  largeur
 * @param h  hauteur
 * @param r  rayon des coins
 */
export function roundedSilhouette(scene: Phaser.Scene, w: number, h: number, r: number) {
    const key = `silhouette_${Math.round(w)}_${Math.round(h)}_${Math.round(r)}`;
    if (!scene.textures.exists(key)) {
        const g = scene.make.graphics({}, false);
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(0, 0, w, h, r);
        g.generateTexture(key, Math.ceil(w), Math.ceil(h));
        g.destroy();
    }
    return scene.add.image(0, 0, key);
}

/** Mélange de deux couleurs (t = 0 : a, t = 1 : b). */
function mix(a: number, b: number, t: number) {
    const ca = Phaser.Display.Color.ValueToColor(a),
        cb = Phaser.Display.Color.ValueToColor(b);
    return Phaser.Display.Color.GetColor(
        Math.round(ca.red + (cb.red - ca.red) * t),
        Math.round(ca.green + (cb.green - ca.green) * t),
        Math.round(ca.blue + (cb.blue - ca.blue) * t),
    );
}

export class Tilt3D {
    /** Inclinaison actuelle : autour de X (haut / bas) et de Y (gauche / droite), en radians. */
    ax = 0;
    ay = 0;
    /** Inclinaison visée : l'objet y glisse en douceur (voir `ease`). */
    tx = 0;
    ty = 0;
    /**
     * Rotation libre autour de Y (radians), avec de l'inertie : tenu, l'objet tourne sous le doigt ; lâché, il garde la
     * vitesse de la main (`spinVel`, rad/s), ralentit par frottement, puis se pose sur la face la plus proche (k × π).
     */
    spin = 0;
    spinVel = 0;
    /** Tenu au doigt : la rotation suit `grab()`, plus d'inertie ni de pose. */
    private held = false;
    private lastSpin = 0;
    /** Temps de réponse (ms) : petit = suit vite le doigt, grand = dérive lente. */
    ease = 160;
    /**
     * Haut de la tranche (fraction de la hauteur) : 0, elle fait tout le tour ; plus grand, elle commence plus bas
     * (paquet dont on déchire le haut : la bande arrachée n'a plus d'épaisseur).
     */
    edgeTop = 0;
    /** Décalage vertical (flottement) et échelle. */
    bob = 0;
    /** Opacité du halo (setHalo), animable : le halo respire. */
    haloAlpha = 1;
    /** Halo lumineux posé dans le plan de l'objet (il s'incline avec lui), et sa taille. */
    private halo: { mesh: Phaser.GameObjects.Mesh2D; verts: number[]; w: number; h: number } | null = null;
    /** Rotation dans le plan de l'écran (radians), comme l'angle d'une image : faces et tranche tournent ensemble. */
    roll = 0;
    scale = 1;
    readonly mesh: Phaser.GameObjects.Mesh2D;
    private readonly key: string;
    private readonly dt: Phaser.Textures.DynamicTexture;
    private readonly verts: number[];
    private readonly layers: Layer[] = [];
    private readonly T: number;
    private readonly profile: (v: number) => number;
    private baseDepth: number;
    private readonly tick: (t: number, delta: number) => void;

    /**
     * @param scene  scène
     * @param x      centre
     * @param y      centre
     * @param w      largeur du contenu (unités du jeu)
     * @param h      hauteur du contenu
     * @param front  recto, centré sur (0, 0) ; il n'est pas affiché tel quel, seulement rendu dans la texture
     * @param back   verso (même taille), dessiné à l'endroit quand l'objet est retourné
     * @param depth  profondeur d'affichage
     * @param thick  épaisseur (tranche à la silhouette de l'objet) ; absente : objet sans épaisseur
     */
    constructor(
        readonly scene: Phaser.Scene,
        public x: number,
        public y: number,
        readonly w: number,
        readonly h: number,
        readonly front: Phaser.GameObjects.Container,
        readonly back: Phaser.GameObjects.Container,
        depth: number,
        thick?: Thickness,
    ) {
        front.setVisible(false);
        back.setVisible(false);
        this.baseDepth = depth;
        this.T = thick?.depth ?? 0;
        this.profile = thick?.profile ?? (() => 1);
        this.key = `t3d_${Math.random().toString(36).slice(2)}`;
        this.dt = scene.textures.addDynamicTexture(this.key, Math.ceil(w * RES), Math.ceil(h * RES))!;
        const g = grid();
        this.verts = g.verts;
        this.mesh = scene.add.mesh2d(x, y, this.key, this.verts, g.idx, true).setDepth(depth);
        this.mesh.buildOrderedIndices(1, true);
        if (thick) this.buildEdge(thick);
        this.tick = (_t, delta) => this.update(delta);
        scene.events.on('update', this.tick);
        this.update(1000);
    }

    /**
     * Tranche : des couches à la silhouette de l'objet, chacune cuite une fois dans sa couleur (les maillages ne se
     * teintent pas), réparties sur l'épaisseur. Couleurs : sombres aux bords, claires au milieu (bord arrondi éclairé).
     */
    private buildEdge(t: Thickness) {
        // sans couleurs imposées : les couleurs de l'image, assombries vers les bords (gris multiplié)
        const colors = t.colors ?? [0x6c6c6c, 0xa8a8a8, 0xe4e4e4, 0xffffff];
        const own = !t.colors;
        const shades = this.bakeShades(t.silhouette, colors, own);
        // assez de couches pour qu'elles se touchent à l'écran, chacune avec la teinte cuite la plus proche
        const n = Phaser.Math.Clamp(Math.ceil((this.T * RES) / EDGE_GAP), EDGE_MIN, EDGE_MAX);
        for (let l = 0; l < n; l++) {
            // position dans l'épaisseur, de −T/2 (avant) à +T/2 (arrière) ; teinte : en miroir autour du milieu
            const u = l / (n - 1),
                z = (u - 0.5) * this.T,
                m = 1 - Math.abs(u - 0.5) * 2; // 0 aux bords, 1 au milieu
            const key = shades[Math.round(m * (EDGE_SHADES - 1))];
            const g = grid();
            const mesh = this.scene.add.mesh2d(this.x, this.y, key, g.verts, g.idx, true).setDepth(this.baseDepth - 1);
            mesh.buildOrderedIndices(1, true);
            this.layers.push({ mesh, verts: g.verts, key, z });
        }
    }

    /**
     * Cuit la silhouette dans EDGE_SHADES teintes, du bord (sombre) au milieu (clair) de la tranche.
     * @returns  les clés des textures, du bord au milieu
     */
    private bakeShades(img: Phaser.GameObjects.Image, colors: number[], own: boolean) {
        const R = RES * EDGE_RES;
        const keys: string[] = [];
        for (let k = 0; k < EDGE_SHADES; k++) {
            const pos = (k / (EDGE_SHADES - 1)) * (colors.length - 1),
                i = Math.min(colors.length - 2, Math.floor(pos));
            const key = `${this.key}_e${k}`;
            const dt = this.scene.textures.addDynamicTexture(key, Math.ceil(this.w * R), Math.ceil(this.h * R))!;
            const sx = img.scaleX,
                sy = img.scaleY;
            img.setVisible(true)
                .setScale(sx * R, sy * R)
                .setTint(mix(colors[i], colors[i + 1], pos - i))
                .setTintMode(own ? Phaser.TintModes.MULTIPLY : Phaser.TintModes.FILL);
            dt.draw(img, (this.w * R) / 2, (this.h * R) / 2);
            dt.render();
            img.setScale(sx, sy).clearTint().setVisible(false);
            keys.push(key);
        }
        return keys;
    }

    /** Vrai quand le verso est tourné vers nous. */
    get showingBack() {
        return Math.cos(this.ay + this.spin) < 0;
    }

    /** Retourne l'objet d'une pichenette (dans le sens voulu : +1 vers la droite, −1 vers la gauche). */
    flip(dir: 1 | -1 = 1) {
        this.spinVel += dir * 9;
    }

    /** Le doigt prend l'objet : la rotation suivra `turnTo()` jusqu'à `release()`. */
    grab() {
        this.held = true;
        this.spinVel = 0;
        this.lastSpin = this.spin;
    }

    /** Rotation imposée par le doigt pendant qu'il tient l'objet (sa vitesse est mesurée pour l'élan du lâcher). */
    turnTo(spin: number) {
        this.spin = spin;
    }

    /** Le doigt lâche : l'objet garde l'élan de la main. */
    release() {
        this.held = false;
    }

    /** Point de départ du geste de rotation en cours (voir dragStart). */
    private dragFrom = { x: 0, y: 0, spin: 0 };

    /**
     * Début d'un geste de rotation au doigt : l'objet est tenu, il suivra dragTo() puis gardera son élan au lâcher.
     */
    dragStart(x: number, y: number) {
        this.dragFrom = { x, y, spin: this.spin };
        this.ease = 60;
        this.grab();
    }

    /**
     * Geste en cours : la face suit le doigt comme si on la poussait. De gauche à droite, rotation libre (un demi-tour
     * pour la largeur de l'objet, glisser à droite éloigne le bord droit) ; de haut en bas, inclinaison bornée.
     */
    dragTo(x: number, y: number) {
        const dx = x - this.dragFrom.x;
        const dy = y - this.dragFrom.y;
        const size = Math.min(this.w, this.h);
        this.turnTo(this.dragFrom.spin - (dx / (size * 0.6)) * Math.PI * 0.5);
        this.tx = Phaser.Math.Clamp(dy / (size * 0.7), -1, 1) * MAX_TILT;
    }

    /** Fin du geste : l'objet garde l'élan de la main, puis se pose sur une face. */
    dragEnd() {
        this.release();
        this.ease = 160;
    }

    /**
     * Retourne l'objet d'un demi-tour, guidé (sans élan à l'arrivée).
     * @param dir  sens : +1 ou −1
     * @param ms   durée
     */
    flipOver(dir: 1 | -1 = 1, ms = 420): Promise<void> {
        const from = this.spin;
        // face suivante dans le sens demandé (depuis une position quelconque, même entre deux faces)
        const to = Math.round((from + dir * Math.PI) / Math.PI) * Math.PI;
        this.grab();
        return new Promise((resolve) => {
            this.scene.tweens.addCounter({
                from,
                to,
                duration: ms,
                ease: 'Cubic.inOut',
                onUpdate: (tw) => this.turnTo(tw.getValue() ?? to),
                onComplete: () => {
                    this.release();
                    this.spinVel = 0;
                    resolve();
                },
            });
        });
    }

    /** Vrai tant que l'objet tourne encore sur sa lancée ou n'est pas posé sur une face. */
    get spinning() {
        return Math.abs(this.spinVel) > 0.05 || Math.abs(this.spin - this.rest()) > 0.01;
    }

    /** Face où l'objet se pose : le multiple de π le plus proche. */
    private rest() {
        return Math.round(this.spin / Math.PI) * Math.PI;
    }

    /** Rotation de l'image : tenue (vitesse mesurée), lancée (frottement), puis posée (ressort amorti). */
    private stepSpin(delta: number) {
        const dt = Math.min(0.05, delta / 1000);
        if (this.held) {
            // vitesse du doigt, lissée : c'est l'élan donné au lâcher
            const v = (this.spin - this.lastSpin) / Math.max(dt, 0.001);
            this.spinVel += (v - this.spinVel) * 0.5;
            this.lastSpin = this.spin;
            return;
        }
        this.spin += this.spinVel * dt;
        this.spinVel *= Math.exp(-dt * 1.6); // frottement : une bonne pichenette fait plusieurs tours
        // assez lent : un ressort amorti le ramène sur la face la plus proche (léger rebond, comme un objet qui se pose)
        if (Math.abs(this.spinVel) < 4) this.spinVel += ((this.rest() - this.spin) * 60 - this.spinVel * 9) * dt;
    }

    /** Profondeur d'affichage de tout l'objet (faces et tranche, qui se place juste dessous à chaque image). */
    setDepth(depth: number) {
        this.baseDepth = depth;
        this.mesh.setDepth(depth);
        return this;
    }

    /** Opacité de tout l'objet (faces et tranche). */
    setAlpha(a: number) {
        this.mesh.setAlpha(a);
        this.layers.forEach((l) => l.mesh.setAlpha(a));
        return this;
    }

    /**
     * Point de l'objet (centre = 0, z = profondeur dans l'objet) projeté à l'écran avec l'inclinaison actuelle.
     */
    project(px: number, py: number, pz = 0) {
        const ry = this.ay + this.spin,
            D = this.w * 3.2;
        const x1 = px * Math.cos(ry) + pz * Math.sin(ry),
            z1 = -px * Math.sin(ry) + pz * Math.cos(ry);
        const y2 = py * Math.cos(this.ax) - z1 * Math.sin(this.ax),
            z2 = py * Math.sin(this.ax) + z1 * Math.cos(this.ax);
        const f = D / (D + z2),
            qx = x1 * f * this.scale,
            qy = y2 * f * this.scale,
            c = Math.cos(this.roll),
            sn = Math.sin(this.roll);
        return { x: this.x + qx * c - qy * sn, y: this.y + this.bob + qx * sn + qy * c, z: z2 };
    }

    /**
     * Projette les sommets d'un maillage posé à la profondeur z de l'objet (coordonnées relatives à son centre).
     * @param top  les rangées au-dessus de cette hauteur (fraction) sont ramenées sur elle
     */
    private place(verts: number[], z: number, top = 0, w = this.w, h = this.h, thick = true) {
        const ry = this.ay + this.spin,
            D = this.w * 3.2,
            cy = Math.cos(ry),
            sy = Math.sin(ry),
            cx = Math.cos(this.ax),
            sx = Math.sin(this.ax);
        for (let n = 0; n < verts.length; n += 4) {
            const v = Math.max(top, verts[n + 3]);
            const px = (verts[n + 2] - 0.5) * w,
                py = (v - 0.5) * h,
                pz = thick ? z * this.profile(v) : z; // épaisseur locale : bombé au milieu, plat aux soudures
            const x1 = px * cy + pz * sy,
                z1 = -px * sy + pz * cy;
            const y2 = py * cx - z1 * sx,
                z2 = py * sx + z1 * cx;
            const f = D / (D + z2);
            verts[n] = x1 * f;
            verts[n + 1] = y2 * f;
        }
    }

    /** Une image : l'inclinaison rejoint sa cible, la face visible est rendue, faces et tranche sont projetées. */
    private update(delta: number) {
        if (!this.mesh.active) return;
        const k = Math.min(1, delta / this.ease);
        this.ax += (this.tx - this.ax) * k;
        this.ay += (this.ty - this.ay) * k;
        this.stepSpin(delta);
        const back = this.showingBack;
        // face visible, rendue à la résolution de l'écran ; le verso est dessiné en miroir (la rotation le remet à l'endroit)
        const face = back ? this.back : this.front;
        face.setVisible(true).setScale(back ? -RES : RES, RES);
        this.dt.clear();
        this.dt.draw(face, (this.w * RES) / 2, (this.h * RES) / 2);
        this.dt.render();
        face.setVisible(false).setScale(1);
        // la face visible est celle qui nous regarde : avant (z = −T/2) ou arrière (z = +T/2)
        this.place(this.verts, back ? this.T / 2 : -this.T / 2);
        const y = this.y + this.bob;
        this.mesh.setPosition(this.x, y).setScale(this.scale).setRotation(this.roll);
        if (this.halo) {
            const hl = this.halo;
            this.place(hl.verts, 0, 0, hl.w, hl.h, false);
            hl.mesh
                .setPosition(this.x, y)
                .setScale(this.scale)
                .setRotation(this.roll)
                .setDepth(this.baseDepth - 1)
                .setAlpha(this.haloAlpha * this.mesh.alpha);
        }
        // tranche : chaque couche à sa profondeur, la plus proche de nous dessinée en dernier (juste sous la face)
        const ry = this.ay + this.spin,
            towardUs = Math.cos(ry) * Math.cos(this.ax); // > 0 : z négatif = côté visible
        for (const l of this.layers) {
            this.place(l.verts, l.z, this.edgeTop);
            const near = towardUs >= 0 ? -l.z : l.z; // plus grand = plus proche
            l.mesh
                .setPosition(this.x, y)
                .setScale(this.scale)
                .setRotation(this.roll)
                .setDepth(this.baseDepth - 0.5 + (near / Math.max(1, this.T)) * 0.4);
        }
    }

    /**
     * Halo lumineux autour de l'objet, posé dans son plan : il penche et tourne avec lui (une image plate derrière
     * resterait droite pendant que la carte s'incline). Teinte cuite une fois (les maillages ne se teintent pas).
     * @param tex    image du halo (blanche, floue)
     * @param color  teinte
     * @param w      largeur du halo à l'écran (échelle 1)
     * @param h      hauteur
     */
    setHalo(tex: string, color: number, w: number, h: number) {
        this.clearHalo();
        const R = RES * EDGE_RES,
            key = `${this.key}_halo`;
        const dt = this.scene.textures.addDynamicTexture(key, Math.ceil(w * R), Math.ceil(h * R))!;
        const img = this.scene.make
            .image({}, false)
            .setTexture(tex)
            .setDisplaySize(w * R, h * R)
            .setTint(color);
        dt.draw(img, (w * R) / 2, (h * R) / 2);
        dt.render();
        img.destroy();
        const g = grid();
        const mesh = this.scene.add
            .mesh2d(this.x, this.y, key, g.verts, g.idx, true)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(this.baseDepth - 1);
        mesh.buildOrderedIndices(1, true);
        this.halo = { mesh, verts: g.verts, w, h };
        return this;
    }

    /** Éteint le halo. */
    clearHalo() {
        if (!this.halo) return;
        this.halo.mesh.destroy();
        this.scene.textures.remove(`${this.key}_halo`);
        this.halo = null;
    }

    /**
     * Détruit le rendu 3D.
     * @param keepContent  vrai : recto et verso appartiennent à un autre objet (une carte), on les laisse intacts
     */
    destroy(keepContent = false) {
        this.scene.events.off('update', this.tick);
        this.mesh.destroy();
        if (!keepContent) {
            this.front.destroy();
            this.back.destroy();
        }
        this.scene.textures.remove(this.key);
        this.layers.forEach((l) => l.mesh.destroy());
        this.clearHalo();
        for (let k = 0; k < EDGE_SHADES; k++) this.scene.textures.remove(`${this.key}_e${k}`);
    }
}
