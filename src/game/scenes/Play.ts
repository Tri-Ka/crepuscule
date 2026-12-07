// Partie contre le bot. Le moteur (src/engine.ts) fait les règles ; cette scène dessine l'état et anime ce qui change.
// Zones (portrait) : barre adverse · 2e ligne adverse · 1re ligne adverse · consigne · ta 1re ligne · ta 2e ligne · ta barre · boutons · main.
//
// La scène est découpée par sujet : chaque fichier de ./play/ apporte un groupe de méthodes (tutoriel, en ligne,
// rendu, visée, interactions, déroulement, effets, fin de partie…), recopiées sur le prototype en bas de ce fichier.
// Les constantes partagées (géométrie, clés de la main…) sont dans ./play/shared.ts.
import { storyForChapter, storyChapter } from '../faction-stories.ts';
import * as Phaser from 'phaser';
import { CONFIG } from '../../config.ts';
import { autoMulligan, isDay, isReady, mulligan, newGame, setLogger } from '../../engine.ts';
import { randomDeck } from '../../sim.ts';
import { HERO_BY_ID, HEROES_OF } from '../../heroes.ts';
import { L } from '../../i18n.ts';
import { FACTION_IDS } from '../../factions.ts';
import type { Faction, GameState } from '../../types.ts';
import { CardView } from '../card.ts';
import { music, sfx } from '../audio.ts';
import { call } from '../account.ts';
import { clearGame, loadGame, saveGame, type OnlineInfo } from '../session.ts';
import { type PackKind } from '../collection.ts';
import { CHALLENGE_BY_ID } from '../../challenges.ts';
import { setupOf, type ChallengeReward } from '../challenges.ts';
import {
    campOf,
    contextLines,
    foeDeck,
    foeOf,
    introLines,
    LEVELS,
    markSeen as markStory,
    wasSeen,
} from '../campaign.ts';
import { dialogue } from '../dialogue.ts';
import { gainedSince, snapshot as badgeSnapshot } from '../achievements.ts';
import { bump } from '../quests.ts';
import { pickFaction, state } from '../state.ts';
import {
    banner,
    button,
    cover,
    mat,
    modal,
    type ModalWin,
    fit,
    fx,
    H,
    LAND,
    ms,
    optionsButtons,
    OX,
    pill,
    roundButton,
    text,
    type Button,
    W,
} from '../ui.ts';
import {
    type Side,
    type Snap,
    BOARD_CW,
    SLOT_STEP,
    CX,
    Y,
    slotX,
    rowY,
    RIGHT_X,
    HINT,
    D,
    whoSays,
} from './play/shared.ts';
import { tutorialMethods } from './play/tutorial.ts';
import { onlineMethods } from './play/online.ts';
import { emotesMethods } from './play/emotes.ts';
import { dayNightMethods } from './play/day-night.ts';
import { hudMethods } from './play/hud.ts';
import { renderMethods } from './play/render.ts';
import { hintsMethods } from './play/hints.ts';
import { aimMethods } from './play/aim.ts';
import { inputMethods } from './play/input.ts';
import { actionsMethods } from './play/actions.ts';
import { effectsMethods } from './play/effects.ts';
import { pilesMethods } from './play/piles.ts';
import { endMethods } from './play/end.ts';

export class PlayScene extends Phaser.Scene {
    g!: GameState;
    me: Side = 0;
    oppFaction: Faction = 'orcs';
    selHand: string | null = null; // id de la carte sélectionnée en main
    selAtt: number | null = null; // uid de l'attaquant sélectionné
    selMove: number | null = null;
    rewarded = false; // gemmes de fin de partie déjà versées
    pushPreview: { uid: number; x: number; y: number; dir: -1 | 1 | 'v' } | null = null; // glisser-déposer : créature décalée en aperçu
    selPower = false; // pouvoir de faction armé : toucher un allié pour l'appliquer
    powerFxUid = -1; // créature qui vient de recevoir le pouvoir (pas d'effet de renfort générique)     // uid de la créature à déplacer ou rappeler (placement)
    recalling = new Set<number>(); // créatures rappelées : elles rejoignent la main au lieu de la défausse
    busy = false;
    botRunning = false;
    log: string[] = [];
    lastMsg = '';
    hitFx = 'fx_epee';
    /** éclat propre à une créature pour l'action en cours (riposte : l'arme du défenseur sur l'attaquant) */
    hitFxFor = new Map<unknown, string>();

    creatures = new Map<number, CardView>();
    hand = new Map<string, CardView>();
    /** Créature posée qui attend sa cible (effet d'entrée « sur une créature ennemie ») : emplacement choisi, fantôme. */
    aimPlace: { key: string; row: 0 | 1; slot: number; push?: -1 | 1 | 'v'; ghost: CardView } | null = null;
    pendingUid = -1;
    /** Viseurs rouges posés sur les créatures ciblables (attaque, effet d'entrée, sort, pouvoir). */
    reticles = new Map<number, Phaser.GameObjects.Container>(); // créature en vol (posée par l'animation de pose)
    prev = new Map<number, Snap>();
    prevHeart: [number, number] | null = null;
    prevDay: boolean | null = null;
    known = [new Set<string>(), new Set<string>()]; // cartes en main déjà montrées (pioche animée pour les autres)
    oppHandShown = 0;
    discard: [CardView[], CardView[]] = [[], []];
    /** Compteur posé sur chaque défausse (elle se touche pour voir les cartes jouées / perdues). */
    graveBadge: Phaser.GameObjects.Container[] = [];
    /** Fenêtre « Défausse » ouverte (null : fermée). */
    graveUi: {
        m: ModalWin;
        side: Side;
        key: string;
        zoom: (() => void) | null;
        off: () => void;
        deck?: boolean;
    } | null = null;

