// Ouverture d'un paquet, façon jeu de cartes tactile : le paquet flotte en 3D (avec son épaisseur), on l'incline et on
// le fait tourner au doigt (il garde son élan et se pose sur une face, son dos est illustré), puis on le DÉCHIRE à la main
// en glissant le long des pointillés du haut. La bande arrachée suit le doigt ; assez déchirée, elle s'envole et la
// lumière jaillit. Les cartes qui sortent ensuite sont gérées par la boutique (Shop.openAnim).

import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { sfx } from './audio.ts';
import { Tilt3D } from './tilt3d.ts';
import { fit, H, LAND, shake, sparks, text, W } from './ui.ts';

/** Hauteur de la ligne de déchirure (fraction de l'image du paquet, sous le sertissage du haut). */
const TEAR_Y = 0.17;

/** Part de la largeur à déchirer pour que la bande parte toute seule. */
const TEAR_DONE = 0.8;

/** Zone de rendu autour du paquet (× sa taille) : la bande soulevée en sort par le haut sans être coupée. */
const PAD = 1.35;

/** Ligne de déchirure dans la zone de rendu élargie (où la tranche est posée). */
const EDGE_TOP = 0.5 + (TEAR_Y - 0.5) / PAD;

/**
 * Bornes horizontales du paquet sur une rangée de la texture (fractions de sa largeur) : la plus longue suite de pixels
 * opaques, pour ignorer les étoiles et éclats dessinés à côté du paquet (paquet cadeau).
 */
function opaqueSpan(s: Phaser.Scene, key: string, row: number): [number, number] {
    const f = s.textures.getFrame(key);
    let best: [number, number] = [0, 0],
        start = -1;
    for (let x = 0; x <= f.width; x++) {
        const opaque = x < f.width && s.textures.getPixelAlpha(x, row, key) >= 40;
        if (opaque && start < 0) start = x;
        if (opaque || start < 0) continue;
        if (x - start > best[1] - best[0]) best = [start, x];
        start = -1;
    }
    return best[1] ? [best[0] / f.width, best[1] / f.width] : [0, 1]; // rangée vide : toute la largeur
}

/**
 * Couleurs nettes de la tranche d'un paquet : la teinte moyenne de son bord (côté gauche, sur le corps), déclinée du
 * sombre (arêtes) au clair (milieu, éclairé). Une seule teinte : pas de bandes de couleur le long de la tranche.
 */
function edgeColors(s: Phaser.Scene, key: string): number[] {
    const f = s.textures.getFrame(key);
    let r = 0,
        g = 0,
        b = 0,
        n = 0;
    for (let k = 0; k <= 10; k++) {
        const row = Math.round(f.height * (0.3 + k * 0.05));
        const [a] = opaqueSpan(s, key, row);
        const c = s.textures.getPixel(Math.round((a + 0.025) * f.width), row, key);
        if (!c || c.alpha < 200) continue;
        r += c.red;
        g += c.green;
        b += c.blue;
        n++;
    }
    const base = n ? Phaser.Display.Color.GetColor(r / n, g / n, b / n) : 0x8a7a5a;
    const shade = (k: number) => {
        const c = Phaser.Display.Color.IntegerToColor(base);
        const m = (v: number) => Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)));
        return Phaser.Display.Color.GetColor(m(c.red), m(c.green), m(c.blue));
    };
    return [shade(0.35), shade(0.62), shade(0.9), shade(1.12)];
}

/**
 * Épaisseur d'un sachet selon la hauteur de son image (fraction) : fin aux soudures dentelées du haut et du bas,
 * plein sur le corps, avec une transition douce (le plastique se gonfle).
 */
function sachetProfile(f: number) {
    const ramp = (a: number, b: number, x: number) => Phaser.Math.SmoothStep(x, a, b);
    const thin = 0.12;
    const up = ramp(0.16, 0.26, f); // sortie de la soudure du haut
    const down = 1 - ramp(0.76, 0.86, f); // entrée dans la soudure du bas
    return thin + (1 - thin) * Math.min(up, down);
}

