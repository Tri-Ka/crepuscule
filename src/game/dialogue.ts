// Répliques en bulle (campagne) : portrait rond, nom, texte ; toucher pour passer à la suivante.
// Le héros adverse parle à gauche, le joueur à droite ; le chroniqueur (NARRATOR) parle au centre, sans portrait.
import type * as Phaser from 'phaser';
import { sfx } from './audio.ts';
import { isBossId, NARRATOR, type Line } from './campaign.ts';
import { FACTION } from '../factions.ts';
import { HERO_BY_ID } from '../heroes.ts';
import { L } from '../i18n.ts';
import { button, fit, FONT, FONT_BODY, frameOver, H, LAND, panel, text, W } from './ui.ts';
import { openBook } from './book.ts';
import { narrate as speak, stopNarration } from './narration.ts';

/** Hauteur de l'en-tête laissée libre par les livres posés sur un voile : flèche retour et menu restent utilisables. */
export const HEAD_FREE = LAND ? 140 : 240;

/** Place des livres de récit (chroniqueur, intro de campagne, histoires de faction) : tous à la même taille, sous l'en-tête. */
export const BOOK_SPACE = { top: LAND ? 175 : 250, bottom: H - (LAND ? 30 : 40) };

/** Profondeur à passer pour un dialogue placé sous l'en-tête des écrans de menu (en-tête : 39 à 45, src/game/ui.ts). */
export const UNDER_HEADER = 30;

/**
 * Dialogue : bulles des héros et livre du chroniqueur, sur un voile sombre qui bloque la scène.
 * @param depth Profondeur ; avec UNDER_HEADER, l'en-tête reste par-dessus (voile plein écran, livre en dessous).
 */