    bgDay!: Phaser.GameObjects.Image;
    bgNight!: Phaser.GameObjects.Image;
    turnTxt!: Phaser.GameObjects.Text;
    /** petit ciel en haut (à la place d'une étiquette « Jour / Nuit ») : soleil ou lune dans ses halos */
    sky!: Phaser.GameObjects.Container;
    skyAstre: Phaser.GameObjects.Image | null = null;
    skyGlow!: Phaser.GameObjects.Image;
    skyHalos: Phaser.GameObjects.Image[] = [];
    skyRays!: Phaser.GameObjects.Graphics;
    skyWord!: Phaser.GameObjects.Text;
    skyClouds: Phaser.GameObjects.Image[] = [];
    skyIdle: Phaser.Tweens.Tween | null = null;
    statusPill!: ReturnType<typeof pill>;
    hint!: Phaser.GameObjects.Text;
    hintBg!: Phaser.GameObjects.Graphics;
    bars: {
        hearts: Phaser.GameObjects.Image[];
        heartIcon: Phaser.GameObjects.Container;
        mana: Phaser.GameObjects.Container;
        manaTxt: Phaser.GameObjects.Text;
        deck: Phaser.GameObjects.Container;
        deckN: Phaser.GameObjects.Text;
        zone: Phaser.GameObjects.Zone;
        power: Phaser.GameObjects.Container;
    }[] = [];
    oppHand!: Phaser.GameObjects.Container;
    btnEnd!: Button;
    btnCancel!: Button;
    btnCast!: Button;
    /** Défausse imposée : jette la carte choisie (toucher une carte la sélectionne seulement : pas de défausse par erreur). */
    btnDiscard!: Button;
    btnRecall!: Button;
    inserts: Phaser.GameObjects.GameObject[] = [];
    overlay: Phaser.GameObjects.GameObject[] = [];
    infoCard: Phaser.GameObjects.Container | null = null;
    supplyTxt!: Phaser.GameObjects.Text;
    supplyIcon!: Phaser.GameObjects.Image;
    supplyBtn: Button | null = null;
    supplyBtnIcon: Phaser.GameObjects.Image | null = null;
    eventBadge: Phaser.GameObjects.Container | null = null;
    eventShown: string | null = null;
    infoId = '';

    constructor() {
        super('play');
    }

    /** Partie en ligne en cours (null : contre l'ordinateur) ; `resume` : reprendre la partie sauvegardée. */
    online: OnlineInfo | null = null;
    /** Émotes en ligne : dernière vue (-1 : pas encore synchronisé), bulles affichées, adversaire coupé, dernier envoi. */
    emoteSeen = -1;
    emoteBubble: [Phaser.GameObjects.Container | null, Phaser.GameObjects.Container | null] = [null, null];
    emoteMute = false;
    emoteSentAt = 0;
    emoteMenu: Phaser.GameObjects.GameObject[] = [];
    /** Partie guidée (tutoriel) : scénario écrit, une étape à la fois. */
    tuto = false;
    tutoStep = 0;
    tutoUi: Phaser.GameObjects.GameObject[] = [];
    /** Une carte de la main est en train d'être glissée (curseur poing fermé). */
    dragCur = false;
    /** Flèche de visée (comme dans les jeux de cartes à collectionner) : de la créature qui attaque vers le pointeur. */
    aimGfx!: Phaser.GameObjects.Graphics;
    /** Panneau « sens interdit » au bout de la flèche : la case ou la carte survolée n'accepte pas ce coup. */
    noEntry: Phaser.GameObjects.Image | null = null;
    aimDown: { uid: number; x: number; y: number } | null = null;
    aimDrag = false;
    /** Créature de mon plateau qu'on fait glisser vers un emplacement libre (déplacement : compte comme son action du tour). */
    moveDrag: number | null = null;
    /** Dernier pointeur tactile (tablette, téléphone) : pas de survol, la flèche ne suit le doigt que pendant un glisser. */
    touchPtr = false;
    aimPushing = false;
    /** désélection : la flèche se rétracte vers sa base au lieu de disparaître d'un coup */
    aimRetract: { sx: number; sy: number; fx: number; fy: number; t0: number } | null = null; // aperçu de poussée lancé par la flèche de pose (pas par un glisser)
    aimPtr = { x: 0, y: 0 };
    /** bout de la flèche (lissé : il glisse vers la cible au lieu d'y sauter), dernière image dessinée, mire */
    aimEnd: { x: number; y: number; t: number; key: string; since: number } | null = null;
    /** Repère doré (cercle + flèche) : il suit chaque sous-étape (carte, puis emplacement, puis cible…). */
    tutoPtr: { ring: Phaser.GameObjects.Shape; arrow: Phaser.GameObjects.Triangle; at: string } | null = null;
    /** Portrait de chaque héros (centre, rayon) : l'anneau du temps de tour s'y dessine. */
    avatarAt: { x: number; y: number; r: number; gx: number; gy: number }[] = [];
    /** Temps par tour (en ligne) : fin du tour en cours (horloge locale) et camp concerné. */
    turnEndsAt = 0;
    /** Fin de la transition Jour / Nuit en cours : l'adversaire attend qu'elle soit finie pour jouer. */
    cycleUntil = 0;
    /** L'adversaire ne joue pas avant cette heure : transition, carte d'événement et « +1 / −1 » des cartes terminés. */
    botHoldUntil = 0;
    clockSide: Side | null = null;
    clockUi: {
        ring: Phaser.GameObjects.Graphics;
        glass: Phaser.GameObjects.Image;
        secs: Phaser.GameObjects.Text;
        lastTick: number;
    } | null = null;
    /** Partie contre l'ordinateur déclarée au serveur (réponse : trophées). */
    /** Date de la partie dans l'historique (pour y noter les trophées). */
    histDate = '';
    botReport: Promise<{ ok: boolean; data: Record<string, unknown> } | null> | null = null;
    start: { resume?: boolean; code?: string; opp?: string; campaign?: string; challenge?: string } = {};
    /** défi : récompense de la 1re victoire */
    chReward: ChallengeReward | null = null;
    recorded = false;
    /** Récompense de campagne gagnée par cette partie (première victoire contre ce héros). */
    /** paliers des hauts faits au début de la partie (annoncer ceux gagnés à la fin) */
    badges0: Record<string, number> = {};
    campReward: { faction: PackKind; n: number; legendary: string | null } | null = null;
    gainGems = 0;
    toasts: { done: ReturnType<typeof bump>; gained: ReturnType<typeof gainedSince> } | null = null; // annonces de quêtes et de médailles à montrer sur le panneau de fin
    /** Campagne : mot de fin du héros adverse (avant le panneau de fin) : pas encore dit, en cours, dit. */
    endTalk: 0 | 1 | 2 = 0;
    init(data: {
        resume?: boolean;
        code?: string;
        tuto?: boolean;
        opp?: string;
        campaign?: string;
        challenge?: string;
    }) {
        this.start = data ?? {};
        this.tuto = !!data?.tuto;
        this.tutoStep = 0;
    }

