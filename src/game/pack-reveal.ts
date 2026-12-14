// Cartes d'un paquet ouvert, une par une : elles sortent en PILE au centre, la carte du dessus en grand et en 3D. On la
// fait pivoter au doigt dans tous les sens ; un toucher l'envoie hors de l'écran et la suivante apparaît. Les premières
// cartes se montrent face visible ; la dernière (la meilleure du paquet) arrive de dos, auréolée de la couleur de sa
// rareté : on la retourne pour la découvrir. Toutes finissent en rangée récapitulative (toucher : voir en grand).

import Phaser from 'phaser';
import { RARITY_COLOR, rarityLabel, editionOf } from '../cards/rarity.ts';
import { L } from '../i18n.ts';
import { revealSound, sfx } from './audio.ts';
import { CardView, GLOW_REF, glowTex, showPreview, tapOrHold } from './card.ts';
import { roundedSilhouette, Tilt3D } from './tilt3d.ts';
import type { PackCard } from './collection.ts';
import { button, fit, H, LAND, OY, ribbon, shake, sparks, TAP_SLOP, text, W, wait } from './ui.ts';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Largeur de la carte du dessus (grande) et des cartes du récapitulatif. */
const BIG = LAND ? 400 : 640;
const SMALL = LAND ? 300 : 360;

/** Haut des cartes du récapitulatif, sous son titre. */
const RECAP_TOP = LAND ? 340 : 420;

/**
 * Place d'une carte dans le récapitulatif : paysage, une rangée de 5 ; portrait, les 2 meilleures (les dernières du
 * paquet) en haut, plus grandes, et les 3 autres dessous.
 */
function slot(i: number, n: number, cx: number) {
    const gap = LAND ? 36 : 40;
    const h = SMALL * 1.4;
    if (LAND) {
        const total = n * SMALL + (n - 1) * gap;
        return { x: cx - total / 2 + SMALL / 2 + i * (SMALL + gap), y: RECAP_TOP + h / 2, k: 1 };
    }
    const top = i >= n - 2;
    const k = top ? 1.25 : 0.82;
    const row = top ? [n - 2, n - 1] : [0, 1, 2];
    const j = row.indexOf(i);
    const w = SMALL * k;
    const y = top ? RECAP_TOP + (h * 1.25) / 2 : RECAP_TOP + h * 1.25 + gap * 1.5 + (h * 0.82) / 2;
    return { x: cx + (j - (row.length - 1) / 2) * (w + gap), y, k };
}

/** Titre du récapitulatif : « Tes 5 cartes » et l'invitation à toucher. */
function recapTitle(s: Phaser.Scene, cx: number, n: number, layer: Phaser.GameObjects.GameObject[]) {
    const title = text(s, cx, RECAP_TOP - (LAND ? 130 : 230), L(`Tes ${n} cartes`, `Your ${n} cards`), LAND ? 64 : 84);
    const sub = text(
        s,
        cx,
        title.y + (LAND ? 64 : 86),
        L('Touche une carte pour l’agrandir.', 'Tap a card to enlarge it.'),
        LAND ? 32 : 42,
        '#c9c2d8',
    );
    fit(sub, W - 80, 60, LAND ? 32 : 42, 20);
    [title, sub].forEach((o, i) => {
        o.setDepth(141).setAlpha(0);
        layer.push(o);
        s.tweens.add({ targets: o, alpha: 1, y: o.y + 0, duration: 300, delay: i * 120 });
    });
}

/**
 * Ruban rouge « NOUVELLE » à cheval sur le bas de l'illustration d'une carte neuve. Il est ajouté DANS la carte (en
 * coordonnées de la carte) : il suit tous ses mouvements (survol, agrandissement).
 */
function newRibbon(s: Phaser.Scene, v: CardView) {
    const w = v.cardW;
    const h = w * 0.15;
    const x = -w * 0.18;
    const y = -w * 0.12; // bas de l'illustration, au-dessus du nom
    const band = ribbon(s, x, y, w * 0.62, h).setTint(0xe0453a);
    const t = text(s, x, y - h * 0.04, L('NOUVELLE', 'NEW'), Math.round(h * 0.5), '#fff6e8');
    fit(t, w * 0.5, h * 0.7, Math.round(h * 0.5), 12);
    v.add([band, t]);
    return [band, t];
}

