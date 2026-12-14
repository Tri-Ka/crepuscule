// « Mes decks » : tous les decks du joueur, tous peuples confondus, en tuiles (héros, nom, peuple, nombre de cartes).
// Le deck actif porte l'étiquette « ✓ Deck actif » ; « Sélectionner » (ou toucher la tuile) en fait le deck actif après
// confirmation ; crayon : son éditeur ; corbeille : le supprimer (confirmation). La tuile « Nouveau deck » demande le
// peuple puis ouvre l'éditeur du deck créé. Ouvert en touchant le héros de l'accueil.
import * as Phaser from 'phaser';
import { CONFIG } from '../../config.ts';
import { FACTIONS } from '../../factions.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import type { Faction } from '../../types.ts';
import { L, P } from '../../i18n.ts';
import { music, sfx } from '../audio.ts';
import { heroAvatar, heroAvatarKey } from '../avatar.ts';
import {
    activeFaction,
    beginEdit,
    loadActive,
    deckPlayable,
    FR,
    loadBook,
    pickFaction,
    removeDeck,
    savedHero,
    selectDeck,
    state,
} from '../state.ts';
import {
    button,
    clipView,
    confirmBox,
    cover,
    dragScroll,
    fit,
    H,
    HEAD_Y,
    header,
    HOVER,
    isTouch,
    LAND,
    type ModalWin,
    optionsButtons,
    panel,
    pill,
    ribbonTitle,
    roundButton,
    scrollBar,
    text,
    W,
} from '../ui.ts';

/**
 * Taille d'une tuile à l'échelle 1. Ordinateur : tuile en hauteur, plusieurs par ligne ; téléphone : une seule par
 * ligne, en bandeau (héros à gauche, nom et cartes au milieu, boutons à droite).
 */
const TW = LAND ? 360 : 940,
    TH = LAND ? 470 : 230;
/** Opacité du voile sombre posé sur les decks non actifs (le deck actif reste net et auréolé). */
const DIM = 0.45;
/** Colonnes, écart entre tuiles, largeur gardée à droite pour la barre de défilement. */
const COLS = LAND ? Math.max(4, Math.floor((W - 52) / (TW + 36))) : 1,
    GAP = LAND ? 36 : 30,
    SB = 52;

/** Un deck de la liste : son peuple et sa place dans le carnet de ce peuple. */
interface DeckRef {
    faction: Faction;
    index: number;
    name: string;
    cards: string[];
    active: boolean;
}

/**
 * Decks à montrer : ceux qui ont au moins une carte, plus le deck actif même vide ; le deck actif en premier,
 * puis par peuple dans l'ordre du jeu.
 */
function listDecks(): DeckRef[] {
    const act = activeFaction(),
        out: DeckRef[] = [];
    for (const f of FACTIONS) {
        const b = loadBook(f.id);
        b.list.forEach((d, i) => {
            const active = f.id === act && i === b.cur;
            if (d.cards.length || active) out.push({ faction: f.id, index: i, name: d.name, cards: d.cards, active });
        });
    }
    return out.sort((a, b) => Number(b.active) - Number(a.active));
}

/** Marge du halo doré autour d'une tuile (place pour le flou). */
const GLOW_M = 60;

/** Texture du halo du deck actif : lueur dorée floue à la forme de la tuile (dessinée une fois). */
function goldGlow(s: Phaser.Scene): string {
    const key = 'halo_deck_actif';
    if (s.textures.exists(key)) return key;
    const ct = s.textures.createCanvas(key, TW + 2 * GLOW_M, TH + 2 * GLOW_M)!,
        g = ct.context;
    // seul le flou est dessiné : la forme est repoussée hors du canevas
    g.shadowColor = 'rgba(255, 205, 90, 1)';
    g.shadowOffsetX = 4000;
    g.fillStyle = '#000';
    for (const blur of [44, 18]) {
        g.shadowBlur = blur;
        g.beginPath();
        g.roundRect(GLOW_M - 4000, GLOW_M, TW, TH, 24);
        g.fill();
    }
    ct.refresh();
    return key;
}