/** Dos de secours (paquet sans dos illustré) : la face assombrie et retournée, l'emblème du jeu, « 5 cartes ». */
function plainBack(s: Phaser.Scene, tex: string, S: number, L0: number, R0: number) {
    const parts: Phaser.GameObjects.GameObject[] = [
        s.add.image(0, 0, tex).setDisplaySize(S, S).setFlipX(true).setTint(0x8a8fa0),
    ];
    if (s.textures.exists('logo')) {
        const logo = s.add.image(0, -S * 0.04, 'logo');
        logo.setScale((S * (R0 - L0) * 0.7) / logo.width);
        parts.push(logo);
    }
    parts.push(text(s, 0, S * 0.2, L('5 cartes', '5 cards'), Math.round(S * 0.06), '#f3ead8'));
    return parts;
}

/** Résultat de la déchirure : où sortent les cartes, et le paquet (à effacer par l'appelant). */
export interface Opened {
    /** Hauteur écran de la ligne déchirée. */
    lineY: number;
    pack: Tilt3D;
}

/**
 * Montre le paquet et attend qu'on le déchire.
 *
 * @param s      scène
 * @param tex    texture du paquet (image carrée, paquet au centre)
 * @param color  couleur de la meilleure rareté (lueur et étincelles)
 * @param cx     centre
 * @param cy     centre
 * @param depth  profondeur d'affichage
 */
