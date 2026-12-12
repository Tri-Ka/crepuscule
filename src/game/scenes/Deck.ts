// Constructeur de deck : les cartes de la faction en grille. Toucher une carte ouvre sa fiche en grand avec Ajouter / Retirer
// (classiques : autant que possédés ; rares : 2 ; légendaires : 1).
// Les cartes pas encore obtenues sont verrouillées (packs de la boutique).
import * as Phaser from 'phaser';
import { CARD_BY_ID, CARDS_OF } from '../../cards/index.ts';
import type { Card } from '../../types.ts';
import { maxCopies, rarityLabel, rarityRank } from '../../cards/rarity.ts';
import { CONFIG } from '../../config.ts';
import { randomDeck } from '../../sim.ts';
import { CardView, showPreview, tapOrHold } from '../card.ts';
import { bakedTex } from '../baked.ts';
import { needArt, prefetchArt } from '../art-loader.ts';
import { music, sfx } from '../audio.ts';
import { openPlayMenu } from '../online.ts';
import { chooseOpponent } from '../opponent.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { STORIES } from '../faction-stories.ts';
import { sendDuel } from '../friends.ts';
import { openFriends } from '../friends-win.ts';
import {
    collection,
    isUnseen,
    markSeen,
    owned,
    ownedCount,
    poolOf,
    sellable,
    sellOne,
    sellPrice,
    usable,
} from '../collection.ts';
import { deckName, deckPlayable, FR, saveDeck, state } from '../state.ts';
import { foeOf } from '../campaign.ts';
import { RANGED_TAGS } from '../../engine.ts';
import { decksCount, openDecks } from '../decks-ui.ts';
import { L, P } from '../../i18n.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    fitLine,
    H,
    LAND,
    OX,
    pill,
    roundButton,
    text,
    W,
    type Button,
    helpButton,
    footer,
    trimBar,
    optionsButtons,
    banner,
    scrollBar,
    TAP_SLOP,
    RES,
} from '../ui.ts';

// Portrait : 3 colonnes (4 sur tablette) de grandes cartes, lisibles au doigt, sous un en-tête compact (titre, puis une rangée d'actions). Paysage : 10 colonnes sous une ligne d'en-tête.
// SB : colonne gardée à droite pour la barre de défilement (sur le fond sombre, à côté des cartes)
const SB = 52,
    COLS = LAND ? 10 : W >= 1300 ? 4 : 3,
    CW = LAND ? 150 : 290,
    GAP_X = (W - SB - COLS * CW) / (COLS + 1),
    TOP = LAND ? 262 : 300,
    STEP_Y = CW * (4 / 3) + (LAND ? 56 : 60);
/** Temps de construction des cartes de la grille accordé à chaque image (ms) : assez pour suivre un défilement,
 *  assez peu pour rester fluide (une image dure 16 ms à 60 images par seconde). */
const GRID_BUDGET_MS = 5;
/** Fondu enchaîné fantôme → carte (ms). */
const FADE_MS = 220;
/** Opacité moyenne des fantômes (ils respirent autour). */
const GHOST_ALPHA = 0.4;

/**
 * Texture du fantôme de carte (dessinée une fois, à la résolution de l'écran) : silhouette arrondie, fenêtre
 * d'illustration, bandeau du nom, lignes de texte et pastille de coût, en teintes sombres.
 */
function ghostTex(s: Phaser.Scene): string {
    const w = CW * 0.9 * RES,
        h = CW * (4 / 3) * 0.9 * RES;
    return bakedTex(s, `fantome_carte_${Math.round(w)}`, w + 4, h + 4, (g, cx, cy) => {
        const x0 = cx - w / 2,
            y0 = cy - h / 2,
            r = w * 0.07;
        g.fillStyle(0x2a2236, 1).fillRoundedRect(x0, y0, w, h, r);
        g.lineStyle(Math.max(2, w * 0.015), 0x5b4b72, 1).strokeRoundedRect(x0, y0, w, h, r);
        g.fillStyle(0x3a3050, 1).fillRoundedRect(x0 + w * 0.09, y0 + h * 0.08, w * 0.82, h * 0.44, r * 0.6); // illustration
        g.fillStyle(0x473b61, 1).fillRoundedRect(x0 + w * 0.16, y0 + h * 0.555, w * 0.68, h * 0.07, h * 0.035); // nom
        for (const [ty, tw] of [
            [0.68, 0.62],
            [0.75, 0.7],
            [0.82, 0.48],
        ])
            g.fillStyle(0x3a3050, 1).fillRoundedRect(cx - (w * tw) / 2, y0 + h * ty, w * tw, h * 0.035, h * 0.017);
        g.fillStyle(0x473b61, 1).fillCircle(x0 + w * 0.1, y0 + w * 0.1, w * 0.09); // coût
    });
}
const count = (id: string) => state.deck.filter((x) => x === id).length;
/** Portrait : hauteur de la rangée d'actions (sous le titre). */
const PROW_Y = 192;

/** Tri et filtre de la grille (gardés d'une visite à l'autre). */
const SORTS = [
    { id: 'cout', label: L('Coût', 'Cost') },
    { id: 'rarete', label: L('Rareté', 'Rarity') },
    { id: 'nom', label: L('Nom', 'Name') },
    { id: 'atq', label: L('Attaque', 'Attack') },
    { id: 'pv', label: L('PV', 'HP') },
    { id: 'possedes', label: L('Possédées', 'Owned') },
] as const;
type SortId = (typeof SORTS)[number]['id'];
/** Sens naturel de chaque tri : le coût et le nom vont croissant, le reste du plus fort au plus faible ; le bouton ↑ / ↓ l'inverse. */
const NATURAL_DOWN: SortId[] = ['rarete', 'atq', 'pv', 'possedes'];
const sortUp = (id: SortId) => NATURAL_DOWN.includes(id) === (pref('inverse', '0') === '1');
/** Filtre par type de carte (boutons) : toutes, corps à corps, tir (à distance), sorts. */
const TYPES = [
    { id: 'cac', label: L('Corps à corps', 'Melee') },
    { id: 'tir', label: L('Tir', 'Ranged') },
    { id: 'sort', label: L('Sorts', 'Spells') },
] as const;
type TypeId = (typeof TYPES)[number]['id'];
/** Types cochés (gardés d'une visite à l'autre) ; tout coché par défaut. Rien de coché = tout montrer. */
const typesOn = (): Set<TypeId> =>
    new Set(
        pref('types', 'cac,tir,sort')
            .split(',')
            .filter((x) => TYPES.some((t) => t.id === x)) as TypeId[],
    );
const pref = (k: string, d: string) => {
    try {
        return localStorage.getItem(`crepuscule.deck.${k}`) ?? d;
    } catch {
        return d;
    }
};
const setPref = (k: string, v: string) => {
    try {
        localStorage.setItem(`crepuscule.deck.${k}`, v);
    } catch {
        /* ignoré */
    }
};
/** Recherche rapide (ordinateur) : gardée quand l'écran se redessine (tri, filtre), vidée en revenant d'un autre écran. */
let search = '',
    keepSearch = false;
const norm = (t: string) =>
    t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
// recherche : nom, texte, types (archer, soldat…), et la famille : sort / créature, tir (à distance) / corps à corps
const family = (c: Card) =>
    c.kind === 'spell'
        ? 'sort sorts spell spells'
        : `creature creatures ${c.tags.some((t) => RANGED_TAGS.includes(t)) ? 'tir tireur tireurs distance a distance ranged range shooter' : 'corps a corps corps-a-corps cac melee mêlée'}`;
const ranged = (c: Card) => c.kind === 'creature' && c.tags.some((t) => RANGED_TAGS.includes(t));
const melee = (c: Card) => c.kind === 'creature' && !ranged(c);
const spell = (c: Card) => c.kind === 'spell',
    creature = (c: Card) => c.kind === 'creature';