/** Encre des icônes dessinées (clair, cerné de sombre) : comme les boutons ronds de l'éditeur de deck. */
const INK = 0xf3ead8,
    DARK = 0x0b0d14;

/** Crayon incliné (modifier). */
function drawPencil(g: Phaser.GameObjects.Graphics) {
    for (const [w, col] of [
        [15, DARK],
        [9, INK],
    ] as const)
        g.lineStyle(w, col, 1).beginPath().moveTo(-13, 13).lineTo(11, -11).strokePath();
    g.fillStyle(DARK, 1).fillTriangle(-19, 19, -16, 8, -8, 16);
    g.fillStyle(INK, 1).fillTriangle(-17, 17, -15, 11, -11, 15);
}

/** Corbeille (supprimer). */
function drawBin(g: Phaser.GameObjects.Graphics) {
    g.fillStyle(DARK, 1).fillRoundedRect(-15, -12, 30, 32, 5).fillRect(-20, -19, 40, 9).fillRect(-6, -25, 12, 8);
    g.fillStyle(INK, 1).fillRoundedRect(-12, -9, 24, 26, 4).fillRect(-17, -17, 34, 5).fillRect(-4, -22, 8, 5);
    g.fillStyle(DARK, 1).fillRect(-6, -5, 3, 18).fillRect(3, -5, 3, 18);
}

export class DecksScene extends Phaser.Scene {
    /** Tuiles de la grille, dans l'ordre (la première : « Nouveau deck »), et la place de chacune. */
    private cells: { tile: Phaser.GameObjects.Container; d: DeckRef | null }[] = [];
    private slot: (i: number) => { x: number; y: number } = () => ({ x: 0, y: 0 });
    private list: Phaser.GameObjects.Container | null = null;
    /** La liste a bougé sous le doigt : ce n'était pas un toucher. */
    private dragged = () => false;
    /** Fenêtre de confirmation ouverte : la liste découpée (dessinée par-dessus tout) est cachée et ne se touche pas. */
    private ask: ModalWin | null = null;
    private asking = () => !!this.ask && !this.ask.closed;

    constructor() {
        super('decks');
    }

