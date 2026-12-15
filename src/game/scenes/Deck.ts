// Constructeur de deck : les cartes de la faction en grille. Toucher une carte ouvre sa fiche en grand avec Ajouter / Retirer
// (classiques : autant que possédés ; rares : 2 ; légendaires : 1).
// Les cartes pas encore obtenues sont verrouillées (packs de la boutique).
import * as Phaser from 'phaser';
import { CARD_BY_ID, CARDS_OF } from '../../cards/index.ts';
import type { Card } from '../../types.ts';
import { maxCopies, rarityLabel, rarityRank } from '../../cards/rarity.ts';
import { CONFIG } from '../../config.ts';
import { randomDeck } from '../../sim.ts';
import { CardView, tapOrHold } from '../card.ts';
import { bakedTex } from '../baked.ts';
import { needArt, prefetchArt } from '../art-loader.ts';
import { music, sfx } from '../audio.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { STORIES } from '../faction-stories.ts';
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
import {
    commitDeck,
    deckName,
    deckPlayable,
    decksCount,
    discardEdit,
    FR,
    saveDeck,
    setEditName,
    state,
} from '../state.ts';
import { foeOf } from '../campaign.ts';
import { RANGED_TAGS } from '../../engine.ts';
import { launch } from '../launch.ts';
import { heroAvatar } from '../avatar.ts';
import { avgCost, DeckList, manaCurve } from '../deck-panel.ts';
import { L, P } from '../../i18n.ts';
import {
    CAMERA_HALF,
    panel,
    TAP_SLOP,
    askText,
    banner,
    type Button,
    button,
    clipView,
    closeButton,
    modal,
    cover,
    dragScroll,
    fieldBg,
    fit,
    fitLine,
    FONT,
    footer,
    H,
    HOVER,
    hoverScale,
    pill,
    isTouch,
    LAND,
    type ModalWin,
    optionsButtons,
    OX,
    RES,
    ribbonTitle,
    trimBar,
    roundButton,
    scrollBar,
    W,
    text,
} from '../ui.ts';

// Portrait : 3 colonnes (4 sur tablette) de grandes cartes, lisibles au doigt, sous un en-tête compact (titre, puis une rangée d'actions). Paysage : 10 colonnes sous une ligne d'en-tête.
// SB : colonne gardée à droite pour la barre de défilement (sur le fond sombre, à côté des cartes)
// PW : paysage, colonne du deck à droite (liste des cartes du deck, courbe de mana, Enregistrer) ; la collection à gauche
// FOOT_L : paysage, hauteur de la barre du bas (← , filtres, recherche, tri : tout en bas, comme Hearthstone)
const SB = 52,
    PW = LAND ? 500 : 0,
    FOOT_L = 100,
    // paysage : 4 colonnes de grandes cartes, 2 rangées visibles dans toute la hauteur (de l'air, comme une page de
    // classeur) ; taille limitée par la largeur comme par la hauteur
    CW = LAND
        ? Math.min(300, Math.floor((W - PW - SB - 5 * 36) / 4), Math.floor(((H - FOOT_L - 24 - 60 - 112) * 3) / 8))
        : 290,
    COLS = LAND ? 4 : W >= 1300 ? 4 : 3,
    GAP_X = (W - PW - SB - COLS * CW) / (COLS + 1),
    TOP = LAND ? 24 : 214,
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
const INK = 0xf3ead8,
    DARK = 0x0b0d14;