export function dialogue(scene: Phaser.Scene, lines: Line[], done: () => void, depth = 1200) {
    // sous l'en-tête : le voile couvre tout l'écran, l'en-tête passe devant ; sinon il s'arrête sous l'en-tête.
    // En bataille, pas d'en-tête de menu : le voile couvre tout (sinon une bande claire reste en haut).
    const top = depth <= UNDER_HEADER || scene.scene.key === 'play' ? 0 : HEAD_FREE;
    const dim = scene.add
        .rectangle(W / 2, (H + top) / 2, W, H - top, 0x05060a, 0)
        .setDepth(depth)
        .setInteractive();
    scene.tweens.add({ targets: dim, fillAlpha: 0.74, duration: 250 });
    let i = 0,
        box: Phaser.GameObjects.Container | null = null,
        pic: Phaser.GameObjects.Container | null = null,
        picKey = '',
        picY = 0,
        busy = false;
    let reading = false; // un passage du chroniqueur est ouvert dans le livre
    /** Passage du chroniqueur (répliques NARRATOR consécutives) : le livre des récits (src/game/book.ts), une double
     *  page par réplique (l'illustration à gauche, le texte à droite), « Suivant » sur la dernière page. */
    const narrate = () => {
        let end = i;
        while (end < lines.length && lines[end].who === NARRATOR) end++;
        const run = lines.slice(i, end),
            more = end < lines.length;
        let img = '';
        const imgs = run.map((l) => (img = l.img && scene.textures.exists(l.img) ? l.img : img));
        reading = true;
        const bk = openBook(scene, {
            ...BOOK_SPACE,
            depth: depth + 2,
            pages: run.length,
            start: 0,
            build: (k, { A, B, ink, story, picture, rule, INK2 }) => {
                const L0: Phaser.GameObjects.GameObject[] = [],
                    R0: Phaser.GameObjects.GameObject[] = [];
                const last = k === run.length - 1;
                const next = () =>
                    button(
                        scene,
                        A.x + A.w / 2,
                        A.y + A.h - 50,
                        Math.min(400, A.w - 40),
                        more ? L('Suivant ▸', 'Next ▸') : L('Continuer ▸', 'Continue ▸'),
                        () => {
                            scene.tweens.add({
                                targets: bk.objects(),
                                alpha: 0,
                                duration: 200,
                                onComplete: () => {
                                    bk.destroy();
                                    stopNarration();
                                    reading = false;
                                    i = end;
                                    show();
                                },
                            });
                        },
                        true,
                        84,
                    );
                if (!LAND) {
                    // téléphone : une seule page par passage, l'illustration en haut et le récit dessous (jamais une page d'image seule)
                    let y = A.y;
                    if (imgs[k]) {
                        const pic = picture(imgs[k], A, A.h * 0.42);
                        L0.push(...pic.objs);
                        y += pic.h;
                    } else if (!run[k].title) {
                        L0.push(ink(A.x + A.w / 2, A.y + 30, '✦ ✦ ✦', 28, INK2));
                        y += 70;
                    }
                    if (run[k].title) {
                        // le titre de la page, sous l'illustration
                        const tl = ink(A.x + A.w / 2, y + 30, run[k].title!, 40, '#5a1e0a');
                        fit(tl, A.w - 20, 56, 40, 18);
                        L0.push(tl);
                        y += 64;
                    }
                    const bot = A.y + A.h - (last ? 110 : 20);
                    const tt = story(A.x + 10, y, run[k].text, A.w - 20, bot - y).setAlign('center');
                    tt.setY(y + Math.max(0, (bot - y - tt.displayHeight) / 2));
                    L0.push(tt);
                    if (last) L0.push(next());
                    return [L0, R0];
                }
                if (imgs[k]) {
                    const ih = Math.min(A.w / 1.5, A.h);
                    L0.push(...picture(imgs[k], { ...A, y: A.y + (A.h - ih) / 2 }, A.h).objs);
                } else if (scene.textures.exists('i_chronique'))
                    L0.push(
                        scene.add
                            .image(A.x + A.w / 2, A.y + A.h / 2, 'i_chronique')
                            .setDisplaySize(Math.min(A.w, A.h) * 0.6, Math.min(A.w, A.h) * 0.6),
                    );
                // le titre de la page (comme le livre d'intro), en laissant le coin droit à l'icône du conteur
                const title = run[k].title;
                if (title) {
                    const tl = ink(B.x + B.w / 2, B.y + 34, title, 48, '#5a1e0a');
                    fit(tl, B.w - 150, 64, 48, 18);
                    R0.push(tl, rule(B.x + B.w * 0.2, B.y + 78, B.w * 0.6));
                } else R0.push(ink(B.x + B.w / 2, B.y + 30, '✦ ✦ ✦', 28, INK2));
                const ty = B.y + (title ? 104 : 70),
                    bot = B.y + B.h - (last ? 110 : 20);
                const tt = story(B.x + 10, ty, run[k].text, B.w - 20, bot - ty).setAlign('center');
                tt.setY(ty + Math.max(0, (bot - ty - tt.displayHeight) / 2));
                R0.push(tt);
                if (last)
                    R0.push(
                        button(
                            scene,
                            B.x + B.w / 2,
                            B.y + B.h - 50,
                            Math.min(400, B.w - 40),
                            more ? L('Suivant ▸', 'Next ▸') : L('Continuer ▸', 'Continue ▸'),
                            () => {
                                scene.tweens.add({
                                    targets: bk.objects(),
                                    alpha: 0,
                                    duration: 200,
                                    onComplete: () => {
                                        bk.destroy();
                                        stopNarration();
                                        reading = false;
                                        i = end;
                                        show();
                                    },
                                });
                            },
                            true,
                            84,
                        ),
                    );
                return [L0, R0];
            },
            where: (k) => `${k + 1} / ${run.length}`,
            blankRight: () => true, // téléphone : la page de droite est vide (tout tient sur la page de gauche)
            onShow: (k) => speak(scene, [run[k].text]), // le conteur lit le passage affiché
            voice: true,
        });
        bk.objects().forEach((g) => {
            const t = g as unknown as Phaser.GameObjects.Components.Alpha;
            const a = t.alpha;
            t.setAlpha(0);
            scene.tweens.add({ targets: g, alpha: a, duration: 260 });
        });
        sfx('page');
    };
    const show = () => {
        if (busy || reading) return;
        box?.destroy();
        box = null;
        // même illustration que la réplique précédente : elle reste en place (pas de nouvelle apparition)
        if (pic && lines[i]?.img !== picKey) {
            pic.destroy();
            pic = null;
            picKey = '';
        }
        if (i >= lines.length) {
            busy = true;
            scene.tweens.add({
                targets: dim,
                fillAlpha: 0,
                duration: 200,
                onComplete: () => {
                    dim.destroy();
                    done();
                },
            });
            return;
        }
        if (lines[i].who === NARRATOR) {
            pic?.destroy();
            pic = null;
            picKey = '';
            narrate();
            return;
        }
        const ln = lines[i++];
        const narr = ln.who === NARRATOR,
            h = narr ? null : HERO_BY_ID[ln.who];
        const mine = !narr && !!ln.me;
        const BW = LAND ? 1240 : 980,
            BH = LAND ? 320 : narr ? 460 : 580;
        const bg = panel(scene, 0, 0, BW, BH);
        const items: Phaser.GameObjects.GameObject[] = [bg];
        // bouton forgé posé SOUS le cadre, à droite (jamais à cheval sur le bois) ; toucher n'importe où marche aussi
        const BTN = LAND ? 92 : 100;
        const hint = button(
            scene,
            BW / 2 - (LAND ? 190 : 170),
            BH / 2 + 14 + BTN / 2,
            LAND ? 300 : 280,
            i < lines.length ? L('Suivant ▸', 'Next ▸') : L('Continuer ▸', 'Continue ▸'),
            () => show(),
            true,
            BTN,
        );
        if (narr) {
            // chroniqueur : texte centré, en italique doré, entre deux filets
            const tt = scene.add
                .text(0, -14, ln.text, {
                    fontFamily: FONT_BODY,
                    fontStyle: 'italic 800',
                    fontSize: LAND ? '36px' : '40px',
                    color: '#f3dca0',
                    align: 'center',
                    wordWrap: { width: BW - 200 },
                    lineSpacing: 6,
                })
                .setOrigin(0.5);
            fit(tt, BW - 200, BH - 130, LAND ? 36 : 40, 18);
            items.push(tt);
            if (scene.textures.exists('i_chronique') && !ln.img) {
                // le livre de la chronique, posé à cheval sur le haut du cadre
                const bk = scene.add.image(0, -BH / 2 - 10, 'i_chronique').setDisplaySize(130, 130);
                scene.tweens.add({
                    targets: bk,
                    y: bk.y - 8,
                    duration: 1100,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
                items.push(bk);
                tt.setY(4);
            } else items.push(text(scene, 0, -BH / 2 + 34, '✦ ✦ ✦', 26, '#b98a4a'));
        } else {
            const ps = LAND ? 240 : 250,
                left = !mine;
            const px = left ? -BW / 2 + ps / 2 + 34 : BW / 2 - ps / 2 - 34;
            const py = LAND ? 0 : -BH / 2 + ps / 2 + 34;
            const key = scene.textures.exists(`avatar_${ln.who}`) ? `avatar_${ln.who}` : `heros_${ln.who}`;
            const por = scene.add.image(px, py, key).setDisplaySize(ps, ps);
            // héros envoûté : halo violet qui pulse derrière le portrait (campagne 2 : halo argenté d'éclat de miroir)
            if (ln.spell) {
                const halo = scene.add.circle(px, py, ps / 2 + 16, ln.shard ? 0x9fdcff : 0x9b4dff, 0.45);
                scene.tweens.add({
                    targets: halo,
                    scale: 1.1,
                    alpha: 0.18,
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
                items.push(halo);
            }
            const col = isBossId(ln.who)
                ? ln.who === 'x_reflet'
                    ? '#bfe6ff'
                    : '#d8b0ff'
                : h
                  ? FACTION[h.faction].color
                  : '#f0c24b';
            // téléphone : nom à côté du portrait, texte en dessous sur toute la largeur ; ordinateur : nom et texte à côté
            const M = 80; // marge intérieure : les coins ferrés du cadre débordent de ~70 px
            const tw = LAND ? BW - ps - 34 - 36 - M : BW - 2 * M;
            const tx = LAND ? (left ? px + ps / 2 + 36 : -BW / 2 + M) : -BW / 2 + M;
            const nx = LAND ? tx : left ? px + ps / 2 + 30 : -BW / 2 + M,
                nw = BW - ps - 34 - 36 - M;
            const nm = scene.add
                .text(nx, LAND ? -BH / 2 + 66 : py - 30, h?.name ?? '', {
                    fontFamily: `"Lilita One", ${FONT}`,
                    fontSize: '46px',
                    color: col,
                    stroke: '#000',
                    strokeThickness: 6,
                })
                .setOrigin(0, 0.5);
            fit(nm, nw, 60, 46, 20);
            const sub = scene.add
                .text(
                    nx,
                    nm.y + 46,
                    (h?.title ?? '') +
                        (ln.spell
                            ? ln.shard
                                ? L(' · sous l’éclat', ' · under the shard')
                                : L(' · envoûtement', ' · bewitched')
                            : ''),
                    {
                        fontFamily: FONT_BODY,
                        fontStyle: '800',
                        fontSize: '24px',
                        color: ln.spell ? '#c79bff' : '#9a927f',
                    },
                )
                .setOrigin(0, 0.5);
            fit(sub, nw, 32, 24, 12);
            const ty = LAND ? 50 : (py + ps / 2 + BH / 2 - 60) / 2;
            const th = LAND ? 150 : BH / 2 - 60 - (py + ps / 2) - 10;
            const tt = scene.add
                .text(tx, ty, `« ${ln.text} »`, {
                    fontFamily: FONT_BODY,
                    fontStyle: '800',
                    fontSize: LAND ? '34px' : '40px',
                    color: '#efe8d8',
                    wordWrap: { width: tw },
                    lineSpacing: 4,
                })
                .setOrigin(0, 0.5);
            fit(tt, tw, th, LAND ? 34 : 40, 16);
            items.push(por, nm, sub, tt);
        }
        items.push(hint);
        // illustration de la scène, encadrée, au-dessus de la bulle (le tout centré à l'écran)
        let by = H / 2 - 24 - BTN / 2;
        if (pic) by = picY;
        else if (ln.img && scene.textures.exists(ln.img)) {
            const src = scene.textures.get(ln.img).getSourceImage() as { width: number; height: number };
            const iw = LAND ? Math.min(740, ((H - BH - 170 - BTN) * src.width) / src.height) : BW - 20,
                ih = (iw * src.height) / src.width,
                PAD = 22;
            const total = ih + 2 * PAD + 26 + BH + 30 + BTN,
                top = (H - total) / 2;
            const im = scene.add.image(0, 0, ln.img).setDisplaySize(iw, ih);
            const frame = frameOver(scene, 0, 0, iw, ih);
            pic = scene.add
                .container(W / 2, top + PAD + ih / 2, frame.depth < 0 ? [frame, im] : [im, frame])
                .setDepth(depth + 1)
                .setAlpha(0)
                .setScale(0.94);
            scene.tweens.add({ targets: pic, alpha: 1, scale: 1, duration: 320, ease: 'Back.out' });
            by = picY = top + ih + 2 * PAD + 26 + BH / 2;
            picKey = ln.img;
        }
        const from = narr ? 0 : mine ? 60 : -60;
        box = scene.add
            .container(W / 2 + from, by, items)
            .setDepth(depth + 1)
            .setAlpha(0);
        scene.tweens.add({ targets: box, alpha: 1, x: W / 2, duration: 260, ease: 'Cubic.out' });
        sfx(narr ? 'page' : 'click'); // narration : une page qui se tourne ; réplique : le son des boutons
    };
    dim.on('pointerup', show);
    show();
}
