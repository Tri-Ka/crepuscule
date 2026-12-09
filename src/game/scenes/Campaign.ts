// Campagne, en trois écrans :
//   - le choix de la campagne : 1 « Crépuscule » (six peuples) ou 2 « Les Éclats » (quatre peuples lointains) ;
//   - les royaumes de la campagne (six, ou quatre) : une carte illustrée par peuple (aperçu), avec ses 3 héros et la
//     progression ; plus, une fois tous les héros vaincus, la case du boss final (l'Éclipse, ou son Reflet) ;
//   - la carte d'un royaume (plein écran) : ses 3 héros dans leurs repaires, reliés par un chemin. Héros verrouillé
//     (cadenas) tant que le précédent n'est pas vaincu ; vaincu : sceau de cire ; pas encore récompensé : coffre.
// Toucher un héros ouvert : sa fiche, puis « Choisir mon deck ».
import { hasArt } from '../art-missing.ts';
import * as Phaser from 'phaser';
import { music, sfx } from '../audio.ts';
import { state, loadBook, selectDeck, deckPlayable, pickHero } from '../state.ts';
import {
    STORIES,
    allStories,
    storiesOf,
    storiesProgress,
    heroUnlocked,
    isStoryOpponent,
    storyHeroAllowed,
    storyHeroFits,
    storyOpen,
    storyWon,
    type FactionStory,
} from '../faction-stories.ts';
import { FACTION_IDS } from '../../factions.ts';
import {
    beatenCount,
    bossOf,
    CAMPS,
    campOf,
    campOfFaction,
    chapterLines,
    contextLines,
    introOf,
    pendingChapters,
    isBeaten,
    isRewarded,
    isUnlocked,
    BOSS_CARD,
    LEVEL_NAME,
    LEVELS,
    levelText,
    markSeen,
    KINGDOM,
    revealOf,
    wasSeen,
    type CampId,
    type Foe,
    type Line,
    NARRATOR,
} from '../campaign.ts';
import { dialogue } from '../dialogue.ts';
import { coverIn, openBook, bookLayout, storySize, type BookKit } from '../book.ts';
import { loadLazy } from '../lazy-art.ts';
import { STORY_KEYS } from './Boot.ts';
import { FACTION, FACTIONS } from '../../factions.ts';
import { HERO_BY_ID, PLAYABLE_HEROES_OF } from '../../heroes.ts';
import { CARD_BY_ID } from '../../cards/index.ts';
import { heroCarousel } from './Heroes.ts';
import { L } from '../../i18n.ts';
import type { Faction } from '../../types.ts';
import { WIN_GEMS } from '../collection.ts';
import { narrate } from '../narration.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    FONT,
    FONT_BODY,
    H,
    HEAD_Y,
    header,
    LAND,
    modalIn,
    modalOut,
    optionsButtons,
    modal,
    OY,
    panel,
    ribbonTitle,
    roundButton,
    scrollBar,
    sparks,
    text,
    W,
} from '../ui.ts';

/** Pied des 3 repaires sur la carte de chaque royaume (fractions de l'image : paysage, portrait), relevés sur les
 *  illustrations : le médaillon du héros se pose devant son repaire, sans le cacher. */
const SPOTS: Record<string, [number, number][][]> = {
    humains: [
        [
            [0.18, 0.76],
            [0.5, 0.62],
            [0.86, 0.36],
        ],
        [
            [0.3, 0.78],
            [0.68, 0.56],
            [0.33, 0.35],
        ],
    ],
    orcs: [
        [
            [0.2, 0.78],
            [0.57, 0.6],
            [0.83, 0.34],
        ],
        [
            [0.3, 0.75],
            [0.7, 0.48],
            [0.33, 0.25],
        ],
    ],
    squelettes: [
        [
            [0.15, 0.77],
            [0.46, 0.56],
            [0.81, 0.33],
        ],
        [
            [0.28, 0.73],
            [0.72, 0.5],
            [0.35, 0.25],
        ],
    ],
    elfes: [
        [
            [0.19, 0.66],
            [0.51, 0.42],
            [0.82, 0.24],
        ],
        [
            [0.28, 0.68],
            [0.68, 0.5],
            [0.45, 0.24],
        ],
    ],
    nains: [
        [
            [0.16, 0.76],
            [0.5, 0.53],
            [0.85, 0.25],
        ],
        [
            [0.3, 0.8],
            [0.7, 0.6],
            [0.28, 0.3],
        ],
    ],
    demons: [
        [
            [0.16, 0.8],
            [0.48, 0.47],
            [0.81, 0.25],
        ],
        [
            [0.35, 0.8],
            [0.65, 0.53],
            [0.35, 0.27],
        ],
    ],
    // campagne 2 (relevés sur les cartes générées)
    fees: [
        [
            [0.18, 0.78],
            [0.5, 0.62],
            [0.82, 0.36],
        ],
        [
            [0.35, 0.82],
            [0.6, 0.52],
            [0.32, 0.26],
        ],
    ],
    sauriens: [
        [
            [0.19, 0.8],
            [0.52, 0.6],
            [0.86, 0.32],
        ],
        [
            [0.3, 0.85],
            [0.68, 0.55],
            [0.33, 0.3],
        ],
    ],
    pirates: [
        [
            [0.17, 0.78],
            [0.49, 0.55],
            [0.87, 0.3],
        ],
        [
            [0.6, 0.86],
            [0.66, 0.43],
            [0.3, 0.2],
        ],
    ],
    dragons: [
        [
            [0.2, 0.82],
            [0.52, 0.6],
            [0.84, 0.35],
        ],
        [
            [0.44, 0.8],
            [0.72, 0.55],
            [0.35, 0.29],
        ],
    ],
};
const mapKey = (f: Faction) => `carte_${f}`;

/** Récompense déjà obtenue : en niveaux de gris (filtre WebGL ; à défaut, teinte grise). */
function greyed(im: Phaser.GameObjects.Image) {
    try {
        im.enableFilters();
        im.filters!.internal.addColorMatrix().colorMatrix.grayscale(1);
        im.setAlpha(0.8);
    } catch {
        im.setTint(0x8a8478).setAlpha(0.5);
    }
}

/** Un livre fermé de la rangée de choix (campagne, peuple ou histoire). */
type ShelfBook = {
    title: string;
    /** Illustration de couverture, et sa hauteur de cadrage (0 : haut, 1 : bas). */
    img: string;
    fy: number;
    emblems: string[];
    /** Progression en %. */
    pct: number;
    done: boolean;
    go: () => void;
    /** Pas encore disponible : livre grisé « Bientôt », sans clic. */
    soon?: boolean;
};

export class CampaignScene extends Phaser.Scene {
    constructor() {
        super('campagne');
    }
    private moved = () => false;
    private popup: Phaser.GameObjects.GameObject[] = [];
    private faction: Faction | null = null;
    /** Campagne ouverte (null : écran de choix de la campagne). Sans indication : celle du héros qu'on vient d'affronter. */
    private camp: CampId | null = null;
    private stories = false;
    private storyList = false;
    private afterChapter: number | null = null;
    /** Page des peuples (campagnes de faction). */
    private factionShelf = false;
    /** Page des histoires de ce peuple. */
    private storyShelf: Faction | null = null;
    /** Histoire de faction ouverte (identifiant dans STORIES). */
    private storyId = 'humains';
    init(data: {
        camp?: CampId;
        faction?: Faction;
        pick?: boolean;
        stories?: boolean;
        storyList?: boolean;
        storyId?: string;
        storyDeck?: number;
        /** Chapitre (index) qu'on vient de gagner : le livre s'ouvre sur sa suite (« Après la bataille » / épilogue). */
        afterChapter?: number;
        factionShelf?: boolean;
        storyShelf?: Faction;
    }) {
        this.factionShelf = !!data?.factionShelf;
        this.storyShelf = data?.storyShelf ?? null;
        this.reopenDeck = data?.storyDeck ?? null;
        this.afterChapter = data?.afterChapter !== undefined && data.afterChapter >= 0 ? data.afterChapter : null;
        this.storyId = data?.storyId && STORIES[data.storyId] ? data.storyId : 'humains';
        this.stories = !!data?.stories;
        this.storyList = !!data?.storyList;
        this.faction = data?.faction ?? null;
        this.camp = data?.pick
            ? null
            : (data?.camp ??
              (data?.faction
                  ? campOfFaction(data.faction)
                  : state.mode === 'campagne' && state.campaign
                    ? campOf(state.campaign)
                    : null));
    }

    /** Illustrations de l'histoire : d'habitude déjà arrivées en fond ; sinon on les attend ici. */
    preload() {
        const v = (globalThis as { CREP_V?: string }).CREP_V;
        this.load.setPath('art/');
        const keys = this.stories
            ? [
                  'intro1',
                  'intro2',
                  'intro3',
                  'scene1',
                  'scene2',
                  'scene3',
                  'scene4',
                  'epilogue',
                  'epilogue2',
                  'epilogue3',
                  'ch1',
                  'ch2',
                  'ch3',
                  'ch4',
                  'ch5',
              ].map((k) => `hist_${this.storyId}_${k}`)
            : [];
        if (!this.stories && this.camp)
            keys.push(...STORY_KEYS().filter((k) => !k.startsWith('hist_') && !k.startsWith('couv_hist_')));
        keys.push(...allStories().map((s) => `couv_hist_${s.id}`));
        for (const k of keys)
            if (!this.textures.exists(k) && hasArt(k)) this.load.image(k, `${k}.webp${v ? `?v=${v}` : ''}`);
        if (this.stories)
            for (const c of STORIES[this.storyId].chapters)
                if (c.reward.card && !this.textures.exists(c.reward.card) && hasArt(c.reward.card))
                    this.load.image(c.reward.card, `${c.reward.card}.webp${v ? `?v=${v}` : ''}`);
        // portraits des adversaires (cartes de chapitre, fiche) : pas toujours arrivés quand on entre directement ici
        if (this.stories)
            for (const c of STORIES[this.storyId].chapters)
                for (const k of [`avatar_${c.foe}`, `heros_${c.foe}`])
                    if (!this.textures.exists(k) && !/^(avatar|heros)_(h_varn_repenti|o_chamane_cendres)$/.test(k))
                        this.load.image(k, `${k}.webp${v ? `?v=${v}` : ''}`);
        if (this.stories) loadLazy(this, [`cadre_heros_${STORIES[this.storyId].faction}`]);
        loadLazy(this, [
            ...FACTIONS.flatMap((f) => [`carte_${f.id}`, `faction_${f.id}`]),
            'fond_campagne',
            'fond_eclipse',
            'couv_camp1',
            'couv_camp2',
            ...allStories().map((s) => `couv_hist_${s.id}`),
        ]); // téléphone
    }