/** Étiquette sous une carte révélée : nouvelle, double ou simple rareté. */
function cardLabel(pc: PackCard) {
    if (pc.extra) return L('Double · revendable', 'Duplicate · sellable');
    return rarityLabel(pc.id);
}

/** Éclat d'une carte découverte : son, halo et étincelles à sa couleur, secousse pour une légendaire. */
function burst(s: Phaser.Scene, card: Tilt3D, recto: CardView, pc: PackCard) {
    const col = RARITY_COLOR[pc.rarity];
    revealSound(pc.rarity);
    if (pc.rarity === 'commune') return;
    halo(s, card, col);
    const legend = pc.rarity === 'legendaire';
    sparks(s, card.x, card.y, col, legend ? 80 : 30, legend ? 1000 : 560);
    if (legend) shake(s, 0.012);
}

/** Étincelles dorées (ou irisées, édition prisme) autour d'une carte légendaire encore de dos. */
function legendTease(s: Phaser.Scene, card: Tilt3D, id: string) {
    const ev = s.time.addEvent({
        delay: 220,
        loop: true,
        callback: () => {
            if (!card.mesh.active || !card.showingBack) {
                ev.remove();
                return;
            }
            const prism = editionOf(id) === 'prisme';
            const col = prism ? [0xffffff, 0xaef0ff, 0xffc8f0][Math.floor(Math.random() * 3)] : 0xffd860;
            sparks(
                s,
                card.x + (Math.random() - 0.5) * BIG * 0.9,
                card.y + (Math.random() - 0.5) * BIG * 1.3,
                col,
                3,
                180,
            );
        },
    });
}

/**
 * Montre les cartes du paquet en pile, une par une, puis en rangée.
 *
 * @param s      scène
 * @param cards  cartes du paquet (la dernière est la meilleure)
 * @param fromY  hauteur d'où elles sortent (ligne déchirée du paquet)
 * @param cx     centre de l'écran de révélation
 * @param cy     centre
 * @param layer  objets à détruire à la fermeture (les cartes et étiquettes y sont ajoutées)
 * @returns      les cartes, posées dans le récapitulatif
 */
export async function revealStack(
    s: Phaser.Scene,
    cards: PackCard[],
    fromY: number,
    cx: number,
    cy: number,
    layer: Phaser.GameObjects.GameObject[],
): Promise<CardView[]> {
    const k = SMALL / BIG; // échelle d'une carte du récapitulatif
    const views = cards.map((pc, i) => {
        // face visible dans la pile (on voit celle d'en dessous quand la carte du dessus part) ; seule la dernière,
        // la meilleure, reste cachée jusqu'au bout
        const v = new CardView(s, pc.id, BIG, { faceDown: i === cards.length - 1 });
        v.setPosition(cx, fromY)
            .setScale(0.2)
            .setDepth(130 + cards.length - i);
        layer.push(v);
        return v;
    });
    // la dernière (la meilleure, de dos) luit déjà sous la pile : sa lueur dépasse des autres cartes
    const best = cards[cards.length - 1];
    if (best && best.rarity !== 'commune') views[views.length - 1].setGlow(RARITY_COLOR[best.rarity], true);

    // sortie du paquet : la pile se forme au centre, cartes légèrement décalées (on voit l'épaisseur du paquet)
    sfx('card');
    views.forEach((v, i) => {
        s.tweens.add({
            targets: v,
            x: cx + i * 10,
            y: cy + i * 6,
            angle: i === 0 ? 0 : (Math.random() - 0.5) * 7, // pile un peu en désordre, comme posée à la main
            scale: 1,
            duration: 520,
            delay: i * 60,
            ease: 'Back.out',
        });
    });
    await wait(s, 560 + cards.length * 60);

    // passer : toutes les cartes vont directement au récapitulatif
    let skip = false;
    const skipBtn = button(s, cx, H - (LAND ? 70 : 160 + OY * 0.3), 320, L('Passer', 'Skip'), () => {
        skip = true;
    }).setDepth(150);
    layer.push(skipBtn);

    for (let i = 0; i < cards.length; i++) {
        await showTop(s, views[i], cards[i], i === cards.length - 1, () => skip, views[i + 1]);
    }
    skipBtn.destroy();
    // récapitulatif : toutes les cartes reviennent, rangées sous le titre
    recapTitle(s, cx, cards.length, layer);
    await Promise.all(
        views.map(async (v, i) => {
            const p = slot(i, cards.length, cx);
            await wait(s, 200 + i * 90);
            await sendToSlot(s, v, cards[i], p.x, p.y, k * p.k, layer);
        }),
    );
    views.forEach((v, i) => enablePreview(s, v, cards[i]));
    return views;
}