export function tearOpen(
    s: Phaser.Scene,
    tex: string,
    color: number,
    cx: number,
    cy: number,
    depth: number,
): Promise<Opened> {
    const S = LAND ? 720 : 860; // côté de l'image du paquet à l'écran
    const fr = s.textures.getFrame(tex),
        fw = fr.width,
        fh = fr.height,
        cut = Math.round(fh * TEAR_Y);
    const [L0, R0] = opaqueSpan(s, tex, cut + 4); // bords du paquet sur la ligne de déchirure
    const lineY0 = -S / 2 + S * TEAR_Y; // ligne de déchirure (coordonnées du paquet)
    const xOf = (f: number) => -S / 2 + f * S;

    // ---------- recto : corps, bande du haut (en deux morceaux : arrachée / encore attachée), pointillés ----------
    const img = (crop?: [number, number, number, number]) => {
        const im = s.add.image(0, 0, tex).setDisplaySize(S, S);
        if (crop) im.setCrop(...crop);
        return im;
    };
    const body = img([0, cut, fw, fh - cut]);
    const stuck = img([0, 0, fw, cut]); // partie de la bande encore attachée
    const torn = img([0, 0, 0, 0]); // partie arrachée, qui se soulève
    const dots = s.add.graphics();
    const front = s.add.container(0, 0, [body, stuck, torn, dots]);

    // ---------- verso : le dos illustré du paquet (sinon, la face assombrie avec l'emblème du jeu) ----------
    const backKey = tex.replace(/^pack_/, 'pack_dos_');
    // le dos est découpé comme la face : vu de derrière, la bande arrachée manque aussi (en miroir)
    const hasBack = s.textures.exists(backKey);
    const bf = hasBack ? s.textures.getFrame(backKey) : fr;
    const bcut = Math.round(bf.height * TEAR_Y);
    const backImg = (crop: [number, number, number, number]) =>
        s.add
            .image(0, 0, backKey)
            .setDisplaySize(S, S)
            .setCrop(...crop);
    const backBody = hasBack ? backImg([0, bcut, bf.width, bf.height - bcut]) : null;
    const backStuck = hasBack ? backImg([0, 0, bf.width, bcut]) : null;
    const backTorn = hasBack ? backImg([0, 0, 0, 0]) : null;
    const back = s.add.container(0, 0, hasBack ? [backBody!, backStuck!, backTorn!] : plainBack(s, tex, S, L0, R0));

    // tranche : image aux couleurs du sachet (art/tranches-paquets.mjs), sinon la face elle-même ; elle descend sous
    // la ligne de déchirure dès qu'on commence à déchirer
    const edgeKey = tex.replace(/^pack_/, 'pack_tranche_');
    const sil = s.textures.exists(edgeKey) ? s.add.image(0, 0, edgeKey).setDisplaySize(S, S) : img();
    const pack = new Tilt3D(s, cx, cy, S * PAD, S * PAD, front, back, depth, {
        silhouette: sil,
        depth: S * 0.05,
        colors: edgeColors(s, tex),
        profile: (v) => sachetProfile(0.5 + (v - 0.5) * PAD),
    });
    sil.destroy();
    let arriving = true;
    void arrive(s, pack, cx, cy, color, depth).then(() => (arriving = false));

    // ---------- état de la déchirure ----------
    let progress = 0, // 0 → 1 : part de la largeur déchirée
        dir: 1 | -1 = 1, // sens : depuis la gauche (1) ou la droite (−1)
        done = false;
    const drawTear = () => {
        // frontière entre partie arrachée et partie attachée, en fraction de l'image
        const edge = dir > 0 ? L0 + (R0 - L0) * progress : R0 - (R0 - L0) * progress;
        const ex = Math.round(edge * fw);
        if (dir > 0) {
            torn.setCrop(0, 0, ex, cut);
            stuck.setCrop(ex, 0, fw - ex, cut);
        } else {
            torn.setCrop(ex, 0, fw - ex, cut);
            stuck.setCrop(0, 0, ex, cut);
        }
        // la partie arrachée pivote autour du point de déchirure et se soulève
        const lift = -dir * 32 * Math.sin(Math.min(1, progress * 1.6) * (Math.PI / 2));
        torn.setOrigin(edge, TEAR_Y).setPosition(xOf(edge), lineY0).setAngle(lift);
        // dos : même découpe, vue en miroir (le bord gauche de la face est le bord droit du dos)
        if (backStuck && backTorn) {
            const bex = Math.round((1 - edge) * bf.width);
            if (dir > 0) {
                backTorn.setCrop(bex, 0, bf.width - bex, bcut);
                backStuck.setCrop(0, 0, bex, bcut);
            } else {
                backTorn.setCrop(0, 0, bex, bcut);
                backStuck.setCrop(bex, 0, bf.width - bex, bcut);
            }
            backTorn
                .setOrigin(1 - edge, TEAR_Y)
                .setPosition(xOf(1 - edge), lineY0)
                .setAngle(-lift);
        }
        // pointillés restant à déchirer
        dots.clear();
        const a = dir > 0 ? edge : L0,
            b = dir > 0 ? R0 : edge,
            dash = S * 0.022;
        dots.lineStyle(Math.max(2, S * 0.006), 0xfff4d6, 0.85);
        for (let x = xOf(a) + dash * 0.5; x < xOf(b) - dash * 0.5; x += dash * 2)
            dots.lineBetween(x, lineY0, Math.min(x + dash, xOf(b)), lineY0);
    };
    drawTear();

    // ---------- flottement au repos ----------
    const phase = [0, 1, 2].map(() => Math.random() * Math.PI * 2);
    let mode: 'idle' | 'turn' | 'tear' = 'idle';
    const float = () => {
        if (done) return;
        const t = s.time.now / 1000;
        if (mode === 'idle') {
            pack.tx = 0.14 * Math.sin(t * 0.7 + phase[0]);
            pack.ty = 0.2 * Math.sin(t * 0.5 + phase[1]);
        }
        pack.bob = Math.sin(t * 0.9 + phase[2]) * S * 0.012;
    };
    s.events.on('update', float);

    // ---------- conseil : un éclat parcourt les pointillés, et une phrase sous le paquet ----------
    const hint = text(
        s,
        cx,
        cy + S * 0.5 + (LAND ? 10 : 30),
        L('Déchire le haut : glisse le long des pointillés', 'Tear the top: slide along the dotted line'),
        LAND ? 34 : 44,
        '#efe8d8',
    )
        .setDepth(depth + 2)
        .setAlpha(0);
    fit(hint, W - 80, 60, LAND ? 34 : 44, 20);
    s.tweens.add({ targets: hint, alpha: 1, duration: 400, delay: 1300 });
    const guide = s.add
        .image(0, 0, 'spark')
        .setTint(color)
        .setBlendMode('ADD')
        .setDisplaySize(90, 90)
        .setDepth(depth + 2)
        .setAlpha(0);
    const guideRun = s.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 1300,
        delay: 1200,
        repeat: -1,
        repeatDelay: 900,
        onUpdate: (tw) => {
            const k = tw.getValue() ?? 0;
            const visible = mode !== 'tear' && progress === 0 && !pack.showingBack;
            const p = pack.project(xOf(L0 + (R0 - L0) * k), lineY0, -S * 0.02);
            guide.setPosition(p.x, p.y).setAlpha(visible ? Math.sin(k * Math.PI) : 0);
        },
    });

    // ---------- toucher : déchirer (près des pointillés) ou tourner le paquet ----------
    const zone = s.add
        .zone(cx, cy, S * (R0 - L0) * 1.1, S * 0.95)
        .setDepth(depth + 3)
        .setInteractive({ useHandCursor: true });
    const frac = (px: number) => (px - (cx - S / 2)) / S; // position du doigt en fraction de l'image (paquet de face)
    let tearSound = false;

    return new Promise<Opened>((resolve) => {
        const finish = () => {
            if (done) return;
            done = true;
            mode = 'idle';
            cleanup();
            // la bande arrachée s'envole (image posée dans la scène, à la place du morceau dans la texture)
            const edgeP = pack.project(xOf(dir > 0 ? L0 : R0), lineY0);
            const fly = s.add.image(edgeP.x, edgeP.y, tex).setDepth(depth + 2);
            fly.setScale(S / fw).setCrop(Math.round(L0 * fw), 0, Math.round((R0 - L0) * fw), cut);
            fly.setOrigin(dir > 0 ? L0 : R0, TEAR_Y);
            [torn, stuck, backTorn, backStuck].forEach((o) => o?.setVisible(false));
            dots.clear();
            sfx('pack');
            shake(s, 0.008);
            s.tweens.add({
                targets: fly,
                x: fly.x + dir * 300,
                y: fly.y - 380,
                angle: -dir * 80,
                alpha: 0,
                duration: 700,
                ease: 'Quad.out',
                onComplete: () => fly.destroy(),
            });
            const lineP = pack.project(0, lineY0);
            const flash = s.add
                .image(lineP.x, lineP.y, 'spark')
                .setTint(color)
                .setBlendMode('ADD')
                .setDisplaySize(S * (R0 - L0) * 1.6, 260)
                .setDepth(depth + 1)
                .setAlpha(0.95);
            s.tweens.add({
                targets: flash,
                scaleY: flash.scaleY * 2.4,
                y: lineP.y - 120,
                alpha: 0,
                duration: 700,
                onComplete: () => flash.destroy(),
            });
            sparks(s, lineP.x, lineP.y, color, 50, 900);
            sparks(s, lineP.x, lineP.y, 0xffe0a0, 30, 700);
            pack.tx = 0;
            pack.ty = 0;
            resolve({ lineY: lineP.y, pack });
        };
        // déchirure automatique (clavier, ou fin d'un geste presque complet)
        const autoTear = () => {
            if (done) return;
            mode = 'tear';
            if (!tearSound) sfx('dechirure');
            s.tweens.addCounter({
                from: progress,
                to: 1,
                duration: 500 * (1 - progress) + 120,
                ease: 'Sine.in',
                onUpdate: (tw) => {
                    progress = tw.getValue() ?? progress;
                    pack.edgeTop = EDGE_TOP;
                    drawTear();
                },
                onComplete: finish,
            });
        };

        zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
            if (arriving) return;
            if (done) return;
            // près des pointillés, paquet de face et pas en train de tourner : on déchire
            const line = pack.project(0, lineY0).y;
            const nearLine = Math.abs(p.worldY - line) < S * 0.08;
            if (nearLine && !pack.showingBack && !pack.spinning && Math.abs(pack.ty) < 0.3) {
                mode = 'tear';
                if (progress === 0) dir = frac(p.worldX) < (L0 + R0) / 2 ? 1 : -1;
                pack.ease = 120;
                pack.tx = 0;
                pack.ty = 0;
                return;
            }
            mode = 'turn';
            pack.dragStart(p.worldX, p.worldY);
            sfx('paquet_plastique');
        });
        const onMove = (p: Phaser.Input.Pointer) => {
            if (done || !p.isDown || mode === 'idle') return;
            if (mode === 'tear') {
                const f = frac(p.worldX),
                    k = Phaser.Math.Clamp(dir > 0 ? (f - L0) / (R0 - L0) : (R0 - f) / (R0 - L0), 0, 1);
                if (k > progress) {
                    if (!tearSound) {
                        tearSound = true;
                        sfx('dechirure');
                    }
                    progress = k;
                    pack.edgeTop = EDGE_TOP;
                    drawTear();
                    const pt = pack.project(xOf(dir > 0 ? L0 + (R0 - L0) * k : R0 - (R0 - L0) * k), lineY0);
                    if (Math.random() < 0.7) sparks(s, pt.x, pt.y, Math.random() < 0.5 ? 0xf4ead2 : color, 2, 260);
                }
                if (progress >= TEAR_DONE) autoTear();
                return;
            }
            pack.dragTo(p.worldX, p.worldY);
        };
        const onUp = () => {
            if (done) return;
            if (mode === 'turn') pack.dragEnd();
            pack.ease = 160;
            mode = 'idle';
            tearSound = false;
        };
        const onKey = (e: KeyboardEvent) => {
            // on ne déchire que le haut de la face avant
            if ((e.key === 'Enter' || e.key === ' ') && !arriving && !pack.showingBack) autoTear();
        };
        s.input.on('pointermove', onMove);
        s.input.on('pointerup', onUp);
        s.input.keyboard?.on('keydown', onKey);
        const cleanup = () => {
            s.input.off('pointermove', onMove);
            s.input.off('pointerup', onUp);
            s.input.keyboard?.off('keydown', onKey);
            s.events.off('update', float);
            guideRun.remove();
            guide.destroy();
            zone.destroy();
            s.tweens.add({ targets: hint, alpha: 0, duration: 200, onComplete: () => hint.destroy() });
        };
    });
}