    create() {
        music.play('menu'); // retour de bataille : fin du jingle, reprise de la musique de menu
        this.popup = [];
        this.moved = () => false;
        this.cameras.main.fadeIn(220, 5, 6, 10);
        if (this.stories) {
            this.storyView();
            return;
        }
        if (this.storyShelf) {
            this.factionStoriesView(this.storyShelf);
            return;
        }
        if (this.factionShelf) {
            this.factionsView();
            return;
        }
        if (!this.camp) {
            this.pickView();
            return;
        }
        const camp = this.camp,
            C = CAMPS[camp],
            boss = bossOf(camp);
        if (this.faction) {
            this.mapView(this.faction);
            return;
        }
        // fond : la carte de guerre des six royaumes ; une fois l'Éclipse dévoilée (et tant qu'elle n'est pas vaincue), le soleil noir
        const bossOpen = isUnlocked(boss.id),
            bossDown = isBeaten(boss.id);
        const fond = bossOpen && !bossDown && camp === 1 ? 'fond_eclipse' : 'fond_campagne';
        cover(this, this.textures.exists(fond) ? fond : 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, this.textures.exists(fond) ? 0.4 : 0.62).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ pick: true })).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const nb = beatenCount(camp),
            nTot = C.foes.length;
        const HB = header(this, {
            title:
                camp === 2
                    ? L(`Les Éclats · ${nb}/${nTot}`, `The Shards · ${nb}/${nTot}`)
                    : L(`Campagne · ${nb}/${nTot}`, `Campaign · ${nb}/${nTot}`),
        });
        // revoir les récits déjà racontés (prologue, puis le rebondissement)
        this.storyButton(() =>
            this.intro(() => {
                if (bossOpen) this.tell(revealOf(camp));
            }),
        );
        // champion : médaille dans l'en-tête une fois l'Éclipse vaincue
        if (bossDown && this.textures.exists('medaille_champion')) {
            const md = this.add
                .image(LAND ? 330 : 310, HEAD_Y + 6, 'medaille_champion')
                .setDisplaySize(104, 104)
                .setDepth(45);
            this.tweens.add({
                targets: md,
                angle: { from: -5, to: 5 },
                duration: 1400,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        const sheet = this.add.container(0, 0);
        if (LAND) {
            // paysage : 3 colonnes × 2 rangées (campagne 1) ou 2 × 2 (campagne 2), la case du boss à droite
            const top = 170,
                bw = bossOpen ? 380 : 0,
                cols = camp === 2 ? 2 : 3;
            const cw = (W - 100 - bw) / cols,
                ch = (H - top - 40) / 2;
            C.factions.forEach((f, i) =>
                sheet.add(
                    this.kingdom(
                        f,
                        50 + cw * ((i % cols) + 0.5),
                        top + ch * (Math.floor(i / cols) + 0.5),
                        cw - 24,
                        ch - 24,
                    ),
                ),
            );
            if (bossOpen) sheet.add(this.bossCell(W - 50 - bw / 2, top + ch, bw - 24, ch * 2 - 24));
        } else {
            // téléphone : 2 colonnes, 3 rangées (campagne 1) ou 2 (campagne 2), la case du boss dessous ; la liste défile sous
            // l'en-tête, découpée net à sa zone (clipView) ; à droite, une colonne SB pour la barre de défilement
            const SB = 52,
                PAD = 30,
                view = { x: 0, y: HB, w: W - SB, h: H - HB };
            const top = Math.max(230 + OY * 0.4, HB + PAD - 12),
                cw = (W - SB - 60) / 2,
                ch = 560,
                rows = Math.ceil(C.factions.length / 2);
            C.factions.forEach((f, i) =>
                sheet.add(
                    this.kingdom(f, 30 + cw * ((i % 2) + 0.5), top + ch * (Math.floor(i / 2) + 0.5), cw - 24, ch - 24),
                ),
            );
            const end = top + ch * rows;
            if (bossOpen) sheet.add(this.bossCell((W - SB) / 2, end + 250, W - SB - 84, 476));
            const fullH = end + (bossOpen ? 488 : -12) + PAD - HB;
            const minY = Math.min(0, view.h - fullH);
            // les fenêtres (fiche d'un héros, récits) passent au-dessus : la liste découpée, dessinée par-dessus tout, est alors cachée
            clipView(this, sheet, view, () => this.popup.length > 0);
            const sc = dragScroll(
                this,
                'y',
                minY,
                (v) => {
                    sheet.y = v;
                },
                () => !this.popup.length,
            );
            this.moved = () => sc.moved();
            scrollBar(this, W - SB / 2 - 6, view.y + 20, view.h - 40, view.h, fullH, minY, sc.get, sc.set, 9);
        }
        // récits racontés une seule fois : prologue à la 1re visite, puis le rebondissement quand les 18 héros sont tombés
        if (!wasSeen('intro', camp)) {
            markSeen('intro', camp);
            this.time.delayedCall(300, () => this.intro());
        } else if (bossOpen && !wasSeen('reveal', camp)) {
            markSeen('reveal', camp);
            this.cameras.main.flash(900, 40, 0, 60);
            this.tell(revealOf(camp), 350);
        }
    }

    /** Choix de la campagne : une rangée de LIVRES fermés (couverture illustrée, titre gravé sur la plaque, progression) ;
     *  au clic, le livre s'ouvre. Paysage : 4 visibles, défilement horizontal ; portrait : liste verticale. */
    /** Copie grise (et assombrie) d'une texture, calculée une seule fois : bien moins coûteux qu'un filtre redessiné à chaque image. */
    private grey(key: string, max = 560): string {
        const k = `${key}__gris`;
        if (this.textures.exists(k) || !this.textures.exists(key)) return this.textures.exists(k) ? k : key;
        const src = this.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
        // réduite d'abord (le cadre de couverture est petit) : ~10 fois moins de pixels à traiter sur téléphone
        const r = Math.min(1, max / Math.max(src.width, src.height)),
            cw = Math.max(1, Math.round(src.width * r)),
            ch = Math.max(1, Math.round(src.height * r));
        const ct = this.textures.createCanvas(k, cw, ch);
        if (!ct) return key;
        const ctx = ct.getContext();
        ctx.drawImage(src, 0, 0, cw, ch);
        const im = ctx.getImageData(0, 0, cw, ch),
            d = im.data;
        for (let i = 0; i < d.length; i += 4) {
            const v = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.62;
            d[i] = d[i + 1] = d[i + 2] = v;
        }
        ctx.putImageData(im, 0, 0);
        ct.refresh();
        return k;
    }

    /** Choix de la campagne : les deux campagnes générales, puis un livre qui mène aux campagnes de faction. */
    private pickView() {
        const entries: ShelfBook[] = ([1, 2] as CampId[]).map((camp) => {
            const C = CAMPS[camp],
                nb = beatenCount(camp),
                tot = C.foes.length,
                done = isBeaten(C.boss.hero);
            return {
                title: camp === 1 ? L('Crépuscule', 'Twilight') : L('Les Éclats', 'The Shards'),
                img: camp === 1 ? 'couv_camp1' : 'couv_camp2',
                fy: camp === 1 ? 0.15 : 0.35,
                emblems: C.factions.map((f) => `i_embleme_${f}`),
                pct: Math.floor((100 * (nb + (done ? 1 : 0))) / (tot + 1)),
                done,
                go: () => this.scene.restart({ camp }),
            };
        });

        const told = FACTIONS.filter((fi) => storiesOf(fi.id).length);
        const all = storiesProgress(allStories());
        entries.push({
            title: L('Campagnes de faction', 'Faction campaigns'),
            img: ['couv_hist_humains', 'mode_campagne'].find((k) => this.textures.exists(k)) ?? 'mode_campagne',
            fy: 0.4,
            emblems: told.map((fi) => `i_embleme_${fi.id}`),
            pct: Math.floor((100 * all.won) / Math.max(1, all.total)),
            done: all.won === all.total,
            go: () => this.scene.restart({ factionShelf: true }),
        });

        this.shelf(L('Choisis ta campagne', 'Pick your campaign'), entries, () => this.scene.start('modes'));
    }

    /** Campagnes de faction : un livre par peuple (grisé « Bientôt » tant qu'il n'a pas d'histoire). */
    private factionsView() {
        const entries = FACTIONS.map((fi): ShelfBook => {
            const stories = storiesOf(fi.id),
                { won, total } = storiesProgress(stories);
            return {
                title: fi.name,
                img: [`faction_${fi.id}`, 'mode_campagne'].find((k) => this.textures.exists(k)) ?? 'mode_campagne',
                fy: 0.3,
                emblems: [`i_embleme_${fi.id}`],
                pct: total ? Math.floor((100 * won) / total) : 0,
                done: total > 0 && won === total,
                go: () => this.scene.restart({ storyShelf: fi.id }),
                soon: !stories.length,
            };
        });

        this.shelf(L('Campagnes de faction', 'Faction campaigns'), entries, () => this.scene.restart({ pick: true }));
    }

    /** Les histoires d'un peuple : un livre par histoire, qui s'ouvre sur son prologue. */
    private factionStoriesView(f: Faction) {
        const entries = storiesOf(f).map((story): ShelfBook => {
            const { won, total } = storiesProgress([story]);
            return {
                title: story.title,
                img:
                    [`couv_hist_${story.id}`, `hist_${story.id}_intro1`].find((k) => this.textures.exists(k)) ??
                    'mode_campagne',
                fy: 0.4,
                emblems: [`i_embleme_${f}`],
                pct: Math.floor((100 * won) / total),
                done: won === total,
                go: () => this.scene.restart({ stories: true, storyList: true, storyId: story.id }),
            };
        });

        this.shelf(FACTION[f].name, entries, () => this.scene.restart({ factionShelf: true }));
    }

    /**
     * Rangée de livres fermés (en paysage, défilant de gauche à droite ; en portrait, une liste) : couverture, titre
     * gravé, emblèmes et progression. Cliquer un livre le fait venir au centre, puis lance `go`.
     *
     * @param title    Titre de la page.
     * @param entries  Les livres, dans l'ordre.
     * @param back     Bouton ← (page précédente).
     */
    private shelf(title: string, entries: ShelfBook[], back: () => void) {
        cover(this, this.textures.exists('fond_campagne') ? 'fond_campagne' : 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.5).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', back).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        header(this, { title });

        // géométrie : livre_ferme (rapport ~0,73) ; zones de la couverture en fractions de l'image (art/ui/livre_ferme)
        const ASP = (() => {
            if (!this.textures.exists('livre_ferme')) return 0.73;
            const s = this.textures.get('livre_ferme').getSourceImage() as { width: number; height: number };
            return s.width / s.height;
        })();
        const FRAME = { x: 0.22, y: 0.12, w: 0.6, h: 0.325 },
            PLATE = { x: 0.25, y: 0.515, w: 0.53, h: 0.095 },
            FOOT = { x: 0.2, y: 0.665, w: 0.62, h: 0.13 };
        const count = entries.length,
            top = LAND ? 185 : 270,
            GAP = LAND ? 50 : 60,
            M = 130,
            VIS = 4;
        let bw = LAND ? Math.min(620, (W - 2 * M + GAP) / Math.min(count, VIS) - GAP) : Math.min(640, W - 200);
        let bh = bw / ASP;
        if (LAND && bh > H - top - 40) {
            bh = H - top - 40;
            bw = bh * ASP;
        }
        // paysage : comme le choix de faction, la rangée défile sur toute la largeur de l'écran (pas de découpe nette) ;
        // portrait : liste découpée à sa zone (clipView)
        const fullW = LAND ? 60 + count * (bw + GAP) - GAP + 60 : 0,
            x0 = LAND && fullW <= W ? (W - fullW) / 2 + 60 : 60;
        const posX = (i: number) => (LAND ? x0 + bw / 2 + i * (bw + GAP) : (W - 52) / 2);
        const posY = (i: number) => (LAND ? top + (H - top - 20) / 2 : top + 20 + bh / 2 + i * (bh + GAP));
        const sheet = this.add.container(0, 0);
        const view = { x: 0, y: top - 30, w: W - 52, h: H - top + 30 };
        const full = LAND ? fullW : count * (bh + GAP) - GAP + 80;
        const min = Math.min(0, (LAND ? W : view.h) - full);
        if (!LAND) clipView(this, sheet, view);
        const baseX = sheet.x; // clipView déplace le conteneur hors écran : on défile autour de cette origine
        const sc = dragScroll(this, LAND ? 'x' : 'y', min, (v) => {
            if (LAND) sheet.x = baseX + v;
            else sheet.y = v;
        });
        if (LAND && min < 0) {
            // flèches ‹ › : défilent d'un livre (glissement doux) ; grisées au bout de la rangée
            const stepW = bw + GAP,
                anim = { v: 0 };
            const slide = (d: number) => {
                sfx('click');
                anim.v = sc.get();
                const to = Math.max(min, Math.min(0, Math.round((sc.get() - d * stepW) / stepW) * stepW));
                this.tweens.add({
                    targets: anim,
                    v: to,
                    duration: 320,
                    ease: 'Cubic.out',
                    onUpdate: () => sc.set(anim.v),
                });
            };
            const prev = roundButton(this, 76, posY(0), '‹', () => slide(-1)).setDepth(45);
            const next = roundButton(this, W - 76, posY(0), '›', () => slide(1)).setDepth(45);
            const tick = () => {
                prev.setAlpha(sc.get() < -4 ? 1 : 0.3);
                next.setAlpha(sc.get() > min + 4 ? 1 : 0.3);
            };
            this.events.on('update', tick);
            this.events.once('shutdown', () => this.events.off('update', tick));
            tick();
        }
        if (!LAND) scrollBar(this, W - 26 - 6, view.y + 20, view.h - 40, view.h, full, min, sc.get, sc.set, 9);

        // titres gravés : même taille sur tous les livres (celle du plus long)
        const titles: Phaser.GameObjects.Text[] = [],
            progs: Phaser.GameObjects.Text[] = [];
        entries.forEach((e, i) => {
            const x = posX(i),
                y = posY(i),
                rx = (fx: number) => -bw / 2 + fx * bw,
                ry = (fy: number) => -bh / 2 + fy * bh;
            const items: Phaser.GameObjects.GameObject[] = [];
            // l'illustration d'abord (dans le creux du cadre), le livre par-dessus : son cadre doré borde l'image
            // livre grisé (« Bientôt ») : textures grises calculées une fois (voir grey)
            const img = e.soon ? this.grey(e.img) : e.img,
                bookKey = e.soon ? this.grey('livre_ferme', 1000) : 'livre_ferme';
            items.push(
                this.coverIn(
                    img,
                    rx(FRAME.x + FRAME.w / 2),
                    ry(FRAME.y + FRAME.h / 2),
                    FRAME.w * bw + 4,
                    FRAME.h * bh + 4,
                    e.fy,
                ),
            );
            items.push(
                this.textures.exists('livre_ferme')
                    ? this.add.image(0, 0, bookKey).setDisplaySize(bw, bh)
                    : panel(this, 0, 0, bw, bh),
            );
            if (this.textures.exists('livre_ferme')) {
                // le cadre de la texture a un fond sombre opaque : on remet l'image par-dessus, à l'intérieur exact du cadre
                items.push(
                    this.coverIn(
                        img,
                        rx(FRAME.x + FRAME.w / 2),
                        ry(FRAME.y + FRAME.h / 2),
                        FRAME.w * bw,
                        FRAME.h * bh,
                        e.fy,
                    ),
                );
            }
            const t = text(this, rx(PLATE.x + PLATE.w / 2), ry(PLATE.y + PLATE.h / 2), e.title, 44, '#3a2412', {
                strokeThickness: 0,
            });
            fit(t, PLATE.w * bw, PLATE.h * bh, 44, 16);
            items.push(t);
            titles.push(t);
            const es = Math.min(54, (FOOT.w * bw) / Math.max(6, e.emblems.length) - 8),
                ey = ry(FOOT.y) + es / 2 + 4;
            e.emblems.forEach((k, j) => {
                if (this.textures.exists(k)) {
                    const im = this.add.image(
                        rx(FOOT.x + FOOT.w / 2) + (j - (e.emblems.length - 1) / 2) * (es + 8),
                        ey,
                        k,
                    );
                    items.push(im.setScale(es / Math.max(im.width, im.height)));
                }
            });
            const pr = text(
                this,
                rx(FOOT.x + FOOT.w / 2),
                ry(FOOT.y + FOOT.h) - 14,
                e.soon
                    ? L('Bientôt', 'Coming soon')
                    : e.done
                      ? L('Terminée ✓ · 100 %', 'Complete ✓ · 100%')
                      : L(`Progression : ${e.pct} %`, `Progress: ${e.pct}%`),
                32,
                e.done ? '#8dff9a' : '#f0c24b',
            );
            fit(pr, FOOT.w * bw, 44, 32, 14);
            items.push(pr);
            progs.push(pr);
            if (e.soon) {
                // grisé : images ternies, textes éteints ; pas de clic
                items.forEach((g) => {
                    if (g instanceof Phaser.GameObjects.Image && !g.texture.key.endsWith('__gris')) g.setTint(0x555555);
                    else if (g instanceof Phaser.GameObjects.Text) g.setColor('#8a8a8a');
                });
                const c = this.add.container(x, y, items).setSize(bw, bh).setAlpha(0);
                sheet.add(c);
                this.tweens.add({
                    targets: c,
                    alpha: 1,
                    y: { from: y + 40, to: y },
                    duration: 420,
                    delay: 80 + i * 90,
                    ease: 'Cubic.out',
                });
                return;
            }
            const c = this.add
                .container(x, y, items)
                .setSize(bw, bh)
                .setAlpha(0)
                .setInteractive({ useHandCursor: true });
            sheet.add(c);
            this.tweens.add({
                targets: c,
                alpha: 1,
                y: { from: y + 40, to: y },
                duration: 420,
                delay: 80 + i * 90,
                ease: 'Cubic.out',
            });
            // survol : le livre se soulève légèrement
            // (interrompre l'apparition laisserait le livre à demi transparent : on le rend d'abord opaque)
            c.on('pointerover', () => {
                this.tweens.killTweensOf(c);
                c.setAlpha(1);
                this.tweens.add({ targets: c, scale: 1.04, y: y - 14, duration: 120, ease: 'Quad.out' });
            });
            c.on('pointerout', () => {
                this.tweens.killTweensOf(c);
                c.setAlpha(1);
                this.tweens.add({ targets: c, scale: 1, y, duration: 120 });
            });
            // clic : on plonge dans le livre (il vient au centre et grossit) en fondu, puis on l'ouvre
            c.on('pointerup', () => {
                if (sc.moved()) return;
                sfx('page');
                c.disableInteractive();
                this.tweens.killTweensOf(c);
                // le livre passe au premier plan, à sa place à l'écran (en portrait, il sort de la liste découpée, dont la
                // caméra est dessinée par-dessus la principale : on efface cette caméra)
                const m = c.getWorldTransformMatrix(),
                    main = this.cameras.main;
                const cam = this.cameras.cameras.find((k) => k !== main && k.worldView.contains(m.tx, m.ty));
                const px = cam ? m.tx - cam.worldView.x + cam.x / cam.zoom : m.tx,
                    py = cam ? m.ty - cam.worldView.y + cam.y / cam.zoom : m.ty;
                const s0 = m.scaleX;
                if (cam) this.tweens.add({ targets: cam, alpha: 0, duration: 200 });
                sheet.remove(c);
                this.add.existing(c);
                c.setPosition(px, py).setScale(s0).setDepth(100);
                const veil = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0).setDepth(99);
                // le livre reste net : c'est la page autour qui s'éteint (voile + liste), puis on entre dans le livre
                this.tweens.add({ targets: veil, fillAlpha: 1, duration: 420, ease: 'Sine.in' });
                this.tweens.add({
                    targets: c,
                    x: W / 2,
                    y: H / 2 + 20,
                    scale: s0 * ((H * 0.86) / bh),
                    duration: 480,
                    ease: 'Cubic.inOut',
                });
                this.time.delayedCall(560, e.go);
            });
        });
        [titles, progs].forEach((ts) => {
            const fs = Math.min(...ts.map((t) => parseFloat(String(t.style.fontSize))));
            ts.forEach((t) => t.setFontSize(fs));
        });
    }

    // ---------- histoire d'une faction : un LIVRE ouvert, une double page par chapitre ----------
    // page 0 : prologue ; pages 1 à 5 : les chapitres ; dernière page : l'épilogue (blanche tant que l'histoire n'est pas finie).
    // Paysage : livre ouvert (gauche : illustration et récit ; droite : enjeu, récompenses, bouton) ; portrait : une seule page.
    /** Retour de l'éditeur de deck : on rouvre le livre à ce chapitre et son choix de deck. */
    private reopenDeck: number | null = null;

    private storyView() {
        const story = STORIES[this.storyId],
            f = story.faction,
            n = story.chapters.length;
        // pages du livre : prologue, chaque chapitre (suivi, une fois gagné, de « Après la bataille » : la scène de victoire
        // et les dialogues), épilogue
        type Page =
            | { t: 'pro'; part: number }
            | { t: 'ch'; i: number }
            | { t: 'after'; i: number; part: number }
            | { t: 'epi'; part: number };
        const top = LAND ? 175 : 250,
            bottom = H - (LAND ? 30 : 40);
        // chapitre gagné, dans l'ordre : les dialogues d'avant le combat, découpés d'avance en pages (jamais rapetissés),
        // puis une page pour l'illustration et le récit de la victoire
        const dlg = new Map<number, string[]>();
        {
            const { B } = bookLayout(this, top, bottom, true);
            story.chapters.forEach((c, i) => {
                if (storyWon(c.id))
                    dlg.set(
                        i,
                        this.paginate(c.before.map((l) => this.said(f, l)).join('\n\n'), B.w - 20, [
                            B.h - 130,
                            B.h - 30,
                        ]),
                    );
            });
        }
        // prologue et épilogue : une page par paragraphe, chacun avec son illustration (+ une page de clôture)
        const ended = storyWon(story.chapters[n - 1].id);
        const spreads = (lines: Line[]) => Math.ceil((lines.length + 1) / 2);
        const seq: Page[] = [
            ...Array.from({ length: spreads(story.intro) }, (_, part): Page => ({ t: 'pro', part })),
            ...story.chapters.flatMap((c, i): Page[] => {
                const d = dlg.get(i);
                if (!d) return [{ t: 'ch', i }];
                return [
                    { t: 'ch', i },
                    ...Array.from({ length: Math.ceil((d.length + 1) / 2) }, (_, part): Page => ({
                        t: 'after',
                        i,
                        part,
                    })),
                ];
            }),
            ...Array.from({ length: ended ? spreads(story.epilogue) : 1 }, (_, part): Page => ({ t: 'epi', part })),
        ];
        const pages = seq.length,
            pageOf = (i: number) => seq.findIndex((e) => e.t === 'ch' && e.i === i);
        const bgKey = [`couv_hist_${story.id}`, `hist_${story.id}_intro1`, 'fond_menu'].find((k) =>
            this.textures.exists(k),
        )!;
        cover(this, bgKey);
        this.cameras.main.setBackgroundColor('#101018');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.62).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ storyShelf: f })).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        header(this, { title: story.title });
        const seenKey = `crepuscule.histoires.intro.${f}`;
        let seen = false;
        try {
            seen = !!localStorage.getItem(seenKey) || story.chapters.some((c) => storyWon(c.id));
            localStorage.setItem(seenKey, '1');
        } catch {
            /* */
        }
        const next = story.chapters.findIndex((c, i) => storyOpen(story, i) && !storyWon(c.id));
        const back = this.reopenDeck;
        this.reopenDeck = null;
        // retour d'une victoire : la suite du récit de ce chapitre, ou l'épilogue après le dernier
        const after = this.afterChapter;
        this.afterChapter = null;
        // « Après la bataille » est la case n° (nombre de répliques d'avant-combat) de la suite du chapitre :
        // double page = case / 2, page de droite si la case est impaire
        const afterSlot = after === null ? 0 : (dlg.get(after)?.length ?? 0);
        const toEpilogue = after === story.chapters.length - 1 && ended;
        const afterPage =
            after === null
                ? -1
                : toEpilogue
                  ? seq.findIndex((e) => e.t === 'epi')
                  : seq.findIndex((e) => e.t === 'after' && e.i === after && e.part === Math.floor(afterSlot / 2));
        const cur =
            back !== null
                ? pageOf(back)
                : afterPage >= 0
                  ? afterPage
                  : !seen
                    ? 0
                    : ended
                      ? seq.findIndex((e) => e.t === 'epi')
                      : pageOf(Math.max(0, next));
        if (back !== null)
            this.time.delayedCall(250, () => {
                if (!this.popup.length) this.storyDeck(back);
            });

        // --- le livre (src/game/book.ts) : une double page par étape ---
        const build = (k: number, kit: BookKit): [Phaser.GameObjects.GameObject[], Phaser.GameObjects.GameObject[]] => {
            const { A, B, ink, prose, rule, picture, blank, story: tell, INK, INK2, RED } = kit;
            const L0: Phaser.GameObjects.GameObject[] = [],
                R0: Phaser.GameObjects.GameObject[] = [];
            const e = seq[k];
            if (e.t === 'after') {
                this.afterPages(story, e.i, e.part, dlg.get(e.i)!, kit, L0, R0);
                return [L0, R0];
            }
            if (e.t === 'pro' || e.t === 'epi') {
                const pro = e.t === 'pro',
                    lines = pro ? story.intro : story.epilogue;
                if (!pro && !ended) {
                    R0.push(
                        ...blank(
                            B,
                            L('Épilogue · ???', 'Epilogue · ???'),
                            L(
                                'Termine le dernier chapitre pour lire la fin de l’histoire.',
                                'Finish the last chapter to read how the story ends.',
                            ),
                        ),
                    );
                    L0.push(...blank(A, '', ''));
                } else {
                    // page n : le paragraphe n sous son illustration ; la page d'après le dernier paragraphe clôt (titre obtenu, ou l'objectif)
                    const slot = (m: number, r: typeof A, out: Phaser.GameObjects.GameObject[]) => {
                        let y = r.y;
                        if (m === 0) {
                            const tt = ink(
                                r.x + r.w / 2,
                                y + 34,
                                pro ? L('Prologue', 'Prologue') : L('Épilogue', 'Epilogue'),
                                52,
                                '#5a1e0a',
                            );
                            fit(tt, r.w - 10, 64, 52, 20);
                            out.push(tt, rule(r.x + r.w * 0.2, y + 78, r.w * 0.6));
                            y += 100;
                        }
                        if (m < lines.length) {
                            const l = lines[m],
                                key = l.img && this.textures.exists(l.img) ? l.img : null; // jamais l'image d'une autre page en double
                            if (key) {
                                // l'image prend ce que le texte lui laisse (entre 30 et 60 % de la page) : le récit garde toujours sa taille
                                const room = r.y + r.h - y,
                                    probe = prose(0, 0, l.text, storySize(), r.w - 20),
                                    th = probe.displayHeight;
                                probe.destroy();
                                const pic = picture(
                                    key,
                                    { ...r, y },
                                    Math.max(room * 0.3, Math.min(room * 0.6, room - th - 50)),
                                );
                                out.push(...pic.objs);
                                y += pic.h + 24;
                            }
                            out.push(tell(r.x + 10, y, l.text, r.w - 20, r.y + r.h - y - 20));
                        } else if (m === lines.length) {
                            // la couverture de l'histoire, puis son titre et l'objectif (prologue) ou le titre obtenu (épilogue)
                            const cv = this.textures.exists(`couv_hist_${story.id}`)
                                ? picture(`couv_hist_${story.id}`, r, r.h * 0.5)
                                : null;
                            if (cv) out.push(...cv.objs);
                            const cy = cv ? r.y + cv.h + 110 : r.y + r.h * 0.42;
                            const a = ink(
                                r.x + r.w / 2,
                                cy - 40,
                                pro ? story.title : L('Fin', 'The End'),
                                46,
                                '#5a1e0a',
                            );
                            fit(a, r.w - 20, 64, 46, 18);
                            out.push(a, rule(r.x + r.w * 0.2, cy, r.w * 0.6));
                            const b = pro
                                ? tell(r.x + 20, cy + 24, story.pitch, r.w - 40, r.h * 0.3)
                                : ink(
                                      r.x + r.w / 2,
                                      cy + 50,
                                      L(`Titre obtenu : ${story.titleReward}`, `Title earned: ${story.titleReward}`),
                                      30,
                                      '#2e6b2e',
                                  );
                            if (!pro) fit(b as Phaser.GameObjects.Text, r.w - 20, 44, 30, 14);
                            out.push(b);
                        }
                    };
                    slot(2 * e.part, A, L0);
                    slot(2 * e.part + 1, B, R0);
                }
            } else {
                const i = e.i,
                    c = story.chapters[i],
                    open = storyOpen(story, i),
                    won = storyWon(c.id),
                    boss = c.heart !== undefined;
                if (!open) {
                    L0.push(...blank(A, '', ''));
                    R0.push(
                        ...blank(
                            B,
                            L(`Chapitre ${i + 1} · ???`, `Chapter ${i + 1} · ???`),
                            L(
                                'Ces pages sont encore blanches. Termine le chapitre précédent pour lire la suite.',
                                'These pages are still blank. Finish the previous chapter to read on.',
                            ),
                        ),
                    );
                } else {
                    // gauche : l'illustration puis le récit jusqu'ici
                    // l'illustration propre au chapitre (sa scène d'ouverture) ; à défaut, l'ancienne image de scène
                    const own = `hist_${story.id}_ch${i + 1}`,
                        key = this.textures.exists(own)
                            ? own
                            : i < 4
                              ? `hist_${story.id}_scene${i + 1}`
                              : `couv_hist_${story.id}`;
                    // le récit du chapitre : un texte propre à cette page (jamais une redite du prologue ou de la scène déjà vue) ;
                    // sans récit, l'illustration prend la page
                    const recap = (c as { tale?: string }).tale ?? '';
                    const ih = Math.min(A.w / 1.5, A.h);
                    const pic = recap
                        ? picture(key, A, A.h * 0.36)
                        : picture(key, { ...A, y: A.y + (A.h - ih) / 2 }, A.h);
                    L0.push(...pic.objs);
                    const ry = A.y + pic.h + 22;
                    if (recap && A.y + A.h - ry > 120) {
                        // téléphone : l'illustration prend toute la place, pas de récit ; sinon le récit, sans intertitre
                        L0.push(tell(A.x, ry, recap, A.w, A.y + A.h - ry - 6));
                    }
                    // droite : titre, adversaire, objectif, récompenses, bouton
                    let y = B.y;
                    R0.push(ink(B.x + B.w / 2, y + 16, L(`Chapitre ${i + 1}`, `Chapter ${i + 1}`), 26, INK2));
                    const tt = ink(B.x + B.w / 2, y + 60, c.title, 50, '#5a1e0a');
                    fit(tt, B.w - 10, 64, 50, 18);
                    R0.push(tt);
                    y += 100;
                    R0.push(rule(B.x + B.w * 0.1, y, B.w * 0.8));
                    // affiche de combat : l'adversaire en grand au centre, son nom, puis l'objectif en citation
                    y += LAND ? 14 : 26;
                    const ps = LAND ? 96 : 176,
                        cx = B.x + B.w / 2;
                    R0.push(
                        this.add
                            .image(
                                cx,
                                y + ps / 2,
                                this.textures.exists(`avatar_${c.foe}`) ? `avatar_${c.foe}` : `heros_${c.foe}`,
                            )
                            .setDisplaySize(ps, ps),
                    );
                    y += ps + (LAND ? 6 : 12);
                    const nm = ink(cx, y, HERO_BY_ID[c.foe].name, LAND ? 32 : 42).setOrigin(0.5, 0);
                    fit(nm, B.w - 20, LAND ? 40 : 52, LAND ? 32 : 42, 16);
                    R0.push(nm);
                    y += nm.displayHeight + 2;
                    // rôle sous le nom : « Adversaire », ou « Boss final » et ses bonus (Cœur, Lueur max)
                    const role = boss
                        ? L(
                              `Boss final · ❤ Cœur ${c.heart}${c.mana ? ` · ✦ Lueur max +${c.mana}` : ''}`,
                              `Final boss · ❤ Heart ${c.heart}${c.mana ? ` · ✦ Max Glimmer +${c.mana}` : ''}`,
                          )
                        : L('Adversaire', 'Opponent');
                    const rl = ink(cx, y, role, LAND ? 20 : 24, boss ? RED : INK2).setOrigin(0.5, 0);
                    fit(rl, B.w - 20, 32, LAND ? 20 : 24, 12);
                    R0.push(rl);
                    y += rl.displayHeight + (LAND ? 8 : 18);
                    const goal = prose(B.x + 20, y, `« ${c.pitch} »`, LAND ? 24 : 28, B.w - 40, true);
                    goal.setAlign('center').setColor(INK2);
                    fit(goal, B.w - 40, LAND ? 64 : 110, LAND ? 24 : 28, 13);
                    goal.setX(cx - goal.displayWidth / 2);
                    R0.push(goal);
                    y += goal.displayHeight + (LAND ? 10 : 22);
                    // récompenses : icônes en ligne
                    const rewards: { key: string; label: string }[] = [];
                    if (c.reward.gems)
                        rewards.push({
                            key: 'gemme_verte',
                            label: L(`${c.reward.gems} gemmes`, `${c.reward.gems} gems`),
                        });
                    if (c.reward.pack) rewards.push({ key: `pack_${f}`, label: L('Pack', 'Pack') });
                    if (c.reward.card)
                        rewards.push({ key: c.reward.card, label: L('Carte exclusive', 'Exclusive card') });
                    rewards.push({ key: c.trophy, label: L('Trophée', 'Trophy') });
                    if (c.reward.title)
                        rewards.push({ key: 'i_chronique', label: L('Titre et héros', 'Title and hero') });
                    // le butin sous un filet pointillé (pas d'intertitre)
                    {
                        const dash = this.add.graphics().lineStyle(2, 0x7a5634, 0.45);
                        for (let dx = 0; dx < B.w * 0.8; dx += 16)
                            dash.lineBetween(B.x + B.w * 0.1 + dx, y, B.x + B.w * 0.1 + dx + 8, y);
                        R0.push(dash);
                    }
                    // grandes icônes dans la place libre entre le titre « Récompenses » et les boutons du bas ;
                    // à partir de 4 récompenses, deux lignes (2 + 2, ou 3 + 2) si les icônes y sont plus grandes
                    // (téléphone : la page est haute) ; sinon une seule ligne (paysage : la page est basse)
                    // paysage : page basse, on serre le titre, les libellés et le bouton pour garder de grandes icônes
                    const rTop = y + (LAND ? 12 : 24),
                        roomH = B.y + B.h - 46 - (LAND ? 46 : 56) - rTop, // jusqu'au-dessus du bouton du bas (86 de haut)
                        LBL = LAND ? 34 : 50, // place du libellé sous chaque icône
                        LFS = LAND ? 22 : 26; // taille du libellé
                    const layout = (rows: number) => {
                        const perRow = Math.ceil(rewards.length / rows),
                            rw = Math.min(260, B.w / perRow);
                        return { rows, perRow, rw, IS: Math.min(150, roomH / rows - LBL, rw - 24) };
                    };
                    const one = layout(1),
                        two = layout(2);
                    const { rows, perRow, rw } = rewards.length >= 4 && two.IS > one.IS ? two : one,
                        IS = Math.max(40, (rows === 2 ? two : one).IS);
                    rewards.forEach((r, m) => {
                        const line = Math.floor(m / perRow),
                            inLine = line === rows - 1 ? rewards.length - perRow * line : perRow,
                            col = m - line * perRow,
                            x = B.x + B.w / 2 - ((inLine - 1) * rw) / 2 + col * rw,
                            riy = rTop + line * (IS + LBL) + IS / 2;
                        // chapitre déjà gagné : récompenses obtenues, grisées
                        if (this.textures.exists(r.key)) {
                            const im = this.add.image(x, riy, r.key);
                            // la gemme est une forme pleine : à taille égale elle paraît plus grosse que les autres
                            const k = r.key === 'gemme_verte' ? 0.7 : 1;
                            R0.push(im.setScale((IS * k) / Math.max(im.width, im.height)));
                            if (won) greyed(im);
                        }
                        const lb = ink(x, riy + IS / 2 + LBL / 2 - 4, r.label, LFS, won ? '#9a9080' : INK);
                        fit(lb, rw - 8, LBL - 6, LFS, 12);
                        R0.push(lb);
                    });
                    // en bas : jouer, ou le tampon « Vaincu » et rejouer
                    const bY = B.y + B.h - 46;
                    if (won) {
                        // tampon encreur (sans texte) ; à défaut, l'ancienne mention
                        if (this.textures.exists('tampon_vaincu')) {
                            const st = this.add.image(B.x + B.w * 0.22, bY + 4, 'tampon_vaincu').setAngle(-8);
                            st.setScale(Math.min(96, B.w * 0.26) / Math.max(st.width, st.height));
                            R0.push(st);
                        } else
                            R0.push(
                                ink(B.x + B.w * 0.26, bY - 4, L('✓ Vaincu', '✓ Defeated'), 40, '#2e6b2e').setAngle(-8),
                            );
                        R0.push(
                            button(
                                this,
                                B.x + B.w * 0.7,
                                bY,
                                Math.min(300, B.w * 0.5),
                                L('Rejouer', 'Replay'),
                                () => {
                                    if (!this.popup.length) this.storyHero(i);
                                },
                                false,
                                80,
                            ),
                        );
                    } else
                        R0.push(
                            button(
                                this,
                                B.x + B.w / 2,
                                bY,
                                Math.min(480, B.w - 30),
                                L('Jouer ce chapitre', 'Play this chapter'),
                                () => {
                                    if (!this.popup.length) this.storyHero(i);
                                },
                                true,
                                86,
                            ),
                        );
                }
            }
            return [L0, R0];
        };

        // --- la voix du conteur (src/game/narration.ts) : les passages narrés de la page affichée ---
        /** Passage narré de la page n (0 : gauche, 1 : droite) de la double page e ; les répliques restent muettes. */
        const voiced = (e: Page, n: number): string | undefined => {
            const c = e.t === 'ch' || e.t === 'after' ? story.chapters[e.i] : null;
            if (e.t === 'pro') return story.intro[2 * e.part + n]?.text;
            if (e.t === 'epi') return ended ? story.epilogue[2 * e.part + n]?.text : undefined;
            if (e.t === 'ch') return n === 0 && storyOpen(story, e.i) ? c!.tale : undefined;
            return 2 * e.part + n === dlg.get(e.i)!.length ? c!.scene?.text : undefined;
        };
        const voice = (k: number, side: 'both' | 'left' | 'right') => {
            const sides = side === 'both' ? [0, 1] : [side === 'left' ? 0 : 1];
            narrate(
                this,
                sides.map((n) => voiced(seq[k], n)).filter((t): t is string => !!t),
            );
        };

        const bk = openBook(this, {
            top,
            bottom,
            pages,
            start: cur,
            onShow: voice,
            voice: true,
            startRight: cur === afterPage && !toEpilogue && afterSlot % 2 === 1,
            build,
            blankRight: (k) => {
                const e = seq[k];
                return e.t === 'after'
                    ? 2 * e.part + 1 > dlg.get(e.i)!.length
                    : e.t === 'pro'
                      ? 2 * e.part + 1 > story.intro.length
                      : e.t === 'epi' && ended && 2 * e.part + 1 > story.epilogue.length;
            },
            canGo: (k, at) => {
                const e = seq[k];
                return e.t !== 'ch' || storyOpen(story, e.i) || k <= at + 1;
            },
            tabs: {
                label: (k) => {
                    const e = seq[k];
                    return e.t === 'pro' || e.t === 'epi'
                        ? e.part
                            ? null
                            : e.t === 'pro'
                              ? 'P'
                              : 'É'
                        : e.t === 'after'
                          ? e.part === Math.floor(dlg.get(e.i)!.length / 2)
                              ? '✦'
                              : null
                          : String(e.i + 1);
                },
                locked: (k) => {
                    const e = seq[k];
                    return e.t === 'epi' ? !ended : e.t === 'ch' ? !storyOpen(story, e.i) : false;
                },
            },
            where: (k) => {
                const e = seq[k];
                return e.t === 'pro'
                    ? L('Prologue', 'Prologue')
                    : e.t === 'epi'
                      ? L('Épilogue', 'Epilogue')
                      : e.t === 'after'
                        ? L(`Chapitre ${e.i + 1} · le récit`, `Chapter ${e.i + 1} · the tale`)
                        : L(`Chapitre ${e.i + 1} / ${n}`, `Chapter ${e.i + 1} / ${n}`);
            },
            blocked: () => this.popup.length > 0,
            coverIn: (key, x, y, w, h) => this.coverIn(key, x, y, w, h),
        });
        this.storyButton(() => bk.turnTo(0)); // la chronique ramène au prologue
    }

    /** Réplique telle qu'écrite dans le livre ; le héros générique de l'histoire humaine prend le nom du héros joué. */
    private said(f: Faction, l: Line) {
        if (l.who === NARRATOR) return l.text;
        const who =
            (l.who === 'h_brandon' && f === 'humains'
                ? HERO_BY_ID[state.hero]?.name
                : (HERO_BY_ID[l.who]?.name ?? CARD_BY_ID[l.who]?.name)) ?? '';
        return `${who} : « ${l.text} »`;
    }

    /** Découpe un récit en pages de hauteur hs[0], puis hs[1]… (la dernière se répète), à la taille des récits du livre. */
    private paginate(str: string, w: number, hs: number[]) {
        const t = this.add
            .text(0, 0, 'Ag', {
                fontFamily: FONT_BODY,
                fontSize: `${storySize()}px`,
                fontStyle: 'italic 700',
                wordWrap: { width: w },
                lineSpacing: 5,
            })
            .setVisible(false);
        const h1 = t.displayHeight;
        t.setText('Ag\nAg\nAg');
        const lh = (t.displayHeight - h1) / 2; // pas d'une ligne à l'autre
        const lines = t.getWrappedText(str) as string[];
        t.destroy();
        const cap = (n: number) => Math.max(1, Math.floor((hs[Math.min(n, hs.length - 1)] - h1) / lh) + 1);
        const pg: string[][] = [];
        let cur: string[] = [];
        for (const ln of lines) {
            if (cur.length >= cap(pg.length)) {
                pg.push(cur);
                cur = [];
            }
            if (!cur.length && !ln.trim()) continue; // pas de ligne vide en haut de page
            cur.push(ln);
        }
        if (cur.length) pg.push(cur);
        // une fin de réplique seule en haut de la dernière page : on y reporte la réplique entière
        const last = pg[pg.length - 1],
            prev = pg[pg.length - 2];
        if (prev && last.length <= 3) {
            const cut = prev.map((l) => l.trim()).lastIndexOf('');
            if (cut > 0) {
                const moved = prev.splice(cut);
                pg[pg.length - 1] = [...moved.slice(1), ...last];
            }
        }
        const out = pg.map((p) => p.join('\n'));
        return out.length ? out : [''];
    }

    /** Pages qui suivent un chapitre gagné, page après page (gauche puis droite) : les dialogues d'avant le combat, puis
     *  l'illustration, les derniers mots de l'adversaire et le récit de la victoire. */
    private afterPages(
        story: FactionStory,
        i: number,
        part: number,
        dlg: string[],
        kit: BookKit,
        L0: Phaser.GameObjects.GameObject[],
        R0: Phaser.GameObjects.GameObject[],
    ) {
        const { A, B, ink, prose, rule, picture, story: tell, INK2 } = kit,
            f = story.faction,
            c = story.chapters[i];
        const slot = (n: number, r: typeof A, out: Phaser.GameObjects.GameObject[]) => {
            if (n === 0) {
                out.push(ink(r.x + r.w / 2, r.y + 16, L(`Chapitre ${i + 1}`, `Chapter ${i + 1}`), 26, INK2));
                // le vrai titre du chapitre (pas d'intertitre « Avant le combat »)
                const tt = ink(r.x + r.w / 2, r.y + 60, c.title, 46, '#5a1e0a');
                fit(tt, r.w - 10, 60, 46, 18);
                out.push(tt);
                out.push(rule(r.x + r.w * 0.1, r.y + 100, r.w * 0.8));
                out.push(prose(r.x + 10, r.y + 122, dlg[0], storySize(), r.w - 20));
            } else if (n < dlg.length) out.push(prose(r.x + 10, r.y + 20, dlg[n], storySize(), r.w - 20));
            else if (n === dlg.length) {
                // l'illustration de la victoire ; sans scène propre (dernier chapitre), pas d'image : jamais celle du chapitre en double
                const scene = c.scene,
                    key = [scene?.img, `hist_${story.id}_scene${i + 1}`].find((k) => k && this.textures.exists(k));
                // l'image prend ce que le texte lui laisse (entre 25 et 45 % de la page) : le récit garde toujours sa taille
                const txt = [this.said(f, c.win), ...(scene ? [scene.text] : [])].join('\n\n');
                const probe = prose(0, 0, txt, storySize(), r.w),
                    th = probe.displayHeight;
                probe.destroy();
                const ph = key ? picture(key, r, Math.max(r.h * 0.25, Math.min(r.h * 0.45, r.h - th - 110))) : null;
                if (ph) out.push(...ph.objs);
                // la suite du récit, directement sous l'image (pas d'intertitre « Après la bataille »)
                const ly = r.y + (ph ? ph.h + 22 : 10);
                out.push(tell(r.x, ly, txt, r.w, r.y + r.h - ly - 6));
            }
        };
        slot(2 * part, A, L0);
        slot(2 * part + 1, B, R0);
    }

    /** Filet discret autour d'une image posée dans une fenêtre (pas de cadre de bois dans le cadre de la fenêtre). */
    private edge(x: number, y: number, w: number, h: number) {
        return this.add.rectangle(x, y, w, h).setStrokeStyle(3, 0xb9a98a, 0.55);
    }
    private storyHero(i: number) {
        const story = STORIES[this.storyId],
            f = story.faction,
            chapter = story.chapters[i];
        const m = modal(this, {
            w: LAND ? 1740 : 1040,
            h: LAND ? 960 : 1500,
            title: L('1 / 2 · Choisir le héros', '1 / 2 · Choose a hero'),
            subtitle: chapter.title,
            onClose: () => {
                carousel.destroy();
                this.popup = [];
            },
        });
        this.popup = m.objs;
        const inset = LAND ? 76 : 72;
        const view = { x: m.body.x + inset, y: m.body.y, w: m.body.w - 2 * inset, h: m.body.h };
        const carousel = heroCarousel(
            this,
            view,
            PLAYABLE_HEROES_OF(f).filter((h) => storyHeroAllowed(story, h.id)),
            (hero) => {
                if (m.closed) return;
                state.faction = f;
                pickHero(hero.id);
                m.close(true);
                this.storyDeck(i);
            },
            (hero) => isStoryOpponent(story, hero.id),
        );
        carousel.arrows.forEach((arrow) => m.track(arrow.setDepth(m.depth + 4)));
    }

    private storyDeck(i: number) {
        const story = STORIES[this.storyId],
            f = story.faction,
            chapter = story.chapters[i],
            hero = HERO_BY_ID[state.hero];
        if (!hero || !heroUnlocked(hero) || !storyHeroFits(story, hero)) {
            this.storyHero(i);
            return;
        }
        const book = loadBook(f);
        const valid = book.list.map((d, n) => ({ d, n })).filter(({ d }) => deckPlayable(f, d.cards));
        const prepareBattle = () => {
            state.mode = 'campagne';
            state.campaign = '';
            state.duel = null;
        };
        const m = modal(this, {
            w: 1030,
            h: LAND ? 880 : 1130,
            title: L('2 / 2 · Choisir le deck', '2 / 2 · Choose a deck'),
            subtitle: chapter.title,
            headerH: 96,
            onClose: () => {
                this.popup = [];
            },
            buttons: [
                {
                    label: L('Changer de héros', 'Change hero'),
                    w: 290,
                    fn: () => {
                        if (!m.closed) {
                            m.close(true);
                            this.storyHero(i);
                        }
                    },
                },
                {
                    label: L('Éditeur de deck', 'Deck editor'),
                    w: 300,
                    fn: () => {
                        if (m.closed) return;
                        selectDeck(book.cur);
                        prepareBattle();
                        state.storyReturn = { faction: f, story: story.id, chapter: i };
                        m.close(true);
                        this.scene.start('deck');
                    },
                },
            ],
        });
        this.popup = m.objs;
        const name = ribbonTitle(this, W / 2 + 44, m.headY + 45, hero.name, Math.min(480, m.body.w - 180), 35).setDepth(
            m.depth + 4,
        );
        const avatarX = name.x - name.width / 2 - 42;
        const avatarY = name.y;
        m.track(name);
        const avatar = this.textures.exists(`avatar_${hero.id}`) ? `avatar_${hero.id}` : `heros_${hero.id}`;
        m.track(
            this.add
                .image(avatarX, avatarY, avatar)
                .setDisplaySize(78, 78)
                .setDepth(m.depth + 4),
        );
        if (!valid.length) {
            const msg = text(
                this,
                W / 2,
                m.body.y + m.body.h / 2,
                L(
                    'Aucun deck valide de 30 cartes. Crée ou complète un deck dans l’éditeur.',
                    'No valid 30-card deck. Create or complete one in the editor.',
                ),
                34,
                '#e8dcc0',
                { align: 'center', wordWrap: { width: m.body.w - 100 } },
            );
            fit(msg, m.body.w - 100, m.body.h - 50, 34, 18);
            m.add(msg);
            return;
        }
        const cols = valid.length > 4 ? 2 : 1,
            rows = Math.ceil(valid.length / cols);
        const w = Math.min(680, m.body.w / cols - 32),
            rowH = Math.min(105, m.body.h / rows);
        valid.forEach(({ d, n }, j) => {
            const count = Math.min(cols, valid.length - Math.floor(j / cols) * cols);
            const x = W / 2 + ((j % cols) - (count - 1) / 2) * (w + 24);
            const y = m.body.y + m.body.h / 2 + (Math.floor(j / cols) - (rows - 1) / 2) * rowH;
            m.add(
                button(
                    this,
                    x,
                    y,
                    w,
                    d.name,
                    () => {
                        if (m.closed) return;
                        selectDeck(n);
                        prepareBattle();
                        m.close(true);
                        this.scene.start('play', { campaign: chapter.id });
                    },
                    true,
                    Math.min(85, rowH - 12),
                ),
            );
        });
    }

    /** Narration d'une campagne : le même livre que les histoires de faction (src/game/book.ts), posé sur un voile ;
     *  une double page par étape (l'illustration à gauche, le récit à droite), « Commencer » à la dernière, ✕ pour passer. */
    private intro(done?: () => void, factionStory = false) {
        const story = STORIES[this.storyId];
        const INTRO = factionStory
            ? story.intro.map((l, i) => ({
                  title: L(`Prologue · ${i + 1}`, `Prologue · ${i + 1}`),
                  img: l.img!,
                  text: l.text,
              }))
            : introOf(this.camp ?? 1);
        const D = 70,
            last = INTRO.length - 1;
        const veil = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.86)
            .setDepth(D - 2)
            .setInteractive();
        let closing = false;
        const close = () => {
            if (closing) return;
            closing = true;
            const all = [veil, x, ...bk.objects()];
            this.tweens.add({
                targets: all,
                alpha: 0,
                duration: 220,
                onComplete: () => {
                    bk.destroy();
                    veil.destroy();
                    x.destroy();
                    if (this.popup === pop) this.popup = [];
                    done?.();
                },
            });
        };
        const bk = openBook(this, {
            top: LAND ? 150 : 200,
            bottom: H - (LAND ? 30 : 40),
            depth: D,
            pages: INTRO.length,
            start: 0,
            build: (k, { A, B, ink, prose, rule, picture, story, INK2 }) => {
                const pg = INTRO[k],
                    img = this.textures.exists(pg.img) ? pg.img : 'fond_campagne';
                // gauche : l'illustration, centrée dans la page (téléphone : en haut, toute la largeur)
                const ih = Math.min(A.w / 1.5, A.h);
                const L0 = picture(img, { ...A, y: A.y + (A.h - ih) / 2 }, A.h).objs;
                // droite : le titre de l'étape, puis le récit
                const R0: Phaser.GameObjects.GameObject[] = [];
                const tt = ink(B.x + B.w / 2, B.y + (LAND ? 34 : 26), pg.title, LAND ? 48 : 40, '#5a1e0a');
                fit(tt, B.w - 10, 64, LAND ? 48 : 40, 18);
                R0.push(tt);
                R0.push(rule(B.x + B.w * 0.2, B.y + (LAND ? 78 : 62), B.w * 0.6));
                const ty = B.y + (LAND ? 104 : 84),
                    bot = B.y + B.h - (k === last ? 110 : 20);
                R0.push(story(B.x + 10, ty, pg.text, B.w - 20, bot - ty));
                if (k === last)
                    R0.push(
                        button(
                            this,
                            B.x + B.w / 2,
                            B.y + B.h - 50,
                            Math.min(440, B.w - 40),
                            L('Commencer ▸', 'Begin ▸'),
                            close,
                            true,
                            84,
                        ),
                    );
                else if (LAND) {
                    const hint = prose(B.x + 10, B.y + B.h - 30, `${k + 1} / ${INTRO.length}`, 24, B.w - 20)
                        .setAlign('center')
                        .setColor(INK2);
                    R0.push(hint);
                }
                return [L0, R0];
            },
            where: (k) => `${k + 1} / ${INTRO.length}`,
            coverIn: (key, cx, cy, w, h) => this.coverIn(key, cx, cy, w, h),
        });
        // ✕ : passer l'histoire (au coin du livre)
        const r = bk.rect;
        const x = roundButton(
            this,
            Math.min(W - 60, r.x + r.w / 2 - 10),
            Math.max(60, r.y - r.h / 2 + 10),
            '✕',
            close,
        ).setDepth(D + 45);
        const pop = [veil];
        this.popup = pop;
        [veil, x, ...bk.objects()].forEach((g) => {
            const t = g as unknown as Phaser.GameObjects.Components.Alpha;
            const a = t.alpha;
            t.setAlpha(0);
            this.tweens.add({ targets: g, alpha: a, duration: 260 });
        });
    }

    /** Image `key` recadrée pour remplir exactement w × h (centrée en x, y). */
    /** Image recadrée pour remplir w×h ; fy : point d'ancrage vertical du recadrage (0 = haut, 0,5 = centre). */
    private coverIn(key: string, x: number, y: number, w: number, h: number, fy = 0.5) {
        return coverIn(this, key, x, y, w, h, fy);
    }

    /** Case d'un royaume : aperçu de sa carte, nom, ses 3 héros (vaincu / ouvert / verrouillé) et la progression. */
    private kingdom(f: Faction, x: number, y: number, w: number, h: number) {
        const fa = FACTION[f],
            foes = CAMPS[this.camp ?? 1].foes.filter((o) => o.faction === f),
            done = foes.filter((o) => isBeaten(o.hero)).length;
        const K = 1.4,
            bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
        const items: Phaser.GameObjects.GameObject[] = [bg];
        // l'aperçu reste à l'intérieur du cadre (bordure métallique et rivets des coins ≈ 38 px)
        const IN = 38,
            iw = w - 2 * IN;
        const mh = h * (LAND ? 0.5 : 0.52) - IN + 16,
            my = -h / 2 + IN + mh / 2;
        const key = this.textures.exists(`${mapKey(f)}_l`)
            ? `${mapKey(f)}_l`
            : this.textures.exists(mapKey(f))
              ? mapKey(f)
              : `faction_${f}`;
        if (this.textures.exists(key)) items.push(this.coverIn(key, 0, my, iw, mh));
        // bandeau du nom, en bas de l'aperçu
        const band = this.add.rectangle(0, my + mh / 2 - 34, iw, 68, 0x07080d, 0.72);
        const name = this.add
            .text(0, band.y, fa.name, {
                fontFamily: `"${fa.font}", ${FONT}`,
                fontStyle: 'bold',
                fontSize: LAND ? '46px' : '48px',
                color: fa.color,
                stroke: '#000',
                strokeThickness: 7,
            })
            .setOrigin(0.5);
        fit(name, w - 80, 62, LAND ? 46 : 48, 20);
        items.push(band, name);
        // les 3 héros en médaillons, sous l'aperçu
        // sous l'aperçu, au-dessus du bois du bas (≈ 56 px une fois le cadre réduit) : médaillons puis la ligne de progression
        const FB = 50,
            top0 = my + mh / 2 + 6,
            progY = h / 2 - FB - 12,
            zone = progY - 18 - top0;
        const as = Math.min((w - 60) / 3.4, zone * 0.96),
            ay = top0 + zone / 2;
        foes.forEach((o, i) => {
            const ax = ((i - 1) * (w - 60)) / 3;
            const open = isUnlocked(o.hero),
                beaten = isBeaten(o.hero);
            const av = this.add
                .image(ax, ay, this.textures.exists(`avatar_${o.hero}`) ? `avatar_${o.hero}` : `heros_${o.hero}`)
                .setDisplaySize(as, as);
            if (!open) av.setTint(0x4a4a58);
            items.push(av);
            if (beaten)
                items.push(
                    this.add
                        .image(ax + as * 0.32, ay + as * 0.28, 'i_vaincu')
                        .setDisplaySize(as * 0.52, as * 0.52)
                        .setAngle(-12),
                );
            else if (!open) items.push(this.add.image(ax, ay, 'i_verrou').setDisplaySize(as * 0.5, as * 0.5));
        });
        const prog = text(
            this,
            0,
            progY,
            done === 3
                ? L('Royaume libéré ✓', 'Kingdom freed ✓')
                : L(`${done}/3 héros libérés`, `${done}/3 heroes freed`),
            LAND ? 26 : 30,
            done === 3 ? '#8dff9a' : '#e8dcc0',
        );
        fit(prog, w - 2 * FB, 32, LAND ? 26 : 30, 14);
        items.push(prog);
        const c = this.add.container(x, y, items).setSize(w, h).setInteractive({ useHandCursor: true });
        c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.03, duration: 100 }));
        c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
        c.on('pointerup', () => {
            if (this.moved() || this.popup.length) return;
            sfx('click');
            this.cameras.main.fadeOut(200, 5, 6, 10);
            this.time.delayedCall(210, () => this.scene.restart({ camp: this.camp ?? 1, faction: f }));
        });
        return c;
    }

    /** Carte d'un royaume en plein écran : les 3 repaires reliés par un chemin pointillé. */
    private mapView(f: Faction) {
        const camp = this.camp ?? 1,
            fa = FACTION[f],
            foes = CAMPS[camp].foes.filter((o) => o.faction === f);
        const has = this.textures.exists(mapKey(f)) || this.textures.exists(`${mapKey(f)}_l`);
        const img = cover(this, has ? mapKey(f) : 'fond_campagne');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, has ? 0.12 : 0.5).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ camp })).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        const done = foes.filter((o) => isBeaten(o.hero)).length;
        header(this, { title: L(`${fa.name} · ${done}/3`, `${fa.name} · ${done}/3`) });
        // position d'un repaire à l'écran (l'image est recadrée pour couvrir l'écran), gardée hors de l'en-tête et des bords
        const ps = LAND ? 170 : 220,
            ph = LAND ? 104 : 124;
        const at = (i: number) => {
            const [fx, fy] = SPOTS[f][LAND ? 0 : 1][i];
            const x = img.x + (fx - 0.5) * img.displayWidth,
                y = img.y + (fy - 0.5) * img.displayHeight + ps * 0.12;
            return {
                x: Phaser.Math.Clamp(x, LAND ? 190 : 200, W - (LAND ? 190 : 200)),
                y: Phaser.Math.Clamp(y, (LAND ? 128 : 196) + ps / 2 + 10, H - 20 - ph - ps / 2),
            };
        };
        const pts = foes.map((_, i) => at(i));
        // héros suivant à battre : anneau qui pulse
        const next = foes.find((o) => isUnlocked(o.hero) && !isBeaten(o.hero));
        foes.forEach((o, i) => this.lair(o, pts[i].x, pts[i].y, o === next, ps, ph).setDepth(2));
        // parchemin : rejouer l'histoire du royaume (arrivée, puis chaque héros déjà libéré : contexte et indice)
        // parchemin : rejouer toute l'histoire du royaume (arrivée, puis pour chaque héros libéré : sa scène et son chapitre)
        this.storyButton(() =>
            this.tell([
                ...KINGDOM[f],
                ...foes
                    .filter((o) => isBeaten(o.hero))
                    .flatMap((o) => [...contextLines(o.hero), ...chapterLines(o.hero)]),
            ]),
        );
        // à l'arrivée : l'histoire du royaume (1re visite), puis la suite pour chaque héros libéré depuis la dernière visite
        const story = wasSeen(`k_${f}`, camp) ? [] : [...KINGDOM[f]];
        markSeen(`k_${f}`, camp);
        for (const hero of pendingChapters(f)) {
            // anciennes parties : le réveil et l'indice ont déjà été racontés en fin de combat
            story.push(...chapterLines(hero, !wasSeen(`clue_${hero}`, camp)));
            markSeen(`chap_${hero}`, camp);
        }
        if (story.length) this.tell(story, 450);
    }

    /** Parchemin dans l'en-tête, à droite du retour : revoir les récits déjà racontés. */
    private storyButton(play: () => void) {
        if (!this.textures.exists('i_parchemin')) return;
        const rd = this.add
            .image(LAND ? 210 : 200, HEAD_Y, 'i_parchemin')
            .setDisplaySize(96, 96)
            .setDepth(45)
            .setInteractive({ useHandCursor: true });
        rd.on('pointerover', () => rd.setDisplaySize(106, 106));
        rd.on('pointerout', () => rd.setDisplaySize(96, 96));
        rd.on('pointerup', () => {
            if (this.popup.length) return;
            sfx('click');
            play();
        });
    }

    /** Repaire d'un héros sur la carte : médaillon, plaque du nom, étoiles, état. */
    private lair(foe: Foe, x: number, y: number, isNext: boolean, ps: number, ph: number) {
        const hero = HERO_BY_ID[foe.hero],
            open = isUnlocked(foe.hero),
            beaten = isBeaten(foe.hero),
            rewarded = isRewarded(foe.hero);
        const items: Phaser.GameObjects.GameObject[] = [];
        const shadow = this.add.ellipse(0, ps * 0.5, ps * 0.9, ps * 0.22, 0x000000, 0.45);
        items.push(shadow);
        if (isNext) {
            const ring = this.add
                .image(0, 0, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(ps * 1.7, ps * 1.7)
                .setAlpha(0.8);
            this.tweens.add({
                targets: ring,
                alpha: 0.35,
                scale: ring.scaleX * 1.12,
                duration: 900,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
            items.push(ring);
        }
        const por = this.add
            .image(0, 0, this.textures.exists(`avatar_${foe.hero}`) ? `avatar_${foe.hero}` : `heros_${foe.hero}`)
            .setDisplaySize(ps, ps);
        if (!open) por.setTint(0x55556a);
        items.push(por);
        // plaque sombre sous le médaillon : nom, étoiles, difficulté
        const pw = LAND ? 300 : 360,
            py = ps / 2 + ph / 2 - 6;
        const plate = this.add.rectangle(0, py, pw, ph, 0x0b0d14, 0.82).setStrokeStyle(3, 0xb98a4a);
        const nm = text(this, 0, py - ph / 2 + (LAND ? 28 : 32), hero.name, LAND ? 30 : 36, FACTION[foe.faction].color);
        fit(nm, pw - 24, 44, LAND ? 32 : 36, 14);
        const starImg = this.textures.exists('i_etoile');
        const lv = text(
            this,
            starImg ? 40 : 0,
            py + ph / 2 - (LAND ? 28 : 32),
            beaten
                ? L('Libre ✦', 'Freed ✦')
                : starImg
                  ? LEVEL_NAME[foe.level]
                  : `${'★'.repeat(foe.level + 1)} ${LEVEL_NAME[foe.level]}`,
            LAND ? 24 : 28,
            beaten ? '#f0c24b' : ['#d8cfbd', '#ffb36b', '#ff7a6b'][foe.level],
        );
        fit(lv, pw / 2, 34, LAND ? 24 : 28, 12);
        items.push(plate, nm, lv);
        if (starImg)
            items.push(
                ...this.stars(foe.level + 1, -pw / 2 + 30 + (foe.level + 1) * (LAND ? 15 : 17), lv.y, LAND ? 36 : 40),
            );
        if (!open) items.push(this.add.image(0, 0, 'i_verrou').setDisplaySize(ps * 0.48, ps * 0.48));
        else if (beaten)
            items.push(
                this.add
                    .image(ps * 0.36, ps * 0.24, 'i_vaincu')
                    .setDisplaySize(ps * 0.46, ps * 0.46)
                    .setAngle(-12),
            );
        if (open && !rewarded) {
            const chest = this.add.image(-ps * 0.42, ps * 0.26, 'i_recompense').setDisplaySize(ps * 0.38, ps * 0.38);
            this.tweens.add({
                targets: chest,
                angle: { from: -6, to: 6 },
                duration: 700,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
            items.push(chest);
        }
        const c = this.add.container(x, y, items);
        if (!open) {
            c.setAlpha(0.85);
            return c;
        }
        // zones touchables : le médaillon et la plaque
        for (const o of [por, plate]) {
            o.setInteractive({ useHandCursor: true });
            o.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.06, duration: 100 }));
            o.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
            o.on('pointerup', () => {
                if (!this.popup.length) this.sheetOf(foe);
            });
        }
        return c;
    }

    /** Raconte une suite de répliques (la feuille est bloquée pendant le récit). */
    private tell(lines: Line[], delay = 0) {
        this.popup = [this.add.zone(0, 0, 1, 1)];
        this.time.delayedCall(delay, () =>
            dialogue(
                this,
                lines,
                () => {
                    this.popup.forEach((o) => o.destroy());
                    this.popup = [];
                },
                60,
            ),
        );
    }

    /** Étoiles de difficulté (images), centrées en (x, y). */
    private stars(n: number, x: number, y: number, size: number) {
        return Array.from({ length: n }, (_, i) =>
            this.add.image(x + (i - (n - 1) / 2) * size * 0.8, y, 'i_etoile').setDisplaySize(size, size),
        );
    }

    /** Case du boss final : grand portrait sous un halo violet (argenté pour le Reflet), « Combat final ». */
    private bossCell(x: number, y: number, w: number, h: number) {
        const camp = this.camp ?? 1,
            BOSS = bossOf(camp),
            beaten = isBeaten(BOSS.id),
            tint = camp === 2 ? 0x9fdcff : 0xb06bff;
        const K = 1.4,
            bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
        const ps = Math.min(w * 0.86, h * (LAND ? 0.5 : 0.62));
        const py = LAND ? -h / 2 + 40 + ps / 2 : -h / 2 + 30 + ps / 2;
        const px = LAND ? 0 : -w / 2 + 40 + ps / 2;
        const sun = camp === 1 && this.textures.exists('i_soleil_noir');
        const halo = sun
            ? this.add.image(px, py, 'i_soleil_noir').setDisplaySize(ps * 1.35, ps * 1.35)
            : this.add
                  .image(px, py, 'spark')
                  .setTint(tint)
                  .setBlendMode('ADD')
                  .setDisplaySize(ps * 1.6, ps * 1.6)
                  .setAlpha(0.7);
        this.tweens.add({ targets: halo, angle: 360, duration: 9000, repeat: -1 });
        const por = this.add
            .image(px, py, this.textures.exists(`avatar_${BOSS.id}`) ? `avatar_${BOSS.id}` : `heros_${BOSS.id}`)
            .setDisplaySize(ps, ps);
        const tx = LAND ? 0 : px + ps / 2 + (w / 2 - (px + ps / 2)) / 2,
            tw = LAND ? w - 24 : w / 2 - (px + ps / 2) - 30;
        const ty = LAND ? py + ps / 2 + 60 : -70;
        const tag = text(this, tx, ty - (LAND ? 0 : 60), L('Combat final', 'Final battle'), LAND ? 30 : 40, '#ffd96a');
        fit(tag, tw, 44, LAND ? 30 : 40, 14);
        const nm = text(
            this,
            tx,
            tag.y + (LAND ? 50 : 70),
            BOSS.name,
            LAND ? 36 : 58,
            camp === 2 ? '#bfe6ff' : '#d8b0ff',
        );
        fit(nm, tw, LAND ? 50 : 76, LAND ? 36 : 58, 14);
        const starImg = this.textures.exists('i_etoile');
        const lv = text(
            this,
            tx,
            nm.y + (LAND ? 46 : 70) + (starImg ? (LAND ? 40 : 50) : 0),
            starImg ? L('Légendaire', 'Legendary') : `★★★★ ${L('Légendaire', 'Legendary')}`,
            LAND ? 24 : 34,
            '#ff7a6b',
        );
        fit(lv, tw, 40, LAND ? 24 : 34, 12);
        const items: Phaser.GameObjects.GameObject[] = [bg, halo, por, tag, nm, lv];
        if (starImg) items.push(...this.stars(4, tx, nm.y + (LAND ? 46 : 70), LAND ? 34 : 46));
        if (beaten)
            items.push(
                this.add
                    .image(
                        px + ps * 0.36,
                        py + ps * 0.3,
                        this.textures.exists('medaille_champion') ? 'medaille_champion' : 'i_vaincu',
                    )
                    .setDisplaySize(ps * 0.42, ps * 0.42)
                    .setAngle(-12),
            );
        else {
            const chest = this.add
                .image(px - ps * 0.38, py + ps * 0.32, 'i_recompense')
                .setDisplaySize(ps * 0.34, ps * 0.34);
            this.tweens.add({
                targets: chest,
                angle: { from: -6, to: 6 },
                duration: 700,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
            items.push(chest);
            this.tweens.add({
                targets: por,
                scale: por.scaleX * 1.04,
                duration: 900,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
            });
        }
        const c = this.add.container(x, y, items).setSize(w, h).setInteractive({ useHandCursor: true });
        c.on('pointerup', () => {
            if (!this.moved() && !this.popup.length) this.sheetOf(CAMPS[camp].boss);
        });
        return c;
    }

    /** Fiche du héros : difficulté, récompense, puis choix de son deck pour l'affronter. */
    private sheetOf(foe: Foe) {
        sfx('click');
        const hero = HERO_BY_ID[foe.hero],
            rewarded = isRewarded(foe.hero);
        const PW = LAND ? 900 : 960,
            PH = LAND ? 960 : 1180,
            ps = LAND ? 250 : 330;
        // fenêtre commune (ui.modal) : le nom du héros sur le ruban, son portrait, difficulté, pouvoir, récompense
        const m = modal(this, {
            w: PW,
            h: PH,
            title: hero.name,
            buttons: [
                {
                    label: L('Choisir mon deck', 'Pick my deck'),
                    primary: true,
                    w: Math.min(520, PW - 460),
                    fn: () => {
                        state.mode = 'campagne';
                        state.campaign = foe.hero;
                        state.duel = null;
                        sparks(this, W / 2, H / 2, 0xffd070, 30, 600);
                        this.cameras.main.fadeOut(240, 5, 6, 10);
                        this.time.delayedCall(250, () => this.scene.start('factions', { next: 'heros' }));
                    },
                },
            ],
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        const cx = W / 2,
            y0 = m.body.y + 10;
        const por = this.add.image(cx, y0 + ps / 2, `heros_${foe.hero}`).setDisplaySize(ps, ps);
        const tt = text(
            this,
            cx,
            por.y + ps / 2 + 40,
            hero.title,
            32,
            foe.level === 3 ? (campOf(foe.hero) === 2 ? '#bfe6ff' : '#d8b0ff') : FACTION[foe.faction].color,
        );
        fit(tt, PW - 100, 44, 32, 16);
        const diff = text(
            this,
            cx,
            tt.y + 64,
            `${'★'.repeat(foe.level + 1)} ${LEVEL_NAME[foe.level]} · ${levelText(foe.level, campOf(foe.hero))}`,
            34,
            ['#e8dcc0', '#ffb36b', '#ff7a6b', '#ff7a6b'][foe.level],
            { align: 'center', wordWrap: { width: PW - 100 } },
        );
        fit(diff, PW - 100, 80, 34, 18);
        const pow = text(
            this,
            cx,
            diff.y + 72,
            L(`Pouvoir : ${hero.power.name} — ${hero.power.text}`, `Power: ${hero.power.name} — ${hero.power.text}`),
            28,
            '#d8cfbd',
            { align: 'center', wordWrap: { width: PW - 120 } },
        );
        fit(pow, PW - 120, 76, 28, 16);
        // récompense de la 1re victoire en icônes : gemmes, packs, légendaire (boss final), trophée ; déjà gagnée : grisée, ✓
        // grandes icônes (la fenêtre a de la place) ; S : agrandissement par rapport aux tailles de base ci-dessous
        const S = LAND ? 1.35 : 1.5;
        const rw = this.add.container(cx, pow.y + 70 + 42 * S);
        {
            const lv = LEVELS[foe.level],
                pack = foe.level === 3 ? 'pack_mystere' : `pack_${foe.faction}`;
            const items: [string, string, number][] = [
                ['gemme_verte', `+${WIN_GEMS}`, 58],
                [pack, `×${lv.packs}`, 84],
            ];
            if (BOSS_CARD[foe.hero]) items.push(['bd_legendaires', '×1', 70]);
            items.push([`tr_${foe.hero}`, '', 84]);
            const parts: Phaser.GameObjects.GameObject[] = [];
            let x = 0;
            for (const [key, label, ih] of items) {
                if (!this.textures.exists(key)) continue;
                const im = this.add.image(0, 0, key);
                im.setScale((ih * S) / im.height);
                const tx = label
                    ? text(this, 0, 0, label, Math.round(34 * S), key === 'gemme_verte' ? '#8dff7a' : '#ffd96a', {
                          stroke: '#000',
                          strokeThickness: 5,
                      }).setOrigin(0, 0.5)
                    : null;
                im.setX(x + im.displayWidth / 2);
                x += im.displayWidth + (tx ? 10 : 0);
                if (tx) {
                    tx.setX(x);
                    x += tx.width;
                }
                x += 46 * S;
                // déjà gagnée : gemmes / packs / légendaire grisés (le trophée, lui, est à toi)
                if (rewarded && !key.startsWith('tr_')) {
                    im.setAlpha(0.4);
                    tx?.setAlpha(0.4);
                }
                parts.push(im);
                if (tx) parts.push(tx);
            }
            const tot = x - 46 * S;
            for (const o of parts) (o as Phaser.GameObjects.Image).x -= tot / 2;
            // rangée trop large (boss avec légendaire) : on la réduit pour qu'elle reste dans la fenêtre
            const row = this.add.container(0, 0, parts);
            row.setScale(Math.min(1, (PW - 120) / tot));
            rw.add(row);
            if (rewarded) {
                const ok = text(
                    this,
                    0,
                    42 * S + 28,
                    L('✓ Déjà gagnée · tu peux le défier à nouveau', '✓ Already won · you can challenge them again'),
                    24,
                    '#8dff9a',
                );
                fit(ok, PW - 120, 34, 24, 14);
                rw.add(ok);
            }
        }
        m.add(por, tt, diff, pow, rw);
        this.popup = m.objs;
    }
}
