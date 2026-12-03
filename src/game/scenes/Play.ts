// Partie contre le bot. Le moteur (src/engine.ts) fait les règles ; cette scène dessine l'état et anime ce qui change.
// Zones (portrait) : barre adverse · 2e ligne adverse · 1re ligne adverse · consigne · ta 1re ligne · ta 2e ligne · ta barre · boutons · main.
import * as Phaser from 'phaser';
import { lookaheadAgent } from '../../agents.ts';
import { CARD_BY_ID, CARDS_OF } from '../../cards/index.ts';
import { CONFIG } from '../../config.ts';
import { applyAction, isAimed, attackTargets, autoMulligan, costOf, currentEvent, EVENTS, freeSlots, isAsleep, isDay, isRanged, isReady, heroOf, legalActions, mulligan, newGame, pushTarget, slotFree, RANGED_TAGS, roundOf, setLogger, statsOf, supplyCost, handStats, mulberry32 } from '../../engine.ts';
import { randomDeck } from '../../sim.ts';
import { HERO_BY_ID, HEROES_OF } from '../../heroes.ts';
import { L, EN } from '../../i18n.ts';
import { FACTION, FACTION_IDS } from '../../factions.ts';
import type { Action, Card, Faction, GameState } from '../../types.ts';
import { CardView, RATIO, showPreview, tapOrHold } from '../card.ts';
import { music, sfx } from '../audio.ts';
import { account, call, report } from '../account.ts';
import { addHistory, clearGame, loadGame, saveGame, type OnlineInfo, setHistoryTrophies } from '../session.ts';
import { addGems, collection, LOSS_GEMS, WIN_GEMS } from '../collection.ts';
import { jitter, state } from '../state.ts';
import {
  banner, button, cover, soundButton, fit, floatNum, FONT, FONT_BODY, fx, H, LAND, ms, OX, OY, panel, pill, reducedMotion, roundButton, shake, sparks, text, tween, W, wait, type Button, helpButton , optionsButtons } from '../ui.ts';

type Side = 0 | 1;
/** Main : chaque exemplaire a sa clé « id#n » (n-ième exemplaire de la carte dans la main). */
const cid = (key: string) => key.split('#')[0];
const handKeys = (hand: string[]) => { const n: Record<string, number> = {}; return hand.map((id) => `${id}#${(n[id] = (n[id] ?? -1) + 1)}`); };
const handIndexOf = (hand: string[], key: string) => handKeys(hand).indexOf(key);
const isRangedId = (id: string) => CARD_BY_ID[id].tags.some((t) => RANGED_TAGS.includes(t));
interface Snap { side: Side; cardId: string; atk: number; max: number; left: number; armor: boolean; buff: number; buffAtk: number; poison: number; asleep: boolean }

// ----- mise en page -----
// Portrait (téléphone) : tout en colonne. Paysage (ordinateur) : barres de joueur à gauche, plateau au centre,
// boutons et détail de la carte survolée à droite, main en bas.
const BOARD_CW = LAND ? 116 : 150, HAND_CW = LAND ? 180 : 210, PILE_CW = 96, SHOW_CW = LAND ? 330 : 420;
const SLOT_STEP = BOARD_CW + (LAND ? 30 : 44);
const CX = W / 2;   // centre du plateau
const GLIM = 92;   // icône de Lueur à côté du Cœur (ordinateur)
const Y = LAND
  ? { top: 60, oppBar: 250, oppHero: 66, oppBack: 207, oppFront: 368, hint: 476, meFront: 584, meBack: 745, meHero: 885, meBar: 700, buttons: 0, hand: 1060 }
  : { top: 82 + OY * 0.3, oppBar: 222 + OY * 0.5, oppBack: 450 + OY * 0.7, oppFront: 660 + OY * 0.85, hint: 795 + OY, meFront: 930 + OY * 1.15, meBack: 1140 + OY * 1.3, oppHero: 0, meHero: 0, meBar: 1345 + OY * 1.5, buttons: 1505 + OY * 1.6, hand: 1725 + OY * 1.8 };
/** Position d'un emplacement : 1re ligne (row 0) côté centre, 2e ligne (row 1) côté joueur. */
const slotX = (slot: number) => CX + (slot - (CONFIG.ROW_SIZE - 1) / 2) * SLOT_STEP;
const rowY = (mine: boolean, row: number) => (mine ? (row === 0 ? Y.meFront : Y.meBack) : (row === 0 ? Y.oppFront : Y.oppBack));
/** Barre de joueur : centre et largeur. */
const BAR = LAND ? { x: 295 + OX * 0.5, w: 550, h: 300 } : { x: W / 2, w: 1040, h: 210 };
const DISCARD_X = BAR.x - BAR.w / 2 + (LAND ? 90 : 80), DECK_X = BAR.x + BAR.w / 2 - (LAND ? 90 : 120);
const OPP_HAND = LAND ? { x: CX + SLOT_STEP + BOARD_CW / 2 + 130, y: Y.oppBack - 20 } : { x: W / 2 + 220, y: Y.oppBar + 10 };   // portrait : relatif au centre (tablette plus large)
/** Colonne de droite (paysage) : boutons et détail de carte. */
const RIGHT_X = W - 290 - OX * 0.5;
/** Bandeau de consigne. */
/** Paysage : colonne de gauche, entre les deux barres (2 lignes). Portrait : entre les fronts, seulement pendant une sélection. */
const HINT = LAND ? { x: 295 + OX * 0.5, y: 475, w: 540, h: 120, size: 27 } : { x: 615 + OX, y: 795 + OY, w: 880, h: 62, size: 30 };
const D = { slot: 1, board: 10, bar: 20, pile: 30, hand: 100, lifted: 400, fly: 600 };

/** Ligne du journal du moteur : J1/J2 → Toi/Adv. (en anglais, « You » demande le verbe sans -s : « You play »). */
const YOU_VERB: Record<string, string> = { plays: 'play', moves: 'move', recalls: 'recall', resupplies: 'resupply', swaps: 'swap', is: 'are', dies: 'die' };
function whoSays(m: string, me: number): string {
  return m.replace(/J([12])(?: (\w+))?/g, (_all, n: string, verb?: string) => {
    const mine = Number(n) - 1 === me;
    const name = mine ? L('Toi', 'You') : L('Adv.', 'Opp.');
    if (!verb) return name;
    return `${name} ${EN && mine ? YOU_VERB[verb] ?? verb : verb}`;
  });
}

export class PlayScene extends Phaser.Scene {
  private g!: GameState;
  private me: Side = 0;
  private oppFaction: Faction = 'orcs';
  private selHand: string | null = null;     // id de la carte sélectionnée en main
  private selAtt: number | null = null;      // uid de l'attaquant sélectionné
  private selMove: number | null = null;
  private rewarded = false;                  // gemmes de fin de partie déjà versées
  private pushPreview: { uid: number; x: number; y: number; dir: -1 | 1 | 'v' } | null = null;   // glisser-déposer : créature décalée en aperçu
  private selPower = false;                  // pouvoir de faction armé : toucher un allié pour l'appliquer
  private powerFxUid = -1;                   // créature qui vient de recevoir le pouvoir (pas d'effet de renfort générique)     // uid de la créature à déplacer ou rappeler (placement)
  private recalling = new Set<number>();     // créatures rappelées : elles rejoignent la main au lieu de la défausse
  private busy = false;
  private botRunning = false;
  private log: string[] = [];
  private lastMsg = '';
  private hitFx = 'fx_entaille';

  private creatures = new Map<number, CardView>();
  private hand = new Map<string, CardView>();
  /** Créature posée qui attend sa cible (effet d'entrée « sur une créature ennemie ») : emplacement choisi, fantôme. */
  private aimPlace: { key: string; row: 0 | 1; slot: number; push?: -1 | 1 | 'v'; ghost: CardView } | null = null;
  private pendingUid = -1;
  /** Viseurs rouges posés sur les créatures ciblables (attaque, effet d'entrée, sort, pouvoir). */
  private reticles = new Map<number, Phaser.GameObjects.Container>();                   // créature en vol (posée par l'animation de pose)
  private prev = new Map<number, Snap>();
  private prevHeart: [number, number] | null = null;
  private prevDay: boolean | null = null;
  private known = [new Set<string>(), new Set<string>()];   // cartes en main déjà montrées (pioche animée pour les autres)
  private oppHandShown = 0;
  private discard: [CardView[], CardView[]] = [[], []];
  /** Compteur posé sur chaque défausse (elle se touche pour voir les cartes jouées / perdues). */
  private graveBadge: Phaser.GameObjects.Container[] = [];
  /** Fenêtre « Défausse » ouverte (null : fermée). */
  private graveUi: { objs: Phaser.GameObjects.GameObject[]; side: Side; key: string; scroll: number; zoom: (() => void) | null; off: () => void } | null = null;

  private bgDay!: Phaser.GameObjects.Image;
  private bgNight!: Phaser.GameObjects.Image;
  private turnTxt!: Phaser.GameObjects.Text;
  private phasePill!: ReturnType<typeof pill>;
  private statusPill!: ReturnType<typeof pill>;
  private hint!: Phaser.GameObjects.Text;
  private hintBg!: Phaser.GameObjects.Graphics;
  private bars: { hearts: Phaser.GameObjects.Image[]; heartIcon: Phaser.GameObjects.Container; mana: Phaser.GameObjects.Container; manaTxt: Phaser.GameObjects.Text; deck: Phaser.GameObjects.Container; deckN: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone; power: Phaser.GameObjects.Container }[] = [];
  private oppHand!: Phaser.GameObjects.Container;
  private btnEnd!: Button;
  private btnCancel!: Button;
  private btnCast!: Button;
  private btnRecall!: Button;
  private inserts: Phaser.GameObjects.GameObject[] = [];
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private infoCard: CardView | null = null;
  private supplyTxt!: Phaser.GameObjects.Text;
  private eventBadge: Phaser.GameObjects.Container | null = null;
  private eventShown: string | null = null;
  private infoId = '';

  constructor() { super('play'); }

  /** Partie en ligne en cours (null : contre l'ordinateur) ; `resume` : reprendre la partie sauvegardée. */
  private online: OnlineInfo | null = null;
  /** Partie guidée (tutoriel) : scénario écrit, une étape à la fois. */
  private tuto = false;
  private tutoStep = 0;
  private tutoUi: Phaser.GameObjects.GameObject[] = [];
  /** Une carte de la main est en train d'être glissée (curseur poing fermé). */
  private dragCur = false;
  /** Repère doré (cercle + flèche) : il suit chaque sous-étape (carte, puis emplacement, puis cible…). */
  private tutoPtr: { ring: Phaser.GameObjects.Arc; arrow: Phaser.GameObjects.Triangle; at: string } | null = null;
  /** Portrait de chaque héros (centre, rayon) : l'anneau du temps de tour s'y dessine. */
  private avatarAt: { x: number; y: number; r: number; gx: number; gy: number }[] = [];
  /** Temps par tour (en ligne) : fin du tour en cours (horloge locale) et camp concerné. */
  private turnEndsAt = 0;
  /** Fin de la transition Jour / Nuit en cours : l'adversaire attend qu'elle soit finie pour jouer. */
  private cycleUntil = 0;
  /** L'adversaire ne joue pas avant cette heure : transition, carte d'événement et « +1 / −1 » des cartes terminés. */
  private botHoldUntil = 0;
  private clockSide: Side | null = null;
  private clockUi: { ring: Phaser.GameObjects.Graphics; glass: Phaser.GameObjects.Image; secs: Phaser.GameObjects.Text; lastTick: number } | null = null;
  /** Partie contre l'ordinateur déclarée au serveur (réponse : trophées). */
  /** Date de la partie dans l'historique (pour y noter les trophées). */
  private histDate = '';
  private botReport: Promise<{ ok: boolean; data: Record<string, unknown> } | null> | null = null;
  private start: { resume?: boolean; code?: string } = {};
  private recorded = false;
  init(data: { resume?: boolean; code?: string; tuto?: boolean }) { this.start = data ?? {}; this.tuto = !!data?.tuto; this.tutoStep = 0; }

  // =====================================================================================================
  // Mise en place
  // =====================================================================================================
  create() {
    this.creatures = new Map(); this.hand = new Map(); this.prev = new Map(); this.discard = [[], []]; this.graveBadge = []; this.graveUi = null; this.infoCard = null; this.infoId = ''; this.eventBadge = null; this.eventShown = null;
    this.known = [new Set(), new Set()]; this.oppHandShown = 0; this.inserts = []; this.overlay = [];
    this.prevHeart = null; this.prevDay = null; this.selHand = null; this.selAtt = null; this.selMove = null; this.selPower = false; this.rewarded = false; this.recalling = new Set(); this.busy = true; this.botRunning = false;
    this.cameras.main.fadeIn(250, 5, 6, 10);
    this.events.once('shutdown', () => { this.closeGrave(); delete document.body.dataset.cur; });   // hors bataille : gantelet doré
    this.dragCur = false;
    music.play('battle');
    this.input.dragDistanceThreshold = 16;

    this.bgDay = cover(this, 'plateau_jour', -20);
    this.bgNight = cover(this, 'plateau_nuit', -19).setAlpha(0);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.25).setDepth(-18);

    // haut d'écran
    this.online = null; this.recorded = false; this.botReport = null; this.clockUi = null; this.clockSide = null; this.avatarAt = []; this.eventCardClose = null; this.gReal = null;
    // ← : retour au menu (la partie reste sauvegardée et reprend au prochain lancement) ; drapeau : capituler
    roundButton(this, 72, Y.top, '←', () => { this.busy = true; this.scene.start('menu'); }).setDepth(D.bar);
    roundButton(this, LAND ? 550 : W - 72, LAND ? Y.top : Y.top + 130, '⚑', () => this.askConcede()).setDepth(D.bar).setScale(0.75);
    if (LAND) optionsButtons(this, 450, Y.top, { scale: 0.75, depth: D.bar, gap: 100 / 0.75 });
    else optionsButtons(this, 182, Y.top, { scale: 0.75, depth: D.bar });
    this.turnTxt = text(this, LAND ? 150 : 360, Y.top, '', 46).setOrigin(0, 0.5).setDepth(D.bar);
    this.phasePill = pill(this, LAND ? RIGHT_X - 130 : W - 360, Y.top, '').setDepth(D.bar);
    this.statusPill = pill(this, LAND ? RIGHT_X + 130 : W - 130, Y.top, '').setDepth(D.bar);

    // emplacements de plateau
    for (const mine of [false, true]) for (const row of [0, 1]) {
      for (let i = 0; i < CONFIG.ROW_SIZE; i++) this.add.image(slotX(i), rowY(mine, row), 'emplacement').setDisplaySize(BOARD_CW, BOARD_CW * 4 / 3).setAlpha(row === 0 ? 0.55 : 0.35).setDepth(D.slot);
      text(this, slotX(0) - SLOT_STEP * 0.5 - (LAND ? 10 : 40), rowY(mine, row), row === 0 ? L('1re\nligne', 'front\nrow') : L('2e\nligne', 'back\nrow'), 24, '#8a8270', { align: 'center' }).setOrigin(1, 0.5).setDepth(D.slot);
    }
    // bandeau de consigne : une seule ligne, dans sa propre zone entre les deux fronts
    this.hintBg = this.add.graphics().setDepth(D.bar - 1);
    this.hintBg.fillStyle(0x0b0d14, 0.82).fillRoundedRect(HINT.x - HINT.w / 2, HINT.y - HINT.h / 2, HINT.w, HINT.h, 16);
    this.hintBg.lineStyle(3, 0xf0c24b, 0.55).strokeRoundedRect(HINT.x - HINT.w / 2, HINT.y - HINT.h / 2, HINT.w, HINT.h, 16);
    this.hint = text(this, HINT.x, HINT.y, '', HINT.size, '#f0c24b', { align: 'center', wordWrap: LAND ? { width: HINT.w - 36 } : undefined }).setDepth(D.bar).setInteractive();
    this.hint.on('pointerup', () => this.showLog());
    this.turnTxt.setInteractive({ useHandCursor: true }).on('pointerup', () => this.showLog());   // journal de la partie

    // main : tablette
    const tab = this.add.image(CX, Y.hand + (LAND ? 70 : 120), 'tablette_main').setDepth(D.hand - 5);
    tab.setScale((LAND ? 1240 : 1100) / tab.width, (LAND ? 200 : 300) / tab.height);

    // boutons
    const bp = LAND
      ? { cancel: [RIGHT_X, 850, 360], cast: [RIGHT_X, 730, 360], end: [RIGHT_X, 610, 420] }
      : { cancel: [180 + OX, Y.buttons, 310], cast: [520 + OX, Y.buttons, 330], end: [860 + OX, Y.buttons, 400] };
    this.btnCancel = button(this, bp.cancel[0], bp.cancel[1], bp.cancel[2], L('Annuler', 'Cancel'), () => { this.selHand = null; this.selAtt = null; this.selMove = null; this.selPower = false; this.refresh(); }).setDepth(D.bar);
    this.btnCast = button(this, bp.cast[0], bp.cast[1], bp.cast[2], L('Lancer', 'Cast'), () => { if (this.selHand) this.playCard(this.selHand, {}); }, true).setDepth(D.bar);
    this.btnRecall = button(this, bp.cast[0], bp.cast[1], bp.cast[2], L(`Rappeler · ${CONFIG.RECALL_COST}`, `Recall · ${CONFIG.RECALL_COST}`), () => this.recallSelected()).setDepth(D.bar);
    this.btnEnd = button(this, bp.end[0], bp.end[1], bp.end[2], L('Fin', 'End'), () => this.endPhase(), true).setDepth(D.bar);
    [this.btnCancel, this.btnCast, this.btnRecall, this.btnEnd].forEach((b) => b.setVisible(false));   // affichés au 1er rendu
    if (LAND) this.buildInfoPanel();