/**
 * Arrivée du paquet acheté : il monte du bas de l'écran en grandissant et en tournoyant (on voit passer son dos),
 * puis se pose face à nous avec un petit rebond, une onde de lumière et des étincelles.
 * @param color  couleur de la rareté (étincelles)
 */
function arrive(s: Phaser.Scene, pack: Tilt3D, cx: number, cy: number, color: number, depth: number) {
    const MS = 900;
    pack.x = cx;
    pack.y = H + 300;
    pack.scale = 0.35;
    pack.grab(); // la rotation suit la tâche, pas l'élan
    sfx('card');
    return new Promise<void>((resolve) => {
        s.tweens.add({ targets: pack, y: cy, scale: 1, duration: MS, ease: 'Back.out' });
        s.tweens.addCounter({
            from: -4 * Math.PI, // deux tours complets : face, dos, face, dos, face
            to: 0,
            duration: MS,
            ease: 'Cubic.out',
            onUpdate: (tw) => pack.turnTo(tw.getValue() ?? 0),
            onComplete: () => {
                pack.release();
                pack.spinVel = 0;
                landing(s, cx, cy, color, depth);
                resolve();
            },
        });
    });
}

/** Pose du paquet : onde de lumière qui s'élargit et gerbe d'étincelles. */
function landing(s: Phaser.Scene, cx: number, cy: number, color: number, depth: number) {
    sfx('pack');
    const ring = s.add
        .image(cx, cy, 'spark')
        .setTint(color)
        .setBlendMode('ADD')
        .setDepth(depth - 2)
        .setDisplaySize(200, 200)
        .setAlpha(0.9);
    s.tweens.add({
        targets: ring,
        displayWidth: 1100,
        displayHeight: 1100,
        alpha: 0,
        duration: 600,
        ease: 'Cubic.out',
        onComplete: () => ring.destroy(),
    });
    sparks(s, cx, cy, color, 26);
}