    create() {
        this.emoteSeen = -1;
        this.emoteBubble = [null, null];
        this.emoteMenu = [];
        this.creatures = new Map();
        this.hand = new Map();
        this.prev = new Map();
        this.discard = [[], []];
        this.graveBadge = [];
        this.graveUi = null;
        this.infoCard = null;
        this.infoId = '';
        this.eventBadge = null;
        this.eventShown = null;
        this.known = [new Set(), new Set()];
        this.oppHandShown = 0;
        this.inserts = [];
        this.overlay = [];
        this.prevHeart = null;
        this.prevDay = null;
        this.selHand = null;
        this.selAtt = null;
        this.selMove = null;
        this.selPower = false;
        this.rewarded = false;
        this.toasts = null;
        this.campReward = null;
        this.chReward = null;
        this.badges0 = badgeSnapshot();
        this.endTalk = 0;
        this.recalling = new Set();
        this.busy = true;
        this.botRunning = false;
        this.cameras.main.fadeIn(250, 5, 6, 10);
        this.events.once('shutdown', () => {
            this.closeGrave(true);
            delete document.body.dataset.cur;
        }); // hors bataille : gantelet doré
        this.dragCur = false;
        music.play(this.bossFight() ? 'boss' : 'battle');
        this.input.dragDistanceThreshold = 16;
        // flèche de visée : un clic sur une créature prête puis la souris (ordinateur), ou glisser depuis elle (partout)
        this.aimGfx = this.add.graphics().setDepth(D.fly + 5);
        this.noEntry = this.textures.exists('interdit')
            ? this.add
                  .image(0, 0, 'interdit')
                  .setDisplaySize(64, 64)
                  .setDepth(D.fly + 6)
                  .setVisible(false)
            : null;
        this.aimDown = null;
        this.aimDrag = false;
        this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
            this.touchPtr = p.wasTouch;
        });
        this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
            this.touchPtr = p.wasTouch;
            this.aimPtr = { x: p.worldX, y: p.worldY };
            if (this.moveDrag !== null) {
                // la créature suit le doigt jusqu'à un emplacement libre (bleu)
                const v = this.creatures.get(this.moveDrag);
                if (v && p.isDown) {
                    this.tweens.killTweensOf(v);
                    v.setPosition(p.worldX, p.worldY).setDepth(D.fly);
                }
                return;
            }
            const d = this.aimDown;
            if (d && p.isDown && !this.aimDrag && Math.hypot(p.worldX - d.x, p.worldY - d.y) > 16) {
                const c = this.g.players[this.me].board.find((x) => x.uid === d.uid);
                const free = !this.busy && !this.aimPlace && this.g.active === this.me && this.g.winner === null;
                if (c && free && isReady(this.g, c)) {
                    // prête : on vise (attaque) ; lâchée sur un emplacement libre, elle s'y déplace
                    this.selHand = null;
                    this.selPower = false;
                    this.selAtt = d.uid;
                    this.selMove = this.canMove(c) ? d.uid : null;
                    this.aimDrag = true;
                    void this.refresh();
                } else if (c && free && this.canMove(c)) {
                    // pas prête mais encore libre de bouger : on la prend en main pour la déplacer
                    this.selHand = null;
                    this.selPower = false;
                    this.selAtt = null;
                    this.selMove = d.uid;
                    this.moveDrag = d.uid;
                    this.dragCur = true;
                    this.aimDown = null;
                    void this.refresh();
                } else this.aimDown = null;
            }
        });
        this.input.on('pointerup', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
            this.aimDown = null;
            if (this.moveDrag !== null) {
                const uid = this.moveDrag,
                    v = this.creatures.get(uid),
                    spot = this.freeSlotAt(p.worldX, p.worldY);
                this.moveDrag = null;
                this.dragCur = false;
                this.syncCursor();
                if (spot && !this.busy) {
                    this.moveSelected(spot.row, spot.slot);
                    return;
                }
                if (v) {
                    v.setDepth(D.board);
                    this.snapToSlot(v);
                }
                this.selMove = null;
                void this.refresh();
                return;
            }
            // clic dans le vide (rien de cliquable dessous) : on désélectionne, la flèche disparaît
            if (
                !this.aimDrag &&
                !over.length &&
                !this.busy &&
                !this.tuto &&
                !this.aimPlace &&
                !this.mustDiscard() &&
                (this.selAtt !== null || this.selHand !== null || this.selMove !== null || this.selPower) &&
                ![...this.hand.values()].some((v) => v.meta.dragging || v.meta.dragged)
            ) {
                if (this.retractAim()) this.onomatopoeia(p.worldX, p.worldY);
                this.selAtt = null;
                this.selHand = null;
                this.selMove = null;
                this.selPower = false;
                void this.refresh();
                return;
            }
            if (!this.aimDrag) return;
            if (this.busy || this.selAtt === null) {
                this.aimDrag = false;
                return;
            }
            const t = this.aimTargetAt(p.worldX, p.worldY);
            if (t) {
                this.aimDrag = false;
                this.attack(t.target);
                return;
            }
            // flèche lâchée sur un emplacement libre de mon côté : la créature s'y déplace (au lieu d'attaquer)
            const spot = this.selMove !== null ? this.freeSlotAt(p.worldX, p.worldY) : null;
            if (spot) {
                this.retractAim();
                this.aimDrag = false;
                this.selAtt = null;
                this.moveSelected(spot.row, spot.slot);
                return;
            }
            // lâché dans le vide : rien ne se passe, la flèche se rembobine vers la créature
            this.retractAim();
            this.aimDrag = false;
            this.selAtt = null;
            void this.refresh();
        });
        this.events.on('update', () => this.drawAim());

        this.bgDay = cover(this, 'plateau_jour', -20);
        this.bgNight = cover(this, 'plateau_nuit', -19).setAlpha(0);
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.25).setDepth(-18);

        // haut d'écran
        this.online = null;
        this.recorded = false;
        this.botReport = null;
        this.clockUi = null;
        this.clockSide = null;
        this.skyAstre = null;
        this.skyIdle = null;
        this.avatarAt = [];
        this.eventCardClose = null;
        this.gReal = null;
        // ← : retour au menu (la partie reste sauvegardée et reprend au prochain lancement) ; drapeau : capituler
        // (téléphone : drapeau et journal dans la marge droite du plateau, loin de la pioche adverse)
        roundButton(this, 72, Y.top, '←', () => {
            this.busy = true;
            this.scene.start('menu');
        }).setDepth(D.bar);
        roundButton(this, LAND ? 550 : W - 72, LAND ? Y.top : Y.oppBack - 50, '⚑', () => this.askConcede())
            .setDepth(D.bar)
            .setScale(0.75);
        if (LAND) optionsButtons(this, 450, Y.top, { scale: 0.75, depth: D.bar, gap: 100 / 0.75 });
        else optionsButtons(this, 182, Y.top, { scale: 0.75, depth: D.bar });
        this.turnTxt = text(this, LAND ? 150 : 360, Y.top, '', 46)
            .setOrigin(0, 0.5)
            .setDepth(D.bar);
        this.buildSky(LAND ? RIGHT_X - 175 : W - 410, Y.top); // astre à gauche, mot à droite
        this.statusPill = pill(this, LAND ? RIGHT_X + 130 : W - 130, Y.top, '').setDepth(D.bar);

        // emplacements de plateau
        for (const mine of [false, true])
            for (const row of [0, 1]) {
                for (let i = 0; i < CONFIG.ROW_SIZE; i++)
                    this.add
                        .image(slotX(i), rowY(mine, row), 'emplacement')
                        .setDisplaySize(BOARD_CW, (BOARD_CW * 4) / 3)
                        .setAlpha(row === 0 ? 0.55 : 0.35)
                        .setDepth(D.slot);
                text(
                    this,
                    slotX(0) - SLOT_STEP * 0.5 - (LAND ? 10 : 40),
                    rowY(mine, row),
                    row === 0 ? L('1re\nligne', 'front\nrow') : L('2e\nligne', 'back\nrow'),
                    24,
                    '#8a8270',
                    { align: 'center' },
                )
                    .setOrigin(1, 0.5)
                    .setDepth(D.slot);
            }
        // bandeau de consigne : une seule ligne, dans sa propre zone entre les deux fronts
        this.hintBg = this.add.graphics().setDepth(D.bar - 1);
        this.hintBg
            .fillStyle(0x0b0d14, 0.82)
            .fillRoundedRect(HINT.x - HINT.w / 2, HINT.y - HINT.h / 2, HINT.w, HINT.h, 16);
        this.hintBg
            .lineStyle(3, 0xf0c24b, 0.55)
            .strokeRoundedRect(HINT.x - HINT.w / 2, HINT.y - HINT.h / 2, HINT.w, HINT.h, 16);
        this.hint = text(this, HINT.x, HINT.y, '', HINT.size, '#f0c24b', {
            align: 'center',
            wordWrap: { width: HINT.w - 36 },
            lineSpacing: LAND ? 0 : -4,
        })
            .setDepth(D.bar)
            .setInteractive();
        this.hint.on('pointerup', () => this.showLog());
        this.turnTxt.setInteractive({ useHandCursor: true }).on('pointerup', () => this.showLog()); // journal de la partie
        // bouton du journal de bataille (parchemin) : à côté du drapeau
        const lb = roundButton(this, LAND ? 650 : W - 72, LAND ? Y.top : Y.oppBack + 70, '', () => this.showLog())
            .setDepth(D.bar)
            .setScale(0.75);
        lb.add(this.add.image(0, -2, 'i_parchemin').setDisplaySize(78, 78));

        // main : tablette
        // le tapis de jeu du peuple du joueur sous la main
        mat(
            this,
            CX,
            Y.hand + (LAND ? 70 : 120),
            LAND ? 1240 : 1100,
            LAND ? 200 : 300,
            this.textures.exists(`tapis_${state.faction}`) ? `tapis_${state.faction}` : 'tapis',
        ).setDepth(D.hand - 5);

        // boutons
        const bp = LAND
            ? { cancel: [RIGHT_X, 930, 360], cast: [RIGHT_X, 810, 360], end: [RIGHT_X, 690, 420] }
            : // téléphone : trois boutons côte à côte, 20 px aux bords et entre eux (300 + 320 + 380 + 4 × 20 = 1080) (jamais de chevauchement)
              { cancel: [170 + OX, Y.buttons, 300], cast: [500 + OX, Y.buttons, 320], end: [870 + OX, Y.buttons, 380] };
        this.btnCancel = button(this, bp.cancel[0], bp.cancel[1], bp.cancel[2], L('Annuler', 'Cancel'), () => {
            this.retractAim();
            this.second = null;
            this.selHand = null;
            this.selAtt = null;
            this.selMove = null;
            this.selPower = false;
            this.refresh();
        }).setDepth(D.bar);
        this.btnCast = button(
            this,
            bp.cast[0],
            bp.cast[1],
            bp.cast[2],
            L('Lancer', 'Cast'),
            () => {
                if (this.selHand) this.playCard(this.selHand, {});
            },
            true,
        ).setDepth(D.bar);
        this.btnRecall = button(
            this,
            bp.cast[0],
            bp.cast[1],
            bp.cast[2],
            L(`Rappeler · ${CONFIG.RECALL_COST}`, `Recall · ${CONFIG.RECALL_COST}`),
            () => this.recallSelected(),
        ).setDepth(D.bar);
        this.btnEnd = button(
            this,
            bp.end[0],
            bp.end[1],
            bp.end[2],
            L('Fin', 'End'),
            () => this.endPhase(),
            true,
        ).setDepth(D.bar);
        this.btnDiscard = button(
            this,
            bp.cast[0],
            bp.cast[1],
            bp.cast[2],
            L('Jeter', 'Discard'),
            () => this.discardSelected(),
            true,
        ).setDepth(D.bar);
        [this.btnCancel, this.btnCast, this.btnDiscard, this.btnRecall, this.btnEnd].forEach((b) =>
            b.setVisible(false),
        ); // affichés au 1er rendu
        if (LAND) this.buildInfoPanel();

        this.startGame();
    }

    /** Défi : la faction du deck imposé sert de décor et de cadres le temps de la partie (le deck du joueur n'est pas touché). */
    challengeFaction(f: Faction) {
        const prev = state.faction;
        if (prev === f) return;
        state.faction = f;
        this.events.once('shutdown', () => {
            state.faction = prev;
        });
    }

    startGame() {
        if (this.tuto) {
            this.startTuto();
            return;
        }
        const saved = this.start.resume ? loadGame() : null;
        if (saved) {
            this.restore(saved);
            return;
        }
        if (this.start.code) {
            void this.startOnline(this.start.code);
            return;
        }
        // adversaire : héros de la campagne (deck et difficulté à lui), héros choisi (solo), ou tiré au hasard parmi toutes
        // les factions (miroir possible : Orcs contre Orcs)
        if (!state.deck.length) pickFaction(state.faction); // filet : jamais de partie avec un deck vide
        const story = storyChapter(this.start.campaign);
        const foe = this.start.campaign && !story ? foeOf(this.start.campaign) : null;
        // défi : deck et héros imposés des deux côtés (src/challenges.ts), Cœur et Lueur de l'adversaire réglés au simulateur
        const ch = this.start.challenge ? CHALLENGE_BY_ID[this.start.challenge] : null,
            cs = ch ? setupOf(ch.id) : null;
        if (ch && cs) this.challengeFaction(ch.faction);
        const myDeck = cs ? cs.cards : state.deck,
            myHero = cs ? cs.hero : state.hero;
        const chosen = story
            ? story.foe
            : ch
              ? ch.foe
              : foe
                ? foe.hero
                : this.start.opp && HERO_BY_ID[this.start.opp]
                  ? this.start.opp
                  : '';
        this.oppFaction = chosen
            ? HERO_BY_ID[chosen].faction
            : FACTION_IDS[Math.floor(state.rng() * FACTION_IDS.length)];
        const fd = story
            ? foeDeck(story.foe, story.heart !== undefined)
            : ch
              ? foeDeck(ch.foe)
              : foe
                ? foeDeck(foe.hero)
                : [];
        const oppDeck = fd.length === CONFIG.DECK_SIZE ? fd : randomDeck(this.oppFaction, state.rng).cards; // hors campagne : toute sa faction
        this.me = state.rng() < 0.5 ? 0 : 1;
        const oh = HEROES_OF(this.oppFaction),
            oppHero = chosen || oh[Math.floor(state.rng() * oh.length)].id;
        this.g = newGame(
            this.me === 0 ? myDeck : oppDeck,
            this.me === 0 ? oppDeck : myDeck,
            state.rng,
            this.me === 0 ? [myHero, oppHero] : [oppHero, myHero],
        );
        if (story) {
            const op = this.g.players[1 - this.me];
            if (story.heart) op.heart = op.maxHeart = story.heart;
            if (story.mana) op.manaCap = CONFIG.MAX_MANA + story.mana;
        }
        if (cs) {
            const op = this.g.players[1 - this.me];
            op.heart = op.maxHeart = cs.heart;
            if (cs.mana) op.manaCap = CONFIG.MAX_MANA + cs.mana;
        }
        if (foe) {
            // campagne : Cœur plus solide ; héros 3 et boss : Lueur maximum 7 au lieu de 6
            const lv = LEVELS[foe.level],
                op = this.g.players[1 - this.me];
            op.heart = op.maxHeart = lv.heart;
            if (lv.mana) op.manaCap = CONFIG.MAX_MANA + lv.mana;
        }
        this.log = [
            this.me === 0
                ? L('Tu commences.', 'You go first.')
                : L("L'adversaire commence.", 'Your opponent goes first.'),
        ];
        autoMulligan(this.g, (1 - this.me) as Side, state.rng);
        this.buildBars();
        const intro = story
            ? (done: () => void) =>
                  dialogue(
                      this,
                      story.before.map((l) =>
                          l.who === 'h_brandon' && storyForChapter(story.id)?.faction === 'humains'
                              ? { ...l, who: state.hero, me: true }
                              : l,
                      ),
                      done,
                  )
            : foe
              ? (done: () => void) => {
                    const first = !wasSeen(`ctx_${foe.hero}`, campOf(foe.hero));
                    if (first) markStory(`ctx_${foe.hero}`, campOf(foe.hero));
                    dialogue(
                        this,
                        [...(first ? contextLines(foe.hero) : []), ...introLines(foe.hero, state.hero)],
                        done,
                    );
                }
              : (done: () => void) => {
                    const lines = this.barkLines('start');
                    if (lines.length) dialogue(this, lines, done);
                    else done();
                }; // combat standard : court échange
        intro(() =>
            this.showMulligan(() => {
                void this.refresh().then(() => {
                    banner(
                        this,
                        L(
                            `Jour · ${this.me === 0 ? 'Tu commences !' : "L'adversaire commence"}`,
                            `Day · ${this.me === 0 ? 'You go first!' : 'Opponent goes first'}`,
                        ),
                        'i_jour',
                    );
                    this.busy = false;
                    void this.botLoop();
                });
            }),
        );
    }

    /** Main de départ : touche les cartes à remplacer, puis « Garder ». */
    /** Reprise d'une partie sauvegardée (rechargement de la page). */
    restore(sv: NonNullable<ReturnType<typeof loadGame>>) {
        if (sv.online) {
            void this.startOnline(sv.online.code);
            return;
        } // en ligne : le serveur fait foi
        this.g = sv.g;
        this.me = sv.me;
        this.oppFaction = sv.oppFaction;
        this.log = sv.log;
        this.online = null;
        if (sv.campaign) this.start.campaign = sv.campaign;
        if (sv.challenge && CHALLENGE_BY_ID[sv.challenge]) this.start.challenge = sv.challenge;
        if (this.bossFight()) music.play('boss'); // partie reprise : on ne savait pas encore que c'était un boss
        if (sv.challenge && CHALLENGE_BY_ID[sv.challenge]) {
            this.start.challenge = sv.challenge;
            this.challengeFaction(CHALLENGE_BY_ID[sv.challenge].faction);
            this.begin(L('Partie reprise', 'Game resumed'));
            return;
        }
        // page rechargée en pleine partie : le deck et le héros du joueur ne sont pas en mémoire ; on les recharge, sinon
        // « Rejouer » relancerait une partie avec un deck vide
        const mine = sv.g.players[sv.me];
        if (state.faction !== mine.faction || !state.deck.length) pickFaction(mine.faction);
        state.hero = mine.hero;
        this.begin(L('Partie reprise', 'Game resumed'));
    }

    /** Affiche le plateau puis lance l'adversaire (ordinateur ou joueur en ligne). */
    begin(msg: string) {
        this.buildBars();
        void this.refresh().then(() => {
            banner(
                this,
                `${isDay(this.g) ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${msg}`,
                isDay(this.g) ? 'i_jour' : 'i_nuit',
            );
            this.busy = false;
            if (this.g.winner !== null) {
                this.gameOver();
                return;
            }
            if (this.online) void this.onlineLoop();
            else void this.botLoop();
        });
    }

    // ----- Émotes (parties en ligne) : petites bulles au-dessus du héros -----
    static EMOTES: { id: string; text: string }[] = [
        { id: 'salut', text: L('Salut !', 'Hello!') },
        { id: 'bravo', text: L('Bien joué !', 'Well played!') },
        { id: 'merci', text: L('Merci !', 'Thanks!') },
        { id: 'oups', text: L('Oups…', 'Oops…') },
        { id: 'wow', text: L('Waouh !', 'Wow!') },
        { id: 'grr', text: L('Grrr !', 'Grrr!') },
        { id: 'attends', text: L('Attends…', 'Hold on…') },
        { id: 'hein', text: L('Hein ?', 'Huh?') },
    ];

    /** Sauvegarde de la partie (reprise après rechargement). */
    persist() {
        if (!this.g || this.tuto) return;
        if (this.g.winner !== null) {
            clearGame();
            return;
        }
        saveGame({
            g: this.g,
            me: this.me,
            oppFaction: this.oppFaction,
            log: this.log.slice(-400),
            online: this.online ?? undefined,
            campaign: this.start.campaign,
            challenge: this.start.challenge,
        });
    }

    /** Capituler : confirmation, puis défaite immédiate. */
    askConcede() {
        if (this.overlay.length || !this.g || this.g.winner !== null) return;
        // fenêtre commune (ui.modal) : ruban « Capituler ? », explication, Capituler / Continuer
        const m = modal(this, {
            w: 780,
            h: 440,
            depth: 1100,
            veilAlpha: 0.75,
            title: L('Capituler ?', 'Surrender?'),
            buttons: [
                {
                    label: L('Capituler', 'Surrender'),
                    fn: () => {
                        m.close();
                        void this.concede();
                    },
                    primary: true,
                    w: 300,
                },
            ],
            onClose: () => {
                if (this.overlay === m.objs) this.overlay = [];
            },
        });
        const sub = text(
            this,
            W / 2,
            m.body.y + m.body.h / 2,
            L('La partie compte comme une défaite.', 'The game counts as a defeat.'),
            32,
            '#d8cfbd',
            { align: 'center' },
        );
        fit(sub, m.body.w - 20, m.body.h - 10, 32, 18);
        m.add(sub);
        this.overlay = m.objs;
    }
    async concede() {
        if (this.online)
            await call(`room/act?code=${this.online.code}`, 'POST', { action: { type: 'concede' } }).catch(() => null);
        this.g.winner = (1 - this.me) as Side;
        this.g.endReason = 'abandon';
        this.persist();
        this.gameOver();
    }

    /** Main de départ. En ligne (`online`) : la main vient du serveur et le choix lui est renvoyé (`send`). */
    showMulligan(done: () => void, online?: { hand: string[]; send: (idx: number[]) => void }) {
        const hand = online ? online.hand.slice() : this.g.players[this.me].hand.slice();
        const marked = new Set<number>();
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0.82)
            .setDepth(1100)
            .setInteractive();
        const title = text(this, W / 2, H * 0.24, L('Ta main de départ', 'Your starting hand'), 60, '#f0c24b').setDepth(
            1101,
        );
        const sub = text(
            this,
            W / 2,
            H * 0.24 + 70,
            L('Touche les cartes à remplacer', 'Tap the cards to replace'),
            34,
            '#d8cfbd',
        ).setDepth(1101);
        const cw = Math.min(LAND ? 260 : 300, (W - 120) / hand.length - 20);
        const items: Phaser.GameObjects.GameObject[] = [dim, title, sub];
        hand.forEach((id, i) => {
            const x = W / 2 + (i - (hand.length - 1) / 2) * (cw + 24);
            const v = new CardView(this, id, cw)
                .setPosition(x, H * 0.5)
                .setDepth(1102)
                .setInteractive({ useHandCursor: true })
                .setAlpha(0)
                .setScale(0.7);
            this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(300), delay: i * 90, ease: 'Back.out' });
            const cross = text(this, x, H * 0.5, '✕', cw * 0.7, '#ff5a4a')
                .setDepth(1103)
                .setVisible(false);
            v.on('pointerup', () => {
                if (marked.has(i)) marked.delete(i);
                else marked.add(i);
                const on = marked.has(i);
                sfx(on ? 'draw' : 'card');
                cross.setVisible(on);
                v.setDim(on);
                this.tweens.add({ targets: v, y: H * 0.5 + (on ? 30 : 0), angle: on ? -5 : 0, duration: 150 });
            });
            items.push(v, cross);
        });
        const ok = button(
            this,
            W / 2,
            H * 0.5 + cw * 0.67 + 140,
            420,
            L('Garder', 'Keep'),
            () => {
                if (online) {
                    items.forEach((o) => o.destroy());
                    online.send([...marked]);
                    return;
                }
                if (marked.size) {
                    const lines: string[] = [];
                    setLogger((m) => lines.push(whoSays(m, this.me)));
                    mulligan(this.g, this.me, [...marked], state.rng);
                    setLogger(null);
                    this.log.push(...lines);
                }
                items.forEach((o) => o.destroy());
                this.persist();
                done();
            },
            true,
        ).setDepth(1103);
        items.push(ok);
    }

    /** Passage Jour / Nuit : plein écran, le temps de la bascule. Nuit : grande lune et nappes de brume qui envahissent
     *  l'écran ; Jour : grand soleil aux rayons tournants et halos de lumière dorée. Puis tout se dissipe. */
    static SKY = LAND ? 92 : 104;

    /** Paysage : cadre de détail à droite, qui montre en grand la carte survolée ou touchée. */
    infoMat: Phaser.GameObjects.Image | null = null;
    infoMatF = '';
    /** « Survole une carte… » : caché dès que le cadre montre quelque chose (la fiche du pouvoir n'a pas de fond opaque). */
    infoPh: Phaser.GameObjects.Text | null = null;

    infoLive: (() => { atk: number; hp: number; hurt?: boolean } | undefined) | null = null;

    /** Téléphone : en début de partie, libère la mémoire graphique (décors des autres écrans, cartes hors partie) et
     *  charge les émotes des deux camps. Une seule fois par partie. */
    memDone: GameState | null = null;

    /** Grande carte d'événement au centre ; `auto` : se range seule dans le badge, sinon un tap la ferme. */
    /** Pendant la mise en scène d'un événement, `this.g` montre un état intermédiaire : la vraie partie est ici. */
    gReal: GameState | null = null;
    game0() {
        return this.gReal ?? this.g;
    }
    eventCardClose: (() => void) | null = null; // carte d'événement affichée (une seule à la fois)

    /** Sort à deux effets ciblés : 1re cible déjà choisie, on attend celle du 2e effet. */
    second: { key: string; first: number } | null = null;

    discardWarn?: Phaser.GameObjects.Container;
    discardVeil?: Phaser.GameObjects.Rectangle;
    discardSpot?: Phaser.GameObjects.Container;
    myDiscard = { x: 0, y: 0 };
}

