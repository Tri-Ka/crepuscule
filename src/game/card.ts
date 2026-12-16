// Carte dessinée : illustration recadrée dans la fenêtre du cadre, cadre, gemme de coût, nom, texte, badges ATQ/PV,
// icônes de mots-clés, lueur d'état, verso (dos de carte) pour les retournements.
import { sfx } from './audio.ts';
import * as Phaser from 'phaser';
import { RANGED_TAGS } from '../engine.ts';
import { needArt } from './art-loader.ts';
import { CARD_BY_ID } from '../cards/index.ts';
import { artCrop, cropRect } from '../cards/overrides.ts';
import { RARITY_GEM } from '../cards/rarity.ts';
import { FULL_ART, FULL_GOLD, FULL_PRISM } from '../cards/legendes.ts';
import { FACTION } from '../factions.ts';
import type { Card, Effect, Faction } from '../types.ts';
import { FRAMES } from '../web/frames.ts';
import { frameLayoutState, frameLayoutVersion, PLATE_NAME } from '../frame-data.ts';
import { FRAME_INSET, frameScale } from './frame-inset.ts';
import { bakedImage, bakedTex, type BakeDraw } from './baked.ts';
export { frameScale };

// bandeau de nom des cadres de plateau : mesures du code, réglables dans l'admin (src/frame-data.ts)
export { PLATE_NAME };
const plateName = (key: string) => {
    const b = PLATE_NAME[key];
    if (!b) return undefined;
    const [sx, sy] = frameScale(key),
        X = (p: number) => 50 + (p - 50) * sx,
        Y = (p: number) => 50 + (p - 50) * sy;
    // bords gauche / droit réglés dans l'admin (sinon : largeur habituelle, centrée)
    const sides = frameLayoutState()[key]?.name;
    return {
        top: Y(b[0]),
        bottom: Y(b[1]),
        ...(sides?.left !== undefined && sides.right !== undefined
            ? { left: X(sides.left), right: X(sides.right) }
            : {}),
    };
};

/**
 * Centre (décalage depuis le milieu de la carte) et largeur d'une bande réglée en largeur dans l'admin, en pixels ;
 * null quand la bande n'a pas de bords gauche / droit (le jeu garde alors sa largeur habituelle, centrée).
 *
 * @param band  bande en % de la carte
 * @param w     largeur de la carte
 */
const bandSpan = (band: { left?: number; right?: number } | undefined, w: number) =>
    band?.left !== undefined && band.right !== undefined
        ? { x: (w * ((band.left + band.right) / 2 - 50)) / 100, w: (w * (band.right - band.left)) / 100 }
        : null;
// mesures du cadre (fenêtre, encart, bandeau de nom ; en % du cadre) ramenées en % de la carte
const FR_CACHE: Record<string, (typeof FRAMES)[string]> = {};
let frCacheVersion = -1;
const FR = (key: string): (typeof FRAMES)[string] | undefined => {
    // réglages des cadres changés dans l'admin : mesures recalculées
    if (frCacheVersion !== frameLayoutVersion()) {
        for (const k of Object.keys(FR_CACHE)) delete FR_CACHE[k];
        frCacheVersion = frameLayoutVersion();
    }
    const f = FRAMES[key];
    if (!f || FR_CACHE[key]) return FR_CACHE[key] ?? f;
    const [sx, sy] = frameScale(key),
        X = (p: number) => 50 + (p - 50) * sx,
        Y = (p: number) => 50 + (p - 50) * sy;
    const v = (a: { top: number; bottom: number; left?: number; right?: number }) => ({
        top: Y(a.top),
        bottom: Y(a.bottom),
        ...(a.left !== undefined && a.right !== undefined ? { left: X(a.left), right: X(a.right) } : {}),
    });
    return (FR_CACHE[key] = {
        ...f,
        win: f.win && { left: X(f.win.left), top: Y(f.win.top), width: f.win.width * sx, height: f.win.height * sy },
        text: f.text && { ...v(f.text), ...(f.text.name ? { name: v(f.text.name) } : {}) },
    });
};
/** Médaillon de type (vue complète) : même place et même taille sur toutes les cartes (aucun cadre n'a de logement dessiné). */
const medSpot = (_key: string, w: number, h: number) => ({
    tx: -w / 2 + w * 0.31,
    ty: -h / 2 + h * 0.105,
    td: w * 0.13,
    R: 1.22,
});
/** Médaillon de type sur une carte du plateau : centré, à cheval sur le bord haut. */
const boardMedSpot = (w: number, h: number) => ({
    tx: 0,
    ty: -h / 2 + h * 0.03,
    td: w * 0.2,
    R: 1.22,
});
import { L } from '../i18n.ts';
import { effectText, playParts, textLines, type TextLine } from '../cards/helpers.ts';
import { BODY_STYLE, fitBox, FONT, H as GH, rawText, RES, TAP_SLOP, texOr, tween, W as GW } from './ui.ts';
import { roundedSilhouette, Tilt3D } from './tilt3d.ts';
import { measureText } from './text-perf.ts';

/**
 * Icône du type d'une carte, celle du médaillon doré : arc (tir), épée et hache (corps à corps) ou baguette (sort).
 * Seule source de ce choix : carte en grand, liste du deck…
 * @param c La carte.
 * @returns La clé de texture de l'icône.
 */
export function typeIconKey(c: Card): 'i_tir' | 'i_melee' | 'i_baguette' {
    if (c.kind === 'spell') return 'i_baguette';

    return c.tags.some((t) => RANGED_TAGS.includes(t)) ? 'i_tir' : 'i_melee';
}

export const RATIO = 4 / 3;

/**
 * Texture du fond opaque des cartes (rectangle arrondi sombre), dessinée une seule fois puis partagée.
 * Proportions : 90 % de la largeur et 94 % de la hauteur d'une carte, coins de 6 % de la largeur.
 */
/** Texture du halo d'état (anneaux dorés concentriques), dessinée une seule fois ; rayon de référence 100 px. */
function haloTex(scene: Phaser.Scene): string {
    const key = 'halo_etat';
    if (!scene.textures.exists(key)) {
        const r = 100,
            c = r * 1.05;
        const g = scene.make.graphics({}, false);
        for (const [k, a] of [
            [1.05, 0.22],
            [0.88, 0.35],
            [0.72, 0.55],
            [0.58, 0.8],
        ] as const)
            g.fillStyle(0xffc23a, a).fillCircle(c, c, r * k);
        g.lineStyle(r * 0.097, 0xfff4c8, 1).strokeCircle(c, c, r * 0.62); // trait : 3,5 % de la carte
        g.generateTexture(key, Math.ceil(c * 2), Math.ceil(c * 2));
        g.destroy();
    }
    return key;
}

function cardBackingTex(scene: Phaser.Scene): string {
    const key = 'fond_carte_opaque';
    if (!scene.textures.exists(key)) {
        const w = 300,
            bw = w * 0.9,
            bh = w * RATIO * 0.94;
        const g = scene.make.graphics({}, false);
        g.fillStyle(0x1a140f, 1).fillRoundedRect(0, 0, bw, bh, w * 0.06);
        g.generateTexture(key, Math.ceil(bw), Math.ceil(bh));
        g.destroy();
    }
    return key;
}
/** Largeur de carte de référence des textures cuites à la taille d'une carte (halo d'état) : assez grande pour rester
 *  nette sur une carte agrandie, l'image est ensuite mise à l'échelle de la carte. */
export const GLOW_REF = 360;

/**
 * Texture du halo d'état d'une carte (jouable, prête à attaquer…) : trois traits blancs superposés autour d'une
 * carte de largeur GLOW_REF, du plus large et pâle au plus fin et vif. Blanche pour être teintée à la demande.
 */
export function glowTex(scene: Phaser.Scene): string {
    const cw = GLOW_REF,
        ch = cw * RATIO,
        pad = cw * 0.08; // demi-épaisseur du trait le plus large (débord hors de la carte)
    return bakedTex(scene, 'halo_carte', cw + pad * 2, ch + pad * 2, (g, cx, cy) => {
        const r = cw * 0.07;
        for (const [k, a] of [
            [0.14, 0.22],
            [0.08, 0.45],
            [0.03, 0.95],
        ] as const)
            g.lineStyle(cw * k, 0xffffff, a).strokeRoundedRect(cx - cw / 2, cy - ch / 2, cw, ch, r);
    });
}

/** Cartes prismatiques : taille (largeur, hauteur, en multiples de la carte) et décalage vertical (fraction de la carte)
 *  de leur cadre de diamant, pour que ses bords tombent exactement là où tombent ceux du cadre d'or (mesuré sur
 *  art/ui/cadre_prisme_*.png : leurs marges transparentes sont plus larges). L'illustration couvre alors toute la carte. */
const PRISM_FIT: Record<string, [number, number, number]> = {
    h: [1.218, 1.292, -0.0166],
    o: [1.22, 1.273, -0.012],
    sq: [1.195, 1.202, -0.0134],
    el: [1.254, 1.166, 0.0055],
    na: [1.208, 1.191, -0.0145],
    de: [1.192, 1.171, 0.0067],
    fe: [1.192, 1.18, -0.0044],
    sa: [1.191, 1.182, -0.0115],
    pi: [1.19, 1.227, -0.0093],
    dr: [1.191, 1.208, 0.0004],
    '': [1.212, 1.212, -0.0038],
};

/** Textures de reflet (créées une fois) : bandes diagonales qui se répètent, défilées sur la carte. */
const PRISM_GAP = 2;
function ensureFoil(scene: Phaser.Scene) {
    if (scene.textures.exists('foil_leg')) return;
    for (const [key, stops] of [
        [
            'foil_leg',
            [
                'rgba(255,80,80,0)',
                'rgba(255,210,90,.9)',
                'rgba(120,255,160,.7)',
                'rgba(110,170,255,.8)',
                'rgba(220,120,255,.7)',
                'rgba(255,80,80,0)',
            ],
        ],
        ['foil_rare', ['rgba(120,170,255,0)', 'rgba(170,215,255,.85)', 'rgba(255,255,255,.9)', 'rgba(120,170,255,0)']],
        ['foil_glare', ['rgba(255,255,255,0)', 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)']],
        [
            'foil_prism',
            [
                'rgba(255,255,255,0)',
                'rgba(255,120,160,.7)',
                'rgba(255,240,140,.85)',
                'rgba(255,255,255,1)',
                'rgba(120,255,220,.85)',
                'rgba(120,160,255,.8)',
                'rgba(220,140,255,.7)',
                'rgba(255,255,255,0)',
            ],
        ],
        [
            'foil_gold',
            [
                'rgba(255,200,80,0)',
                'rgba(255,230,140,.9)',
                'rgba(255,255,220,1)',
                'rgba(255,200,80,.8)',
                'rgba(255,200,80,0)',
            ],
        ],
    ] as const) {
        // prismatique : texture 2 × plus large, la bande puis du vide → une pause entre deux passages du reflet
        const t = scene.textures.createCanvas(key, key === 'foil_prism' ? PRISM_GAP * 600 : 600, 400);
        if (!t) continue;
        const ctx = t.getContext();
        const g = ctx.createLinearGradient(0, 0, 600, 400);
        // une bande lumineuse étroite, le reste transparent
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.38, 'rgba(0,0,0,0)');
        stops.forEach((c, i) => g.addColorStop(0.4 + (0.2 * i) / (stops.length - 1), c));
        g.addColorStop(0.62, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 600, 400);
        t.refresh();
    }
}
/** Nom affiché des types de créature (tags). */
const TAG_FR: Record<string, string> = {
    soldat: L('Soldat', 'Soldier'),
    clerc: L('Clerc', 'Cleric'),
    archer: 'Archer',
    mage: 'Mage',
    chevalier: L('Chevalier', 'Knight'),
    paysan: L('Paysan', 'Peasant'),
    roi: L('Roi', 'King'),
    esprit: L('Esprit', 'Spirit'),
    chien: L('Chien', 'Dog'),
    squelette: L('Squelette', 'Skeleton'),
    sorcier: L('Sorcier', 'Sorcerer'),
    mortvivant: L('Mort-vivant', 'Undead'),
    sylvain: L('Sylvain', 'Sylvan'),
    druide: L('Druide', 'Druid'),
    rodeur: L('Rôdeur', 'Ranger'),
    grunt: L('Guerrier', 'Warrior'),
    gobelin: L('Gobelin', 'Goblin'),
    lanceur: L('Lanceur', 'Thrower'),
    chaman: L('Chaman', 'Shaman'),
    bete: L('Bête', 'Beast'),
    brute: 'Brute',
    garde: L('Garde', 'Guard'),
    nain: L('Nain', 'Dwarf'),
    forgeron: L('Forgeron', 'Smith'),
    mineur: L('Mineur', 'Miner'),
    arbaletrier: L('Arbalétrier', 'Crossbowman'),
    artilleur: L('Artilleur', 'Gunner'),
    runiste: L('Runiste', 'Runesmith'),
    golem: 'Golem',
    demon: L('Démon', 'Demon'),
    diablotin: L('Diablotin', 'Imp'),
    demoniste: L('Démoniste', 'Warlock'),
};
/** Cadre selon la faction, le type et la rareté (classique / rare / légendaire) ; plateau : cadre compact unique. */
/** Cadres dont le cimier déborde dans la fenêtre d'illustration (légendaires, sauf les Nains : arche sans cimier). */
const CREST = /^cadre_(h|o|sq|el|de|fe|sa|pi|dr)_(creature|sort)_leg$/;
/** Illustrations dont la tête passe sous le cimier : on les descend de cette fraction de la fenêtre (les autres ne bougent pas). */
const ART_DROP: Record<string, number> = { h_grand_maitre: 0.17 };
/** Fond d'attente d'une illustration pas encore chargée : dégradé sombre du crépuscule. */
function artWaitKey(scene: Phaser.Scene) {
    if (!scene.textures.exists('art_attente')) {
        const t = scene.textures.createCanvas('art_attente', 16, 16);
        if (t) {
            const x = t.getContext(),
                g = x.createLinearGradient(0, 0, 0, 16);
            g.addColorStop(0, '#3a2a55');
            g.addColorStop(1, '#1a1426');
            x.fillStyle = g;
            x.fillRect(0, 0, 16, 16);
            t.refresh();
        }
    }
    return 'art_attente';
}
const frameOf = (c: Card, compact: boolean) =>
    `cadre_${FACTION[c.faction].prefix}_${compact ? 'plateau' : `${c.kind === 'spell' ? 'sort' : 'creature'}${c.rarity === 'rare' ? '_rare' : c.rarity === 'legendaire' ? '_leg' : ''}`}`;

const statStyle = (size: number): Phaser.Types.GameObjects.Text.TextStyle => ({
    fontFamily: FONT,
    fontSize: `${size}px`,
    color: '#ffffff',
    stroke: '#000000',
    strokeThickness: Math.round(size * 0.18),
});