/**
 * Carte du dessus en 3D : le recto (ou le dos, pour la dernière) dans le même rendu que le paquet. On la fait pivoter
 * au doigt dans tous les sens (elle garde son élan et se pose sur une face) ; un toucher la retourne si elle est de
 * dos, sinon l'envoie hors de l'écran.
 */
async function showTop(
    s: Phaser.Scene,
    v: CardView,
    pc: PackCard,
    last: boolean,
    skipped: () => boolean,
    next?: CardView,
) {
    if (skipped()) {
        v.setVisible(false);
        return;
    }
    // la carte de la pile laisse place à sa version 3D (deux copies : recto et verso)
    const recto = new CardView(s, pc.id, BIG);
    const verso = new CardView(s, pc.id, BIG, { faceDown: true });
    const glow = pc.rarity === 'commune' ? null : RARITY_COLOR[pc.rarity];
    const card = new Tilt3D(
        s,
        v.x,
        v.y,
        BIG * 1.3,
        v.cardH * 1.3,
        s.add.container(0, 0, [recto]),
        s.add.container(0, 0, [verso]),
        141,
        { silhouette: roundedSilhouette(s, BIG, v.cardH, BIG * 0.06), depth: BIG * 0.025, colors: CARD_EDGE },
    );
    v.setVisible(false);
    // elle part de l'angle de la carte de la pile et se redresse en douceur (pas de saut)
    card.roll = v.rotation;
    s.tweens.add({ targets: card, roll: 0, duration: 380, ease: 'Sine.out' });
    let hidden = last; // la dernière arrive de dos
    if (hidden) {
        card.spin = Math.PI;
        if (glow !== null) halo(s, card, glow); // la dernière luit de dos : on devine sa rareté
        if (pc.rarity === 'legendaire') legendTease(s, card, pc.id);
    } else burst(s, card, recto, pc); // déjà face visible : juste son éclat de rareté
    // flottement au repos
    const phase = Math.random() * Math.PI * 2;
    let holding = false;
    const float = () => {
        if (holding) return;
        const t = s.time.now / 1000 + phase;
        card.tx = 0.1 * Math.sin(t * 0.8);
        card.bob = Math.sin(t * 1.1) * 6;
    };
    s.events.on('update', float);

    const zone = s.add.zone(v.x, v.y, BIG, v.cardH).setDepth(146).setInteractive({ useHandCursor: true });
    const home = { x: card.x, y: card.y };
    let exitDir: 1 | -1 = -1; // sens de sortie : celui du glissé (à gauche par défaut, pour un simple toucher)
    await new Promise<void>((resolve) => {
        let down = false;
        let moved = false;
        let startX = 0,
            startY = 0,
            lastX = 0,
            lastT = 0,
            vx = 0; // vitesse horizontale du doigt (px/ms), pour un lancer
        const finish = () => {
            zone.destroy();
            s.input.off('pointermove', onMove);
            s.input.off('pointerup', onUp);
            poll.remove();
            resolve();
        };
        const grab = (p: Phaser.Input.Pointer) => {
            down = true;
            moved = false;
            holding = true;
            lastX = p.worldX;
            lastT = s.time.now;
            vx = 0;
            // départ du glissé, dans les mêmes coordonnées que le mouvement (downX ignore la caméra de la scène)
            startX = p.worldX;
            startY = p.worldY;
            home.x = card.x;
            home.y = card.y;
            s.tweens.killTweensOf(card);
        };
        zone.on('pointerdown', grab);
        // doigt déjà posé (appui fait pendant que la carte précédente partait) : le glissé commence ici
        const ptr = s.input.activePointer;
        if (ptr.isDown) grab(ptr);
        // glisser : la carte suit le doigt et penche dans le sens du mouvement (sans se retourner)
        const onMove = (p: Phaser.Input.Pointer) => {
            if (!down || !p.isDown) return;
            if (!moved && Math.hypot(p.worldX - startX, p.worldY - startY) < TAP_SLOP) return;
            moved = true;
            const dt = Math.max(1, s.time.now - lastT);
            vx = vx * 0.5 + ((p.worldX - lastX) / dt) * 0.5;
            lastX = p.worldX;
            lastT = s.time.now;
            const dx = p.worldX - startX;
            card.x = home.x + dx;
            card.y = home.y + (p.worldY - startY) * 0.35;
            card.ease = 90;
            card.ty = Phaser.Math.Clamp(dx / (BIG * 1.6), -0.5, 0.5);
        };
        const onUp = () => {
            if (!down) return;
            down = false;
            holding = false;
            if (moved) {
                const dx = card.x - home.x;
                // lancée assez loin ou assez vite : elle part de ce côté ; sinon elle revient sur la pile
                if (!(hidden && card.showingBack) && (Math.abs(dx) > BIG * 0.3 || Math.abs(vx) > 0.8)) {
                    exitDir = (Math.abs(vx) > 0.8 ? Math.sign(vx) : Math.sign(dx)) as 1 | -1;
                    finish();
                    return;
                }
                card.ease = 200;
                s.tweens.add({ targets: card, x: home.x, y: home.y, duration: 320, ease: 'Back.out' });
                return;
            }
            // toucher : retourner la carte encore de dos, sinon passer à la suivante
            if (hidden && card.showingBack) {
                hidden = false;
                s.tweens.add({ targets: card, scale: 1.08, duration: 180, yoyo: true, ease: 'Sine.out' });
                void card.flipOver(1, 460).then(() => burst(s, card, recto, pc));
                return;
            }
            hidden = false;
            finish();
        };
        s.input.on('pointermove', onMove);
        s.input.on('pointerup', onUp);
        const poll = s.time.addEvent({
            delay: 80,
            loop: true,
            callback: () => {
                if (skipped()) finish();
            },
        });
    });
    s.events.off('update', float);
    // la suivante se retourne quand celle-ci a quitté l'écran… ou tout de suite si on touche l'écran entre-temps
    // dès que celle-ci part, la carte de dessous se redresse déjà (sans attendre qu'elle ait quitté l'écran)
    if (next && !skipped()) s.tweens.add({ targets: next, angle: 0, duration: 380, ease: 'Sine.out' });
    const gone = leave(s, card, skipped(), exitDir);
    await Promise.race([gone, nextTap(s)]);
}

