// Effets d'attaque typés (voir elements.ts) : projectile qui part de la carte vers sa cible, puis éclat d'impact.
//   shoot(scène, type, de, vers)  — vol (arc, rotation selon la trajectoire, traînée colorée), puis impact()
//   impact(scène, type, x, y)     — éclat propre au type (flammes, givre, poison, ombre…), étincelles, son
// Images : art/planches/projectiles-01 et impacts-01 (fond magenta détouré) ; repli sur une étincelle teintée.

import type * as Phaser from 'phaser';
import { sfx } from './audio.ts';
import { fx, ms, reducedMotion, shake, sparks } from './ui.ts';
import type { Elem } from './elements.ts';

interface Spec {
    proj: string | null; // image du projectile (orientée vers la droite) ; null : éclair instantané
    hit: string; // éclat d'impact
    col: number; // teinte de la traînée et des étincelles
    size: number; // largeur du projectile (px)
    ms: number; // durée du vol
    lift: number; // hauteur de l'arc
    spin?: boolean; // tournoie (hachette)
    glow?: boolean; // projectile lumineux (mélange additif de la traînée)
    tint?: number; // teinte du projectile (flèche empoisonnée)
    go: string;
    boom: string; // sons : départ, impact
}

const S: Record<Elem, Spec> = {
    fleche: {
        proj: 'fx_fleche',
        hit: 'fx_impact',
        col: 0xfff0c0,
        size: 120,
        ms: 260,
        lift: 70,
        go: 'tir_fleche',
        boom: 'arrow',
    },
    fleche_feu: {
        proj: 'proj_fleche_feu',
        hit: 'fx_brasier',
        col: 0xff8a30,
        size: 130,
        ms: 280,
        lift: 70,
        glow: true,
        go: 'tir_fleche',
        boom: 'arrow',
    },
    fleche_poison: {
        proj: 'fx_fleche',
        hit: 'fx_poison',
        col: 0x90ff50,
        size: 120,
        ms: 260,
        lift: 70,
        tint: 0x9dff70,
        go: 'tir_fleche',
        boom: 'arrow',
    },
    // tirs de pistolet / mousquet : même vol, même explosion et même son que le boulet de canon (demande joueur)
    balle: {
        proj: 'proj_boulet',
        hit: 'fx_explosion',
        col: 0xb0a090,
        size: 90,
        ms: 440,
        lift: 220,
        go: 'swing',
        boom: 'canon',
    },
    boulet: {
        proj: 'proj_boulet',
        hit: 'fx_explosion',
        col: 0xb0a090,
        size: 90,
        ms: 440,
        lift: 220,
        go: 'swing',
        boom: 'canon',
    },
    hache: {
        proj: 'proj_hache',
        hit: 'fx_hache',
        col: 0xe0d0b0,
        size: 90,
        ms: 360,
        lift: 140,
        spin: true,
        go: 'swing',
        boom: 'hache_corps',
    },
    crachat: {
        proj: 'proj_crachat',
        hit: 'fx_poison',
        col: 0x90ff50,
        size: 110,
        ms: 340,
        lift: 110,
        go: 'poison',
        boom: 'splat',
    },
    feu: {
        proj: 'proj_feu',
        hit: 'fx_brasier',
        col: 0xff7a20,
        size: 140,
        ms: 340,
        lift: 90,
        glow: true,
        go: 'feu_lancer',
        boom: 'sort_feu',
    },
    glace: {
        proj: 'proj_glace',
        hit: 'fx_givre',
        col: 0xa8e8ff,
        size: 130,
        ms: 300,
        lift: 60,
        glow: true,
        go: 'glace_lancer',
        boom: 'sort_glace',
    },
    poison: {
        proj: 'proj_poison',
        hit: 'fx_poison',
        col: 0x90ff50,
        size: 110,
        ms: 380,
        lift: 120,
        go: 'poison',
        boom: 'splat',
    },
    foudre: {
        proj: null,
        hit: 'fx_foudre',
        col: 0xfff6a0,
        size: 0,
        ms: 160,
        lift: 0,
        glow: true,
        go: 'foudre_lancer',
        boom: 'sort_foudre',
    },
    arcane: {
        proj: 'proj_arcane',
        hit: 'fx_arcane',
        col: 0x7fc8ff,
        size: 110,
        ms: 360,
        lift: 120,
        glow: true,
        go: 'arcane_lancer',
        boom: 'sort_arcane',
    },
    sacre: {
        proj: 'proj_sacre',
        hit: 'fx_lumiere',
        col: 0xffe08a,
        size: 110,
        ms: 380,
        lift: 140,
        glow: true,
        go: 'sacre_lancer',
        boom: 'sort_sacre',
    }, // le coup sacré au corps à corps ajoute poing + bénédiction (holyStrike)
    ombre: {
        proj: 'proj_ombre',
        hit: 'fx_ombre',
        col: 0x9a7aff,
        size: 120,
        ms: 400,
        lift: 120,
        glow: true,
        go: 'ombre_lancer',
        boom: 'sort_ombre',
    },
    nature: {
        proj: 'proj_nature',
        hit: 'fx_feuilles',
        col: 0x8fe070,
        size: 110,
        ms: 380,
        lift: 120,
        glow: true,
        go: 'nature_lancer',
        boom: 'sort_nature',
    },
    physique: { proj: null, hit: 'fx_epee', col: 0xffe0a0, size: 60, ms: 300, lift: 100, go: 'swing', boom: 'hit' },
};