    create() {
        // retour de l'éditeur : l'état partagé redevient celui du deck actif
        loadActive();
        this.cells = [];
        this.cameras.main.fadeIn(220, 5, 6, 10);
        music.play('menu');
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.6).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.leave('menu')).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const decks = listDecks();
        const top = header(this, {
            title: L('Mes decks', 'My decks'),
        });
        this.grid(decks, top + (LAND ? 24 : 36));
    }

    /** Quitte l'écran en fondu vers `key`. */
    private leave(key: string, data?: object) {
        this.cameras.main.fadeOut(220, 5, 6, 10);
        this.time.delayedCall(230, () => this.scene.start(key, data));
    }

    /**
     * Grille défilante des tuiles : « Nouveau deck » en tête, puis les decks.
     *
     * @param decks  decks à montrer
     * @param top    haut de la zone de la grille
     */
    private grid(decks: DeckRef[], top: number) {
        const areaW = W - SB,
            k = Math.min(1, (areaW - GAP * (COLS + 1)) / COLS / TW),
            tw = TW * k,
            th = TH * k,
            rowStep = th + GAP + (LAND ? 34 * k : 0); // ordinateur : place pour le halo du deck actif
        const x0 = (areaW - (COLS * tw + (COLS - 1) * GAP)) / 2 + tw / 2;
        const list = this.add.container(0, 0);
        this.list = list;
        // place de la i-ième tuile (« Nouveau deck » en 0) : sert aussi à resserrer la grille après une suppression
        this.slot = (i) => ({
            x: x0 + (i % COLS) * (tw + GAP),
            y: top + 44 + Math.floor(i / COLS) * rowStep + th / 2,
        });
        const cells = [null, ...decks];
        cells.forEach((d, i) => {
            const { x, y } = this.slot(i);
            const tile = d ? this.deckTile(d) : this.newTile();
            this.cells.push({ tile, d });
            tile.setPosition(x, y).setScale(k);
            // les decks non actifs sont assombris par un voile, levé au survol : le deck actif ressort
            const veil = d && !d.active ? this.dimVeil(tile) : null;
            this.hoverTile(tile, k, (on) => veil?.setVisible(!on));
            tile.setAlpha(0).y += 30;
            this.tweens.add({ targets: tile, alpha: 1, y, duration: 360, delay: 60 + i * 50, ease: 'Cubic.out' });
            list.add(tile);
        });

        // défilement (molette ou doigt) quand les tuiles dépassent de l'écran
        const view = { x: 0, y: top, w: W, h: H - top },
            rows = Math.ceil(cells.length / COLS),
            fullH = 44 + rows * rowStep + 40,
            minY = Math.min(0, view.h - fullH);
        // les cadres de bois des panneaux ne rejoignent leur tuile qu'à l'image suivante (voir ui.panel) : on les y range
        // tout de suite, sinon la caméra de la liste découpée les ignorerait
        this.events.emit('postupdate');
        clipView(this, list, view, this.asking);
        const sc = dragScroll(
            this,
            'y',
            minY,
            (v) => (list.y = v),
            () => !this.asking(),
        );
        this.dragged = () => sc.moved();
        scrollBar(this, W - SB / 2 - 6, view.y + 20, view.h - 40, view.h, fullH, minY, sc.get, sc.set, 9);
    }

    /**
     * Survol d'une tuile : elle grossit un peu (et `onHover` est prévenu) tant que la souris est sur elle OU sur l'un de
     * ses boutons (Phaser ne donne le survol qu'à l'objet du dessus : passer sur un bouton « quitterait » la tuile).
     * L'état est arrêté une fois par image, sans clignoter d'un objet à l'autre.
     *
     * @param tile     tuile (et ses enfants touchables)
     * @param base     échelle de repos de la tuile
     * @param onHover  appelé quand le survol commence ou finit
     */
    private hoverTile(tile: Phaser.GameObjects.Container, base: number, onHover: (on: boolean) => void) {
        let inside = 0,
            shown = false;
        const watch = (o: Phaser.GameObjects.GameObject) => {
            o.on('pointerover', (p: Phaser.Input.Pointer) => {
                if (!isTouch(p)) inside++;
            });
            o.on('pointerout', () => (inside = Math.max(0, inside - 1)));
        };
        watch(tile);
        for (const o of tile.list) if (o.input) watch(o);
        const apply = () => {
            const on = inside > 0 && !this.asking();
            if (on === shown || !tile.active) return;
            shown = on;
            this.tweens.add({ targets: tile, scale: on ? base * HOVER.tile : base, duration: 100 });
            onHover(on);
        };
        this.events.on('postupdate', apply);
        tile.once('destroy', () => this.events.off('postupdate', apply));
    }

    /** Voile sombre sur toute la tuile (cadre compris), posé par-dessus le reste au fil des images. */
    private dimVeil(tile: Phaser.GameObjects.Container): Phaser.GameObjects.Graphics {
        const v = this.add.graphics();
        v.fillStyle(0x05060a, DIM).fillRoundedRect(-TW / 2, -TH / 2, TW, TH, 22);
        tile.add(v);
        // le cadre de bois rejoint la tuile après coup (voir ui.panel) : le voile repasse au-dessus à chaque image
        const top = () => {
            if (tile.active && tile.getIndex(v) !== tile.length - 1) tile.bringToTop(v);
        };
        this.events.on('postupdate', top);
        v.once('destroy', () => this.events.off('postupdate', top));
        return v;
    }

    /** Fond de tuile : panneau de bois, net à toute taille (dessiné plus grand puis réduit). */
    private tileFrame(): Phaser.GameObjects.Container {
        const K = 1.4;
        return panel(this, 0, 0, TW * K, TH * K).setScale(1 / K);
    }

    /** Rend la tuile touchable (sauf si la liste vient de défiler) ; le survol est posé par la grille (échelle). */
    private tappable(c: Phaser.GameObjects.Container, fn?: () => void) {
        c.setSize(TW, TH).setInteractive({ useHandCursor: !!fn });
        if (!fn) return; // tuile de deck : survol seulement, ses boutons agissent
        c.on('pointerup', () => {
            if (this.dragged() || this.asking()) return;
            fn();
        });
    }

    /** Tuile « Nouveau deck » : choix du peuple, puis l'éditeur du nouveau deck. */
    private newTile(): Phaser.GameObjects.Container {
        const c = this.add.container(0, 0, [this.tileFrame()]);
        // téléphone (bandeau) : le « + » à gauche et le libellé à côté ; ordinateur : l'un sous l'autre
        const plus = LAND
            ? text(this, 0, -50, '+', 200, '#f0c24b', { stroke: '#3b2604', strokeThickness: 14 })
            : text(this, -TW / 2 + 130, -8, '+', 150, '#f0c24b', { stroke: '#3b2604', strokeThickness: 12 });
        const lb = text(this, LAND ? 0 : -TW / 2 + 250, LAND ? 110 : 0, L('Nouveau deck', 'New deck'), 46, '#f3ead8', {
            stroke: '#0b0d14',
            strokeThickness: 8,
        });
        if (!LAND) lb.setOrigin(0, 0.5);
        fit(lb, LAND ? TW - 60 : TW - 300, 60, LAND ? 40 : 46, 20);
        c.add([plus, lb]);
        this.tappable(c, () => {
            sfx('click');
            this.leave('factions', { next: 'deck', newDeck: true });
        });
        return c;
    }

    /** Tuile d'un deck : héros, nom sur un ruban, peuple et héros, nombre de cartes, Sélectionner, crayon, corbeille. */
    private deckTile(d: DeckRef): Phaser.GameObjects.Container {
        const heroId = d.active ? state.hero || savedHero(d.faction) : savedHero(d.faction),
            ok = deckPlayable(d.faction, d.cards);
        const c = this.add.container(0, 0);
        // deck actif : halo doré qui respire derrière la tuile
        if (d.active) {
            const halo = this.add.image(0, 0, goldGlow(this)).setDisplaySize(TW + 2 * GLOW_M, TH + 2 * GLOW_M);
            this.tweens.add({ targets: halo, alpha: 0.45, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
            c.add(halo);
        }
        c.add(this.tileFrame());
        if (LAND) this.tallContent(c, d, heroId, ok);
        else this.rowContent(c, d, heroId, ok);
        this.tappable(c);
        return c;
    }

    /** Texte « peuple · héros » d'un deck. */
    private whoLabel(d: DeckRef, heroId: string): string {
        return `${FR[d.faction]} · ${HERO_BY_ID[heroId]?.name ?? ''}`;
    }

    /** Texte du nombre de cartes d'un deck (« 30/30 cartes »). */
    private countLabel(d: DeckRef): string {
        const n = d.cards.length;
        return `${n}/${CONFIG.DECK_SIZE} ${P(n, 'carte', 'cartes', 'card', 'cards')}`;
    }

    /** Ordinateur : tuile en hauteur — héros, nom sur un ruban, peuple et héros, cartes, Sélectionner, coins. */
    private tallContent(c: Phaser.GameObjects.Container, d: DeckRef, heroId: string, ok: boolean) {
        c.add(heroAvatar(this, heroId, 0, -TH / 2 + 125, 180));
        const rb = ribbonTitle(this, 0, 20, d.name, TW - 10, 32);
        const who = text(this, 0, 82, this.whoLabel(d, heroId), 24, '#d9cdb4', {
            stroke: '#0b0d14',
            strokeThickness: 6,
        });
        fit(who, TW - 50, 34, 24, 14);
        // nombre de cartes : vert si le deck est jouable, orange sinon
        const count = text(this, 0, 116, this.countLabel(d), 26, ok ? '#8dff9a' : '#ffb36b', {
            stroke: '#0b0d14',
            strokeThickness: 6,
        });
        fit(count, TW - 50, 36, 26, 14);
        c.add([rb, who, count]);
        // bas de la tuile : « Sélectionner » (avec confirmation), ou l'étiquette du deck actif
        if (d.active) c.add(pill(this, 0, TH / 2 - 58, L('✓ Deck actif', '✓ Active deck'), '#f0c24b', 30));
        else {
            c.add(
                button(
                    this,
                    0,
                    TH / 2 - 58,
                    TW - 110,
                    L('Sélectionner', 'Select'),
                    () => this.askActivate(d, heroId),
                    true,
                    84,
                ),
            );
        }
        // coins du haut : modifier (crayon) et, sauf pour le deck actif, supprimer (corbeille)
        c.add(this.cornerButton(TW / 2 - 58, -TH / 2 + 58, drawPencil, () => this.open(d, 'deck')));
        if (!d.active) c.add(this.cornerButton(-TW / 2 + 58, -TH / 2 + 58, drawBin, () => this.askDelete(d)));
    }

    /**
     * Téléphone : tuile en bandeau — héros à gauche ; nom, peuple · héros et cartes au milieu ; à droite, crayon et
     * corbeille en haut, « Sélectionner » (ou l'étiquette du deck actif) en bas.
     */
    private rowContent(c: Phaser.GameObjects.Container, d: DeckRef, heroId: string, ok: boolean) {
        const lx = -TW / 2 + 230, // début du texte, à droite du héros
            rightW = 300, // colonne des boutons
            tw = TW - 230 - rightW - 40;
        c.add(heroAvatar(this, heroId, -TW / 2 + 120, 0, 160));
        const name = text(this, lx, -52, d.name, 44, '#f6e7cc', { stroke: '#0b0d14', strokeThickness: 8 }).setOrigin(
            0,
            0.5,
        );
        fit(name, tw, 56, 44, 22);
        const who = text(this, lx, 4, this.whoLabel(d, heroId), 28, '#d9cdb4', {
            stroke: '#0b0d14',
            strokeThickness: 6,
        }).setOrigin(0, 0.5);
        fit(who, tw, 36, 28, 16);
        const count = text(this, lx, 52, this.countLabel(d), 30, ok ? '#8dff9a' : '#ffb36b', {
            stroke: '#0b0d14',
            strokeThickness: 6,
        }).setOrigin(0, 0.5);
        fit(count, tw, 38, 30, 16);
        c.add([name, who, count]);
        const bx = TW / 2 - 40 - rightW / 2;
        if (d.active) c.add(pill(this, bx, 46, L('✓ Deck actif', '✓ Active deck'), '#f0c24b', 30));
        else {
            // les boutons du téléphone sont tracés plus hauts (132 px au moins) : on le réduit à la taille voulue
            const k = 0.6;
            c.add(
                button(
                    this,
                    bx,
                    50,
                    rightW / k,
                    L('Sélectionner', 'Select'),
                    () => this.askActivate(d, heroId),
                    true,
                    84,
                ).setScale(k),
            );
        }
        c.add(this.cornerButton(TW / 2 - 70, -TH / 2 + 62, drawPencil, () => this.open(d, 'deck')));
        if (!d.active) c.add(this.cornerButton(TW / 2 - 170, -TH / 2 + 62, drawBin, () => this.askDelete(d)));
    }

    /** Demande confirmation avant de faire de `d` le deck actif (celui avec lequel « Jouer » partira). */
    private askActivate(d: DeckRef, heroId: string) {
        if (this.dragged() || this.asking()) return;
        sfx('click');
        this.ask = confirmBox(this, {
            title: L('Choisir ce deck ?', 'Use this deck?'),
            text: L(
                `« ${d.name} » (${FR[d.faction]}) devient ton deck actif : « Jouer » partira avec lui.`,
                `“${d.name}” (${FR[d.faction]}) becomes your active deck: “Play” will use it.`,
            ),
            ok: L('Choisir', 'Use it'),
            img: heroAvatarKey(this, heroId),
            onYes: () => {
                sfx('chime');
                this.open(d, 'decks');
            },
        });
    }

    /** Demande confirmation, puis supprime le deck `d` (il disparaît de la liste). */
    private askDelete(d: DeckRef) {
        if (this.dragged() || this.asking()) return;
        sfx('click');
        this.ask = confirmBox(this, {
            title: L('Supprimer ce deck ?', 'Delete this deck?'),
            text: L(
                `« ${d.name} » (${FR[d.faction]}) sera supprimé. Tes cartes restent dans ta collection.`,
                `“${d.name}” (${FR[d.faction]}) will be deleted. Your cards stay in your collection.`,
            ),
            ok: L('Supprimer', 'Delete'),
            onYes: () => {
                removeDeck(d.faction, d.index);
                this.removeTile(d);
            },
        });
    }

    /**
     * Le deck supprimé quitte la grille : sa tuile se froisse et s'envole en éclats, puis les suivantes glissent
     * d'une place pour boucher le trou (pas de rechargement de l'écran).
     */
    private removeTile(d: DeckRef) {
        const i = this.cells.findIndex((c) => c.d === d);
        if (i < 0) return;
        const { tile } = this.cells[i];
        this.cells.splice(i, 1);
        // les decks suivants du même peuple reculent d'un rang dans leur carnet
        for (const c of this.cells) if (c.d && c.d.faction === d.faction && c.d.index > d.index) c.d.index--;
        sfx('dechirure');
        tile.disableInteractive();
        this.debris(tile.x, tile.y);
        this.tweens.add({
            targets: tile,
            scale: tile.scale * 0.15,
            angle: 18,
            alpha: 0,
            y: tile.y + 40,
            duration: 380,
            ease: 'Back.in',
            onComplete: () => tile.destroy(),
        });
        this.cells.forEach((c, k) => {
            const { x, y } = this.slot(k);
            if (c.tile.x === x && c.tile.y === y) return;
            this.tweens.add({ targets: c.tile, x, y, duration: 420, delay: 220 + (k - i) * 40, ease: 'Cubic.inOut' });
        });
    }

    /** Éclats de bois et étincelles qui jaillissent en (x, y) (dans la liste découpée, qui défile avec eux). */
    private debris(x: number, y: number) {
        for (let n = 0; n < 18; n++) {
            const a = Math.random() * Math.PI * 2,
                r = 120 + Math.random() * 160;
            const bit =
                n % 3
                    ? this.add.rectangle(x, y, 10 + Math.random() * 14, 5 + Math.random() * 6, 0x6b4423)
                    : this.add.image(x, y, 'spark').setTint(0xffd070).setBlendMode('ADD').setDisplaySize(40, 40);
            bit.setAngle(Math.random() * 360);
            this.list!.add(bit);
            this.tweens.add({
                targets: bit,
                x: x + Math.cos(a) * r,
                y: y + Math.sin(a) * r + 60,
                angle: bit.angle + 260,
                alpha: 0,
                duration: 520 + Math.random() * 260,
                ease: 'Cubic.out',
                onComplete: () => bit.destroy(),
            });
        }
    }

    /**
     * Petit bouton rond dans un coin de tuile, avec une icône dessinée.
     *
     * @param x     centre (repère de la tuile)
     * @param y     centre
     * @param draw  dessine l'icône centrée en (0, 0)
     * @param fn    action
     */
    private cornerButton(x: number, y: number, draw: (g: Phaser.GameObjects.Graphics) => void, fn: () => void) {
        const b = roundButton(this, x, y, '', fn, 78);
        const g = this.add.graphics();
        draw(g);
        b.add(g);
        return b;
    }

    /** Fait de `d` le deck actif, puis va sur `key` (l'éditeur, ou cette page redessinée). */
    private open(d: DeckRef, key: 'deck' | 'decks') {
        if (this.dragged() || this.asking()) return;
        // crayon : ce deck s'ouvre dans l'éditeur sans devenir le deck actif ; Sélectionner : il devient le deck actif
        if (key === 'deck') {
            beginEdit(d.faction, d.index);
            state.editorAction = 'save';
        } else {
            pickFaction(d.faction);
            selectDeck(d.index);
        }
        state.browse = true;
        state.storyReturn = null;
        state.deckBack = 'decks';
        if (key === 'decks') this.scene.restart();
        else this.leave('deck');
    }
}