/**
 * Halo de rareté d'une carte 3D : posé dans le plan de la carte (il s'incline et tourne avec elle), il respire
 * doucement et disparaît avec elle.
 */
function halo(s: Phaser.Scene, card: Tilt3D, color: number) {
    const tex = glowTex(s),
        fr = s.textures.getFrame(tex),
        k = BIG / GLOW_REF;
    card.setHalo(tex, color, fr.width * k, fr.height * k);
    card.haloAlpha = 0;
    // compteur (et non une animation de la carte : celles-ci sont coupées quand on la saisit)
    s.tweens.addCounter({
        from: 1,
        to: 0.45,
        duration: 750,
        yoyo: true,
        repeat: -1,
        onUpdate: (tw) => {
            if (!card.mesh.active)
                tw.remove(); // carte partie : la pulsation s'arrête
            else card.haloAlpha = tw.getValue() ?? 1;
        },
    });
}

/** Promesse résolue au prochain appui sur l'écran. */
function nextTap(s: Phaser.Scene) {
    return new Promise<void>((resolve) => s.input.once('pointerdown', () => resolve()));
}

/** Couleurs de la tranche d'une carte (carton crème, bord sombre). */
const CARD_EDGE = [0x5a4630, 0xb39a6e, 0xeadcb8, 0xfaf3df];