const DEPTH = 945;
const has = (s: Phaser.Scene, k: string | null) => !!k && s.textures.exists(k);
const wait = (s: Phaser.Scene, ms: number) => new Promise<void>((r) => s.time.delayedCall(ms, r));

/** Éclat d'impact du type, à (x, y). `size` : taille de la cible (largeur d'une carte du plateau). */
/** Victime d'une flèche : voix humaine (femme ou homme au hasard), voix de monstre, ou Cœur de cristal (sans voix). */
export type Victim = 'humain' | 'monstre' | 'coeur';
const boomOf = (e: Elem, v?: Victim) =>
    (e === 'fleche' || e === 'fleche_feu' || e === 'fleche_poison') && v ? `arrow_${v}` : S[e].boom;

/** Coup sacré (corps à corps) : au choc s'ajoutent le coup de poing, puis la bénédiction qui résonne juste après. */
function holyStrike(s: Phaser.Scene) {
    sfx('poing', 0.03); // léger décalage : sinon le filtre « un seul impact à la fois » l'avale derrière le choc
    sfx('bless', 0.11);
    void s;
}

export function impact(
    s: Phaser.Scene,
    e: Elem,
    x: number,
    y: number,
    size = 200,
    victim?: Victim,
    boom?: string | null,
    hitKey?: string,
) {
    if (e === 'balle') e = 'boulet'; // pistolet / mousquet : exactement comme le boulet de canon
    const sp = S[e];
    if (reducedMotion) {
        if (boom !== null) {
            sfx(boom ?? boomOf(e, victim));
            if (e === 'fleche_feu') sfx('evt_e_terre_brulee');
            if (e === 'fleche_poison') sfx('splat');
            if (e === 'sacre' && boom === 'hit') holyStrike(s);
        }
        return;
    }
    // éclat imposé (coup au corps à corps : épée, poing, hache…), sinon celui du type
    const key = hitKey && has(s, hitKey) ? hitKey : has(s, sp.hit) ? sp.hit : 'fx_impact';
    fx(s, key, x, y, size * (e === 'boulet' || e === 'feu' || e === 'foudre' ? 1.5 : 1.3), 0, false); // un seul son : celui du type
    sparks(s, x, y, sp.col, e === 'boulet' ? 26 : 18, e === 'boulet' ? 560 : 420);
    if (e === 'glace') {
        // éclats de givre qui retombent, halo froid
        const ring = s.add
            .circle(x, y, size * 0.45)
            .setStrokeStyle(8, 0xd8f6ff)
            .setDepth(DEPTH)
            .setScale(0.3)
            .setBlendMode('ADD');
        s.tweens.add({
            targets: ring,
            scale: 1.6,
            alpha: 0,
            duration: 520,
            ease: 'Sine.out',
            onComplete: () => ring.destroy(),
        });
    } else if (e === 'feu' || e === 'fleche_feu' || e === 'boulet') {
        // braises qui montent
        const em = s.add
            .particles(x, y, 'spark', {
                x: { min: -size * 0.4, max: size * 0.4 },
                speedY: { min: -240, max: -90 },
                speedX: { min: -30, max: 30 },
                lifespan: { min: 400, max: 800 },
                scale: { start: 0.7, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [0xff7a20, 0xffd060],
                blendMode: 'ADD',
                frequency: 25,
            })
            .setDepth(DEPTH);
        s.time.delayedCall(500, () => em.stop());
        s.time.delayedCall(1400, () => em.destroy());
    } else if (e === 'poison' || e === 'crachat' || e === 'fleche_poison') {
        // gouttes vertes qui coulent
        const em = s.add
            .particles(x, y, 'spark', {
                x: { min: -size * 0.35, max: size * 0.35 },
                speedY: { min: 40, max: 140 },
                gravityY: 300,
                lifespan: { min: 400, max: 700 },
                scale: { start: 0.6, end: 0.2 },
                alpha: { start: 0.9, end: 0 },
                tint: [0x90ff50, 0x50c030],
                frequency: 30,
            })
            .setDepth(DEPTH);
        s.time.delayedCall(450, () => em.stop());
        s.time.delayedCall(1300, () => em.destroy());
    }
    shake(s, e === 'boulet' ? 0.006 : e === 'physique' || e === 'hache' ? 0.003 : 0.002);
    if (boom !== null) sfx(boom ?? boomOf(e, victim));
    if (e === 'sacre' && boom === 'hit') holyStrike(s); // coup sacré au corps à corps : le choc, le poing et la bénédiction
    if (e === 'fleche_feu' && boom !== null) sfx('evt_e_terre_brulee'); // la flèche enflammée embrase : même brasier que Terre brûlée
    if (e === 'fleche_poison' && boom !== null) sfx('splat'); // la flèche empoisonnée éclabousse : même splash que le venin
}

/** Lance le projectile du type de (fx, fy) vers (tx, ty), puis l'impact. Se résout à l'impact. */
export async function shoot(
    s: Phaser.Scene,
    e: Elem,
    fx0: number,
    fy0: number,
    tx: number,
    ty: number,
    size = 200,
    delay = 0,
    victim?: Victim,
) {
    if (e === 'balle') e = 'boulet'; // pistolet / mousquet : exactement comme le boulet de canon
    const sp = S[e];
    if (delay) await wait(s, delay);
    // boulet : la détonation part au tir (départ du boulet), pas à l'arrivée ; l'impact reste muet
    const fire = e === 'boulet';
    sfx(fire && !reducedMotion ? boomOf(e, victim) : sp.go);
    if (reducedMotion) {
        impact(s, e, tx, ty, size, victim);
        return;
    }
    if (e === 'foudre') {
        await bolt(s, fx0, fy0, tx, ty, sp.col);
        impact(s, e, tx, ty, size, victim);
        return;
    }
    const key = has(s, sp.proj) ? sp.proj! : 'spark';
    const p = s.add.image(fx0, fy0, key).setDepth(DEPTH + 2);
    if (key === 'spark') p.setTint(sp.col).setBlendMode('ADD').setDisplaySize(60, 60);
    else {
        p.setScale(sp.size / p.width);
        if (sp.tint) p.setTint(sp.tint);
    }
    const trail = s.add
        .particles(0, 0, 'spark', {
            follow: p,
            speed: 25,
            lifespan: 300,
            scale: { start: e === 'boulet' ? 1.1 : 0.8, end: 0 },
            alpha: { start: 0.85, end: 0 },
            tint: sp.col,
            blendMode: sp.glow ? 'ADD' : 'NORMAL',
            frequency: 14,
        })
        .setDepth(DEPTH + 1);
    const mx = (fx0 + tx) / 2,
        my = Math.min(fy0, ty) - sp.lift,
        path = { t: 0 };
    const dist = Math.hypot(tx - fx0, ty - fy0),
        dur = Math.max(160, sp.ms * Math.min(1.4, Math.max(0.7, dist / 700)));
    const at = (t: number) => {
        const u = 1 - t;
        return [u * u * fx0 + 2 * u * t * mx + t * t * tx, u * u * fy0 + 2 * u * t * my + t * t * ty];
    };
    await new Promise<void>((res) =>
        s.tweens.add({
            targets: path,
            t: 1,
            duration: dur,
            ease: e === 'boulet' || e === 'hache' ? 'Sine.in' : 'Cubic.in',
            onUpdate: () => {
                const [x, y] = at(path.t),
                    [x2, y2] = at(Math.min(1, path.t + 0.02));
                p.setPosition(x, y);
                if (sp.spin) p.angle += 22;
                else if (key !== 'spark') p.setRotation(Math.atan2(y2 - y, x2 - x));
            },
            onComplete: () => res(),
        }),
    );
    p.destroy();
    trail.stop();
    s.time.delayedCall(320, () => trail.destroy());
    impact(s, e, tx, ty, size, victim, fire ? null : undefined);
}

/** Éclair : zigzag lumineux tracé d'un coup de la source à la cible, qui s'éteint. */
async function bolt(s: Phaser.Scene, x0: number, y0: number, x1: number, y1: number, col: number) {
    const g = s.add
        .graphics()
        .setDepth(DEPTH + 2)
        .setBlendMode('ADD');
    const pts: [number, number][] = [[x0, y0]],
        n = 9,
        len = Math.hypot(x1 - x0, y1 - y0),
        nx = -(y1 - y0) / len,
        ny = (x1 - x0) / len;
    for (let i = 1; i < n; i++) {
        const k = i / n,
            off = (Math.random() - 0.5) * 70;
        pts.push([x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off]);
    }
    pts.push([x1, y1]);
    for (const [w, c, a] of [
        [22, col, 0.35],
        [8, 0xffffff, 0.95],
    ] as const) {
        g.lineStyle(w, c, a);
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (const [x, y] of pts) g.lineTo(x, y);
        g.strokePath();
    }
    await wait(s, 120);
    s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
}

/** Éclat d'impact d'un type (pour les dégâts affichés par le rafraîchissement du plateau). */
export const hitKeyOf = (e: Elem) => S[e].hit;

/** Le poing qui s'abat sur la cible (par-dessus l'éclat « paf ») : arrive de face en grossissant, recule un peu, s'efface. */
export function fist(s: Phaser.Scene, key: string, x: number, y: number, size: number) {
    if (reducedMotion || !has(s, key)) return;
    const f = s.add
        .image(x, y, key)
        .setDepth(DEPTH + 3)
        .setAlpha(0);
    const k = (size * 0.62) / Math.max(f.width, f.height);
    f.setScale(k * 1.9);
    s.tweens.chain({
        targets: f,
        tweens: [
            { scale: k * 0.92, alpha: 1, duration: 90, ease: 'Cubic.in' },
            { scale: k, duration: 120, ease: 'Back.out' },
            { alpha: 0, scale: k * 1.05, duration: 260, delay: 160, ease: 'Sine.in' },
        ],
        onComplete: () => f.destroy(),
    });
}

/** Le Cœur de cristal éclate : fissures (coeur_casse_1 à 3), explosion (coeur_casse_4), éclats de rubis et de cadre qui volent.
 *  `empty` est appelé au moment de l'éclatement pour laisser le cadre vide à la place du Cœur. */
export function heartShatter(s: Phaser.Scene, hx: number, hy: number, size: number, empty?: () => void) {
    const fr = s.add.image(hx, hy, 'coeur_casse_1').setDepth(DEPTH + 5);
    const fit1 = () => fr.setScale((size * 1.05) / Math.max(fr.width, fr.height));
    fit1();
    sfx('heart');
    const step = (k: string, t: number, amp: number) =>
        s.time.delayedCall(ms(t), () => {
            if (!fr.active) return;
            fr.setTexture(k);
            fit1();
            shake(s, amp);
            s.tweens.add({ targets: fr, x: { from: hx - 6, to: hx }, duration: ms(60), yoyo: true, repeat: 1 });
        });
    step('coeur_casse_2', 120, 0.004);
    step('coeur_casse_3', 320, 0.006);
    s.time.delayedCall(ms(560), () => {
        fr.setTexture('coeur_casse_4');
        fit1();
        shake(s, 0.014);
        sfx('coeur_eclat'); // trois bris de verre mêlés
        sparks(s, hx, hy, 0xff5040, 40, 700);
        sparks(s, hx, hy, 0xffe0a0, 20, 500);
        fx(s, 'fx_explosion', hx, hy, size * 2.2, 0, false);
        s.tweens.add({
            targets: fr,
            scale: fr.scale * 1.35,
            alpha: 0,
            duration: ms(420),
            ease: 'Cubic.out',
            onComplete: () => fr.destroy(),
        });
        const bits = [
            'eclat_rubis_1',
            'eclat_rubis_2',
            'eclat_rubis_1',
            'eclat_rubis_2',
            'eclat_rubis_2',
            'eclat_cadre_1',
            'eclat_cadre_2',
        ];
        bits.forEach((k, i) => {
            const a = -Math.PI / 2 + (i - (bits.length - 1) / 2) * 0.55 + (Math.random() - 0.5) * 0.3;
            const big = k.startsWith('eclat_cadre') ? 0.55 : 0.3 + Math.random() * 0.15;
            const sh = s.add.image(hx, hy, k).setDepth(DEPTH + 6);
            sh.setScale((size * big) / Math.max(sh.width, sh.height));
            const dist = size * (1.1 + Math.random() * 0.8);
            s.tweens.add({ targets: sh, x: hx + Math.cos(a) * dist, duration: ms(900), ease: 'Sine.out' });
            s.tweens.add({
                targets: sh,
                y: { from: hy, to: hy + Math.sin(a) * dist * 0.7 + size * 1.6 },
                duration: ms(900),
                ease: 'Quad.in',
            });
            s.tweens.add({
                targets: sh,
                angle: (Math.random() - 0.5) * 540,
                alpha: { from: 1, to: 0 },
                duration: ms(900),
                ease: 'Sine.in',
                onComplete: () => sh.destroy(),
            });
        });
        empty?.();
    });
}
