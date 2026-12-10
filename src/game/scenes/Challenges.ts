// Mode Défi : les peuples en onglets (emblèmes, défis gagnés / total), puis pour le peuple choisi :
//   - ordinateur : la liste de ses défis à gauche (défile en douceur, comme la campagne), la fiche du défi choisi à droite ;
//   - téléphone : une bande de médaillons qui défile de côté, la fiche dessous.
// La fiche : titre, ambiance, le duel (ton héros contre l'adversaire, Cœur et Lueur adverses), la récompense de la
// 1re victoire avec le trophée exposé, et « Voir le deck » / « Au combat ! » — ou ce qu'il faut gagner pour l'ouvrir
// (isOpenBy, src/game/challenges.ts). « Au combat ! » lance la partie (PlayScene, { challenge: id }).
import * as Phaser from 'phaser';
import { music, sfx } from '../audio.ts';
import { state } from '../state.ts';
import { L } from '../../i18n.ts';
import { CARD_BY_ID } from '../../cards/index.ts';
import { FACTION, FACTION_IDS } from '../../factions.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { CONFIG } from '../../config.ts';
import { CHALLENGE_BY_ID, CHALLENGES, DIFF_NAME, type ChallengeDef } from '../../challenges.ts';
import type { Faction } from '../../types.ts';
import { isOpen, isWon, rewardOf, setupOf, wonCount } from '../challenges.ts';
import { CardView, RATIO, showPreview } from '../card.ts';
import { visualFile } from '../../visuals.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    FONT,
    H,
    HEAD_Y,
    header,
    LAND,
    modal,
    optionsButtons,
    panel,
    ribbonTitle,
    roundButton,
    scrollBar,
    text,
    W,
} from '../ui.ts';

/** Couleur de chaque difficulté (normal, moyen, dur). */
const DIFF_COLOR = ['#9fe08a', '#ffb36b', '#ff7a6a'];

/** Ce qu'il faut gagner pour débloquer un défi fermé : le défi requis, nommé (« Gagne d'abord « Chevalerie » »). */
function lockText(c: ChallengeDef): string {
    const need = c.after ? CHALLENGE_BY_ID[c.after] : undefined;
    return need
        ? L(`Gagne d’abord « ${need.title} »`, `Win “${need.title}” first`)
        : L('Défi verrouillé', 'Challenge locked');
}

export class ChallengeScene extends Phaser.Scene {
    constructor() {
        super('defis');
    }
    private faction: Faction = 'humains';
    private page: Phaser.GameObjects.GameObject[] = [];
    private popup: Phaser.GameObjects.GameObject[] = [];
    private tabsBottom = 0;
    private tabs: { f: Faction; ring: Phaser.GameObjects.Image; c: Phaser.GameObjects.Container }[] = [];

    init(data: { faction?: Faction }) {
        // peuple affiché : celui demandé, sinon le premier qui a un défi ouvert pas encore gagné
        this.faction =
            data?.faction ??
            FACTION_IDS.find((f) => CHALLENGES.some((c) => c.faction === f && isOpen(c) && !isWon(c.id))) ??
            'humains';
        this.page = [];
        this.popup = [];
        this.tabs = [];
    }