const FAMILY: Record<string, (c: Card) => boolean> = {
    sort: spell,
    sorts: spell,
    spell,
    spells: spell,
    creature,
    creatures: creature,
    tir: ranged,
    tireur: ranged,
    tireurs: ranged,
    distance: ranged,
    'a distance': ranged,
    ranged,
    range: ranged,
    'corps a corps': melee,
    'corps-a-corps': melee,
    cac: melee,
    melee,
    'au corps a corps': melee,
};
const hay = new Map<string, string>();
const matches = (c: Card, q: string) => {
    if (!q) return true;
    // un mot de famille tout seul filtre par famille (sinon « sort » attraperait « sortie » dans les textes)
    const fam = FAMILY[q];
    if (fam) return fam(c);
    let h = hay.get(c.id);
    if (h === undefined) {
        h = norm(`${c.name} ${c.text} ${c.tags.join(' ')} ${family(c)}`);
        hay.set(c.id, h);
    }
    return q.split(/\s+/).every((w) => h!.includes(w)) || h.includes(q);
};

/** Cartes invoquées par une carte (effets « summon », où qu'ils soient : entrée, mort, sort…). */
function summonedBy(id: string): string[] {
    const out = new Set<string>();
    const walk = (o: unknown) => {
        if (Array.isArray(o)) {
            o.forEach(walk);
            return;
        }
        if (!o || typeof o !== 'object') return;
        const r = o as Record<string, unknown>;
        if (r.t === 'summon' && typeof r.id === 'string' && r.id !== id && CARD_BY_ID[r.id]) out.add(r.id);
        Object.values(r).forEach(walk);
    };
    walk(CARD_BY_ID[id]);
    return [...out];
}

/** Compteur du deck : vert à 30 pile, rouge au-delà (ni enregistré ni jouable), rosé en dessous. */
const deckColor = (n: number) => (n === CONFIG.DECK_SIZE ? '#a8f0bd' : n > CONFIG.DECK_SIZE ? '#ff4a3a' : '#ffb4ab');

export class DeckScene extends Phaser.Scene {
    private views = new Map<string, CardView>();
    private tags = new Map<string, Phaser.GameObjects.Container>();
    /** Compteurs « n/20 » et coût moyen (paysage : deux pastilles ; portrait : une seule étiquette sur deux lignes). */
    private stats!: (n: number, avg: string) => void;
    private play!: Button;
    /** Portrait : bouton « Trier / filtrer » (position, taille) et son menu déroulant. */
    private sortBtn = { x: 0, y: 0, w: 0, h: 0 };
    private sortMenu: Phaser.GameObjects.Container | null = null;
    private syncSort = () => {};
    private grid!: Phaser.GameObjects.Container;
    private scrollY = 0;
    private dragged = () => false;
    /** Fiche ouverte : la grille ne défile pas. */
    private detailOpen = false;
    /** Ordre de la grille (flèches de la fiche). */
    private order: string[] = [];
    /** Aperçu (appui long) ou bannière affichés : la grille découpée (clipView, dessinée par-dessus tout) est cachée. */
    private previewOpen = false;
    private bannerUntil = 0;

    constructor() {
        super('deck');
    }

    /** Redessine l'écran sans perdre la recherche en cours. */
    private again(data?: object) {
        keepSearch = true;
        this.scene.restart(data);
    }