/** `still` : sans animation de rareté (grilles de nombreuses cartes : économise le mobile). */
/** Texture de bulle de poison (créée une fois) : disque vert translucide, bord clair, reflet. */
function ensureBubble(scene: Phaser.Scene) {
    if (scene.textures.exists('bulle')) return;
    const t = scene.textures.createCanvas('bulle', 48, 48);
    if (!t) return;
    const ctx = t.getContext();
    const g = ctx.createRadialGradient(20, 18, 2, 24, 24, 22);
    g.addColorStop(0, 'rgba(220,255,190,.9)');
    g.addColorStop(0.35, 'rgba(120,240,70,.45)');
    g.addColorStop(0.85, 'rgba(70,200,40,.55)');
    g.addColorStop(1, 'rgba(40,120,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(24, 24, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,255,160,.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(24, 24, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath();
    ctx.arc(17, 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    t.refresh();
}

/** Petites flèches et « + » dessinés (créés une fois) : surcharges des pastilles d'effet. */
function ensurePipTex(scene: Phaser.Scene) {
    if (scene.textures.exists('pip_up')) return;
    const arrow = (key: string, fill: string, down: boolean) => {
        const t = scene.textures.createCanvas(key, 64, 64);
        if (!t) return;
        const ctx = t.getContext();
        if (down) {
            ctx.translate(0, 64);
            ctx.scale(1, -1);
        }
        ctx.beginPath();
        ctx.moveTo(32, 5);
        ctx.lineTo(59, 33);
        ctx.lineTo(43, 33);
        ctx.lineTo(43, 59);
        ctx.lineTo(21, 59);
        ctx.lineTo(21, 33);
        ctx.lineTo(5, 33);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#140c04';
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath();
        ctx.moveTo(32, 12);
        ctx.lineTo(50, 31);
        ctx.stroke();
        t.refresh();
    };
    arrow('pip_up', '#5fe04a', false);
    arrow('pip_down', '#ff5a48', true);
    const t = scene.textures.createCanvas('pip_plus', 64, 64);
    if (t) {
        const ctx = t.getContext();
        ctx.beginPath();
        for (const [x, y] of [
            [23, 5],
            [41, 5],
            [41, 23],
            [59, 23],
            [59, 41],
            [41, 41],
            [41, 59],
            [23, 59],
            [23, 41],
            [5, 41],
            [5, 23],
            [23, 23],
        ])
            ctx.lineTo(x, y);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#140c04';
        ctx.stroke();
        ctx.fillStyle = '#5fe04a';
        ctx.fill();
        t.refresh();
    }
    // carte piochée : carte claire bien nette (bord doré, étoile), légèrement penchée
    const cd = scene.textures.createCanvas('pip_carte', 64, 64);
    if (cd) {
        const ctx = cd.getContext();
        ctx.translate(32, 32);
        ctx.rotate(-0.18);
        const rr = (x: number, y: number, w: number, h: number, r: number) => {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        };
        rr(-17, -25, 34, 50, 6);
        ctx.fillStyle = '#140c04';
        ctx.fill();
        rr(-14, -22, 28, 44, 4);
        ctx.fillStyle = '#e9b949';
        ctx.fill();
        rr(-10, -18, 20, 36, 3);
        ctx.fillStyle = '#5a3fa8';
        ctx.fill();
        ctx.fillStyle = '#ffe38a';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4,
                r = i % 2 ? 3.2 : 8.5;
            ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        cd.refresh();
    }
    // invocation : deux silhouettes claires (une devant l'autre), contour épais ; le « + » vert se pose par-dessus
    const iv = scene.textures.createCanvas('pip_invoque', 64, 64);
    if (iv) {
        const ctx = iv.getContext();
        const guy = (x: number, y: number, k: number, fill: string) => {
            ctx.lineJoin = 'round';
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#140c04';
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(x, y - 13 * k, 9 * k, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x - 16 * k, y + 16 * k);
            ctx.quadraticCurveTo(x - 16 * k, y - 2 * k, x, y - 2 * k);
            ctx.quadraticCurveTo(x + 16 * k, y - 2 * k, x + 16 * k, y + 16 * k);
            ctx.closePath();
            ctx.stroke();
            ctx.fill();
        };
        guy(40, 26, 0.85, '#9fb6d8');
        guy(26, 36, 1, '#e9e2cf');
        iv.refresh();
    }
    // « à l'entrée » : étincelle dorée à quatre branches (la carte qui arrive en jeu), contour épais
    const en = scene.textures.createCanvas('pip_entree', 64, 64);
    if (en) {
        const ctx = en.getContext();
        const star = (cx: number, cy: number, R: number, r0: number) => {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4,
                    rr = i % 2 ? r0 : R;
                ctx.lineTo(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr);
            }
            ctx.closePath();
        };
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#140c04';
        star(30, 34, 27, 8);
        ctx.stroke();
        ctx.fillStyle = '#ffd24a';
        ctx.fill();
        star(30, 34, 13, 4);
        ctx.fillStyle = '#fff6c8';
        ctx.fill();
        ctx.lineWidth = 4;
        star(52, 10, 9, 3);
        ctx.stroke();
        ctx.fillStyle = '#ffe58a';
        ctx.fill();
        en.refresh();
    }
    // « à la mort » : petit crâne blanc, contour épais
    const sk = scene.textures.createCanvas('pip_crane', 64, 64);
    if (sk) {
        const ctx = sk.getContext();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#140c04';
        ctx.fillStyle = '#f4efe2';
        ctx.beginPath();
        ctx.arc(32, 27, 21, Math.PI * 0.8, Math.PI * 2.2);
        ctx.lineTo(44, 50);
        ctx.lineTo(20, 50);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.fillStyle = '#140c04';
        ctx.beginPath();
        ctx.ellipse(23, 29, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(41, 29, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(32, 36);
        ctx.lineTo(28, 42);
        ctx.lineTo(36, 42);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 3;
        for (const x of [27, 32, 37]) {
            ctx.beginPath();
            ctx.moveTo(x, 45);
            ctx.lineTo(x, 51);
            ctx.stroke();
        }
        sk.refresh();
    }
}

/** Pastille d'effet : icône principale, petite surcharge (coin bas droit ; zzz : coin haut droit), déclenchée à la mort. */
interface Pip {
    icon: string;
    over?: string;
    death?: boolean;
    /** « à l'entrée » : étincelle dorée en haut à gauche */ play?: boolean;
    /** nombre affiché en « +n » (cartes piochées) */ n?: number;
}
const PIP_OF: Partial<Record<Effect['t'], Pip>> = {
    hitEnemy: { icon: 'i_atq' },
    hitTarget: { icon: 'i_atq' },
    hitAllEnemies: { icon: 'i_atq' },
    killTargetIfHpLE: { icon: 'i_atq' },
    hurtHeart: { icon: 'i_coeur', over: 'i_atq' },
    healHeart: { icon: 'i_coeur', over: 'pip_plus' },
    healTarget: { icon: 'i_pv', over: 'pip_plus' },
    buffAdjacent: { icon: 'i_atq', over: 'pip_plus' },
    buffAllies: { icon: 'i_atq', over: 'pip_plus' },
    buffSelf: { icon: 'i_atq', over: 'pip_plus' },
    buffTarget: { icon: 'i_atq', over: 'pip_plus' },
    weakenTarget: { icon: 'pip_down' },
    armorTarget: { icon: 'i_armure' },
    poisonTarget: { icon: 'i_venin' },
    poisonEnemy: { icon: 'i_venin' },
    poisonAllEnemies: { icon: 'i_venin' },
    sleepTarget: { icon: 'i_sommeil' },
    sleepEnemy: { icon: 'i_sommeil' },
    sleepAllEnemies: { icon: 'i_sommeil' },
    draw: { icon: 'pip_carte' },
    returnFromGrave: { icon: 'i_mort', over: 'pip_up' },
    reviveFromGrave: { icon: 'i_mort', over: 'pip_up' },
    summon: { icon: 'pip_invoque', over: 'pip_plus' },
    summonFromDeck: { icon: 'pip_invoque', over: 'pip_plus' },
    bounceTarget: { icon: 'i_renvoi' },
    bounceEnemy: { icon: 'i_renvoi' },
    bounceAllEnemies: { icon: 'i_renvoi' },
    discardEnemy: { icon: 'i_defausse' },
    // emplacements marqués : piège (danger) ou bénédiction (emplacement + « plus »)
    markEnemySlot: { icon: 'i_danger' },
    markEnemySlots: { icon: 'i_danger' },
    markAllySlot: { icon: 'emplacement', over: 'pip_plus' },
    markAllySlots: { icon: 'emplacement', over: 'pip_plus' },
    markAdjacentSlots: { icon: 'emplacement', over: 'pip_plus' },
    markOwnSlot: { icon: 'emplacement', over: 'pip_plus' },
};
const withN = (p: Pip, e: Effect): Pip => (e.t === 'draw' ? { ...p, n: e.n } : p);
/** Pastilles d'une carte posée, par ordre d'importance, regroupées (une par catégorie) : Dort le Jour / la Nuit,
 *  Grandit, puis les effets À la mort. */
export function pipsOf(c: Card): Pip[] {
    const out: Pip[] = [],
        seen = new Set<string>();
    const add = (p: Pip) => {
        const k = `${p.icon}|${p.over ?? ''}|${p.death ? 1 : 0}`;
        if (!seen.has(k)) {
            seen.add(k);
            out.push(p);
        }
    };
    if (c.sleeps) add({ icon: c.sleeps === 'day' ? 'i_jour' : 'i_nuit', over: 'i_sommeil' });
    for (const g of c.grow) add({ icon: g.when === 'day' ? 'i_jour' : 'i_nuit', over: 'pip_up' });
    // pas d'effet « À l'entrée » : sur le plateau, il a déjà eu lieu
    for (const e of c.onDeath) {
        const p = PIP_OF[e.t];
        if (p) add({ ...withN(p, e), death: true });
    }
    return out;
}

/** Icône d'effet (pastille) : icône principale + surcharge ; `disc` : sur un disque sombre cerclé (plateau). */
/** Diamètre de référence des pastilles cuites (mots-clés, effets) : l'image est ensuite mise à l'échelle. */
const DISC_REF = 96;

/** Dessin d'une pastille ronde : proportions exprimées en fraction du diamètre. */
interface DiscStyle {
    fill: number; // couleur du fond
    fillA: number; // opacité du fond
    ring: number; // couleur du cercle
    ringW: number; // épaisseur du cercle
    ringR: number; // rayon du cercle
    shadowA: number; // opacité de l'ombre portée
    shadowX: number; // décalage horizontal de l'ombre
    shadowY: number; // décalage vertical de l'ombre
    shadowR: number; // rayon de l'ombre
}

/** Pastille d'un mot-clé (colonne en haut à droite des cartes) : cerclée d'or vif pour le Rempart. */
const KEYWORD_DISC = (rempart: boolean): DiscStyle => ({
    fill: 0x141a26,
    fillA: 0.95,
    ring: rempart ? 0xffd25a : 0xb98a4a,
    ringW: 0.08,
    ringR: 0.48,
    shadowA: 0.45,
    shadowX: 0.04,
    shadowY: 0.06,
    shadowR: 0.52,
});

/** Pastille d'effet des cartes du plateau : cerclée d'or, ou de violet pour un effet à la mort. */
const PIP_DISC = (death: boolean): DiscStyle => ({
    fill: death ? 0x22142e : 0x1a140c,
    fillA: 0.92,
    ring: death ? 0xb98cff : 0xe2b964,
    ringW: 0.09,
    ringR: 0.475,
    shadowA: 0.35,
    shadowX: 0,
    shadowY: 0.06,
    shadowR: 0.52,
});

/**
 * Pastille ronde sombre cerclée de couleur, avec son ombre portée, en image cuite une fois par style
 * (une par icône sur chaque carte du plateau : en Graphics, elles faisaient ramer les téléphones).
 *
 * @param scene scène où ajouter l'image
 * @param x position horizontale du centre
 * @param y position verticale du centre
 * @param s diamètre affiché de la pastille
 * @param st dessin de la pastille
 */
function discImage(scene: Phaser.Scene, x: number, y: number, s: number, st: DiscStyle) {
    const d = DISC_REF,
        size = d * 1.3; // place pour l'ombre décalée
    const key = `pastille_${Object.values(st).join('_')}`;
    const draw: BakeDraw = (g, cx, cy) => {
        g.fillStyle(0x000000, st.shadowA).fillCircle(cx + d * st.shadowX, cy + d * st.shadowY, d * st.shadowR);
        g.fillStyle(st.fill, st.fillA).fillCircle(cx, cy, d * 0.5);
        g.lineStyle(d * st.ringW, st.ring, 1).strokeCircle(cx, cy, d * st.ringR);
    };
    return bakedImage(scene, x, y, key, size, size, draw, s / d);
}

function pipIcon(scene: Phaser.Scene, p: Pip, s: number, disc: boolean) {
    ensurePipTex(scene);
    const r = s / 2,
        items: Phaser.GameObjects.GameObject[] = [];
    const icon = (k: string, x: number, y: number, d: number) => {
        const im = scene.add.image(x, y, k);
        return im.setScale(d / Math.max(im.width, im.height));
    };
    if (disc) items.push(discImage(scene, 0, 0, s, PIP_DISC(!!p.death)));
    const k = disc ? 0.82 : 1;
    items.push(icon(p.icon, 0, 0, s * k));
    if (p.over === 'i_sommeil')
        items.push(icon(p.over, r * 0.5, -r * 0.52, s * 0.66 * k)); // « zzz » qui s'échappe en haut à droite
    else if (p.over) items.push(icon(p.over, r * 0.5, r * 0.45, s * 0.56 * k));
    if (p.n !== undefined) {
        // « +1 » en gros chiffres cerclés de noir, en bas à droite
        const fs = Math.max(6, Math.round(s * 0.46 * k));
        items.push(
            rawText(scene, r * 0.48, r * 0.42, p.n < 0 ? `−${-p.n}` : `+${p.n}`, {
                fontFamily: FONT,
                fontSize: `${fs}px`,
                color: p.n < 0 ? '#ff8a7a' : '#8dff9a',
                stroke: '#000000',
                strokeThickness: Math.max(2, Math.round(fs * 0.3)),
            }).setOrigin(0.5),
        );
    }
    if (p.death) items.push(icon('pip_crane', -r * 0.6, -r * 0.5, s * 0.55 * k)); // petit crâne accolé en haut à gauche : « à la mort »
    if (p.play) items.push(icon('pip_entree', -r * 0.62, -r * 0.55, s * 0.62 * k)); // étincelle dorée en haut à gauche : « à l'entrée »
    return scene.add.container(0, 0, items);
}

const BUFF = new Set<Effect['t']>(['buffAdjacent', 'buffAllies', 'buffSelf', 'buffTarget']);
/** Regroupe les lignes de Jour (et de Nuit) en une seule, à la place de la première : stats à la suite, puis « de jour ». */
function groupCycle(lines: TextLine[]): TextLine[] {
    const out: TextLine[] = [];
    for (const l of lines) {
        if (l.kind !== 'cycle') {
            out.push(l);
            continue;
        }
        const m = /^([+−-]?\d+ \S+) (.*)$/.exec(l.text);
        const prev = out.find((o) => o.kind === 'cycle' && o.when === l.when);
        if (prev && m)
            prev.text = prev.text.replace(/ (\S+ \S+)$/, ` ${m[1]} $1`); // la stat s'insère avant « de jour »
        else out.push({ ...l });
    }
    return out;
}

/** Icône d'une ligne de règle de l'encart. */
function lineIcon(l: TextLine): Pip | null {
    const dn = l.when === 'day' ? 'i_jour' : 'i_nuit';
    switch (l.kind) {
        case 'note':
            return null; // texte écrit à la main dans l'espace admin
        case 'stat':
            return null; // bonus de stat : l'icône ATQ / PV est déjà dans le texte
        case 'cycle':
            return { icon: dn };
        case 'sleeps':
            return { icon: dn, over: 'i_sommeil' };
        case 'grow':
            return { icon: dn, over: 'pip_up' };
        case 'death': {
            const e = l.effects?.[0];
            const p = e && PIP_OF[e.t];
            return p ? { ...withN(p, e), death: true } : { icon: 'pip_crane' };
        }
        default: {
            const e = l.effects?.[0];
            if (e && BUFF.has(e.t)) return null; // bonus : l'épée / le cœur « +1 » du texte disent tout (la flèche verte ne se comprenait pas)
            const p = e && PIP_OF[e.t];
            const q = p ? withN(p, e) : { icon: 'i_sort' };
            return q;
        }
    }
}

/** Stats écrites en icônes dans le texte des cartes : « +1/+0 » → [ATQ]+1, « +1 PV de nuit » → [PV]+1 de nuit.
 *  Chaque icône prend la place d'un espace cadratin (+ espace fine) collé au chiffre : le retour à la ligne de Phaser
 *  (qui ne coupe que sur « » ) ne les sépare jamais ; les icônes sont posées ensuite sur ces emplacements. */
const SLOT = '\u2003\u2009';
/** Place laissée après une icône de stat pour son chiffre, qui déborde à droite (espaces insécables : demi-cadratin + fine). */
const BADGE = '\u2002\u2009\u200a';
const STAT_RE = /([+−-]?\d+)\/([+−-]?\d+)|([+−-]\d+) (ATQ|ATK|PV|HP)\b/g;
function statIcons(text: string) {
    const icons: string[] = [];
    const str = text.replace(STAT_RE, (_m, a?: string, h?: string, v?: string, st?: string) => {
        // le chiffre n'est plus écrit dans le texte : il chevauche l'icône en bas à droite (comme le « +1 » de la pioche)
        if (v) {
            icons.push(`${st === 'ATQ' || st === 'ATK' ? 'i_atq' : 'i_pv'}|${v}`);
            return SLOT + BADGE;
        }
        const out: string[] = [];
        for (const [k, n] of [
            ['i_atq', a!],
            ['i_pv', h!],
        ])
            if (Number(n.replace('−', '-')) !== 0) {
                icons.push(`${k}|${n}`);
                out.push(SLOT + BADGE);
            }
        return out.join('\u00a0');
    });
    return { str, icons };
}
/** Ajustement du nom de carte selon la police de la faction : w = largeur permise, h = hauteur (taille) permise. */
export const NAME_FIT: Record<string, { w: number; h: number }> = {
    Kavoon: { w: 0.86, h: 1 },
    'Jolly Lodger': { w: 1, h: 1.3 },
};
let measureCtx: CanvasRenderingContext2D | null = null;
/** Ligne de règle prête à poser : icône de tête, texte avec emplacements SLOT, icônes de ces emplacements. */
interface RuleRow {
    pip: Pip | null;
    str: string;
    icons: string[];
    /** mot-clé en gras en tête de ligne (« À l'entrée : ») */ lead?: string;
}

/**
 * Dos de carte d'un peuple (art/ui/dos_<faction>) ; le dos neutre du jeu si le peuple est inconnu (carte cachée) ou
 * si son image n'est pas chargée.
 */
export function backKey(scene: Phaser.Scene, faction?: Faction | null): string {
    const own = faction ? `dos_${faction}` : '';

    return own ? texOr(scene, own, 'dos_carte') : 'dos_carte';
}

/** Flou de l'ombre portée des dos, en part de la largeur de l'image source. */
const BACK_SHADOW_BLUR = 0.035;

/**
 * Ombre portée d'une image : sa silhouette noire floutée, calculée une fois par image (texture `<clé>__ombre`, avec une
 * marge pour le flou). Sans filtre de canevas (vieux navigateurs), silhouette nette.
 *
 * @returns La clé de la texture d'ombre (même échelle que l'image : la marge du flou déborde autour).
 */
function shadowOf(scene: Phaser.Scene, key: string): string {
    const out = `${key}__ombre`;
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const pad = Math.ceil(src.width * BACK_SHADOW_BLUR * 2);

    if (!scene.textures.exists(out)) {
        const canvas = scene.textures.createCanvas(out, src.width + 2 * pad, src.height + 2 * pad)!;
        const ctx = canvas.getContext();
        ctx.filter = `blur(${Math.round(src.width * BACK_SHADOW_BLUR)}px) brightness(0)`;
        ctx.drawImage(src, pad, pad);
        canvas.refresh();
    }

    return out;
}

/**
 * Dos de carte posé (pioche, main adverse, carte qui vole) : l'image et sa légère ombre portée, en bas à droite.
 *
 * @param key  Texture du dos (voir backKey).
 * @param w    Largeur affichée.
 * @param h    Hauteur affichée (par défaut, le format des cartes : 4/3 de la largeur).
 */
export function cardBack(scene: Phaser.Scene, x: number, y: number, key: string, w: number, h = (w * 4) / 3) {
    const card = scene.add.image(0, 0, key).setDisplaySize(w, h);
    const shadow = scene.add
        .image(w * 0.04, h * 0.035, shadowOf(scene, key))
        .setScale(card.scaleX, card.scaleY)
        .setAlpha(0.45);

    return scene.add.container(x, y, [shadow, card]);
}

export interface CardOpts {
    compact?: boolean;
    faceDown?: boolean;
    /** Peuple dont la carte montre le dos (par défaut, celui de la carte). */
    backFaction?: Faction | null;
    still?: boolean;
    /** sans badges ATQ / PV (défausse) */ noStats?: boolean;
    /** présentoir du profil : ni coût, ni ATQ / PV, ni médaillon */ bare?: boolean;
    /** Carte immobile d'une grille : sa face est dessinée une fois dans une seule texture (voir bakeFront). */
    bake?: boolean;
    /** Carte de la main : ses éléments fixes (nom, règles, badges) sont réunis en une seule image (voir printFixed). */
    print?: boolean;
}

/**
 * Numéro des textures de cartes cuites (clé unique par carte). Leur nom ne doit jamais commencer par « carte_ » : sur
 * téléphone, freeForBattle (lazy-art.ts) efface pendant la partie tout ce qui porte ce nom (les cartes des royaumes).
 */
let bakeN = 0;

export class CardView extends Phaser.GameObjects.Container {
    readonly card: Card;
    /** Largeur / hauteur de la carte (pas `w` : Phaser l'utilise pour la profondeur et le remet à 0 dans setPosition). */
    readonly cardW: number;
    readonly cardH: number;
    readonly compact: boolean;
    private front: Phaser.GameObjects.Container;
    /** Dos de la carte et son ombre portée (carte face cachée : piochée, paquet de la boutique). */
    private back: Phaser.GameObjects.Container;
    private frame: Phaser.GameObjects.Image;
    private atkTxt?: Phaser.GameObjects.Text;
    private hpTxt?: Phaser.GameObjects.Text;
    private armorIcon?: Phaser.GameObjects.Image;
    private statParts: Phaser.GameObjects.Components.Visible[] = [];
    private kwBox: Phaser.GameObjects.Container;
    private halo: Phaser.GameObjects.Image | null = null;
    private veil: Phaser.GameObjects.Image | null = null;
    /** Illustration (assombrie par teinte quand la carte est voilée). */
    private art: Phaser.GameObjects.Image | null = null;
    private nightOn = false;
    private zzz: Phaser.GameObjects.Image | null = null;
    /** petit « zzz » en coin : créature qui a déjà agi ce tour-ci (voir setSpent) */
    private spentTag: Phaser.GameObjects.Image | null = null;
    private zzzHalo: Phaser.GameObjects.Image | null = null;
    private costTxt?: Phaser.GameObjects.Text;
    /** icônes en relief (coût, type, ATQ, PV) : détachées de la carte quand on la fait pivoter */
    private pops: Phaser.GameObjects.GameObject[] = [];
    private pop<T extends Phaser.GameObjects.GameObject>(o: T): T {
        this.pops.push(o);
        return o;
    }
    /** Marques Jour / Nuit (soleil ou lune + bonus) : allumées quand le moment est actif. */
    private cycleMarks: {
        img: Phaser.GameObjects.Image;
        txt: Phaser.GameObjects.Text;
        when: 'day' | 'night';
        s0: number;
        bg?: Phaser.GameObjects.Graphics;
        extra?: Phaser.GameObjects.Text[];
    }[] = [];
    private sleepVeil = false;
    private dimmed = false;
    private glowTween: Phaser.Tweens.Tween | null = null;
    private sheen: Phaser.GameObjects.TileSprite | null = null;
    faceDown: boolean;
    /** Face cuite (option bake) : image unique qui remplace la face à l'écran, sa texture et la zone qu'elle couvre. */
    private bakedImg: Phaser.GameObjects.Image | null = null;
    private bakeKey = '';
    private bakeBox: Phaser.Geom.Rectangle | null = null;
    /** Pixels de la texture cuite par unité de jeu : la résolution de l'écran, moins pour une carte montrée en petit. */
    private bakeRes = RES;
    /** Éléments fixes de la face réunis en une image (option print) : l'image affichée et les originaux, gardés à part. */
    private printed: { img: Phaser.GameObjects.Image; source: Phaser.GameObjects.Container; free: () => void } | null =
        null;
    /** Données libres utilisées par les scènes (uid de créature, index en main…). */
    meta: Record<string, number | string> = {};

    constructor(scene: Phaser.Scene, id: string, w: number, opts: CardOpts = {}) {
        super(scene, 0, 0);
        this.card = CARD_BY_ID[id];
        this.cardW = w;
        this.cardH = w * RATIO;
        this.compact = !!opts.compact;
        const c = this.card,
            hw = w / 2,
            hh = this.cardH / 2;
        const frameKey = frameOf(c, this.compact);
        // légende « pleine illustration » (vue complète) : l'image couvre toute la carte, sans cadre de faction
        const full = !this.compact && FULL_ART.has(c.id),
            prism = full && FULL_PRISM.has(c.id),
            gold = full && !prism && FULL_GOLD.has(c.id);
        const win = full
            ? { left: 0, top: 0, width: 100, height: 100 }
            : (FR(frameKey)?.win ?? { left: 8, top: 7, width: 84, height: this.compact ? 76 : 46 });

        // Illustration recadrée « cover » dans la fenêtre. On découpe un cadre (frame) de la texture plutôt que setCrop :
        // setCrop se trompe quand la carte est inclinée (éventail de la main) et laisse des trous.
        const ww = (w * win.width) / 100,
            wh0 = (this.cardH * win.height) / 100;
        // cadres légendaires à cimier (soleil, crâne, fleur, cornes) : le cimier mord sur le haut de la fenêtre et cacherait
        // la tête du personnage ; l'illustration descend donc d'autant, et la bande libérée (sous le cimier) reprend le ciel
        // de l'image, étiré
        // (prismatiques : leurs illustrations laissent le haut au ciel, sous la crête de diamant du cadre)
        const dy = !full && CREST.test(frameKey) ? wh0 * (ART_DROP[c.id] ?? 0) : 0,
            wh = wh0 - dy;
        const fname = full ? 'fen_full' : `fen_${frameKey}`;
        const art = scene.add
            .image(
                -hw + (w * win.left) / 100 + ww / 2,
                -hh + (this.cardH * win.top) / 100 + dy + wh / 2,
                artWaitKey(scene),
            )
            .setDisplaySize(ww, wh);
        this.art = art;
        const sky: Phaser.GameObjects.Image | null = dy
            ? scene.add
                  .image(art.x, -hh + (this.cardH * win.top) / 100 + dy / 2 + 1, artWaitKey(scene))
                  .setDisplaySize(ww, dy + 2)
            : null;
        // illustration : tout de suite si elle est déjà chargée, sinon dès qu'elle arrive (src/game/art-loader.ts)
        const paint = () => {
            if (!art.scene || !scene.textures.exists(c.id)) return;
            const tex = scene.textures.get(c.id);
            const src = tex.getSourceImage() as { width: number; height: number };
            if (!tex.has(fname)) {
                // cadrage choisi dans l'admin, sinon : centré en largeur, ancré haut selon le cadre
                const crop = artCrop(c.id) ?? { x: 0.5, y: full ? 0 : dy ? 0.15 : 0.3, zoom: 1 };
                const r = cropRect(src.width, src.height, ww / wh, crop);
                tex.add(fname, 0, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height));
            }
            art.setTexture(c.id, fname).setDisplaySize(ww, wh);
            if (sky) {
                const f = tex.get(fname),
                    skyName = `${fname}_ciel`;
                if (!tex.has(skyName))
                    tex.add(skyName, 0, f.cutX, f.cutY, f.cutWidth, Math.max(2, Math.round(f.cutHeight * 0.03)));
                sky.setTexture(c.id, skyName).setDisplaySize(ww, dy + 2);
            }
            if (this.bakedImg) this.bakeFront(); // illustration arrivée après la cuisson : on recuit la face
        };
        needArt(scene, c.id, paint);

        const [fsx, fsy] = full ? [1, 1] : frameScale(frameKey),
            FW = w * fsx,
            FH = this.cardH * fsy;
        this.frame = full
            ? scene.add.image(0, 0, frameKey).setDisplaySize(w, this.cardH).setAlpha(0)
            : scene.add.image(0, 0, frameKey).setDisplaySize(FW, FH);
        // rareté lisible d'un coup d'œil, quelle que soit la faction : liseré coloré derrière le cadre
        // (rare : halo bleu saphir ; légendaire : halo d'or qui respire), gemme de rareté en bas
        const rar = c.rarity ?? 'commune',
            leg = rar === 'legendaire',
            rare = rar === 'rare';
        const parts: Phaser.GameObjects.GameObject[] = [];
        // pleine illustration : le cadre visible est le cadre ornementé (agrandi de 13 %), c'est lui qui donne la silhouette du halo
        const prismKey = `cadre_prisme_${FACTION[c.faction].prefix}`;
        const pf: [number, number, number] = prism
            ? (PRISM_FIT[FACTION[c.faction].prefix] ?? PRISM_FIT[''])
            : [1.13, 1.13, -0.012];
        const fullKey = prism
            ? scene.textures.exists(prismKey)
                ? prismKey
                : 'cadre_prisme'
            : gold
              ? 'cadre_or'
              : 'cadre_legende';
        const haloOn = rare || leg;
        if (haloOn && (!full || scene.textures.exists(fullKey))) {
            // rare : halo bleu saphir ; légendaire : halo d'or, plus large, qui respire
            // silhouettes du cadre lui-même, teintées, de plus en plus grandes et transparentes : la lueur épouse la forme
            // exacte de chaque cadre (drapés, encoches…) au lieu d'un rectangle qui dépasserait dans les creux
            const [sk, sw, sh, sy] = full
                ? [fullKey, w * pf[0], this.cardH * pf[1], this.cardH * pf[2]]
                : [frameKey, FW, FH, 0];
            const sil = (grow: number, color: number, alpha: number) =>
                scene.add
                    .image(0, sy, sk)
                    .setDisplaySize(sw + grow * 2, sh + grow * 2)
                    .setTint(color)
                    .setTintMode(Phaser.TintModes.FILL)
                    .setAlpha(alpha);
            const col = leg ? 0xffb020 : 0x3d8bff;
            const edge = scene.add.container(
                0,
                0,
                (
                    [
                        [0.05, 0.12],
                        [0.039, 0.16],
                        [0.029, 0.22],
                        [0.02, 0.3],
                        [0.011, 0.42],
                        [0.004, 0.6],
                    ] as const
                ).map(([g, a]) => sil(w * g * (leg ? 1.35 : 1), col, a)),
            );
            parts.push(edge);
            if (leg && !opts.still)
                scene.tweens.add({
                    targets: edge,
                    alpha: { from: 1, to: 0.55 },
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            // prismatique : le halo fait le tour de l'arc-en-ciel (chaque couche décalée : la bordure chatoie comme un diamant)
            if (prism) {
                const layers = edge.list as Phaser.GameObjects.Image[];
                const paintHue = (h: number) =>
                    layers.forEach((im, k) =>
                        im.setTint(Phaser.Display.Color.HSVToRGB((((h + k * 0.07) % 1) + 1) % 1, 0.55, 1).color),
                    );
                paintHue(0);
                if (!opts.still) {
                    const hue = scene.tweens.addCounter({
                        from: 0,
                        to: 1,
                        duration: 3200,
                        repeat: -1,
                        onUpdate: (t) => {
                            if (edge.active) paintHue(t.getValue() ?? 0);
                        },
                    });
                    // un compteur n'a pas de cible : Phaser ne l'arrête pas de lui-même quand la carte est détruite
                    edge.once('destroy', () => hue.remove());
                }
            }
        }
        if (!full) {
            // fond opaque sous l'illustration et le cadre : certains cadres sont ajourés (tresses des Nains…) et
            // laisseraient voir ce qu'il y a derrière la carte (plateau, autres cartes)
            // une image partagée (et non un Graphics par carte, qui casse le regroupement du rendu et fait ramer)
            parts.push(scene.add.image(0, 0, cardBackingTex(scene)).setDisplaySize(w * 0.9, this.cardH * 0.94));
        }
        if (sky) parts.push(sky);
        parts.push(art, this.frame);
        if (full) {
            // voile en bas pour le texte (sombre ; ambré sur les cartes d'or), puis le cadre ornementé dessiné par-dessus
            const fx = scene.add.graphics(),
                veil = prism ? 0x0a1230 : gold ? 0x3a2200 : 0x05060a;
            fx.fillGradientStyle(veil, veil, veil, veil, 0, 0, gold ? 0.75 : 0.88, gold ? 0.75 : 0.88).fillRect(
                -hw,
                -hh + this.cardH * 0.5,
                w,
                this.cardH * 0.5,
            );
            parts.push(fx);
            // cadre agrandi : sa bordure et sa couronne débordent autour de la carte au lieu de mordre sur l'illustration
            if (scene.textures.exists(fullKey))
                parts.push(
                    scene.add.image(0, this.cardH * pf[2], fullKey).setDisplaySize(w * pf[0], this.cardH * pf[1]),
                );
        }

        // Nom sur le ruban, texte dans l'encart.
        // bandeau de nom mesuré sur le cadre (art/prompts/fenetres.mjs) ; vue compacte : position fixe
        const band = full ? { top: 54, bottom: 64 } : !this.compact ? FR(frameKey)?.text?.name : plateName(frameKey);
        const nameTop = band ? band.top / 100 : this.compact ? 0.843 : 0.558,
            nameH = band ? (band.bottom - band.top) / 100 : this.compact ? 0.086 : 0.09;
        // bandeau réglé en largeur dans l'admin : sa largeur et son centre ; sinon largeur habituelle, centrée
        const nameSpan = full ? null : bandSpan(band, w);
        const nameW = nameSpan?.w ?? w * (this.compact ? 0.5 : full ? 0.98 : 0.78),
            nameY = -hh + this.cardH * (nameTop + nameH / 2);
        const name = rawText(scene, nameSpan?.x ?? 0, nameY, c.name, {
            fontFamily: `"${FACTION[c.faction].font}", ${FONT}`,
            fontStyle: 'bold',
            fontSize: '10px',
            color: prism ? '#f2fbff' : gold ? '#fff3c0' : full ? '#ffd96a' : '#3a2410',
            align: 'center',
            ...(full
                ? { stroke: prism ? '#14204a' : '#2a1400', strokeThickness: Math.max(2, Math.round(w * 0.018)) }
                : {}),
        }).setOrigin(0.5); // nom dans la zone sculptée du cadre, comme sur les cartes standard
        // correctifs par police : Kavoon déborde de sa largeur mesurée (lettres à crochets), Jolly Lodger est haute et étroite
        const tune = NAME_FIT[FACTION[c.faction].font] ?? { w: 1, h: 1 };
        fitBox(
            name,
            nameW * 0.9 * tune.w,
            this.cardH * nameH * (full ? 0.85 : 1.12) * tune.h,
            Math.round(w * (this.compact ? 0.085 : full ? 0.1 : 0.08) * tune.h),
            6,
        ); // boîte du texte ≈ hauteur des lettres : elle peut remplir le bandeau
        parts.push(name);
        if (!this.compact) {
            // encart de texte mesuré sur chaque cadre (art/prompts/fenetres.mjs) : le type en italique en haut, les mots-clés
            // (icône + nom), puis une ligne par effet, précédée de son icône ; la police est la plus grande qui tient dans l'encart
            const own = full ? { top: 65, bottom: 92 } : (FR(frameKey)?.text ?? { top: 68, bottom: 90 });
            // cadres rare / légendaire : la mesure s'arrête plus haut (ornement du bas) alors que le parchemin descend presque
            // aussi bas que sur le cadre classique : on prend la mesure du classique, un peu remontée
            const plain = FR(frameKey.replace(/_(rare|leg)$/, ''))?.text;
            // encart réglé dans l'admin : pris tel quel, sans les corrections ci-dessous
            const tuned = !full && Boolean(frameLayoutState()[frameKey]);
            const box0 =
                !full && !tuned && plain && plain !== own
                    ? { ...own, bottom: Math.max(own.bottom, Math.min(plain.bottom - 0.5, own.bottom + 1.5)) }
                    : own;
            // mesure ratée sur les cadres de créature orcs (encart coupé à ~10 % de haut alors que le parchemin descend
            // aussi bas que sur les autres cadres) : on lui rend une hauteur normale
            const bad = !tuned && box0.bottom - box0.top < 15,
                box = bad
                    ? {
                          ...box0,
                          top: Math.min(box0.top, 60.5),
                          bottom: rar === 'legendaire' ? 83 : rar === 'rare' ? 84 : 86,
                      }
                    : box0;
            // encart réglé en largeur dans l'admin : texte centré sur lui, à sa largeur
            const textSpan = full ? null : bandSpan(box, w);
            const shift = <T extends Phaser.GameObjects.GameObject>(objs: T[]): T[] => {
                // tous les objets posés ici (textes, icônes, conteneurs) ont une position x
                if (textSpan) for (const o of objs) (o as unknown as { x: number }).x += textSpan.x;
                return objs;
            };
            const top = (this.cardH * (box.top + 1.8)) / 100,
                bottom = (this.cardH * (box.bottom - 1.2)) / 100; // marge basse : le texte ne touche pas le bord du parchemin
            const kinds = c.kind === 'creature' ? c.tags.map((t) => TAG_FR[t] ?? t).join(' · ') : '';
            const kindH = kinds ? this.cardH * 0.042 : 0;
            if (kinds) {
                const k = rawText(scene, 0, -hh + top - this.cardH * 0.006 + kindH / 2, kinds, {
                    ...BODY_STYLE,
                    fontSize: '10px',
                    fontStyle: 'italic 800',
                    color: full ? '#e8c88a' : '#7a5a30',
                    align: 'center',
                }).setOrigin(0.5);
                fitBox(k, textSpan ? textSpan.w * 0.8 : w * 0.6, kindH * 1.1, Math.round(w * 0.06), 6);
                parts.push(...shift([k]));
            }
            // bonus / malus de Jour et de Nuit regroupés : une ligne « soleil » et une ligne « lune »
            // (« +1 ATQ de jour », « −1 PV de jour » → « [soleil] [épée]+1 [cœur]−1 de jour »)
            // un tableau : une ligne par effet (1re colonne l'icône, 2e le texte) ; « À l'entrée : » / « À la mort : »
            // n'est écrit qu'en tête du premier effet de son déclencheur
            const up = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
            const lines = groupCycle(textLines(c)).flatMap((l): (TextLine & { lead?: string })[] => {
                if ((l.kind !== 'play' && l.kind !== 'death') || !l.effects?.length) return [l];
                // comme le « Cri de guerre : » de Hearthstone : « À l'entrée : » / « À la mort : » en gras, en tête du premier effet
                const parts = l.kind === 'play' ? playParts(l.effects) : l.effects.map(effectText);
                const lead = l.kind === 'play' ? L("À l'entrée :", 'On play:') : L('À la mort :', 'On death:');
                return l.effects.map((e, i) => ({
                    ...l,
                    effects: [e],
                    text: i ? up(parts[i]) : parts[i],
                    lead: i ? undefined : lead,
                }));
            });
            const kwN = c.keywords.length;
            // mots-clés seuls : grande ligne d'icônes centrée dans l'encart ; sinon, première ligne de règle (même police)
            const kwH = !kwN || lines.length ? 0 : Math.min(this.cardH * 0.13, bottom - top - kindH);
            if (kwH) {
                const is = kwH * 0.92,
                    fsz = Math.round(kwH * 0.62),
                    gap = is * 0.35;
                const row = scene.add.container(0, -hh + (top + kindH + bottom) / 2);
                let x = 0;
                c.keywords.forEach((k, i) => {
                    const ic = scene.add.image(x + is / 2, 0, `i_${k}`).setDisplaySize(is, is);
                    const lb = rawText(scene, x + is + is * 0.12, 0, KW_NAME[k], {
                        fontFamily: FONT,
                        fontSize: `${fsz}px`,
                        color: full ? '#ffe9a8' : '#5a3a14',
                        ...(full ? { stroke: '#000', strokeThickness: Math.max(2, Math.round(fsz * 0.2)) } : {}),
                    }).setOrigin(0, 0.5);
                    row.add([ic, lb]);
                    x += is + is * 0.12 + lb.width + (i < kwN - 1 ? gap : 0);
                });
                row.each((o: Phaser.GameObjects.Components.Transform) => {
                    o.x -= x / 2;
                });
                const maxW = w * 0.74;
                if (x > maxW) row.setScale(maxW / x);
                parts.push(row);
            }
            const bodyTop = top + kindH * 0.8,
                bodyH = Math.max(bottom - bodyTop, this.cardH * 0.05);
            const style = {
                ...BODY_STYLE,
                fontSize: '10px',
                fontStyle: '800',
                color: full ? '#f6efe0' : '#3a2a18',
                align: 'left',
                lineSpacing: -2,
                ...(full ? { stroke: '#000', strokeThickness: Math.max(2, Math.round(w * 0.01)) } : {}),
            };
            if (lines.length) {
                const rows: RuleRow[] = lines.map((l) => {
                    // bonus de stat (« +1 ATQ en 1re ligne ») : l'épée / le cœur « +1 » devient l'icône de tête, le texte dit la condition
                    const m = l.kind === 'stat' ? /^([+−-]?\d+) (ATQ|ATK|PV|HP) (.+)$/.exec(l.text) : null;
                    if (m)
                        return {
                            pip: { icon: /ATQ|ATK/.test(m[2]) ? 'i_atq' : 'i_pv', n: Number(m[1].replace('−', '-')) },
                            str: m[3].charAt(0).toUpperCase() + m[3].slice(1),
                            icons: [],
                        };
                    const r: RuleRow = { pip: lineIcon(l), ...statIcons(l.text), lead: l.lead };
                    // pas d'icône d'effet mais des icônes de stats (bonus « [épée]+1 [cœur]+1 à un allié ») : la première
                    // prend la 1re colonne, comme toutes les autres lignes
                    const at = r.str.indexOf(SLOT + BADGE);
                    if (!r.pip && at >= 0) {
                        const [k, n] = r.icons[0].split('|');
                        const rest = (r.str.slice(0, at) + r.str.slice(at + SLOT.length + BADGE.length))
                            .replace(/^[ \u00a0]+/, '')
                            .replace(/ {2,}/g, ' ')
                            .replace(/ :\s*$/, '');
                        return {
                            pip: { icon: k, n: Number(n.replace('−', '-')), death: l.kind === 'death' },
                            str: l.lead ? rest : up(rest),
                            icons: r.icons.slice(1),
                            lead: l.lead,
                        };
                    }
                    return r;
                });
                if (kwN) {
                    // « [Raid] Raid  [Venin] Venin » : 1re icône en tête de ligne, les suivantes dans le texte
                    const [k0, ...ks] = c.keywords;
                    rows.unshift({
                        pip: { icon: `i_${k0}` },
                        str: KW_NAME[k0] + ks.map((k) => `  ${SLOT}${KW_NAME[k]}`).join(''),
                        icons: ks.map((k) => `i_${k}`),
                    });
                }
                // beaucoup de lignes : les lignes courtes et simples qui se suivent (mot-clé, bonus de Jour / Nuit, « +1 ATQ en
                // 1re ligne »…) se partagent une ligne (« [Raid] Raid   [lune][épée]+1 de nuit »), pour laisser de la place
                // (et une police lisible) aux effets
                const simple = (r: RuleRow) => !!r.pip && !r.pip.over && !r.pip.death && !r.lead;
                const vis = (r: RuleRow) =>
                    r.str.replace(/[\u2002\u2003\u2009\u200a\u2060]/g, '').trim().length + 3 * (r.icons.length + 1);
                for (let i = 0; rows.length >= 3 && i < rows.length - 1;) {
                    const a = rows[i],
                        b = rows[i + 1];
                    // sur une ligne partagée, le soleil / la lune suffisent : « de jour » / « de nuit » ne s'écrivent plus
                    const dn = (r: RuleRow) =>
                        /^i_(jour|nuit)$/.test(r.pip!.icon)
                            ? r.str.replace(/ ?(de jour|de nuit|by day|at night|by night)\s*$/i, '')
                            : r.str;
                    if (simple(a) && simple(b) && vis({ ...a, str: dn(a) }) + vis({ ...b, str: dn(b) }) <= 25) {
                        const pn = b.pip!.n;
                        rows.splice(i, 2, {
                            pip: a.pip,
                            str: `${dn(a)}   ${SLOT}${pn !== undefined ? BADGE : ''}${dn(b)}\u2060`,
                            icons: [
                                ...a.icons,
                                pn !== undefined ? `${b.pip!.icon}|${pn < 0 ? '−' + -pn : '+' + pn}` : b.pip!.icon,
                                ...b.icons,
                            ],
                        });
                    } else i++;
                }
                // cadres orcs : bords latéraux épais ; marques Jour / Nuit au bas de l'encart, à gauche et à droite : bloc plus étroit
                const narrow = false;
                // largeur du parchemin ≈ celle de la fenêtre d'illustration (cadres squelettes plus étroits : drapés sur les côtés)
                const winW = full ? w : (w * (FR(frameKey)?.win?.width ?? 84)) / 100;
                parts.push(
                    ...shift(
                        this.ruleLines(
                            rows,
                            -hh + bodyTop,
                            bodyH,
                            textSpan
                                ? textSpan.w * 0.94
                                : Math.min(
                                      w * (narrow ? 0.66 : bad ? 0.66 : 0.78),
                                      winW * (/^cadre_sq_/.test(frameKey) ? 0.92 : 1.02),
                                  ),
                            Math.round(w * 0.068),
                            style,
                        ),
                    ),
                ); // même police de base pour toutes les cartes
            } else if (c.kind === 'creature' && !kwN) {
                const body = rawText(scene, 0, -hh + bodyTop + bodyH / 2, L('Aucun effet.', 'No effect.'), {
                    ...style,
                    align: 'center',
                }).setOrigin(0.5);
                fitBox(body, textSpan ? textSpan.w * 0.92 : w * 0.72, bodyH, Math.round(w * 0.075), 6);
                parts.push(...shift([body]));
            }
        }

        // gemme de rareté en bas, au centre du cadre (vue complète)
        if (!this.compact && c.collectible)
            parts.push(scene.add.image(0, hh - this.cardH * 0.035, RARITY_GEM[rar]).setDisplaySize(w * 0.15, w * 0.15));

        // Gemme de coût (cartes jouables, vue complète).
        if (opts.bare) opts = { ...opts, noStats: true };
        if (!this.compact && c.collectible && !opts.bare) {
            const gs = w * 0.31;
            parts.push(
                this.pop(scene.add.image(-hw + gs * 0.27, -hh + gs * 0.33, 'gemme_cout').setDisplaySize(gs, gs)),
            );
            this.costTxt = rawText(
                scene,
                -hw + gs * 0.27,
                -hh + gs * 0.335,
                String(c.cost),
                statStyle(Math.round(w * 0.15)),
            ).setOrigin(0.5);
            parts.push(this.pop(this.costTxt));
        }

        // Sort : badge violet à l'étoile à la place de l'ATQ, et baguette dans le médaillon du haut (vue complète),
        // pour le distinguer d'un coup d'œil d'une créature
        if (c.kind === 'spell' && !opts.noStats && scene.textures.exists('badge_sort')) {
            const bs = w * (this.compact ? 0.31 : 0.28);
            parts.push(this.pop(scene.add.image(-hw + bs * 0.26, hh - bs * 0.22, 'badge_sort').setDisplaySize(bs, bs)));
            if (!this.compact && scene.textures.exists('i_baguette')) {
                const { td, tx, ty, R } = medSpot(frameKey, w, this.cardH);
                if (scene.textures.exists('medaillon'))
                    parts.push(this.pop(scene.add.image(tx, ty, 'medaillon').setDisplaySize(td * R, td * R)));
                parts.push(this.pop(scene.add.image(tx, ty, typeIconKey(c)).setDisplaySize(td * 0.98, td * 0.98)));
            }
        }

        // Badges ATQ / PV.
        const s0 = parts.length;
        if (c.kind === 'creature' && !opts.noStats) {
            const bs = w * (this.compact ? 0.31 : 0.28);
            const by = hh - bs * 0.22;
            const fs = Math.round(w * (this.compact ? 0.17 : 0.14));
            // badge d'attaque = rôle : orange aux épées croisées (corps à corps), vert à l'arc (tir : à distance, sans riposte)
            const ranged = c.tags.some((t) => RANGED_TAGS.includes(t));
            parts.push(
                this.pop(
                    scene.add.image(-hw + bs * 0.26, by, ranged ? 'badge_tir' : 'badge_atq').setDisplaySize(bs, bs),
                ),
            );
            // type dans le médaillon du cadre (vue complète) : arc = à distance, épée et hache = corps à corps
            const gs0 = w * 0.31;
            {
                // type d'attaque (arc = tir, épée et hache = corps à corps) : médaillon doré sur le bord haut.
                // Vue complète : juste à droite de la gemme de coût. Plateau : centré à cheval sur le bord haut
                // (pas de gemme de coût) et plus gros, pour se lire d'un coup d'œil sur une petite carte.
                // position et taille FIXES, identiques sur toutes les cartes ; médaillon doré unique (art/web/medaillon.webp)
                const { td, tx, ty, R } = this.compact ? boardMedSpot(w, this.cardH) : medSpot(frameKey, w, this.cardH),
                    key = 'medaillon';
                if (scene.textures.exists(key))
                    parts.push(this.pop(scene.add.image(tx, ty, key).setDisplaySize(td * R, td * R)));
                parts.push(this.pop(scene.add.image(tx, ty, typeIconKey(c)).setDisplaySize(td * 0.98, td * 0.98)));
            }
            parts.push(
                this.pop(
                    scene.add.image(hw - bs * 0.26, by + bs * 0.06, 'badge_pv').setDisplaySize(bs * 0.98, bs * 0.9),
                ),
            ); // un peu plus bas : la pointe du cœur alourdit le bas, sinon il paraît trop haut   // cœur, un peu plus large que haut
            this.atkTxt = rawText(scene, -hw + bs * 0.26, by, String(c.atk), statStyle(fs)).setOrigin(0.5);
            this.hpTxt = rawText(scene, hw - bs * 0.26, by + bs * 0.03, String(c.hp), statStyle(fs)).setOrigin(0.5);
            parts.push(this.pop(this.atkTxt));
            // Armure : bouclier posé sur la goutte de PV (bien visible), masqué tant que la créature n'en a pas
            this.armorIcon = scene.add
                .image(hw - bs * 0.26, by - bs * 0.02, 'i_armure')
                .setDisplaySize(bs * 1.3, bs * 1.3)
                .setVisible(false);
            parts.push(this.pop(this.armorIcon));
            parts.push(this.pop(this.hpTxt)); // le chiffre reste au-dessus du bouclier
            // Jour / Nuit : petites icônes collées au badge concerné (ATQ à gauche, PV à droite), côté intérieur de la carte,
            // empilées vers le haut s'il y en a deux ; « +1 » vert ou « −1 » rouge juste à côté (vue réduite : icône seule)
            for (const st of ['atk', 'hp'] as const) {
                // carte en grand : les lignes « soleil » / « lune » de l'encart le disent déjà ; marques seulement sur le plateau
                const effs = this.compact
                    ? c.scaling.filter((x) => x.stat === st && (x.when.c === 'day' || x.when.c === 'night'))
                    : [];
                const left = st === 'atk',
                    bx = left ? -hw + bs * 0.26 : hw - bs * 0.26,
                    dir = left ? 1 : -1;
                const ms = bs * (this.compact ? 0.5 : 0.6);
                effs.forEach((e, k) => {
                    // icône juste au-dessus du badge (2e marque : encore au-dessus), chiffre collé en bas à droite qui chevauche l'icône
                    const mx = bx + dir * bs * 0.04,
                        my = by - bs * 0.78 - k * ms * 0.95;
                    const img = scene.add
                        .image(mx, my, e.when.c === 'day' ? 'i_jour' : 'i_nuit')
                        .setDisplaySize(ms, ms);
                    const t = rawText(
                        scene,
                        mx + ms * 0.36,
                        my + ms * 0.26,
                        `${e.amount > 0 ? '+' : '−'}${Math.abs(e.amount)}`,
                        {
                            ...statStyle(Math.round(fs * 0.62)),
                            color: e.amount > 0 ? '#8dff9a' : '#ff8a7a',
                        },
                    ).setOrigin(0.5);
                    if (this.compact) t.setVisible(false);
                    parts.push(img, t);
                    this.cycleMarks.push({ img, txt: t, when: e.when.c as 'day' | 'night', s0: img.scaleX });
                });
            }
        }
        // Plateau (texte illisible) : pastilles d'effet en colonne à cheval sur le bord gauche du cadre (hors illustration
        // autant que possible), entre la pastille de
        // poison (coin haut gauche) et les marques Jour / Nuit de l'ATQ ; une par catégorie : on voit d'un coup d'œil
        // « dort la nuit », « grandit », « pioche », « empoisonne »… Cerclée d'or, ou de violet avec une petite tombe (à la mort).
        const pips = this.compact ? pipsOf(c).slice(0, 3) : [];
        if (pips.length) {
            const gap = w * 0.02,
                s = Math.min(w * 0.23, (w * 0.56 - gap * (pips.length - 1)) / pips.length);
            const x = -hw + w * 0.025,
                y0 = -this.cardH * 0.01 - ((pips.length - 1) * (s + gap)) / 2;
            pips.forEach((p, i) => parts.push(pipIcon(scene, p, s, true).setPosition(x, y0 + i * (s + gap))));
        }
        // badges, marques Jour / Nuit et pastilles d'effet : masqués d'un coup sur la défausse (hideStats)
        this.statParts = parts.slice(s0) as unknown as Phaser.GameObjects.Components.Visible[];

        // carte de la main : tout ce qui est posé sur le cadre et ne change jamais devient une seule image ; seuls les
        // chiffres (coût, ATQ, PV) et le bouclier restent à part, par-dessus
        if (opts.print) {
            const live = [this.costTxt, this.atkTxt, this.armorIcon, this.hpTxt].filter((o) => o !== undefined);
            const fixed = parts.splice(parts.indexOf(this.frame) + 1).filter((o) => !live.some((l) => l === o));
            parts.push(this.printFixed(fixed), ...live);
        }

        this.kwBox = scene.add.container(hw - w * 0.15, -hh + w * 0.15);
        parts.push(this.kwBox);

        // rareté : reflet irisé qui glisse (légendaire : arc-en-ciel doré et scintillements ; rare : éclat bleu acier)
        if ((c.rarity === 'legendaire' || c.rarity === 'rare') && !opts.still) {
            const leg = c.rarity === 'legendaire';
            ensureFoil(scene);
            const sheen = scene.add
                .tileSprite(
                    0,
                    0,
                    w * 0.92,
                    this.cardH * 0.95,
                    prism ? 'foil_prism' : gold ? 'foil_gold' : leg ? 'foil_leg' : 'foil_rare',
                )
                .setBlendMode('ADD')
                .setAlpha(prism ? 0.55 : gold ? 0.6 : leg ? 0.38 : 0.22);
            sheen.tileScaleX = sheen.tileScaleY = w / 300;
            parts.splice(parts.indexOf(this.frame) + 1, 0, sheen); // sur l'illustration et le cadre, sous badges et textes
            this.sheen = sheen;
            scene.tweens.add({
                targets: sheen,
                tilePositionX: { from: 0, to: prism ? PRISM_GAP * 600 : 600 },
                duration: prism ? 3000 * PRISM_GAP : leg ? 2600 : 4200,
                repeat: -1,
                delay: Math.random() * 1500,
            });
            if (leg) {
                for (let k = 0; k < (prism ? 9 : 5); k++) {
                    const st = scene.add
                        .image((Math.random() - 0.5) * w * 0.8, (Math.random() - 0.5) * this.cardH * 0.85, 'spark')
                        .setBlendMode('ADD')
                        .setTint(prism ? [0xffffff, 0xbff4ff, 0xfff2b8, 0xffc8f0][k % 4] : 0xfff0b0)
                        .setDisplaySize(w * 0.12, w * 0.12)
                        .setAlpha(0);
                    parts.push(st);
                    scene.tweens.add({
                        targets: st,
                        alpha: { from: 0, to: 0.95 },
                        scale: { from: st.scale * 0.4, to: st.scale * 1.2 },
                        duration: 520,
                        yoyo: true,
                        repeat: -1,
                        delay: Math.random() * 2400,
                        repeatDelay: 900 + Math.random() * 1800,
                        onRepeat: () =>
                            st.setPosition((Math.random() - 0.5) * w * 0.8, (Math.random() - 0.5) * this.cardH * 0.85),
                    });
                }
            }
        }
        this.front = scene.add.container(0, 0, parts);
        this.back = cardBack(scene, 0, 0, backKey(scene, opts.backFaction ?? CARD_BY_ID[id]?.faction), w, this.cardH);
        this.faceDown = !!opts.faceDown;
        this.front.setVisible(!this.faceDown);
        this.back.setVisible(this.faceDown);
        this.add([this.front, this.back]);
        this.setSize(w, this.cardH);
        scene.add.existing(this);
        // zone couverte par la face (badges et pastilles débordent du cadre), mesurée maintenant que la carte est encore
        // en (0, 0), à l'échelle 1 et hors de tout conteneur : posée dans une grille, ses bornes seraient décalées
        const b = this.front.getBounds();
        this.bakeBox = new Phaser.Geom.Rectangle(b.x - 2, b.y - 2, b.width + 4, b.height + 4);
        if (opts.bake && !this.faceDown) this.bakeFront();
    }

    /**
     * Cuit la face de la carte : cadre, illustration, textes, badges… sont dessinés une fois dans une seule texture,
     * affichée à leur place. Une carte de grille passe ainsi d'une quinzaine d'appels de dessin par image (une
     * texture par texte, par badge…) à un seul : la grille d'un deck en faisait plus de 500 et ramait sur téléphone.
     * Rappelée quand l'aspect change (illustration arrivée, carte assombrie). Seulement pour une carte immobile de
     * face : les effets propres au plateau (nuit, sommeil, poison…) ne sont pas suivis.
     */
    /** Cuit la face maintenant (carte créée sans l'option bake, une fois son aspect posé : une seule cuisson). */
    bake() {
        if (!this.faceDown) this.bakeFront();
        return this;
    }

    /**
     * Réunit des éléments fixes de la face en une seule image. Chaque texte et chaque icône est une texture, donc un
     * appel de dessin par image affichée : une carte de la main en coûtait une vingtaine, alors que seuls ses chiffres,
     * son voile et ses halos bougent.
     *
     * @param fixed éléments à réunir, dans leur ordre de dessin
     * @returns     l'image à afficher à leur place
     */
    private printFixed(fixed: Phaser.GameObjects.GameObject[]): Phaser.GameObjects.Image {
        const scene = this.scene,
            textures = scene.sys.textures,
            renderer = scene.sys.renderer;
        const source = new Phaser.GameObjects.Container(scene, 0, 0, fixed);
        const b = source.getBounds();
        const left = b.x - 2,
            top = b.y - 2,
            pw = Math.ceil((b.width + 4) * RES),
            ph = Math.ceil((b.height + 4) * RES);
        const key = `fixe_carte_${++bakeN}`;
        const dt = textures.addDynamicTexture(key, pw, ph, false)!;
        const draw = () => {
            dt.clear();
            source.setScale(RES);
            dt.draw(source, -left * RES, -top * RES);
            dt.render();
            source.setScale(1);
        };
        draw();
        // mémoire graphique perdue (téléphone mis en veille, autre application) : l'image est redessinée au retour
        renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, draw);
        const free = () => {
            renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, draw);
            source.destroy();
            textures.remove(key);
        };
        this.once('destroy', free);
        const img = scene.add.image(left + pw / RES / 2, top + ph / RES / 2, key).setScale(1 / RES);
        this.printed = { img, source, free };
        return img;
    }

    /**
     * Rend à la face ses éléments d'origine (voir printFixed) : carte jouée ou jetée, montrée bien plus grande que dans la
     * main, où l'image réunie serait floue ; la défausse a aussi besoin de masquer les badges un par un.
     */
    unprint() {
        const p = this.printed;
        if (!p) return this;
        this.printed = null;
        const at = this.front.getIndex(p.img);
        this.front.addAt(p.source.list.slice(), at);
        p.img.destroy();
        this.off('destroy', p.free);
        p.free();
        if (this.veil?.visible) this.setDim(this.dimmed); // les éléments rendus prennent le même voile que la carte
        return this;
    }

    /**
     * Aplatit pour de bon une carte qui ne changera plus (tas de défausse) : sa face devient une seule petite image et
     * tout son contenu (textes, badges, reflets animés) est détruit. Une carte complète coûtait 4 à 17 appels de dessin
     * par image, même cachée sous les autres : une défausse pleine alourdissait toute la fin de partie.
     *
     * @param scale échelle à laquelle la carte est montrée (la texture n'est pas plus grande que nécessaire)
     */
    flatten(scale: number) {
        if (this.faceDown || !this.scene) return this;
        this.setGlow(null);
        this.bakeRes = RES * scale;
        this.bakeFront();
        // illustration pas encore arrivée : la face est recuite à son arrivée (voir paint), puis seulement vidée
        needArt(this.scene, this.card.id, () => {
            if (this.active) this.front.removeAll(true);
        });
        return this;
    }

    private bakeFront() {
        const scene = this.scene;
        if (!scene) return;
        if (!this.bakeBox) return;
        const box = this.bakeBox,
            r = this.bakeRes; // à la résolution réelle de l'écran : aussi nette que la carte d'origine
        const textures = scene.sys.textures;
        let dt = this.bakeKey ? (textures.get(this.bakeKey) as Phaser.Textures.DynamicTexture) : null;
        if (!dt) {
            this.bakeKey = `cuite_carte_${++bakeN}`;
            dt = textures.addDynamicTexture(this.bakeKey, Math.ceil(box.width * r), Math.ceil(box.height * r), false);
            if (!dt) return;
            const key = this.bakeKey;
            this.once('destroy', () => textures.remove(key));
        } else dt.clear();
        const f = this.front;
        f.setVisible(true).setScale(r);
        dt.draw(f, -box.x * r, -box.y * r);
        dt.render();
        f.setScale(1).setVisible(false);
        if (!this.bakedImg) {
            this.bakedImg = scene.add
                .image(box.centerX, box.centerY, this.bakeKey)
                .setDisplaySize(box.width, box.height);
            this.addAt(this.bakedImg, this.getIndex(f) + 1);
        }
    }

    /** Lignes de règle de l'encart, une par effet, chacune précédée de son icône : la plus grande police commune
     *  qui tient dans la boîte (largeur `maxW`, hauteur `boxH` à partir de `y0`) ; bloc centré, lignes alignées à gauche. */
    private ruleLines(
        rich: RuleRow[],
        y0: number,
        boxH: number,
        maxW: number,
        start: number,
        style: Phaser.Types.GameObjects.Text.TextStyle,
    ) {
        const scene = this.scene;
        const texts = rich.map((r) => rawText(scene, 0, 0, r.str, style).setOrigin(0, 0.5));
        // mot-clé en gras (« À l'entrée : ») : posé à part, sur une place laissée en tête de la 1re ligne du texte
        // (espaces demi-cadratin, que le retour à la ligne de Phaser ne coupe pas)
        const leads = rich.map((r) =>
            r.lead
                ? rawText(scene, 0, 0, r.lead, { ...style, fontFamily: FONT, fontStyle: 'normal' }).setOrigin(0, 0.5)
                : null,
        );
        const room = (i: number, fs: number) => {
            const ld = leads[i];
            if (!ld) return;
            ld.setFontSize(fs);
            measureCtx ??= document.createElement('canvas').getContext('2d');
            measureCtx!.font = (texts[i].style as unknown as { _font: string })._font;
            // place du mot-cl\u00e9 en espaces ultra-fines (au plus juste), puis une espace ordinaire : Phaser ne coupe
            // qu'aux espaces ordinaires, et un \u00ab mot \u00bb trop large pour la ligne (place coll\u00e9e au 1er mot) serait
            // coup\u00e9 lettre \u00e0 lettre (\u00ab l'adversair / e \u00bb) ; avec l'espace, le 1er mot passe entier \u00e0 la ligne suivante
            const gap = Math.max(0, ld.width + fs * 0.28 - measureCtx!.measureText(' ').width);
            const n = Math.round(gap / measureCtx!.measureText('\u200a').width);
            texts[i].setText('\u200a'.repeat(n) + ' ' + rich[i].str);
        };
        // une seule méthode pour toutes les cartes : même taille de police partout (réduite seulement si ça ne tient pas),
        // un tableau à deux colonnes (icône | texte) calé sur le bord gauche de l'encart, et pas de mot seul en fin de ligne
        const std = start;
        let fs = std,
            is = 0,
            pad = 0,
            gap = 0,
            heights: number[] = [];
        const widow = (t: Phaser.GameObjects.Text) => {
            const ls = t
                .getWrappedText(t.text)
                .map((l) => l.trim())
                .filter(Boolean);
            return ls.length > 1 && !/\s/.test(ls[ls.length - 1]);
        };
        const anyPip = rich.some((r) => r.pip);
        const leadSlot = (i: number) => rich[i].str.startsWith(SLOT);
        // essais de tailles : textes mesurés sans être dessinés, puis dessinés une fois à la fin (voir text-perf.ts)
        measureText([...texts, ...leads], () => {
            for (;;) {
                is = Math.round(fs * 1.2);
                pad = is * 0.2;
                gap = fs * 0.16;
                // sans icône d'effet, la ligne prend toute la largeur (pas de retrait vide à gauche)
                const avail = (_i: number) => (anyPip ? maxW - is - pad : maxW);
                texts.forEach((t, i) => {
                    t.setFontSize(fs);
                    room(i, fs);
                    t.setWordWrapWidth(avail(i), true);
                });
                heights = texts.map((t) => Math.max(t.height, is));
                const total = heights.reduce((a, b) => a + b, 0) + gap * (texts.length - 1);
                const fits = total <= boxH && texts.every((t, i) => t.width <= avail(i));
                // un mot seul sur la dernière ligne (« à un / allié ») : on réduit un peu (au plus 15 %) pour le remonter
                if ((fits && (!texts.some(widow) || fs <= std * 0.85)) || fs <= 6) break;
                fs -= 1;
            }
        });
        const blockW = anyPip ? is + pad + Math.max(...texts.map((t) => t.width)) : 0; // tableau centré dans l'encart, colonnes alignées entre elles
        const total = heights.reduce((a, b) => a + b, 0) + gap * (texts.length - 1);
        let y = y0 + (boxH - total) / 2;
        const out: Phaser.GameObjects.GameObject[] = [];
        const geom: {
            maxW: number;
            boxH: number;
            total: number;
            fs: number;
            is: number;
            rows: { pip: boolean; tx: number; tw: number; th: number; px: number; icons: number[] }[];
        } = { maxW, boxH, total, fs, is, rows: [] };
        (this as unknown as { ruleGeom: typeof geom }).ruleGeom = geom; // tests : vérification automatique de la mise en page
        texts.forEach((t, i) => {
            const cy = y + heights[i] / 2,
                x0 = -blockW / 2;
            // icône calée sur la première ligne du texte quand il s'enroule sur plusieurs lignes
            const iy = t.height > is * 1.3 ? y + is / 2 : cy;
            const p = rich[i].pip;
            if (p) out.push(pipIcon(scene, p, is, false).setPosition(x0 + is / 2, iy));
            // aucune icône de tête dans tout le bloc : lignes centrées (chaque ligne enroulée aussi) ; sinon, alignées sur le texte des autres
            // ligne sans icône d'effet qui commence par des icônes de stats (« ⚔+1 ❤+1 aux autres alliés ») : ses icônes
            // prennent la colonne des icônes d'effet, pour que toutes les lignes partent du même bord
            if (anyPip) t.setPosition(!p && leadSlot(i) ? x0 + is / 2 - this.slotW(t) * 0.45 : x0 + is + pad, cy);
            else t.setAlign('center').setOrigin(0.5, 0.5).setPosition(0, cy);
            out.push(t);
            const ld = leads[i];
            if (ld) {
                // sur la 1re ligne du texte, à sa gauche (texte centré : décalé comme cette ligne)
                const stroke = t.style.strokeThickness ?? 0,
                    rows = t.getWrappedText(t.text),
                    lineH = (t.height - stroke) / Math.max(1, rows.length);
                let lx = t.x - t.width * t.originX + stroke / 2;
                if (t.style.align === 'center') {
                    measureCtx!.font = (t.style as unknown as { _font: string })._font;
                    lx += (t.width - stroke - measureCtx!.measureText(rows[0].replace(/ +$/, '')).width) / 2;
                }
                out.push(ld.setPosition(lx, t.y - t.height / 2 + stroke / 2 + lineH / 2));
            }
            const ics = rich[i].icons.length ? this.inlineIcons(t, rich[i].icons, fs) : [];
            out.push(...ics);
            geom.rows.push({
                pip: !!p,
                px: x0 + is / 2,
                tx: t.x - t.width * t.originX,
                tw: t.width,
                th: t.height,
                icons: ics.filter((o) => o.type === 'Image').map((o) => (o as Phaser.GameObjects.Image).x),
            });
            y += heights[i] + gap;
        });
        return out;
    }

    /** Largeur d'un emplacement d'icône (SLOT) dans la police du texte `t`. */
    private slotW(t: Phaser.GameObjects.Text) {
        measureCtx ??= document.createElement('canvas').getContext('2d');
        measureCtx!.font = (t.style as unknown as { _font: string })._font;
        return measureCtx!.measureText(SLOT).width;
    }

    /** Pose les icônes de stats sur les emplacements SLOT du texte `t` (origine 0 / 0,5, aligné à gauche). */
    private inlineIcons(t: Phaser.GameObjects.Text, icons: string[], fs: number) {
        measureCtx ??= document.createElement('canvas').getContext('2d');
        const ctx = measureCtx!;
        ctx.font = (t.style as unknown as { _font: string })._font;
        const stroke = t.style.strokeThickness ?? 0;
        const rows = t.getWrappedText(t.text);
        const lineH = (t.height - stroke) / Math.max(1, rows.length),
            top = t.y - t.height / 2;
        const left = t.x - t.width * t.originX,
            centered = t.style.align === 'center';
        const slotW = ctx.measureText(SLOT).width,
            d = Math.min(slotW * 1.05, fs * 1.15);
        const out: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] = [];
        let k = 0;
        rows.forEach((row, r) => {
            for (let at = row.indexOf(SLOT); at >= 0 && k < icons.length; at = row.indexOf(SLOT, at + 1)) {
                const shift = centered ? (t.width - stroke - ctx.measureText(row.replace(/ +$/, '')).width) / 2 : 0; // seuls les espaces ordinaires tombent en fin de ligne : une ligne d'icônes n'est pas vide
                const x = left + stroke / 2 + shift + ctx.measureText(row.slice(0, at)).width + slotW * 0.45;
                const [key, n] = icons[k++].split('|'),
                    y = top + stroke / 2 + (r + 0.5) * lineH;
                const img = this.scene.add.image(x, y, key);
                out.push(img.setScale(d / Math.max(img.width, img.height)));
                if (n) {
                    // « +1 » vert (« −1 » rouge) cerclé de noir, qui chevauche l'icône en bas à droite
                    const bf = Math.max(7, Math.round(d * 0.74)),
                        neg = /^[−-]/.test(n);
                    out.push(
                        rawText(this.scene, x + d * 0.55, y + d * 0.2, n.replace('-', '−'), {
                            fontFamily: FONT,
                            fontSize: `${bf}px`,
                            color: neg ? '#ff8a7a' : '#8dff9a',
                            stroke: '#000000',
                            strokeThickness: Math.max(2, Math.round(bf * 0.3)),
                        }).setOrigin(0.5),
                    );
                }
            }
        });
        return out;
    }

    /** Stats affichées : vert au-dessus de la valeur de base, rouge en dessous ; rebond quand une valeur change. */
    setStats(atk: number, hp: number, damaged: boolean) {
        const col = (v: number, base: number, hurt = false) =>
            hurt || v < base ? '#ff8a7a' : v > base ? '#8dff9a' : '#ffffff';
        const bump = (t: Phaser.GameObjects.Text | undefined, v: number, flash: string) => {
            if (!t) return;
            const old = Number(t.text);
            t.setText(String(v));
            if (t.text !== '' && old !== v && !Number.isNaN(old) && this.scene) {
                t.setColor(flash);
                this.scene.tweens.add({ targets: t, scale: { from: 1.9, to: 1 }, duration: 380, ease: 'Back.out' });
            }
        };
        bump(this.atkTxt, atk, atk > Number(this.atkTxt?.text) ? '#8dff9a' : '#ff8a7a');
        bump(this.hpTxt, hp, hp > Number(this.hpTxt?.text) ? '#8dff9a' : '#ff8a7a');
        // la carte peut avoir été détruite entre-temps (main redessinée) : un texte détruit n'a plus de canvas
        this.scene?.time.delayedCall(400, () => {
            const alive = (t?: Phaser.GameObjects.Text): t is Phaser.GameObjects.Text =>
                !!t?.active && !!t.scene && !!(t as unknown as { canvas?: unknown }).canvas;
            if (alive(this.atkTxt)) this.atkTxt.setColor(col(atk, this.card.atk));
            if (alive(this.hpTxt)) this.hpTxt.setColor(col(hp, this.card.hp, damaged));
        });
        this.atkTxt?.setColor(col(atk, this.card.atk));
        this.hpTxt?.setColor(col(hp, this.card.hp, damaged));
        return this;
    }

    /** Coût réel (événement Terre brûlée…) : rouge s'il est plus cher que d'habitude. */
    setCost(n: number) {
        if (!this.costTxt) return this;
        this.costTxt
            .setText(String(n))
            .setColor(n > this.card.cost ? '#ff8a7a' : n < this.card.cost ? '#8dff9a' : '#ffffff');
        return this;
    }

    /** Créature qui ne peut pas agir : voilée, grosse icône au centre qui respire (« zzz » par défaut ; nuage de Brouillard…). */
    setSleeping(on: boolean, icon = 'i_sommeil') {
        if (on && !this.zzz) {
            // halo derrière l'icône d'état (allumé pour le Rempart : la créature est protégée, ça doit sauter aux yeux)
            // image partagée (un Graphics par carte casserait le regroupement du rendu)
            const d = this.cardW * 0.36 * 2.1;
            this.zzzHalo = this.scene.add
                .image(0, -this.cardH * 0.12, haloTex(this.scene))
                .setDisplaySize(d, d)
                .setBlendMode('ADD');
            this.zzz = this.scene.add.image(0, -this.cardH * 0.12, icon);
            this.front.add([this.zzzHalo, this.zzz]);
            this.scene.tweens.add({
                targets: [this.zzz, this.zzzHalo],
                y: -this.cardH * 0.12 - this.cardW * 0.06,
                duration: 900,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            }); // l'icône d'état reste pleinement visible : seule la carte est voilée
            this.scene.tweens.add({
                targets: this.zzzHalo,
                scale: this.zzzHalo.scale * 1.12, // l'image est déjà mise à l'échelle de la carte
                duration: 700,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        if (on && this.zzz && this.zzz.texture.key !== icon) this.zzz.setTexture(icon);
        this.zzz?.setDisplaySize(this.cardW * 0.55, this.cardW * 0.55);
        this.zzzHalo?.setVisible(on && icon === 'i_rempart');
        this.zzz?.setVisible(on);
        this.sleepVeil = on;
        this.setDim(on || this.dimmed);
        return this;
    }

    /** Créature qui a déjà agi ce tour-ci : grisée, avec un petit « zzz » fixe dans le coin haut gauche (à côté de la
     *  pastille de poison s'il y en a une), pour la distinguer d'une créature qui dort (gros « zzz » au centre). */
    setSpent(on: boolean) {
        if (on && !this.spentTag) {
            this.spentTag = this.scene.add.image(0, 0, 'i_sommeil').setAngle(-12);
            this.front.add(this.spentTag);
        }
        if (this.spentTag) {
            const s = this.cardW * 0.26,
                poisoned = !!this.poisonTag?.visible;
            this.spentTag
                .setDisplaySize(s, s)
                .setPosition(-this.cardW / 2 + s * (poisoned ? 1.55 : 0.5), -this.cardH / 2 + s * 0.5)
                .setVisible(on);
        }
        this.setDim(on);
        return this;
    }

    /** Moment de la partie : la marque Jour / Nuit active brille (et pulse doucement), l'autre pâlit. null : hors partie. */
    setCycle(day: boolean | null, eclipse = false) {
        for (const m of this.cycleMarks) {
            const on = day === null || eclipse || (m.when === 'day') === day;
            for (const o of [m.img, m.txt, m.bg, ...(m.extra ?? [])]) o?.setAlpha(on ? 1 : 0.35);
            const tw = m.img.getData('pulse') as Phaser.Tweens.Tween | undefined;
            if (on && day !== null && !tw && this.scene)
                m.img.setData(
                    'pulse',
                    this.scene.tweens.add({
                        targets: m.img,
                        scale: m.s0 * 1.15,
                        duration: 700,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    }),
                );
            if ((!on || day === null) && tw) {
                tw.remove();
                m.img.setData('pulse', undefined).setScale(m.s0);
            }
        }
        return this;
    }

    /** Teinte d'ambiance : la nuit, la carte bleuit. */
    setNight(on: boolean) {
        this.nightOn = on;
        const night = 0x9aa6ff;
        // teinte propre d'un élément (badge de tir vert…) multipliée par la teinte de nuit
        const mul = (a: number, b: number) =>
            (((((a >> 16) & 255) * ((b >> 16) & 255)) / 255) << 16) |
            (((((a >> 8) & 255) * ((b >> 8) & 255)) / 255) << 8) |
            (((a & 255) * (b & 255)) / 255);
        this.front.each((o: Phaser.GameObjects.GameObject) => {
            if (o === this.veil) return;
            const base = (o.getData?.('tint') as number | undefined) ?? 0xffffff;
            (o as unknown as { setTint?: (c: number) => void }).setTint?.(on ? mul(base, night) : base);
        });
        return this;
    }

    private poisonTag?: Phaser.GameObjects.Container;
    /** Voile verdâtre et bulles de poison qui montent en boucle (au-dessus de l'illustration, sous les badges). */
    private poisonFx?: Phaser.GameObjects.Container;
    /** Empoisonnée : voile vert sur la carte, bulles qui montent, pastille (goutte + tours restants) en haut au centre ; 0 = aucune. */
    setPoison(turns: number) {
        if (!turns) {
            this.poisonTag?.setVisible(false);
            this.poisonFx?.setVisible(false);
            return this;
        }
        const scene = this.scene,
            cw = this.cardW,
            ch = this.cardH;
        if (!this.poisonFx) {
            ensureBubble(scene);
            const veil = scene.add.graphics(),
                r = cw * 0.07;
            veil.fillStyle(0x3fbf2a, 0.2).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, r);
            veil.fillGradientStyle(0x6dff3a, 0x6dff3a, 0x2f9a18, 0x2f9a18, 0, 0, 0.42, 0.42).fillRect(
                -cw / 2 + r * 0.3,
                0,
                cw - r * 0.6,
                ch / 2 - r * 0.3,
            );
            veil.lineStyle(cw * 0.025, 0x8dff5a, 0.85).strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, r);
            const parts: Phaser.GameObjects.GameObject[] = [veil];
            // bulles : chacune monte du bas de la carte, grossit, apparaît puis s'efface, et repart d'ailleurs
            const y0 = ch * 0.4,
                y1 = -ch * 0.32;
            for (let i = 0; i < 7; i++) {
                const b = scene.add.image((Math.random() - 0.5) * cw * 0.75, y0, 'bulle').setAlpha(0);
                const size = cw * (0.07 + Math.random() * 0.07);
                b.setDisplaySize(size, size);
                const s0 = b.scale;
                scene.tweens.add({
                    targets: b,
                    y: { from: y0, to: y1 },
                    duration: 1500 + Math.random() * 900,
                    delay: i * 260,
                    repeat: -1,
                    ease: 'Sine.in',
                    onRepeat: () => {
                        b.x = (Math.random() - 0.5) * cw * 0.75;
                    },
                    onUpdate: () => {
                        const t = (y0 - b.y) / (y0 - y1);
                        b.setAlpha(Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.95).setScale(
                            s0 * (0.7 + t * 0.6),
                        );
                    },
                });
                parts.push(b);
            }
            this.poisonFx = scene.add.container(0, 0, parts);
            this.front.addAt(this.poisonFx, this.front.getIndex(this.veil ?? this.frame) + 1);
            scene.tweens.add({
                targets: veil,
                alpha: { from: 1, to: 0.55 },
                duration: 900,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        if (!this.poisonTag) {
            // pastille de poison peinte + tours restants (gros chiffre cerclé de vert foncé), lueur verte derrière
            const s = cw * 0.44;
            const glow = scene.add
                .image(0, 0, 'spark')
                .setTint(0x7dff4a)
                .setBlendMode('ADD')
                .setDisplaySize(s * 2.2, s * 2.2)
                .setAlpha(0.7);
            const ico = scene.add.image(0, 0, 'badge_poison').setDisplaySize(s, s);
            const n = rawText(scene, s * 0.3, s * 0.24, '', {
                fontFamily: FONT,
                fontSize: `${Math.round(s * 0.5)}px`,
                color: '#ffffff',
                stroke: '#0b2a05',
                strokeThickness: Math.max(4, Math.round(s * 0.11)),
            }).setOrigin(0.5);
            this.poisonTag = scene.add.container(-cw / 2 + s * 0.42, -ch / 2 + s * 0.42, [glow, ico, n]); // coin haut gauche : libre sur les cartes du plateau
            this.front.add(this.poisonTag);
            scene.tweens.add({
                targets: this.poisonTag,
                scale: 1.12,
                duration: 600,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        (this.poisonTag.list[2] as Phaser.GameObjects.Text).setText(String(turns));
        this.front.bringToTop(this.poisonTag); // toujours lisible, même par-dessus le « zzz »
        this.poisonTag.setVisible(true);
        this.poisonFx.setVisible(true);
        return this;
    }

    /** Carte posée sur la défausse : sans badges ATQ / PV ni icônes d'état (poison, mots-clés). */
    hideStats() {
        this.unprint();
        for (const o of this.statParts) o.setVisible(false);
        this.kwBox?.setVisible(false);
        this.poisonTag?.setVisible(false);
        this.poisonFx?.setVisible(false);
        this.zzz?.setVisible(false);
        this.zzzHalo?.setVisible(false);
        return this;
    }

    /** Icônes des mots-clés actifs (colonne en haut à droite). */
    setKeywords(icons: string[]) {
        this.scene.tweens.killTweensOf(this.kwBox.list);
        this.kwBox.removeAll(true);
        // chaque icône sur une pastille sombre cerclée d'or : elle se détache de n'importe quelle illustration ;
        // le Rempart (créature à abattre en premier) a en plus une lueur dorée qui respire
        const s = this.cardW * 0.23,
            sc = this.scene;
        icons.forEach((k, i) => {
            const y = i * s * 1.12,
                g = discImage(sc, 0, y, s, KEYWORD_DISC(k === 'rempart'));
            if (k === 'rempart') {
                const glow = sc.add
                    .image(0, y, 'spark')
                    .setTint(0xffc23a)
                    .setBlendMode('ADD')
                    .setDisplaySize(s * 2, s * 2)
                    .setAlpha(0.75);
                this.kwBox.add(glow);
                sc.tweens.add({
                    targets: glow,
                    alpha: 0.35,
                    scale: glow.scale * 0.85,
                    duration: 800,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            }
            this.kwBox.add([g, sc.add.image(0, y, `i_${k}`).setDisplaySize(s * 0.8, s * 0.8)]);
        });
        return this;
    }

    /** Carte vue en grand qu'on attrape et fait pivoter du doigt (ou à la souris), comme une vraie carte sous la lumière.
     *  La carte est rendue chaque image dans une texture, affichée sur un maillage pivoté en vraie perspective 3D ;
     *  un reflet glisse selon l'angle, et la carte revient à plat quand on la lâche.
     *  `hint` : la carte flotte d'elle-même, lentement et sans cesse (elle montre qu'on peut la faire pivoter). */
    enableTilt(hint = false) {
        const scene = this.scene,
            w = this.cardW,
            h = this.cardH;
        ensureFoil(scene);
        const glare = scene.add
            .tileSprite(0, 0, w * 0.94, h * 0.96, 'foil_glare')
            .setBlendMode('ADD')
            .setAlpha(0);
        glare.tileScaleX = glare.tileScaleY = w / 300;
        this.front.addAt(glare, this.front.getIndex(this.frame) + 1);
        // zone de rendu (marge pour le liseré et les badges qui débordent)
        const big = !this.compact && FULL_PRISM.has(this.card.id); // prismatique : couronne et halo débordent bien plus haut
        const MW = w * (big ? 1.5 : 1.3),
            MH = h * (big ? 1.45 : 1.2);
        // icônes en relief (coût, type, ATQ, PV) : posées SUR la carte, elles ne bougent jamais par rapport à elle (même
        // perspective) ; leurs socles reçoivent une fine tranche (couches sombres décalées vers le bas à droite : lumière en
        // haut à gauche) et une ombre de contact collée dessous. (Un glissement selon l'angle, essayé avant, les faisait
        // paraître flotter au-dessus de la carte.)
        const NL = 4,
            ex = w * 0.004,
            ey = w * 0.006;
        const BASES = new Set(['gemme_cout', 'medaillon', 'badge_atq', 'badge_tir', 'badge_pv', 'badge_sort']);
        const pops = this.pops.filter((o) => o.active && this.front.exists(o)) as (
            Phaser.GameObjects.Image | Phaser.GameObjects.Text
        )[];
        const items = pops.map((o) => {
            const it = {
                o,
                bx: o.x,
                by: o.y,
                sh: null as Phaser.GameObjects.Image | null,
                layers: [] as Phaser.GameObjects.Image[],
            };
            if (o instanceof Phaser.GameObjects.Image && BASES.has(o.texture.key)) {
                const copy = (tint: number, a: number) =>
                    scene.add
                        .image(o.x, o.y, o.texture.key, o.frame.name)
                        .setScale(o.scaleX, o.scaleY)
                        .setTint(tint)
                        .setTintMode(Phaser.TintModes.FILL)
                        .setAlpha(a);
                it.sh = copy(0x000000, 0.3);
                for (let l = 0; l < NL; l++)
                    it.layers.push(
                        copy(
                            Phaser.Display.Color.GetColor(
                                0x1a + ((0x5a - 0x1a) * l) / (NL - 1),
                                0x12 + ((0x44 - 0x12) * l) / (NL - 1),
                                0x08 + ((0x26 - 0x08) * l) / (NL - 1),
                            ),
                            1,
                        ),
                    );
                this.front.addAt([it.sh, ...it.layers], this.front.getIndex(o)); // sous l'icône
            }
            return it;
        });
        const placePops = () => {
            for (const it of items) {
                it.o.setPosition(it.bx, it.by);
                it.sh?.setPosition(it.bx + ex * 1.6, it.by + ey * 1.6).setVisible(it.o.visible);
                it.layers.forEach((im, l) => {
                    const t = (NL - l) / NL;
                    im.setPosition(it.bx + ex * t, it.by + ey * t).setVisible(it.o.visible);
                });
            }
        };
        // épaisseur (≈ 3 mm sur une vraie carte), cachée derrière le cadre : rentrée du retrait de ses côtés (drapés
        // des Squelettes, tresses des Nains…), sinon elle dépasse tout autour comme un épais liseré
        const fk = this.frame.texture.key,
            [sx, sy] = frameScale(fk),
            [ix0, iy0] = FRAME_INSET[fk] ?? [0, 0];
        const ix = Math.max(0, 0.5 - (0.5 - ix0) * sx),
            iy = Math.max(0, 0.5 - (0.5 - iy0) * sy); // retrait ramené à la carte (cadre agrandi)
        const EW = w * (1 - 2 * ix - 0.03),
            EH = h * (1 - 2 * iy - 0.03);
        const sil = roundedSilhouette(scene, EW, EH, w * 0.07);

        // rendu 3D commun (paquets, cartes) : on la fait pivoter dans tous les sens, elle garde son élan, se pose sur
        // une face (son dos de l'autre côté) ; la carte elle-même, cachée, mène position, taille et opacité
        const sync = () => {
            if (!this.active) return;
            card3d.x = this.x;
            card3d.y = this.y;
            card3d.scale = this.scaleX;
            card3d.setAlpha(this.alpha);
            zone.setPosition(this.x, this.y);
        };
        scene.events.on('update', sync);
        placePops();
        this.back.setVisible(false);
        const card3d = new Tilt3D(scene, this.x, this.y, MW, MH, this.front, this.back, this.depth, {
            silhouette: sil,
            depth: w * 0.04,
            colors: [0x15110a, 0x2c2417, 0x4a3e2c, 0x5a4c36], // tranche sombre et neutre (la rareté se voit au halo)
        });
        sil.destroy();
        const zone = scene.add
            .zone(this.x, this.y, w, h)
            .setDepth(this.depth + 1)
            .setInteractive({ useHandCursor: true });
        this.setVisible(false);

        // flottement (`hint`) : la carte dérive lentement et sans cesse, comme en apesanteur. Inclinaison et petite
        // montée ou descente suivent des ondes lentes de périodes différentes (le mouvement ne se répète jamais à
        // l'identique) ; on peut toujours l'attraper, elle se remet à flotter quand on la lâche
        const phase = [Math.random(), Math.random(), Math.random(), Math.random()].map((v) => v * Math.PI * 2);
        let held = false;
        const MAX = 0.55;
        const sway = () => {
            if (held) return;
            if (!hint) {
                card3d.tx = 0;
                card3d.ty = 0;
                return;
            }
            const t = scene.time.now / 1000;
            card3d.ease = 400;
            card3d.ty = MAX * (0.26 * Math.sin(t * 0.55 + phase[0]) + 0.08 * Math.sin(t * 1.3 + phase[1]));
            card3d.tx = -MAX * (0.16 * Math.sin(t * 0.42 + phase[2]) + 0.05 * Math.sin(t * 1.1 + phase[3]));
            card3d.bob = Math.sin(t * 0.8 + phase[1]) * h * 0.012;
        };
        // reflet : bande de lumière qui traverse selon l'angle
        const shine = () => {
            const ax = card3d.ax,
                ay = Math.sin(card3d.ay + card3d.spin);
            glare.setAlpha(Math.min(0.7, Math.hypot(ax, ay) * 1.4));
            glare.tilePositionX = -ay * 420 + ax * 120;
            glare.tilePositionY = ax * 300;
            if (this.sheen) this.sheen.tilePositionY = ax * 200;
        };
        const tick = () => {
            if (!this.active) return;
            sway();
            shine();
        };
        scene.events.on('update', tick);

        zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
            held = true;
            card3d.dragStart(p.worldX, p.worldY);
        });
        const onMove = (p: Phaser.Input.Pointer) => {
            if (held && p.isDown) card3d.dragTo(p.worldX, p.worldY);
        };
        const onUp = () => {
            if (!held) return;
            held = false;
            card3d.dragEnd();
        };
        scene.input.on('pointermove', onMove);
        scene.input.on('pointerup', onUp);
        this.once('destroy', () => {
            scene.input.off('pointermove', onMove);
            scene.input.off('pointerup', onUp);
            scene.events.off('update', tick);
            scene.events.off('update', sync);
            card3d.destroy(true);
            zone.destroy();
        });
        return this;
    }

    /** Affiche le bouclier d'Armure sur les PV (avec un éclat quand il apparaît). */
    setArmor(on: boolean) {
        const a = this.armorIcon;
        if (!a || a.visible === on) return this;
        a.setVisible(on);
        if (on) {
            const sc = a.scale;
            a.setScale(sc * 1.8).setAlpha(0);
            this.scene.tweens.add({ targets: a, scale: sc, alpha: 1, duration: 300, ease: 'Back.out' });
        }
        return this;
    }

    /**
     * Lueur d'état autour de la carte (null : aucune). `pulse` : respiration lente.
     * Image d'un halo blanc cuit une seule fois (voir glowTex), teintée de la couleur voulue : un Graphics par carte,
     * retracé à chaque image, faisait ramer et chauffer les téléphones dès que beaucoup de cartes étaient jouables.
     *
     * @param color couleur du halo, ou null pour l'éteindre
     * @param pulse true : le halo respire doucement
     */
    setGlow(color: number | null, pulse = false) {
        this.glowTween?.remove();
        this.glowTween = null;
        if (color === null) {
            this.halo?.setVisible(false);
            return this;
        }
        if (!this.halo) {
            this.halo = this.scene.add.image(0, 0, glowTex(this.scene)).setScale(this.cardW / GLOW_REF);
            this.addAt(this.halo, 0);
        }
        const halo = this.halo.setTint(color).setVisible(true).setAlpha(1);
        if (pulse)
            this.glowTween = this.scene.tweens.add({
                targets: halo,
                alpha: 0.35,
                duration: 750,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        return this;
    }

    /** Assombrit la carte (injouable, non retenue…) sans la rendre transparente. */
    setDim(on: boolean) {
        if (!this.sleepVeil) this.dimmed = on;
        const show = on || this.sleepVeil;
        if (show && !this.veil) {
            // Image (et non Graphics) : reste dans l'ordre de rendu de la carte quand les cartes se chevauchent.
            // Le voile ne couvre que l'illustration et le cadre (juste au-dessus d'eux) ; badges et textes, qui débordent
            // du cadre, sont atténués eux-mêmes : pas de badge à moitié dans l'ombre.
            // silhouette exacte du cadre (pas un rectangle : il dépasserait en noir dans les creux du cadre) ; l'illustration,
            // dans le trou de la fenêtre, est assombrie par sa teinte
            this.veil = this.scene.add
                .image(this.frame.x, this.frame.y, this.frame.texture.key)
                .setDisplaySize(this.frame.displayWidth, this.frame.displayHeight)
                .setTint(0x000000)
                .setTintMode(Phaser.TintModes.FILL)
                .setAlpha(0.55);
            this.front.addAt(this.veil, this.front.getIndex(this.frame) + 1);
        }
        this.veil?.setVisible(show);
        // même assombrissement que le voile (noir à 55 %) : teinte grise sur l'illustration
        // (teinte de base de l'illustration, que la nuit multiplie : voir setNight)
        if (this.art) {
            const t = show ? 0x737373 : 0xffffff;
            this.art.setData('tint', t).setTint(this.nightOn ? (show ? 0x6f77b7 : 0x9aa6ff) : t);
        }
        if (this.veil) {
            const from = this.front.getIndex(this.veil) + 1;
            this.front.list.slice(from).forEach((o) => {
                if (
                    o !== this.zzz &&
                    o !== this.zzzHalo &&
                    o !== this.spentTag &&
                    o !== this.poisonTag &&
                    o !== this.poisonFx
                )
                    (o as unknown as { setAlpha(a: number): void }).setAlpha(show ? 0.5 : 1);
            });
        }
        if (this.bakedImg) this.bakeFront(); // face cuite : redessinée avec son nouvel aspect
        return this;
    }

    /**
     * Retourne la carte face visible (ou face cachée), avec un demi-tour animé. C'est la face qui tourne, pas la carte :
     * la carte peut voler et changer de taille en même temps sans que les deux animations se disputent son échelle.
     */
    async flip(toFaceDown = false, d = 170) {
        if (this.faceDown === toFaceDown) return;
        const leaving = toFaceDown ? this.front : this.back;
        const coming = toFaceDown ? this.back : this.front;

        await tween(this.scene, { targets: leaving, scaleX: 0, duration: d, ease: 'Sine.in' });
        this.faceDown = toFaceDown;
        leaving.setVisible(false).setScale(1);
        coming.setVisible(true).setScale(0, 1);
        await tween(this.scene, { targets: coming, scaleX: 1, duration: d, ease: 'Sine.out' });
    }
}

const KW_NAME: Record<string, string> = {
    raid: L('Raid', 'Charge'),
    venin: L('Venin', 'Venom'),
    perforant: L('Perforant', 'Piercing'),
    armure: L('Armure', 'Armor'),
    rempart: L('Rempart', 'Bulwark'),
};
const KW_HELP: Record<string, string> = {
    raid: L('attaque dès son arrivée', 'attacks as soon as it arrives'),
    venin: L(
        'empoisonne ce qu’il blesse : −1 PV par tour pendant 3 tours',
        'poisons what it wounds: −1 HP per turn for 3 turns',
    ),
    perforant: L(
        'l’excédent de dégâts traverse : la carte derrière, puis le Cœur',
        'excess damage goes through: the card behind, then the Heart',
    ),
    armure: L('absorbe entièrement le prochain dégât', 'fully absorbs the next damage'),
    rempart: L('doit être attaqué en premier', 'must be attacked first'),
};

/** Aperçu en grand d'une carte (appui long) : carte agrandie + détails. Retourne la fonction qui le ferme. */
/** `st` : valeurs du moment (créature en main ou en jeu), sinon celles de la carte. */
export function showPreview(
    scene: Phaser.Scene,
    id: string,
    depth = 1000,
    st?: { atk: number; hp: number; hurt?: boolean },
): () => void {
    const c = CARD_BY_ID[id];
    const W = GW,
        H = GH;
    const dim = scene.add
        .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.78)
        .setDepth(depth)
        .setAlpha(0);
    // la carte (avec son cadre qui déborde) et les lignes d'info doivent tenir dans l'écran, en paysage comme en portrait
    const cw = Math.min(560, (H * 0.6) / RATIO),
        cy = H * 0.06 + (cw * RATIO * 1.1) / 2;
    const big = new CardView(scene, id, cw)
        .setPosition(W / 2, cy)
        .setDepth(depth + 1)
        .setScale(0.6)
        .setAlpha(0);
    if (st && c.kind === 'creature') big.setStats(st.atk, st.hp, !!st.hurt);
    const lines = [
        c.kind === 'spell'
            ? L('Sort', 'Spell')
            : L(
                  `Créature · ${st?.atk ?? c.atk} ATQ / ${st?.hp ?? c.hp} PV`,
                  `Creature · ${st?.atk ?? c.atk} ATK / ${st?.hp ?? c.hp} HP`,
              ) + (c.tags.length ? ` · ${c.tags.map((t) => TAG_FR[t] ?? t).join(', ')}` : ''),
        c.collectible
            ? L(`Coût : ${c.cost} Lueur`, `Cost: ${c.cost} Glimmer`)
            : L('Carte invoquée (hors deck)', 'Summoned card (not in deck)'),
        ...c.keywords.map((k) => L(`${KW_NAME[k]} : ${KW_HELP[k]}.`, `${KW_NAME[k]}: ${KW_HELP[k]}.`)),
    ];
    const info = scene.add
        .text(W / 2, cy + cw * RATIO * 0.55 + 36, lines.join('\n'), {
            ...BODY_STYLE,
            fontSize: H < 1200 ? '28px' : '36px',
            color: '#efe8d8',
            align: 'center',
            lineSpacing: 8,
            stroke: '#000',
            strokeThickness: 5,
            wordWrap: { width: W * 0.86 },
        })
        .setOrigin(0.5, 0)
        .setDepth(depth + 1)
        .setAlpha(0);
    // carte + lignes d'info centrées ensemble dans la hauteur de l'écran (sans remonter au-dessus de la marge du haut)
    const cardBox = cw * RATIO * 1.1,
        top = Math.max(H * 0.04, (H - (cardBox + 36 + info.height)) / 2);
    big.setY(top + cardBox / 2);
    info.setY(top + cardBox / 2 + cw * RATIO * 0.55 + 36);
    scene.tweens.add({ targets: [dim, info], alpha: 1, duration: 140 });
    scene.tweens.add({
        targets: big,
        alpha: 1,
        scale: 1,
        duration: 200,
        ease: 'Back.out',
        onComplete: () => {
            if (big.active) big.enableTilt();
        },
    });
    // filet de sécurité : Échap referme toujours l'aperçu, même si le geste qui devait le fermer s'est perdu
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        scene.input.keyboard?.off('keydown-ESC', close);
        scene.tweens.add({
            targets: [dim, big, info],
            alpha: 0,
            duration: 120,
            onComplete: () => {
                dim.destroy();
                big.destroy();
                info.destroy();
            },
        });
    };
    scene.input.keyboard?.on('keydown-ESC', close);
    scene.events.once('shutdown', () => scene.input.keyboard?.off('keydown-ESC', close));
    return close;
}

/**
 * Aperçu d'une carte qui reste ouvert jusqu'au prochain toucher (où que ce soit).
 *
 * @param onClose  appelé à la fermeture
 * @returns le voile qui bloque l'écran pendant l'aperçu
 */
export function openPreview(scene: Phaser.Scene, id: string, depth: number, onClose: () => void = () => undefined) {
    sfx('click');
    const close = showPreview(scene, id, depth);
    const veil = scene.add
        .rectangle(GW / 2, GH / 2, GW, GH, 0, 0)
        .setDepth(depth + 210)
        .setInteractive();
    // pas tout de suite : le toucher qui ouvre l'aperçu le refermerait
    scene.time.delayedCall(50, () =>
        veil.once('pointerup', () => {
            close();
            veil.destroy();
            onClose();
        }),
    );
    return veil;
}

/** Tap court → onTap ; appui long → aperçu de la carte jusqu'au relâchement. Un glisser annule les deux.
 *  `tapAfterHold` : au relâchement d'un appui long, l'aperçu se ferme ET le tap est joué (carte de la main :
 *  elle est sélectionnée, les emplacements s'allument, on peut la poser directement).
 *  L'aperçu se ferme aussi au prochain appui n'importe où (sans bloquer ce geste) et si le système annule le
 *  toucher (appui long sur tablette : iOS / Android envoient souvent « touchcancel » au lieu du relâchement).
 *  `holdMs` : durée de l'appui long, fixe ou calculée à chaque appui (choix d'une cible : bien plus longue, pour
 *  qu'un toucher un peu lent sur la cible reste un tap). */
export function tapOrHold(
    obj: Phaser.GameObjects.GameObject,
    id: () => string,
    onTap: (afterHold?: boolean) => void,
    holdMs: number | (() => number) = 380,
    tapAfterHold = false,
    preview?: () => () => void,
    stats?: () => { atk: number; hp: number; hurt?: boolean } | undefined,
) {
    const scene = obj.scene;
    let timer: Phaser.Time.TimerEvent | null = null;
    let close: (() => void) | null = null;
    let start = { x: 0, y: 0 },
        moved = false,
        down = false;
    const shut = () => {
        if (close) {
            close();
            close = null;
        }
    };
    obj.on('pointerdown', (p: Phaser.Input.Pointer) => {
        down = true;
        moved = false;
        start = { x: p.worldX, y: p.worldY };
        // bataille à la souris : pas d'aperçu par appui long (le survol montre déjà la carte en grand) ; sinon un clic
        // un peu appuyé ouvrait l'aperçu, et le relâchement ne faisait que le refermer (sort lancé au 2e clic seulement)
        if (!p.wasTouch && !preview && scene.scene.key === 'play') return;
        const delay = typeof holdMs === 'function' ? holdMs() : holdMs;
        timer = scene.time.delayedCall(delay, () => {
            // la carte a pu être détruite pendant l'appui (main redessinée…) : plus personne ne fermerait l'aperçu
            if (down && !moved && obj.active && !close)
                close = preview ? preview() : showPreview(scene, id(), 1000, stats?.());
        });
    });
    obj.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (down && Math.hypot(p.worldX - start.x, p.worldY - start.y) > TAP_SLOP) {
            moved = true;
            timer?.remove();
            shut();
        }
    });
    const end = (tap: boolean) => {
        if (!down) return;
        down = false;
        timer?.remove();
        if (close) {
            shut();
            if (tap && tapAfterHold && obj.active) onTap(true);
            return;
        }
        if (tap && !moved) onTap();
    };
    obj.on('pointerup', () => end(true));
    obj.on('pointerupoutside', () => end(false));
    const onUp = () => {
        if (close) {
            shut();
            down = false;
        }
    };
    // nouvel appui alors que l'aperçu est ouvert : il se ferme, même si le relâchement précédent s'est perdu
    // (« down » resté vrai) ; l'objet reçoit son pointerdown avant la scène, son nouvel appui long reste valable
    const onDown = () => {
        if (close) shut();
    };
    const cancel = () => {
        timer?.remove();
        down = false;
        shut();
    };
    scene.input.on('pointerup', onUp);
    scene.input.on('pointerdown', onDown);
    const canvas = scene.game.canvas;
    canvas.addEventListener('touchcancel', cancel);
    canvas.addEventListener('pointercancel', cancel);
    obj.once('destroy', () => {
        scene.input?.off('pointerup', onUp);
        scene.input?.off('pointerdown', onDown);
        canvas.removeEventListener('touchcancel', cancel);
        canvas.removeEventListener('pointercancel', cancel);
        timer?.remove();
        down = false;
        shut();
    });
}