    create() {
        music.play('menu'); // retour de bataille : fin du jingle, reprise de la musique de menu
        this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.6).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => {
            if (this.popup.length) return;
            this.scene.start('modes');
        }).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const top = header(this, { title: L('Défis', 'Challenges') });
        const prog = text(
            this,
            W / 2,
            top + (LAND ? 24 : 34),
            L(
                `${wonCount()}/${CHALLENGES.length} défis réussis`,
                `${wonCount()}/${CHALLENGES.length} challenges completed`,
            ),
            LAND ? 30 : 36,
            '#8dff9a',
            { stroke: '#000', strokeThickness: 5 },
        );
        fit(prog, W - 300, 50, LAND ? 30 : 36, 16);
        this.buildTabs(top + (LAND ? 110 : 120));
        this.show(this.faction);
        this.loadTrophies();
    }

    /** Les 10 emblèmes (une rangée en paysage, deux en portrait), avec le nombre de défis gagnés. */
    /**
     * Emblèmes des peuples sur une seule rangée, quel que soit leur nombre : s'ils ne tiennent pas dans la largeur, la
     * rangée défile en douceur (glisser, molette, flèches ‹ ›), comme la liste des défis, et montre le peuple choisi.
     */
    private buildTabs(y0: number) {
        const size = LAND ? 104 : 120,
            step = size + (LAND ? 46 : 56),
            margin = LAND ? 120 : 96;
        const area = { x: margin, y: y0 - size / 2 - 34, w: W - 2 * margin, h: size + 104 };
        this.tabsBottom = y0 + size / 2 + 56;
        const count = FACTION_IDS.length;
        const full = count * step;
        const min = Math.min(0, area.w - full);
        const x0 = min < 0 ? area.x + step / 2 : W / 2 - ((count - 1) * step) / 2;

        const strip = this.add.container(0, 0);
        let moved = () => false;
        if (min < 0) {
            clipView(this, strip, area, () => this.popup.length > 0);
            const baseX = strip.x;
            const sc = dragScroll(
                this,
                'x',
                min,
                (v) => (strip.x = baseX + v),
                () => !this.popup.length,
                area,
            );
            moved = sc.moved;
            this.tabScroll = sc;
            // flèches : défilent de trois emblèmes ; grisées au bout
            const slide = (d: number) => {
                if (this.popup.length) return;
                sfx('click');
                const anim = { v: sc.get() };
                const to = Math.max(min, Math.min(0, sc.get() - d * step * 3));
                this.tweens.add({
                    targets: anim,
                    v: to,
                    duration: 320,
                    ease: 'Cubic.out',
                    onUpdate: () => sc.set(anim.v),
                });
            };
            const prev = roundButton(this, margin / 2, y0, '‹', () => slide(-1), LAND ? 90 : 96).setDepth(45);
            const next = roundButton(this, W - margin / 2, y0, '›', () => slide(1), LAND ? 90 : 96).setDepth(45);
            const tick = () => {
                prev.setAlpha(sc.get() < -4 ? 1 : 0.3);
                next.setAlpha(sc.get() > min + 4 ? 1 : 0.3);
            };
            this.events.on('update', tick);
            this.events.once('shutdown', () => this.events.off('update', tick));
            // le peuple affiché est visible d'emblée
            const at = FACTION_IDS.indexOf(this.faction);
            sc.set(Math.max(min, Math.min(0, area.w / 2 - (at + 0.5) * step)));
        }

        FACTION_IDS.forEach((f, i) => {
            const ring = this.add
                .image(0, 0, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(size * 1.8, size * 1.8)
                .setAlpha(0);
            const key = this.textures.exists(`i_embleme_${f}`) ? `i_embleme_${f}` : `embleme_${f}`;
            const em = this.add.image(0, 0, key);
            em.setScale(size / Math.max(em.width, em.height));
            const all = CHALLENGES.filter((c) => c.faction === f);
            const n = all.filter((c) => isWon(c.id)).length;
            // défis gagnés sur le total du peuple (« ★ 2/5 »)
            const stars = text(
                this,
                0,
                size / 2 + 24,
                `★ ${n}/${all.length}`,
                LAND ? 26 : 30,
                n === all.length && n > 0 ? '#ffd24a' : '#c9bea4',
                { stroke: '#000', strokeThickness: 5 },
            );
            const c = this.add
                .container(x0 + i * step, y0, [ring, em, stars])
                .setSize(size, size + 40)
                .setInteractive({ useHandCursor: true });
            c.on('pointerup', () => {
                if (this.popup.length || f === this.faction || moved()) return;
                sfx('click');
                this.show(f);
            });
            c.on('pointerover', () => {
                if (f !== this.faction) this.tweens.add({ targets: c, scale: 1.08, duration: 100 });
            });
            c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
            strip.add(c);
            this.tabs.push({ f, ring, c });
        });
    }

    /** Défilement de la rangée des emblèmes (quand ils ne tiennent pas tous). */
    private tabScroll: ReturnType<typeof dragScroll> | null = null;

    /**
     * Charge les images des trophées réglés dans l'admin (art/custom/ui/tr_defi_<id>.webp), puis redessine la liste.
     * Les textures restent ensuite pour l'écran de victoire.
     */
    private loadTrophies() {
        const keys = CHALLENGES.map((c) => rewardOf(c).trophy).filter(
            (k): k is string => !!k && !this.textures.exists(k),
        );
        if (!keys.length) return;
        this.load.setPath('art/');
        for (const k of keys) this.load.image(k, visualFile(k));
        this.load.once('complete', () => {
            if (this.scene.isActive()) this.show(this.faction);
        });
        this.load.start();
    }

    /** Défilement de la liste affichée (détruit en changeant de peuple). */
    private scroller: ReturnType<typeof dragScroll> | null = null;
    /** Défi dont la fiche est ouverte. */
    private selected: ChallengeDef | null = null;
    /** Objets de la fiche (refaite à chaque choix). */
    private sheet: Phaser.GameObjects.GameObject[] = [];
    /** Rangées de la liste, pour montrer laquelle est choisie. */
    private rows: { c: ChallengeDef; mark: Phaser.GameObjects.Image; box: Phaser.GameObjects.Container }[] = [];

    private show(f: Faction) {
        this.faction = f;
        for (const t of this.tabs) {
            const on = t.f === f;
            this.tweens.killTweensOf(t.ring);
            t.ring.setAlpha(on ? 0.75 : 0);
            if (on)
                this.tweens.add({
                    targets: t.ring,
                    alpha: 0.4,
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            t.c.setScale(on ? 1.12 : 1);
        }
        this.page.forEach((o) => o.destroy());
        this.page = [];
        this.scroller?.destroy();
        this.scroller = null;
        this.rows = [];

        const list = CHALLENGES.filter((c) => c.faction === f);
        // fiche ouverte : le défi gardé s'il est de ce peuple, sinon le premier ouvert pas encore gagné, sinon le premier
        const keep = this.selected && list.includes(this.selected) ? this.selected : null;
        this.selected = keep ?? list.find((c) => isOpen(c) && !isWon(c.id)) ?? list[0] ?? null;
        const area = this.layout();
        this.buildList(list, area.list);
        this.drawSheet(area.sheet);
    }

    /**
     * Zones de l'écran sous les emblèmes. Ordinateur : la liste des défis à gauche, la fiche du défi choisi à droite.
     * Téléphone : une bande de défis qui défile de côté, la fiche dessous.
     */
    private layout() {
        const top = this.tabsBottom + (LAND ? 6 : 10),
            bottom = H - (LAND ? 26 : 30);
        if (LAND) {
            const lw = Math.min(660, Math.round(W * 0.32));
            return {
                list: { x: 50, y: top, w: lw, h: bottom - top },
                sheet: { x: 50 + lw + 36, y: top, w: W - 50 - lw - 36 - 50, h: bottom - top },
            };
        }
        const stripH = 230;
        return {
            list: { x: 0, y: top, w: W, h: stripH },
            sheet: { x: 24, y: top + stripH + 16, w: W - 48, h: bottom - top - stripH - 16 },
        };
    }

    // ---------- liste des défis ----------

    /**
     * Les défis du peuple, qui défilent en douceur comme les livres de la campagne (glisser, molette, barre de
     * défilement) : en colonne de rangées sur ordinateur, en bande de médaillons sur téléphone.
     */
    private buildList(list: ChallengeDef[], outer: { x: number; y: number; w: number; h: number }) {
        // ordinateur : la liste vit dans un panneau encadré (comme la fiche) ; les rangées glissent sous son cadre
        let area = outer;
        if (LAND) {
            const K = 1.4;
            const frame = panel(this, outer.x + outer.w / 2, outer.y + outer.h / 2, outer.w * K, outer.h * K).setScale(
                1 / K,
            );
            this.page.push(frame);
            const IN = 30;
            area = { x: outer.x + IN, y: outer.y + IN, w: outer.w - 2 * IN, h: outer.h - 2 * IN };
        }
        const SB = LAND ? 40 : 0, // colonne de la barre de défilement (ordinateur)
            RH = LAND ? 112 : 200, // rangées compactes : 5 à 6 défis visibles, les autres en faisant défiler
            CW = LAND ? area.w - SB - 10 : 190,
            GAP = LAND ? 12 : 16;
        const count = list.length;
        const full = count * ((LAND ? RH : CW) + GAP) - GAP + 20;
        const visible = LAND ? area.h : area.w;
        const min = Math.min(0, visible - full);

        const holder = this.add.container(0, 0);
        this.page.push(holder);
        clipView(this, holder, area, () => this.popup.length > 0);
        const baseX = holder.x;
        const sc = dragScroll(
            this,
            LAND ? 'y' : 'x',
            min,
            (v) => {
                if (LAND) holder.y = v;
                else holder.x = baseX + v;
            },
            () => !this.popup.length,
            area,
        );
        this.scroller = sc;

        // téléphone : bande centrée si elle tient dans l'écran
        const x0 = LAND ? area.x : min < 0 ? area.x + 20 : area.x + (area.w - full) / 2 + 10;
        list.forEach((c, i) => {
            const item = LAND
                ? this.listRow(c, area.x + CW / 2, area.y + 10 + RH / 2 + i * (RH + GAP), CW, RH)
                : this.listChip(c, x0 + CW / 2 + i * (CW + GAP), area.y + area.h / 2, CW, RH);
            item.setAlpha(0);
            holder.add(item);
            this.tweens.add({
                targets: item,
                alpha: c === this.selected ? 1 : 0.72,
                duration: 260,
                delay: Math.min(i, 6) * 50,
            });
        });
        if (LAND && min < 0)
            this.page.push(
                ...scrollBar(
                    this,
                    area.x + area.w - SB / 2,
                    area.y + 16,
                    area.h - 32,
                    area.h,
                    full,
                    min,
                    sc.get,
                    sc.set,
                    9,
                ),
            );
    }

    /** État d'un défi pour la liste : icône (cadenas, coupe gagnée) et couleur du titre. */
    private status(c: ChallengeDef) {
        const won = isWon(c.id),
            open = isOpen(c);
        return { won, open, color: !open ? '#8a8070' : won ? '#9fe08a' : '#f0c24b' };
    }

    /** Portrait rond d'un héros (avatar s'il existe, sinon portrait). */
    private face(id: string, x: number, y: number, size: number) {
        const key = this.textures.exists(`avatar_${id}`) ? `avatar_${id}` : `heros_${id}`;
        return this.add.image(x, y, key).setDisplaySize(size, size);
    }

    /** Rend une rangée ou un médaillon cliquable : ouvre sa fiche (un glisser de la liste ne compte pas). */
    private pickable(o: Phaser.GameObjects.Container, c: ChallengeDef, w: number, h: number) {
        o.setSize(w, h).setInteractive({ useHandCursor: true });
        o.on('pointerup', () => {
            if (this.popup.length || this.scroller?.moved() || this.selected === c) return;
            sfx('click');
            this.selected = c;
            this.markSelected();
            this.drawSheet(this.layout().sheet);
        });
        o.on('pointerover', () => this.tweens.add({ targets: o, scale: 1.02, duration: 100 }));
        o.on('pointerout', () => this.tweens.add({ targets: o, scale: 1, duration: 100 }));
        return o;
    }

    /** Halo doré doux, un peu plus grand que la plaque, posé derrière elle. */
    private halo(w: number, h: number) {
        return this.add
            .image(0, 0, 'spark')
            .setTint(0xffd070)
            .setBlendMode('ADD')
            .setDisplaySize(w * 1.12, h * 2.1)
            .setAlpha(0.7);
    }

    /** Le défi choisi ressort dans la liste : liseré doré, pleine lumière ; les autres sont un peu éteints. */
    private markSelected() {
        for (const r of this.rows) {
            const on = r.c === this.selected;
            r.mark.setVisible(on);
            r.box.setAlpha(on ? 1 : 0.72);
        }
    }

    /** Rangée de la liste (ordinateur) : adversaire, titre, difficulté, et à droite l'état (cadenas, trophée gagné). */
    private listRow(c: ChallengeDef, x: number, y: number, w: number, h: number) {
        const st = this.status(c);
        const plate = this.textures.exists('amis_rangee')
            ? this.add.nineslice(0, 0, 'amis_rangee', undefined, w, h, 60, 60, 36, 36)
            : this.add.rectangle(0, 0, w, h, 0x1b2233);
        // défi choisi : halo doré derrière la plaque (la plaque a déjà son liseré)
        const mark = this.halo(w, h).setVisible(this.selected === c);
        const ps = h - 44;
        const face = this.face(c.foe, -w / 2 + 30 + ps / 2, 0, ps);
        if (!st.open) face.setTint(0x555060);
        const tx = -w / 2 + 50 + ps,
            tw = w - (tx + w / 2) - 90;
        const title = this.add
            .text(tx, -14, c.title, {
                fontFamily: `"Lilita One", ${FONT}`,
                fontSize: '36px',
                color: st.color,
                stroke: '#000',
                strokeThickness: 6,
            })
            .setOrigin(0, 0.5);
        fit(title, tw, 46, 36, 18);
        const diff = text(this, tx, 28, `${'★'.repeat(c.diff + 1)} ${DIFF_NAME[c.diff]}`, 24, DIFF_COLOR[c.diff], {
            stroke: '#000',
            strokeThickness: 4,
        }).setOrigin(0, 0.5);
        fit(diff, tw, 32, 24, 12);
        const items: Phaser.GameObjects.GameObject[] = [mark, plate, face, title, diff];
        const ix = w / 2 - 56;
        const trophy = rewardOf(c).trophy;
        if (!st.open) items.push(this.icon('i_verrou', ix, 0, 64));
        else if (st.won)
            items.push(
                trophy && this.textures.exists(trophy)
                    ? this.icon(trophy, ix, 0, 84)
                    : this.icon('i_vaincu', ix, 0, 70),
            );
        else items.push(text(this, ix, 0, '›', 60, '#f0c24b', { stroke: '#000', strokeThickness: 6 }));
        const row = this.add.container(x, y, items);
        this.rows.push({ c, mark, box: row });
        return this.pickable(row, c, w, h);
    }

    /** Médaillon de la bande (téléphone) : adversaire, étoiles, état, titre en dessous. */
    private listChip(c: ChallengeDef, x: number, y: number, w: number, h: number) {
        const st = this.status(c);
        const plate = this.textures.exists('amis_rangee')
            ? this.add.nineslice(0, 0, 'amis_rangee', undefined, w, h, 60, 60, 36, 36)
            : this.add.rectangle(0, 0, w, h, 0x1b2233);
        const mark = this.halo(w, h).setVisible(this.selected === c);
        const face = this.face(c.foe, 0, -26, 104);
        if (!st.open) face.setTint(0x555060);
        const stars = text(this, 0, 44, '★'.repeat(c.diff + 1), 28, DIFF_COLOR[c.diff], {
            stroke: '#000',
            strokeThickness: 4,
        });
        const title = text(this, 0, 76, c.title, 22, st.color, { stroke: '#000', strokeThickness: 4 });
        fit(title, w - 24, 28, 22, 12);
        const items: Phaser.GameObjects.GameObject[] = [mark, plate, face, stars, title];
        const trophy = rewardOf(c).trophy;
        if (!st.open) items.push(this.icon('i_verrou', w / 2 - 30, -h / 2 + 30, 48));
        else if (st.won)
            items.push(
                trophy && this.textures.exists(trophy)
                    ? this.icon(trophy, w / 2 - 32, -h / 2 + 36, 60)
                    : this.icon('i_vaincu', w / 2 - 30, -h / 2 + 30, 52),
            );
        const chip = this.add.container(x, y, items);
        this.rows.push({ c, mark, box: chip });
        return this.pickable(chip, c, w, h);
    }

    /** Petite image mise à la hauteur voulue. */
    private icon(key: string, x: number, y: number, h: number) {
        const im = this.add.image(x, y, key);
        return im.setScale(h / im.height);
    }

    // ---------- fiche du défi choisi ----------

    /**
     * Fiche du défi choisi, dans un grand panneau : titre sur ruban, ambiance, le duel (ton héros contre l'adversaire,
     * Cœur et Lueur adverses), la récompense de la 1re victoire avec le trophée exposé, puis les boutons (ou ce qu'il
     * faut gagner pour l'ouvrir).
     */
    private drawSheet(area: { x: number; y: number; w: number; h: number }) {
        this.sheet.forEach((o) => o.destroy());
        this.sheet = [];
        const c = this.selected;
        if (!c) return;
        const cx = area.x + area.w / 2,
            cy = area.y + area.h / 2;
        const K = 1.4;
        const items: Phaser.GameObjects.GameObject[] = [panel(this, 0, 0, area.w * K, area.h * K).setScale(1 / K)];
        const pad = 64,
            iw = area.w - pad * 2,
            topY = -area.h / 2 + 56;

        // titre et ambiance
        // difficulté dans le coin haut gauche, le ruban du titre au centre (il lui laisse la place)
        const diff = text(
            this,
            -iw / 2 + 4,
            topY - 8,
            `${'★'.repeat(c.diff + 1)} ${DIFF_NAME[c.diff]}`,
            26,
            DIFF_COLOR[c.diff],
            { stroke: '#000', strokeThickness: 5 },
        ).setOrigin(0, 0.5);
        fit(diff, 200, 34, 26, 12);
        const ribbonW = Math.min(760, iw - 2 * (diff.displayWidth + 30));
        const ribbon = ribbonTitle(this, 0, topY + 14, c.title, ribbonW, LAND ? 46 : 44);
        const desc = text(this, 0, topY + 70, c.desc, LAND ? 26 : 28, '#e8dcc0', {
            align: 'center',
            wordWrap: { width: iw },
        }).setOrigin(0.5, 0);
        fit(desc, iw, 70, LAND ? 26 : 28, 14);
        items.push(ribbon, diff, desc);

        // boutons (ou cadenas) en bas ; entre les deux, le duel et la récompense
        const by = area.h / 2 - (LAND ? 66 : 104);
        const midTop = topY + 70 + Math.min(70, desc.displayHeight) + 18,
            midBot = by - (LAND ? 56 : 74);
        if (LAND) {
            const half = iw / 2 - 20;
            this.duel(c, -iw / 4 - 10, midTop, midBot, half, items);
            const sep = this.add.rectangle(0, (midTop + midBot) / 2, 3, midBot - midTop - 20, 0x6b4a26, 0.9);
            items.push(sep);
            this.reward(c, iw / 4 + 10, midTop, midBot, half, items);
        } else {
            const split = midTop + (midBot - midTop) * 0.46;
            this.duel(c, 0, midTop, split - 10, iw, items);
            this.reward(c, 0, split + 10, midBot, iw, items);
        }
        this.actions(c, by, iw, items);

        const box = this.add.container(cx, cy, items).setAlpha(0);
        this.tweens.add({ targets: box, alpha: 1, duration: 220 });
        this.sheet.push(box);
        this.page.push(box);
    }

    /** Le duel : ton héros contre l'adversaire, leurs noms, puis Cœur et Lueur adverses. */
    private duel(
        c: ChallengeDef,
        x: number,
        top: number,
        bottom: number,
        w: number,
        items: Phaser.GameObjects.GameObject[],
    ) {
        const cs = setupOf(c.id),
            me = HERO_BY_ID[cs.hero],
            foe = HERO_BY_ID[c.foe];
        const label = text(this, x, top + 16, L('Le duel', 'The duel'), 26, '#c9bea4', {
            stroke: '#000',
            strokeThickness: 4,
        });
        // portraits aussi grands que la place le permet ; noms et Cœur adverse juste dessous, le tout centré dans la zone
        const NAMES = 44,
            STATS = 46;
        const room = bottom - (top + 40);
        const ps = Math.max(80, Math.min(LAND ? 210 : 250, room - NAMES - STATS - 10, w / 2 - 70)),
            y0 = top + 40 + (room - (ps + NAMES + STATS)) / 2,
            py = y0 + ps / 2,
            statsY = y0 + ps + NAMES + STATS / 2,
            dx = Math.min(w / 4 + 10, ps / 2 + 90);
        const vs = text(this, x, py, 'VS', 56, '#ff8a6a', {
            fontFamily: `"Lilita One", ${FONT}`,
            stroke: '#000',
            strokeThickness: 9,
        });
        const nameW = dx * 2 - 30;
        const n1 = text(this, x - dx, py + ps / 2 + 24, me.name, 26, FACTION[me.faction].color, {
            stroke: '#000',
            strokeThickness: 5,
        });
        fit(n1, nameW, 34, 26, 12);
        const n2 = text(this, x + dx, py + ps / 2 + 24, foe.name, 26, FACTION[foe.faction].color, {
            stroke: '#000',
            strokeThickness: 5,
        });
        fit(n2, nameW, 34, 26, 12);
        const extra = cs.mana
            ? L(` · Lueur max ${CONFIG.MAX_MANA + cs.mana}`, ` · Max Glimmer ${CONFIG.MAX_MANA + cs.mana}`)
            : '';
        const stats = text(
            this,
            x,
            statsY,
            L(`Cœur adverse : ${cs.heart} PV${extra}`, `Enemy Heart: ${cs.heart} HP${extra}`),
            26,
            '#ffb0a0',
            {
                stroke: '#000',
                strokeThickness: 5,
            },
        );
        fit(stats, w, 36, 26, 12);
        items.push(label, this.face(cs.hero, x - dx, py, ps), this.face(c.foe, x + dx, py, ps), vs, n1, n2, stats);
    }

    /** Récompense de la 1re victoire : le trophée exposé en grand, puis gemmes, pack, carte et titre de profil. */
    private reward(
        c: ChallengeDef,
        x: number,
        top: number,
        bottom: number,
        w: number,
        items: Phaser.GameObjects.GameObject[],
    ) {
        const r = rewardOf(c),
            won = isWon(c.id);
        const head = text(
            this,
            x,
            top + 16,
            won ? L('Récompense reçue ✓', 'Reward claimed ✓') : L('Récompense de la 1re victoire', 'First-win reward'),
            26,
            won ? '#8dff9a' : '#c9bea4',
            { stroke: '#000', strokeThickness: 4 },
        );
        fit(head, w, 34, 26, 12);
        items.push(head);
        const hasTrophy = !!r.trophy && this.textures.exists(r.trophy);
        const titleLine = (y: number) => {
            if (!r.title) return;
            const t = text(this, x, y, L(`+ titre « ${r.title} »`, `+ title “${r.title}”`), 24, '#ffe08a', {
                stroke: '#000',
                strokeThickness: 4,
            });
            fit(t, w, 32, 24, 12);
            items.push(t);
        };
        if (!hasTrophy) {
            // sans trophée : gemmes, pack et carte en grand, centrés dans la colonne, le titre de profil dessous
            const rowH = LAND ? 170 : 180,
                block = rowH + (r.title ? 56 : 0),
                y0 = top + 40 + (bottom - (top + 40) - block) / 2;
            if (!r.gems && !r.pack && !r.card && !r.title) {
                items.push(
                    text(this, x, y0 + block / 2, L('Pour la gloire !', 'For glory!'), 30, '#c9bea4', {
                        stroke: '#000',
                        strokeThickness: 5,
                    }),
                );
                return;
            }
            this.rewardItems(r, x, y0 + rowH / 2, rowH, won, items);
            titleLine(y0 + rowH + 34);
            return;
        }
        // avec trophée : titre de profil en bas, la rangée gemmes / pack / carte au-dessus, le trophée exposé en haut (il flotte doucement)
        let lineY = bottom - 20;
        if (r.title) {
            titleLine(lineY);
            lineY -= 46;
        }
        const rowH = LAND ? 110 : 120;
        const rowY = lineY - rowH / 2;
        this.rewardItems(r, x, rowY, rowH, won, items);
        const space = rowY - rowH / 2 - 12 - (top + 40);
        if (space > 60) {
            const ty = top + 40 + space / 2;
            const trophy = this.icon(r.trophy!, x, ty, space * 0.92);
            if (won) trophy.setAlpha(0.85);
            items.push(trophy);
            this.tweens.add({ targets: trophy, y: ty - 6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
    }

    /** Rangée gemmes, pack et carte, centrée en x (la carte s'agrandit au toucher). */
    private rewardItems(
        r: ReturnType<typeof rewardOf>,
        cx: number,
        y: number,
        h: number,
        won: boolean,
        items: Phaser.GameObjects.GameObject[],
    ) {
        // gap : écart avant l'élément suivant (serré entre la gemme et son nombre, large entre deux récompenses)
        const row: { o: Phaser.GameObjects.GameObject & { x: number }; w: number; gap?: number }[] = [];
        if (r.gems) {
            const gem = this.add.image(0, y, 'gemme_verte');
            gem.setScale((h * 0.45) / gem.height);
            const size = Math.round(Math.max(36, h * 0.32));
            const gt = text(this, 0, y, `+${r.gems}`, size, '#8dff7a', {
                stroke: '#000',
                strokeThickness: 5,
            }).setOrigin(0, 0.5);
            row.push({ o: gem, w: gem.displayWidth, gap: 12 }, { o: gt, w: gt.width });
        }
        if (r.pack && this.textures.exists(`pack_${r.pack}`)) {
            const p = this.add.image(0, y, `pack_${r.pack}`);
            p.setScale(h / p.height);
            row.push({ o: p, w: p.displayWidth });
        }
        if (r.card) {
            const CW = h / RATIO,
                v = new CardView(this, r.card, CW, { still: true }).setPosition(0, y).setSize(CW, CW * RATIO);
            v.setInteractive({ useHandCursor: true }).on('pointerup', () => {
                if (this.popup.length) return;
                sfx('click');
                this.preview(r.card!);
            });
            row.push({ o: v, w: CW });
        }
        const GAP = 48;
        const gapOf = (i: number) => (i < row.length - 1 ? (row[i].gap ?? GAP) : 0);
        const tot = row.reduce((a, b, i) => a + b.w + gapOf(i), 0);
        let rx = cx - tot / 2;
        row.forEach((it, i) => {
            it.o.x = rx + (it.o instanceof Phaser.GameObjects.Text ? 0 : it.w / 2);
            rx += it.w + gapOf(i);
            if (won) (it.o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha?.(0.55);
            items.push(it.o);
        });
    }

    /** Bas de la fiche : « Voir le deck » et « Au combat ! » (« Rejouer » s'il est gagné), ou le cadenas et la condition. */
    private actions(c: ChallengeDef, by: number, iw: number, items: Phaser.GameObjects.GameObject[]) {
        const st = this.status(c);
        if (!st.open) {
            // cadenas et condition sur une ligne, centrés là où seraient les boutons
            const size = LAND ? 30 : 32;
            const msg = text(this, 0, by + 10, lockText(c), size, '#ffd890', { stroke: '#000', strokeThickness: 6 });
            fit(msg, iw - 120, 44, size, 14);
            const lock = this.icon('i_verrou', 0, by + 6, LAND ? 72 : 80);
            const gap = 16,
                total = lock.displayWidth + gap + msg.displayWidth;
            lock.x = -total / 2 + lock.displayWidth / 2;
            msg.x = lock.x + lock.displayWidth / 2 + gap + msg.displayWidth / 2;
            items.push(lock, msg);
            return;
        }
        const bh = LAND ? 96 : 120,
            bw = Math.min(LAND ? 340 : 420, (iw - 40) / 2);
        items.push(
            button(
                this,
                -bw / 2 - 16,
                by + 10,
                bw,
                L('Voir le deck', 'See the deck'),
                () => {
                    if (!this.popup.length) this.deckOf(c);
                },
                false,
                bh,
            ),
            button(
                this,
                bw / 2 + 16,
                by + 10,
                bw,
                st.won ? L('Rejouer', 'Replay') : L('Au combat !', 'Fight!'),
                () => {
                    if (!this.popup.length) this.play(c);
                },
                !st.won,
                bh,
            ),
        );
    }

    private play(c: ChallengeDef) {
        sfx('click');
        state.campaign = '';
        state.duel = null;
        this.cameras.main.fadeOut(240, 5, 6, 10);
        this.time.delayedCall(250, () => this.scene.start('play', { challenge: c.id }));
    }

    private preview(id: string) {
        const close = showPreview(this, id, 80);
        const veil = this.add
            .rectangle(W / 2, H / 2, W, H, 0, 0)
            .setDepth(200)
            .setInteractive();
        this.popup.push(veil);
        this.time.delayedCall(50, () =>
            veil.once('pointerup', () => {
                close();
                veil.destroy();
                this.popup = this.popup.filter((o) => o !== veil);
            }),
        );
    }

    /** Le deck imposé : une carte par sorte, avec le nombre d'exemplaires (toucher pour agrandir). */
    private deckOf(c: ChallengeDef) {
        sfx('click');
        const cs = setupOf(c.id),
            n: Record<string, number> = {};
        for (const id of cs.cards) n[id] = (n[id] ?? 0) + 1;
        const ids = Object.keys(n).sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
        const PW = Math.min(W - 60, LAND ? 1700 : W - 40),
            PH = Math.min(H - 40, LAND ? 1040 : 1750);
        const COLS = LAND ? Math.ceil(ids.length / 3) : 4,
            ROWS = Math.ceil(ids.length / COLS);
        // fenêtre commune (ui.modal) : ruban de titre, la grille des cartes (toucher pour agrandir), Fermer
        const m = modal(this, {
            w: PW,
            h: PH,
            depth: 60,
            title: L(`Deck imposé · ${c.title}`, `Set deck · ${c.title}`),
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        const B = m.body,
            gridTop = B.y + 6,
            gridH = B.h - 12,
            cellW = B.w / COLS,
            cellH = gridH / ROWS;
        const cw = Math.min(cellW - 16, (cellH - 50) / RATIO);
        ids.forEach((id, i) => {
            const x = B.x + cellW * (i % COLS) + cellW / 2,
                y = gridTop + cellH * Math.floor(i / COLS) + cellH / 2 - 14;
            const v = new CardView(this, id, cw, { still: true }).setPosition(x, y);
            v.setSize(cw, cw * RATIO).setInteractive({ useHandCursor: true });
            v.on('pointerup', () => {
                sfx('click');
                const close = showPreview(this, id, 90);
                const veil = this.add
                    .rectangle(W / 2, H / 2, W, H, 0, 0)
                    .setDepth(300)
                    .setInteractive();
                this.time.delayedCall(50, () =>
                    veil.once('pointerup', () => {
                        close();
                        veil.destroy();
                    }),
                );
            });
            const k = text(this, x, y + (cw * RATIO) / 2 + 22, `×${n[id]}`, 30, '#ffe08a', {
                stroke: '#000',
                strokeThickness: 5,
            });
            m.add(v, k);
        });
        this.popup = m.objs;
    }
}