    create(data: { sortMenu?: boolean; typing?: boolean } = {}) {
        music.play('menu'); // retour de bataille : fin du jingle
        if (!keepSearch) search = '';
        keepSearch = false;
        // frappe dans la recherche : pas de fondu ni d'apparition des cartes une à une
        const typing = !!data.typing;
        this.views.clear();
        this.tags.clear();
        this.waiting.clear();
        this.since.clear();
        this.asked.clear();
        this.aheadKey = '';
        this.todo = [];
        this.far = [];
        this.lastGridY = 0;
        this.slots = [];
        this.scrollY = 0;
        this.sortMenu = null;
        this.previewOpen = false;
        this.bannerUntil = 0;
        this.syncSort = () => {};
        // restart() sans données reprend les précédentes : le menu de tri ne se rouvre qu'à la demande
        const reopenSort = !!data.sortMenu;
        this.sys.settings.data = {};
        if (!typing) this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.72).setDepth(-9);
        if (!LAND) optionsButtons(this, W - 80, 80, { depth: 9 });
        // ouvert depuis un chapitre d'histoire : ← y ramène (livre ouvert au chapitre, choix du deck)
        const sr = state.storyReturn && state.storyReturn.faction === state.faction ? state.storyReturn : null;
        const toStory = () => {
            state.storyReturn = null;
            this.scene.start('campagne', { stories: true, storyId: sr!.story, storyDeck: sr!.chapter });
        };
        roundButton(this, 80, 80, '←', () =>
            sr ? toStory() : state.browse ? this.scene.start('factions', { next: 'deck' }) : this.scene.start('heros'),
        );
        // titre : faction et nombre de decks, puis le nom du deck courant ; toucher ouvre « Mes decks » (choisir, créer, renommer…)
        {
            // paysage : à gauche, après la flèche ; portrait : centré entre la flèche et le menu
            const tx = LAND ? 160 : W / 2,
                ox = LAND ? 0 : 0.5,
                maxW = LAND ? 390 : W - 2 * 170;
            const sub = text(this, tx, 50, `${FR[state.faction]} · ${decksCount()}`, 26, '#b3ab98').setOrigin(ox, 0.5);
            fit(sub, maxW, 34, 26, 16);
            const nm = text(this, tx, 96, `${deckName()} ▾`, 44, '#f0c24b').setOrigin(ox, 0.5);
            fit(nm, maxW, 56, 44, 22);
            const zw = Math.max(sub.width, nm.width) + 30;
            const z = this.add.zone(LAND ? tx - 15 + zw / 2 : tx, 75, zw, 110).setInteractive({ useHandCursor: true });
            z.on('pointerover', () => nm.setColor('#ffe9a0')).on('pointerout', () => nm.setColor('#f0c24b'));
            z.on('pointerup', () => {
                sfx('click');
                openDecks(() => this.again());
            });
        }
        const duel = state.duel,
            duelLabel = duel
                ? duel.to
                    ? L(`Défier ${duel.to}`, `Challenge ${duel.to}`)
                    : L(`Accepter ${duel.from}`, `Accept ${duel.from}`)
                : '';
        const chap = sr ? STORIES[sr.story]?.chapters[sr.chapter] : undefined;
        const foe = chap
            ? HERO_BY_ID[chap.foe]
            : state.mode === 'campagne' && state.campaign
              ? HERO_BY_ID[foeOf(state.campaign)?.hero ?? state.campaign]
              : null;
        const playLabel = duel
            ? duelLabel
            : foe
              ? L(`Affronter ${foe.name}`, `Fight ${foe.name}`)
              : state.mode === 'multi'
                ? L('Jouer en ligne', 'Play online')
                : L('Jouer', 'Play');
        const onRandom = () => {
            state.deck = randomDeck(state.faction, state.rng, poolOf(state.faction)).cards;
            saveDeck();
            this.refresh(true);
        };
        const onClear = () => {
            state.deck = [];
            saveDeck();
            this.refresh(true);
        };
        const onPlay = async () => {
            if (!deckPlayable(state.faction, state.deck)) return;
            if (state.duel) {
                // duel entre amis : le défi (ou l'acceptation) part avec ce deck et ce héros
                const err = await sendDuel(state.deck, state.hero);
                if (err) {
                    banner(this, err);
                    this.bannerUntil = this.time.now + 1500;
                }
                return;
            }
            const go = (data: { code?: string; opp?: string; campaign?: string }) => {
                this.cameras.main.fadeOut(220, 5, 6, 10);
                this.time.delayedCall(230, () => this.scene.start('play', data));
            };
            if (chap) {
                state.storyReturn = null;
                go({ campaign: chap.id });
                return;
            } // chapitre d'histoire : on lance ce chapitre
            if (foe) {
                go({ campaign: foe.id });
                return;
            } // campagne : le héros adverse est déjà choisi
            if (state.mode === 'multi') {
                openPlayMenu(
                    state.deck,
                    state.hero,
                    null,
                    (code) => go({ code }),
                    () => openFriends(this),
                );
                return;
            }
            chooseOpponent((h) => go(h ? { opp: h } : {})); // solo : adversaire choisi ou au hasard
        };
        if (LAND) {
            // paysage : tout l'en-tête sur une ligne
            const hy = 80;
            const count = pill(this, 680, 80, ''),
                avg = pill(this, 900, 80, '');
            this.stats = (n, a) => {
                count.set(`${n}/${CONFIG.DECK_SIZE}`, deckColor(n));
                avg.set(L(`coût moy. ${a}`, `avg. cost ${a}`));
            };
            button(this, W - 650, hy, 260, L('Aléatoire', 'Random'), onRandom);
            button(this, W - 390, hy, 220, L('Vider', 'Clear'), onClear);
            // la boutique en haut avec Aléatoire et Vider ; Jouer en bas à droite (fin du parcours, comme « Fin du tour »)
            button(this, W - 150, hy, 220, L('Boutique', 'Shop'), () => this.scene.start('shop', { back: 'deck' }));
        } else {
            // portrait compact : une seule rangée sous le titre — Aléatoire (dé) et Vider (croix) en boutons ronds,
            // l'étiquette des compteurs, le bouton « Trier / filtrer » (menu déroulant) et le gros bouton Jouer
            const ry = PROW_Y,
                rd = 96,
                m = 22;
            const icon = (x: number, draw: (g: Phaser.GameObjects.Graphics) => void, fn: () => void) => {
                const b = roundButton(this, x, ry, '', fn, rd);
                const g = this.add.graphics();
                draw(g);
                b.add(g);
                return b;
            };
            const ink = 0xf3ead8,
                dark = 0x0b0d14;
            // dé : carré arrondi et cinq points
            icon(
                m + rd / 2,
                (g) => {
                    g.fillStyle(dark, 1).fillRoundedRect(-22, -25, 44, 44, 9);
                    g.fillStyle(ink, 1).fillRoundedRect(-19, -22, 38, 38, 7);
                    g.fillStyle(0x3b2604, 1);
                    for (const [px, py] of [
                        [-9, -12],
                        [9, -12],
                        [0, -3],
                        [-9, 6],
                        [9, 6],
                    ])
                        g.fillCircle(px, py, 4.2);
                },
                onRandom,
            );
            // vider : croix
            icon(
                m + rd * 1.5 + 12,
                (g) => {
                    for (const [w, c] of [
                        [13, dark],
                        [8, ink],
                    ] as const) {
                        g.lineStyle(w, c, 1)
                            .beginPath()
                            .moveTo(-14, -17)
                            .lineTo(14, 11)
                            .moveTo(14, -17)
                            .lineTo(-14, 11)
                            .strokePath();
                    }
                },
                onClear,
            );
            const playW = Math.round(Math.min(400, W * 0.31)),
                playX = W - m - playW / 2;
            // la boutique en haut, Jouer en bas à droite : même parcours qu'en paysage
            button(
                this,
                playX,
                ry,
                playW,
                L('Boutique', 'Shop'),
                () => this.scene.start('shop', { back: 'deck' }),
                false,
                100,
            );
            // zone du milieu : compteurs puis tri
            const x0 = m + rd * 2 + 12 + 16,
                x1 = W - m - playW - 16,
                gap = 14;
            const statW = Math.min(220, (x1 - x0 - gap) * 0.44),
                sortW = Math.min(330, x1 - x0 - gap - statW);
            const mx = (x0 + x1) / 2 - (statW + gap + sortW) / 2;
            const et = this.textures.get('etiquette').getSourceImage() as { width: number; height: number };
            const sx = mx + statW / 2,
                sh = 96,
                lh = 108;
            this.add.nineslice(
                sx,
                ry,
                'etiquette',
                undefined,
                statW,
                lh,
                et.width * 0.25,
                et.width * 0.25,
                et.height * 0.4,
                et.height * 0.4,
            );
            const nT = text(this, sx, ry - 14, '', 32),
                aT = text(this, sx, ry + 19, '', 20, '#d9cdb4');
            this.stats = (n, a) => {
                nT.setText(`${n}/${CONFIG.DECK_SIZE}`).setColor(deckColor(n));
                fitLine(nT, statW - 60, 32, 18);
                aT.setText(L(`coût moy. ${a}`, `avg. cost ${a}`));
                fitLine(aT, statW - 64, 20, 12);
            };
            this.sortBtn = { x: mx + statW + gap + sortW / 2, y: ry, w: sortW, h: sh };
        }
        // collection : cartes obtenues, gemmes, accès à la boutique
        const cy = LAND ? H - 66 : H - 70;
        // pied : à gauche la collection et les gemmes, à droite (paysage) l'aide et la boutique
        const col = text(
            this,
            LAND ? 60 : 40,
            cy,
            L(
                `Collection : ${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cartes`,
                `Collection: ${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cards`,
            ),
            30,
            '#b3ab98',
        ).setOrigin(0, 0.5);
        if (LAND) helpButton(this, W - 230 - 200 - 60, cy).setScale(0.62);
        // bouton dessiné à sa taille normale puis réduit : ses ornements gardent leurs proportions (pas d'effet écrasé)
        if (LAND) this.play = button(this, W - 230, cy, 420, playLabel, onPlay, true, 120).setScale(0.88);
        // portrait (téléphone) : bouton bien visible, ≈ 400 × 104, calé juste sous la barre du pied
        else this.play = button(this, W - 240, cy + 2, 460, playLabel, onPlay, true, 120).setScale(0.87);