    this.startGame();
  }

  private startGame() {
    if (this.tuto) { this.startTuto(); return; }
    const saved = this.start.resume ? loadGame() : null;
    if (saved) { this.restore(saved); return; }
    if (this.start.code) { void this.startOnline(this.start.code); return; }
    // 1 contre 1 : la faction adverse est tirée au hasard parmi toutes (miroir possible : Orcs contre Orcs)
    this.oppFaction = FACTION_IDS[Math.floor(state.rng() * FACTION_IDS.length)];
    const oppDeck = randomDeck(this.oppFaction, state.rng).cards;   // l'adversaire pioche dans toute sa faction
    this.me = state.rng() < 0.5 ? 0 : 1;
    const oh = HEROES_OF(this.oppFaction), oppHero = oh[Math.floor(state.rng() * oh.length)].id;
    this.g = newGame(this.me === 0 ? state.deck : oppDeck, this.me === 0 ? oppDeck : state.deck, state.rng,
      this.me === 0 ? [state.hero, oppHero] : [oppHero, state.hero]);
    this.log = [this.me === 0 ? L('Tu commences.', 'You go first.') : L("L'adversaire commence.", 'Your opponent goes first.')];
    autoMulligan(this.g, (1 - this.me) as Side, state.rng);
    this.buildBars();
    this.showMulligan(() => {
      void this.refresh().then(() => {
        banner(this, L(`Jour · ${this.me === 0 ? 'Tu commences !' : "L'adversaire commence"}`, `Day · ${this.me === 0 ? 'You go first!' : 'Opponent goes first'}`), 'i_jour');
        this.busy = false;
        void this.botLoop();
      });
    });
  }

  // =====================================================================================================
  // Partie guidée (première connexion) : scénario écrit qui fait voir toutes les actions
  // =====================================================================================================
  private static TUTO: { text: string; extra?: boolean; cont?: boolean; at?: string; zones?: string[]; skip?: (g: GameState, me: Side) => boolean; allow?: (a: Action, g: GameState, me: Side) => boolean; enter?: (g: GameState, me: Side) => void }[] = [
    { text: L('Bienvenue sur le champ de bataille ! Ton but : détruire le Cœur adverse (en haut). Ici, il ne lui reste que 2 PV.', 'Welcome to the battlefield! Your goal: destroy the enemy Heart (at the top). Here, it only has 2 HP left.'), cont: true, at: 'coeurAdv' },
    { text: L('Tu joues tes cartes avec la Lueur ★ (1 au premier tour, une de plus à chaque tour). Pose l’Archer novice en 2e ligne : en arrivant, il tire sur la créature ennemie de ton choix.', `You pay for your cards with Glimmer ★ (1 on the first turn, one more each turn). Place the ${CARD_BY_ID.h_archer_novice.name} in the back row: when it arrives, it shoots the enemy creature of your choice.`), at: 'main:h_archer_novice', zones: ['main:h_archer_novice', 'videsMoi1'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_archer_novice' && a.row === 1 && a.slot !== CONFIG.ROW_SIZE - 1 },
    { text: L('Une créature qui vient d’arriver dort (zzz) : elle attaquera au prochain tour. Tes Gardes aussi dorment au tout premier tour. Termine ton tour.', 'A creature that just arrived is asleep (zzz): it will attack next turn. Your Guards are asleep on the very first turn too. End your turn.'), at: 'fin', zones: ['fin'], allow: (a) => a.type === 'endTurn' },
    { text: L('À toi ! Attaque au corps à corps : touche ton Garde entouré d’or, puis le Garde adverse. Les deux se rendent les coups (riposte).', 'Your turn! Melee attack: tap your Guard circled in gold, then the enemy Guard. Both hit each other (retaliation).'), at: 'monGarde', zones: ['mesMelee', 'ennemis'],
      allow: (a, g, me) => a.type === 'attack' && typeof a.target === 'number' && !isRanged(g.players[me].board[a.attacker]) },
    { text: L('Ton Archer est un tireur (badge bleu) : il tire depuis la 2e ligne sur n’importe quelle cible, sans riposte. Abats le dernier Garde.', 'Your Archer is a ranged unit (blue badge): it shoots from the back row at any target, with no retaliation. Take down the last Guard.'), at: 'archer', zones: ['archer', 'ennemis'],
      allow: (a, g, me) => a.type === 'attack' && typeof a.target === 'number' && isRanged(g.players[me].board[a.attacker]) },
    { text: L('Ton héros a un pouvoir, une fois par tour. Touche le portrait de Dame Aube, puis ton Garde qui n’a pas encore attaqué : +1/+1.', `Your hero has a power, once per turn. Tap ${HERO_BY_ID.h_aube.name}’s portrait, then your Guard that hasn’t attacked yet: +1/+1.`), at: 'portrait', zones: ['portrait', 'mesMeleeLibres'],
      allow: (a, g, me) => a.type === 'power' && a.idx !== undefined && !!g.players[me].board[a.idx] && !g.players[me].board[a.idx].attacked && !isRanged(g.players[me].board[a.idx]) },
    { text: L('Chez l’adversaire, une colonne entière (1re et 2e ligne) est vide : c’est une brèche ! Son Cœur est à portée : frappe-le avec ton Garde renforcé. Chaque coup retire 1 PV.', 'On your opponent’s side, a whole column (front and back row) is empty: that’s a breach! Their Heart is in reach: hit it with your boosted Guard. Each hit takes 1 HP.'), at: 'coeurAdv', zones: ['mesMeleeLibres', 'coeurAdv'],
      allow: (a) => a.type === 'attack' && a.target === 'heart' },
    { text: L('Plus personne ne peut agir et plus de Lueur : termine ton tour.', 'Nobody can act and you’re out of Glimmer: end your turn.'), at: 'fin', zones: ['fin'], allow: (a) => a.type === 'endTurn' },
    { text: L('L’orc a posé une Brute avec Rempart (le petit mur) : tant qu’un Rempart est là, personne ne peut viser le Cœur. Il faut l’abattre d’abord. (Lueur bonus pour ce tutoriel.)', `The orc played a ${CARD_BY_ID.o_brute.name} with Bulwark (the little wall): while a Bulwark stands, nobody can target the Heart. You have to take it down first. (Bonus Glimmer for this tutorial.)`), cont: true, at: 'rempart',
      enter: (g, me) => { g.players[me].mana = 6; } },
    { text: L('Les sorts agissent tout de suite. Lance le Javelot sur la Brute (3 dégâts).', `Spells take effect right away. Cast the ${CARD_BY_ID.h_s_javelot.name} on the ${CARD_BY_ID.o_brute.name} (3 damage).`), at: 'main:h_s_javelot', zones: ['main:h_s_javelot', 'ennemis', 'lancer'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_s_javelot' },
    { text: L('Attention : chez toi aussi une colonne est vide (panneau ⚠ sur ton portrait), ton Cœur est exposé ! Pose le Milicien dans cette colonne pour la boucher.', `Careful: one of your columns is empty too (⚠ sign on your portrait), your Heart is exposed! Place the ${CARD_BY_ID.h_milicien.name} in that column to plug it.`), at: 'main:h_milicien', zones: ['main:h_milicien', 'brecheMoi'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_milicien' && a.slot !== undefined && !g.players[me].board.some((c) => c.slot === a.slot) },
    // il peut rester un trou (deux colonnes vides) : on apprend alors à déplacer une créature d'une colonne pleine
    { text: L('Il reste une colonne vide ! Déplace une créature d’une colonne qui en a deux vers le trou (un déplacement par tour, à la place de son attaque).', 'There’s still an empty column! Move a creature from a column that has two into the gap (one move per turn, instead of its attack).'), at: 'brecheMoi', zones: ['mesDoublees', 'brecheMoi'], extra: true,
      skip: (g, me) => PlayScene.tutoBreach(g, me) === undefined,
      allow: (a, g, me) => { const b = g.players[me].board; const c = b[(a as { idx?: number }).idx ?? -1]; return a.type === 'move' && !!c && !b.some((x) => x.slot === a.slot) && b.some((x) => x !== c && x.slot === c.slot); } },
    { text: L('Plus de cartes utiles ? Le Ravitaillement fait piocher 1 carte pour 2 Lueur, une fois par tour. Touche ta pioche.', 'Out of useful cards? Supply draws 1 card for 2 Glimmer, once per turn. Tap your deck.'), at: 'pioche', zones: ['pioche'], allow: (a) => a.type === 'supply' },
    { text: L('La voie est libre : achève le Cœur adverse avec une créature qui peut encore attaquer !', 'The way is clear: finish off the enemy Heart with a creature that can still attack!'), at: 'coeurAdv', allow: () => true },
  ];

  /** Première colonne vide chez moi (brèche), ou undefined. */
  private static tutoBreach(g: GameState, me: Side) { const b = g.players[me].board; return Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find((i) => !b.some((c) => c.slot === i)); }

  /** Zones touchables de l'étape en cours (cercles) ; null = tout est permis. */
  /** Zones cliquables pendant le tuto ; le bouton retour (←) répond toujours : on peut quitter la partie guidée
   *  quand on veut (sans rien gagner, elle ne rapporte rien tant qu'elle n'est pas finie). */
  private tutoZones(): { x: number; y: number; r: number }[] | null {
    if (this.overlay.length) return null;   // fenêtre ouverte (capituler, journal…) : elle répond normalement
    const z = this.tutoZonesStep();
    // toujours actifs : retour au menu, lexique, son, capituler (ordinateur) ; menu d'options et capituler (téléphone)
    const top = LAND ? [72, 350, 450, 550].map((x) => ({ x, y: Y.top, r: 55 })) : [{ x: 72, y: Y.top, r: 70 }, { x: 182, y: Y.top, r: 60 }, { x: W - 72, y: Y.top + 130, r: 60 }];
    return z ? [...z, ...top] : null;
  }

  private tutoZonesStep(): { x: number; y: number; r: number }[] | null {
    const st = PlayScene.TUTO[this.tutoStep];
    if (this.g.winner !== null) return null;   // partie finie : l'écran de fin (Rejouer, Menu) doit répondre
    if (!st || this.g.active !== this.me) return [];
    if (st.cont) return [];                    // lecture : seul « Continuer » (au-dessus du calque) répond
    // seul l'endroit montré par le repère doré répond (les boutons système du haut sont ajoutés par tutoZones)
    const w = this.tutoWhere();
    if (!w) return [];
    // carte en main : zone resserrée sur son centre, les cartes voisines se chevauchent sur les bords
    const inHand = !this.selHand && !!st.at?.startsWith('main:');
    return [inHand ? { ...w, r: HAND_CW * 0.4 } : w];
  }

  /** Calque invisible par-dessus le jeu : il avale tout appui hors des zones de l'étape (le tutoriel guide pas à pas). */
  private tutoBlocker() {
    this.input.setTopOnly(true);
    const z = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1400);
    z.setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), (_area: unknown, x: number, y: number) => {
      const ok = this.tutoZones();
      if (ok === null) return false;                                     // jeu libre : le calque laisse tout passer
      return !ok.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r * c.r);   // dans une zone : on laisse passer
    });
    z.on('pointerdown', () => { if (this.tutoZones() !== null && !this.busy && this.g.active === this.me) sfx('nope'); });
  }

  /** Mise en place du tutoriel : Humains contre Orcs, mains et Cœur adverse choisis. */
  private startTuto() {
    const deck = (f: Faction) => CARDS_OF[f].filter((c) => c.basic && c.collectible).map((c) => c.id).concat(CARDS_OF[f].filter((c) => c.basic && c.collectible).map((c) => c.id));
    this.me = 0; this.oppFaction = 'orcs';
    const prevFaction = state.faction; state.faction = 'humains';   // décor et cadres humains le temps du tutoriel
    this.events.once('shutdown', () => { state.faction = prevFaction; });
    this.g = newGame(deck('humains'), deck('orcs'), mulberry32(7), ['h_aube', HEROES_OF('orcs')[0].id]);
    const g = this.g;
    g.events = [];
    g.players[0].hand = ['h_archer_novice', 'h_s_javelot', 'h_milicien'];
    g.players[1].hand = ['o_brute', 'o_grunt', 'o_gobelin'];
    g.players[1].heart = 2;
    g.players[0].board = g.players[0].board.filter((c) => c.slot !== CONFIG.ROW_SIZE - 1);   // colonne de droite vide : à boucher plus tard
    this.log = [L('Partie guidée.', 'Guided game.')];
    this.buildBars();
    this.tutoBlocker();
    void this.refresh().then(() => { this.busy = false; this.tutoShow(); });
  }

  /** L'adversaire du tutoriel : ne fait rien, sauf poser sa Brute (Rempart) à son 2e tour. */
  private tutoOpp(): Action {
    const g = this.g, opp = g.players[1 - this.me];
    const i = opp.hand.indexOf('o_brute');
    if (g.turn >= 3 && i >= 0 && !opp.board.some((c) => c.row === 0 && c.slot === 1)) return { type: 'play', handIdx: i, row: 0, slot: 1 };
    return { type: 'endTurn' };
  }

  private tutoAllows(a: Action) {
    const st = PlayScene.TUTO[this.tutoStep];
    if (!st || st.cont) return !st;   // étape « Continuer » : on lit d'abord
    return !st.allow || st.allow(a, this.g, this.me);
  }

  private tutoAfter() {
    const st = PlayScene.TUTO[this.tutoStep];
    if (!st || st.cont || this.tutoStep === PlayScene.TUTO.length - 1) return;
    this.tutoNext();
  }

  private tutoNext() {
    this.tutoStep++;
    // étape qui attend le tour suivant : on patiente pendant le tour adverse
    const wait = () => { if (!this.scene.isActive() || this.g.winner !== null) return; if (this.g.active !== this.me || this.busy) { this.time.delayedCall(300, wait); return; } this.tutoShow(); };
    this.tutoUi.forEach((o) => o.destroy()); this.tutoUi = [];
    this.tutoPoint();
    wait();
  }

  /** Bulle de la guide (Dame Aube) et repère doré qui pulse sur ce qu'il faut toucher. */
  private tutoShow() {
    this.tutoUi.forEach((o) => o.destroy()); this.tutoUi = [];
    const st = PlayScene.TUTO[this.tutoStep];
    if (!st) return;
    if (st.skip?.(this.g, this.me)) { this.tutoStep++; this.tutoShow(); return; }
    st.enter?.(this.g, this.me);
    if (st.enter) void this.refresh();
    const tgt = this.tutoTarget(st.at);
    // bulle : en bas si la cible est en haut, et inversement
    // ordinateur : sur la barre adverse (colonne de gauche, sans intérêt pendant le tutoriel), jamais sur le plateau
    // ni sur l'aperçu de carte à droite ; téléphone : en haut ou en bas
    const bw = LAND ? BAR.w : 1000, bh = LAND ? 280 : 250, top = !tgt || tgt.y > H / 2;
    const bx = LAND ? BAR.x : W / 2, by = LAND ? Y.oppBar + 5 : (top ? 330 + OY * 0.4 : H - 520 - OY);
    // étape facultative (« extra ») : elle garde le numéro de la précédente et ne compte pas dans le total
    const num = PlayScene.TUTO.slice(0, this.tutoStep + 1).filter((x) => !x.extra).length, tot = PlayScene.TUTO.filter((x) => !x.extra).length;
    const box = this.add.container(bx, by).setDepth(1500);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.5).fillRoundedRect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 26);
    bg.fillStyle(0x161b27, 0.97).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 26).lineStyle(5, 0xf0c24b, 1).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 26);
    const av = this.add.image(-bw / 2 + 80, -bh / 2 + (LAND ? 62 : 10), 'avatar_h_aube').setDisplaySize(136, 136);   // ordinateur : sous le bouton retour
    const ring = this.add.circle(0, 0, 1).setVisible(false);
    const n = text(this, -bw / 2 + 160, -bh / 2 + 34, L(`Tutoriel · ${num}/${tot}`, `Tutorial · ${num}/${tot}`), 24, '#f0c24b').setOrigin(0, 0.5);
    const tx = this.add.text(-bw / 2 + 160, -bh / 2 + 60, st.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: LAND ? '25px' : '32px', color: '#f3ead8', wordWrap: { width: bw - 190 }, lineSpacing: 4 }).setOrigin(0, 0);
    fit(tx, bw - 190, bh - (st.cont ? 140 : 80), LAND ? 25 : 32, 16);
    box.add([bg, ring, av, n, tx]);
    if (st.cont) {
      const b = button(this, bw / 2 - 150, bh / 2 - 46, 240, L('Continuer', 'Continue'), () => this.tutoNext(), true, 80);
      box.add(b);
    }
    box.setAlpha(0); this.tweens.add({ targets: box, alpha: 1, y: { from: by + 20, to: by }, duration: 250, ease: 'Cubic.out' });
    this.tutoUi.push(box);
    this.tutoPoint();
  }

  /** Où toucher maintenant : dépend de l'étape ET de ce qui est déjà sélectionné. */
  private tutoWhere(): { x: number; y: number; r: number } | null {
    const st = PlayScene.TUTO[this.tutoStep];
    const g = this.g;
    if (!st || g.winner !== null) return null;
    if (st.cont) return this.tutoTarget(st.at);
    if (g.active !== this.me || this.busy) return null;
    const me = g.players[this.me], opp = g.players[1 - this.me];
    const R = Math.max(80, BOARD_CW * 0.75);
    const at = (c?: { uid: number }) => { const v = c && this.creatures.get(c.uid); return v ? { x: v.x, y: v.y, r: R } : null; };
    const slot = (row: number, sl: number) => ({ x: slotX(sl), y: rowY(true, row), r: R });
    const t = this.validTargets();
    const targetsOf = opp.board.filter((c) => t.creatures.has(c.uid)).concat(me.board.filter((c) => t.creatures.has(c.uid)));
    // cible à privilégier : le Rempart s'il y en a un (c'est lui qu'il faut abattre), sinon la première
    const bestTarget = () => at(targetsOf.find((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart')) ?? targetsOf[0]);
    const heart = () => this.tutoTarget('coeurAdv');
    const breach = Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find((i) => !me.board.some((c) => c.slot === i));
    if (this.aimPlace || this.selPower) return bestTarget();
    if (st.at === 'brecheMoi' && this.selMove !== null) return breach === undefined ? null : slot(0, breach);
    if (this.selAtt !== null) return st.at === 'coeurAdv' && t.heart ? heart() : t.heart && !targetsOf.length ? heart() : bestTarget();
    // mauvaise carte prise en main : on ramène vers la bonne
    if (this.selHand && st.at?.startsWith('main:') && cid(this.selHand) !== st.at.slice(5)) return this.tutoTarget(st.at);
    if (this.selHand) {
      const c = CARD_BY_ID[cid(this.selHand)];
      if (c.kind === 'spell') return c.target === 'none' ? { x: this.btnCast.x, y: this.btnCast.y, r: 120 } : bestTarget();
      if (st.zones?.includes('brecheMoi')) return breach === undefined ? null : slot(0, breach);
      for (let sl = 0; sl < CONFIG.ROW_SIZE - 1; sl++) if (!me.board.some((x) => x.row === 1 && x.slot === sl)) return slot(1, sl);
      return null;
    }
    // rien de sélectionné : ce qu'il faut toucher en premier
    const readyMelee = me.board.find((c) => !isRanged(c) && isReady(g, c, this.me));
    switch (st.at) {
      case 'monGarde': return at(readyMelee);
      case 'archer': return at(me.board.find((c) => isRanged(c) && isReady(g, c, this.me)));
      case 'coeurAdv': return st.zones ? at(readyMelee) : at(me.board.find((c) => isReady(g, c, this.me))) ?? this.tutoTarget('fin');   // plus personne pour frapper : finir le tour
      case 'brecheMoi': {
        // la créature la plus proche de la brèche qui peut encore bouger
        const mv = me.board.filter((c) => c.movedTurn !== g.turn && !c.attacked && me.board.some((x) => x !== c && x.slot === c.slot)).sort((a, b) => Math.abs(a.slot - (breach ?? 0)) - Math.abs(b.slot - (breach ?? 0)));
        return at(mv[0]);
      }
      default: return this.tutoTarget(st.at);
    }
  }

  /** Place (ou déplace) le repère doré sur `tutoWhere()`. */
  private tutoPoint() {
    if (!this.tuto) return;
    const w = this.tutoWhere();
    const key = w ? `${Math.round(w.x)},${Math.round(w.y)},${Math.round(w.r)}` : '';
    if (this.tutoPtr && this.tutoPtr.at === key) return;
    if (this.tutoPtr) { this.tweens.killTweensOf([this.tutoPtr.ring, this.tutoPtr.arrow]); this.tutoPtr.ring.destroy(); this.tutoPtr.arrow.destroy(); this.tutoPtr = null; }
    if (!w) return;
    const ring = this.add.circle(w.x, w.y, w.r).setStrokeStyle(8, 0xffd75a).setDepth(1490);
    const arrow = this.add.triangle(w.x, w.y - w.r - 40, 0, 0, 56, 0, 28, 40, 0xffd75a).setStrokeStyle(4, 0x3b2604).setDepth(1491);
    this.tweens.add({ targets: ring, scale: { from: 1, to: 1.12 }, alpha: { from: 1, to: 0.55 }, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: arrow, y: arrow.y - 18, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tutoPtr = { ring, arrow, at: key };
  }

  /** Position de ce que la guide montre. */
  private tutoTarget(at?: string): { x: number; y: number; r: number } | null {
    if (!at) return null;
    const g = this.g, me = g.players[this.me], opp = g.players[1 - this.me];
    const cv = (v?: Phaser.GameObjects.Container) => (v ? { x: v.x, y: v.y, r: Math.max(80, BOARD_CW * 0.75) } : null);
    if (this.aimPlace && at.startsWith('main:')) { const c = opp.board[0]; return cv(c ? this.creatures.get(c.uid) : undefined); }   // carte posée : le repère passe sur les cibles
    if (at.startsWith('main:')) { const id = at.slice(5); const k = [...this.hand.keys()].find((x) => cid(x) === id); return cv(k ? this.hand.get(k) : undefined); }
    if (at === 'coeurAdv') { const h = this.bars[1 - this.me]?.heartIcon; return h ? { x: h.x, y: h.y, r: 70 } : null; }
    if (at === 'portrait') { const a = this.avatarAt[this.me]; return a ? { x: a.x, y: a.y, r: a.r + 16 } : null; }
    if (at === 'fin') return { x: this.btnEnd.x, y: this.btnEnd.y, r: 120 };
    if (at === 'pioche') { const d = this.bars[this.me]?.deck; return d ? { x: d.x, y: d.y, r: 90 } : null; }
    if (at === 'archer') { const c = me.board.find((x) => isRanged(x)); return cv(c ? this.creatures.get(c.uid) : undefined); }
    if (at === 'monGarde') { const c = me.board.find((x) => !isRanged(x) && !x.attacked); return cv(c ? this.creatures.get(c.uid) : undefined); }
    if (at === 'brecheMoi') { const sl = Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find((i) => !me.board.some((c) => c.slot === i)); return sl === undefined ? null : { x: slotX(sl), y: rowY(true, 0), r: BOARD_CW * 0.75 }; }
    if (at === 'rempart') { const c = opp.board.find((x) => CARD_BY_ID[x.cardId].keywords.includes('rempart')); return cv(c ? this.creatures.get(c.uid) : undefined); }
    return null;
  }

  /** Main de départ : touche les cartes à remplacer, puis « Garder ». */
  /** Reprise d'une partie sauvegardée (rechargement de la page). */
  private restore(sv: NonNullable<ReturnType<typeof loadGame>>) {
    if (sv.online) { void this.startOnline(sv.online.code); return; }   // en ligne : le serveur fait foi
    this.g = sv.g; this.me = sv.me; this.oppFaction = sv.oppFaction; this.log = sv.log; this.online = null;
    this.begin(L('Partie reprise', 'Game resumed'));
  }

  /** Affiche le plateau puis lance l'adversaire (ordinateur ou joueur en ligne). */
  private begin(msg: string) {
    if (this.online) this.time.addEvent({ delay: 100, loop: true, callback: () => this.tickClock() });
    this.buildBars();
    void this.refresh().then(() => {
      banner(this, `${isDay(this.g) ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${msg}`, isDay(this.g) ? 'i_jour' : 'i_nuit');
      this.busy = false;
      if (this.g.winner !== null) { this.gameOver(); return; }
      if (this.online) void this.onlineLoop(); else void this.botLoop();
    });
  }

  /** Partie en ligne : état initial + coups déjà joués, reçus du serveur ; puis attente des coups adverses. */
  private async startOnline(code: string) {
    let r = await call(`room/state?code=${code}&v=0`).catch(() => null);
    // main de départ en ligne : choix des cartes à remplacer, puis attente de l'adversaire
    if (r?.ok && r.data.status === 'mulligan') {
      if (!r.data.mullDone) {
        const idx = await new Promise<number[]>((res) => this.showMulligan(() => undefined, { hand: r!.data.hand as string[], send: res }));
        await call(`room/mulligan?code=${code}`, 'POST', { idx }).catch(() => null);
      }
      const wt = text(this, W / 2, H / 2, L('En attente de l’adversaire…', 'Waiting for your opponent…'), 48, '#f0c24b').setDepth(1200);
      this.tweens.add({ targets: wt, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
      while (r?.ok && r.data.status === 'mulligan' && this.scene.isActive()) r = await call(`room/state?code=${code}&v=0`).catch(() => null);
      wt.destroy();
      if (!this.scene.isActive()) return;
    }
    if (!r?.ok || !r.data.start) { this.scene.start('menu'); return; }
    const d = r.data as unknown as { seat: 0 | 1; version: number; start: GameState; actions: { seat: number; action: Action }[]; players: { pseudo: string; faction: Faction; seat: number }[] };
    this.g = d.start; this.me = d.seat;
    const opp = d.players.find((p) => p.seat !== d.seat)!;
    this.oppFaction = opp.faction;
    for (const a of d.actions) { setLogger(null); applyAction(this.g, a.action as Action); }
    this.online = { code, seat: d.seat, version: 1 + d.actions.length, opp: opp.pseudo };
    this.syncClock(r.data.turnLeft);
    this.log = [L(`Partie en ligne contre ${opp.pseudo}.`, `Online game vs. ${opp.pseudo}.`), this.me === 0 ? L('Tu commences.', 'You go first.') : L(`${opp.pseudo} commence.`, `${opp.pseudo} goes first.`)];
    this.persist();
    this.begin(this.g.active === this.me ? L('À toi de jouer !', 'Your turn!') : L(`Tour de ${opp.pseudo}`, `${opp.pseudo}’s turn`));
  }

  /** Attente des coups de l'adversaire en ligne (requête longue), joués avec les mêmes animations que le bot. */
  private async onlineLoop() {
    const g = this.g, on = this.online!;
    while (this.game0() === g && this.scene.isActive() && g.winner === null) {
      const r = await call(`room/state?code=${on.code}&v=${on.version}`).catch(() => null);
      if (this.game0() !== g || !this.scene.isActive()) return;
      if (!r?.ok) { await wait(this, 2000); continue; }
      // coup n° k de la réponse = version from + k + 1 ; déjà vu (version ≤ la mienne) : ignoré
      const acts = (r.data.actions ?? []) as { seat: number; action: Action | { type: 'concede' } }[];
      const from = Number(r.data.from ?? on.version);
      for (let k = 0; k < acts.length; k++) {
        const ver = from + k + 1, a = acts[k];
        if (ver <= on.version) continue;
        if (a.action.type === 'concede') { g.winner = (1 - a.seat) as Side; g.endReason = a.seat === this.me ? 'abandon' : `${on.opp} abandonne`; on.version = ver; this.persist(); this.gameOver(); return; }
        // mon coup : déjà joué ici (sauf fin de tour jouée d'office par le serveur, temps écoulé)
        if (a.seat === this.me && !(a as { timeout?: boolean }).timeout) { on.version = Math.max(on.version, ver); continue; }
        if ((a as { timeout?: boolean }).timeout) this.log.push(a.seat === this.me ? L('Temps écoulé : ton tour est fini.', 'Time’s up: your turn is over.') : L(`Temps écoulé pour ${on.opp}.`, `Time’s up for ${on.opp}.`));
        while (this.busy || Date.now() < Math.max(this.cycleUntil, this.botHoldUntil)) await wait(this, 100);
        if (ver <= on.version) continue;
        this.busy = true;
        await this.perform(a.action as Action, true);
        on.version = ver;
        this.persist();
        this.busy = false;
      }
      this.syncClock(r.data.turnLeft);
    }
  }

  /** Sauvegarde de la partie (reprise après rechargement). */
  private persist() {
    if (!this.g || this.tuto) return;
    if (this.g.winner !== null) { clearGame(); return; }
    saveGame({ g: this.g, me: this.me, oppFaction: this.oppFaction, log: this.log.slice(-60), online: this.online ?? undefined });
  }

  /** Capituler : confirmation, puis défaite immédiate. */
  private askConcede() {
    if (this.overlay.length || !this.g || this.g.winner !== null) return;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.75).setDepth(1100).setInteractive();
    const bg = panel(this, W / 2, H / 2, 760, 420).setDepth(1101);
    const t = text(this, W / 2, H / 2 - 110, L('Capituler ?', 'Surrender?'), 70, '#ff8a80').setDepth(1102);
    const sub = text(this, W / 2, H / 2 - 20, L('La partie compte comme une défaite.', 'The game counts as a defeat.'), 32, '#d8cfbd').setDepth(1102);
    fit(sub, 660, 50, 32, 18);
    const yes = button(this, W / 2 - 170, H / 2 + 100, 300, L('Capituler', 'Surrender'), () => { this.closeOverlay(); void this.concede(); }).setDepth(1102);
    const no = button(this, W / 2 + 170, H / 2 + 100, 300, L('Continuer', 'Continue'), () => this.closeOverlay(), true).setDepth(1102);
    dim.on('pointerup', () => this.closeOverlay());
    this.overlay = [dim, bg, t, sub, yes, no];
  }
  private async concede() {
    if (this.online) await call(`room/act?code=${this.online.code}`, 'POST', { action: { type: 'concede' } }).catch(() => null);
    this.g.winner = (1 - this.me) as Side;
    this.g.endReason = 'abandon';
    this.persist();
    this.gameOver();
  }

  /** Main de départ. En ligne (`online`) : la main vient du serveur et le choix lui est renvoyé (`send`). */
  private showMulligan(done: () => void, online?: { hand: string[]; send: (idx: number[]) => void }) {
    const hand = online ? online.hand.slice() : this.g.players[this.me].hand.slice();
    const marked = new Set<number>();
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.82).setDepth(1100).setInteractive();
    const title = text(this, W / 2, H * 0.24, L('Ta main de départ', 'Your starting hand'), 60, '#f0c24b').setDepth(1101);
    const sub = text(this, W / 2, H * 0.24 + 70, L('Touche les cartes à remplacer', 'Tap the cards to replace'), 34, '#d8cfbd').setDepth(1101);
    const cw = Math.min(LAND ? 260 : 300, (W - 120) / hand.length - 20);
    const items: Phaser.GameObjects.GameObject[] = [dim, title, sub];
    hand.forEach((id, i) => {
      const x = W / 2 + (i - (hand.length - 1) / 2) * (cw + 24);
      const v = new CardView(this, id, cw).setPosition(x, H * 0.5).setDepth(1102).setInteractive({ useHandCursor: true }).setAlpha(0).setScale(0.7);
      this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(300), delay: i * 90, ease: 'Back.out' });
      const cross = text(this, x, H * 0.5, '✕', cw * 0.7, '#ff5a4a').setDepth(1103).setVisible(false);
      v.on('pointerup', () => {
        if (marked.has(i)) marked.delete(i); else marked.add(i);
        const on = marked.has(i);
        sfx(on ? 'draw' : 'card');
        cross.setVisible(on);
        v.setDim(on);
        this.tweens.add({ targets: v, y: H * 0.5 + (on ? 30 : 0), angle: on ? -5 : 0, duration: 150 });
      });
      items.push(v, cross);
    });
    const ok = button(this, W / 2, H * 0.5 + cw * 0.67 + 140, 420, L('Garder', 'Keep'), () => {
      if (online) { items.forEach((o) => o.destroy()); online.send([...marked]); return; }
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
    }, true).setDepth(1103);
    items.push(ok);
  }

  /** Temps restant envoyé par le serveur (ms) : recale l'horloge du tour. */
  private syncClock(left: unknown) {
    if (typeof left !== 'number' || !this.g || this.g.winner !== null) return;
    this.turnEndsAt = Date.now() + left;
    this.clockSide = this.g.active;
  }

  /** Anneau du temps de tour autour du portrait du joueur actif (en ligne) : doré, puis orange, puis rouge ;
   *  sablier en badge (rouge et tremblant à la fin), secondes affichées et tic-tac les 10 dernières secondes. */
  private tickClock() {
    const g = this.g;
    if (!this.online || !g || g.winner !== null || !this.avatarAt.length) { this.clockUi?.ring.clear(); this.clockUi?.glass.setVisible(false); this.clockUi?.secs.setVisible(false); return; }
    if (this.clockSide !== g.active) { this.clockSide = g.active; this.turnEndsAt = Date.now() + 60_000; }   // tour changé ici : 60 s, recalé au prochain message du serveur
    if (!this.clockUi) {
      this.clockUi = { ring: this.add.graphics().setDepth(D.bar + 1.5), glass: this.add.image(0, 0, 'i_sablier').setDepth(D.bar + 5),
        secs: text(this, 0, 0, '', 30, '#ffffff', { stroke: '#1a0a00', strokeThickness: 6 }).setDepth(D.bar + 6), lastTick: -1 };
    }
    const ui = this.clockUi, a = this.avatarAt[g.active];
    const left = Math.max(0, this.turnEndsAt - Date.now()), f = Math.min(1, left / 60_000), s = Math.ceil(left / 1000);
    const col = s > 20 ? 0xf0c24b : s > 10 ? 0xff9a3c : 0xff4a3a;
    const R = a.r + 9, th = LAND ? 9 : 11;
    ui.ring.clear();
    ui.ring.lineStyle(th + 4, 0x0b0d14, 0.85).beginPath().arc(a.x, a.y, R, 0, Math.PI * 2).strokePath();
    ui.ring.lineStyle(th, col, 1).beginPath().arc(a.x, a.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, false).strokePath();
    // sablier : ordinateur, à droite du cœur, secondes à côté ; téléphone, en badge sur le portrait, secondes dessous
    const gs = LAND ? 84 : a.r * 0.95, urgent = s <= 10;
    ui.glass.setTexture(urgent ? 'i_sablier_rouge' : 'i_sablier').setDisplaySize(gs, gs).setVisible(true)
      .setPosition(a.gx + (urgent ? Math.sin(Date.now() / 40) * 2 : 0), a.gy).setAngle(urgent ? Math.sin(Date.now() / 60) * 8 : 0);
    ui.secs.setFontSize(LAND ? 40 : 30).setText(String(s)).setColor(urgent ? '#ff8a7a' : '#ffffff').setVisible(LAND || s <= 20)
      .setOrigin(LAND ? 0 : 0.5, 0.5).setPosition(LAND ? a.gx + gs * 0.5 + 8 : a.gx, LAND ? a.gy : a.gy + gs * 0.55);
    if (urgent && s !== ui.lastTick && s > 0) { ui.lastTick = s; if (g.active === this.me) { sfx('click'); this.tweens.add({ targets: ui.secs, scale: { from: 1.5, to: 1 }, duration: 250 }); } }
  }

  /** Passage Jour / Nuit : plein écran, le temps de la bascule. Nuit : grande lune et nappes de brume qui envahissent
   *  l'écran ; Jour : grand soleil aux rayons tournants et halos de lumière dorée. Puis tout se dissipe. */
  private cycleTransition(day: boolean) {
    if (reducedMotion) return;
    const D0 = 1800, items: Phaser.GameObjects.GameObject[] = [];
    this.cycleUntil = Date.now() + 2900;
    this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 4300);   // + les « +1 / −1 » jour / nuit sur les cartes
    const veil = this.add.rectangle(W / 2, H / 2, W, H, day ? 0xffc870 : 0x0a0e2a, 0).setDepth(D0).setBlendMode(day ? 'ADD' : 'NORMAL');
    items.push(veil);
    this.tweens.add({ targets: veil, fillAlpha: day ? 0.1 : 0.22, duration: 600, yoyo: true, hold: 900, ease: 'Sine.inOut' });
    const S = Math.min(W, H) * (LAND ? 0.3 : 0.34), cy = H * 0.42;
    const glow = this.add.image(W / 2, cy, 'spark').setTint(day ? 0xffd070 : 0x9ab8ff).setBlendMode('ADD').setDisplaySize(S * 1.8, S * 1.8).setAlpha(0).setDepth(D0 + 1);
    items.push(glow);
    this.tweens.add({ targets: glow, alpha: day ? 0.55 : 0.45, duration: 700, yoyo: true, hold: 900 });
    // ronde des astres : l'un se couche sur un arc vers la droite, l'autre se lève par la gauche, en tournant sur eux-mêmes.
    // Le cercle passe exactement par le centre (W/2, cy) en haut de sa course ; les arcs commencent et finissent hors écran.
    const ox = W / 2, oy = H * (LAND ? 1.05 : 0.95), R = oy - cy;
    const pos = (deg: number) => { const r = (deg * Math.PI) / 180; return { x: ox + R * Math.cos(r), y: oy + R * Math.sin(r) }; };
    /** Premier angle (en descendant vers la droite) où un astre de taille `size` est entièrement sorti de l'écran. */
    const offAngle = (size: number) => {
      for (let a = -90; a < 90; a++) { const p = pos(a); if (p.x - size * 0.75 > W || p.y - size * 0.75 > H) return a; }
      return 90;
    };
    const along = (img: Phaser.GameObjects.Image, from: number, to: number, spin: number) => {
      const place = (deg: number) => { const p = pos(deg); img.setPosition(p.x, p.y); };
      place(from);
      this.tweens.addCounter({ from, to, duration: 2200, ease: 'Sine.inOut', onUpdate: (t) => place(t.getValue() ?? to) });
      this.tweens.add({ targets: img, angle: spin, duration: 2200, ease: 'Sine.inOut' });
    };
    const rising = day ? 'fx_soleil' : 'fx_lune', setting = day ? 'fx_lune' : 'fx_soleil';
    if (this.textures.exists(rising)) {
      const up = this.add.image(0, 0, rising).setDisplaySize(S, S).setDepth(D0 + 3);
      items.push(up);
      along(up, -180 - offAngle(S), -90, day ? 60 : -40);   // part de hors écran à gauche, finit pile au centre
      this.tweens.add({ targets: up, alpha: 0, duration: 600, delay: 2300 });
      glow.setPosition(W / 2, cy);
    }
    if (this.textures.exists(setting)) {
      const down = this.add.image(0, 0, setting).setDisplaySize(S * 0.8, S * 0.8).setAlpha(0.9).setDepth(D0 + 3);
      items.push(down);
      along(down, -90, offAngle(S * 0.8), day ? -40 : 60);   // part du centre, sort entièrement de l'écran à droite
    }
    if (day) {
      // halos de lumière : rayons qui balaient l'écran, éclats dorés
      for (let i = 0; i < 6; i++) {
        const ray = this.add.rectangle(W / 2, cy, W * 1.1, S * 0.1, 0xfff0b0, 0).setBlendMode('ADD').setAngle(i * 30).setDepth(D0 + 2);
        items.push(ray);
        this.tweens.add({ targets: ray, fillAlpha: 0.1, angle: i * 30 + 40, duration: 1300, yoyo: true, ease: 'Sine.inOut' });
      }
      for (let i = 0; i < 3; i++) this.time.delayedCall(200 + i * 300, () => sparks(this, W / 2 + (Math.random() - 0.5) * S, cy + (Math.random() - 0.5) * S * 0.6, 0xffe08a, 14, 500));
      sfx('chime');
    } else {
      // brume : nappes qui glissent depuis les bords et recouvrent l'écran
      for (let i = 0; i < 4; i++) {
        const k = i % 2 ? 'fx_brume_b' : 'fx_brume_a';
        if (!this.textures.exists(k)) break;
        const fromLeft = i % 2 === 0, y = H * (0.2 + i * 0.2), w = W * (0.6 + Math.random() * 0.25);
        const m = this.add.image(fromLeft ? -w / 2 : W + w / 2, y, k).setDisplaySize(w, w * 0.45).setAlpha(0).setDepth(D0 + (i % 3 === 0 ? 4 : 2)).setFlipX(!fromLeft);
        items.push(m);
        this.tweens.add({ targets: m, x: W / 2 + (fromLeft ? -1 : 1) * W * 0.25, alpha: 0.45, duration: 1200, delay: i * 90, ease: 'Sine.out' });
        this.tweens.add({ targets: m, x: fromLeft ? W * 0.75 : W * 0.25, alpha: 0, duration: 1100, delay: 1500 + i * 60, ease: 'Sine.in' });
      }
      sfx('magic');
    }
    this.time.delayedCall(3000, () => items.forEach((o) => o.destroy()));
  }

  /** Animation plein écran d'un événement de bataille, jouée après sa carte et AVANT que ses effets n'arrivent. */
  private eventFx(id: string): Promise<void> {
    if (reducedMotion || !this.scene.isActive()) return Promise.resolve();
    const D0 = 1800, items: Phaser.GameObjects.GameObject[] = [];
    const has = (k: string) => this.textures.exists(k);
    const img = (k: string, x: number, y: number, size: number, depth = D0 + 2) => {
      const o = this.add.image(x, y, has(k) ? k : 'spark').setDepth(depth);
      o.setScale(size / Math.max(o.width, o.height)); items.push(o); return o;
    };
    const veil = (col: number, a: number, dur: number, add = false) => {
      const v = this.add.rectangle(W / 2, H / 2, W, H, col, 0).setDepth(D0).setBlendMode(add ? 'ADD' : 'NORMAL'); items.push(v);
      this.tweens.add({ targets: v, fillAlpha: a, duration: 450, yoyo: true, hold: dur, ease: 'Sine.inOut' });
    };
    const U = Math.min(W, H);
    let T = 2200;
    switch (id) {
      case 'e_pluie_fleches': {
        // Colère des cieux : l'orage gronde, les nuages noirs couvrent le haut de l'écran, puis la foudre frappe
        // chaque créature de 1re ligne (les dégâts n'arrivent qu'après)
        veil(0x070414, 0.5, 2000);
        for (let i = 0; i < 6; i++) {
          const s = U * (0.55 + Math.random() * 0.2), left = i % 2 === 0, x = W * ((i + 0.5) / 6);
          const c = img('fx_orage', left ? -s : W + s, H * 0.02 + (i % 3) * U * 0.05, s, D0 + 3).setAlpha(0).setFlipX(!left);
          this.tweens.add({ targets: c, x, alpha: 0.95, duration: 700, delay: i * 60, ease: 'Sine.out' });
          this.tweens.add({ targets: c, alpha: 0, duration: 500, delay: 2400 });
        }
        const spots: { x: number; y: number }[] = [];
        for (const side of [0, 1] as Side[]) for (const c of this.g.players[side].board) if (c.row === 0) spots.push({ x: slotX(c.slot), y: rowY(side === this.me, 0) });
        if (!spots.length) for (let i = 0; i < 3; i++) spots.push({ x: slotX(i % CONFIG.ROW_SIZE), y: rowY(i % 2 === 0, 0) });
        spots.sort(() => Math.random() - 0.5).forEach((sp, i) => {
          const t = 800 + i * 170;
          this.time.delayedCall(t, () => {
            const k = i % 2 ? 'fx_eclair_b' : 'fx_eclair';
            const bolt = this.add.image(sp.x, sp.y, has(k) ? k : 'spark').setOrigin(0.5, 0.92).setDepth(D0 + 2);
            const h = sp.y + U * 0.05; bolt.setScale(h / bolt.height); items.push(bolt);
            this.tweens.add({ targets: bolt, alpha: { from: 1, to: 0.3 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => this.tweens.add({ targets: bolt, alpha: 0, duration: 260 }) });
            const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xdfe8ff, 0.35).setDepth(D0 + 1).setBlendMode('ADD'); items.push(flash);
            this.tweens.add({ targets: flash, fillAlpha: 0, duration: 220 });
            sparks(this, sp.x, sp.y, 0x9fd8ff, 16, 450);
            shake(this, 0.004);
            sfx(i % 2 ? 'hit' : 'magic');
          });
        });
        sfx('gong');
        T = 1000 + spots.length * 170 + 900;
        break;
      }
      case 'e_brouillard': {
        // de gros nuages arrivent des deux côtés et noient le champ de bataille, puis s'éclaircissent
        veil(0x8a94a8, 0.3, 1400);
        for (let i = 0; i < 12; i++) {
          const left = i % 2 === 0, y = H * (0.05 + (Math.floor(i / 2) / 5) * 0.9), s = U * (0.5 + Math.random() * 0.2);
          const k = i % 3 === 2 ? (i % 2 ? 'fx_brume_b' : 'fx_brume_a') : 'fx_nuage';
          const c = img(k, left ? -s : W + s, y, s, D0 + 1 + (i % 3)).setAlpha(0).setFlipX(!left);
          this.tweens.add({ targets: c, x: W * (left ? 0.12 + Math.random() * 0.3 : 0.58 + Math.random() * 0.3), alpha: 0.85, duration: 1100, delay: i * 70, ease: 'Sine.out' });
          this.tweens.add({ targets: c, x: left ? W * 0.05 : W * 0.95, alpha: 0, duration: 900, delay: 1700 + i * 40, ease: 'Sine.in' });
        }
        sfx('magic');
        T = 2700;
        break;
      }
      case 'e_convoi': {
        // le chariot de ravitaillement traverse l'écran en cahotant ; une carte s'envole vers chaque camp
        const s = U * 0.42, y = H * 0.5;
        const c = img('fx_chariot', -s, y, s);
        this.tweens.add({ targets: c, x: W + s, duration: 2000, ease: 'Sine.inOut' });
        this.tweens.add({ targets: c, y: y - s * 0.04, angle: 2, duration: 140, yoyo: true, repeat: 7 });
        for (let i = 0; i < 6; i++) this.time.delayedCall(150 + i * 280, () => { if (c.active) fx(this, 'fx_poussiere', c.x - s * 0.35, y + s * 0.3, s * 0.4); });
        for (const up of [true, false]) this.time.delayedCall(1000, () => {
          const k = this.add.image(W / 2, y, 'dos_carte').setDepth(D0 + 3); k.setScale((U * 0.12) / Math.max(k.width, k.height)); items.push(k);
          this.tweens.add({ targets: k, y: up ? -k.displayHeight : H + k.displayHeight, angle: up ? -200 : 200, duration: 800, ease: 'Cubic.in' });
          sfx('draw');
        });
        sfx('place');
        T = 2200;
        break;
      }
      case 'e_eclipse': {
        // la lune noire glisse sur le soleil : le ciel s'assombrit, une couronne violette s'allume
        veil(0x05030f, 0.55, 1300);
        const s = U * 0.5, cy = H * 0.42;
        const g1 = img('spark', W / 2, cy, s * 2, D0 + 1).setTint(0xb070ff).setBlendMode('ADD').setAlpha(0);
        const e = img('fx_eclipse', W / 2, cy, s * 0.4, D0 + 2).setAlpha(0);
        this.tweens.add({ targets: e, alpha: 1, scale: e.scale * 2.5, angle: 40, duration: 1300, ease: 'Sine.out' });
        this.tweens.add({ targets: g1, alpha: 0.7, duration: 700, yoyo: true, hold: 700, delay: 400 });
        this.tweens.add({ targets: e, alpha: 0, duration: 500, delay: 1800 });
        sfx('gong');
        T = 2400;
        break;
      }
      case 'e_aube': {
        // une lumière dorée descend sur chaque Cœur
        veil(0xffd890, 0.14, 1300, true);
        for (const s of [0, 1]) {
          const a = this.avatarAt[s]; if (!a) continue;
          const r = img('fx_rayon', a.x, a.y + a.r * 0.6, U * 0.42, D0 + 2).setOrigin(0.5, 1).setAlpha(0).setBlendMode('ADD');
          r.setScale(r.scaleX * 0.6, r.scaleY);
          this.tweens.add({ targets: r, alpha: 0.85, duration: 600, yoyo: true, hold: 800, ease: 'Sine.inOut' });
          this.time.delayedCall(700, () => fx(this, 'fx_soin', a.x, a.y, a.r * 2.4));
          for (let i = 0; i < 3; i++) this.time.delayedCall(300 + i * 280, () => sparks(this, a.x, a.y, 0xffe08a, 12, 500));
        }
        sfx('bless');
        T = 2100;
        break;
      }
      case 'e_terre_brulee': {
        // des flammes jaillissent du bas de l'écran, des braises montent
        veil(0x5a1800, 0.3, 1300);
        const n = 11;
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * (W / n), s = U * (0.22 + Math.random() * 0.12);
          const f = img('fx_flamme', x, H + s * 0.5, s, D0 + 2).setOrigin(0.5, 1);
          f.y = H + s;
          this.tweens.add({ targets: f, y: H + s * 0.15, duration: 500, delay: i * 50, ease: 'Back.out' });
          this.tweens.add({ targets: f, scaleY: f.scaleY * 1.12, duration: 180, yoyo: true, repeat: 4, delay: 500 });
          this.tweens.add({ targets: f, y: H + s * 1.1, duration: 600, delay: 1500 + i * 30, ease: 'Sine.in' });
        }
        for (let i = 0; i < 4; i++) this.time.delayedCall(300 + i * 250, () => sparks(this, Math.random() * W, H * 0.8, 0xff9030, 16, 700));
        sfx('rage');
        T = 2200;
        break;
      }
      case 'e_charge': {
        // des cavaliers traversent l'écran au galop, la terre tremble
        for (let i = 0; i < 5; i++) {
          const s = U * (0.26 + (i % 2) * 0.06), y = H * (0.22 + i * 0.15), d = i * 160;
          const c = img('fx_cavalier', -s, y, s, D0 + 2 + i);
          this.tweens.add({ targets: c, x: W + s, duration: 1250, delay: d, ease: 'Sine.in' });
          this.tweens.add({ targets: c, y: y - s * 0.06, duration: 120, yoyo: true, repeat: 6, delay: d });
          for (let j = 0; j < 4; j++) this.time.delayedCall(d + 250 + j * 220, () => { if (c.active) fx(this, 'fx_poussiere', c.x - s * 0.3, y + s * 0.35, s * 0.45); });
        }
        this.time.delayedCall(250, () => shake(this, 0.006));
        sfx('swing'); sfx('rage', 0.4);
        T = 2200;
        break;
      }
      case 'e_marche_noir': {
        // une bourse s'ouvre au centre et des pièces d'or jaillissent
        veil(0x0b0d14, 0.3, 1300);
        const s = U * 0.3, cy = H * 0.45;
        const b = img('fx_bourse', W / 2, cy, s * 0.3, D0 + 3).setAlpha(0);
        this.tweens.add({ targets: b, alpha: 1, scale: b.scale * 3.3, duration: 450, ease: 'Back.out' });
        this.tweens.add({ targets: b, alpha: 0, duration: 400, delay: 1700 });
        for (let i = 0; i < 18; i++) {
          const p = img('fx_piece', W / 2, cy, U * 0.11, D0 + 4).setAlpha(0);
          const ang = Math.random() * Math.PI * 2, dist = U * (0.25 + Math.random() * 0.3);
          this.tweens.add({ targets: p, alpha: 1, x: W / 2 + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist - U * 0.1, duration: 700, delay: 350 + i * 30, ease: 'Cubic.out' });
          this.tweens.add({ targets: p, scaleX: p.scaleX * 0.3, duration: 220, yoyo: true, repeat: 3, delay: 350 });
          this.tweens.add({ targets: p, alpha: 0, y: '+=' + U * 0.15, duration: 500, delay: 1500 + i * 15 });
        }
        sfx('pack');
        T = 2200;
        break;
      }
      default: return Promise.resolve();
    }
    this.cycleUntil = Math.max(this.cycleUntil, Date.now() + T);
    return new Promise((res) => this.time.delayedCall(T, () => { items.forEach((o) => o.destroy()); res(); }));
  }

  private buildBars() {
    this.bars = [];
    for (const side of [0, 1] as Side[]) {
      const mine = side === this.me;
      const y = mine ? Y.meBar : Y.oppBar;
      panel(this, BAR.x, y, BAR.w, BAR.h).setDepth(D.bar - 1);
      const faction = mine ? state.faction : this.oppFaction;
      // Héros : avatar (toucher le sien = pouvoir), ses cœurs juste à côté (paysage : dessous), Lueur en bas.
      const hero = heroOf(this.g.players[side]);
      // paysage : le héros trône au centre, au-dessus (adversaire) ou au-dessous (toi) du plateau, ses cœurs à sa droite,
      // son nom à sa gauche ; la barre latérale garde défausse, pioche et Lueur. Portrait : tout dans la barre.
      const AD = LAND ? 116 : 172;
      const hy = mine ? Y.meHero : Y.oppHero;
      const apos = LAND ? { x: CX, y: hy } : { x: BAR.x - 290, y: y - 8 };
      this.avatarAt[side] = { x: apos.x, y: apos.y, r: AD / 2, gx: LAND ? CX + AD / 2 + 30 + 96 + 16 + GLIM + 22 + 42 : apos.x + AD * 0.46, gy: LAND ? hy : apos.y + AD * 0.31 };
      // Cœur : un grand cœur avec le compteur de PV
      const hs = LAND ? 96 : 104, room = hs;
      const cy = LAND ? hy : y - 10, my = LAND ? y + 100 : y + 58;
      const hcx = LAND ? CX + AD / 2 + 30 + hs / 2 : BAR.x - 60;
      if (LAND) text(this, BAR.x, y - 100, mine ? L('Toi', 'You') : L('Adversaire', 'Opponent'), 30, '#b3ab98').setDepth(D.bar);
      text(this, LAND ? CX - AD / 2 - 22 : hcx, LAND ? hy - 18 : y - 76, mine ? hero.name : this.online ? `${this.online.opp} · ${hero.name}` : L(`${hero.name} (adv.)`, `${hero.name} (opp.)`), LAND ? 30 : 28, '#e8d9b8').setOrigin(LAND ? 1 : 0.5, 0.5).setDepth(D.bar);
      if (LAND) text(this, CX - AD / 2 - 22, hy + 20, L(`${hero.power.name} · ${hero.power.cost} Lueur`, `${hero.power.name} · ${hero.power.cost} Glimmer`), 22, '#f0c24b').setOrigin(1, 0.5).setDepth(D.bar);
      const heartIcon = this.add.container(hcx, cy).setDepth(D.bar);
      const hearts = [this.add.image(0, 0, 'i_coeur').setDisplaySize(hs, hs)];
      const heartTxt = text(this, 0, -2, String(CONFIG.HEART), Math.round(hs * 0.42));
      heartIcon.add([...hearts, heartTxt]);
      heartIcon.setData('txt', heartTxt);
      // panneau danger : une brèche (colonne vide sur les deux lignes) laisse ce Cœur à portée d'attaque
      const danger = this.add.image(apos.x - AD * 0.4, apos.y - AD * 0.38, 'i_danger').setDisplaySize(AD * 0.5, AD * 0.5).setDepth(D.bar + 4).setVisible(false);
      danger.setData('s0', danger.scale);
      heartIcon.setData('danger', danger);
      // Lueur : à droite du Cœur (là où le regard se pose déjà), une icône avec le chiffre dessus
      const mana = this.add.container(hcx + hs / 2 + 16 + GLIM / 2, cy).setDepth(D.bar);
      const manaTxt = text(this, 0, my, '', 40, '#ffd070').setOrigin(0, 0.5).setDepth(D.bar);
      text(this, DISCARD_X, y + 2, L('défausse', 'discard'), 20, '#776f60').setDepth(D.pile - 1);
      this.add.rectangle(DISCARD_X, y, PILE_CW, PILE_CW * 4 / 3).setStrokeStyle(3, 0xffffff, 0.15).setDepth(D.pile - 2);
      {
        // défausse touchable : ouvre la liste des cartes jouées / perdues ; un compteur rond (comme un bouton) le montre
        const dz = this.add.zone(DISCARD_X, y, PILE_CW + 24, PILE_CW * 1.6).setInteractive({ useHandCursor: true }).setDepth(D.pile + 21);
        const bd = 58, bx = DISCARD_X + PILE_CW * 0.46, by = y + PILE_CW * 0.62;   // coin bas droit, comme le compteur de la pioche
        const num = text(this, 0, -2, '0', 30);
        const badge = this.add.container(bx, by, [this.add.image(0, 0, 'bouton_rond').setDisplaySize(bd, bd), num]).setDepth(D.pile + 60).setVisible(false);
        badge.setData('txt', num);
        this.graveBadge[side] = badge;
        const hover = (on: boolean) => {
          this.tweens.add({ targets: badge, scale: on ? 1.2 : 1, duration: 100 });
          for (const v of this.discard[side]) if (v.active && !v.meta.leaving) this.tweens.add({ targets: v, scale: (PILE_CW / v.cardW) * (on ? 1.08 : 1), duration: 100 });
        };
        dz.on('pointerover', () => hover(true));
        dz.on('pointerout', () => hover(false));
        dz.on('pointerup', () => { hover(false); this.openGrave(side); });
      }
      const deck = this.add.container(DECK_X, y).setDepth(D.pile);
      const deckN = text(this, DECK_X + 44, y + 66, '', 26).setDepth(D.pile + 20);
      if (mine) {
        // Ravitaillement : toucher sa pioche pour piocher (coût en Lueur, une fois par tour)
        this.supplyTxt = text(this, DECK_X, y - (LAND ? 100 : 88), '', 26, '#ffd070').setDepth(D.pile + 20);
        const z = this.add.zone(DECK_X, y, PILE_CW + 40, PILE_CW * 1.6).setInteractive({ useHandCursor: true }).setDepth(D.pile + 21);
        z.on('pointerup', () => this.supply());
        z.on('pointerover', () => this.tweens.add({ targets: deck, scale: 1.1, duration: 100 }));
        z.on('pointerout', () => this.tweens.add({ targets: deck, scale: 1, duration: 100 }));
      }
      // avatar du héros : halo (pouvoir prêt / Cœur attaquable), portrait, gemme du coût du pouvoir
      const pw = hero.power;
      const glow = this.add.image(0, 0, 'spark').setDisplaySize(AD * 1.75, AD * 1.75).setTint(FACTION[faction].glow).setBlendMode('ADD').setAlpha(0);
      const medal = this.add.image(0, 0, `avatar_${hero.id}`).setDisplaySize(AD, AD);
      const gem = this.add.image(AD * 0.38, AD * 0.36, 'gemme_cout').setDisplaySize(AD * 0.36, AD * 0.37);
      const cost = text(this, AD * 0.38, AD * 0.37, String(pw.cost), AD * 0.21);
      const parts: Phaser.GameObjects.GameObject[] = [glow, medal, gem, cost];
      if (!LAND) parts.push(text(this, 0, AD * 0.56, pw.name, 22, '#f0c24b'));
      const power = this.add.container(apos.x, apos.y, parts).setDepth(D.bar + 2).setSize(AD, AD).setInteractive({ useHandCursor: true });
      power.setData('glow', glow).setData('medal', medal);
      power.on('pointerup', () => (mine ? this.onPower() : this.onHeart(side)));
      power.on('pointerover', () => { this.tweens.add({ targets: power, scale: 1.08, duration: 100 }); if (LAND) this.setPowerInfo(side); });
      power.on('pointerout', () => this.tweens.add({ targets: power, scale: 1, duration: 100 }));
      // zone tactile des cœurs (attaque directe)
      const zone = this.add.zone(hcx, cy, room + 40, hs + 40).setInteractive().setDepth(D.bar + 1);
      zone.on('pointerup', () => this.onHeart(side));
      this.bars[side] = { hearts, heartIcon, mana, manaTxt, deck, deckN, zone, power };
    }
    this.oppHand = this.add.container(OPP_HAND.x, OPP_HAND.y).setDepth(D.pile);
  }

  /** Paysage : cadre de détail à droite, qui montre en grand la carte survolée ou touchée. */
  private buildInfoPanel() {
    panel(this, RIGHT_X, 330, 400, 440).setDepth(D.bar - 1);
    text(this, RIGHT_X, 330, L('Survole une carte\npour la voir en grand', 'Hover over a card\nto see it up close'), 30, '#8a8270', { align: 'center' }).setDepth(D.bar);
  }

  private setInfo(id: string) {
    if (!LAND || id === this.infoId) return;
    this.infoId = id;
    const old = this.infoCard;
    if (old) this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: () => old.destroy() });
    const v = new CardView(this, id, 290).setPosition(RIGHT_X, 330).setDepth(D.bar + 2).setAlpha(0).setScale(0.92);
    this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(140) });
    this.infoCard = v;
  }

  // =====================================================================================================
  // Rendu : synchronise l'affichage avec l'état et anime les changements
  // =====================================================================================================
  private refresh(): Promise<void> {
    const g = this.g;
    // visée annulée (autre carte, bouton Annuler, coup joué, tour fini) : le fantôme disparaît
    if (this.aimPlace && (this.selHand !== this.aimPlace.key || g.active !== this.me)) this.clearAim();
    const jobs: Promise<void>[] = [];
    const day = isDay(g);
    const phaseFlipped = this.prevDay !== null && this.prevDay !== day;

    // --- fond Jour / Nuit
    if (this.prevDay === null || phaseFlipped) music.setNight(!day);
    if (this.prevDay === null) this.bgNight.setAlpha(day ? 0 : 1);
    else if (phaseFlipped) { this.cycleTransition(day); this.tweens.add({ targets: this.bgNight, alpha: day ? 0 : 1, duration: ms(1400), delay: ms(500) }); }

    // --- créatures
    const cur = new Map<number, Snap>();
    g.players.forEach((p, s) => p.board.forEach((c) => {
      const st = statsOf(g, s as Side, c);
      cur.set(c.uid, { side: s as Side, cardId: c.cardId, atk: st.atk, max: st.hp, left: st.hp - c.damage, armor: c.armor, buff: c.buffAtk + c.buffHp, buffAtk: c.buffAtk, poison: c.poison ?? 0, asleep: isAsleep(g, c) });
    }));
    // mortes : impact puis envol vers la défausse
    for (const [uid, v] of this.creatures) {
      if (cur.has(uid)) continue;
      this.creatures.delete(uid);
      const snap = this.prev.get(uid);
      if (this.recalling.has(uid)) { this.recalling.delete(uid); jobs.push(this.backToHand(v)); continue; }
      // renvoyée en main par un effet : elle vole vers la main de son propriétaire (la tienne en bas, l'adverse en haut)
      if (g.bounced?.includes(uid)) { jobs.push((snap?.side ?? v.meta.side) === this.me ? this.backToHand(v) : this.backToHand(v, this.oppHand.x, this.oppHand.y)); continue; }
      jobs.push(this.dies(v, snap?.side ?? (v.meta.side as Side), this.hitFx === 'fx_poison' && !!snap?.poison));
    }
    const targets = this.validTargets();
    for (const side of [0, 1] as Side[]) {
      g.players[side].board.forEach((c, idx) => {
        const s = cur.get(c.uid)!;
        let v = this.creatures.get(c.uid);
        const x = slotX(c.slot), y = rowY(side === this.me, c.row);
        if (!v) {
          v = new CardView(this, c.cardId, BOARD_CW, { compact: true }).setPosition(x, y).setDepth(D.board).setInteractive({ useHandCursor: true });
          v.meta = { uid: c.uid, side };
          const uid = c.uid;
          tapOrHold(v, () => c.cardId, () => { this.setInfo(c.cardId); this.onCreature(uid); });
          const view = v;
          v.on('pointerover', () => { this.setInfo(c.cardId); if (!view.meta.busy) { view.setDepth(D.board + 3); this.tweens.add({ targets: view, scale: 1.08, duration: ms(110), ease: 'Sine.out' }); } });
          v.on('pointerout', () => { if (!view.meta.busy) { view.setDepth(D.board); this.tweens.add({ targets: view, scale: this.selAtt === uid || this.selMove === uid ? 1.07 : 1, duration: ms(110) }); } });
          this.creatures.set(c.uid, v);
          if (c.uid === this.pendingUid) v.setAlpha(0);
          else if (this.prev.size || this.prevHeart) this.popIn(v);   // invocation : apparition
        }
        v.meta.idx = idx;
        if (c.uid !== this.pendingUid && (Math.abs(v.x - x) > 1 || Math.abs(v.y - y) > 1)) this.tweens.add({ targets: v, x, y, duration: ms(220), ease: 'Cubic.out' });
        const sleeping = !c.attacked && !isReady(g, c, side) && c.summonedTurn === g.turn;
        const asleep = isAsleep(g, c);   // sommeil infligé, épuisée par le Jour / la Nuit, diurne / nocturne qui dort
        const kw = CARD_BY_ID[c.cardId].keywords.filter((k) => k !== 'armure');
        const dn = CARD_BY_ID[c.cardId].scaling.find((x2) => x2.when.c === 'day' || x2.when.c === 'night');
        const eclipse = currentEvent(g) === 'e_eclipse';
        const dnOn = !!dn && (eclipse || (dn.when.c === 'day') === day);
        // états dus à l'événement de la manche : Brouillard (tireur de 2e ligne bloqué), Charge (Raid pour tous)
        const evNow = currentEvent(g);
        const fog = evNow === 'e_brouillard' && isRanged(c);
        const charge = evNow === 'e_charge' && !kw.includes('raid');
        v.setStats(s.atk, s.left, c.damage > 0).setKeywords([...(charge ? ['raid'] : []), ...(eclipse && dn ? ['eclipse'] : []), ...kw]).setCycle(day, eclipse).setArmor(c.armor).setPoison(c.poison ?? 0);
        // états
        const mine = side === this.me;
        const myTurn = g.active === this.me && g.winner === null;
        const ready = mine && myTurn && isReady(g, c, side);
        const def = CARD_BY_ID[c.cardId];
        const boost = def.scaling.some((x2) => (x2.when.c === 'day' && day) || (x2.when.c === 'night' && !day));
        const isTarget = targets.creatures.has(c.uid);
        const sel = this.selAtt === c.uid || this.selMove === c.uid;
        const movable = mine && myTurn && !this.selHand && this.selMove === null;
        v.setGlow(sel ? 0xffffff : isTarget ? 0xff4a3a : ready ? 0x58d27a : boost ? 0xf0c24b : null, isTarget || ready);
        v.meta.movable = movable ? 1 : 0;
        // 2e ligne au corps à corps : bloquée tant qu'un allié occupe l'emplacement devant elle
        const blocked = c.row === 1 && !isRanged(c) && g.players[side].board.some((x) => x.row === 0 && x.slot === c.slot);
        v.setAlpha(c.uid === this.pendingUid ? 0 : 1);
        // voilée avec une grosse icône qui dit pourquoi elle ne peut pas attaquer : nuage (brouillard), panneau interdit (allié devant
        // elle en 2e ligne), « zzz » (vient d'arriver)
        const wall = mine && myTurn && blocked && !c.attacked;
        // pendant que je choisis une cible : les créatures ennemies qu'un Rempart protège sont grisées, icône Rempart dessus
        const shielded = !mine && this.selAtt !== null && !isTarget && !def.keywords.includes('rempart') && g.players[side].board.some((x) => CARD_BY_ID[x.cardId].keywords.includes('rempart'));
        v.setDim(!isTarget && mine && myTurn && (c.attacked || blocked)).setSleeping(!isTarget && (shielded || asleep || (sleeping && !blocked) || fog || wall), shielded ? 'i_rempart' : asleep ? 'i_sommeil' : fog ? 'i_brouillard' : wall ? 'i_bloque' : 'i_sommeil');
        if (c.uid !== this.pendingUid) this.tweens.add({ targets: v, scale: sel ? 1.07 : 1, duration: ms(120) });
        // changements depuis le rendu précédent
        const before = this.prev.get(c.uid);
        if (before) {
          if (s.left < before.left) { floatNum(this, v.x, v.y - 40, s.left - before.left); this.hitShake(v); fx(this, this.hitFx, v.x, v.y, BOARD_CW * 1.2); }
          else if (s.left > before.left && s.max === before.max) { floatNum(this, v.x, v.y - 40, s.left - before.left); fx(this, 'fx_soin', v.x, v.y, BOARD_CW * 1.25); }
          // croissance (début de manche) : comptée à part du bonus Jour / Nuit
          const grown = phaseFlipped ? s.buff - before.buff : 0;
          if (phaseFlipped && (s.atk !== before.atk || s.max !== before.max) && s.atk - before.atk + (s.max - before.max) !== grown) { const d = s.atk - before.atk + (s.max - before.max) - grown; this.time.delayedCall(reducedMotion ? 0 : 2600, () => { if (v.active) this.dayNightPop(v, d, day); }); }   // après la ronde des astres, bien visible
          if (grown > 0) { const ga = c.buffAtk - before.buffAtk, view = v; this.time.delayedCall(reducedMotion ? 0 : 3300, () => { if (view.active) this.growPop(view, ga, grown - ga); }); }
          // poison : dégâts de début de tour (bulles qui éclatent) ; empoisonnement (effet vert)
          if (s.poison < before.poison && s.left < before.left) sparks(this, v.x, v.y, 0x90ff50, 16, 300);
          if (s.poison > before.poison && c.uid !== this.powerFxUid) { fx(this, 'fx_poison', v.x, v.y, BOARD_CW * 1.3, 60); sparks(this, v.x, v.y, 0x90ff50, 14, 320); }
          // endormie par un effet : des « z » s'envolent
          if (s.asleep && !before.asleep) this.sleepPop(v);
          if (!phaseFlipped && c.uid !== this.powerFxUid && (s.atk > before.atk || s.max > before.max)) { fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.15, 80); this.tweens.add({ targets: v, scale: 1.1, duration: ms(140), yoyo: true }); }
          if (s.armor && !before.armor) fx(this, 'fx_armure', v.x, v.y, BOARD_CW * 1.1);
        }
      });
    }
    this.hitFx = 'fx_entaille';

    // --- barres : Cœur, Lueur, pioche
    const hearts: [number, number] = [g.players[0].heart, g.players[1].heart];
    for (const side of [0, 1] as Side[]) {
      const p = g.players[side], b = this.bars[side];
      const ht = b.heartIcon.getData('txt') as Phaser.GameObjects.Text;
      const danger = b.heartIcon.getData('danger') as Phaser.GameObjects.Image;
      // brèche ouverte… sauf si un Rempart (n'importe quelle ligne) protège le Cœur
      const guarded = p.board.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart'));
      const open = CONFIG.HEART_SHIELD && !guarded ? Array.from({ length: CONFIG.ROW_SIZE }, (_, s) => !p.board.some((c) => c.slot === s)).some(Boolean) : false;
      if (open && !danger.visible) { danger.setVisible(true).setScale(0); this.tweens.add({ targets: danger, scale: (danger.getData('s0') as number) ?? danger.scale, duration: ms(260), ease: 'Back.out' }); }
      if (open && !danger.getData('pulse')) danger.setData('pulse', this.tweens.add({ targets: danger, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
      if (!open && danger.visible) { (danger.getData('pulse') as Phaser.Tweens.Tween | null)?.remove(); danger.setData('pulse', null).setVisible(false).setAngle(0); }
      ht.setText(String(Math.max(0, p.heart))).setColor(p.heart <= 3 ? '#ffd0c8' : '#ffffff');
      b.hearts[0].setTint(p.heart <= 0 ? 0x2a2530 : 0xffffff);
      if (this.prevHeart) {
        const d = hearts[side] - this.prevHeart[side];
        const h = b.hearts[0], hx = b.heartIcon.x, hy = b.heartIcon.y;
        if (d < 0) {
          fx(this, 'fx_explosion', hx, hy, 220);
          sparks(this, hx, hy, 0xff5040, 30, 560);
          this.tweens.add({ targets: h, scale: { from: h.scale * 1.5, to: h.scale }, angle: { from: -20, to: 0 }, duration: ms(420), ease: 'Back.out' });
          floatNum(this, hx, hy - 70, d);
          shake(this, 0.009);
        } else if (d > 0) {
          fx(this, 'fx_soin', hx, hy, 200);
          this.tweens.add({ targets: h, scale: { from: h.scale * 1.3, to: h.scale }, duration: ms(420), ease: 'Back.out' });
          floatNum(this, hx, hy - 70, d);
        }
      }
      // gemmes de Lueur
      const prevMana = b.mana.getData('mana') as number | undefined;
      b.mana.removeAll(true);
      // une seule icône, la Lueur disponible écrite dessus (pâlie à 0) ; elle rebondit quand la valeur change
      const ic = this.add.image(0, 0, 'i_lueur').setDisplaySize(GLIM, GLIM).setAlpha(p.mana ? 1 : 0.55);
      const t = text(this, 0, -2, String(p.mana), Math.round(GLIM * 0.44), p.mana ? '#ffffff' : '#b9b3c8');
      b.mana.add([ic, t]).setData('mana', p.mana);
      b.manaTxt.setVisible(false);
      if (prevMana !== undefined && prevMana !== p.mana) this.tweens.add({ targets: b.mana, scale: { from: p.mana > prevMana ? 1.35 : 0.8, to: 1 }, duration: ms(340), ease: 'Back.out' });
      this.drawDeck(side);
      if (side === this.me) {
        const can = g.active === this.me && g.winner === null && legalActions(g, false).some((a) => a.type === 'supply');
        this.supplyTxt.setText(can ? L(`Piocher · ${supplyCost(g)}`, `Draw · ${supplyCost(g)}`) : '').setAlpha(1);
        if (can && !this.supplyTxt.getData('pulse')) this.supplyTxt.setData('pulse', this.tweens.add({ targets: this.supplyTxt, alpha: 0.45, duration: 650, yoyo: true, repeat: -1 }));
        if (!can && this.supplyTxt.getData('pulse')) { (this.supplyTxt.getData('pulse') as Phaser.Tweens.Tween).remove(); this.supplyTxt.setData('pulse', null); }
      }
      // pouvoir : brille s'il est utilisable, s'éteint une fois utilisé ou trop cher
      {
        const pp = g.players[side];
        const ready = g.active === side && g.winner === null && legalActions(g, false).some((a) => a.type === 'power');
        const medal = b.power.getData('medal') as Phaser.GameObjects.Image, glow = b.power.getData('glow') as Phaser.GameObjects.Image;
        medal.setTint(pp.powered || (g.active === side && !ready) ? 0x6a6458 : 0xffffff);
        b.power.setAlpha(pp.powered ? 0.6 : 1);
        const armed = side === this.me && this.selPower;
        const hitMe = targets.heart && side !== this.me;   // Cœur adverse attaquable : halo rouge sur l'avatar
        glow.setTint(hitMe ? 0xff3020 : FACTION[pp.faction].glow);
        if ((ready && side === this.me) || armed || hitMe) {
          if (!glow.getData('pulse')) glow.setData('pulse', this.tweens.add({ targets: glow, alpha: { from: 0.25, to: armed ? 1 : 0.7 }, duration: armed ? 300 : 700, yoyo: true, repeat: -1 }));
        } else if (glow.getData('pulse')) { (glow.getData('pulse') as Phaser.Tweens.Tween).remove(); glow.setData('pulse', null).setAlpha(0); }
        b.power.setScale(armed ? 1.12 : 1);
      }
      // Cœur ciblable
      const canHit = targets.heart && side !== this.me;
      if (canHit && !b.heartIcon.getData('pulse')) b.heartIcon.setData('pulse', this.tweens.add({ targets: b.heartIcon, scale: 1.15, duration: 500, yoyo: true, repeat: -1 }));
      if (!canHit && b.heartIcon.getData('pulse')) { (b.heartIcon.getData('pulse') as Phaser.Tweens.Tween).remove(); b.heartIcon.setData('pulse', null).setScale(1); }
    }

    this.syncReticles(targets);
    this.tutoPoint();
    this.syncCursor();

    // --- mains
    jobs.push(this.layoutHand());
    jobs.push(this.layoutOppHand());

    // --- haut d'écran, consigne, boutons, insertion
    const myTurn = g.active === this.me && g.winner === null;
    const tn = Math.floor(g.turn / 2) + 1;
    this.turnTxt.setText(`${L('Tour', 'Turn')} ${tn}${CONFIG.MAX_TURNS_EACH ? `/${CONFIG.MAX_TURNS_EACH}` : ''}`).setColor(CONFIG.MAX_TURNS_EACH && tn >= CONFIG.MAX_TURNS_EACH - 1 ? '#ff8a7a' : '#f3ead8');
    this.phasePill.set(day ? L('☀ Jour', '☀ Day') : L('☾ Nuit', '☾ Night'), day ? '#ffe08a' : '#c3ccff');
    if (phaseFlipped) { sfx('chime'); this.tweens.add({ targets: this.phasePill, angle: 360, duration: ms(700), onComplete: () => this.phasePill.setAngle(0) }); }
    this.statusPill.set(myTurn ? L('À toi', 'Your turn') : L('Adversaire', 'Opponent'), myTurn ? '#a8f0bd' : '#f6e7cc');
    this.setHint(this.hintText());
    const sel = this.selHand ? CARD_BY_ID[cid(this.selHand)] : null;
    this.btnEnd.setVisible(myTurn).setLabel(L('Fin du tour', 'End turn'));
    this.btnCancel.setVisible(myTurn && (this.selHand !== null || this.selAtt !== null || this.selMove !== null || this.selPower));
    this.btnCast.setVisible(myTurn && !!sel && sel.kind === 'spell' && sel.target === 'none');
    const moving = this.selMove !== null ? g.players[this.me].board.find((c) => c.uid === this.selMove) : undefined;
    this.btnRecall.setVisible(myTurn && !sel && !!moving && CARD_BY_ID[moving.cardId].collectible)
      .setEnabled(g.players[this.me].mana >= CONFIG.RECALL_COST);
    this.drawInserts();
    this.updateEventBadge();

    // --- défausse : tas reconstruit à la reprise d'une partie, cartes reparties de la défausse retirées du tas, compteur
    if (this.prevHeart === null) this.rebuildPiles();
    for (const side of [0, 1] as Side[]) this.syncPile(side);
    if (this.graveUi) this.refreshGrave();

    // --- mémorise
    this.prev = cur;
    this.prevHeart = hearts;
    this.prevDay = day;
    if (g.winner !== null) this.time.delayedCall(ms(900), () => this.gameOver());
    return Promise.all(jobs).then(() => undefined);
  }

  /** Viseur rouge sur chaque créature ciblable : on voit d'un coup d'œil qui on peut toucher. */
  /** Curseur de souris (CSS, voir build-web.mjs) : celui de ma faction, poing fermé en glissant une carte,
   *  épée quand une de mes créatures (ou une créature qui vient d'arriver) choisit sa cible. */
  private syncCursor() {
    const aiming = this.selAtt !== null || !!this.aimPlace;
    document.body.dataset.cur = this.dragCur ? 'saisir' : aiming ? 'attaque' : state.faction;
  }

  private syncReticles(targets: { creatures: Set<number>; heart?: boolean }) {
    // clé -1 : le Cœur adverse, quand il est une cible possible (mêmes coins rouges que les créatures)
    const HEART = -1, hb = this.bars[1 - this.me];
    const pos = (k: number) => { if (k === HEART) return hb ? { x: hb.heartIcon.x, y: hb.heartIcon.y, hw: (hb.hearts[0].displayWidth / 2) * 0.95 + 8, hh: (hb.hearts[0].displayHeight / 2) * 0.95 + 8 } : null;
      const v = this.creatures.get(k); return v ? { x: v.x, y: v.y, hw: BOARD_CW / 2 + 8, hh: v.cardH / 2 + 8 } : null; };
    const want = new Set(targets.creatures); if (targets.heart) want.add(HEART);
    for (const [k, r] of this.reticles) if (!want.has(k) || !pos(k)) { this.tweens.killTweensOf(r); this.tweens.killTweensOf(r.list); r.destroy(); this.reticles.delete(k); }
    for (const k of want) {
      const p = pos(k);
      if (!p) continue;
      let r = this.reticles.get(k);
      if (!r) {
        // quatre coins « verrouillage de cible » autour de la cible (pas un rond barré : ça dirait « interdit »)
        const { hw, hh } = p, len = k === HEART ? Math.min(hw, hh) * 0.4 : BOARD_CW * 0.26, g = this.add.graphics();
        const draw = (w: number, col: number, a: number) => {
          g.lineStyle(w, col, a);
          for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            g.beginPath(); g.moveTo(sx * hw, sy * (hh - len)); g.lineTo(sx * hw, sy * hh); g.lineTo(sx * (hw - len), sy * hh); g.strokePath();
          }
        };
        draw(14, 0x000000, 0.5); draw(7, 0xff4a3a, 1);
        r = this.add.container(p.x, p.y, [g]).setDepth(k === HEART ? D.bar + 1 : D.board + 5).setScale(0.6).setAlpha(0);
        this.tweens.add({ targets: r, alpha: 1, scale: 1, duration: ms(160), ease: 'Back.out' });
        if (!reducedMotion) {
          this.tweens.add({ targets: g, scale: 1.07, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        r.disableInteractive();
        this.reticles.set(k, r);
      }
      r.setPosition(p.x, p.y);
    }
  }

  /** Changement Jour/Nuit sur une carte qui en dépend : soleil ou lune qui surgit, bonus ou malus affiché. */
  private dayNightPop(v: CardView, delta: number, day: boolean) {
    if (reducedMotion) return;
    const icon = this.add.image(v.x, v.y - v.cardH * 0.1, day ? 'i_jour' : 'i_nuit').setDepth(920).setScale(0).setAlpha(0);
    const size = BOARD_CW * 0.75 / icon.width;
    this.tweens.chain({ targets: icon, tweens: [
      { scale: size * 1.2, alpha: 1, angle: { from: -40, to: 0 }, duration: 260, ease: 'Back.out', delay: 250 },
      { scale: size, duration: 500 },
      { alpha: 0, y: icon.y - 60, duration: 300 },
    ], onComplete: () => icon.destroy() });
    this.time.delayedCall(400, () => floatNum(this, v.x, v.y - 60, delta));
    if (delta > 0) fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.2, 300);
    this.tweens.add({ targets: v, scale: delta > 0 ? 1.12 : 0.9, duration: 220, yoyo: true, delay: 300 });
  }

  /** Recale une créature exactement sur son emplacement (après une animation). */
  private snapToSlot(v: CardView) {
    for (const side of [0, 1] as Side[]) {
      const c = this.g.players[side].board.find((x) => x.uid === v.meta.uid);
      if (c && v.active) { this.tweens.killTweensOf(v); v.setPosition(slotX(c.slot), rowY(side === this.me, c.row)).setAngle(0).setScale(this.selAtt === c.uid ? 1.07 : 1); }
    }
  }

  private hitShake(v: CardView) {
    if (reducedMotion) return;
    // on secoue le contenu de la carte (toujours en 0,0), pas sa position : elle peut être en plein élan
    this.tweens.add({ targets: v.list, x: 12, duration: 45, yoyo: true, repeat: 3, onComplete: () => v.list.forEach((o) => (o as unknown as { x: number }).x = 0) });
  }

  private popIn(v: CardView) {
    v.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: v, scale: 1, alpha: 1, duration: ms(380), ease: 'Back.out' });
    fx(this, 'fx_poussiere', v.x, v.y + v.cardH * 0.3, BOARD_CW * 1.3);
  }

  /** Pile de pioche : dos de cartes empilés de travers. */
  private drawDeck(side: Side) {
    const b = this.bars[side], n = this.g.players[side].deck.length;
    b.deck.removeAll(true);
    for (let i = 0; i < Math.min(n, 12); i++) {
      const s = side * 1000 + i * 7;
      b.deck.add(this.add.image(jitter(s + 1) * 10, -i * 2.2 + jitter(s + 2) * 4, 'dos_carte').setDisplaySize(PILE_CW, PILE_CW * 4 / 3).setAngle(jitter(s + 3) * 22));
    }
    b.deckN.setText(String(n));
  }

  /** Position d'une carte dans l'éventail de la main. */
  private handSlot(i: number, n: number) {
    const spacing = n > 1 ? Math.min(LAND ? 205 : 190, (LAND ? 1100 : 760) / (n - 1)) : 0;
    const off = i - (n - 1) / 2;
    return { x: CX + off * spacing, y: Y.hand + off * off * 7, angle: off * 4 };
  }

  private layoutHand(): Promise<void> {
    const g = this.g, me = g.players[this.me], day = isDay(g);
    const jobs: Promise<void>[] = [];
    const ids = handKeys(me.hand);
    // cartes jouées / disparues
    for (const [id, v] of this.hand) if (!ids.includes(id)) { if (!v.meta.flying) v.destroy(); this.hand.delete(id); }
    const myTurn = g.active === this.me && g.winner === null;
    const legal = myTurn ? legalActions(g) : [];
    let drawIdx = 0;
    // créatures rappelées blessées : leurs PV restants s'affichent en rouge sur la carte en main
    const wounds = (me.wounds ?? []).slice();
    // carte posée qui attend la cible de son effet d'entrée : elle a quitté la main (sa place se referme)
    const lay = ids.filter((k) => k !== this.aimPlace?.key);
    ids.forEach((id) => {
      if (id === this.aimPlace?.key) return;
      const i = lay.indexOf(id);
      const slot = this.handSlot(i, lay.length);
      let v = this.hand.get(id);
      // carte rendue à la main (visée annulée, coup refusé) : elle redevient visible
      if (v && !v.meta.flying && (!v.visible || v.alpha < 1)) v.setVisible(true).setAlpha(1);
      const isNew = !v;
      if (!v) {
        v = new CardView(this, cid(id), HAND_CW, { faceDown: !this.known[this.me].has(id) });
        v.setInteractive({ useHandCursor: true, draggable: true });
        this.setupHandCard(v, id);
        const view = v;
        v.on('pointerover', () => {
          if (view.faceDown) return;
          this.setInfo(cid(view.meta.key as string));
          if (view.meta.dragging || view.meta.flying || this.selHand === view.meta.key) return;
          view.setDepth(D.lifted - 1);
          this.tweens.add({ targets: view, y: (view.meta.hy as number) - 70, scale: 1.12, angle: 0, duration: ms(130), ease: 'Sine.out' });
        });
        v.on('pointerout', () => {
          if (view.meta.dragging || view.meta.flying || this.selHand === view.meta.key) return;
          view.setDepth(D.hand + (view.meta.hi as number));
          this.tweens.add({ targets: view, y: view.meta.hy as number, scale: 1, angle: view.meta.ha as number, duration: ms(150), ease: 'Sine.out' });
        });
        this.hand.set(id, v);
      }
      v.meta.key = id;
      { const wi = wounds.findIndex((w) => w.id === cid(id)), c = CARD_BY_ID[cid(id)];
        if (c.kind === 'creature' && (wi >= 0 || v.meta.wounded)) {
          const w = wi >= 0 ? wounds.splice(wi, 1)[0] : null;
          v.setStats(c.atk, w ? Math.max(1, c.hp - w.damage) : c.hp, !!w?.damage); v.meta.wounded = w ? 1 : 0;
        } }
      const playable = legal.some((a) => a.type === 'play' && me.hand[a.handIdx] === cid(id));
      const discarding = legal.some((a) => a.type === 'discard');   // défausse imposée : toute la main est jetable
      const sel = this.selHand === id;
      v.setGlow(sel ? 0xf0c24b : discarding ? 0xff6a4a : playable ? 0x58d27a : null).setDim(myTurn && !playable && !discarding && (costOf(g, cid(id)) > me.mana || me.recalled.includes(cid(id))));
      v.setDepth(sel ? D.lifted : D.hand + i).setCycle(day, currentEvent(g) === 'e_eclipse');   // marque Jour / Nuit active allumée
      // créature en main : ses valeurs suivent la partie (morts, alliés, jour / nuit…), en vert si elles montent
      const cd = CARD_BY_ID[cid(id)];
      if (cd.kind === 'creature' && !v.faceDown) {
        const hs = handStats(g, this.me, cd.id); v.setStats(hs.atk, hs.hp, false);
        v.setKeywords(currentEvent(g) === 'e_terre_brulee' ? ['terre_brulee'] : []).setCost(costOf(g, cd.id));   // Terre brûlée : coûte 1 Lueur de plus, coût en rouge
      }
      // carte choisie : en paysage le cadre de droite la montre en grand ; en portrait (pas de survol au doigt),
      // elle se soulève et grossit pour qu'on la lise sans appui long
      const big = LAND ? 1.1 : 1.75, bx = Math.min(W - HAND_CW * big * 0.55, Math.max(HAND_CW * big * 0.55, slot.x));
      const target = sel ? { x: LAND ? slot.x : bx, y: slot.y - (LAND ? 60 : HAND_CW * 0.75), angle: 0, scale: big } : { x: slot.x, y: slot.y, angle: slot.angle, scale: 1 };
      v.meta.hy = slot.y; v.meta.ha = slot.angle; v.meta.hi = i;
      if (isNew && !this.known[this.me].has(id)) {
        // pioche : part du tas, se retourne en route
        const deck = this.bars[this.me].deck;
        sfx('draw', i * 0.08);
        v.setPosition(deck.x, deck.y).setScale(PILE_CW / HAND_CW).setAngle(jitter(i) * 20).setDepth(D.fly + i);
        const delay = drawIdx++ * 150;
        jobs.push((async () => {
          await wait(this, delay);
          await Promise.all([tween(this, { targets: v, x: target.x, y: target.y - 80, angle: target.angle, scale: 1, duration: ms(420), ease: 'Cubic.out' }), wait(this, 140).then(() => v!.flip(false))]);
          await tween(this, { targets: v, y: target.y, duration: ms(160), ease: 'Back.out' });
          v!.setDepth(D.hand + i);
        })());
        this.known[this.me].add(id);
      } else if (!v.meta.dragging && !v.meta.flying) {
        this.tweens.add({ targets: v, ...target, duration: ms(200), ease: 'Cubic.out' });
      }
    });
    return Promise.all(jobs).then(() => undefined);
  }

  /** Main adverse : éventail de dos de cartes ; les nouvelles arrivent depuis sa pioche. */
  private layoutOppHand(): Promise<void> {
    const n = this.g.players[1 - this.me].hand.length;
    const drawn = Math.max(0, n - this.oppHandShown);
    const redraw = () => {
      this.oppHand.removeAll(true);
      for (let i = 0; i < n; i++) {
        const off = i - (n - 1) / 2;
        this.oppHand.add(this.add.image(off * 26, Math.abs(off) * 3, 'dos_carte').setDisplaySize(62, 83).setAngle(off * 8));
      }
    };
    if (!drawn || reducedMotion) { redraw(); this.oppHandShown = n; return Promise.resolve(); }
    const deck = this.bars[1 - this.me].deck;
    const jobs: Promise<void>[] = [];
    for (let k = 0; k < drawn; k++) {
      const img = this.add.image(deck.x, deck.y, 'dos_carte').setDisplaySize(PILE_CW, PILE_CW * 4 / 3).setDepth(D.fly);
      jobs.push(wait(this, k * 150).then(() => tween(this, { targets: img, x: this.oppHand.x, y: this.oppHand.y, displayWidth: 62, displayHeight: 83, angle: jitter(k) * 30, duration: ms(400), ease: 'Cubic.out' })).then(() => img.destroy()));
    }
    this.oppHandShown = n;
    return Promise.all(jobs).then(redraw);
  }

  // =====================================================================================================
  // Cibles, consignes, zones d'insertion
  // =====================================================================================================
  private validTargets() {
    const g = this.g, out = { creatures: new Set<number>(), heart: false };
    if (g.active !== this.me || g.winner !== null) return out;
    const opp = (1 - this.me) as Side;
    if (this.aimPlace) g.players[opp].board.forEach((cr) => out.creatures.add(cr.uid));
    if (this.selHand) {
      const c = CARD_BY_ID[cid(this.selHand)];
      if (c.kind === 'spell' && c.target !== 'none') g.players[c.target === 'enemy' ? opp : this.me].board.forEach((cr) => out.creatures.add(cr.uid));
    }
    if (this.selPower) g.players[heroOf(g.players[this.me]).power.target === 'enemy' ? opp : this.me].board.forEach((cr) => out.creatures.add(cr.uid));
    if (this.selAtt !== null) {
      const att = g.players[this.me].board.find((c) => c.uid === this.selAtt);
      for (const t of attackTargets(g, att)) {
        if (t === 'heart') out.heart = true;
        else out.creatures.add(g.players[opp].board[t].uid);
      }
    }
    return out;
  }

  /** Consigne sur une ligne : la police rétrécit si le texte est long. */
  private setHint(str: string) {
    // rien à dire : le bandeau disparaît (portrait : il ne s'affiche que pendant une sélection)
    const on = str !== '';
    this.hint.setVisible(on);
    this.hintBg.setVisible(on);
    if (!on) return;
    let size = HINT.size;
    this.hint.setFontSize(size).setText(str);
    const fits = () => (LAND ? this.hint.height <= HINT.h - 12 : this.hint.width <= HINT.w - 36);
    while (!fits() && size > 18) this.hint.setFontSize(--size);
    // toujours trop long (journal du bot) : on coupe
    while (!fits() && str.length > 10) { str = str.slice(0, -2); this.hint.setText(str.trimEnd() + '…'); }
  }

  private hintText(): string {
    const g = this.g;
    if (g.winner !== null) return '';
    if (g.active !== this.me) return LAND ? this.lastMsg || L("Tour de l'adversaire…", 'Opponent’s turn…') : '';
    const me = g.players[this.me];
    if (this.mustDiscard()) { const n = me.discardDue ?? 1; return L(`Défausse imposée : touche ${n > 1 ? `les ${n} cartes` : 'la carte'} de ta main que tu jettes.`, `Forced discard: tap the card${n > 1 ? `s (${n})` : ''} you throw away from your hand.`); }
    if (this.aimPlace) { const c = CARD_BY_ID[cid(this.aimPlace.key)]; return L(`${c.name} arrive : choisis la cible de son effet (créature ennemie en surbrillance).`, `${c.name} arrives: pick the target of its effect (highlighted enemy creature).`); }
    if (this.selHand) {
      const c = CARD_BY_ID[cid(this.selHand)];
      if (c.kind === 'creature') return L(`Emplacement : en 2e ligne, elle est protégée par la créature devant elle${isRangedId(c.id) ? ' (et tire quand même)' : ' (et n’attaque que si la case devant est libre)'}`, `Pick a slot: in the back row, it’s shielded by the creature in front${isRangedId(c.id) ? ' (and still shoots)' : ' (and only attacks if the slot in front is free)'}`);
      if (c.target === 'none') return L('Touche « Lancer » ou glisse le sort vers le plateau.', 'Tap “Cast” or drag the spell onto the board.');
      return c.target === 'enemy' ? L('Touche une créature ennemie en surbrillance.', 'Tap a highlighted enemy creature.') : L('Touche une de tes créatures en surbrillance.', 'Tap one of your highlighted creatures.');
    }
    if (this.selPower) { const pw = heroOf(me).power; return L(`${pw.name} : touche ${pw.target === 'ally' ? 'un allié' : 'une créature ennemie'} (${pw.text})`, `${pw.name}: tap ${pw.target === 'ally' ? 'an ally' : 'an enemy creature'} (${pw.text})`); }
    const sel = me.board.find((c) => c.uid === this.selAtt || c.uid === this.selMove);
    if (sel) {
      const parts: string[] = [];
      if (this.selAtt !== null) {
        const t = attackTargets(g, sel);
        const foe = g.players[1 - this.me].board;
        if (isRanged(sel)) { const safe = L(', sans riposte', ', no retaliation'); const foeB = g.players[1 - this.me].board; parts.push(t.includes('heart') ? L(`À distance : vise une créature ou le Cœur${safe}`, `Ranged: target a creature or the Heart${safe}`) : foeB.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart')) ? L(`À distance${safe} : le Rempart arrête aussi les flèches, vise une cible en rouge`, `Ranged${safe}: the Bulwark stops arrows too, pick a red target`) : L(`À distance : vise n’importe quelle créature${safe}`, `Ranged: target any creature${safe}`)); }
        else parts.push(t.includes('heart') ? L('Ligne adverse percée : vise une créature ou le Cœur !', 'Enemy line broken: target a creature or the Heart!') : foe.some((c) => c.row === 0 && CARD_BY_ID[c.cardId].keywords.includes('rempart')) ? L('Rempart : il protège toutes les autres créatures, attaque-le d’abord.', 'Bulwark: it shields every other creature, attack it first.') : foe.some((c) => c.row === 1 && CARD_BY_ID[c.cardId].keywords.includes('rempart')) ? L('Rempart en 2e ligne : il protège le Cœur et passe avant les autres de sa ligne.', 'Bulwark in the back row: it shields the Heart and must be hit before the rest of its row.') : foe.some((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart')) ? L('Un Rempart protège le Cœur : attaque une créature.', 'A Bulwark shields the Heart: attack a creature.') : L('Attaque une créature de la 1re ligne adverse.', 'Attack a creature in the enemy front row.'));
      }
      if (this.selAtt === null && currentEvent(g) === 'e_brouillard' && isRanged(sel)) parts.push(L('Brouillard : elle ne peut pas tirer ce tour-ci', `${EVENTS.e_brouillard.name}: it can’t shoot this turn`));
      if (this.selAtt === null && sel.row === 1 && !isRanged(sel) && me.board.some((x) => x.row === 0 && x.slot === sel.slot)) parts.push(L('Bloquée : un allié est devant elle (corps à corps)', 'Blocked: an ally is in front of it (melee)'));
      if (this.selMove !== null && sel.movedTurn !== g.turn && !sel.attacked) parts.push(L('ou déplace-la (emplacement bleu)', 'or move it (blue slot)'));
      // états en cours (poison, sommeil, armure, bonus) : rappelés en tête, avec ce qu'ils font
      const st: string[] = [];
      if (sel.poison && sel.poison > 0) st.push(L(`☠ Empoisonnée : −${CONFIG.POISON_DMG} PV au début de tes ${sel.poison > 1 ? `${sel.poison} prochains tours` : 'prochain tour'}`, `☠ Poisoned: −${CONFIG.POISON_DMG} HP at the start of your next ${sel.poison > 1 ? `${sel.poison} turns` : 'turn'}`));
      if (isAsleep(g, sel)) st.push(L('Endormie : elle n’attaque pas ce tour-ci', 'Asleep: it can’t attack this turn'));
      if (sel.armor) st.push(L('Armure : le prochain dégât est absorbé', 'Armor: the next damage is absorbed'));
      const sign = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
      if (sel.buffAtk || sel.buffHp) st.push(L(`Bonus : ${[sel.buffAtk ? `${sign(sel.buffAtk)} ATQ` : '', sel.buffHp ? `${sign(sel.buffHp)} PV` : ''].filter(Boolean).join(' ')}`, `Bonus: ${[sel.buffAtk ? `${sign(sel.buffAtk)} ATK` : '', sel.buffHp ? `${sign(sel.buffHp)} HP` : ''].filter(Boolean).join(' ')}`));
      // pourquoi elle ne peut plus agir
      const why = sel.attacked ? L('Elle a déjà agi ce tour-ci.', 'It has already acted this turn.') : L('Elle ne peut plus agir ce tour-ci.', 'It can’t do anything else this turn.');
      const act = parts.join(' — ') || (isAsleep(g, sel) ? '' : why);
      return [st.join(' · '), act].filter(Boolean).join(LAND ? '\n' : ' — ') || why;
    }
    const ready = me.board.some((c) => isReady(g, c));
    return LAND ? L(`Lueur ${me.mana} · joue une carte${ready ? ', attaque avec une créature prête (halo vert)' : ''} ou finis ton tour.`, `Glimmer ${me.mana} · play a card${ready ? ', attack with a ready creature (green glow)' : ''} or end your turn.`) : '';
  }

  /** Emplacements libres en surbrillance : dorés pour poser la créature choisie, bleus pour déplacer. */
  private drawInserts() {
    this.inserts.forEach((o) => o.destroy());
    this.inserts = [];
    const g = this.g;
    if (g.active !== this.me || g.winner !== null) return;
    const c = this.selHand ? CARD_BY_ID[cid(this.selHand)] : null;
    const placing = !!c && c.kind === 'creature';
    const mv = this.selMove !== null ? g.players[this.me].board.find((c) => c.uid === this.selMove) : undefined;
    const moving = !!mv && mv.movedTurn !== g.turn && !mv.attacked;
    if (!placing && !moving) return;
    const color = placing ? 0xf0c24b : 0x6fb8ff;
    for (const f of freeSlots(g.players[this.me])) {
      const r = this.add.rectangle(slotX(f.slot), rowY(true, f.row), BOARD_CW, BOARD_CW * 4 / 3, color, 0.22).setStrokeStyle(5, color, 0.95).setDepth(D.board + 5).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: r, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
      r.on('pointerover', () => r.setFillStyle(color, 0.45));
      r.on('pointerout', () => r.setFillStyle(color, 0.22));
      r.on('pointerup', () => {
        if (placing && this.selHand) this.playCard(this.selHand, { row: f.row, slot: f.slot });
        else if (moving) this.moveSelected(f.row, f.slot);
      });
      this.inserts.push(r);
    }
    // pose au toucher sur une créature : elle glisse vers le côté opposé à celui touché (si la place est libre)
    if (placing) for (const occ of g.players[this.me].board) {
      if (pushTarget(g.players[this.me], occ.row, occ.slot, 1) === null && !slotFree(g.players[this.me], 1 - occ.row, occ.slot)) continue;
      const r = this.add.rectangle(slotX(occ.slot), rowY(true, occ.row), BOARD_CW, BOARD_CW * 4 / 3, color, 0.08).setStrokeStyle(3, color, 0.6).setDepth(D.board + 5).setInteractive({ useHandCursor: true });
      r.on('pointerup', (p: Phaser.Input.Pointer) => {
        const spot = this.spotAt(p.worldX, p.worldY);
        if (spot && this.selHand) this.playCard(this.selHand, { row: spot.row, slot: spot.slot, push: spot.push });
      });
      this.inserts.push(r);
    }
  }

  /** Emplacement visé par un point (glisser-déposer ou toucher) : libre, ou occupé si la créature en place peut glisser
   *  sur un emplacement voisin libre. Viser la moitié droite d'une créature la pousse à gauche, et inversement. */
  private spotAt(x: number, y: number): { row: 0 | 1; slot: number; push?: -1 | 1 | 'v' } | null {
    const me = this.g.players[this.me];
    let best: { row: 0 | 1; slot: number } | null = null, bd = Infinity;
    for (const row of [0, 1] as const) for (let slot = 0; slot < CONFIG.ROW_SIZE; slot++) {
      const d = Math.hypot(slotX(slot) - x, rowY(true, row) - y);
      if (d < bd) { bd = d; best = { row, slot }; }
    }
    if (!best || bd > SLOT_STEP * 0.75) return null;
    if (!me.board.some((c) => c.row === best!.row && c.slot === best!.slot)) return best;
    // viser le bord haut / bas de la créature (côté opposé à l'autre ligne) la pousse sur l'autre ligne ;
    // viser sa moitié droite / gauche la pousse à gauche / à droite
    const dx = (x - slotX(best.slot)) / (BOARD_CW / 2), dy = (y - rowY(true, best.row)) / (BOARD_CW * 2 / 3);
    const otherY = rowY(true, 1 - best.row), away = Math.sign(rowY(true, best.row) - otherY);   // côté opposé à l'autre ligne
    const vOk = slotFree(me, 1 - best.row, best.slot);
    const to = pushTarget(me, best.row, best.slot, x > slotX(best.slot) ? -1 : 1);
    const wantV = Math.abs(dy) > Math.abs(dx) && Math.sign(dy) === away;
    if (vOk && (wantV || to === null)) return { ...best, push: 'v' };
    return to === null ? null : { ...best, push: to < best.slot ? -1 : 1 };
  }

  /** Aperçu de la poussée pendant un glisser : la créature visée se décale vers sa future place. */
  private previewPush(spot: { row: 0 | 1; slot: number; push?: -1 | 1 | 'v' } | null) {
    const me = this.g.players[this.me];
    const occ = spot?.push ? me.board.find((c) => c.row === spot.row && c.slot === spot.slot) : undefined;
    if (this.pushPreview && this.pushPreview.uid !== occ?.uid) {
      const v = this.creatures.get(this.pushPreview.uid);
      if (v) this.tweens.add({ targets: v, x: this.pushPreview.x, y: this.pushPreview.y, duration: ms(140) });
      this.pushPreview = null;
    }
    if (occ && spot?.push && this.pushPreview && this.pushPreview.dir !== spot.push) {   // même créature, autre sens : on la replace d'abord
      const v = this.creatures.get(occ.uid);
      if (v) { this.tweens.killTweensOf(v); v.setPosition(this.pushPreview.x, this.pushPreview.y); }
      this.pushPreview = null;
    }
    if (occ && spot?.push && !this.pushPreview) {
      const v = this.creatures.get(occ.uid);
      if (v) {
        this.pushPreview = { uid: occ.uid, x: v.x, y: v.y, dir: spot.push };
        const to = spot.push === 'v' ? { y: rowY(true, occ.row) + (rowY(true, 1 - occ.row) - rowY(true, occ.row)) * 0.55 } : { x: slotX(spot.slot + spot.push * 0.55) };
        this.tweens.add({ targets: v, ...to, duration: ms(160), ease: 'Sine.out' });
      }
    }
  }

  /** Emplacement libre de ma rangée le plus proche d'un point (glisser-déposer), ou null. */
  private nearestFree(x: number, y: number) {
    let best: { row: 0 | 1; slot: number } | null = null, bd = Infinity;
    for (const f of freeSlots(this.g.players[this.me])) {
      const d = Math.hypot(slotX(f.slot) - x, rowY(true, f.row) - y);
      if (d < bd) { bd = d; best = f; }
    }
    return bd < SLOT_STEP * 0.9 ? best : null;
  }

  // =====================================================================================================
  // Interactions
  // =====================================================================================================
  private setupHandCard(v: CardView, firstKey: string) {
    // la clé de l'exemplaire peut changer (un autre exemplaire de la même carte quitte la main) : toujours la relire
    v.meta.key = firstKey;
    const key = () => v.meta.key as string;
    tapOrHold(v, () => cid(key()), (afterHold) => {
      if (this.busy || v.meta.dragged) return;
      if (this.mustDiscard()) { if (!afterHold) this.run({ type: 'discard', handIdx: handIndexOf(this.g.players[this.me].hand, key()) }); return; }
      const g = this.g;
      const can = g.active === this.me && g.winner === null && costOf(g, cid(key())) <= g.players[this.me].mana;
      if (afterHold && !can) return;   // simple consultation de la carte : rien à faire
      this.selAtt = null; this.selMove = null;
      this.selHand = can && (afterHold || this.selHand !== key()) ? key() : null;   // après l'aperçu : la carte est prête à poser
      sfx(this.selHand ? 'card' : can ? 'click' : 'nope');
      void this.refresh();
    }, 380, true);
    v.on('dragstart', () => {
      v.meta.dragged = 0;
      if (this.busy || this.mustDiscard() || !this.canPlay(key())) return;
      v.meta.dragging = 1; this.dragCur = true;
      this.selHand = key(); this.selAtt = null;
      void this.refresh();
      v.setDepth(D.fly).setAngle(0);
    });
    v.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => {
      if (!v.meta.dragging) return;
      v.meta.dragged = 1;
      v.setPosition(x, y).setScale(0.9);
      if (CARD_BY_ID[cid(key())].kind === 'creature') this.previewPush(this.spotAt(x, y));
    });
    v.on('dragend', (p: Phaser.Input.Pointer) => {
      if (!v.meta.dragging) return;
      v.meta.dragging = 0; this.dragCur = false; this.syncCursor();
      this.time.delayedCall(0, () => { v.meta.dragged = 0; });
      if (!v.meta.dragged) return;
      const c = CARD_BY_ID[cid(key())];
      const spot = c.kind === 'creature' ? this.spotAt(p.worldX, p.worldY) ?? this.nearestFree(p.worldX, p.worldY) : null;
      this.previewPush(null);
      if (spot) {
        this.playCard(key(), { row: spot.row, slot: spot.slot, push: (spot as { push?: -1 | 1 | 'v' }).push }, true);
      } else if (c.kind === 'spell' && c.target !== 'none') {
        const t = this.validTargets();
        const hit = [...this.creatures.values()].find((cv) => t.creatures.has(cv.meta.uid as number) && Math.abs(cv.x - p.worldX) < BOARD_CW / 2 && Math.abs(cv.y - p.worldY) < BOARD_CW * 0.67);
        if (hit) this.playCard(key(), { target: hit.meta.idx as number }, true);
        else void this.refresh();
      } else if (c.kind === 'spell' && p.worldY < (LAND ? Y.hand - 160 : Y.buttons - 60)) {
        this.playCard(key(), {}, true);
      } else void this.refresh();
    });
  }

  /** Aperçu plein écran d'une carte ; le toucher suivant le referme. */
  private openPreview(id: string) {
    const close = showPreview(this, id);
    // un toucher (pas un glisser : on peut faire pivoter la carte) referme l'aperçu
    const onUp = (p: Phaser.Input.Pointer) => { if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < 15) { this.input.off('pointerup', onUp); close(); } };
    this.time.delayedCall(0, () => this.input.on('pointerup', onUp));
  }

  private canPlay(key: string) {
    const g = this.g;
    if (g.active !== this.me || g.winner !== null) return false;
    return legalActions(g).some((a) => a.type === 'play' && g.players[this.me].hand[a.handIdx] === cid(key));
  }

  private onCreature(uid: number) {
    if (this.busy) return;
    const g = this.g;
    const v = this.creatures.get(uid);
    if (!v) return;
    const side = v.meta.side as Side, idx = v.meta.idx as number;
    if (g.active !== this.me || g.winner !== null) { if (!LAND) this.openPreview(v.card.id); return; }
    const t = this.validTargets();
    if (this.aimPlace) {
      if (side !== this.me && t.creatures.has(uid)) { const a = this.aimPlace; this.clearAim(true); this.playCard(a.key, { row: a.row, slot: a.slot, push: a.push, target: idx }, true); }
      return;
    }
    if (this.selHand && t.creatures.has(uid)) { this.playCard(this.selHand, { target: idx }); return; }
    if (this.selPower) { if (t.creatures.has(uid)) this.run({ type: 'power', idx }); else { this.selPower = false; void this.refresh(); } return; }
    if (side !== this.me) {
      if (this.selAtt !== null && t.creatures.has(uid)) this.attack(idx);
      else if (!LAND) this.openPreview(v.card.id);   // rien à faire dessus : on la montre en grand (un toucher referme)
      return;
    }
    // une de mes créatures : on la sélectionne (attaque si elle est prête, déplacement / rappel sinon)
    this.selHand = null;
    const c = g.players[side].board[idx];
    const again = this.selAtt === uid || this.selMove === uid;
    this.selAtt = !again && c && isReady(g, c) ? uid : null;
    this.selMove = !again && c ? uid : null;
    sfx('click');
    void this.refresh();
  }

  private onHeart(side: Side) {
    if (this.busy || side === this.me || this.selAtt === null) return;
    if (this.validTargets().heart) this.attack('heart');
  }

  private onPower() {
    if (this.busy || this.g.active !== this.me || this.g.winner !== null) return;
    if (!legalActions(this.g, false).some((a) => a.type === 'power')) {
      const p = this.g.players[this.me];
      sfx('nope');
      const pw = heroOf(p).power;
      this.setHint(p.powered ? L('Pouvoir déjà utilisé ce tour-ci.', 'Power already used this turn.') : p.mana < pw.cost ? L(`${pw.name} : il faut ${pw.cost} Lueur.`, `${pw.name}: needs ${pw.cost} Glimmer.`) : pw.target === 'none' ? L('Plus de place sur le plateau.', 'No room left on the board.') : L(`${pw.name} : aucune cible.`, `${pw.name}: no target.`));
      this.tweens.add({ targets: this.bars[this.me].power, angle: { from: -8, to: 8 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => this.bars[this.me].power.setAngle(0) });
      return;
    }
    if (heroOf(this.g.players[this.me]).power.target === 'none') { this.selHand = null; this.selAtt = null; this.selMove = null; this.run({ type: 'power' }); return; }
    this.selPower = !this.selPower;
    sfx(this.selPower ? 'chime' : 'click');
    this.selHand = null; this.selAtt = null; this.selMove = null;
    void this.refresh();
  }

  /** Paysage : le panneau de droite décrit le pouvoir. */
  private setPowerInfo(side: Side = this.me) {
    const h = heroOf(this.g.players[side]), pw = h.power;
    this.setHint(L(`${h.name} · ${pw.name} (${pw.cost} Lueur, 1×/tour) : ${pw.text}`, `${h.name} · ${pw.name} (${pw.cost} Glimmer, 1×/turn): ${pw.text}`));
  }

  private supply() {
    if (this.busy || this.g.active !== this.me) return;
    if (!legalActions(this.g, false).some((a) => a.type === 'supply')) return;
    this.run({ type: 'supply' });
  }

  /** Position du badge d'événement (rappel permanent de l'événement en cours). */
  // événement en cours (Brouillard…) : ordinateur, au centre de l'écran, à mi-hauteur entre les deux camps,
  // dans l'espace libre à droite du plateau (là où le regard passe sans cesse) ; téléphone, à gauche du bandeau
  private badgePos() { return LAND ? { x: (CX + SLOT_STEP + BOARD_CW / 2 + RIGHT_X - SHOW_CW / 2) / 2, y: Y.hint } : { x: 92, y: Y.hint }; }

  private updateEventBadge() {
    const id = currentEvent(this.g);
    if (id === this.eventShown && this.eventBadge) return;
    this.eventBadge?.destroy();
    this.eventBadge = null;
    this.eventShown = id;
    if (!id) return;
    const p = this.badgePos(), sz = LAND ? 120 : 110;
    const img = this.add.image(0, 0, id).setDisplaySize(sz, sz);
    const frame = this.add.rectangle(0, 0, sz + 8, sz + 8).setStrokeStyle(4, 0xf0c24b, 0.9);
    const name = text(this, 0, sz / 2 + 22, EVENTS[id].name, 22, '#f0c24b', { align: 'center', wordWrap: { width: sz + 60 } });
    this.eventBadge = this.add.container(p.x, p.y, [frame, img, name]).setDepth(D.bar).setSize(sz, sz).setInteractive({ useHandCursor: true });
    this.eventBadge.on('pointerup', () => this.revealEvent(id, false));
    this.eventBadge.on('pointerover', () => this.tweens.add({ targets: this.eventBadge, scale: 1.08, duration: 100 }));
    this.eventBadge.on('pointerout', () => this.tweens.add({ targets: this.eventBadge, scale: 1, duration: 100 }));
  }

  /** Grande carte d'événement au centre ; `auto` : se range seule dans le badge, sinon un tap la ferme. */
  /** Pendant la mise en scène d'un événement, `this.g` montre un état intermédiaire : la vraie partie est ici. */
  private gReal: GameState | null = null;
  private game0() { return this.gReal ?? this.g; }
  private eventCardClose: (() => void) | null = null;   // carte d'événement affichée (une seule à la fois)
  private revealEvent(id: string, auto: boolean): Promise<void> {
    if (this.eventCardClose) { this.eventCardClose(); if (!auto) return Promise.resolve(); }   // déjà ouverte : un 2e clic la range
    return new Promise((resolve) => {
      const w = LAND ? 420 : 560;
      const bg = panel(this, 0, 0, w, w * 1.25);
      // illustration dans la fenêtre du cadre (bordure de bois ≈ 9 % de chaque côté), avec un liseré doré
      const iw = w * 0.68, iy = -w * 0.17;
      const img = this.add.image(0, iy, id).setDisplaySize(iw, iw);
      const edge = this.add.rectangle(0, iy, iw + 6, iw + 6).setStrokeStyle(3, 0xf0c24b, 0.9);
      const t1 = text(this, 0, w * 0.32, EVENTS[id].name, Math.round(w * 0.085), '#f0c24b');
      const t2 = text(this, 0, w * 0.46, EVENTS[id].text, Math.round(w * 0.055), '#efe8d8', { align: 'center', wordWrap: { width: w * 0.84 } });
      const head = text(this, 0, -w * 0.69, L('Événement', 'Event'), Math.round(w * 0.06), '#b3ab98');
      const c = this.add.container(CX, LAND ? 520 : H * 0.45, [bg, img, edge, t1, t2, head]).setDepth(990).setScale(0.3, 0.3).setAlpha(0).setSize(w, w * 1.25).setInteractive();
      sparks(this, c.x, c.y, 0xd8b0ff, 30, 600);
      sfx('gong');
      this.tweens.add({ targets: c, alpha: 1, scaleX: 1, scaleY: 1, angle: { from: -8, to: 0 }, duration: ms(380), ease: 'Back.out' });
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        this.eventCardClose = null;
        this.input.off('pointerup', closeAnywhere);
        const p = this.badgePos();
        this.tweens.add({ targets: c, x: p.x, y: p.y, scaleX: 0.2, scaleY: 0.2, alpha: 0, duration: ms(420), ease: 'Cubic.in', onComplete: () => { c.destroy(); resolve(); } });
      };
      // ouverte à la main : un toucher n'importe où la range (le badge lui-même la range aussi)
      const closeAnywhere = (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => { if (!over.includes(this.eventBadge!)) close(); };
      this.eventCardClose = close;
      if (auto) this.time.delayedCall(ms(1900), close);
      else this.time.delayedCall(0, () => { if (!closed) this.input.on('pointerup', closeAnywhere); });
    });
  }

  private endPhase() {
    if (this.busy || this.g.active !== this.me) return;
    this.run({ type: 'endTurn' });
  }

  private playCard(id: string, o: { row?: 0 | 1; slot?: number; push?: -1 | 1 | 'v'; target?: number }, dragged = false) {
    const me = this.g.players[this.me], handIdx = handIndexOf(me.hand, id);
    if (handIdx < 0) return;
    // créature rappelée ce tour-ci : elle ne revient qu'au tour suivant (sinon le rappel effacerait poison, sommeil…)
    const card0 = cid(id);   // id = clé de main (« sq_zombie#0 ») : l'identifiant de carte est avant le #
    if (me.recalled.includes(card0) || costOf(this.g, card0) > me.mana) {
      sfx('nope'); this.cameras.main.shake(120, 0.003);
      const why = me.recalled.includes(card0) ? L('Rappelée ce tour-ci : elle ne pourra revenir qu’au prochain tour.', 'Recalled this turn: it can only come back next turn.') : '';
      this.selHand = null; void this.refresh().then(() => { if (why) this.setHint(why); }); return;
    }
    // effet d'entrée à viser : la créature attend sur son emplacement que le joueur touche sa cible
    const c0 = CARD_BY_ID[card0];
    if (c0.kind === 'creature' && o.row !== undefined && o.target === undefined && isAimed(c0) && this.g.players[1 - this.me].board.length) {
      this.startAim(id, o.row, o.slot ?? 0, o.push);
      return;
    }
    this.run({ type: 'play', handIdx, ...(o.row !== undefined ? { row: o.row, slot: o.slot } : {}), ...(o.push ? { push: o.push } : {}), ...(o.target !== undefined ? { target: { idx: o.target } } : {}) }, dragged);
  }

  private startAim(key: string, row: 0 | 1, slot: number, push?: -1 | 1 | 'v') {
    this.clearAim();
    // la carte quitte la main et se pose sur son emplacement ; son effet d'entrée attend qu'on touche sa cible
    const hv = this.hand.get(key);
    const x = slotX(slot), y = rowY(true, row);
    const ghost = new CardView(this, cid(key), BOARD_CW, { compact: true, still: true }).setPosition(hv?.x ?? x, hv?.y ?? y).setDepth(D.fly - 1).setGlow(0xf0c24b, true);
    if (hv) { this.tweens.killTweensOf(hv); hv.setVisible(false); }
    this.tweens.add({ targets: ghost, x, y, duration: reducedMotion ? 0 : ms(220), ease: 'Cubic.out', onComplete: () => { if (!reducedMotion) fx(this, 'fx_poussiere', x, y + ghost.cardH * 0.3, BOARD_CW * 1.3); } });
    this.aimPlace = { key, row, slot, push, ghost };
    this.selHand = key; this.selAtt = null; this.selMove = null; this.selPower = false;
    sfx('place');
    void this.refresh().then(() => { if (this.tuto && this.aimPlace) this.tutoShow(); });
  }

  /** Visée abandonnée : la carte revient dans la main. `played` : le coup part, la carte est déjà à sa place. */
  private clearAim(played = false) {
    if (!this.aimPlace) return;
    const { key, ghost } = this.aimPlace;
    this.tweens.killTweensOf(ghost);
    const hv = this.hand.get(key);
    if (hv) {
      // jouée : la carte de main (invisible) part de l'emplacement, la créature apparaît là où était la carte posée
      if (played) hv.setPosition(ghost.x, ghost.y).setScale(BOARD_CW / HAND_CW).setAngle(0).setAlpha(0).setVisible(true);
      else hv.setPosition(ghost.x, ghost.y).setScale(BOARD_CW / HAND_CW).setVisible(true);
    }
    ghost.destroy();
    this.aimPlace = null;
    if (this.tuto && !played) this.time.delayedCall(0, () => this.tutoShow());   // le repère du tutoriel revient sur la main
  }

  /** Défausse imposée par l'adversaire : à faire avant toute autre action. */
  private mustDiscard() {
    const g = this.g, me = g.players[this.me];
    return g.active === this.me && g.winner === null && !!me.discardDue && me.hand.length > 0;
  }

  private moveSelected(row: 0 | 1, slot: number) {
    const idx = this.g.players[this.me].board.findIndex((c) => c.uid === this.selMove);
    const c = this.g.players[this.me].board[idx];
    if (!c) return;
    if (c.movedTurn === this.g.turn) { this.setHint(L('Cette créature a déjà bougé ce tour-ci.', 'This creature already moved this turn.')); return; }
    sfx('place');
    this.run({ type: 'move', idx, row, slot });
  }

  private recallSelected() {
    const p = this.g.players[this.me];
    const idx = p.board.findIndex((c) => c.uid === this.selMove);
    if (idx < 0 || p.mana < CONFIG.RECALL_COST) return;
    this.recalling.add(p.board[idx].uid);
    this.run({ type: 'recall', idx });
  }

  /** Créature rappelée : elle file vers la main et y redevient une carte. */
  private async backToHand(v: CardView, x = CX, y = Y.hand) {
    v.setGlow(null).setDepth(D.fly);
    sfx('card');
    fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.1);
    await tween(this, { targets: v, x, y, scale: y === Y.hand ? HAND_CW / BOARD_CW : 0.5, angle: 0, alpha: 0.2, duration: ms(380), ease: 'Cubic.in' });
    v.destroy();
  }

  private attack(target: number | 'heart') {
    const att = this.g.players[this.me].board.findIndex((c) => c.uid === this.selAtt);
    if (att < 0) return;
    this.run({ type: 'attack', attacker: att, target });
  }

  /** Lance une action du joueur, puis laisse jouer le bot. */
  private run(a: Action, dragged = false) {
    if (this.busy) return;
    if (a.type !== 'discard' && this.mustDiscard()) { sfx('nope'); this.cameras.main.shake(120, 0.003); this.selHand = null; this.clearAim(); void this.refresh(); return; }
    if (this.online) { void this.runOnline(a, dragged); return; }
    const tutoOk = this.tuto && this.tutoAllows(a);
    if (this.tuto && !tutoOk) { sfx('nope'); this.cameras.main.shake(120, 0.003); this.selHand = null; this.selAtt = null; this.selMove = null; this.selPower = false; void this.refresh(); return; }
    this.busy = true;
    void this.perform(a, false, dragged).then(() => { this.busy = false; if (tutoOk) this.tutoAfter(); void this.botLoop(); });
  }

  /** Coup en ligne : envoyé au serveur (qui le vérifie), puis joué ici. Refusé : on resynchronise la partie. */
  private async runOnline(a: Action, dragged: boolean) {
    const on = this.online!;
    if (this.g.active !== this.me) return;
    this.busy = true;
    const r = await call(`room/act?code=${on.code}`, 'POST', { action: a, v: on.version }).catch(() => null);
    if (!r?.ok) { this.busy = false; this.scene.restart({ code: on.code }); return; }
    on.version = Math.max(on.version, Number(r.data.version));
    await this.perform(a, false, dragged);
    this.persist();
    this.busy = false;
  }

  // =====================================================================================================
  // Déroulement
  // =====================================================================================================
  private step(action: Action): string {
    const g = this.g;
    const lines: string[] = [];
    const who = (m: string) => whoSays(m, this.me);
    setLogger((m) => lines.push(who(m)));
    applyAction(g, action);
    setLogger(null);
    this.log.push(...lines);
    if (!this.online) this.persist();
    this.selHand = null;
    this.selAtt = null;
    this.selMove = null;
    this.selPower = false;
    return lines.join(' · ');
  }

  private async perform(action: Action, isBot: boolean, dragged = false) {
    const g = this.g;
    if (action.type === 'play') { await this.performPlay(action, isBot, dragged); return; }
    if (action.type === 'discard') { await this.performDiscard(action.handIdx); return; }
    if (action.type === 'power') { await this.performPower(action.idx, isBot); return; }
    if (action.type === 'attack') {
      const side = g.active;
      const attacker = g.players[side].board[action.attacker];
      const av = attacker ? this.creatures.get(attacker.uid) : undefined;
      this.hitFx = attacker && CARD_BY_ID[attacker.cardId].keywords.includes('venin') ? 'fx_poison' : 'fx_entaille';
      // Cœur visé : l'avatar du héros adverse
      const foeAv = this.bars[(1 - side) as Side].power;
      let tx = foeAv.x, ty = foeAv.y;
      if (action.target !== 'heart') { const tv = this.creatures.get(g.players[1 - side].board[action.target].uid); if (tv) { tx = tv.x; ty = tv.y; } }
      if (av && !reducedMotion && attacker && isRanged(attacker)) {
        // tir : la créature recule d'un pas, le projectile part, la cible est touchée — pas de riposte
        const ox = av.x, oy = av.y, tags = CARD_BY_ID[attacker.cardId].tags;
        const col = tags.includes('mage') || tags.includes('runiste') ? 0x9fc8ff : tags.includes('chaman') ? 0xa0ff70 : tags.includes('lanceur') || tags.includes('artilleur') ? 0xffa040 : tags.includes('demoniste') ? 0xff4a30 : 0xfff0c0;
        sfx(tags.some((t) => ['mage', 'chaman', 'runiste', 'demoniste'].includes(t)) ? 'chime' : 'swing');
        await tween(this, { targets: av, y: oy + (ty > oy ? -14 : 14), scale: 1.06, duration: 110, ease: 'Sine.out' });
        const shot = this.add.image(ox, oy, 'spark').setTint(col).setBlendMode('ADD').setDisplaySize(54, 54).setDepth(D.fly + 2);
        const trail = this.add.particles(0, 0, 'spark', { follow: shot, speed: 20, lifespan: 260, scale: { start: 0.7, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: col, blendMode: 'ADD', frequency: 12 }).setDepth(D.fly + 1);
        const arc = { t: 0 }, mx = (ox + tx) / 2, my = Math.min(oy, ty) - 120;
        void tween(this, { targets: av, y: oy, scale: 1, duration: 200, ease: 'Back.out' });
        await tween(this, { targets: arc, t: 1, duration: 300, ease: 'Sine.in', onUpdate: () => {
          const t = arc.t, u = 1 - t;
          shot.setPosition(u * u * ox + 2 * u * t * mx + t * t * tx, u * u * oy + 2 * u * t * my + t * t * ty);
        } });
        shot.destroy(); trail.stop(); this.time.delayedCall(300, () => trail.destroy());
        sparks(this, tx, ty, col, 14);
        sfx(action.target === 'heart' ? 'heart' : tags.includes('mage') || tags.includes('chaman') ? 'magic' : 'arrow');
        shake(this, 0.002);
        const msg = this.step(action);
        this.lastMsg = isBot ? msg || this.lastMsg : '';
        await this.refresh();
        this.snapToSlot(av);
        return;
      }
      if (av && !reducedMotion) {
        const ox = av.x, oy = av.y;
        av.setDepth(D.fly);
        sfx('swing');
        await tween(this, { targets: av, x: ox + (tx - ox) * 0.25, y: oy + (ty - oy) * 0.25 - 20, angle: -6, scale: 1.12, duration: 130, ease: 'Sine.out' });
        await tween(this, { targets: av, x: ox + (tx - ox) * 0.72, y: oy + (ty - oy) * 0.72, angle: 4, duration: 110, ease: 'Cubic.in' });
        sparks(this, tx, ty, 0xffe0a0, 16);
        sfx(action.target === 'heart' ? 'heart' : 'hit');
        shake(this, 0.003);
        const msg = this.step(action);   // toujours appliquer l'action (le message n'est affiché que pour le bot)
        this.lastMsg = isBot ? msg || this.lastMsg : '';
        const done = this.refresh();
        await tween(this, { targets: av, x: ox, y: oy, angle: 0, scale: 1, duration: 220, ease: 'Back.out' });
        av.setDepth(D.board);
        this.snapToSlot(av);
        await done;
        return;
      }
    }
    if (action.type === 'endTurn') this.hitFx = 'fx_poison';   // dégâts de début de tour : le poison
    const pre = action.type === 'endTurn' ? structuredClone(g) : null;
    const msg = this.step(action);
    this.lastMsg = isBot ? msg || this.lastMsg : '';
    const wasDay = this.prevDay;
    const newRound = action.type === 'endTurn' && g.turn % 2 === 0 && !!currentEvent(g);
    let done: Promise<void>;
    if (newRound && pre && g.winner === null) {
      // Nouvelle manche avec événement, dans l'ordre et sans se presser : d'abord la fin de tour SANS l'événement
      // (état intermédiaire, rejoué à part : le moteur est déterministe), la ronde des astres, la carte d'événement,
      // son animation plein écran ; ensuite seulement ses effets (flèches, pioche, soin…) arrivent sur le plateau.
      const id = currentEvent(g)!;
      pre.events = [];
      setLogger(null);
      applyAction(pre, action);
      this.gReal = g;
      this.g = pre;
      try {
        await this.refresh();
        while (Date.now() < this.cycleUntil && this.scene.isActive()) await wait(this, 100);   // après la lune / le soleil, bien visible
        await this.revealEvent(id, true);
        await this.eventFx(id);
      } finally { this.g = g; this.gReal = null; }
      this.hitFx = id === 'e_pluie_fleches' && this.textures.exists('fx_impact') ? 'fx_impact' : 'fx_entaille';
      done = this.refresh();
      this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 900);
    } else done = this.refresh();
    if (newRound) await done;   // l'événement a fini d'agir sur les cartes : alors seulement, la suite
    if (action.type === 'endTurn' && g.winner === null) {
      const day = isDay(g);
      const left = CONFIG.MAX_TURNS_EACH ? CONFIG.MAX_TURNS_EACH - Math.floor(g.turn / 2) : 99;   // tours restants (celui-ci compris)
      const warn = left <= 2 ? (left === 1 ? L(' · Dernier tour !', ' · Last turn!') : L(' · Avant-dernier tour', ' · Second-to-last turn')) : '';
      banner(this, `${day ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${g.active === this.me ? L('À toi de jouer !', 'Your turn!') : L("Tour de l'adversaire", 'Opponent’s turn')}${warn}`, day ? 'i_jour' : 'i_nuit');
      if (wasDay !== null && wasDay !== day) sparks(this, W / 2, H * 0.42, day ? 0xffd070 : 0x9fb0ff, 30, 700);
    }
    await done;
  }

  /** Pouvoir du héros : l'avatar s'anime, puis l'effet propre au pouvoir (orbe, carreau, poison, renfort). */
  private async performPower(idx: number | undefined, isBot: boolean) {
    const g = this.g, side = g.active, p = g.players[side];
    const pw = heroOf(p).power;
    const c = pw.target === 'none' ? undefined : g.players[pw.target === 'ally' ? side : (1 - side) as Side].board[idx ?? -1];
    const v = c ? this.creatures.get(c.uid) : undefined;
    const before = new Set(g.players[side].board.map((x) => x.uid));
    const finish = async () => {
      this.powerFxUid = pw.target === 'ally' && c ? c.uid : -1;
      const msg = this.step({ type: 'power', idx });
      this.lastMsg = isBot ? msg || this.lastMsg : '';
      await this.refresh();
      this.powerFxUid = -1;
    };
    if (reducedMotion || (pw.target !== 'none' && !v)) { await finish(); return; }
    const medal = this.bars[side].power;
    const COL = { bless: [0xffd870, 0xfff6d0], rage: [0xff4a26, 0xffa040], shot: [0xd8e4ff, 0xffffff], curse: [0x70ff40, 0xc0ff90],
      summon: [FACTION[p.faction].glow, 0xffe8b0] }[pw.fx];
    // 1) l'avatar s'active : nom du pouvoir, étincelles, sursaut
    const name = text(this, medal.x, medal.y - 110, pw.name, 40, '#' + COL[0].toString(16).padStart(6, '0')).setDepth(950).setScale(0.4).setAlpha(0);
    this.tweens.chain({ targets: name, tweens: [{ scale: 1, alpha: 1, duration: 200, ease: 'Back.out' }, { y: name.y - 40, alpha: 0, duration: 600, delay: 500 }], onComplete: () => name.destroy() });
    sparks(this, medal.x, medal.y, COL[0], 18, 360);
    await tween(this, pw.fx === 'rage'
      ? { targets: medal, scale: 1.25, angle: { from: -10, to: 10 }, duration: 70, yoyo: true, repeat: 2, ease: 'Sine.inOut' }
      : { targets: medal, scale: 1.22, duration: 170, yoyo: true, ease: 'Sine.out' });
    medal.setAngle(0);

    if (pw.fx === 'summon') {
      // renfort : cor (ou sifflet), poussière, la recrue surgit dans son emplacement
      sfx('place');
      await finish();
      const nc = g.players[side].board.find((x) => !before.has(x.uid));
      const nv = nc && this.creatures.get(nc.uid);
      if (nv) {
        fx(this, 'fx_poussiere', nv.x, nv.y + nv.cardH * 0.3, BOARD_CW * 1.6);
        sparks(this, nv.x, nv.y, COL[0], 24, 480);
        const ring = this.add.circle(nv.x, nv.y, BOARD_CW * 0.5).setStrokeStyle(8, COL[1]).setDepth(935).setScale(0.3);
        this.tweens.add({ targets: ring, scale: 1.8, alpha: 0, duration: 600, ease: 'Sine.out', onComplete: () => ring.destroy() });
      }
      return;
    }

    // 2) projectile vers la créature : orbe (soutien), carreau (tir) ou fiole (poison)
    const tv = v!;
    const proj = this.add.image(medal.x, medal.y, 'spark').setTint(COL[1]).setBlendMode('ADD').setDisplaySize(pw.fx === 'shot' ? 46 : 90, pw.fx === 'shot' ? 46 : 90).setDepth(940);
    const trail = this.add.particles(0, 0, 'spark', { follow: proj, speed: 30, lifespan: pw.fx === 'shot' ? 200 : 380, scale: { start: 0.9, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: COL[0], blendMode: 'ADD', frequency: 12 }).setDepth(939);
    const lift = { bless: 260, rage: 60, shot: 30, curse: 180 }[pw.fx];
    const mx = (medal.x + tv.x) / 2, my = Math.min(medal.y, tv.y) - lift;
    const path = { t: 0 };
    if (pw.fx === 'shot') sfx('swing');
    await tween(this, { targets: path, t: 1, duration: { bless: 520, rage: 300, shot: 220, curse: 600 }[pw.fx], ease: pw.fx === 'bless' || pw.fx === 'curse' ? 'Sine.inOut' : 'Cubic.in', onUpdate: () => {
      const t = path.t, u = 1 - t;
      const wob = pw.fx === 'curse' ? Math.sin(t * Math.PI * 4) * 26 : 0;   // le poison ondule
      proj.setPosition(u * u * medal.x + 2 * u * t * mx + t * t * tv.x + wob, u * u * medal.y + 2 * u * t * my + t * t * tv.y);
    } });
    proj.destroy();
    trail.stop();
    this.time.delayedCall(400, () => trail.destroy());

    if (pw.fx === 'bless') await this.blessFx(tv, COL[0]);
    else if (pw.fx === 'rage') await this.rageFx(tv, COL[0]);
    else if (pw.fx === 'shot') { sparks(this, tv.x, tv.y, 0xffffff, 18, 520); shake(this, 0.004); }
    else { sfx('poison'); fx(this, 'fx_poison', tv.x, tv.y, BOARD_CW * 1.5); sparks(this, tv.x, tv.y, COL[0], 22, 380); }
    const buff = pw.effects.find((e) => e.t === 'buffTarget') as { atk: number; hp: number } | undefined;
    if (buff) {
      const gain = `+${buff.atk}/+${buff.hp}`;
      const t = text(this, tv.x, tv.y - tv.cardH * 0.25, pw.fx === 'rage' ? L(`RAGE ! ${gain}`, `RAGE! ${gain}`) : gain, pw.fx === 'rage' ? 60 : 56, pw.fx === 'rage' ? '#ff6a4a' : '#ffe08a').setDepth(950).setScale(0.5);
      this.tweens.chain({ targets: t, tweens: [{ scale: 1.2, duration: 160, ease: 'Back.out' }, { y: t.y - 120, alpha: 0, scale: 1, duration: 900, ease: 'Sine.in' }], onComplete: () => t.destroy() });
    }
    await finish();
  }

  /** Bénédiction : rayon de lumière dorée, anneau qui s'élargit, étincelles qui montent, la carte s'élève. */
  private async blessFx(v: CardView, col: number) {
    sfx('bless');
    const foot = v.y + v.cardH / 2;
    const beam = this.add.rectangle(v.x, foot, BOARD_CW * 0.9, foot + 40, 0xfff0b0).setOrigin(0.5, 1).setBlendMode('ADD').setAlpha(0).setDepth(930);
    beam.scaleX = 0.15;
    const core = this.add.rectangle(v.x, foot, BOARD_CW * 0.3, foot + 40, 0xffffff).setOrigin(0.5, 1).setBlendMode('ADD').setAlpha(0).setDepth(931);
    this.tweens.chain({ targets: beam, tweens: [{ alpha: 0.55, scaleX: 1, duration: 220, ease: 'Sine.out' }, { alpha: 0, scaleX: 0.2, duration: 600, delay: 350, ease: 'Sine.in' }], onComplete: () => beam.destroy() });
    this.tweens.chain({ targets: core, tweens: [{ alpha: 0.8, duration: 160 }, { alpha: 0, duration: 500, delay: 300 }], onComplete: () => core.destroy() });
    fx(this, 'fx_lumiere', v.x, v.y, BOARD_CW * 1.7, 80);
    for (const [d, w] of [[0, 10], [180, 6]] as const) {
      const ring = this.add.circle(v.x, v.y, BOARD_CW * 0.5).setStrokeStyle(w, col).setDepth(935).setScale(0.3).setAlpha(1);
      this.tweens.add({ targets: ring, scale: 1.7, alpha: 0, duration: 700, delay: 120 + d, ease: 'Sine.out', onComplete: () => ring.destroy() });
    }
    const rise = this.add.particles(v.x, v.y + v.cardH * 0.3, 'spark', {
      x: { min: -BOARD_CW * 0.45, max: BOARD_CW * 0.45 }, speedY: { min: -260, max: -120 }, speedX: { min: -20, max: 20 }, lifespan: { min: 500, max: 900 },
      scale: { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 }, tint: [col, 0xffffff], blendMode: 'ADD', frequency: 18,
    }).setDepth(936);
    this.time.delayedCall(650, () => rise.stop());
    this.time.delayedCall(1600, () => rise.destroy());
    const y0 = v.y;
    await tween(this, { targets: v, y: y0 - 26, scale: 1.16, duration: 260, ease: 'Sine.out' });
    await tween(this, { targets: v, y: y0, scale: 1, duration: 320, ease: 'Bounce.out' });
    this.snapToSlot(v);
  }

  /** Rage : onde de choc rouge, explosion, la carte tremble et gonfle, l'écran secoue. */
  private async rageFx(v: CardView, col: number) {
    sfx('rage');
    shake(this, 0.009);
    const boom = this.add.image(v.x, v.y, 'fx_explosion').setTint(0xff5a30).setDepth(930).setAlpha(0);
    const base = BOARD_CW * 1.7 / Math.max(boom.width, boom.height);
    boom.setScale(base * 0.3);
    this.tweens.chain({ targets: boom, tweens: [{ scale: base * 1.1, alpha: 1, duration: 140, ease: 'Back.out' }, { scale: base * 1.35, alpha: 0, angle: 20, duration: 480, ease: 'Sine.in' }], onComplete: () => boom.destroy() });
    for (const [d, w] of [[0, 14], [110, 8], [220, 5]] as const) {
      const ring = this.add.circle(v.x, v.y, BOARD_CW * 0.45).setStrokeStyle(w, d ? 0xffa040 : col).setDepth(935).setScale(0.2);
      this.tweens.add({ targets: ring, scale: 2, alpha: 0, duration: 520, delay: d, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    }
    const flash = this.add.rectangle(v.x, v.y, v.cardW * 1.02, v.cardH * 1.02, 0xff2a10).setBlendMode('ADD').setDepth(D.fly + 1).setAlpha(0.85);
    this.tweens.add({ targets: flash, alpha: 0, duration: 700, ease: 'Sine.in', onComplete: () => flash.destroy() });
    sparks(this, v.x, v.y, col, 30, 620);
    sparks(this, v.x, v.y, 0xffc060, 16, 420);
    // vapeur de colère : bouffées qui montent des épaules
    const fume = this.add.particles(v.x, v.y - v.cardH * 0.35, 'spark', {
      x: { min: -BOARD_CW * 0.4, max: BOARD_CW * 0.4 }, speedY: { min: -200, max: -90 }, lifespan: 600, scale: { start: 0.6, end: 1.6 }, alpha: { start: 0.5, end: 0 }, tint: 0xff7050, frequency: 30,
    }).setDepth(936);
    this.time.delayedCall(700, () => fume.stop());
    this.time.delayedCall(1400, () => fume.destroy());
    v.setDepth(D.fly);
    await tween(this, { targets: v, scale: 1.28, duration: 120, ease: 'Back.out' });
    await tween(this, { targets: v, angle: { from: -7, to: 7 }, duration: 50, yoyo: true, repeat: 4 });
    await tween(this, { targets: v, scale: 1, angle: 0, duration: 260, ease: 'Back.out' });
    v.setDepth(D.board);
    this.snapToSlot(v);
  }

  /** Carte jouée : sort de la main (ou de la main adverse, face cachée), se montre, puis se pose ou agit et file en défausse. */
  private async performPlay(action: Extract<Action, { type: 'play' }>, isBot: boolean, dragged: boolean) {
    const g = this.g;
    const side = g.active;
    const mine = side === this.me;
    const id = g.players[side].hand[action.handIdx];
    const card = CARD_BY_ID[id];
    let v: CardView;
    if (mine) {
      // l'exemplaire joué quitte la main ; les exemplaires suivants de la même carte prennent sa clé
      const key = handKeys(g.players[side].hand)[action.handIdx];
      v = this.hand.get(key)!;
      this.hand.delete(key);
      const k0 = Number(key.split('#')[1]);
      for (let k = k0 + 1; this.hand.has(`${id}#${k}`); k++) { const nv = this.hand.get(`${id}#${k}`)!; nv.meta.key = `${id}#${k - 1}`; this.hand.set(`${id}#${k - 1}`, nv); this.hand.delete(`${id}#${k}`); this.known[this.me].delete(`${id}#${k}`); }
      v.meta.flying = 1;
      v.setGlow(null).setDepth(D.fly);
    } else {
      v = new CardView(this, id, HAND_CW, { faceDown: true }).setPosition(this.oppHand.x, this.oppHand.y).setScale(62 / HAND_CW).setDepth(D.fly);
      this.oppHandShown = Math.max(0, this.oppHandShown - 1);
    }
    const show = { x: CX, y: LAND ? Y.hint : H * 0.42 };
    sfx('card');
    if (!(dragged && card.kind === 'creature')) {
      await tween(this, { targets: v, ...show, angle: 0, scale: SHOW_CW / HAND_CW, duration: ms(320), ease: 'Cubic.out' });
      if (!mine) { await v.flip(false); await wait(this, 600); } else await wait(this, 140);
    }
    // effets visibles d'un sort : positions prises avant l'action (les cibles peuvent mourir)
    const spellFx = this.effectSpots(side, card, action.target?.idx);
    if (card.kind === 'creature') this.pendingUid = g.nextUid;
    const msg = this.step(action);
    this.lastMsg = isBot ? msg || this.lastMsg : '';

    if (card.kind === 'creature') {
      const done = this.refresh();
      const dest = this.creatures.get(this.pendingUid);
      if (dest) {
        await tween(this, { targets: v, x: dest.x, y: dest.y - 30, angle: 0, scale: BOARD_CW / HAND_CW, duration: ms(280), ease: 'Cubic.in' });
        v.destroy();
        this.pendingUid = -1;
        dest.setAlpha(1).setScale(1.25);
        await tween(this, { targets: dest, scale: 1, duration: ms(260), ease: 'Bounce.out' });
        fx(this, 'fx_poussiere', dest.x, dest.y + dest.cardH * 0.3, BOARD_CW * 1.5);
        sparks(this, dest.x, dest.y + dest.cardH * 0.4, 0xd8c8a0, 14, 300);
        shake(this, 0.003);
        for (const [k, x, y] of spellFx.filter(([k]) => k !== 'fx_renfort')) fx(this, k, x, y, BOARD_CW * 1.3, 100);
        void this.refresh();
      } else { v.destroy(); this.pendingUid = -1; void this.refresh(); }
      await done;
    } else {
      const done = this.refresh();
      for (const [k, x, y] of spellFx) { fx(this, k, x, y, BOARD_CW * 1.45); sparks(this, x, y, k === 'fx_soin' ? 0x80ff90 : k === 'fx_poison' ? 0x90ff50 : 0xffd070, 12, 320); }
      await wait(this, 520);
      await Promise.all([done, this.toDiscard(side, v)]);
    }
  }

  /** Où montrer les effets d'une carte (sort ou effet d'entrée). */
  private effectSpots(side: Side, card: Card, targetIdx?: number): [string, number, number][] {
    const g = this.g, foe = (1 - side) as Side, out: [string, number, number][] = [];
    const at = (s: Side, i: number) => { const c = g.players[s].board[i]; const v = c && this.creatures.get(c.uid); return v ? [v.x, v.y] as const : null; };
    const all = (s: Side) => g.players[s].board.map((_, i) => at(s, i)).filter(Boolean) as (readonly [number, number])[];
    const heart = (s: Side) => [this.bars[s].power.x, this.bars[s].power.y] as const;   // le héros (avatar)
    const tgt = targetIdx !== undefined ? at(card.kind === 'creature' || card.target === 'enemy' ? foe : side, targetIdx) : null;
    const push = (k: string, p: readonly [number, number] | null) => { if (p) out.push([k, p[0], p[1]]); };
    for (const e of card.onPlay) {
      switch (e.t) {
        case 'hitTarget': case 'hitEnemy': push('fx_entaille', tgt); break;
        case 'poisonEnemy': push('fx_poison', tgt); break;
        case 'killTargetIfHpLE': push(card.faction === 'humains' || card.faction === 'elfes' ? 'fx_lumiere' : 'fx_poison', tgt); break;
        case 'buffTarget': push('fx_renfort', tgt); break;
        case 'healTarget': push('fx_soin', tgt); break;
        case 'armorTarget': push('fx_armure', tgt); break;
        case 'buffAllies': all(side).forEach((p) => push('fx_renfort', p)); break;
        case 'hitAllEnemies': all(foe).forEach((p) => push('fx_explosion', p)); break;
        case 'hurtHeart': push('fx_explosion', heart(foe)); break;
        case 'healHeart': push('fx_soin', heart(side)); break;
        default: break;
      }
    }
    return out;
  }

  /** Défausse imposée : la carte choisie quitte la main (révélée) et file sur la défausse. */
  private async performDiscard(handIdx: number) {
    const g = this.g, side = g.active as Side, id = g.players[side].hand[handIdx];
    let x = this.oppHand.x, y = this.oppHand.y, sc = 62 / HAND_CW;
    if (side === this.me) {
      const key = handKeys(g.players[side].hand)[handIdx], hv = key ? this.hand.get(key) : undefined;
      if (hv) { x = hv.x; y = hv.y; sc = hv.scale; }
    } else this.oppHandShown = Math.max(0, this.oppHandShown - 1);
    const msg = this.step({ type: 'discard', handIdx });
    this.lastMsg = side === this.me ? '' : msg || this.lastMsg;
    if (!id || !CARD_BY_ID[id]) { await this.refresh(); return; }
    const v = new CardView(this, id, HAND_CW, {}).setPosition(x, y).setScale(sc).setDepth(D.fly);
    sfx('card');
    const done = this.refresh();
    if (!reducedMotion) {
      await tween(this, { targets: v, x: CX, y: LAND ? Y.hint : H * 0.42, angle: 0, scale: SHOW_CW / HAND_CW, duration: ms(300), ease: 'Cubic.out' });
      await wait(this, side === this.me ? 250 : 700);
    }
    await Promise.all([done, this.toDiscard(side, v)]);
  }

  /** Créature morte : éclair, tremblement, puis envol vers la défausse. */
  private async dies(v: CardView, side: Side, poisoned = false) {
    v.setGlow(null).setDepth(D.fly);
    if (!reducedMotion) {
      fx(this, poisoned ? 'fx_poison' : 'fx_impact', v.x, v.y, BOARD_CW * 1.2);
      if (poisoned) sparks(this, v.x, v.y, 0x90ff50, 18, 320);
      sparks(this, v.x, v.y, 0xffb070, 20);
      await tween(this, { targets: v, angle: { from: -6, to: 6 }, scale: 1.08, duration: 70, yoyo: true, repeat: 2 });
      v.each((o: Phaser.GameObjects.GameObject) => (o as unknown as { setAlpha?: (a: number) => void }).setAlpha?.(0.85));
    }
    await this.toDiscard(side, v);
  }

  /** Envoie une carte sur la défausse : elle y reste, posée de travers sur le tas. */
  private async toDiscard(side: Side, v: CardView) {
    const pile = this.discard[side];
    const y = side === this.me ? Y.meBar : Y.oppBar;
    const k = pile.length;
    const s = side * 5000 + k * 13;
    v.disableInteractive();
    v.hideStats();
    sfx('draw', 0.1);
    await tween(this, { targets: v, x: DISCARD_X + jitter(s + 1) * 26, y: y + jitter(s + 2) * 18, angle: jitter(s + 3) * 60, scale: PILE_CW / v.cardW, duration: ms(380), ease: 'Cubic.inOut' });
    v.setDepth(D.pile + k % 50);
    pile.push(v);
    if (pile.length > 10) pile.shift()!.destroy();
    this.syncPile(side);
  }

  /** Reprise d'une partie : le tas de défausse montre les dernières cartes de `grave`. */
  private rebuildPiles() {
    for (const side of [0, 1] as Side[]) {
      const grave = this.g.players[side].grave;
      if (!grave?.length || this.discard[side].length) continue;
      const y = side === this.me ? Y.meBar : Y.oppBar;
      grave.slice(-6).forEach((id, k) => {
        if (!CARD_BY_ID[id]) return;
        const s = side * 5000 + k * 13;
        const v = new CardView(this, id, PILE_CW, { still: true, noStats: true }).setPosition(DISCARD_X + jitter(s + 1) * 26, y + jitter(s + 2) * 18).setAngle(jitter(s + 3) * 60).setDepth(D.pile + k);
        this.discard[side].push(v);
      });
    }
  }

  /** Tas de défausse fidèle à `grave` : une carte repartie (rendue en main, ranimée) quitte le tas ; compteur à jour. */
  private syncPile(side: Side) {
    const grave = this.g.players[side].grave;
    const badge = this.graveBadge[side];
    if (badge) { (badge.getData('txt') as Phaser.GameObjects.Text).setText(String(grave?.length ?? 0)); badge.setVisible(!!grave?.length); }
    if (!grave) return;   // vieille partie (ou serveur) sans défausse : on n'y touche pas
    const pile = this.discard[side];
    const n = (id: string) => grave.reduce((a, x) => a + (x === id ? 1 : 0), 0);
    for (let i = pile.length - 1; i >= 0; i--) {
      const id = pile[i].card.id;
      if (pile.filter((v) => v.card.id === id).length <= n(id)) continue;
      const [v] = pile.splice(i, 1);
      v.meta.leaving = 1;
      this.tweens.add({ targets: v, alpha: 0, scale: v.scale * 1.6, y: v.y - 60, duration: ms(400), ease: 'Sine.in', onComplete: () => v.destroy() });
      sparks(this, v.x, v.y, 0xd8c8ff, 12, 260);
    }
  }

  /** Croissance (début de manche) : la carte pulse, éclat de renfort, « +1 ATQ » vert qui monte. */
  private growPop(v: CardView, atk: number, hp: number) {
    fx(this, 'fx_renfort', v.x, v.y, BOARD_CW * 1.2);
    this.tweens.add({ targets: v, scale: 1.14, duration: ms(180), yoyo: true, repeat: 1, ease: 'Sine.inOut' });
    sparks(this, v.x, v.y + v.cardH * 0.2, 0x8dff9a, 14, 300);
    if (reducedMotion) return;
    const parts = [...(atk > 0 ? [L(`+${atk} ATQ`, `+${atk} ATK`)] : []), ...(hp > 0 ? [L(`+${hp} PV`, `+${hp} HP`)] : [])];
    const t = text(this, v.x, v.y - v.cardH * 0.2, parts.join('  '), 52, '#8dff9a').setDepth(950).setScale(0.5);
    this.tweens.chain({ targets: t, tweens: [{ scale: 1.15, duration: 170, ease: 'Back.out' }, { y: t.y - 120, alpha: 0, scale: 1, duration: 950, delay: 250, ease: 'Sine.in' }], onComplete: () => t.destroy() });
  }

  /** Endormie par un effet : des « z » s'envolent de la carte, petit tintement magique. */
  private sleepPop(v: CardView) {
    sfx('magic');
    this.tweens.add({ targets: v, scale: 0.92, duration: ms(160), yoyo: true, ease: 'Sine.inOut' });
    if (reducedMotion) return;
    for (let i = 0; i < 3; i++) {
      const z = this.add.image(v.x - BOARD_CW * 0.15, v.y - v.cardH * 0.1, 'i_sommeil').setDepth(930).setAlpha(0);
      const sc = (BOARD_CW * (0.3 + i * 0.1)) / z.width;
      z.setScale(sc * 0.3);
      this.tweens.chain({ targets: z, tweens: [
        { alpha: 1, scale: sc, x: z.x + BOARD_CW * (0.15 + i * 0.12), y: z.y - BOARD_CW * (0.3 + i * 0.25), duration: 380, delay: i * 180, ease: 'Back.out' },
        { alpha: 0, y: `-=${BOARD_CW * 0.4}`, x: `+=${BOARD_CW * 0.15}`, duration: 500, ease: 'Sine.in' },
      ], onComplete: () => z.destroy() });
    }
    sparks(this, v.x, v.y, 0xb8c4ff, 12, 260);
  }

  // =====================================================================================================
  // Défausse : liste des cartes jouées / perdues de chaque camp (la plus récente d'abord)
  // =====================================================================================================
  private graveKey() { return this.g.players.map((p) => (p.grave ?? []).join(',')).join('|'); }

  private refreshGrave() {
    const ui = this.graveUi;
    if (ui && ui.key !== this.graveKey()) this.openGrave(ui.side, ui.scroll);
  }

  private closeGrave() {
    const ui = this.graveUi;
    if (!ui) return;
    this.graveUi = null;
    ui.zoom?.();
    ui.off();
    ui.objs.forEach((o) => o.destroy());
  }

  /** Fenêtre de la défausse : bascule Moi / Adversaire, cartes en grille défilante, toucher une carte l'agrandit.
   *  Fermeture : croix, toucher à côté, Échap. Le jeu continue derrière (le bot peut jouer, la liste se met à jour). */
  private openGrave(side: Side, scroll = 0) {
    if (!this.g) return;
    const reopen = !!this.graveUi;
    this.closeGrave();
    if (!reopen) sfx('draw');
    const g = this.g, objs: Phaser.GameObjects.GameObject[] = [];
    const D0 = 1100;
    const PW = LAND ? Math.min(W - 160, 1560) : W - 40, PH = LAND ? H - 70 : Math.min(H - 220, 2000);
    const cx = W / 2, cy = LAND ? H / 2 : H / 2 + 20, top = cy - PH / 2, bot = cy + PH / 2;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.78).setDepth(D0).setInteractive();
    const bg = panel(this, cx, cy, PW, PH).setDepth(D0 + 1).setInteractive();   // avale les touchers dans le cadre
    objs.push(dim, bg);
    // titre et fermeture
    const title = text(this, cx, top + 72, L('Défausse', 'Discard pile'), 58, '#f0c24b').setDepth(D0 + 4);
    fit(title, PW - 340, 76, 58, 26);
    const x = roundButton(this, cx + PW / 2 - 78, top + 72, '✕', () => this.time.delayedCall(0, () => this.closeGrave())).setDepth(D0 + 5).setScale(0.8);
    objs.push(title, x);
    // bascule Moi / Adversaire (le camp affiché est le bouton doré)
    const tw = Math.min(400, (PW - 120) / 2), ty = top + 175;
    for (const [i, s] of [[0, this.me], [1, (1 - this.me) as Side]] as const) {
      const n = (g.players[s].grave ?? []).length;
      const lbl = s === this.me ? L(`Moi · ${n}`, `You · ${n}`) : L(`Adversaire · ${n}`, `Opponent · ${n}`);
      const b = button(this, cx + (i === 0 ? -1 : 1) * (tw / 2 + 12), ty, tw, lbl, () => { if (s !== side) { sfx('card'); this.time.delayedCall(0, () => this.openGrave(s)); } }, s === side, 92).setDepth(D0 + 4);
      objs.push(b);
    }
    // grille
    const ids = (g.players[side].grave ?? []).filter((id) => CARD_BY_ID[id]).slice().reverse();
    const gap = LAND ? 30 : 28, cw = LAND ? 210 : Math.min(290, (PW - 150 - gap * 2) / 3);   // marge : badges qui débordent, barre de défilement
    const ch = cw * RATIO;
    const view = { x: cx - PW / 2 + 40, y: ty + 80, w: PW - 80, h: bot - 140 - (ty + 80) };
    const cols = Math.max(1, Math.floor((view.w + gap) / (cw + gap)));
    const stepX = cw + gap, stepY = ch + gap + 8;
    const rows = Math.ceil(ids.length / cols);
    const fullH = rows * stepY + 20;
    const minScroll = Math.min(0, view.h - fullH);
    const content = this.add.container(0, 0).setDepth(D0 + 2);
    objs.push(content);
    let moved = 0;
    ids.forEach((id, i) => {
      const col = i % cols, row = Math.floor(i / cols), inRow = Math.min(cols, ids.length - row * cols);
      const px = cx + (col - (inRow - 1) / 2) * stepX, py = view.y + 14 + ch / 2 + row * stepY;
      const v = new CardView(this, id, cw, { still: true }).setPosition(px, py).setInteractive({ useHandCursor: true });
      v.on('pointerover', () => this.tweens.add({ targets: v, scale: 1.05, duration: 100 }));
      v.on('pointerout', () => this.tweens.add({ targets: v, scale: 1, duration: 100 }));
      v.on('pointerup', () => { if (moved < 14 && this.graveUi && !this.graveUi.zoom) zoom(id); });
      if (!reopen) { v.setAlpha(0); this.tweens.add({ targets: v, alpha: 1, duration: ms(220), delay: Math.min(i, 12) * 25 }); }
      content.add(v);
    });
    if (!ids.length) {
      const empty = text(this, cx, view.y + view.h * 0.35, side === this.me ? L('Aucune carte dans ta défausse pour l’instant.', 'No cards in your discard pile yet.') : L('Aucune carte dans la défausse adverse pour l’instant.', 'No cards in your opponent’s discard pile yet.'), 36, '#b3ab98', { align: 'center' }).setDepth(D0 + 3);
      fit(empty, view.w - 60, 140, 36, 20);
      objs.push(empty);
    }
    const hint = text(this, cx, bot - 70, L('Touche une carte pour l’agrandir · la plus récente d’abord', 'Tap a card to enlarge it · most recent first'), 28, '#b3ab98').setDepth(D0 + 4);
    fit(hint, PW - 180, 40, 28, 16);
    objs.push(hint);
    // les cartes ne débordent pas de leur zone
    // (pas de masque : sans WebGL il ne marche pas) — l'en-tête et le pied sont des panneaux opaques posés par-dessus la grille
    objs.push(panel(this, cx, (top + view.y) / 2, PW, view.y - top).setDepth(D0 + 3).setInteractive(), panel(this, cx, (view.y + view.h + bot) / 2, PW, bot - view.y - view.h).setDepth(D0 + 3).setInteractive());
    // défilement : glisser (doigt ou souris) et molette, dans la zone des cartes
    let pos = Math.max(minScroll, Math.min(0, scroll)), held: number | null = null;
    const apply = () => { content.y = pos; if (this.graveUi) this.graveUi.scroll = pos; };
    const inView = (p: Phaser.Input.Pointer) => p.worldX > view.x - 30 && p.worldX < view.x + view.w + 30 && p.worldY > view.y && p.worldY < view.y + view.h;
    const onDown = (p: Phaser.Input.Pointer) => { if (this.graveUi?.zoom) return; moved = 0; held = inView(p) ? p.worldY : null; };
    const onMove = (p: Phaser.Input.Pointer) => {
      if (held === null || !p.isDown) return;
      const d = p.worldY - held; held = p.worldY; moved += Math.abs(d);
      pos = Math.max(minScroll, Math.min(0, pos + d)); apply();
    };
    const onUp = () => { held = null; };
    const onWheel = (_p: unknown, _o: unknown, _dx: number, dy: number) => { if (this.graveUi?.zoom) return; pos = Math.max(minScroll, Math.min(0, pos - dy)); apply(); };
    const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (this.graveUi?.zoom) closeZoom(); else this.closeGrave(); };
    this.input.on('pointerdown', onDown); this.input.on('pointermove', onMove); this.input.on('pointerup', onUp); this.input.on('wheel', onWheel);
    window.addEventListener('keydown', onKey);
    const off = () => { this.input.off('pointerdown', onDown); this.input.off('pointermove', onMove); this.input.off('pointerup', onUp); this.input.off('wheel', onWheel); window.removeEventListener('keydown', onKey); };
    // barre de défilement discrète quand la liste dépasse
    if (minScroll < 0) {
      const track = this.add.rectangle(view.x + view.w + 18, view.y + view.h / 2, 8, view.h, 0xffffff, 0.08).setDepth(D0 + 3);
      const thumbH = Math.max(60, (view.h * view.h) / fullH);
      const thumb = this.add.rectangle(track.x, view.y + thumbH / 2, 8, thumbH, 0xf0c24b, 0.7).setDepth(D0 + 3);
      objs.push(track, thumb);
      const upd = () => { thumb.y = view.y + thumbH / 2 + (pos / minScroll) * (view.h - thumbH); };
      const tick = () => { if (thumb.active) upd(); };
      this.events.on('update', tick);
      thumb.once('destroy', () => this.events.off('update', tick));
    }
    // carte agrandie (fiche de la carte, comme l'appui long) ; toucher à côté ou Échap la referme
    let zoneClose: Phaser.GameObjects.Zone | null = null;
    const closeZoom = () => { const ui = this.graveUi; ui?.zoom?.(); if (ui) ui.zoom = null; zoneClose?.destroy(); zoneClose = null; };
    const zoom = (id: string) => {
      if (!this.graveUi) return;
      sfx('card');
      this.graveUi.zoom = showPreview(this, id, 1200);
      zoneClose = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1199).setInteractive();
      zoneClose.on('pointerup', closeZoom);
    };
    dim.on('pointerup', () => { if (moved < 14 && !this.graveUi?.zoom) this.closeGrave(); });
    this.graveUi = { objs, side, key: this.graveKey(), scroll: pos, zoom: null, off: () => { off(); zoneClose?.destroy(); } };
    apply();
  }

  private async botLoop() {
    const g = this.g;
    if (this.botRunning) return;
    this.botRunning = true;
    try {
      while (this.game0() === g && this.scene.isActive() && g.winner === null && g.active !== this.me) {
        while (Date.now() < Math.max(this.cycleUntil, this.botHoldUntil) && this.scene.isActive()) await wait(this, 150);   // toutes les animations finies
        const a = this.tuto ? this.tutoOpp() : lookaheadAgent(g, state.rng);
        await wait(this, a.type === 'endTurn' ? 350 : 550);
        if (this.game0() !== g || !this.scene.isActive()) break;
        this.busy = true;
        await this.perform(a, true);
        this.busy = false;
      }
    } finally {
      this.busy = false;
      this.botRunning = false;
    }
  }

  // =====================================================================================================
  // Écrans par-dessus : journal, fin de partie
  // =====================================================================================================
  private closeOverlay() { this.overlay.forEach((o) => o.destroy()); this.overlay = []; }

  private showLog() {
    if (this.overlay.length) return;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.8).setDepth(1100).setInteractive();
    const bg = panel(this, W / 2, H / 2, 980, 1300).setDepth(1101);
    const t = this.add.text(W / 2, H / 2 - 600, this.log.slice(-26).join('\n'), { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '30px', color: '#d8cfbd', lineSpacing: 4, wordWrap: { width: 880 } }).setOrigin(0.5, 0).setDepth(1102);
    fit(t, 880, 1120, 30, 18);
    const close = button(this, W / 2, H / 2 + 560, 400, L('Fermer', 'Close'), () => this.closeOverlay(), true).setDepth(1102);
    dim.on('pointerup', () => this.closeOverlay());
    this.overlay = [dim, bg, t, close];
  }

  private gameOver() {
    this.closeGrave();
    if (this.overlay.length) return;
    if (this.tuto) { this.tutoUi.forEach((o) => o.destroy()); this.tutoUi = []; this.tutoPoint(); }   // la bulle du tutoriel s'efface
    const g = this.g;
    const won = g.winner === this.me, draw = g.winner === 'draw';
    const title = draw ? L('Égalité', 'Draw') : won ? L('Victoire !', 'Victory!') : L('Défaite', 'Defeat');
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0).setDepth(1100).setInteractive();
    // tout le panneau dans un conteneur : il entre d'un bloc (rebond en victoire, chute en défaite)
    const bg = panel(this, 0, 0, 820, 600);
    const t = text(this, 0, -150, title, 110, won ? '#f0c24b' : '#ff8a80');
    // endReason reste en français (valeur du moteur, enregistrée dans l'historique) : seul l'affichage est traduit
    const reasonEn = (r: string) => (r === 'double KO' ? 'Double KO' : r === 'limite de tours' ? 'Turn limit reached' : r.endsWith(' abandonne') ? `${r.slice(0, -' abandonne'.length)} surrendered` : r);
    const why = g.endReason === 'cœur' ? L(`${won ? 'Cœur adverse détruit' : 'Ton Cœur est détruit'} · tour ${Math.ceil(g.turn / 2)}`, `${won ? 'Enemy Heart destroyed' : 'Your Heart was destroyed'} · turn ${Math.ceil(g.turn / 2)}`)
      : g.endReason === 'abandon' ? (won ? L('L’adversaire a capitulé', 'Your opponent surrendered') : L('Tu as capitulé', 'You surrendered')) : EN ? reasonEn(g.endReason ?? '') : g.endReason;
    const sub = text(this, 0, -40, why, 34, '#b3ab98', { align: 'center', wordWrap: { width: 720 } });
    // gemmes gagnées (une seule fois par partie)
    const gain = this.tuto ? 0 : draw ? LOSS_GEMS : won ? WIN_GEMS : LOSS_GEMS;   // partie guidée : aucune gemme
    if (!this.rewarded) { this.rewarded = true; addGems(gain); }
    if (this.tuto) { this.recorded = true; try { localStorage.setItem('crepuscule.tuto', '1'); } catch { /* ignoré */ } }
    if (!this.recorded) {
      this.recorded = true;
      const me = g.players[this.me], opp = g.players[1 - this.me];
      this.histDate = new Date().toISOString();
      addHistory({ date: this.histDate, result: draw ? 'égalité' : won ? 'victoire' : 'défaite', faction: me.faction, hero: me.hero,
        oppFaction: opp.faction, oppHero: opp.hero, opp: this.online?.opp, turns: Math.ceil(g.turn / 2), reason: g.endReason });
      // contre l'ordinateur : déclarée au serveur (une partie en ligne y est notée directement)
      // (la réponse donne les trophées gagnés ou perdus contre l'ordinateur)
      if (!this.online && !this.tuto && account.online && account.pseudo) this.botReport = call('event', 'POST', { type: 'game', result: draw ? 'égalité' : won ? 'victoire' : 'défaite', faction: me.faction, hero: me.hero,
        oppFaction: opp.faction, oppHero: opp.hero, turns: Math.ceil(g.turn / 2), reason: g.endReason, gems: gain }).catch(() => null);
      clearGame();
    }
    const on = this.online, ranked = !!on || !!this.botReport;
    const gy = ranked && !draw ? 20 : 40;
    const gemImg = this.add.image(ranked && !draw ? -190 : -40, ranked && !draw ? 50 : gy, 'gemme_cout').setDisplaySize(64, 66).setAlpha(0);
    const gemTxt = text(this, ranked && !draw ? -140 : 10, ranked && !draw ? 50 : gy, `+${gain}`, 44, '#d8b0ff').setOrigin(0, 0.5).setAlpha(0);
    if (this.tuto) { gemImg.setVisible(false); gemTxt.setVisible(false); }   // partie guidée : pas de gemmes
    // en ligne : trophées gagnés ou perdus (calculés par le serveur), affichés dès qu'ils arrivent
    const trophyRow: Phaser.GameObjects.GameObject[] = [];
    if (ranked && !draw) {
      const cup = this.add.image(60, 50, won ? 'i_trophee' : 'i_trophee_perdu').setDisplaySize(60, 60).setAlpha(0);
      const tt = text(this, 104, 50, '…', 44, won ? '#ffe08a' : '#ff9a8a').setOrigin(0, 0.5).setAlpha(0);
      trophyRow.push(cup, tt);
      const showT = (t: { delta: number; total: number; capped: boolean; bot?: boolean } | null) => {
        if (!tt.active) return;
        if (t && this.histDate) setHistoryTrophies(this.histDate, t.delta);
        if (!t) { tt.setText(L('Trophées : résultat indisponible', 'Trophies: result unavailable')); fit(tt, 560, 44, 34, 16); }
        else if (t.delta === 0 && !won) { tt.setText('0'); tt.setColor('#b3ab98'); fit(tt, 560, 44, 34, 16); }
        else if (t.capped) { tt.setText(L('Pas de trophées : plafond du jour contre l’ordinateur atteint', 'No trophies: daily cap vs. the Computer reached')); tt.setColor('#b3ab98'); fit(tt, 560, 44, 30, 14); }
        else {
          const sign = t.delta >= 0 ? '+' : '−';
          account.trophies = t.total;
          tt.setText(`${sign}${Math.abs(t.delta)}`);
          this.tweens.add({ targets: [cup, tt], alpha: 1, duration: 300 });
          this.tweens.add({ targets: cup, scale: { from: cup.scaleX * 1.7, to: cup.scaleX }, duration: 500, ease: 'Back.out' });
          this.tweens.add({ targets: tt, scale: { from: 1.3, to: 1 }, duration: 400, ease: 'Back.out' });
          sfx(t.delta >= 0 ? 'chime' : 'armor');
          if (t.delta > 0) sparks(this, W / 2 + 60, H / 2 + 50, 0xffd070, 20, 380);
          return;
        }
        this.tweens.add({ targets: [cup, tt], alpha: 1, duration: 300 });
      };
      // le serveur note la fin de partie au dernier coup : on relit l'état du salon (quelques essais)
      const fetchT = async (tries: number) => {
        if (!on) { const r = await this.botReport; showT((r?.data.trophies ?? null) as { delta: number; total: number; capped: boolean; bot?: boolean } | null); return; }
        const r = await call(`room/state?code=${on.code}&v=0`).catch(() => null);
        const t = (r?.data.trophies ?? null) as { delta: number; total: number; capped: boolean } | null;
        if (t || tries <= 0) showT(t); else this.time.delayedCall(800, () => void fetchT(tries - 1));
      };
      this.time.delayedCall(900, () => void fetchT(4));
    }
    const by = ranked && !draw ? 170 : 140;
    const again = button(this, -180, by, 320, L('Rejouer', 'Play again'), () => { this.closeOverlay(); if (this.online) this.scene.start('deck'); else this.scene.restart({}); }, true);
    const menu = button(this, 180, by, 320, 'Menu', () => this.scene.start('menu'));
    const box = this.add.container(W / 2, H / 2, [bg, t, sub, gemImg, gemTxt, ...trophyRow, again, menu]).setDepth(1101);
    this.overlay = [dim, box];
    this.tweens.add({ targets: dim, fillAlpha: 0.75, duration: 300 });
    const gemsIn = (delay: number) => {
      this.tweens.add({ targets: [gemImg, gemTxt], alpha: 1, duration: 300, delay });
      this.tweens.add({ targets: gemImg, scaleX: { from: gemImg.scaleX * 1.6, to: gemImg.scaleX }, scaleY: { from: gemImg.scaleY * 1.6, to: gemImg.scaleY }, duration: 500, delay, ease: 'Back.out' });
    };
    if (won) {
      // VICTOIRE : le panneau jaillit et rebondit, pluie de cotillons, gerbes dorées, titre qui pulse
      music.play('victory');
      box.setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 700, ease: 'Elastic.out', easeParams: [1, 0.6] });
      this.tweens.add({ targets: t, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 700 });
      gemsIn(700);
      this.confetti();
      // la coupe tombe sur le panneau, halo doré qui tourne derrière, scintillements
      const rays = this.add.image(0, -390, 'spark').setTint(0xffd070).setBlendMode('ADD').setDisplaySize(560, 560).setAlpha(0);
      const cup = this.add.image(0, -1200, 'fin_coupe').setDisplaySize(300, 300);
      box.addAt(rays, 0); box.add(cup);
      this.tweens.add({ targets: cup, y: -390, duration: 650, delay: 250, ease: 'Bounce.out', onComplete: () => {
        sfx('gong');
        this.tweens.add({ targets: rays, alpha: 0.85, duration: 300 });
        this.tweens.add({ targets: rays, angle: 360, duration: 6000, repeat: -1 });
        this.tweens.add({ targets: cup, y: -405, angle: { from: -3, to: 3 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        const glint = () => { if (!cup.active) return; sparks(this, box.x + (Math.random() - 0.5) * 220, box.y - 390 + (Math.random() - 0.5) * 220, 0xfff0b0, 8, 260); this.time.delayedCall(450, glint); };
        glint();
      } });
      [0, 350, 700].forEach((d, i) => this.time.delayedCall(d, () => { sparks(this, W / 2 + (i - 1) * 260, H / 2 - 220, [0xffd070, 0xfff0b0, 0x8dd8ff][i], 45, 900); sfx('chime'); }));
    } else if (!draw) {
      // DÉFAITE : le panneau tombe du ciel, s'écrase, rebondit mollement puis reste pendu de travers
      music.play('defeat');
      box.setY(-H * 0.6).setAngle(-4);
      sfx('lose');
      this.tweens.chain({
        targets: box,
        tweens: [
          { y: H / 2, angle: 0, duration: 520, ease: 'Quad.in' },
          { y: H / 2 - 40, angle: 3, duration: 160, ease: 'Sine.out' },
          { y: H / 2, angle: 0, duration: 140, ease: 'Sine.in' },
          { angle: 9, y: H / 2 + 26, duration: 900, ease: 'Bounce.out', delay: 380 },
        ],
      });
      this.time.delayedCall(520, () => {
        sfx('heart'); sfx('death', 0.05);
        shake(this, 0.018);
        fx(this, 'fx_poussiere', W / 2 - 330, H / 2 + 300, 260);
        fx(this, 'fx_poussiere', W / 2 + 330, H / 2 + 300, 260);
        sparks(this, W / 2, H / 2 + 300, 0x9a8a70, 30, 500);
      });
      // un clou lâche : la planche pivote, petit éclat de bois au coin
      this.time.delayedCall(1100, () => { sfx('place'); sparks(this, W / 2 - 400, H / 2 - 290, 0xc89060, 14, 380); });
      this.tweens.add({ targets: t, angle: -6, y: t.y + 10, duration: 900, delay: 1100, ease: 'Bounce.out' });
      gemsIn(1300);
      // le crâne s'écrase sur le panneau (et penche avec lui), un peu de fumée
      const skull = this.add.image(0, -1400, 'fin_crane').setDisplaySize(280, 280).setAngle(-20);
      box.add(skull);
      this.tweens.add({ targets: skull, y: -370, angle: 6, duration: 700, delay: 700, ease: 'Bounce.out', onComplete: () => {
        sfx('death');
        fx(this, 'fx_poussiere', box.x, box.y - 260, 300);
        const smoke = () => { if (!skull.active) return; fx(this, 'fx_poussiere', box.x + (Math.random() - 0.5) * 160, box.y - 470, 120); this.time.delayedCall(1100, smoke); };
        this.time.delayedCall(600, smoke);
        this.tweens.add({ targets: skull, angle: 12, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      } });
    } else {
      box.setScale(0.6).setAlpha(0);
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
      music.stop();
      gemsIn(400);
    }
  }

  /** Cotillons : confettis de couleur qui tombent en tournoyant pendant quelques secondes. */
  private confetti() {
    if (reducedMotion) return;
    const colors = [0xf0c24b, 0xff5a5a, 0x5ad1ff, 0x8dff7a, 0xd48cff, 0xffffff];
    const e = this.add.particles(0, -30, 'confetti', {
      x: { min: 0, max: W }, lifespan: 4200, speedY: { min: 220, max: 520 }, speedX: { min: -120, max: 120 },
      gravityY: 160, rotate: { start: 0, end: 720 }, scaleX: { start: 1, end: 0.3 }, scaleY: { min: 0.6, max: 1.2 },
      tint: colors, alpha: { start: 1, end: 0.6 }, quantity: 4, frequency: 40,
    }).setDepth(1150);
    // deux canons latéraux
    const burst = (x: number, ang: [number, number]) => {
      const b = this.add.particles(x, H * 0.75, 'confetti', { angle: { min: ang[0], max: ang[1] }, speed: { min: 700, max: 1300 }, gravityY: 900, lifespan: 2600, rotate: { start: 0, end: 900 }, tint: colors, quantity: 60, emitting: false }).setDepth(1150);
      b.explode(70);
      this.time.delayedCall(3000, () => b.destroy());
    };
    burst(0, [-80, -50]); burst(W, [-130, -100]);
    sfx('pack');
    this.time.delayedCall(2600, () => e.stop());
    this.time.delayedCall(7200, () => e.destroy());
  }

}