/** Icône « dé » (remplir au hasard) : carré arrondi et cinq points. */
function drawDice(g: Phaser.GameObjects.Graphics) {
    g.fillStyle(DARK, 1).fillRoundedRect(-22, -25, 44, 44, 9);
    g.fillStyle(INK, 1).fillRoundedRect(-19, -22, 38, 38, 7);
    g.fillStyle(0x3b2604, 1);
    for (const [px, py] of [
        [-9, -12],
        [9, -12],
        [0, -3],
        [-9, 6],
        [9, 6],
    ])
        g.fillCircle(px, py, 4.2);
}
/** Icône « croix » (vider le deck). */
function drawCross(g: Phaser.GameObjects.Graphics) {
    for (const [w, c] of [
        [13, DARK],
        [8, INK],
    ] as const)
        g.lineStyle(w, c, 1).beginPath().moveTo(-14, -17).lineTo(14, 11).moveTo(14, -17).lineTo(-14, 11).strokePath();
}
/** Paysage : coûts retenus par le filtre (vide = tous) ; 7 vaut « 7 et plus ». */
const costsOn = (): Set<number> => new Set(pref('couts', '').split(',').filter(Boolean).map(Number));
const costBucket = (c: Card) => Math.min(7, Math.max(1, c.cost));
/** Portrait : hauteur de la rangée d'actions (sous le titre). */
const PROW_Y = 84;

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
    /** Le bouton principal enregistre le deck (au lieu de lancer une partie). */
    private saving = false;
    /** Paysage : liste des cartes du deck et courbe de mana (colonne de gauche). */
    private deckList: DeckList | null = null;
    private curve: { set(deck: string[]): void } | null = null;
    /** Fenêtre de confirmation ouverte (quitter sans enregistrer) : la grille et la liste se cachent dessous. */
    private ask: ModalWin | null = null;
    /** Portrait : la liste du deck est ouverte par-dessus la grille. */
    private sheetOpen = false;
    /** Où volent les cartes ajoutées quand la liste du deck n'est pas affichée (portrait : le compteur). */
    private deckTarget = { x: W / 2, y: 0 };
    private bannerUntil = 0;

    constructor() {
        super('deck');
    }

    /** Redessine l'écran sans perdre la recherche en cours. */
    private again(data?: object) {
        keepSearch = true;
        this.scene.restart(data);
    }

    /**
     * Médaillon du héros joué avec ce peuple, avec son nom dessous ; le toucher ouvre le choix du héros
     * (qui ramène ici). Masqué pendant la préparation d'un chapitre d'histoire (héros choisi dans le livre).
     *
     * @param x  centre du médaillon
     * @param y  centre du médaillon
     * @param d  diamètre
     * @param depth  profondeur d’affichage (au-dessus de la colonne du deck en paysage)
     */
    private heroBadge(x: number, y: number, d: number, depth = 0) {
        if (state.storyReturn) return;
        const hero = HERO_BY_ID[state.hero];
        if (!hero) return;
        const img = heroAvatar(this, hero.id, x, y, d);
        img.setDepth(depth);
        const hit = this.add.zone(x, y, d, d).setDepth(depth).setInteractive({ useHandCursor: true });
        hoverScale(hit, { target: img, k: HOVER.tile, base: img.scale }); // le médaillon est déjà réduit à `d`
        hit.on('pointerup', () => {
            sfx('click');
            this.cameras.main.fadeOut(200, 5, 6, 10);
            this.time.delayedCall(210, () => this.scene.start('heros'));
        });
    }

    /**
     * ← avec des modifications non enregistrées : « Enregistrer » (puis on part), « Ne pas enregistrer » (on part en
     * les perdant) ou ✕ / Annuler (on reste). Valable d'où que vienne l'éditeur (chapitre d'histoire, Mes decks,
     * Collection) : on peut toujours garder son travail avant de revenir en arrière.
     *
     * @param leave  retour à l'écran d'où l'on vient
     */
    private askSave(leave: () => void) {
        const m = modal(this, {
            w: LAND ? 820 : 960,
            h: LAND ? 520 : 760,
            depth: 120,
            title: L('Enregistrer le deck ?', 'Save the deck?'),
            closeLabel: L('Annuler', 'Cancel'),
            buttons: [
                {
                    label: L('Enregistrer', 'Save'),
                    primary: true,
                    fn: () => {
                        if (m.closed) return;
                        m.close();
                        if (this.save()) leave();
                    },
                },
            ],
        });
        this.ask = m;
        const cx = m.body.x + m.body.w / 2;
        const size = LAND ? 32 : 40;
        const t = text(
            this,
            cx,
            m.body.y + m.body.h * 0.32,
            L('Tu as modifié ce deck.', 'You changed this deck.'),
            size,
            '#f3ead8',
            { align: 'center', wordWrap: { width: m.body.w - 60 } },
        );
        fit(t, m.body.w - 40, m.body.h * 0.45, size, 16);
        m.add(t);
        // partir sans garder les modifications : bouton secondaire (fer), sous le message
        m.add(
            button(
                this,
                cx,
                m.body.y + m.body.h * 0.74,
                Math.min(520, m.body.w - 80),
                L('Ne pas enregistrer', "Don't save"),
                () => {
                    if (m.closed) return;
                    m.close();
                    discardEdit();
                    leave();
                },
                false,
                LAND ? 84 : 100,
            ),
        );
    }

    /**
     * Enregistre le deck ouvert ; s'il ne peut pas l'être (trop de cartes, trop de decks pour ce peuple), le dit.
     *
     * @returns  vrai si le deck est enregistré
     */
    private save(): boolean {
        if (commitDeck()) {
            sfx('chime');
            return true;
        }
        banner(
            this,
            state.deck.length > CONFIG.DECK_SIZE
                ? L(`${CONFIG.DECK_SIZE} cartes au plus.`, `${CONFIG.DECK_SIZE} cards at most.`)
                : L('Trop de decks pour ce peuple.', 'Too many decks for this people.'),
        );
        this.bannerUntil = this.time.now + 1500;
        return false;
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
        this.bannerUntil = 0;
        this.syncSort = () => {};
        // restart() sans données reprend les précédentes : le menu de tri ne se rouvre qu'à la demande
        const reopenSort = !!data.sortMenu;
        this.sys.settings.data = {};
        if (!typing) this.cameras.main.fadeIn(220, 5, 6, 10);
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.72).setDepth(-9);
        // téléphone : ☰ au bout de la rangée unique de l'en-tête (même taille que les autres boutons ronds)
        if (!LAND) optionsButtons(this, W - 22 - 48, PROW_Y, { depth: 9, scale: 96 / 118 });
        // ouvert depuis un chapitre d'histoire : ← y ramène (livre ouvert au chapitre, choix du deck)
        const sr = state.storyReturn && state.storyReturn.faction === state.faction ? state.storyReturn : null;
        const toStory = () => {
            state.storyReturn = null;
            this.scene.start('campagne', { stories: true, storyId: sr!.story, storyDeck: sr!.chapter });
        };
        // ← : le chapitre d'histoire, « Mes decks » ou le choix du peuple (Collection), selon d'où l'on vient ;
        // modifications non enregistrées : on demande avant de les perdre
        const leave = () =>
            sr
                ? toStory()
                : state.deckBack === 'decks'
                  ? this.scene.start('decks')
                  : this.scene.start('factions', { next: 'deck' });
        // paysage : ← dans la barre du bas, à gauche des filtres
        roundButton(
            this,
            LAND ? 56 : 22 + 48,
            LAND ? H - FOOT_L / 2 : PROW_Y,
            '←',
            () => (state.dirty ? this.askSave(leave) : leave()),
            LAND ? 84 : 96,
        );
        this.deckTitle();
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
        // gestion des decks (Mes decks, Collection) : le bouton enregistre ; sinon il lance la partie (et enregistre avant)
        const saving = state.editorAction === 'save' && !duel && !foe;
        this.saving = saving;
        const playLabel = saving
            ? L('Enregistrer', 'Save')
            : duel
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
        const onPlay = () => {
            if (saving) {
                if (this.save()) leave();
                return;
            }
            if (!deckPlayable(state.faction, state.deck)) return;
            if (state.dirty) commitDeck(); // on joue avec la version enregistrée
            // chapitre d'histoire : on lance ce chapitre
            if (chap) {
                state.storyReturn = null;
                this.cameras.main.fadeOut(220, 5, 6, 10);
                this.time.delayedCall(230, () => this.scene.start('play', { campaign: chap.id }));
                return;
            }
            // sinon : même lancement que depuis l'accueil (duel, campagne, en ligne ou solo)
            void launch(this, (err) => {
                banner(this, err);
                this.bannerUntil = this.time.now + 1500;
            });
        };
        if (LAND) {
            this.stats = () => {}; // paysage : les compteurs sont dans la colonne du deck (deckColumn)
        } else {
            // portrait compact : une seule rangée sous le titre — Aléatoire (dé) et Vider (croix) en boutons ronds,
            // l'étiquette des compteurs (toucher : la liste du deck) et le bouton « Trier / filtrer » (menu déroulant)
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
            // rangée unique : ←, dé, croix, compteurs, tri, ☰ (← et ☰ sont posés ailleurs, aux deux bouts)
            icon(m + rd * 1.5 + 12, drawDice, onRandom);
            icon(m + rd * 2.5 + 24, drawCross, onClear);
            // pas de boutique ici (elle est dans la barre de l'accueil) : les compteurs et le tri prennent la place
            // compteurs à gauche de l'œillet de la caméra (en haut au milieu), tri à droite
            const x0 = m + rd * 3 + 24 + 16,
                x1 = W - m - rd - 16,
                sortX = W / 2 + CAMERA_HALF;
            const statW = Math.min(330, W / 2 - CAMERA_HALF - x0),
                sortW = Math.min(440, x1 - sortX);
            const wide = statW > 240; // tablette : assez de place pour le coût moyen (sinon, dans la liste du deck)
            const et = this.textures.get('etiquette').getSourceImage() as { width: number; height: number };
            // une seule ligne chacun : « 30/30 » (et « · moy. 2,2 » sur tablette) et « Coût ▾ » (le tri passe en ligne simple sous 80 de haut)
            const sx = x0 + statW / 2,
                sh = 78,
                lh = 84;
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
            const nT = text(this, sx, ry, '', 34).setOrigin(1, 0.5),
                aT = text(this, sx, ry, '', 26, '#d9cdb4').setOrigin(0, 0.5);
            this.stats = (n, a) => {
                nT.setText(`${n}/${CONFIG.DECK_SIZE}`).setColor(deckColor(n));
                aT.setText(wide ? L(` · moy. ${a}`, ` · avg. ${a}`) : '');
                // les deux morceaux centrés ensemble dans l'étiquette, réduits ensemble s'ils n'y tiennent pas
                nT.setScale(1);
                aT.setScale(1);
                const k = Math.min(1, (statW - (wide ? 50 : 28)) / (nT.width + aT.width));
                nT.setScale(k);
                aT.setScale(k);
                const left = sx - (nT.displayWidth + aT.displayWidth) / 2;
                nT.setX(left + nT.displayWidth);
                aT.setX(left + nT.displayWidth);
            };
            this.sortBtn = { x: sortX + sortW / 2, y: ry, w: sortW, h: sh };
            // le compteur ouvre la liste du deck ; les cartes ajoutées y volent
            this.deckTarget = { x: sx, y: ry };
            const hit = this.add.zone(sx, ry, statW, lh).setInteractive({ useHandCursor: true });
            hit.on('pointerup', () => {
                if (this.covered()) return;
                sfx('click');
                this.openDeckSheet();
            });
        }
        // collection : cartes obtenues, gemmes, accès à la boutique
        const cy = LAND ? H - 66 : H - 70;
        // pied : à gauche la collection et les gemmes, à droite (paysage) l'aide et la boutique
        // héros du deck actif : médaillon à gauche du pied, toucher pour en changer
        const heroD = LAND ? 96 : 104,
            heroX = (LAND ? 60 : 40) + heroD / 2;
        if (!LAND) this.heroBadge(heroX, cy, heroD); // paysage : en haut de la colonne du deck
        const col = text(
            this,
            heroX + heroD / 2 + 18,
            cy,
            // sur deux lignes : « Collection », puis le compte (place étroite à côté du bouton principal)
            L(
                `Collection\n${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cartes`,
                `Collection\n${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cards`,
            ),
            30,
            '#b3ab98',
        )
            .setOrigin(0, 0.5)
            .setAlign('left');
        fit(col, W - 480 - col.x, 84, 30, 16);
        col.setVisible(!LAND); // paysage : le nombre de cartes obtenues est sur « Mes cartes »
        // bouton dessiné à sa taille normale puis réduit : ses ornements gardent leurs proportions (pas d'effet écrasé)
        // paysage : sous la liste du deck, à droite de Aléatoire et Vider
        if (LAND) this.play = button(this, W - 160, H - 112, 260, playLabel, onPlay, true, 120).setScale(0.82);
        // portrait (téléphone) : bouton bien visible, ≈ 400 × 104, calé juste sous la barre du pied
        else this.play = button(this, W - 240, cy + 2, 460, playLabel, onPlay, true, 120).setScale(0.87);

        // bandeaux fixes en haut et en bas ; la grille de cartes défile entre les deux (molette ou glisser)
        const footH = LAND ? FOOT_L : 140;
        const early = new Set(this.children.list); // titre et ← : repassés au-dessus de la colonne du deck (paysage)
        // en-tête et pied communs (barres de bois et d'or) ; la grille défile entre les deux
        // paysage : pas de bandeau en haut, les cartes montent jusqu'au bord ; barre d'or fine au-dessus du pied
        const topBar = LAND ? 0 : 56,
            footBar = LAND ? 20 : 64;
        if (!LAND) {
            this.add.rectangle(W / 2, (TOP - 24) / 2, W, TOP - 24, 0x0b0d14, 0.96).setDepth(8);
            trimBar(this, TOP - 24, topBar, 'haut', 8.5);
        }
        if (LAND) {
            this.add.rectangle(W / 2, H - footH / 2, W, footH, 0x0b0d14, 1).setDepth(8);
            trimBar(this, H - footH, footBar, 'bas', 9);
        } else footer(this, H - footH, 8);
        this.children.list
            .filter((o) => (o as unknown as { depth: number }).depth === 0 && o !== this.grid)
            .forEach((o) => (o as unknown as { setDepth(d: number): void }).setDepth(9));
        this.grid = this.add.container(0, 0).setDepth(1);
        // zone de la grille : entre les festons de la barre du haut et ceux du pied ; ce qui en sort est découpé net
        const Y0 = LAND ? 12 : TOP - 24 + topBar / 2,
            Y1 = H - footH - footBar / 2,
            PAD = 30;
        const view = { x: 0, y: Y0, w: W - PW - SB, h: Y1 - Y0 };
        clipView(this, this.grid, view, () => this.covered());
        // barre de tri et case « débloquées seulement »
        const sortId = pref('tri', 'cout') as SortId,
            onlyOwned = pref('debloquees', '1') === '1';
        if (LAND) {
            this.filterBar(sortId, onlyOwned, reopenSort, typing);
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
        const cOn = costsOn(),
            costOk = (c: Card) => !cOn.size || cOn.has(costBucket(c));
        const cards = CARDS_OF[state.faction]
            .filter((c) => (!onlyOwned || owned(c.id) > 0) && typeOk(c) && costOk(c) && matches(c, q))
            .sort(cmp[sortId]);
        if (LAND && pref('inverse', '0') === '1') cards.reverse(); // sens inversé (bouton ↑ / ↓)
        if (!cards.length && q)
            text(
                this,
                (W - PW) / 2,
                TOP + 120,
                L(`Aucune carte ne correspond à « ${search.trim()} ».`, `No card matches “${search.trim()}”.`),
                32,
                '#9a927f',
            ).setDepth(2);
        else if (!cards.length)
            text(
                this,
                (W - PW) / 2,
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
            () => !this.covered(),
            view,
        );
        this.syncGrid();
        this.buildSome(Infinity, true); // premier écran complet d'emblée, les cartes plus bas suivent image après image
        this.dragged = () => sc.moved();
        scrollBar(this, W - PW - SB / 2 - 6, Y0 + 10, view.h - 20, view.h, fullH, minY, sc.get, sc.set, 9);
        this.deckList = null;
        this.curve = null;
        this.sheetOpen = false;
        this.ask = null;
        if (LAND) {
            this.deckColumn(onRandom, onClear);
            for (const o of [...early, this.play]) {
                const g = o as unknown as { depth: number; x: number; setDepth(d: number): void };
                if (g.depth >= 0 && g.x >= W - PW) g.setDepth(10.5);
            }
        }
        this.refresh();
    }

    /** Une fenêtre couvre la grille (fiche, menu de tri, bandeau, liste du deck) : grille et colonne figées. */
    private covered() {
        return (
            this.detailOpen ||
            !!this.sortMenu ||
            this.sheetOpen ||
            !!this.ask?.objs[0]?.active ||
            !!this.deckList?.previewing() ||
            this.time.now < this.bannerUntil
        );
    }

    /**
     * Bouton rond à icône dessinée (dé, croix…).
     *
     * @param x     centre
     * @param y     centre
     * @param d     diamètre
     * @param draw  dessin de l'icône (repère centré sur le bouton)
     * @param fn    action au toucher
     */
    private iconButton(
        x: number,
        y: number,
        d: number,
        draw: (g: Phaser.GameObjects.Graphics) => void,
        fn: () => void,
    ) {
        const b = roundButton(this, x, y, '', fn, d);
        const g = this.add.graphics().setScale(d / 96);
        draw(g);
        b.add(g);
        return b;
    }

    /**
     * Filtre à bascule : bouton rond qui s'illumine d'or quand le filtre est actif (son contenu passe à l'or aussi).
     *
     * @param x     centre
     * @param y     centre
     * @param d     diamètre
     * @param on    filtre actif
     * @param face  contenu du bouton (chiffre ou icône), ajouté au bouton
     * @param fn    action au toucher
     */
    private toggle(
        x: number,
        y: number,
        d: number,
        on: boolean,
        face: Phaser.GameObjects.Text | Phaser.GameObjects.Image,
        fn: () => void,
    ) {
        const b = roundButton(this, x, y, '', fn, d).setDepth(10);
        if (on) {
            // lueur dorée posée sur le bois du bouton, puis le contenu en or
            const lit = this.add.image(0, 0, 'bouton_rond').setDisplaySize(d, d).setTint(0xffc44a).setBlendMode('ADD');
            lit.setAlpha(0.55);
            b.add(lit);
            // chiffre en or ; icône : ses vraies couleurs (une teinte les délavait)
            if (face instanceof Phaser.GameObjects.Text) face.setColor('#ffe08a');
        } else if (face instanceof Phaser.GameObjects.Image) face.setAlpha(0.5); // icône éteinte : estompée
        b.add(face);
        return b;
    }

    /**
     * Filtre par coût : 7 boutons ronds (1 à 6, puis 7+), allumés quand le coût est retenu.
     *
     * @param x0        centre du premier bouton
     * @param y         centre de la rangée
     * @param d         diamètre
     * @param step      écart d'un centre au suivant
     * @param onChange  après un changement (redessiner l'écran)
     * @returns         les boutons (à ranger dans un menu)
     */
    private costToggles(x0: number, y: number, d: number, step: number, onChange: () => void) {
        const on = costsOn();
        const out: Phaser.GameObjects.Container[] = [];
        for (let c = 1; c <= 7; c++) {
            const size = Math.round((c === 7 ? 22 : 26) * (d / 54));
            const face = text(this, 0, -3, c === 7 ? '7+' : String(c), size);
            const b = this.toggle(x0 + (c - 1) * step, y, d, on.has(c), face, () => {
                const n = costsOn();
                if (n.has(c)) n.delete(c);
                else n.add(c);
                setPref('couts', [...n].join(','));
                sfx('click');
                onChange();
            });
            out.push(b);
        }
        return out;
    }

    /**
     * Filtre par type : corps à corps, tir et sorts (icônes), allumés quand le type est montré.
     *
     * @param x0        centre du premier bouton
     * @param y         centre de la rangée
     * @param d         diamètre
     * @param step      écart d'un centre au suivant
     * @param onChange  après un changement (redessiner l'écran)
     * @returns         les boutons (à ranger dans un menu)
     */
    private typeToggles(x0: number, y: number, d: number, step: number, onChange: () => void) {
        const on = typesOn();
        const icons: Record<TypeId, string> = { cac: 'i_melee', tir: 'i_tir', sort: 'i_sort' };
        return TYPES.map((ty, i) => {
            // icône sur un médaillon sombre (brune sur le bois brun du bouton, on ne la voyait pas)
            const face = this.add.image(0, 0, icons[ty.id]).setDisplaySize(d * 0.74, d * 0.74);
            const lit = !on.size || on.has(ty.id);
            const inset = this.add.circle(0, 0, d * 0.4, lit ? 0x1a1410 : 0x0b0d14, 0.92);
            inset.setStrokeStyle(Math.max(2, d * 0.04), lit ? 0xf0c24b : 0x4a4f5c, lit ? 0.9 : 0.6);
            const b = this.toggle(x0 + i * step, y, d, on.has(ty.id), face, () => {
                const n = typesOn();
                if (n.has(ty.id)) n.delete(ty.id);
                else n.add(ty.id);
                setPref('types', [...n].join(','));
                sfx('click');
                onChange();
            });
            b.addAt(inset, b.getIndex(face)); // le médaillon sous l'icône
            this.hoverLabel(b, ty.label, d);
            // aucun type coché = tout est montré : icônes en couleur (estompées, on les croyait toutes éteintes)
            face.setAlpha(lit ? 1 : 0.4);
            return b;
        });
    }

    /**
     * Ordinateur : nom d'un bouton-icône affiché au-dessus de lui pendant le survol (« Corps à corps », « Tir »…).
     *
     * @param b      le bouton
     * @param label  le nom
     * @param d      diamètre du bouton
     */
    private hoverLabel(b: Phaser.GameObjects.Container, label: string, d: number) {
        let tip: Phaser.GameObjects.Container | null = null,
            unpin = () => {};
        b.on('pointerover', (p?: Phaser.Input.Pointer) => {
            if (isTouch(p) || tip) return;
            const t = text(this, 0, 0, label, 26, '#f3ead8');
            const w = t.width + 36,
                h = t.height + 16;
            const bg = this.add.graphics();
            bg.fillStyle(0x161b27, 0.96)
                .fillRoundedRect(-w / 2, -h / 2, w, h, 12)
                .lineStyle(3, 0xb98a4a, 1)
                .strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
            const x = Phaser.Math.Clamp(b.x, w / 2 + 10, W - w / 2 - 10);
            tip = this.add
                .container(x, b.y - d / 2 - h / 2 - 14, [bg, t])
                .setDepth(60)
                .setAlpha(0);
            unpin = this.onTop(tip); // au-dessus de la grille de cartes (qui a sa propre caméra)
            this.tweens.add({ targets: tip, alpha: 1, duration: 120 });
        });
        const hide = () => {
            unpin();
            unpin = () => {};
            tip?.destroy();
            tip = null;
        };
        b.on('pointerout', hide);
        b.once('destroy', hide);
    }

    /**
     * Paysage : la barre du bas, sur une ligne après ← : coûts (1 à 7+), types, recherche, « Mes cartes » (cartes
     * obtenues seulement) et le tri (menu et sens). Tous les filtres se combinent et sont gardés d'une visite
     * à l'autre.
     */
    private filterBar(sortId: SortId, onlyOwned: boolean, reopenSort: boolean, typing: boolean) {
        const y = H - FOOT_L / 2,
            x1 = W - PW - 16,
            d = 54,
            step = d + 6;
        // de gauche à droite : coûts, types
        const x0 = 112 + d / 2;
        this.costToggles(x0, y, d, step, () => this.again());
        let x = x0 + 7 * step + 12;
        this.typeToggles(x, y, d, step, () => this.again());
        x += 3 * step;
        const searchX0 = x - d / 2 + 18;
        // de droite à gauche : sens du tri, menu de tri, « Mes cartes » ; la recherche prend la place restante
        const upX = x1 - 26;
        // sens du tri : flèche à la taille du petit bouton (le libellé d'un bouton rond est prévu pour 118 px)
        roundButton(
            this,
            upX,
            y,
            '',
            () => {
                setPref('inverse', pref('inverse', '0') === '1' ? '0' : '1');
                sfx('click');
                this.again();
            },
            52,
        )
            .add(text(this, 0, -2, sortUp(sortId) ? '↑' : '↓', 30))
            .setDepth(10);
        const SW = 190;
        this.sortBtn = { x: upX - 26 - 10 - SW / 2, y, w: SW, h: 56 };
        this.sortToggle(sortId, onlyOwned);
        if (reopenSort) this.openSortMenu(sortId, onlyOwned);
        const bw = 230,
            k = 0.8,
            mx = upX - 26 - 10 - SW - 14 - (bw * k) / 2;
        button(
            this,
            mx,
            y,
            bw,
            (onlyOwned ? '✓ ' : '') + L('Mes cartes', 'My cards'),
            () => {
                setPref('debloquees', onlyOwned ? '0' : '1');
                sfx('click');
                this.again();
            },
            onlyOwned,
            84,
        )
            .setScale(k)
            .setDepth(10);
        this.searchBox(searchX0, mx - (bw * k) / 2 - 14, y, typing);
    }

    /**
     * Paysage : colonne du deck à droite (comme les jeux de cartes à collectionner). En haut, le héros et le nom du
     * deck (déjà posé) ; puis la liste des cartes du deck ; sous la liste, le nombre de cartes, le coût moyen et la
     * courbe de mana ; en bas, Aléatoire, Vider et Enregistrer (ou Jouer).
     */
    private deckColumn(onRandom: () => void, onClear: () => void) {
        const x0 = W - PW;
        panel(this, x0 + PW / 2 - 2, H / 2, PW - 4, H - 8).setDepth(9.2); // au-dessus des barres d'or
        this.heroBadge(x0 + 104, 118, 104, 10.5);
        // liste
        const top = 196,
            bottom = H - 390;
        this.deckList = new DeckList(
            this,
            { x: x0 + 50, y: top, w: PW - 50 - 70, h: bottom - top },
            (id) => this.removeCard(id),
            () => this.covered(),
        );
        // compteurs et courbe
        const sy = H - 300;
        const nT = text(this, x0 + 60, sy, '', 50)
                .setOrigin(0, 0.5)
                .setDepth(10),
            aT = text(this, x0 + 60, sy + 46, '', 22, '#b3ab98')
                .setOrigin(0, 0.5)
                .setDepth(10);
        this.stats = (n, a) => {
            nT.setText(`${n}/${CONFIG.DECK_SIZE}`).setColor(deckColor(n));
            aT.setText(L(`coût moy. ${a}`, `avg. cost ${a}`));
            fitLine(aT, 170, 22, 14);
        };
        this.curve = manaCurve(this, x0 + 236, sy + 46, PW - 236 - 60, 110);
        // bas : aléatoire et vider, à gauche d'Enregistrer
        const by = H - 112;
        this.iconButton(x0 + 96, by, 76, drawDice, onRandom).setDepth(10);
        this.iconButton(x0 + 180, by, 76, drawCross, onClear).setDepth(10);
    }

    /**
     * Toucher une carte de la collection : elle rejoint le deck si c'est permis (elle vole jusqu'à sa rangée) ;
     * sinon (pas obtenue, maximum d'exemplaires atteint) sa fiche s'ouvre et dit pourquoi.
     */
    private tapCard(id: string, sl: { x: number; y: number }) {
        // au-delà de 30 cartes : permis (compteur rouge), seul l'enregistrement est refusé
        if (!owned(id) || count(id) >= usable(id)) {
            this.detail(id, 0, { x: sl.x, y: sl.y + this.scrollY });
            return;
        }
        state.deck = [...state.deck, id];
        sfx('place');
        saveDeck();
        this.refresh();
        // la carte s'envole vers sa rangée (paysage) ou vers le compteur (portrait)
        const to = this.deckList?.rowAt(id) ?? this.deckTarget;
        const fly = new CardView(this, id, CW, { still: true }).setPosition(sl.x, sl.y + this.scrollY).setDepth(30);
        const unpin = this.onTop(fly);
        this.tweens.add({
            targets: fly,
            x: to.x,
            y: to.y,
            scale: 0.2,
            alpha: 0.3,
            angle: -8,
            duration: 360,
            ease: 'Cubic.in',
            onComplete: () => {
                unpin();
                fly.destroy();
                if (this.deckList) this.deckList.set(state.deck, id);
                else this.tweens.add({ targets: this.play, scale: this.play.scale * 1.04, duration: 90, yoyo: true });
            },
        });
    }

    /**
     * Montre des objets par-dessus tout, y compris les listes découpées (collection, liste du deck), dont les caméras se
     * dessinent après la caméra principale : une caméra de plus, ajoutée en dernier, ne dessine que ces objets.
     *
     * @param pick  objets à montrer au premier plan (consulté à chaque image : les objets créés entre-temps comptent)
     * @returns     fonction qui retire cette caméra (à appeler avant de détruire les objets)
     */
    private pinAbove(pick: (o: Phaser.GameObjects.GameObject) => boolean): () => void {
        const m = this.cameras.main;
        const cam = this.cameras.add(m.x, m.y, m.width, m.height).setZoom(m.zoom);
        cam.setScroll(m.scrollX, m.scrollY);
        const filter = (o: Phaser.GameObjects.GameObject) => o as unknown as { cameraFilter: number };
        // les objets choisis : seulement sur la caméra du dessus ; le reste : seulement sur les autres
        const sort = () => {
            for (const o of this.children.list) {
                const f = filter(o);
                if (pick(o)) f.cameraFilter = (f.cameraFilter | m.id) & ~cam.id;
                else f.cameraFilter |= cam.id;
            }
        };
        sort();
        this.events.on('postupdate', sort);
        return () => {
            this.events.off('postupdate', sort);
            // l'identifiant de la caméra resservira : on l'efface des objets qui l'ignoraient
            for (const o of this.children.list) filter(o).cameraFilter &= ~cam.id;
            this.cameras.remove(cam);
        };
    }

    /** Un objet seul au premier plan (carte qui vole vers le deck) : voir pinAbove. */
    private onTop(obj: Phaser.GameObjects.GameObject): () => void {
        return this.pinAbove((o) => o === obj);
    }

    /** Retire un exemplaire d'une carte du deck (toucher sa rangée). */
    private removeCard(id: string) {
        const i = state.deck.lastIndexOf(id);
        if (i < 0) return;
        state.deck = state.deck.filter((_, k) => k !== i);
        sfx('draw');
        saveDeck();
        this.refresh();
    }

    /** Portrait : la liste du deck dans une fenêtre (toucher une rangée retire la carte). */
    private openDeckSheet() {
        this.sheetOpen = true;
        const objs: Phaser.GameObjects.GameObject[] = [];
        const veil = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.75)
            .setDepth(60)
            .setInteractive();
        const pw = W - 80,
            ph = H - 420;
        const box = panel(this, W / 2, H / 2, pw, ph).setDepth(61);
        const title = text(this, W / 2, H / 2 - ph / 2 + 70, '', 40, '#f0c24b').setDepth(62);
        const curve = manaCurve(this, W / 2 - 300, H / 2 - ph / 2 + 230, 600, 110, 62);
        const list = new DeckList(
            this,
            { x: 80, y: H / 2 - ph / 2 + 280, w: pw - 120, h: ph - 280 - 60 },
            (id) => {
                this.removeCard(id);
                show();
            },
            () => !this.sheetOpen,
            100, // rangées plus hautes au doigt
        );
        const show = () => {
            const avg = avgCost(state.deck);
            title.setText(
                L(
                    `${deckName()} · ${state.deck.length}/${CONFIG.DECK_SIZE} · coût moy. ${avg}`,
                    `${deckName()} · ${state.deck.length}/${CONFIG.DECK_SIZE} · avg. cost ${avg}`,
                ),
            );
            fit(title, pw - 220, 60, 40, 22);
            curve.set(state.deck);
            list.set(state.deck);
        };
        show();
        const close = () => {
            this.sheetOpen = false;
            list.destroy();
            objs.forEach((o) => o.destroy());
        };
        const x = closeButton(this, W / 2 + pw / 2 - 50, H / 2 - ph / 2 + 50, close).setDepth(63);
        veil.on('pointerup', close);
        objs.push(veil, box, title, x, ...curve.parts);
    }

    /**
     * Nom du deck : toucher le renomme (le nouveau nom s'écrit à l'enregistrement, comme les cartes).
     * Ordinateur : peuple au-dessus et nom en or, en tête de la colonne du deck ; téléphone : nom sur un ruban,
     * centré entre la flèche et le menu.
     */
    private deckTitle() {
        let label: Phaser.GameObjects.Text | Phaser.GameObjects.Container;
        let zone: { x: number; y: number; w: number; h: number };
        if (LAND) {
            const tx = W - PW + 168,
                maxW = PW - 168 - 60;
            const sub = text(this, tx, 84, `${FR[state.faction]} · ${decksCount()}`, 26, '#b3ab98').setOrigin(0, 0.5);
            fit(sub, maxW, 34, 26, 16);
            const nm = text(this, tx, 130, `${deckName()} ✎`, 44, '#f0c24b').setOrigin(0, 0.5);
            fit(nm, maxW, 56, 44, 22);
            label = nm;
            const zw = Math.max(sub.width, nm.width) + 30;
            zone = { x: tx - 15 + zw / 2, y: 109, w: zw, h: 110 };
            hoverScale(nm, { k: 1.03, base: nm.scale });
        } else {
            // posé sur la barre d'or sous l'en-tête
            const ry = TOP - 30; // centré sur la barre d'or (TOP - 24)
            const rb = ribbonTitle(this, W / 2, ry, `${deckName()} ✎`, W - 2 * 170, 40).setDepth(9);
            label = rb;
            zone = { x: W / 2, y: ry, w: W - 2 * 170, h: 90 };
            hoverScale(rb, { k: 1.03 });
        }
        const z = this.add.zone(zone.x, zone.y, zone.w, zone.h).setInteractive({ useHandCursor: true });
        z.on('pointerover', () => label.emit('pointerover')).on('pointerout', () => label.emit('pointerout'));
        z.on('pointerup', () => {
            if (this.covered()) return;
            sfx('click');
            this.ask = askText(this, {
                title: L('Renommer le deck', 'Rename the deck'),
                value: deckName(),
                ok: L('Renommer', 'Rename'),
                max: 24,
                onOk: (v) => {
                    setEditName(v);
                    this.again(); // l'éditeur se redessine avec le nouveau nom (non enregistré : « Enregistrer » s'allume)
                },
            });
        });
    }

    /** Ordinateur : champ « Rechercher » (HTML posé sur le jeu, entre les tris et « Débloquées seulement »).
     *  Cherche dans le nom, le texte et le type des cartes, sans tenir compte des accents ; Échap vide le champ. */
    private searchBox(x0: number, x1: number, y: number, focus: boolean) {
        const ph = 48,
            fh = 64,
            icon = 52, // place de la loupe, à gauche dans le champ
            el = document.createElement('input');
        // fond du champ (étiquette de cuir) et loupe dorée, dessinés dans le jeu ; le texte tapé passe par-dessus
        const bgW = Math.max(120, x1 - x0);
        const bg = fieldBg(this, x0 + bgW / 2, y, bgW, fh).setDepth(9);
        if (search) bg.setTint(0xfff2cf);
        const lens = this.add.graphics().setDepth(10);
        lens.lineStyle(9, 0x0b0d14, 1)
            .strokeCircle(x0 + 30, y - 4, 11)
            .lineBetween(x0 + 38, y + 4, x0 + 47, y + 13);
        lens.lineStyle(5, 0xf0c24b, 1)
            .strokeCircle(x0 + 30, y - 4, 11)
            .lineBetween(x0 + 38, y + 4, x0 + 47, y + 13);
        el.className = 'crep-recherche';
        if (!document.getElementById('crep-recherche-style')) {
            const st = document.createElement('style');
            st.id = 'crep-recherche-style';
            st.textContent = '.crep-recherche::placeholder{color:#c9b48f;opacity:1}';
            document.head.appendChild(st);
        }
        el.type = 'search';
        el.value = search;
        el.spellcheck = false;
        el.autocomplete = 'off';
        el.placeholder = L('Chercher', 'Search'); // court : tient dans le petit champ de la barre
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
                left: `${r.left + (x0 + icon - v.x) * k}px`,
                top: `${r.top + (y - ph / 2 - v.y) * k}px`,
                width: `${(bgW - icon - 24) * k}px`,
                height: `${ph * k}px`,
                padding: '0',
                outline: 'none',
                border: 'none',
                background: 'transparent',
                color: '#f6e7cc',
                caretColor: '#f0c24b',
                font: `${Math.round(24 * k)}px ${FONT}`, // « Rechercher… » entier dans le champ
                textShadow: '0 2px 0 #1a0f06',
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
        // fond : l'étiquette de cuir du jeu, éclaircie quand le menu est ouvert
        const bg = fieldBg(this, 0, 0, w, h);
        const draw = (open: boolean) => bg.setTint(open ? 0xffffff : 0xe6dccb);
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
        // bouton bas (barre du bas en paysage) : le tri seul, sur une ligne, en grand ; sinon titre « Trier / filtrer » au-dessus
        const one = h < 80;
        const t1 = text(this, tx, -17 * k, L('Trier / filtrer', 'Sort / filter'), 22 * k, '#d9c7a4')
            .setOrigin(0, 0.5)
            .setVisible(!one);
        fitLine(t1, tw, Math.round(22 * k), 12);
        const cur = SORTS.find((so) => so.id === sortId)?.label ?? '';
        const fs = one ? 28 : 32 * k;
        const t2 = text(this, tx, one ? -1 : 17 * k, cur, fs, '#f6e7cc').setOrigin(0, 0.5);
        fitLine(t2, tw, Math.round(fs), 14);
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
            // téléphone : les filtres (coûts, types) sont aussi dans ce menu (ordinateur : sur la barre du bas)
            filtH = LAND ? 0 : head + 2 * 112,
            PH = pad + head + sortH + (LAND ? pad * 0.5 : 20 + cbH + 20 + filtH + pad * 0.5); // paysage : « Débloquées seulement » est déjà sur la barre
        const px = Math.min(W - 20 - PW / 2, Math.max(20 + PW / 2, this.sortBtn.x)),
            // bouton en bas de l'écran (paysage) : le menu s'ouvre vers le haut
            py =
                this.sortBtn.y > H / 2
                    ? this.sortBtn.y - this.sortBtn.h / 2 - 14 - PH
                    : this.sortBtn.y + this.sortBtn.h / 2 + 14;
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
            items.push(...this.menuFilters(PW, pad, sy + 10 + cbH + 20));
        }
        this.sortMenu = this.add.container(px, py, items).setDepth(30).setAlpha(0);
        this.tweens.add({ targets: this.sortMenu, alpha: 1, duration: 140, ease: 'Cubic.out' });
        this.syncSort();
    }

    /**
     * Téléphone : section « Filtrer » du menu de tri — coûts (1 à 7+) puis types ; le menu se rouvre après un
     * changement pour en voir l'effet.
     *
     * @param PW   largeur du menu
     * @param pad  marge intérieure
     * @param y0   haut de la section (coordonnées du menu)
     */
    private menuFilters(PW: number, pad: number, y0: number): Phaser.GameObjects.GameObject[] {
        const items: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, y0 - 10, PW - 2 * pad, 2, 0x3a3020)];
        const hd = text(this, -PW / 2 + pad, y0 + 27, L('Filtrer', 'Filter'), 30, '#b3ab98').setOrigin(0, 0.5);
        items.push(hd);
        const reopen = () => {
            this.closeSortMenu();
            this.again({ sortMenu: true });
        };
        const d = 88,
            step = (PW - 2 * pad - d) / 6; // 7 coûts sur toute la largeur
        const x0 = -PW / 2 + pad + d / 2;
        items.push(...this.costToggles(x0, y0 + 54 + 56, d, step, reopen));
        items.push(...this.typeToggles(x0, y0 + 54 + 112 + 56, d, step, reopen));
        return items;
    }

    /** Fiche d'une carte (portrait) : la carte en grand, ses exemplaires, et Ajouter / Retirer. Toucher à côté referme. */
    private lastFlip = 0;

    private detail(id: string, from = 0, origin?: { x: number; y: number }) {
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
        // fermeture : en douceur (la carte rapetisse vers sa place dans la grille, le reste s'efface), sauf en passant
        // d'une carte à l'autre (instant)
        let closing = false;
        const close = (instant = false) => {
            if (closing) return;
            closing = true;
            keys?.off('keydown', onKey);
            const done = () => {
                objs.forEach((o) => o.destroy());
                this.detailOpen = false;
            };
            if (instant) return done();
            for (const o of objs) (o as unknown as { disableInteractive?: () => void }).disableInteractive?.();
            // la fiche (profondeur 50 et plus, carte pivotante comprise) passe au-dessus de la collection, qui
            // réapparaît aussitôt derrière le voile qui s'efface : plus de collection qui surgit d'un coup à la fin
            const unpin = this.pinAbove((o) => (o as unknown as { depth: number }).depth >= 50);
            this.detailOpen = false;
            const back = origin ?? { x: W / 2, y: cy };
            this.tweens.killTweensOf(objs);
            this.tweens.add({
                targets: objs.filter((o) => o !== big),
                alpha: 0,
                duration: 460,
                ease: 'Sine.inOut',
            });
            this.tweens.add({
                targets: big,
                x: back.x,
                y: back.y,
                scale: origin ? CW / cw : 0.85,
                alpha: 0, // elle se fond dans sa place, où la vraie carte réapparaît
                duration: 520,
                ease: 'Sine.inOut',
                onComplete: () => {
                    unpin();
                    objs.forEach((o) => o.destroy());
                },
            });
        };
        // carte précédente / suivante de la grille, sans refermer la fiche
        const go = (d: number) => {
            const i = (this.order.indexOf(id) + d + this.order.length) % this.order.length;
            close(true);
            markSeen(this.order[i]);
            this.detail(this.order[i], d);
        };
        keys?.on('keydown', onKey);
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.86)
            .setDepth(50)
            .setInteractive();
        // ouverture : le fond s'assombrit en fondu (pas d'un coup), sauf en passant d'une carte à l'autre
        if (!from) {
            dim.setAlpha(0);
            this.tweens.add({ targets: dim, alpha: 1, duration: 220, ease: 'Sine.out' });
        }
        // pas le toucher qui l'ouvre ; et seulement un toucher (pas la fin d'un glisser sur la carte qu'on fait pivoter)
        // ouverte par un appui long : le doigt encore posé ne referme pas la fiche en se levant
        const held = this.input.manager.pointers.filter((q) => q.isDown).map((q) => `${q.id}:${q.downTime}`);
        this.time.delayedCall(0, () =>
            dim.on('pointerup', (p: Phaser.Input.Pointer) => {
                if (held.includes(`${p.id}:${p.downTime}`)) return;
                if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < TAP_SLOP) close();
            }),
        );
        objs.push(dim);
        const cw = LAND ? 400 : Math.min(600, W * 0.56),
            cy = LAND ? H * 0.38 : H * 0.4;
        // la carte sort de sa place dans la grille et grandit jusqu'au centre (sinon : glisse depuis le côté ou apparaît)
        const big = new CardView(this, id, cw)
            .setPosition(origin ? origin.x : W / 2 + from * 80, origin ? origin.y : cy)
            .setDepth(51)
            .setScale(origin ? CW / cw : from ? 1 : 0.85)
            .setAlpha(origin ? 1 : 0)
            .setInteractive();
        this.tweens.add({
            targets: big,
            x: W / 2,
            y: cy,
            scale: 1,
            alpha: 1,
            duration: from ? 160 : origin ? 520 : 360,
            ease: from ? 'Cubic.out' : 'Sine.inOut', // départ et arrivée en douceur
            onComplete: () => {
                if (big.active) big.enableTilt(true); // fiche déjà remplacée (défilement rapide) : rien
            },
        });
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
        // croix de fermeture en haut à droite (toucher le fond referme aussi)
        objs.push(closeButton(this, W - 80, 80, close).setDepth(52));
        const draw = () => {
            objs.splice(keep + 1).forEach((o) => o.destroy());
            const n = count(id),
                have = owned(id),
                use = usable(id);
            const by = cy + cw * (2 / 3) + 64;
            if (!have) {
                const t = text(
                    this,
                    W / 2,
                    by,
                    L(
                        'Pas encore obtenue : elle se trouve dans les packs de la boutique.',
                        'Not owned yet: you’ll find it in shop packs.',
                    ),
                    32,
                    '#ffb4ab',
                ).setDepth(51);
                fit(t, W * 0.8, 50, 32, 18);
                objs.push(t);
                return;
            }
            // étiquettes : exemplaires dans le deck (sur le maximum permis) et possédés
            const tags = [
                pill(this, 0, 0, L(`Dans le deck  ${n}/${use}`, `In deck  ${n}/${use}`), n ? '#f0c24b' : '#f6e7cc', 28),
                pill(this, 0, 0, L(`Possédées  ${have}`, `Owned  ${have}`), '#f6e7cc', 28),
            ];
            const tw = tags.map((t) => t.getBounds().width),
                gap = 24;
            let tx = W / 2 - (tw[0] + tw[1] + gap) / 2;
            tags.forEach((t, i) => {
                t.setPosition(tx + tw[i] / 2, by).setDepth(51);
                tx += tw[i] + gap;
                objs.push(t);
            });
            if (have > use) {
                const t = text(
                    this,
                    W / 2,
                    by + 52,
                    L(`${use} au plus dans un deck : les autres se revendent.`, `${use} max in a deck: sell the rest.`),
                    24,
                    '#b3ab98',
                ).setDepth(51);
                fit(t, W * 0.8, 34, 24, 14);
                objs.push(t);
            }
            // actions sur une ligne : retirer, ajouter, revendre (avec la gemme et le prix)
            const ry = by + 140,
                bw = 300,
                step = bw + 30;
            const rem = button(this, W / 2 - step, ry, bw, L('− Retirer', '− Remove'), () => {
                const i = state.deck.lastIndexOf(id);
                state.deck = state.deck.filter((_, k) => k !== i);
                sfx('draw');
                saveDeck();
                this.refresh();
                draw();
            }).setDepth(51);
            rem.setEnabled(n > 0);
            const add = button(
                this,
                W / 2,
                ry,
                bw,
                L('+ Ajouter', '+ Add'),
                () => {
                    state.deck = [...state.deck, id];
                    sfx('place');
                    saveDeck();
                    this.refresh();
                    draw();
                },
                true,
            ).setDepth(51);
            // au-delà de 30 cartes : permis (compteur rouge), seul l'enregistrement est refusé
            add.setEnabled(n < use);
            // revente : jamais le dernier exemplaire (ni les 2 offerts d'une carte de base)
            let selling = false; // une revente à la fois (le serveur répond en quelques dizaines de ms)
            const sell = button(
                this,
                W / 2 + step,
                ry,
                bw,
                `      ${L('Revendre', 'Sell')} +${sellPrice(id)}`,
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
            const gem = this.add.image(-bw / 2 + 52, -4, 'gemme_verte').setDisplaySize(46, 46);
            sell.add(gem);
            sell.setEnabled(sellable(id) > 0);
            objs.push(rem, add, sell);
        };
        draw();
        // le reste de la fiche (flèches, croix, étiquettes, boutons) arrive en fondu, de haut en bas, après la carte
        if (!from)
            objs.slice(2).forEach((o, i) => {
                const g = o as unknown as { alpha: number; y: number; setAlpha(a: number): void };
                if (o === big) return;
                const y = g.y,
                    alpha = g.alpha; // un bouton grisé garde sa transparence
                g.setAlpha(0);
                g.y = y + 18;
                this.tweens.add({ targets: o, alpha, y, duration: 260, delay: 160 + i * 25, ease: 'Cubic.out' });
            });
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
        this.stats(n, avgCost(state.deck));
        this.deckList?.set(state.deck);
        this.curve?.set(state.deck);
        // Enregistrer : seulement s'il y a quelque chose à garder ; Jouer : seulement avec un deck jouable
        this.play.setEnabled(
            this.saving
                ? state.deck.length > 0 &&
                      state.deck.length <= CONFIG.DECK_SIZE &&
                      (state.dirty || state.editIndex === -1)
                : deckPlayable(state.faction, state.deck),
        );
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

    /** Construit la carte d'une place de la grille, avec ses gestes (toucher : ajout au deck ; appui long : fiche en grand). */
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
                this.tapCard(id, sl); // ajout direct (sinon la fiche en grand, qui sort de la carte)
            },
            380,
            false,
            // appui long : la fiche en grand (ajouter / retirer, flèches), sans ajouter la carte au deck
            () => {
                if (!this.dragged() && !this.covered()) {
                    markSeen(id);
                    this.detail(id, 0, { x: sl.x, y: sl.y + this.scrollY });
                }
                return () => {}; // la fiche reste ouverte au relâchement : elle se ferme d'elle-même
            },
        );
        // survol (souris) : la carte grandit à peine, se soulève un peu et passe devant ses voisines (sans rebond)
        v.on('pointerover', (p: Phaser.Input.Pointer) => {
            markSeen(id);
            if (isTouch(p) || this.covered()) return;
            this.grid.bringToTop(v);
            const base = count(id) > 0 ? 1 : 0.9;
            this.tweens.killTweensOf(v);
            this.tweens.add({ targets: v, scale: base * 1.04, y: sl.y - 6, duration: 220, ease: 'Cubic.out' });
            sfx('hover');
        });
        v.on('pointerout', () => {
            const base = count(id) > 0 ? 1 : 0.9;
            this.tweens.killTweensOf(v);
            this.tweens.add({ targets: v, scale: base, y: sl.y, duration: 260, ease: 'Cubic.out' });
        });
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