        // bandeaux fixes en haut et en bas ; la grille de cartes défile entre les deux (molette ou glisser)
        const footH = LAND ? 140 : 140;
        // en-tête et pied communs (barres de bois et d'or) ; la grille défile entre les deux
        this.add.rectangle(W / 2, (TOP - 24) / 2, W, TOP - 24, 0x0b0d14, 0.96).setDepth(8);
        trimBar(this, TOP - 24, LAND ? 46 : 56, 'haut', 8.5);
        footer(this, H - footH, 8);
        this.children.list
            .filter((o) => (o as unknown as { depth: number }).depth === 0 && o !== this.grid)
            .forEach((o) => (o as unknown as { setDepth(d: number): void }).setDepth(9));
        this.grid = this.add.container(0, 0).setDepth(1);
        // zone de la grille : entre les festons de la barre du haut et ceux du pied ; ce qui en sort est découpé net
        const Y0 = TOP - 24 + (LAND ? 46 : 56) / 2,
            Y1 = H - footH - (LAND ? 52 : 64) / 2,
            PAD = 30;
        const view = { x: 0, y: Y0, w: W - SB, h: Y1 - Y0 };
        clipView(
            this,
            this.grid,
            view,
            () => this.detailOpen || !!this.sortMenu || this.previewOpen || this.time.now < this.bannerUntil,
        );
        // barre de tri et case « débloquées seulement »
        const sortId = pref('tri', 'cout') as SortId,
            onlyOwned = pref('debloquees', '0') === '1';
        if (LAND) {
            // paysage : pastilles de tri et case « débloquées seulement » sur une ligne
            const by = TOP - 82,
                cyb = by;
            const fs = 28,
                ph = 48,
                padX = 16,
                gap = 12;
            // tri : menu déroulant (comme en portrait), puis le sens (croissant / décroissant)
            const SW = 300,
                SH = 60;
            this.sortBtn = { x: 60 + SW / 2, y: by, w: SW, h: SH };
            this.sortToggle(sortId, onlyOwned);
            if (reopenSort) this.openSortMenu(sortId, onlyOwned);
            const up = sortUp(sortId);
            roundButton(
                this,
                60 + SW + 16 + 32,
                by,
                up ? '↑' : '↓',
                () => {
                    setPref('inverse', pref('inverse', '0') === '1' ? '0' : '1');
                    sfx('click');
                    this.again();
                },
                64,
            ).setDepth(10);
            let sx = 60 + SW + 16 + 64 + 10;
            // types de carte : cases à cocher (combinables)
            const tOn = typesOn();
            sx += 18;
            for (const ty of TYPES) {
                const on = tOn.has(ty.id),
                    bs2 = 34,
                    bx = sx + bs2 / 2;
                const g = this.add.graphics().setDepth(9);
                g.fillStyle(on ? 0xf0c24b : 0x0b0d14, 1)
                    .fillRoundedRect(bx - bs2 / 2, by - bs2 / 2, bs2, bs2, 7)
                    .lineStyle(3, 0xf0c24b, 1)
                    .strokeRoundedRect(bx - bs2 / 2, by - bs2 / 2, bs2, bs2, 7);
                text(this, bx, by - 2, '✓', bs2 * 0.85, '#3b2604')
                    .setDepth(10)
                    .setVisible(on);
                const t = text(this, bx + bs2 / 2 + 10, by, ty.label, 28, '#efe8d8')
                    .setOrigin(0, 0.5)
                    .setDepth(10);
                const wTot = bs2 + 10 + t.width;
                const hit = this.add
                    .zone(sx + wTot / 2, by, wTot + 12, 56)
                    .setDepth(11)
                    .setInteractive({ useHandCursor: true });
                hit.on('pointerup', () => {
                    const n = typesOn();
                    if (n.has(ty.id)) n.delete(ty.id);
                    else n.add(ty.id);
                    setPref('types', [...n].join(','));
                    sfx('click');
                    this.again();
                });
                hit.on('pointerover', () => t.setScale(1.04)).on('pointerout', () => t.setScale(1));
                sx += wTot + 22;
            }
            const bs = 40;
            const lb = text(this, 0, cyb, L('Débloquées seulement', 'Unlocked only'), 28, '#efe8d8')
                .setOrigin(0, 0.5)
                .setDepth(10);
            const cbx = W - 470;
            lb.setX(cbx + bs / 2 + 14);
            const box = this.add.graphics().setDepth(9);
            const drawBox = (v: boolean) => {
                box.clear()
                    .fillStyle(v ? 0xf0c24b : 0x0b0d14, 1)
                    .fillRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8)
                    .lineStyle(3, 0xf0c24b, 1)
                    .strokeRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8);
            };
            drawBox(onlyOwned);
            const tick = text(this, cbx, cyb - 2, '✓', bs * 0.85, '#3b2604')
                .setDepth(10)
                .setVisible(onlyOwned);
            const zone = this.add
                .zone(cbx - bs / 2 + (bs + 14 + lb.width) / 2, cyb, bs + 34 + lb.width, 64)
                .setDepth(11)
                .setInteractive({ useHandCursor: true });
            zone.on('pointerup', () => {
                setPref('debloquees', onlyOwned ? '0' : '1');
                sfx('click');
                tick.setVisible(!onlyOwned);
                this.again();
            });
            this.searchBox(sx + 10, cbx - bs / 2 - 36, by, typing);
        } else {
            this.sortToggle(sortId, onlyOwned);
            if (reopenSort) this.openSortMenu(sortId, onlyOwned);
        }
        const rarRank = (c: Card) => rarityRank(c.id);
        const cmp: Record<SortId, (a: Card, b: Card) => number> = {
            cout: (a, b) => a.cost - b.cost || a.kind.localeCompare(b.kind),
            rarete: (a, b) => rarRank(b) - rarRank(a) || a.cost - b.cost,
            nom: (a, b) => a.name.localeCompare(b.name, L('fr', 'en')),
            atq: (a, b) => b.atk - a.atk || a.cost - b.cost,
            pv: (a, b) => b.hp - a.hp || a.cost - b.cost,
            possedes: (a, b) => owned(b.id) - owned(a.id) || a.cost - b.cost,
        };
        const q = LAND ? norm(search.trim()) : '';
        const tOn = typesOn(),
            typeOk = (c: Card) =>
                !tOn.size || (spell(c) ? tOn.has('sort') : ranged(c) ? tOn.has('tir') : tOn.has('cac'));
        const cards = CARDS_OF[state.faction]
            .filter((c) => (!onlyOwned || owned(c.id) > 0) && typeOk(c) && matches(c, q))
            .sort(cmp[sortId]);
        if (LAND && pref('inverse', '0') === '1') cards.reverse(); // sens inversé (bouton ↑ / ↓)
        if (!cards.length && q)
            text(
                this,
                W / 2,
                TOP + 120,
                L(`Aucune carte ne correspond à « ${search.trim()} ».`, `No card matches “${search.trim()}”.`),
                32,
                '#9a927f',
            ).setDepth(2);
        else if (!cards.length)
            text(
                this,
                W / 2,
                TOP + 120,
                L(
                    'Aucune carte débloquée : ouvre des packs à la boutique.',
                    'No cards unlocked: open packs in the shop.',
                ),
                32,
                '#9a927f',
            ).setDepth(2);
        this.order = cards.map((c) => c.id);
        // places de la grille : les cartes elles-mêmes ne sont construites qu'à l'approche de la zone visible
        // (une carte = une trentaine d'objets et de textes : construire les 300 d'un peuple d'un coup figeait l'écran)
        this.slots = cards.map((c, i) => ({
            id: c.id,
            x: GAP_X + CW / 2 + (i % COLS) * (CW + GAP_X),
            y: Y0 + PAD + CW * (2 / 3) + Math.floor(i / COLS) * STEP_Y,
        }));
        this.fadeFrom = typing ? -1 : this.time.now; // apparition en fondu, de proche en proche, au premier affichage
        this.near = { y0: Y0, y1: Y1 };
        // défilement
        const rows = Math.ceil(cards.length / COLS);
        const fullH = PAD + rows * STEP_Y - 24 + PAD; // dernière étiquette : 24 px au-dessus du pas suivant
        const minY = Math.min(0, view.h - fullH);
        const sc = dragScroll(
            this,
            'y',
            minY,
            (v) => {
                this.scrollY = v;
                this.grid.y = v;
                this.syncGrid(); // dos de carte tout de suite ; les vraies cartes suivent image après image (update)
            },
            () => !this.detailOpen && !this.sortMenu,
        );
        this.syncGrid();
        this.buildSome(Infinity, true); // premier écran complet d'emblée, les cartes plus bas suivent image après image
        this.dragged = () => sc.moved();
        scrollBar(this, W - SB / 2 - 6, Y0 + 10, view.h - 20, view.h, fullH, minY, sc.get, sc.set, 9);
        this.refresh();
    }

    /** Ordinateur : champ « Rechercher » (HTML posé sur le jeu, entre les tris et « Débloquées seulement »).
     *  Cherche dans le nom, le texte et le type des cartes, sans tenir compte des accents ; Échap vide le champ. */
    private searchBox(x0: number, x1: number, y: number, focus: boolean) {
        const ph = 48,
            el = document.createElement('input');
        el.type = 'search';
        el.value = search;
        el.spellcheck = false;
        el.autocomplete = 'off';
        el.placeholder = L('🔍 Rechercher…', '🔍 Search…');
        el.setAttribute('aria-label', L('Rechercher une carte', 'Search for a card'));
        document.body.appendChild(el);
        const place = () => {
            const r = this.game.canvas.getBoundingClientRect(),
                v = this.cameras.main.worldView,
                k = r.width / v.width;
            Object.assign(el.style, {
                position: 'fixed',
                zIndex: '5',
                boxSizing: 'border-box',
                left: `${r.left + (x0 - v.x) * k}px`,
                top: `${r.top + (y - ph / 2 - v.y) * k}px`,
                width: `${Math.max(120, x1 - x0) * k}px`,
                height: `${ph * k}px`,
                padding: `0 ${16 * k}px`,
                borderRadius: `${ph * k}px`,
                outline: 'none',
                border: `${Math.max(1, 2 * k)}px solid ${search ? '#f0c24b' : '#4a4f5c'}`,
                background: '#2a2f3c',
                color: '#efe8d8',
                caretColor: '#f0c24b',
                font: `800 ${Math.round(26 * k)}px Nunito, system-ui, sans-serif`,
            });
            // la fiche d'une carte passe au-dessus : on masque le champ pendant qu'elle est ouverte
            el.style.visibility = this.detailOpen || this.sortMenu ? 'hidden' : '';
        };
        let raf = 0;
        const loop = () => {
            place();
            raf = requestAnimationFrame(loop);
        };
        loop();
        let t: ReturnType<typeof setTimeout> | undefined;
        el.addEventListener('input', () => {
            clearTimeout(t);
            t = setTimeout(() => {
                search = el.value;
                this.again({ typing: true });
            }, 180);
        });
        // les touches tapées restent dans le champ (pas de raccourcis du jeu pendant la frappe)
        el.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
                if (el.value) {
                    el.value = '';
                    search = '';
                    this.again({ typing: true });
                } else el.blur();
            }
            if (e.key === 'Enter') el.blur();
        });
        if (focus) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
        }
        this.events.once('shutdown', () => {
            clearTimeout(t);
            cancelAnimationFrame(raf);
            el.remove();
        });
    }

    /** Portrait : bouton « Trier / filtrer » — icône, petit titre et tri actuel ; un point doré si le filtre est actif. Toucher ouvre / ferme le menu. */
    private sortToggle(sortId: SortId, onlyOwned: boolean) {
        const { x, y, w, h } = this.sortBtn;
        (globalThis as { __sortBtn?: number[] }).__sortBtn = [x, y];
        const c = this.add.container(x, y).setDepth(9);
        const bg = this.add.graphics();
        const draw = (open: boolean) =>
            bg
                .clear()
                .fillStyle(open ? 0x3a3f4c : 0x2a2f3c, 1)
                .fillRoundedRect(-w / 2, -h / 2, w, h, 22)
                .lineStyle(3, open ? 0xf0c24b : 0x6a6252, 1)
                .strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
        draw(!!this.sortMenu);
        // tout est dessiné pour un bouton de 96 px de haut (portrait) ; plus bas (paysage, 60 px), on réduit
        // à l'échelle pour que le titre et le tri restent dans le cadre
        const k = Math.min(1, h / 96);
        // icône : trois traits de longueur décroissante (tri)
        const ic = this.add.graphics(),
            ix = -w / 2 + 20 * k;
        for (const [i, len] of [36, 26, 16].entries())
            ic.fillStyle(0x0b0d14, 1)
                .fillRoundedRect(ix - 2, (-20 + i * 15) * k - 2, len * k + 4, 10 * k, 5 * k)
                .fillStyle(0xf0c24b, 1)
                .fillRoundedRect(ix, (-20 + i * 15) * k, len * k, 6 * k, 3 * k);
        c.add([bg, ic]);
        if (onlyOwned) c.add(this.add.circle(w / 2 - 14, -h / 2 + 14, 9 * k, 0x8dff9a).setStrokeStyle(3, 0x0b0d14));
        const tx = ix + 50 * k,
            tw = w / 2 - 34 * k - tx;
        const t1 = text(this, tx, -17 * k, L('Trier / filtrer', 'Sort / filter'), 22 * k, '#b3ab98').setOrigin(0, 0.5);
        fitLine(t1, tw, Math.round(22 * k), 12);
        const cur = SORTS.find((so) => so.id === sortId)?.label ?? '';
        const t2 = text(this, tx, 17 * k, cur, 32 * k, '#efe8d8').setOrigin(0, 0.5);
        fitLine(t2, tw, Math.round(32 * k), 14);
        const arrow = text(this, w / 2 - 24 * k, 4 * k, '▾', 30 * k, '#f0c24b');
        c.add([t1, t2, arrow]);
        c.setSize(w, h).setInteractive({ useHandCursor: true });
        c.on('pointerover', () => c.setScale(1.03)).on('pointerout', () => c.setScale(1));
        c.on('pointerup', () => {
            sfx('click');
            if (this.sortMenu) this.closeSortMenu();
            else this.openSortMenu(sortId, onlyOwned);
        });
        this.syncSort = () => {
            draw(!!this.sortMenu);
            arrow.setAngle(this.sortMenu ? 180 : 0);
        };
    }

    private closeSortMenu() {
        this.sortMenu?.destroy();
        this.sortMenu = null;
        this.syncSort();
    }

    /** Portrait : menu déroulant sous l'en-tête — les tris en deux colonnes, puis la case « Débloquées seulement ».
     *  Toucher à côté le referme (sans toucher la carte dessous). */
    private openSortMenu(sortId: SortId, onlyOwned: boolean) {
        this.closeSortMenu();
        const PW = Math.min(W - 40, 720),
            pad = 24,
            cols = 2,
            RH = 82,
            cg = 14;
        const cw = (PW - 2 * pad - cg) / cols,
            rows = Math.ceil(SORTS.length / cols);
        const head = 54,
            sortH = rows * RH,
            cbH = LAND ? 0 : 96,
            PH = pad + head + sortH + (LAND ? pad * 0.5 : 20 + cbH + pad * 0.5); // paysage : « Débloquées seulement » est déjà sur la barre
        const px = Math.min(W - 20 - PW / 2, Math.max(20 + PW / 2, this.sortBtn.x)),
            py = this.sortBtn.y + this.sortBtn.h / 2 + 14;
        const items: Phaser.GameObjects.GameObject[] = [];
        // voile : toucher en dehors du menu le referme
        const veil = this.add.rectangle(W / 2 - px, H / 2 - py, W, H, 0x05060a, 0.45).setInteractive();
        veil.on('pointerup', () => this.closeSortMenu());
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.45).fillRoundedRect(-PW / 2 + 6, 10, PW, PH, 22);
        bg.fillStyle(0x161b27, 0.98)
            .fillRoundedRect(-PW / 2, 0, PW, PH, 22)
            .lineStyle(5, 0xb98a4a, 1)
            .strokeRoundedRect(-PW / 2, 0, PW, PH, 22);
        const block = this.add.zone(0, PH / 2, PW, PH).setInteractive(); // le panneau arrête les touchers
        items.push(veil, bg, block);
        const hd = text(this, -PW / 2 + pad, pad + head / 2 - 6, L('Trier par', 'Sort by'), 30, '#b3ab98').setOrigin(
            0,
            0.5,
        );
        fitLine(hd, PW - 2 * pad, 30, 16);
        items.push(hd);
        SORTS.forEach((so, i) => {
            const on = so.id === sortId;
            const cx = -PW / 2 + pad + (i % cols) * (cw + cg) + cw / 2,
                cy = pad + head + Math.floor(i / cols) * RH + RH / 2;
            const ph = RH - 16;
            const g = this.add.graphics();
            g.fillStyle(on ? 0xf0c24b : 0x2a2f3c, 1)
                .fillRoundedRect(cx - cw / 2, cy - ph / 2, cw, ph, ph / 2)
                .lineStyle(2, on ? 0xffe9a0 : 0x4a4f5c, 1)
                .strokeRoundedRect(cx - cw / 2, cy - ph / 2, cw, ph, ph / 2);
            const t = text(
                this,
                cx,
                cy,
                so.label,
                32,
                on ? '#3b2604' : '#efe8d8',
                on ? { stroke: '#ffe9a0', strokeThickness: 0 } : {},
            );
            fitLine(t, cw - 40, 32, 16);
            const hit = this.add.zone(cx, cy, cw, RH).setInteractive({ useHandCursor: true });
            hit.on('pointerover', () => t.setScale(1.06)).on('pointerout', () => t.setScale(1));
            hit.on('pointerup', () => {
                sfx('click');
                if (!on) setPref('tri', so.id);
                this.closeSortMenu();
                this.again();
            });
            items.push(g, t, hit);
        });
        // séparateur puis case à cocher (le menu reste ouvert pour voir le changement) ; pas en paysage (déjà sur la barre)
        if (!LAND) {
            const sy = pad + head + sortH + 10;
            items.push(this.add.rectangle(0, sy, PW - 2 * pad, 2, 0x3a3020));
            const cyb = sy + 10 + cbH / 2,
                bs = 46,
                cbx = -PW / 2 + pad + bs / 2;
            const box = this.add.graphics();
            box.fillStyle(onlyOwned ? 0xf0c24b : 0x0b0d14, 1)
                .fillRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8)
                .lineStyle(3, 0xf0c24b, 1)
                .strokeRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8);
            const tick = text(this, cbx, cyb - 2, '✓', bs * 0.85, '#3b2604').setVisible(onlyOwned);
            const lb = text(
                this,
                cbx + bs / 2 + 18,
                cyb,
                L('Débloquées seulement', 'Unlocked only'),
                32,
                '#efe8d8',
            ).setOrigin(0, 0.5);
            fitLine(lb, PW - 2 * pad - bs - 18, 32, 16);
            const zone = this.add.zone(0, cyb, PW - 2 * pad, cbH).setInteractive({ useHandCursor: true });
            zone.on('pointerup', () => {
                sfx('click');
                setPref('debloquees', onlyOwned ? '0' : '1');
                this.closeSortMenu();
                this.again({ sortMenu: true });
            });
            items.push(box, tick, lb, zone);
        }
        this.sortMenu = this.add.container(px, py, items).setDepth(30).setAlpha(0);
        this.tweens.add({ targets: this.sortMenu, alpha: 1, duration: 140, ease: 'Cubic.out' });
        this.syncSort();
    }

    /** Fiche d'une carte (portrait) : la carte en grand, ses exemplaires, et Ajouter / Retirer. Toucher à côté referme. */
    private lastFlip = 0;

    private detail(id: string, from = 0) {
        const objs: Phaser.GameObjects.GameObject[] = [];
        const keys = this.input.keyboard;
        // touche maintenue : la répétition du clavier est trop rapide pour reconstruire la fiche à chaque fois ; une carte
        // toutes les 160 ms au plus
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                close();
                return;
            }
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            const now = this.time.now;
            if (now - this.lastFlip < 160) return;
            this.lastFlip = now;
            go(e.key === 'ArrowLeft' ? -1 : 1);
        };
        this.detailOpen = true;
        const close = () => {
            objs.forEach((o) => o.destroy());
            keys?.off('keydown', onKey);
            this.detailOpen = false;
        };
        // carte précédente / suivante de la grille, sans refermer la fiche
        const go = (d: number) => {
            const i = (this.order.indexOf(id) + d + this.order.length) % this.order.length;
            close();
            markSeen(this.order[i]);
            this.detail(this.order[i], d);
        };
        keys?.on('keydown', onKey);
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.86)
            .setDepth(50)
            .setInteractive();
        // pas le toucher qui l'ouvre ; et seulement un toucher (pas la fin d'un glisser sur la carte qu'on fait pivoter)
        this.time.delayedCall(0, () =>
            dim.on('pointerup', (p: Phaser.Input.Pointer) => {
                if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < TAP_SLOP) close();
            }),
        );
        objs.push(dim);
        const cw = LAND ? 400 : Math.min(600, W * 0.56),
            cy = LAND ? H * 0.38 : H * 0.4;
        const big = new CardView(this, id, cw)
            .setPosition(W / 2 + from * 80, cy)
            .setDepth(51)
            .setScale(from ? 1 : 0.7)
            .setAlpha(0)
            .setInteractive();
        this.tweens.add({
            targets: big,
            x: W / 2,
            scale: 1,
            alpha: 1,
            duration: from ? 140 : 180,
            ease: from ? 'Cubic.out' : 'Back.out',
            onComplete: () => {
                if (big.active) big.enableTilt();
            },
        }); // fiche déjà remplacée (défilement rapide) : rien
        objs.push(big);
        // flèches gauche / droite (et touches ← →) pour passer d'une carte à l'autre
        const ax = Math.min(cw / 2 + 120, W / 2 - 70);
        const prev = roundButton(this, W / 2 - ax, cy, '‹', () => go(-1)).setDepth(52);
        const next = roundButton(this, W / 2 + ax, cy, '›', () => go(1)).setDepth(52);
        objs.push(prev, next);
        // cartes qu'elle invoque (hors collection, comme la Poule du Fermier) : montrées à côté, en petit
        const kids = summonedBy(id);
        const keep = 4 + (kids.length ? 1 + kids.length : 0);
        if (kids.length) {
            // paysage : colonne centrée sur la grande carte, qui tient dans sa hauteur ; portrait : rangée sous la fiche
            const gap = LAND ? 44 : 24,
                bigH = cw * (4 / 3);
            const sw = LAND ? Math.min(250, ((bigH - gap * (kids.length - 1)) / kids.length) * 0.75) : 210,
                sh = sw * (4 / 3);
            const sx = LAND ? W / 2 + ax + 90 + sw / 2 : W / 2 - ((kids.length - 1) * (sw + gap)) / 2;
            const sy = LAND ? cy - ((kids.length - 1) * (sh + gap)) / 2 : cy + cw * (2 / 3) + 520 + sh / 2;
            const lbl = text(
                this,
                LAND ? sx : W / 2,
                sy - sh / 2 - 30,
                L('Invoque', 'Summons'),
                30,
                '#f0c24b',
            ).setDepth(51);
            objs.push(lbl);
            kids.forEach((k, i) => {
                const v = new CardView(this, k, sw).setDepth(51).setAlpha(0);
                v.setPosition(LAND ? sx : sx + i * (sw + gap), LAND ? sy + i * (sh + gap) : sy);
                this.tweens.add({ targets: v, alpha: 1, duration: 200, delay: 120 });
                objs.push(v);
            });
        }
        const draw = () => {
            objs.splice(keep).forEach((o) => o.destroy());
            const n = count(id),
                have = owned(id),
                use = usable(id),
                over = state.deck.length >= CONFIG.DECK_SIZE;
            const by = cy + cw * (2 / 3) + 70;
            const info = !have
                ? L(
                      'Pas encore obtenue : elle se trouve dans les packs de la boutique.',
                      'Not owned yet: you’ll find it in shop packs.',
                  )
                : L(
                      `Dans le deck : ${n} / ${use}   ·   possédées : ${have}${over ? `   ·   deck : ${state.deck.length}/${CONFIG.DECK_SIZE}` : ''}`,
                      `In deck: ${n} / ${use}   ·   owned: ${have}${over ? `   ·   deck: ${state.deck.length}/${CONFIG.DECK_SIZE}` : ''}`,
                  ) +
                  (have > use
                      ? L(
                            `\n(${use} au plus dans un deck, les autres se revendent)`,
                            `\n(${use} max in a deck, sell the rest)`,
                        )
                      : '');
            const t = text(this, W / 2, by, info, 34, have ? '#efe8d8' : '#ffb4ab').setDepth(51);
            fit(t, W * 0.86, 90, 34, 20);
            objs.push(t);
            if (have) {
                const add = button(
                    this,
                    W / 2 + 190,
                    by + 110,
                    340,
                    L('Ajouter', 'Add'),
                    () => {
                        state.deck = [...state.deck, id];
                        sfx('place');
                        saveDeck();
                        this.refresh();
                        draw();
                    },
                    true,
                ).setDepth(51);
                add.setEnabled(n < use); // plus de limite à l'ajout : au-delà de 30, compteur rouge, deck ni enregistré ni jouable
                const rem = button(this, W / 2 - 190, by + 110, 340, L('Retirer', 'Remove'), () => {
                    const i = state.deck.lastIndexOf(id);
                    state.deck = state.deck.filter((_, k) => k !== i);
                    sfx('draw');
                    saveDeck();
                    this.refresh();
                    draw();
                }).setDepth(51);
                rem.setEnabled(n > 0);
                objs.push(add, rem);
            }
            if (have) {
                // revente : jamais le dernier exemplaire (ni les 2 offerts d'une carte de base)
                let selling = false; // une revente à la fois (le serveur répond en quelques dizaines de ms)
                const sell = button(
                    this,
                    W / 2 - 190,
                    by + 240,
                    340,
                    L(`Revendre · +${sellPrice(id)}`, `Sell · +${sellPrice(id)}`),
                    async () => {
                        if (selling) return;
                        selling = true;
                        const sold = await sellOne(id);
                        selling = false;
                        if (!sold || !this.scene.isActive()) return;
                        sfx('gemmes');
                        while (count(id) > usable(id)) {
                            const i = state.deck.lastIndexOf(id);
                            state.deck = state.deck.filter((_, k) => k !== i);
                        }
                        saveDeck();
                        this.refresh();
                        draw();
                    },
                ).setDepth(51);
                sell.setEnabled(sellable(id) > 0);
                objs.push(sell);
            }
            const done = button(
                this,
                have ? W / 2 + 190 : W / 2,
                by + (have ? 240 : 120),
                have ? 340 : 300,
                L('Fermer', 'Close'),
                close,
            ).setDepth(51);
            objs.push(done);
        };
        draw();
    }

    private drawTag(id: string) {
        const tag = this.tags.get(id)!;
        tag.removeAll(true);
        const n = count(id),
            have = owned(id),
            max = maxCopies(id),
            r = CARD_BY_ID[id].rarity ?? 'commune';
        // sous la carte : un jeton par exemplaire utilisable (plein = dans le deck), puis le stock possédé ;
        // carte pas encore obtenue : grand cadenas sur la carte. La rareté se lit sur le cadre.
        if (!have) tag.add(this.add.image(0, -CW * (2 / 3) - 70, 'cadenas').setDisplaySize(64, 64));
        else {
            // sous la carte, en clair : exemplaires dans le deck / maximum, puis ceux en réserve (revendables)
            const slots = Math.min(have, max),
                extra = have - slots;
            const t = text(
                this,
                0,
                0,
                `Deck ${n}/${slots}${extra > 0 ? L(`  ·  +${extra} en réserve`, `  ·  +${extra} spare`) : ''}`,
                24,
                n ? '#f0c24b' : '#9a927f',
            );
            fit(t, CW + 30, 34, 24, 14);
            tag.add(t);
        }
        if (isUnseen(id)) tag.add(text(this, 0, -CW * 1.3, L('NOUVEAU', 'NEW'), 22, '#8dff9a').setAngle(-8));
    }

    private refresh(bounce = false) {
        const n = state.deck.length;
        const avg = n ? (state.deck.reduce((t, id) => t + CARD_BY_ID[id].cost, 0) / n).toFixed(1) : '–';
        this.stats(n, avg);
        this.play.setEnabled(deckPlayable(state.faction, state.deck));
        for (const id of this.views.keys()) this.styleCard(id, bounce ? 'bounce' : 'tween');
    }

    /**
     * Aspect d'une carte de la grille selon le deck : en deck (lueur dorée, pleine taille), hors deck (assombrie,
     * réduite), pas encore obtenue (pâle) ; puis son étiquette.
     *
     * @param id carte
     * @param anim 'tween' : taille animée ; 'bounce' : petit rebond des cartes du deck ; 'none' : posée d'emblée
     */
    private styleCard(id: string, anim: 'tween' | 'bounce' | 'none') {
        const v = this.views.get(id);
        if (!v) return;
        const on = count(id) > 0,
            locked = !owned(id);
        v.setDim(!on)
            .setGlow(on ? 0xf0c24b : null)
            .setAlpha(locked ? 0.45 : 1);
        if (anim === 'none') v.setScale(on ? 1 : 0.9);
        else if (anim === 'tween') this.tweens.add({ targets: v, scale: on ? 1 : 0.9, duration: 150 });
        else if (on)
            this.tweens.add({ targets: v, scale: 1.06, duration: 110, yoyo: true, delay: Math.random() * 150 });
        this.drawTag(id);
    }

    /** Places de la grille (carte et position), dans l'ordre du tri. */
    private slots: { id: string; x: number; y: number }[] = [];
    /** Haut et bas de la zone visible de la grille (coordonnées écran). */
    private near = { y0: 0, y1: 0 };
    /** Instant du premier affichage (fondu des cartes de proche en proche) ; -1 : sans fondu. */
    private fadeFrom = -1;

    /** Dos de carte posés en attendant la vraie carte (grand défilement), par carte. */
    private waiting = new Map<string, Phaser.GameObjects.Image>();
    /** Instant où chaque fantôme est apparu (au-delà de 1,5 s sans illustration, la carte est construite quand même). */
    private since = new Map<string, number>();
    /** Tête de la file au dernier appel d'askAhead (pour ne pas redemander à chaque image). */
    private aheadKey = '';
    /** Illustrations déjà demandées en priorité. */
    private asked = new Set<string>();
    /** Places proches de la zone visible dont la carte reste à construire, les plus proches d'abord. */
    private todo: { id: string; x: number; y: number }[] = [];

    /** Cartes trop loin de la zone visible, à détruire quand on aura le temps (jamais en plein défilement rapide). */
    private far: string[] = [];
    /** Position de la grille à l'image précédente (vitesse du défilement). */
    private lastGridY = 0;

    /**
     * Image après image : construit les cartes en attente dans un budget de temps (voir buildSome), puis détruit
     * quelques cartes éloignées. Pendant un défilement rapide, rien n'est construit ni détruit : les dos de carte
     * suffisent, les vraies cartes arrivent dès que la liste ralentit.
     */
    update() {
        if (!this.slots.length) return;
        const speed = Math.abs(this.grid.y - this.lastGridY);
        this.lastGridY = this.grid.y;
        this.syncGrid();
        // fantômes : une même respiration lente pour tous (un calcul par image, aucune animation par fantôme)
        if (this.waiting.size) {
            const a = GHOST_ALPHA + 0.12 * Math.sin(this.time.now / 260);
            for (const g of this.waiting.values()) if (!this.tweens.isTweening(g)) g.setAlpha(a);
        }
        this.askAhead();
        if (speed > CW * 0.12) return; // la liste file : on attend qu'elle ralentisse
        this.buildSome(GRID_BUDGET_MS);
        for (let i = 0; i < 2 && this.far.length; i++) this.dropCard(this.far.pop()!);
    }

    /**
     * Grille construite à la demande. Les places proches de la zone visible (3/4 d'écran de marge) sans carte
     * reçoivent un dos de carte (presque rien à dessiner) et entrent dans la file `todo` ; les cartes qui s'éloignent
     * beaucoup sont détruites (mémoire bornée sur téléphone), et seules celles de la zone sont dessinées.
     * Rien n'est construit ici : un grand défilement ne bloque plus l'image en cours (voir buildSome).
     */
    private syncGrid() {
        const { y0, y1 } = this.near,
            gy = this.grid.y,
            shown = (y: number) => y + gy > y0 - CW * 1.5 && y + gy < y1 + CW * 1.5,
            wanted = (y: number) => y + gy > y0 - 0.75 * (y1 - y0) && y + gy < y1 + 0.75 * (y1 - y0), // marge : 3/4 d'écran
            kept = (y: number) => y + gy > y0 - 1.5 * (y1 - y0) && y + gy < y1 + 1.5 * (y1 - y0);
        const mid = (y0 + y1) / 2 - gy;
        this.todo = [];
        this.far = [];
        for (const sl of this.slots) {
            const v = this.views.get(sl.id);
            if (v) {
                if (!kept(sl.y)) {
                    // détruite plus tard, quelques-unes par image (update) : en attendant, simplement cachée
                    v.setVisible(false);
                    this.tags.get(sl.id)?.setVisible(false);
                    this.far.push(sl.id);
                } else {
                    const on = shown(sl.y);
                    v.setVisible(on);
                    this.tags.get(sl.id)?.setVisible(on);
                }
                continue;
            }
            const back = this.waiting.get(sl.id);
            if (wanted(sl.y)) {
                this.todo.push(sl);
                (back ?? this.waitBack(sl)).setVisible(shown(sl.y));
            } else if (back) {
                back.destroy();
                this.waiting.delete(sl.id);
                this.since.delete(sl.id);
            }
        }
        this.todo.sort((a, b) => Math.abs(a.y - mid) - Math.abs(b.y - mid));
    }

    /**
     * Fantôme d'une carte pas encore construite : silhouette de carte (cadre, fenêtre d'illustration, lignes de texte)
     * dessinée une fois en texture, qui pulse doucement (voir update) ; même taille qu'une carte hors deck.
     */
    private waitBack(sl: { id: string; x: number; y: number }) {
        const im = this.add
            .image(sl.x, sl.y, ghostTex(this))
            .setScale(1 / RES)
            .setAlpha(GHOST_ALPHA);
        this.grid.add(im);
        this.waiting.set(sl.id, im);
        this.since.set(sl.id, this.time.now);
        return im;
    }

    /**
     * Construit les cartes en attente, les plus proches de la zone visible d'abord, tant que le budget de temps
     * n'est pas épuisé (au moins une par appel) ; chaque carte remplace son dos de carte.
     *
     * @param ms budget de temps, en millisecondes (Infinity : toute la file)
     * @param onlyShown ne construire que les cartes de la zone visible
     */
    private buildSome(ms: number, onlyShown = false) {
        const t0 = performance.now(),
            { y0, y1 } = this.near,
            gy = this.grid.y,
            shown = (y: number) => y + gy > y0 - CW * 1.5 && y + gy < y1 + CW * 1.5;
        let i = 0;
        while (i < this.todo.length) {
            const sl = this.todo[i];
            if (onlyShown && !shown(sl.y)) break; // triées par distance : les suivantes sont hors de la zone
            // image pas encore là : on passe à la suivante (au-delà de 1,5 s, on construit quand même)
            if (!onlyShown && !this.textures.exists(sl.id) && this.time.now - (this.since.get(sl.id) ?? 0) < 1500) {
                i++;
                continue;
            }
            this.todo.splice(i, 1);
            this.makeCard(sl, shown(sl.y));
            this.fadeGhost(sl.id);
            if (performance.now() - t0 > ms) break;
        }
    }

    /**
     * Illustrations des cartes en attente, les plus proches d'abord (même pendant un défilement rapide : le
     * téléchargement ne bloque pas l'écran). Une carte n'est construite qu'une fois son image arrivée : elle apparaît
     * complète, sans se redessiner quand l'image arrive.
     */
    private askAhead() {
        const key = `${this.todo[0]?.id}|${this.todo.length}`;
        if (key === this.aheadKey) return; // rien n'a bougé depuis l'image précédente
        this.aheadKey = key;
        for (const sl of this.todo.slice(0, 18)) this.askArt(sl.id);
        if (this.todo.length > 18) prefetchArt(this.todo.slice(18, 60).map((sl) => sl.id)); // la suite, en tâche de fond
    }

    /** Demande l'illustration d'une carte en priorité (une seule fois par carte). */
    private askArt(id: string) {
        if (this.asked.has(id) || this.textures.exists(id)) return;
        this.asked.add(id);
        needArt(this, id, () => {});
    }

    /** Le fantôme d'une carte qui vient d'être construite s'efface pendant qu'elle apparaît (fondu enchaîné). */
    private fadeGhost(id: string) {
        const g = this.waiting.get(id);
        this.waiting.delete(id);
        this.since.delete(id);
        if (!g) return;
        if (!g.visible) {
            g.destroy();
            return;
        }
        this.tweens.add({ targets: g, alpha: 0, duration: FADE_MS, onComplete: () => g.destroy() });
    }

    /** Construit la carte d'une place de la grille, avec ses gestes (toucher : fiche ; appui long : aperçu). */
    private makeCard(sl: { id: string; x: number; y: number }, visible: boolean) {
        const id = sl.id;
        const v = new CardView(this, id, CW, { still: true })
            .setPosition(sl.x, sl.y)
            .setInteractive({ useHandCursor: true });
        this.grid.add(v);
        tapOrHold(
            v,
            () => id,
            () => {
                if (this.dragged()) return;
                markSeen(id);
                this.detail(id); // fiche en grand avec Ajouter / Retirer
            },
            380,
            false,
            () => {
                this.previewOpen = true;
                const shut = showPreview(this, id);
                return () => {
                    this.previewOpen = false;
                    shut();
                };
            },
        );
        v.on('pointerover', () => markSeen(id));
        // étiquette sous la carte : rareté, exemplaires dans le deck / possédés, « nouveau », verrou
        const tag = this.add.container(sl.x, sl.y + CW * (2 / 3) + 24);
        this.grid.add(tag);
        this.views.set(id, v);
        this.tags.set(id, tag);
        this.styleCard(id, 'none');
        v.bake(); // cuite une seule fois, aspect déjà posé (assombrie ou non)
        v.setVisible(visible);
        tag.setVisible(visible);
        // premier affichage : fondu de proche en proche (comme avant, quand toutes les cartes étaient créées d'un coup)
        const target = v.alpha;
        if (this.fadeFrom >= 0 && this.time.now - this.fadeFrom < 600) {
            v.setAlpha(0);
            this.tweens.add({ targets: v, alpha: target, duration: 250, delay: this.views.size * 12 });
        } else if (visible) {
            // construite pendant un défilement : elle prend la place de son fantôme en fondu enchaîné
            v.setAlpha(0);
            this.tweens.add({ targets: v, alpha: target, duration: FADE_MS });
        }
    }

    /** Détruit une carte de la grille trop loin de la zone visible (elle sera reconstruite au besoin). */
    private dropCard(id: string) {
        this.tweens.killTweensOf(this.views.get(id)!);
        this.views.get(id)?.destroy();
        this.tags.get(id)?.destroy();
        this.views.delete(id);
        this.tags.delete(id);
    }
}