/**
 * Carte vue : elle glisse hors de l'écran en penchant (sans fondu ni retournement), puis disparaît ; la suivante est
 * déjà dessous.
 * @param dir  côté de sortie : −1 à gauche, +1 à droite
 */
async function leave(s: Phaser.Scene, card: Tilt3D, fast: boolean, dir: 1 | -1 = -1) {
    if (fast) {
        card.destroy();
        return;
    }
    sfx('card');
    card.setDepth(148); // passe devant la carte suivante, déjà en place dessous
    card.ty = 0.45 * dir; // penche dans le sens du départ, face toujours vers nous (pas de retournement)
    card.ease = 200;
    await new Promise<void>((resolve) =>
        s.tweens.add({
            targets: card,
            x: dir < 0 ? -BIG : W + BIG,
            y: card.y - 80,
            duration: 460,
            ease: 'Cubic.in',
            onComplete: () => resolve(),
        }),
    );
    card.destroy();
}

/** Range une carte vue dans le récapitulatif : elle revient du centre, grandit à sa place, puis son étiquette. */
async function sendToSlot(
    s: Phaser.Scene,
    v: CardView,
    pc: PackCard,
    x: number,
    y: number,
    k: number,
    layer: Phaser.GameObjects.GameObject[],
) {
    // (cachée pendant que sa version 3D était sur le dessus de la pile)
    v.setPosition(x, y + 60)
        .setAngle(0)
        .setScale(k * 0.8)
        .setAlpha(0)
        .setVisible(true);
    v.setDepth(130);
    await new Promise<void>((resolve) =>
        s.tweens.add({
            targets: v,
            y,
            alpha: 1,
            scale: k,
            duration: 420,
            ease: 'Cubic.out',
            onComplete: () => resolve(),
        }),
    );
    if (v.faceDown) await v.flip(false, 80);
    const w = v.cardW * k;
    if (pc.isNew) {
        const parts = newRibbon(s, v);
        parts.forEach((o) => {
            const sc = o.scale;
            o.setScale(sc * 1.6).setAlpha(0);
            s.tweens.add({ targets: o, scale: sc, alpha: 1, duration: 260, ease: 'Back.out' });
        });
        return;
    }
    const col = RARITY_COLOR[pc.rarity];
    const label = fit(
        text(s, x, y + (v.cardH * k) / 2 + 26, cardLabel(pc), 26, pc.extra ? '#d8b0ff' : hex(col)),
        w + 30,
        40,
        26,
        16,
    )
        .setDepth(140)
        .setAlpha(0);
    layer.push(label);
    s.tweens.add({ targets: label, alpha: 1, y: label.y - 6, duration: 250 });
}

/** Carte du récapitulatif : se soulève au survol, s'ouvre en grand au toucher. */
function enablePreview(s: Phaser.Scene, v: CardView, pc: PackCard) {
    const y = v.y;
    const base = v.scale;
    v.setInteractive({ useHandCursor: true });
    v.on('pointerover', () => {
        s.tweens.add({ targets: v, y: y - 18, scale: base * 1.08, duration: 140, ease: 'Sine.out' });
        sfx('hover_carte');
    });
    v.on('pointerout', () => s.tweens.add({ targets: v, y, scale: base, duration: 160, ease: 'Sine.out' }));
    tapOrHold(
        v,
        () => pc.id,
        () => {
            const close = showPreview(s, pc.id);
            const onUp = (p: Phaser.Input.Pointer) => {
                if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < TAP_SLOP) {
                    s.input.off('pointerup', onUp);
                    close();
                }
            };
            s.time.delayedCall(0, () => s.input.on('pointerup', onUp));
        },
    );
}