// ---------- méthodes apportées par les modules de ./play/ ----------

/** Méthodes de la scène écrites dans ./play/ (même nom, même signature), recopiées sur le prototype ci-dessous. */
export interface PlayScene {
    // ./play/tutorial.ts
    tutoZones: (typeof tutorialMethods)['tutoZones'];
    tutoZonesStep: (typeof tutorialMethods)['tutoZonesStep'];
    tutoBlocker: (typeof tutorialMethods)['tutoBlocker'];
    startTuto: (typeof tutorialMethods)['startTuto'];
    tutoOpp: (typeof tutorialMethods)['tutoOpp'];
    tutoAllows: (typeof tutorialMethods)['tutoAllows'];
    tutoAfter: (typeof tutorialMethods)['tutoAfter'];
    tutoNext: (typeof tutorialMethods)['tutoNext'];
    tutoShow: (typeof tutorialMethods)['tutoShow'];
    tutoWhere: (typeof tutorialMethods)['tutoWhere'];
    tutoPoint: (typeof tutorialMethods)['tutoPoint'];
    tutoTarget: (typeof tutorialMethods)['tutoTarget'];
    // ./play/online.ts
    startOnline: (typeof onlineMethods)['startOnline'];
    onlineLoop: (typeof onlineMethods)['onlineLoop'];
    syncClock: (typeof onlineMethods)['syncClock'];
    tickClock: (typeof onlineMethods)['tickClock'];
    runOnline: (typeof onlineMethods)['runOnline'];
    // ./play/emotes.ts
    takeEmotes: (typeof emotesMethods)['takeEmotes'];
    showEmote: (typeof emotesMethods)['showEmote'];
    sayBubble: (typeof emotesMethods)['sayBubble'];
    barkLines: (typeof emotesMethods)['barkLines'];
    emoteButton: (typeof emotesMethods)['emoteButton'];
    toggleEmoteMenu: (typeof emotesMethods)['toggleEmoteMenu'];
    emoteStickerMenu: (typeof emotesMethods)['emoteStickerMenu'];
    sendEmote: (typeof emotesMethods)['sendEmote'];
    // ./play/day-night.ts
    buildSky: (typeof dayNightMethods)['buildSky'];
    setSky: (typeof dayNightMethods)['setSky'];
    cycleTransition: (typeof dayNightMethods)['cycleTransition'];
    eventFx: (typeof dayNightMethods)['eventFx'];
    dayNightPop: (typeof dayNightMethods)['dayNightPop'];
    badgePos: (typeof dayNightMethods)['badgePos'];
    updateEventBadge: (typeof dayNightMethods)['updateEventBadge'];
    eventTitle: (typeof dayNightMethods)['eventTitle'];
    revealEvent: (typeof dayNightMethods)['revealEvent'];
    // ./play/hud.ts
    buildBars: (typeof hudMethods)['buildBars'];
    buildInfoPanel: (typeof hudMethods)['buildInfoPanel'];
    setInfoMat: (typeof hudMethods)['setInfoMat'];
    handLive: (typeof hudMethods)['handLive'];
    boardLive: (typeof hudMethods)['boardLive'];
    refreshInfo: (typeof hudMethods)['refreshInfo'];
    setInfo: (typeof hudMethods)['setInfo'];
    setPowerInfo: (typeof hudMethods)['setPowerInfo'];
    powerSheet: (typeof hudMethods)['powerSheet'];
    showPowerSheet: (typeof hudMethods)['showPowerSheet'];
    // ./play/render.ts
    freeMem: (typeof renderMethods)['freeMem'];
    refresh: (typeof renderMethods)['refresh'];
    syncCursor: (typeof renderMethods)['syncCursor'];
    syncReticles: (typeof renderMethods)['syncReticles'];
    snapToSlot: (typeof renderMethods)['snapToSlot'];
    hitShake: (typeof renderMethods)['hitShake'];
    popIn: (typeof renderMethods)['popIn'];
    drawDeck: (typeof renderMethods)['drawDeck'];
    handSlot: (typeof renderMethods)['handSlot'];
    layoutHand: (typeof renderMethods)['layoutHand'];
    layoutOppHand: (typeof renderMethods)['layoutOppHand'];
    // ./play/hints.ts
    validTargets: (typeof hintsMethods)['validTargets'];
    setHint: (typeof hintsMethods)['setHint'];
    hintText: (typeof hintsMethods)['hintText'];
    drawInserts: (typeof hintsMethods)['drawInserts'];
    spotAt: (typeof hintsMethods)['spotAt'];
    previewPush: (typeof hintsMethods)['previewPush'];
    nearestFree: (typeof hintsMethods)['nearestFree'];
    // ./play/aim.ts
    startAim: (typeof aimMethods)['startAim'];
    aimShift: (typeof aimMethods)['aimShift'];
    clearAim: (typeof aimMethods)['clearAim'];
    aimTargetAt: (typeof aimMethods)['aimTargetAt'];
    retractAim: (typeof aimMethods)['retractAim'];
    onomatopoeia: (typeof aimMethods)['onomatopoeia'];
    aimSource: (typeof aimMethods)['aimSource'];
    blockedAt: (typeof aimMethods)['blockedAt'];
    placeTargetAt: (typeof aimMethods)['placeTargetAt'];
    drawAim: (typeof aimMethods)['drawAim'];
    attack: (typeof aimMethods)['attack'];
    // ./play/input.ts
    setupHandCard: (typeof inputMethods)['setupHandCard'];
    openPreview: (typeof inputMethods)['openPreview'];
    canPlay: (typeof inputMethods)['canPlay'];
    onCreature: (typeof inputMethods)['onCreature'];
    onHeart: (typeof inputMethods)['onHeart'];
    onPower: (typeof inputMethods)['onPower'];
    supply: (typeof inputMethods)['supply'];
    endPhase: (typeof inputMethods)['endPhase'];
    playCard: (typeof inputMethods)['playCard'];
    discardSelected: (typeof inputMethods)['discardSelected'];
    overDiscard: (typeof inputMethods)['overDiscard'];
    discardHover: (typeof inputMethods)['discardHover'];
    discardWarning: (typeof inputMethods)['discardWarning'];
    mustDiscard: (typeof inputMethods)['mustDiscard'];
    canMove: (typeof inputMethods)['canMove'];
    freeSlotAt: (typeof inputMethods)['freeSlotAt'];
    moveSelected: (typeof inputMethods)['moveSelected'];
    recallSelected: (typeof inputMethods)['recallSelected'];
    backToHand: (typeof inputMethods)['backToHand'];
    run: (typeof inputMethods)['run'];
    // ./play/actions.ts
    step: (typeof actionsMethods)['step'];
    bossFight: (typeof actionsMethods)['bossFight'];
    hardFoe: (typeof actionsMethods)['hardFoe'];
    perform: (typeof actionsMethods)['perform'];
    performRaw: (typeof actionsMethods)['performRaw'];
    performPower: (typeof actionsMethods)['performPower'];
    performPlay: (typeof actionsMethods)['performPlay'];
    effectSpots: (typeof actionsMethods)['effectSpots'];
    performDiscard: (typeof actionsMethods)['performDiscard'];
    dies: (typeof actionsMethods)['dies'];
    toDiscard: (typeof actionsMethods)['toDiscard'];
    botLoop: (typeof actionsMethods)['botLoop'];
    // ./play/effects.ts
    badgeToasts: (typeof effectsMethods)['badgeToasts'];
    questToasts: (typeof effectsMethods)['questToasts'];
    pierceFx: (typeof effectsMethods)['pierceFx'];
    blessFx: (typeof effectsMethods)['blessFx'];
    heartBreak: (typeof effectsMethods)['heartBreak'];
    rageEmoji: (typeof effectsMethods)['rageEmoji'];
    rageFx: (typeof effectsMethods)['rageFx'];
    growPop: (typeof effectsMethods)['growPop'];
    sleepPop: (typeof effectsMethods)['sleepPop'];
    confetti: (typeof effectsMethods)['confetti'];
    // ./play/piles.ts
    rebuildPiles: (typeof pilesMethods)['rebuildPiles'];
    syncPile: (typeof pilesMethods)['syncPile'];
    graveKey: (typeof pilesMethods)['graveKey'];
    refreshGrave: (typeof pilesMethods)['refreshGrave'];
    closeGrave: (typeof pilesMethods)['closeGrave'];
    openGrave: (typeof pilesMethods)['openGrave'];
    // ./play/end.ts
    closeOverlay: (typeof endMethods)['closeOverlay'];
    showLog: (typeof endMethods)['showLog'];
    settle: (typeof endMethods)['settle'];
    claimEndReward: (typeof endMethods)['claimEndReward'];
    gameOver: (typeof endMethods)['gameOver'];
}

Object.assign(
    PlayScene.prototype,
    tutorialMethods,
    onlineMethods,
    emotesMethods,
    dayNightMethods,
    hudMethods,
    renderMethods,
    hintsMethods,
    aimMethods,
    inputMethods,
    actionsMethods,
    effectsMethods,
    pilesMethods,
    endMethods,
);
