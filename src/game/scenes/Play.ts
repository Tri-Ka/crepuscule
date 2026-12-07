import { storyForChapter, storyChapter, storyWon, winStory } from '../faction-stories.ts';
// Partie contre le bot. Le moteur (src/engine.ts) fait les règles ; cette scène dessine l'état et anime ce qui change.
// Zones (portrait) : barre adverse · 2e ligne adverse · 1re ligne adverse · consigne · ta 1re ligne · ta 2e ligne · ta barre · boutons · main.
import * as Phaser from 'phaser';
import { strategistAgent } from '../../agents.ts';
import { CARD_BY_ID, CARDS_OF } from '../../cards/index.ts';
import { CONFIG } from '../../config.ts';
import { effectText } from '../../cards/helpers.ts';
import { canMove as canMoveC, recallable, twoTargets, TARGETED, applyAction, piercePath, isAimed, attackTargets, autoMulligan, costOf, currentEvent, EVENTS, freeSlots, isAsleep, isDay, isRanged, isReady, heroOf, legalActions, mulligan, newGame, pushTarget, slotFree, RANGED_TAGS, roundOf, setLogger, statsOf, supplyCost, handStats, mulberry32 } from '../../engine.ts';
import { randomDeck } from '../../sim.ts';
import { HERO_BY_ID, HEROES_OF, PLAYABLE_HEROES_OF } from '../../heroes.ts';
import { L, EN } from '../../i18n.ts';
import { FACTION, FACTION_IDS } from '../../factions.ts';
import { framedHero } from './Heroes.ts';
import type { Action, Card, Faction, GameState } from '../../types.ts';
import { CardView, RATIO, showPreview, tapOrHold } from '../card.ts';
import { music, sfx, ouch } from '../audio.ts';
import { account, call, report } from '../account.ts';
import { addHistory, clearGame, loadGame, saveGame, type OnlineInfo, setHistoryTrophies } from '../session.ts';
import { addGems, addPendingPack, claimReward, collection, grantCard, LOSS_GEMS, pendingPacks, WIN_GEMS, type PackKind, type RewardClaim } from '../collection.ts';
import { CHALLENGE_BY_ID } from '../../challenges.ts';
import { openBattleLog } from '../battle-log.ts';
import { freeForBattle, LAZY_ON, loadLazy } from '../lazy-art.ts';
import { elemOf, fistFx, meleeFx, type Elem } from '../elements.ts';
import { impact, shoot, type Victim, fist, heartShatter } from '../projectiles.ts';
/** Peuples dont les créatures crient comme des monstres (voix des impacts de flèche). */
const MONSTRES = new Set(['orcs', 'squelettes', 'demons', 'sauriens', 'dragons']);
const victimOf = (cardId: string): Victim => (MONSTRES.has(CARD_BY_ID[cardId]?.faction ?? '') ? 'monstre' : 'humain');
import { setupOf, winChallenge, type ChallengeReward } from '../challenges.ts';
import { NARRATOR, campOf, contextLines, endLine, epilogueOf, foeDeck, foeOf, introLines, isBossId, LEVELS, markSeen as markStory, wasSeen, winAgainst, type Line } from '../campaign.ts';
import { dialogue } from '../dialogue.ts';
import { BARKS } from '../hero-barks.ts';
import { recordGame } from '../stats.ts';
import { gainedSince, medalOf, snapshot as badgeSnapshot, type Badge } from '../achievements.ts';
import { bump, bumpEnd, questText, setHardOk, type Quest } from '../quests.ts';
import { jitter, pickFaction, state } from '../state.ts';
import { banner, button, cover, mat, modal, type ModalWin, softShadow, fit, floatNum, flyGems, FONT, FONT_BODY, fx, H, helpButton, LAND, modalIn, modalOut, ms, optionsButtons, OX, OY, panel, pill, reducedMotion, roundButton, shake, soundButton, sparks, text, tween, type Button, W, wait } from '../ui.ts';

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
const BOARD_CW = LAND ? 116 : 150, HAND_CW = LAND ? 180 : 210, PILE_CW = LAND ? 128 : 112, SHOW_CW = LAND ? 330 : 420;
const SLOT_STEP = BOARD_CW + (LAND ? 30 : 44);
const CX = W / 2;   // centre du plateau
const GLIM = 92;   // icône de Lueur à côté du Cœur (ordinateur)
const Y = LAND
  ? { top: 60, oppBar: 340, oppHero: 66, oppBack: 207, oppFront: 368, hint: 476, meFront: 584, meBack: 745, meHero: 885, meBar: 778, buttons: 0, hand: 1060 }
  : { top: 82 + OY * 0.3, oppBar: 222 + OY * 0.5, oppBack: 450 + OY * 0.7, oppFront: 660 + OY * 0.85, hint: 795 + OY, meFront: 930 + OY * 1.15, meBack: 1140 + OY * 1.3, oppHero: 0, meHero: 0, meBar: 1345 + OY * 1.5, buttons: 1505 + OY * 1.6, hand: 1725 + OY * 1.8 };
/** Position d'un emplacement : 1re ligne (row 0) côté centre, 2e ligne (row 1) côté joueur. */
const slotX = (slot: number) => CX + (slot - (CONFIG.ROW_SIZE - 1) / 2) * SLOT_STEP;
const rowY = (mine: boolean, row: number) => (mine ? (row === 0 ? Y.meFront : Y.meBack) : (row === 0 ? Y.oppFront : Y.oppBack));
/** Barre de joueur : centre et largeur. */
const BAR = LAND ? { x: 295 + OX * 0.5, w: 550, h: 300 } : { x: W / 2, w: 1040, h: 210 };
/** Hauteur des compteurs ronds des piles (au-dessus du bouton Piocher sur ordinateur). */
const BADGE_DY = LAND ? 0.5 : 0.62;
const DISCARD_X = BAR.x - BAR.w / 2 + (LAND ? 115 : 80), DECK_X = BAR.x + BAR.w / 2 - (LAND ? 130 : 120);
/** Ordinateur : mes piles remontées dans le tapis (place du bouton « Piocher » sous la pioche), celles de l'adversaire
 *  (sans bouton) un peu descendues, loin du titre. */
const pileDY = (mine: boolean) => (LAND ? (mine ? -18 : 26) : 0);
const OPP_HAND = LAND ? { x: CX + SLOT_STEP + BOARD_CW / 2 + 130, y: Y.oppBack - 20 } : { x: W / 2 + 220, y: Y.oppBar + 10 };   // portrait : relatif au centre (tablette plus large)
/** Colonne de droite (paysage) : boutons et détail de carte. */
const RIGHT_X = W - 290 - OX * 0.5;
/** Bandeau de consigne. */
/** Paysage : colonne de gauche, entre les deux barres (2 lignes). Portrait : entre les fronts, seulement pendant une sélection. */
const HINT = LAND ? { x: 295 + OX * 0.5, y: 560, w: 540, h: 120, size: 27 } : { x: 615 + OX, y: 795 + OY, w: 880, h: 62, size: 30 };
const D = { slot: 1, board: 10, bar: 20, pile: 30, hand: 100, lifted: 400, fly: 600 };

/** Ligne du journal du moteur : J1/J2 → Toi/Adv. (en anglais, « You » demande le verbe sans -s : « You play »). */
/** Créatures qui se battent à mains nues (poings, coups de tête, prises : d'après leur illustration, triées le 2026-12-05) : leur coup au corps à corps fait le bruit d'un poing. */
const BARE_HANDS = new Set([
  'de_brute', 'de_colosse_cendres', 'de_colosse_soufre', 'de_damne', 'de_golem_magma', 'de_moloch', 'de_titan_lave', 'de_videur',
  'fe_geant_collines', 'fe_geant_mousses', 'fe_geant_ronfleur', 'fe_korrigan_tumulus', 'h_bastion', 'h_garde', 'h_hercule', 'na_colosse',
  'na_colosse_runes', 'na_golem_charbon', 'na_golem_cuivre', 'na_golem_fer', 'na_golem_runique', 'na_golem_solaire', 'na_golem_tonneau', 'na_tete_dure',
  'o_belier', 'o_bouldok', 'o_brute', 'o_brute_tatouee', 'o_champion_fosse', 'o_enrage', 'o_geant', 'o_gorbag',
  'o_jeune_brute', 'o_krull', 'o_ogre_lutteur', 'o_titan', 'o_troll', 'pi_bagarreur_taverne', 'pi_cogneur_pont', 'pi_mutins_masse',
  'pi_videur', 'sa_alligator_videur', 'sa_iguane_bagarreur', 'sa_varan_lutteur', 'sq_gardien_portes', 'sq_golem_chair', 'sq_golem_os', 'sq_golem_tombes',
  'sq_momie', 'sq_pestifere', 'sq_titan_os', 'sq_videur', 'sq_zombie',
]);
const YOU_VERB: Record<string, string> = { plays: 'play', moves: 'move', recalls: 'recall', resupplies: 'resupply', swaps: 'swap', is: 'are', dies: 'die' };
function whoSays(m: string, me: number): string {
  return m.replace(/J([12])(?: (\w+))?/g, (_all, n: string, verb?: string) => {
    const mine = Number(n) - 1 === me;
    const name = mine ? L('Toi', 'You') : L('Adv.', 'Opp.');
    if (!verb) return name;
    return `${name} ${EN && mine ? YOU_VERB[verb] ?? verb : verb}`;
  });
}

/** Cri d'une bête (entrée en jeu et mort), selon son identifiant ; null si on n'a pas (encore) de son pour cette espèce. */
const ANIMAL_CRIES: [RegExp, string][] = [
  [/poule|_coq_/, 'poule'],
  // loups (liste exacte : « loup » se retrouve aussi dans Vesse-de-loup, Glouton…)
  [/^(o_x_louveteau|o_loup|o_cavalier|o_matriarche|o_chef_meute|o_eclaireur_loup|o_alpha|el_x_loup|o_louveteau_affame|o_loup_hurlune|o_mere_louve|o_vieux_loup|o_chevaucheuse|o_vashka|el_louve|fe_loup_lune|sq_loup_garou|el_fenrel)$/, 'bete_loup'],
  [/^(el_ours|na_ours|o_ours|h_ours_danseur|el_mere_ourse|el_papy_grizzly)$/, 'bete_ours'],
  [/^(o_sanglier|el_sanglier_elfe|na_sanglier|o_marcassin|o_cochon_bat|o_laie|el_marcassin|el_laie)$/, 'bete_sanglier'],
  [/^(el_panthere|el_tigre|el_lynx|el_jaguar|o_grakka)$/, 'bete_fauve'],
  [/^(el_cerf_blanc|el_roi_cerf|el_cerf_lune|el_cerf_brumes|el_daguet|el_elan)$/, 'bete_cerf'],
  [/^(el_x_faucon|el_faucon_tempete|el_oeuf_faucon|el_griffon_elfe|h_griffon_royal|h_griffon_solmar)$/, 'bete_rapace'],
  [/^(sq_corbeau|o_vautour|o_charognard)$/, 'bete_corbeau'],
  [/^(o_wyvern|o_wyrm|o_dragon_noir|de_dragon_infernal|de_wyrm_feu|de_wyverne_soufre|de_chimere|el_dragon_lune|el_dragon_vert|el_phenix|de_bete_gouffre|de_behemoth|de_tortue)$/, 'bete_dragon'],
  [/^(sa_x_serpent|sa_serpent_roseau|sa_serpent_geant|sa_serpent_cracheur|sa_vipere_eau|sa_vipere_cils|el_vipere|sa_hydre_marais|sa_hydre_venimeuse|sa_hydre_brume|de_hydre)$/, 'bete_serpent'],
  [/^pi_(x_)?perroquet/, 'bete_perroquet'],
  [/^(pi_(x_)?singe|pi_jojo$)/, 'bete_singe'],
  [/chien|molosse|cerbere|kerbi|baveux|hyene/, 'bete_chien'],
  [/_chat(_|$)/, 'bete_chat'],
  [/hibou|chouette|grand_duc/, 'bete_hibou'],
  [/(^|_)rat(_|$)|taupe/, 'bete_rat'],
  [/chauve|_vampire$/, 'bete_rat'],   // chauves-souris : même couinement que les rats
  [/licorne|poney|cauchemar/, 'bete_cheval'],
  [/bouc|belier|mascotte/, 'bete_chevre'],
  [/grenouille|crapaud|rainette/, 'bete_grenouille'],
  [/moustique|libellule|scarabee/, 'bete_insecte'],
  [/mouette/, 'bete_mouette'],
];
function animalCry(id: string): string | null {
  const c = CARD_BY_ID[id];
  if (!c || c.kind !== 'creature') return null;
  if (c.tags.includes('dragon')) return 'bete_dragon';   // dragons et wyvernes de la faction Dragons (pas les dragonniers ni les œufs)
  if (!c.tags.includes('bete') && !/poule/.test(id)) return null;
  return ANIMAL_CRIES.find(([re]) => re.test(id))?.[1] ?? null;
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
  private hitFx = 'fx_epee';
  /** éclat propre à une créature pour l'action en cours (riposte : l'arme du défenseur sur l'attaquant) */
  private hitFxFor = new Map<unknown, string>();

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
  private graveUi: { m: ModalWin; side: Side; key: string; zoom: (() => void) | null; off: () => void; deck?: boolean } | null = null;

  private bgDay!: Phaser.GameObjects.Image;
  private bgNight!: Phaser.GameObjects.Image;
  private turnTxt!: Phaser.GameObjects.Text;
  /** petit ciel en haut (à la place d'une étiquette « Jour / Nuit ») : soleil ou lune dans ses halos */
  private sky!: Phaser.GameObjects.Container;
  private skyAstre: Phaser.GameObjects.Image | null = null;
  private skyGlow!: Phaser.GameObjects.Image;
  private skyHalos: Phaser.GameObjects.Image[] = [];
  private skyRays!: Phaser.GameObjects.Graphics;
  private skyWord!: Phaser.GameObjects.Text;
  private skyClouds: Phaser.GameObjects.Image[] = [];
  private skyIdle: Phaser.Tweens.Tween | null = null;
  private statusPill!: ReturnType<typeof pill>;
  private hint!: Phaser.GameObjects.Text;
  private hintBg!: Phaser.GameObjects.Graphics;
  private bars: { hearts: Phaser.GameObjects.Image[]; heartIcon: Phaser.GameObjects.Container; mana: Phaser.GameObjects.Container; manaTxt: Phaser.GameObjects.Text; deck: Phaser.GameObjects.Container; deckN: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone; power: Phaser.GameObjects.Container }[] = [];
  private oppHand!: Phaser.GameObjects.Container;
  private btnEnd!: Button;
  private btnCancel!: Button;
  private btnCast!: Button;
  /** Défausse imposée : jette la carte choisie (toucher une carte la sélectionne seulement : pas de défausse par erreur). */
  private btnDiscard!: Button;
  private btnRecall!: Button;
  private inserts: Phaser.GameObjects.GameObject[] = [];
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private infoCard: Phaser.GameObjects.Container | null = null;
  private supplyTxt!: Phaser.GameObjects.Text;
  private supplyIcon!: Phaser.GameObjects.Image;
  private supplyBtn: Button | null = null;
  private supplyBtnIcon: Phaser.GameObjects.Image | null = null;
  private eventBadge: Phaser.GameObjects.Container | null = null;
  private eventShown: string | null = null;
  private infoId = '';

  constructor() { super('play'); }

  /** Partie en ligne en cours (null : contre l'ordinateur) ; `resume` : reprendre la partie sauvegardée. */
  private online: OnlineInfo | null = null;
  /** Émotes en ligne : dernière vue (-1 : pas encore synchronisé), bulles affichées, adversaire coupé, dernier envoi. */
  private emoteSeen = -1;
  private emoteBubble: [Phaser.GameObjects.Container | null, Phaser.GameObjects.Container | null] = [null, null];
  private emoteMute = false;
  private emoteSentAt = 0;
  private emoteMenu: Phaser.GameObjects.GameObject[] = [];
  /** Partie guidée (tutoriel) : scénario écrit, une étape à la fois. */
  private tuto = false;
  private tutoStep = 0;
  private tutoUi: Phaser.GameObjects.GameObject[] = [];
  /** Une carte de la main est en train d'être glissée (curseur poing fermé). */
  private dragCur = false;
  /** Flèche de visée (comme dans les jeux de cartes à collectionner) : de la créature qui attaque vers le pointeur. */
  private aimGfx!: Phaser.GameObjects.Graphics;
  /** Panneau « sens interdit » au bout de la flèche : la case ou la carte survolée n'accepte pas ce coup. */
  private noEntry: Phaser.GameObjects.Image | null = null;
  private aimDown: { uid: number; x: number; y: number } | null = null;
  private aimDrag = false;
  /** Créature de mon plateau qu'on fait glisser vers un emplacement libre (déplacement : compte comme son action du tour). */
  private moveDrag: number | null = null;
  /** Dernier pointeur tactile (tablette, téléphone) : pas de survol, la flèche ne suit le doigt que pendant un glisser. */
  private touchPtr = false;
  private aimPushing = false;
  /** désélection : la flèche se rétracte vers sa base au lieu de disparaître d'un coup */
  private aimRetract: { sx: number; sy: number; fx: number; fy: number; t0: number } | null = null;   // aperçu de poussée lancé par la flèche de pose (pas par un glisser)
  private aimPtr = { x: 0, y: 0 };
  /** bout de la flèche (lissé : il glisse vers la cible au lieu d'y sauter), dernière image dessinée, mire */
  private aimEnd: { x: number; y: number; t: number; key: string; since: number } | null = null;
  /** Repère doré (cercle + flèche) : il suit chaque sous-étape (carte, puis emplacement, puis cible…). */
  private tutoPtr: { ring: Phaser.GameObjects.Shape; arrow: Phaser.GameObjects.Triangle; at: string } | null = null;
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
  private start: { resume?: boolean; code?: string; opp?: string; campaign?: string; challenge?: string } = {};
  /** défi : récompense de la 1re victoire */
  private chReward: ChallengeReward | null = null;
  private recorded = false;
  /** Récompense de campagne gagnée par cette partie (première victoire contre ce héros). */
  /** paliers des hauts faits au début de la partie (annoncer ceux gagnés à la fin) */
  private badges0: Record<string, number> = {};
  private campReward: { faction: PackKind; n: number; legendary: string | null } | null = null;
  private gainGems = 0;
  private toasts: { done: ReturnType<typeof bump>; gained: ReturnType<typeof gainedSince> } | null = null;   // annonces de quêtes et de médailles à montrer sur le panneau de fin
  /** Campagne : mot de fin du héros adverse (avant le panneau de fin) : pas encore dit, en cours, dit. */
  private endTalk: 0 | 1 | 2 = 0;
  init(data: { resume?: boolean; code?: string; tuto?: boolean; opp?: string; campaign?: string; challenge?: string }) { this.start = data ?? {}; this.tuto = !!data?.tuto; this.tutoStep = 0; }

  // =====================================================================================================
  // Mise en place
  // =====================================================================================================
  create() {
    this.emoteSeen = -1; this.emoteBubble = [null, null]; this.emoteMenu = []; this.creatures = new Map(); this.hand = new Map(); this.prev = new Map(); this.discard = [[], []]; this.graveBadge = []; this.graveUi = null; this.infoCard = null; this.infoId = ''; this.eventBadge = null; this.eventShown = null;
    this.known = [new Set(), new Set()]; this.oppHandShown = 0; this.inserts = []; this.overlay = [];
    this.prevHeart = null; this.prevDay = null; this.selHand = null; this.selAtt = null; this.selMove = null; this.selPower = false; this.rewarded = false; this.toasts = null; this.campReward = null; this.chReward = null; this.badges0 = badgeSnapshot(); this.endTalk = 0; this.recalling = new Set(); this.busy = true; this.botRunning = false;
    this.cameras.main.fadeIn(250, 5, 6, 10);
    this.events.once('shutdown', () => { this.closeGrave(true); delete document.body.dataset.cur; });   // hors bataille : gantelet doré
    this.dragCur = false;
    music.play(this.bossFight() ? 'boss' : 'battle');
    this.input.dragDistanceThreshold = 16;
    // flèche de visée : un clic sur une créature prête puis la souris (ordinateur), ou glisser depuis elle (partout)
    this.aimGfx = this.add.graphics().setDepth(D.fly + 5);
    this.noEntry = this.textures.exists('interdit') ? this.add.image(0, 0, 'interdit').setDisplaySize(64, 64).setDepth(D.fly + 6).setVisible(false) : null;
    this.aimDown = null; this.aimDrag = false;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.touchPtr = p.wasTouch; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.touchPtr = p.wasTouch;
      this.aimPtr = { x: p.worldX, y: p.worldY };
      if (this.moveDrag !== null) {
        // la créature suit le doigt jusqu'à un emplacement libre (bleu)
        const v = this.creatures.get(this.moveDrag);
        if (v && p.isDown) { this.tweens.killTweensOf(v); v.setPosition(p.worldX, p.worldY).setDepth(D.fly); }
        return;
      }
      const d = this.aimDown;
      if (d && p.isDown && !this.aimDrag && Math.hypot(p.worldX - d.x, p.worldY - d.y) > 16) {
        const c = this.g.players[this.me].board.find((x) => x.uid === d.uid);
        const free = !this.busy && !this.aimPlace && this.g.active === this.me && this.g.winner === null;
        if (c && free && isReady(this.g, c)) {
          // prête : on vise (attaque) ; lâchée sur un emplacement libre, elle s'y déplace
          this.selHand = null; this.selPower = false; this.selAtt = d.uid; this.selMove = this.canMove(c) ? d.uid : null; this.aimDrag = true; void this.refresh();
        } else if (c && free && this.canMove(c)) {
          // pas prête mais encore libre de bouger : on la prend en main pour la déplacer
          this.selHand = null; this.selPower = false; this.selAtt = null; this.selMove = d.uid; this.moveDrag = d.uid; this.dragCur = true;
          this.aimDown = null; void this.refresh();
        } else this.aimDown = null;
      }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      this.aimDown = null;
      if (this.moveDrag !== null) {
        const uid = this.moveDrag, v = this.creatures.get(uid), spot = this.freeSlotAt(p.worldX, p.worldY);
        this.moveDrag = null; this.dragCur = false; this.syncCursor();
        if (spot && !this.busy) { this.moveSelected(spot.row, spot.slot); return; }
        if (v) { v.setDepth(D.board); this.snapToSlot(v); }
        this.selMove = null; void this.refresh();
        return;
      }
      // clic dans le vide (rien de cliquable dessous) : on désélectionne, la flèche disparaît
      if (!this.aimDrag && !over.length && !this.busy && !this.tuto && !this.aimPlace && !this.mustDiscard()
        && (this.selAtt !== null || this.selHand !== null || this.selMove !== null || this.selPower)
        && ![...this.hand.values()].some((v) => v.meta.dragging || v.meta.dragged)) {
        if (this.retractAim()) this.onomatopoeia(p.worldX, p.worldY);
        this.selAtt = null; this.selHand = null; this.selMove = null; this.selPower = false;
        void this.refresh();
        return;
      }
      if (!this.aimDrag) return;
      if (this.busy || this.selAtt === null) { this.aimDrag = false; return; }
      const t = this.aimTargetAt(p.worldX, p.worldY);
      if (t) { this.aimDrag = false; this.attack(t.target); return; }
      // flèche lâchée sur un emplacement libre de mon côté : la créature s'y déplace (au lieu d'attaquer)
      const spot = this.selMove !== null ? this.freeSlotAt(p.worldX, p.worldY) : null;
      if (spot) { this.retractAim(); this.aimDrag = false; this.selAtt = null; this.moveSelected(spot.row, spot.slot); return; }
      // lâché dans le vide : rien ne se passe, la flèche se rembobine vers la créature
      this.retractAim();
      this.aimDrag = false;
      this.selAtt = null; void this.refresh();
    });
    this.events.on('update', () => this.drawAim());

    this.bgDay = cover(this, 'plateau_jour', -20);
    this.bgNight = cover(this, 'plateau_nuit', -19).setAlpha(0);
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.25).setDepth(-18);

    // haut d'écran
    this.online = null; this.recorded = false; this.botReport = null; this.clockUi = null; this.clockSide = null; this.skyAstre = null; this.skyIdle = null; this.avatarAt = []; this.eventCardClose = null; this.gReal = null;
    // ← : retour au menu (la partie reste sauvegardée et reprend au prochain lancement) ; drapeau : capituler
    // (téléphone : drapeau et journal dans la marge droite du plateau, loin de la pioche adverse)
    roundButton(this, 72, Y.top, '←', () => { this.busy = true; this.scene.start('menu'); }).setDepth(D.bar);
    roundButton(this, LAND ? 550 : W - 72, LAND ? Y.top : Y.oppBack - 50, '⚑', () => this.askConcede()).setDepth(D.bar).setScale(0.75);
    if (LAND) optionsButtons(this, 450, Y.top, { scale: 0.75, depth: D.bar, gap: 100 / 0.75 });
    else optionsButtons(this, 182, Y.top, { scale: 0.75, depth: D.bar });
    this.turnTxt = text(this, LAND ? 150 : 360, Y.top, '', 46).setOrigin(0, 0.5).setDepth(D.bar);
    this.buildSky(LAND ? RIGHT_X - 175 : W - 410, Y.top);   // astre à gauche, mot à droite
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
    this.hint = text(this, HINT.x, HINT.y, '', HINT.size, '#f0c24b', { align: 'center', wordWrap: { width: HINT.w - 36 }, lineSpacing: LAND ? 0 : -4 }).setDepth(D.bar).setInteractive();
    this.hint.on('pointerup', () => this.showLog());
    this.turnTxt.setInteractive({ useHandCursor: true }).on('pointerup', () => this.showLog());   // journal de la partie
    // bouton du journal de bataille (parchemin) : à côté du drapeau
    const lb = roundButton(this, LAND ? 650 : W - 72, LAND ? Y.top : Y.oppBack + 70, '', () => this.showLog()).setDepth(D.bar).setScale(0.75);
    lb.add(this.add.image(0, -2, 'i_parchemin').setDisplaySize(78, 78));

    // main : tablette
    // le tapis de jeu du peuple du joueur sous la main
    mat(this, CX, Y.hand + (LAND ? 70 : 120), LAND ? 1240 : 1100, LAND ? 200 : 300, this.textures.exists(`tapis_${state.faction}`) ? `tapis_${state.faction}` : 'tapis').setDepth(D.hand - 5);

    // boutons
    const bp = LAND
      ? { cancel: [RIGHT_X, 930, 360], cast: [RIGHT_X, 810, 360], end: [RIGHT_X, 690, 420] }
      // téléphone : trois boutons côte à côte, 20 px aux bords et entre eux (300 + 320 + 380 + 4 × 20 = 1080) (jamais de chevauchement)
      : { cancel: [170 + OX, Y.buttons, 300], cast: [500 + OX, Y.buttons, 320], end: [870 + OX, Y.buttons, 380] };
    this.btnCancel = button(this, bp.cancel[0], bp.cancel[1], bp.cancel[2], L('Annuler', 'Cancel'), () => { this.retractAim(); this.second = null; this.selHand = null; this.selAtt = null; this.selMove = null; this.selPower = false; this.refresh(); }).setDepth(D.bar);
    this.btnCast = button(this, bp.cast[0], bp.cast[1], bp.cast[2], L('Lancer', 'Cast'), () => { if (this.selHand) this.playCard(this.selHand, {}); }, true).setDepth(D.bar);
    this.btnRecall = button(this, bp.cast[0], bp.cast[1], bp.cast[2], L(`Rappeler · ${CONFIG.RECALL_COST}`, `Recall · ${CONFIG.RECALL_COST}`), () => this.recallSelected()).setDepth(D.bar);
    this.btnEnd = button(this, bp.end[0], bp.end[1], bp.end[2], L('Fin', 'End'), () => this.endPhase(), true).setDepth(D.bar);
    this.btnDiscard = button(this, bp.cast[0], bp.cast[1], bp.cast[2], L('Jeter', 'Discard'), () => this.discardSelected(), true).setDepth(D.bar);
    [this.btnCancel, this.btnCast, this.btnDiscard, this.btnRecall, this.btnEnd].forEach((b) => b.setVisible(false));   // affichés au 1er rendu
    if (LAND) this.buildInfoPanel();

    this.startGame();
  }

  /** Défi : la faction du deck imposé sert de décor et de cadres le temps de la partie (le deck du joueur n'est pas touché). */
  private challengeFaction(f: Faction) {
    const prev = state.faction;
    if (prev === f) return;
    state.faction = f;
    this.events.once('shutdown', () => { state.faction = prev; });
  }

  private startGame() {
    if (this.tuto) { this.startTuto(); return; }
    const saved = this.start.resume ? loadGame() : null;
    if (saved) { this.restore(saved); return; }
    if (this.start.code) { void this.startOnline(this.start.code); return; }
    // adversaire : héros de la campagne (deck et difficulté à lui), héros choisi (solo), ou tiré au hasard parmi toutes
    // les factions (miroir possible : Orcs contre Orcs)
    if (!state.deck.length) pickFaction(state.faction);   // filet : jamais de partie avec un deck vide
    const story = storyChapter(this.start.campaign);
    const foe = this.start.campaign && !story ? foeOf(this.start.campaign) : null;
    // défi : deck et héros imposés des deux côtés (src/challenges.ts), Cœur et Lueur de l'adversaire réglés au simulateur
    const ch = this.start.challenge ? CHALLENGE_BY_ID[this.start.challenge] : null, cs = ch ? setupOf(ch.id) : null;
    if (ch && cs) this.challengeFaction(ch.faction);
    const myDeck = cs ? cs.cards : state.deck, myHero = cs ? cs.hero : state.hero;
    const chosen = story ? story.foe : ch ? ch.foe : foe ? foe.hero : this.start.opp && HERO_BY_ID[this.start.opp] ? this.start.opp : '';
    this.oppFaction = chosen ? HERO_BY_ID[chosen].faction : FACTION_IDS[Math.floor(state.rng() * FACTION_IDS.length)];
    const fd = story ? foeDeck(story.foe, story.heart !== undefined) : ch ? foeDeck(ch.foe) : foe ? foeDeck(foe.hero) : [];
    const oppDeck = fd.length === CONFIG.DECK_SIZE ? fd : randomDeck(this.oppFaction, state.rng).cards;   // hors campagne : toute sa faction
    this.me = state.rng() < 0.5 ? 0 : 1;
    const oh = HEROES_OF(this.oppFaction), oppHero = chosen || oh[Math.floor(state.rng() * oh.length)].id;
    this.g = newGame(this.me === 0 ? myDeck : oppDeck, this.me === 0 ? oppDeck : myDeck, state.rng,
      this.me === 0 ? [myHero, oppHero] : [oppHero, myHero]);
    if (story) { const op = this.g.players[1 - this.me]; if (story.heart) op.heart = op.maxHeart = story.heart; if (story.mana) op.manaCap = CONFIG.MAX_MANA + story.mana; }
    if (cs) {
      const op = this.g.players[1 - this.me];
      op.heart = op.maxHeart = cs.heart;
      if (cs.mana) op.manaCap = CONFIG.MAX_MANA + cs.mana;
    }
    if (foe) {
      // campagne : Cœur plus solide ; héros 3 et boss : Lueur maximum 7 au lieu de 6
      const lv = LEVELS[foe.level], op = this.g.players[1 - this.me];
      op.heart = op.maxHeart = lv.heart;
      if (lv.mana) op.manaCap = CONFIG.MAX_MANA + lv.mana;
    }
    this.log = [this.me === 0 ? L('Tu commences.', 'You go first.') : L("L'adversaire commence.", 'Your opponent goes first.')];
    autoMulligan(this.g, (1 - this.me) as Side, state.rng);
    this.buildBars();
    const intro = story ? (done: () => void) => dialogue(this, story.before.map(l => l.who === 'h_brandon' && storyForChapter(story.id)?.faction === 'humains' ? { ...l, who: state.hero, me: true } : l), done) : foe ? (done: () => void) => { const first = !wasSeen(`ctx_${foe.hero}`, campOf(foe.hero)); if (first) markStory(`ctx_${foe.hero}`, campOf(foe.hero)); dialogue(this, [...(first ? contextLines(foe.hero) : []), ...introLines(foe.hero, state.hero)], done); } : (done: () => void) => { const lines = this.barkLines('start'); if (lines.length) dialogue(this, lines, done); else done(); };   // combat standard : court échange
    intro(() => this.showMulligan(() => {
      void this.refresh().then(() => {
        banner(this, L(`Jour · ${this.me === 0 ? 'Tu commences !' : "L'adversaire commence"}`, `Day · ${this.me === 0 ? 'You go first!' : 'Opponent goes first'}`), 'i_jour');
        this.busy = false;
        void this.botLoop();
      });
    }));
  }

  // =====================================================================================================
  // Partie guidée (première connexion) : scénario écrit qui fait voir toutes les actions
  // =====================================================================================================
  private static TUTO: { text: string; extra?: boolean; cont?: boolean; at?: string; zones?: string[]; skip?: (g: GameState, me: Side) => boolean; allow?: (a: Action, g: GameState, me: Side) => boolean; enter?: (g: GameState, me: Side) => void }[] = [
    { text: L('Bienvenue sur le champ de bataille ! Ton but : détruire le Cœur adverse (en haut). Ici, il ne lui reste que 2 PV.', 'Welcome to the battlefield! Your goal: destroy the enemy Heart (at the top). Here, it only has 2 HP left.'), cont: true, at: 'coeurAdv' },
    { text: L('En bas, c’est ton Cœur à toi. S’il tombe à 0 PV, tu as perdu : protège-le !', 'At the bottom is your own Heart. If it drops to 0 HP, you lose: protect it!'), cont: true, at: 'coeurMoi' },
    { text: L(`Voici ta Lueur ★ : elle paie tes cartes. Une de plus à chaque tour (${CONFIG.MAX_MANA} au plus), rechargée à chaque tour : dépense-la, elle ne se garde pas.`, `This is your Glimmer ★: it pays for your cards. One more each turn (${CONFIG.MAX_MANA} at most), refilled every turn: spend it, it doesn’t carry over.`), cont: true, at: 'lueur' },
    { text: L('Lis une carte : en haut à gauche, son coût en Lueur. En bas, son ATQ (les dégâts qu’elle inflige) et ses PV (à 0, elle meurt). Le médaillon du haut : épée = corps à corps, arc = tir.', 'Reading a card: top left, its Glimmer cost. At the bottom, its ATK (the damage it deals) and its HP (at 0, it dies). The top medallion: sword = melee, bow = ranged.'), cont: true, at: 'carte:h_archer_novice' },
    { text: L('Ton camp a 2 lignes. La 1re ligne, devant, encaisse les coups : au corps à corps, l’ennemi ne peut frapper que la 1re ligne… ou une créature de 2e ligne qui n’a personne devant elle.', 'Your side has 2 rows. The front row takes the hits: in melee, the enemy can only strike the front row… or a back-row creature with nobody in front of it.'), cont: true, at: 'ligne1' },
    { text: L('La 2e ligne, derrière, est l’abri des tireurs : ils tirent de là sur n’importe quelle cible, sans subir de riposte. Astuce : un tireur caché derrière un de tes Gardes est intouchable au corps à corps !', 'The back row is the shooters’ shelter: from there they hit any target and take no retaliation. Tip: a shooter hidden behind one of your Guards can’t be reached in melee!'), cont: true, at: 'ligne2' },
    { text: L('À toi : pose l’Archer novice en 2e ligne, derrière un Garde. En arrivant, il tire sur la créature ennemie de ton choix.', `Your move: place the ${CARD_BY_ID.h_archer_novice.name} in the back row, behind a Guard. When it arrives, it shoots the enemy creature of your choice.`), at: 'main:h_archer_novice', zones: ['main:h_archer_novice', 'videsMoi1'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_archer_novice' && a.row === 1 && a.slot !== CONFIG.ROW_SIZE - 1 },
    { text: L('Une créature qui vient d’arriver dort (zzz) : elle attaquera au prochain tour. Tes Gardes aussi dorment au tout premier tour. Termine ton tour.', 'A creature that just arrived is asleep (zzz): it will attack next turn. Your Guards are asleep on the very first turn too. End your turn.'), at: 'fin', zones: ['fin'], allow: (a) => a.type === 'endTurn' },
    { text: L('Aïe, l’orc a attaqué ! Un de ses Gardes a abattu le tien à droite : sa carte part à la défausse. Ta colonne de droite est vide, c’est une brèche : un autre Garde en a profité pour frapper ton Cœur (−1 PV).', 'Ouch, the orc attacked! One of their Guards took down yours on the right: its card goes to the discard pile. Your right column is now empty, that’s a breach: another Guard used it to hit your Heart (−1 HP).'), cont: true, at: 'coeurMoi', extra: true,
      skip: (g, me) => g.players[me].heart >= PlayScene.tutoHeart0 },
    { text: L('La nuit est tombée ! Le Jour et la Nuit alternent à chaque tour complet : c’est indiqué ici, en haut.', 'Night has fallen! Day and Night alternate every full round: it’s shown here, at the top.'), cont: true, at: 'cycle' },
    { text: L('Certaines cartes changent selon le moment : le Grunt que l’orc vient de poser gagne +1 ATQ la nuit. Quand son bonus est actif, l’image de la carte se dore.', `Some cards change with the time: the ${CARD_BY_ID.o_grunt.name} the orc just played gets +1 ATK at night. When its bonus is active, the card’s picture turns golden.`), cont: true, at: 'grunt',
      skip: (g, me) => !g.players[1 - me].board.some((c) => c.cardId === 'o_grunt') },
    { text: L('À toi ! Attaque au corps à corps : touche ton Garde entouré d’or, puis le Garde adverse. Les deux se rendent les coups (riposte) : regarde toujours si ta créature survit à la riposte avant d’attaquer.', 'Your turn! Melee attack: tap your Guard circled in gold, then the enemy Guard. Both hit each other (retaliation): always check that your creature survives the retaliation before attacking.'), at: 'monGarde', zones: ['mesMelee', 'ennemis'],
      allow: (a, g, me) => a.type === 'attack' && typeof a.target === 'number' && !isRanged(g.players[me].board[a.attacker]) },
    { text: L('Ton Archer est un tireur (badge bleu) : il tire depuis la 2e ligne sur n’importe quelle cible, sans riposte. Abats le Grunt avant qu’il ne frappe fort cette nuit.', `Your Archer is a ranged unit (blue badge): it shoots from the back row at any target, with no retaliation. Take down the ${CARD_BY_ID.o_grunt.name} before it hits hard tonight.`), at: 'archer', zones: ['archer', 'ennemis'],
      allow: (a, g, me) => a.type === 'attack' && typeof a.target === 'number' && isRanged(g.players[me].board[a.attacker]) },
    { text: L('Ton héros a un pouvoir, une fois par tour. Touche le portrait de Dame Aube, puis ton Garde qui n’a pas encore attaqué : +1/+1.', `Your hero has a power, once per turn. Tap ${HERO_BY_ID.h_aube.name}’s portrait, then your Guard that hasn’t attacked yet: +1/+1.`), at: 'portrait', zones: ['portrait', 'mesMeleeLibres'],
      allow: (a, g, me) => a.type === 'power' && a.idx !== undefined && !!g.players[me].board[a.idx] && !g.players[me].board[a.idx].attacked && !isRanged(g.players[me].board[a.idx]) },
    { text: L('Chez l’adversaire, une colonne entière (1re et 2e ligne) est vide : c’est une brèche ! Son Cœur est à portée : frappe-le avec ton Garde renforcé. Chaque coup retire 1 PV.', 'On your opponent’s side, a whole column (front and back row) is empty: that’s a breach! Their Heart is in reach: hit it with your boosted Guard. Each hit takes 1 HP.'), at: 'coeurAdv', zones: ['mesMeleeLibres', 'coeurAdv'],
      allow: (a) => a.type === 'attack' && a.target === 'heart' },
    { text: L('Plus personne ne peut agir et plus de Lueur : termine ton tour.', 'Nobody can act and you’re out of Glimmer: end your turn.'), at: 'fin', zones: ['fin'], allow: (a) => a.type === 'endTurn' },
    { text: L('L’orc a posé une Brute avec Rempart (le petit mur) et un Cogneur. Tant qu’un Rempart est là, il protège les autres créatures et le Cœur : il faut l’abattre d’abord. (Lueur bonus pour ce tutoriel.)', `The orc played a ${CARD_BY_ID.o_brute.name} with Bulwark (the little wall) and a ${CARD_BY_ID.o_cogneur.name}. While a Bulwark stands, it protects the other creatures and the Heart: you have to take it down first. (Bonus Glimmer for this tutorial.)`), cont: true, at: 'rempart',
      enter: (g, me) => { g.players[me].mana = 6; } },
    { text: L('Les sorts agissent tout de suite. Lance le Javelot sur la Brute (3 dégâts).', `Spells take effect right away. Cast the ${CARD_BY_ID.h_s_javelot.name} on the ${CARD_BY_ID.o_brute.name} (3 damage).`), at: 'main:h_s_javelot', zones: ['main:h_s_javelot', 'ennemis', 'lancer'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_s_javelot' },
    { text: L('Attention : chez toi aussi une colonne est vide (panneau ⚠ sur ton portrait), ton Cœur est exposé ! Pose le Milicien dans cette colonne pour la boucher.', `Careful: one of your columns is empty too (⚠ sign on your portrait), your Heart is exposed! Place the ${CARD_BY_ID.h_milicien.name} in that column to plug it.`), at: 'main:h_milicien', zones: ['main:h_milicien', 'brecheMoi'],
      allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_milicien' && a.slot !== undefined && !g.players[me].board.some((c) => c.slot === a.slot) },
    // il peut rester un trou (deux colonnes vides) : on apprend alors à déplacer une créature d'une colonne pleine
    { text: L('Il reste une colonne vide ! Déplace une créature d’une colonne qui en a deux vers le trou (un déplacement par tour, à la place de son attaque).', 'There’s still an empty column! Move a creature from a column that has two into the gap (one move per turn, instead of its attack).'), at: 'brecheMoi', zones: ['mesDoublees', 'brecheMoi'], extra: true,
      skip: (g, me) => PlayScene.tutoBreach(g, me) === undefined,
      allow: (a, g, me) => { const b = g.players[me].board; const c = b[(a as { idx?: number }).idx ?? -1]; return a.type === 'move' && !!c && !b.some((x) => x.slot === a.slot) && b.some((x) => x !== c && x.slot === c.slot); } },
    { text: L('Plus de cartes utiles ? Le Ravitaillement fait piocher 1 carte pour 2 Lueur, autant de fois que tu peux payer. ' + (LAND ? 'Clique « Piocher », sous ta pioche.' : 'Touche ta pioche.'), 'Out of useful cards? Supply draws 1 card for 2 Glimmer, as often as you can pay. ' + (LAND ? 'Click “Draw”, under your deck.' : 'Tap your deck.')), at: 'pioche', zones: ['pioche'], allow: (a) => a.type === 'supply' },
    { text: L('La voie est libre : achève le Cœur adverse avec une créature qui peut encore attaquer !', 'The way is clear: finish off the enemy Heart with a creature that can still attack!'), at: 'coeurAdv', allow: () => true },
  ];

  /** PV de mon Cœur au début du tutoriel (pour savoir si l'orc l'a frappé). */
  private static tutoHeart0 = 0;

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
    g.players[1].hand = ['o_brute', 'o_grunt', 'o_cogneur'];
    g.players[1].heart = 2;
    PlayScene.tutoHeart0 = g.players[0].heart;
    this.log = [L('Partie guidée.', 'Guided game.')];
    this.buildBars();
    this.tutoBlocker();
    void this.refresh().then(() => { this.busy = false; this.tutoShow(); });
  }

  /** L'adversaire du tutoriel : à son 1er tour, un Garde frappe mon Cœur par la colonne vide ; à son 2e tour, il pose sa Brute (Rempart). */
  private tutoOpp(): Action {
    const g = this.g, opp = g.players[1 - this.me];
    if (g.turn === 1) {
      const mine = g.players[this.me].board, R = CONFIG.ROW_SIZE - 1;
      const acts = legalActions(g, false);
      // un Garde abat mon Garde de droite (colonne sans 2e ligne) : la colonne se vide, c'est une brèche
      const kill = acts.find((a) => a.type === 'attack' && typeof a.target === 'number' && mine[a.target]?.slot === R && mine[a.target]?.row === 0 && !mine.some((c) => c.slot === R && c.row === 1));
      if (kill) return kill;
      // un autre Garde en profite pour frapper mon Cœur
      const hit = g.players[this.me].heart >= PlayScene.tutoHeart0 && acts.find((a) => a.type === 'attack' && a.target === 'heart');
      if (hit) return hit;
    }
    // puis un Grunt (bonus de nuit) en 2e ligne, derrière un Garde encore debout
    const gi = opp.hand.indexOf('o_grunt');
    if (g.turn === 1 && gi >= 0) {
      const sl = opp.board.find((c) => c.row === 0 && !opp.board.some((x) => x.row === 1 && x.slot === c.slot))?.slot;
      if (sl !== undefined) { opp.mana = Math.max(opp.mana, 2); return { type: 'play', handIdx: gi, row: 1, slot: sl }; }
    }
    const i = opp.hand.indexOf('o_brute');
    // 2e tour : une seule Brute (Rempart) au centre, puis un Cogneur sans effet à côté (le Rempart le protège)
    const free = [1, 0, 2].find((sl) => !opp.board.some((c) => c.row === 0 && c.slot === sl));
    const hasBrute = opp.board.some((c) => c.cardId === 'o_brute');
    if (g.turn === 3 && !hasBrute && i >= 0 && free !== undefined) { opp.mana = Math.max(opp.mana, costOf(g, 'o_brute')); return { type: 'play', handIdx: i, row: 0, slot: free }; }
    const k = opp.hand.indexOf('o_cogneur');
    if (g.turn === 3 && hasBrute && k >= 0 && free !== undefined) { opp.mana = Math.max(opp.mana, costOf(g, 'o_cogneur')); return { type: 'play', handIdx: k, row: 0, slot: free }; }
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
    const wait = () => { if (!this.scene.isActive() || this.g.winner !== null) return; if (this.g.active !== this.me || this.busy || Date.now() < this.cycleUntil) { this.time.delayedCall(300, wait); return; } this.tutoShow(); };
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
    fit(tx, bw - 190, bh - (st.cont ? 154 : 80), LAND ? 25 : 32, 16);
    box.add([bg, ring, av, n, tx]);
    if (st.cont) {
      // bouton plat, assorti au cadre doré de la bulle (le bouton principal se tasse à cette petite taille)
      const BW = 230, BH = 64;
      const g = this.add.graphics();
      const draw = (hover: boolean) => {
        g.clear();
        g.fillStyle(0x000000, 0.35).fillRoundedRect(-BW / 2 + 3, -BH / 2 + 5, BW, BH, 18);
        g.fillStyle(hover ? 0xffd774 : 0xf0c24b, 1).fillRoundedRect(-BW / 2, -BH / 2, BW, BH, 18);
        g.fillStyle(0xffffff, hover ? 0.28 : 0.18).fillRoundedRect(-BW / 2 + 6, -BH / 2 + 5, BW - 12, BH * 0.4, 12);
        g.lineStyle(3, 0x6b4708, 1).strokeRoundedRect(-BW / 2, -BH / 2, BW, BH, 18);
      };
      draw(false);
      const lbl = this.add.text(0, 0, L('Continuer ▸', 'Continue ▸'), { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#2a1a04' }).setOrigin(0.5);
      fit(lbl, BW - 30, BH - 10, 30, 16);
      const b = this.add.container(bw / 2 - BW / 2 - 24, bh / 2 - BH / 2 - 20, [g, lbl]).setSize(BW, BH).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => { draw(true); this.tweens.add({ targets: b, scale: 1.05, duration: 100 }); });
      b.on('pointerout', () => { draw(false); this.tweens.add({ targets: b, scale: 1, duration: 100 }); });
      b.on('pointerup', () => { sfx('click'); this.tutoNext(); });
      box.add(b);
    }
    box.setAlpha(0); this.tweens.add({ targets: box, alpha: 1, y: { from: by + 20, to: by }, duration: 250, ease: 'Cubic.out' });
    this.tutoUi.push(box);
    this.tutoPoint();
  }

  /** Où toucher maintenant : dépend de l'étape ET de ce qui est déjà sélectionné. */
  private tutoWhere(): { x: number; y: number; r: number; rw?: number; rh?: number } | null {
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
    const bestTarget = () => at(targetsOf.find((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart')) ?? (st.at === 'archer' ? targetsOf.find((c) => c.cardId === 'o_grunt') : undefined) ?? targetsOf[0]);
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
        const mv = me.board.filter((c) => canMoveC(g, c) && me.board.some((x) => x !== c && x.slot === c.slot)).sort((a, b) => Math.abs(a.slot - (breach ?? 0)) - Math.abs(b.slot - (breach ?? 0)));
        return at(mv[0]);
      }
      default: return this.tutoTarget(st.at);
    }
  }

  /** Place (ou déplace) le repère doré sur `tutoWhere()`. */
  private tutoPoint() {
    if (!this.tuto) return;
    const w = this.tutoWhere();
    const key = w ? `${Math.round(w.x)},${Math.round(w.y)},${Math.round(w.r)},${Math.round(w.rw ?? 0)}` : '';
    if (this.tutoPtr && this.tutoPtr.at === key) return;
    if (this.tutoPtr) { this.tweens.killTweensOf([this.tutoPtr.ring, this.tutoPtr.arrow]); this.tutoPtr.ring.destroy(); this.tutoPtr.arrow.destroy(); this.tutoPtr = null; }
    if (!w) return;
    // cercle sur un élément, ou cadre sur toute une ligne (rw × rh)
    const ring = (w.rw ? this.add.rectangle(w.x, w.y, w.rw, w.rh ?? w.rw) : this.add.circle(w.x, w.y, w.r)).setStrokeStyle(8, 0xffd75a).setDepth(1490);
    if (w.rw) (ring as Phaser.GameObjects.Rectangle).setFillStyle(0xffd75a, 0.1);
    const top = w.rw ? (w.rh ?? w.rw) / 2 : w.r;
    const arrow = this.add.triangle(w.x, w.y - top - 40, 0, 0, 56, 0, 28, 40, 0xffd75a).setStrokeStyle(4, 0x3b2604).setDepth(1491);
    this.tweens.add({ targets: ring, scale: { from: 1, to: w.rw ? 1.03 : 1.12 }, alpha: { from: 1, to: 0.55 }, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: arrow, y: arrow.y - 18, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tutoPtr = { ring, arrow, at: key };
  }

  /** Position de ce que la guide montre. */
  private tutoTarget(at?: string): { x: number; y: number; r: number; rw?: number; rh?: number } | null {
    if (!at) return null;
    const g = this.g, me = g.players[this.me], opp = g.players[1 - this.me];
    const cv = (v?: Phaser.GameObjects.Container) => (v ? { x: v.x, y: v.y, r: Math.max(80, BOARD_CW * 0.75) } : null);
    if (this.aimPlace && at.startsWith('main:')) { const c = opp.board[0]; return cv(c ? this.creatures.get(c.uid) : undefined); }   // carte posée : le repère passe sur les cibles
    if (at.startsWith('main:')) { const id = at.slice(5); const k = [...this.hand.keys()].find((x) => cid(x) === id); return cv(k ? this.hand.get(k) : undefined); }
    if (at === 'coeurAdv') { const h = this.bars[1 - this.me]?.heartIcon; return h ? { x: h.x, y: h.y, r: 70 } : null; }
    if (at === 'coeurMoi') { const h = this.bars[this.me]?.heartIcon; return h ? { x: h.x, y: h.y, r: 70 } : null; }
    // carte montrée en grand dans l'aperçu (ordinateur) ; sur téléphone, sa carte en main
    if (at.startsWith('carte:')) {
      if (!LAND) return this.tutoTarget(`main:${at.slice(6)}`);
      this.setInfo(at.slice(6));
      return { x: RIGHT_X, y: 330, r: 0, rw: 330, rh: 470 };
    }
    if (at === 'lueur') { const m = this.bars[this.me]?.mana; return m ? { x: m.x, y: m.y, r: 75 } : null; }
    if (at === 'ligne1' || at === 'ligne2') {   // toute une ligne de mon camp : cadre arrondi au lieu du cercle
      const x0 = slotX(0), x1 = slotX(CONFIG.ROW_SIZE - 1);
      return { x: (x0 + x1) / 2, y: rowY(true, at === 'ligne1' ? 0 : 1), r: 0, rw: x1 - x0 + BOARD_CW * 1.25, rh: BOARD_CW * 1.55 };
    }
    if (at === 'grunt') { const c = opp.board.find((x) => x.cardId === 'o_grunt'); return cv(c ? this.creatures.get(c.uid) : undefined); }
    if (at === 'cycle') return { x: this.sky.x, y: this.sky.y, r: 110 };
    if (at === 'portrait') { const a = this.avatarAt[this.me]; return a ? { x: a.x, y: a.y, r: a.r + 16 } : null; }
    if (at === 'fin') return { x: this.btnEnd.x, y: this.btnEnd.y, r: 120 };
    if (at === 'pioche') {
      // ordinateur : on pioche avec le bouton « Piocher » sous la pioche (cliquer la pioche montre ses cartes)
      if (LAND && this.supplyBtn) return { x: this.supplyBtn.x, y: this.supplyBtn.y, r: 80 };
      const d = this.bars[this.me]?.deck; return d ? { x: d.x, y: d.y, r: 90 } : null;
    }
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
    if (sv.campaign) this.start.campaign = sv.campaign;
    if (sv.challenge && CHALLENGE_BY_ID[sv.challenge]) this.start.challenge = sv.challenge;
    if (this.bossFight()) music.play('boss');   // partie reprise : on ne savait pas encore que c'était un boss
    if (sv.challenge && CHALLENGE_BY_ID[sv.challenge]) { this.start.challenge = sv.challenge; this.challengeFaction(CHALLENGE_BY_ID[sv.challenge].faction); this.begin(L('Partie reprise', 'Game resumed')); return; }
    // page rechargée en pleine partie : le deck et le héros du joueur ne sont pas en mémoire ; on les recharge, sinon
    // « Rejouer » relancerait une partie avec un deck vide
    const mine = sv.g.players[sv.me];
    if (state.faction !== mine.faction || !state.deck.length) pickFaction(mine.faction);
    state.hero = mine.hero;
    this.begin(L('Partie reprise', 'Game resumed'));
  }

  /** Affiche le plateau puis lance l'adversaire (ordinateur ou joueur en ligne). */
  private begin(msg: string) {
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
    if (!d.actions.length) { const lines = this.barkLines('start'); if (lines.length) dialogue(this, lines, () => undefined); }   // court échange entre les deux héros
  }

  /** Attente des coups de l'adversaire en ligne (requête longue), joués avec les mêmes animations que le bot. */
  private async onlineLoop() {
    const g = this.g, on = this.online!;
    while (this.game0() === g && this.scene.isActive() && g.winner === null) {
      const r = await call(`room/state?code=${on.code}&v=${on.version}&e=${Math.max(0, this.emoteSeen)}`).catch(() => null);
      if (this.game0() !== g || !this.scene.isActive()) return;
      if (!r?.ok) { await wait(this, 2000); continue; }
      this.takeEmotes((r.data.emotes ?? []) as { seat: number; id: string; n: number }[]);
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

  // ----- Émotes (parties en ligne) : petites bulles au-dessus du héros -----
  private static EMOTES: { id: string; text: string }[] = [
    { id: 'salut', text: L('Salut !', 'Hello!') }, { id: 'bravo', text: L('Bien joué !', 'Well played!') },
    { id: 'merci', text: L('Merci !', 'Thanks!') }, { id: 'oups', text: L('Oups…', 'Oops…') },
    { id: 'wow', text: L('Waouh !', 'Wow!') }, { id: 'grr', text: L('Grrr !', 'Grrr!') },
    { id: 'attends', text: L('Attends…', 'Hold on…') }, { id: 'hein', text: L('Hein ?', 'Huh?') },
  ];

  /** Émotes reçues : à la première synchro on ne rejoue pas les anciennes ; ensuite, celles de l'adversaire s'affichent. */
  private takeEmotes(list: { seat: number; id: string; n: number }[]) {
    const top = list.reduce((m, e) => Math.max(m, e.n), 0);
    if (this.emoteSeen < 0) { this.emoteSeen = top; return; }
    for (const e of list) if (e.n > this.emoteSeen && e.seat !== this.me && !this.emoteMute) this.showEmote(e.seat as Side, e.id);
    this.emoteSeen = Math.max(this.emoteSeen, top);
  }

  /** Bulle au-dessus (ou à côté) du portrait du héros, 2,6 s. */
  private showEmote(side: Side, id: string) {
    const em = PlayScene.EMOTES.find((x) => x.id === id), a = this.avatarAt[side];
    if (!em || !a) return;
    this.emoteBubble[side]?.destroy();
    const mine = side === this.me;
    const key = `emote_${heroOf(this.g.players[side]).faction}_${id}`;   // émotes de la faction du joueur
    if (this.textures.exists(key)) {
      // autocollant illustré (la chouette), avec son petit mot dessous
      const S = LAND ? 190 : 220;
      const im = this.add.image(0, 0, key); im.setScale(S / Math.max(im.width, im.height));
      const t = this.add.text(0, S / 2 + 6, em.text, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '28px', color: '#fff3d6', stroke: '#0b0d14', strokeThickness: 6 }).setOrigin(0.5, 0);
      fit(t, S + 60, 40, 28, 16); t.setWordWrapWidth(null as unknown as number);
      const x = LAND ? a.x + (mine ? -1 : 1) * 0 : a.x + a.r + 40 + S / 2, y = LAND ? (mine ? a.y - a.r - S / 2 - 50 : a.y + a.r + S / 2 + 20) : a.y - 20;
      const c = this.add.container(x, y, [im, t]).setDepth(1300).setScale(0.2).setAlpha(0);
      this.emoteBubble[side] = c;
      sfx('click');
      this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
      this.tweens.add({ targets: c, alpha: 0, scale: 0.8, delay: 2800, duration: 300, onComplete: () => { if (this.emoteBubble[side] === c) this.emoteBubble[side] = null; c.destroy(); } });
      return;
    }
    this.sayBubble(side, em.text);
  }

  /** Bulle de parole au portrait d'un héros (émotes) ; `long` : jusqu'à deux lignes, plus longtemps à l'écran. */
  private sayBubble(side: Side, str: string, long = false) {
    const a = this.avatarAt[side];
    if (!a) return;
    this.emoteBubble[side]?.destroy();
    const mine = side === this.me;
    const t = this.add.text(0, 0, str, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: long ? '30px' : '34px', color: '#2a1a04', align: 'center', ...(long ? { wordWrap: { width: LAND ? 470 : 430 } } : {}) }).setOrigin(0.5);
    if (long) fit(t, LAND ? 470 : 430, 84, 30, 18);
    else { fit(t, 300, 50, 34, 18); t.setWordWrapWidth(null as unknown as number); }
    const bw = t.displayWidth + 48, bh = Math.max(74, t.displayHeight + 30);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(-bw / 2 + 3, -bh / 2 + 5, bw, bh, 24);
    g.fillStyle(0xfff3d6, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 24).lineStyle(4, 0x6b4708, 1).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 24);
    // pointe vers le portrait (ordinateur : bulle au-dessus pour moi, au-dessous pour l'adversaire ; téléphone : à droite)
    const tipDown = LAND ? mine : false;
    if (LAND) { const y0 = tipDown ? bh / 2 - 2 : -bh / 2 + 2, y1 = tipDown ? bh / 2 + 20 : -bh / 2 - 20; g.fillStyle(0xfff3d6, 1).fillTriangle(-14, y0, 14, y0, 0, y1); }
    else g.fillStyle(0xfff3d6, 1).fillTriangle(-bw / 2 + 2, -12, -bw / 2 + 2, 12, -bw / 2 - 20, 0);
    const x = LAND ? Math.min(W - bw / 2 - 16, Math.max(bw / 2 + 16, a.x)) : a.x + a.r + 30 + bw / 2, y = LAND ? (mine ? a.y - a.r - 23 - bh / 2 : a.y + a.r + 23 + bh / 2) : a.y;
    const c = this.add.container(x, y, [g, t]).setDepth(1300).setScale(0.4).setAlpha(0);
    this.emoteBubble[side] = c;
    sfx('click');
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: long ? 3400 : 2600, duration: 300, onComplete: () => { if (this.emoteBubble[side] === c) this.emoteBubble[side] = null; c.destroy(); } });
  }

  /** Combat standard (ni tutoriel, ni campagne, ni histoire) : court échange dans la boîte de dialogue des campagnes,
   *  chaque héros dit une de ses répliques (tirée au hasard) l'un après l'autre ; un toucher passe à la suivante.
   *  Avant : celui qui parle le premier est tiré au sort ; après : le vaincu d'abord, le vainqueur a le dernier mot. */
  private barkLines(when: 'start' | 'end'): Line[] {
    if (this.tuto || this.start.campaign) return [];
    const g = this.g;
    if (when === 'end' && (g.winner === null || g.winner === 'draw')) return [];
    const first = (when === 'end' ? 1 - (g.winner as Side) : Math.random() < 0.5 ? 0 : 1) as Side;
    const out: Line[] = [];
    for (const side of [first, (1 - first) as Side]) {
      const id = heroOf(g.players[side]).id, b = BARKS[id];
      const list = !b ? [] : when === 'start' ? b.start : g.winner === side ? b.win : b.lose;
      if (list.length) out.push({ who: id, me: side === this.me, text: list[Math.floor(Math.random() * list.length)] });
    }
    return out;
  }

  /** Bouton « bulle » (parties en ligne) : ouvre le choix des émotes. */
  private emoteButton() {
    // près de son héros : ordinateur, au bout de la rangée (après Lueur et sablier) ; téléphone, en badge sur le portrait
    const a = this.avatarAt[this.me];
    const x = LAND ? a.gx + 170 : a.x + a.r * 0.82, y = LAND ? a.y : a.y - a.r * 0.78;
    const b = roundButton(this, x, y, '', () => this.toggleEmoteMenu(x, y)).setDepth(D.bar + 6).setScale(LAND ? 0.75 : 0.62);
    const g = this.add.graphics();   // bulle dessinée (pas d'emoji : police de secours sur téléphone)
    // contour sombre épais (comme les autres icônes des boutons ronds), puis la bulle claire
    const o = 5;
    g.fillStyle(0x0b0d14, 1).fillRoundedRect(-30 - o, -26 - o, 60 + 2 * o, 40 + 2 * o, 14 + o).fillTriangle(-14 - o * 1.4, 10, 4 + o * 1.6, 10, -20 - o * 0.6, 30 + o * 1.6);
    g.fillStyle(0xf3ead8, 1).fillRoundedRect(-30, -26, 60, 40, 14).fillTriangle(-14, 12, 4, 12, -20, 30);
    g.fillStyle(0x3b2604, 1).fillCircle(-14, -6, 5).fillCircle(0, -6, 5).fillCircle(14, -6, 5);
    b.add(g);
  }

  private toggleEmoteMenu(bx: number, by: number) {
    if (this.emoteMenu.length) { this.emoteMenu.forEach((o) => o.destroy()); this.emoteMenu = []; return; }
    const mf = heroOf(this.g.players[this.me]).faction;
    const art = PlayScene.EMOTES.every((e) => this.textures.exists(`emote_${mf}_${e.id}`));
    if (art) { this.emoteStickerMenu(bx, by); return; }
    const cols = 2, BW = 260, BH = 78, GAP = 14, rows = Math.ceil(PlayScene.EMOTES.length / cols);
    const pw = cols * BW + (cols + 1) * GAP, ph = (rows + 1) * BH + (rows + 2) * GAP;
    const px = Phaser.Math.Clamp(bx, pw / 2 + 16, W - pw / 2 - 16), py = by - 70 - ph / 2;   // s'ouvre au-dessus du bouton
    const close = () => { this.emoteMenu.forEach((o) => o.destroy()); this.emoteMenu = []; };
    const shield = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1349).setInteractive();
    shield.on('pointerup', close);
    const bg = this.add.graphics().setDepth(1350);
    bg.fillStyle(0x161b27, 0.97).fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 22).lineStyle(4, 0xf0c24b, 1).strokeRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 22);
    const items: Phaser.GameObjects.GameObject[] = [shield, bg];
    const chip = (cx: number, cy: number, w: number, label: string, color: number, fn: () => void) => {
      const g = this.add.graphics();
      g.fillStyle(color, 1).fillRoundedRect(-w / 2, -BH / 2, w, BH, 18).lineStyle(3, 0x6b4708, 1).strokeRoundedRect(-w / 2, -BH / 2, w, BH, 18);
      const t = this.add.text(0, 0, label, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#2a1a04' }).setOrigin(0.5);
      fit(t, w - 24, BH - 14, 30, 14);
      const c = this.add.container(cx, cy, [g, t]).setSize(w, BH).setDepth(1351).setInteractive({ useHandCursor: true });
      c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.05, duration: 90 }));
      c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 90 }));
      c.on('pointerup', fn);
      items.push(c);
    };
    PlayScene.EMOTES.forEach((em, i) => {
      const r = Math.floor(i / cols), k = i % cols;
      chip(px - pw / 2 + GAP + BW / 2 + k * (BW + GAP), py - ph / 2 + GAP + BH / 2 + r * (BH + GAP), BW, em.text, 0xf0c24b, () => { close(); this.sendEmote(em.id); });
    });
    chip(px, py + ph / 2 - GAP - BH / 2, pw - 2 * GAP, this.emoteMute ? L('Afficher ses émotes', 'Show their emotes') : L('Masquer ses émotes', 'Hide their emotes'), 0x8a8270, () => { this.emoteMute = !this.emoteMute; close(); });
    this.emoteMenu = items;
  }

  /** Choix des émotes illustrées : une roue d'autocollants autour d'un rond central « Masquer ses émotes » (celles de l'adversaire). */
  private emoteStickerMenu(bx: number, by: number) {
    const n = PlayScene.EMOTES.length, R = LAND ? 245 : 300, S = LAND ? 150 : 180, C = LAND ? 86 : 104;
    const ext = R + S / 2 + 24;   // rayon total (autocollant + libellé)
    const cx = Phaser.Math.Clamp(bx, ext + 10, W - ext - 10), cy = Phaser.Math.Clamp(by - R - 30, ext + 10, by - 40);
    const close = () => { this.emoteMenu.forEach((o) => o.destroy()); this.emoteMenu = []; };
    const shield = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1349).setInteractive();
    shield.on('pointerup', close);
    const bg = this.add.graphics().setDepth(1350);
    bg.fillStyle(0x000000, 0.35).fillRect(0, 0, W, H);
    bg.fillStyle(0x161b27, 0.92).fillCircle(cx, cy, ext).lineStyle(4, 0xf0c24b, 1).strokeCircle(cx, cy, ext);
    bg.lineStyle(2, 0xf0c24b, 0.35).strokeCircle(cx, cy, R);
    const items: Phaser.GameObjects.GameObject[] = [shield, bg];
    const mf = heroOf(this.g.players[this.me]).faction;
    PlayScene.EMOTES.forEach((em, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R;
      const im = this.add.image(0, -8, `emote_${mf}_${em.id}`); im.setScale((S * 0.9) / Math.max(im.width, im.height));
      const t = this.add.text(0, S / 2 - 4, em.text, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '22px', color: '#f3ead8', stroke: '#0b0d14', strokeThickness: 5 }).setOrigin(0.5);
      fit(t, S + 10, 30, 22, 12); t.setWordWrapWidth(null as unknown as number);
      const c = this.add.container(cx, cy, [im, t]).setSize(S, S + 20).setDepth(1351).setInteractive({ useHandCursor: true }).setScale(0.3).setAlpha(0);
      this.tweens.add({ targets: c, x, y, scale: 1, alpha: 1, duration: 260, delay: i * 25, ease: 'Back.out' });
      c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.12, duration: 90 }));
      c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 90 }));
      c.on('pointerup', () => { close(); this.sendEmote(em.id); });
      items.push(c);
    });
    // centre : couper / réactiver les émotes de l'adversaire
    const g = this.add.graphics();
    g.fillStyle(this.emoteMute ? 0x3a6b3a : 0x5a5446, 1).fillCircle(0, 0, C).lineStyle(4, 0xf0c24b, 1).strokeCircle(0, 0, C);
    const mt = this.add.text(0, 0, this.emoteMute ? L('Afficher\nses émotes', 'Show their\nemotes') : L('Masquer\nses émotes', 'Hide their\nemotes'), { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '24px', color: '#f3ead8', align: 'center' }).setOrigin(0.5);
    fit(mt, C * 1.6, C * 1.2, 24, 12);
    const m = this.add.container(cx, cy, [g, mt]).setSize(C * 2, C * 2).setDepth(1351).setInteractive({ useHandCursor: true });
    m.on('pointerover', () => this.tweens.add({ targets: m, scale: 1.06, duration: 90 }));
    m.on('pointerout', () => this.tweens.add({ targets: m, scale: 1, duration: 90 }));
    m.on('pointerup', () => { this.emoteMute = !this.emoteMute; close(); });
    items.push(m);
    this.emoteMenu = items;
  }

  private sendEmote(id: string) {
    if (Date.now() - this.emoteSentAt < 2500) { sfx('nope'); return; }
    this.emoteSentAt = Date.now();
    this.showEmote(this.me, id);
    if (this.online) { void call(`room/emote?code=${this.online.code}`, 'POST', { id }).catch(() => null); return; }
    // contre l'ordinateur : il répond souvent, avec les émotes de sa race
    const REPLY: Record<string, string[]> = {
      salut: ['salut'], bravo: ['merci'], merci: ['salut', 'bravo'], oups: ['wow', 'bravo'],
      wow: ['bravo', 'wow'], grr: ['grr', 'oups', 'hein'], attends: ['attends', 'hein'], hein: ['hein', 'oups'],
    };
    if (this.emoteMute || this.g.winner !== null || Math.random() > 0.7) return;
    const opp = (1 - this.me) as Side, r = REPLY[id] ?? ['salut'];
    this.time.delayedCall(1100 + Math.random() * 900, () => { if (!this.emoteMute && this.scene.isActive()) this.showEmote(opp, r[Math.floor(Math.random() * r.length)]); });
  }


  /** Sauvegarde de la partie (reprise après rechargement). */
  private persist() {
    if (!this.g || this.tuto) return;
    if (this.g.winner !== null) { clearGame(); return; }
    saveGame({ g: this.g, me: this.me, oppFaction: this.oppFaction, log: this.log.slice(-400), online: this.online ?? undefined, campaign: this.start.campaign, challenge: this.start.challenge });
  }

  /** Capituler : confirmation, puis défaite immédiate. */
  private askConcede() {
    if (this.overlay.length || !this.g || this.g.winner !== null) return;
    // fenêtre commune (ui.modal) : ruban « Capituler ? », explication, Capituler / Continuer
    const m = modal(this, {
      w: 780, h: 440, depth: 1100, veilAlpha: 0.75, title: L('Capituler ?', 'Surrender?'),
      buttons: [
        { label: L('Capituler', 'Surrender'), fn: () => { m.close(); void this.concede(); }, primary: true, w: 300 },
      ],
      onClose: () => { if (this.overlay === m.objs) this.overlay = []; },
    });
    const sub = text(this, W / 2, m.body.y + m.body.h / 2, L('La partie compte comme une défaite.', 'The game counts as a defeat.'), 32, '#d8cfbd', { align: 'center' });
    fit(sub, m.body.w - 20, m.body.h - 10, 32, 18);
    m.add(sub);
    this.overlay = m.objs;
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
    // contre l'ordinateur : pas de chrono (personne n'attend), seulement en ligne
    if (this.tuto || !this.online || !g || g.winner !== null || !this.avatarAt.length) { this.clockUi?.ring.clear(); this.clockUi?.glass.setVisible(false); this.clockUi?.secs.setVisible(false); return; }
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
  private static SKY = LAND ? 92 : 104;

  private buildSky(x: number, y: number) {
    const S = PlayScene.SKY;
    this.sky = this.add.container(x, y).setDepth(D.bar);
    this.skyGlow = this.add.image(0, 0, 'spark').setBlendMode('ADD').setDisplaySize(S * 1.9, S * 1.9).setAlpha(0.5);
    this.sky.add(this.skyGlow);
    // halos : deux couches de lumière qui respirent à contretemps, et des rayons doux qui tournent (soleil)
    this.skyHalos = [0, 1].map((k) => {
      const h = this.add.image(0, 0, 'spark').setBlendMode('ADD').setDisplaySize(S * (2.6 + k * 0.9), S * (2.6 + k * 0.9)).setAlpha(0.3);
      this.tweens.add({ targets: h, alpha: { from: 0.15, to: 0.45 - k * 0.12 }, scale: h.scale * 1.08, duration: 1700 + k * 700, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: k * 600 });
      return h;
    });
    this.skyRays = this.add.graphics().setBlendMode('ADD');
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, r = S * 1.05, sp = 0.13;
      this.skyRays.fillStyle(0xfff0c0, 0.16).fillTriangle(0, 0, Math.cos(a - sp) * r, Math.sin(a - sp) * r, Math.cos(a + sp) * r, Math.sin(a + sp) * r);
    }
    this.tweens.add({ targets: this.skyRays, angle: 360, duration: 24000, repeat: -1 });
    this.sky.addAt([...this.skyHalos, this.skyRays], 0);
    // nuages de nuit, devant la lune, qui dérivent doucement (cachés le jour)
    this.skyClouds = [];
    if (this.textures.exists('fx_nuage')) for (const [cx, cy, k, sz] of [[-S * 0.5, S * 0.24, 0, 0.5], [S * 0.42, S * 0.3, 1, 0.42]] as const) {
      const c = this.add.image(cx, cy, 'fx_nuage').setDisplaySize(S * sz * 1.25, S * sz).setTint(0x8f9ccc).setVisible(false);
      this.skyClouds.push(c);
      this.tweens.add({ targets: c, x: cx + (k ? -1 : 1) * S * 0.12, duration: 3200 + k * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.sky.add(this.skyClouds);
    // le mot, à droite de l'astre
    this.skyWord = text(this, S * 0.62, 2, '', 40, '#ffe08a', { fontFamily: FONT, stroke: '#1a0a00', strokeThickness: 7 }).setOrigin(0, 0.5);
    this.sky.add(this.skyWord);
  }

  /** Astre et teintes du petit ciel (sans animation de passage). */
  private setSky(day: boolean, anim = false) {
    const S = PlayScene.SKY, key = day ? 'fx_soleil' : 'fx_lune';
    if (this.skyAstre?.texture.key === key) return;
    this.skyAstre?.destroy(); this.skyIdle?.remove();
    this.skyGlow.setTint(day ? 0xffd070 : 0x9ab8ff).setAlpha(day ? 0.55 : 0.4);
    this.skyHalos.forEach((h) => h.setTint(day ? 0xffc860 : 0x8fb0ff));
    this.skyRays.setVisible(day);
    if (!anim) this.skyClouds.forEach((c) => c.setVisible(!day).setAlpha(1));   // pendant le passage, cycleTransition les fait entrer / sortir
    this.skyWord.setText(day ? L('Jour', 'Day') : L('Nuit', 'Night')).setColor(day ? '#ffe08a' : '#c3ccff');
    fit(this.skyWord, 150, 50, 40, 20);
    if (!this.textures.exists(key)) { this.skyAstre = null; return; }
    this.skyAstre = this.add.image(0, 0, key).setDisplaySize(S, S);
    this.sky.addAt(this.skyAstre, this.sky.getIndex(this.skyClouds[0] ?? this.skyWord));   // devant les halos, derrière les nuages
    this.skyIdle = day ? this.tweens.add({ targets: this.skyAstre, angle: 360, duration: 30000, repeat: -1 })
      : this.tweens.add({ targets: this.skyAstre, y: -4, angle: 6, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** Passage Jour / Nuit, dans le petit ciel du haut : l'ancien astre se couche derrière les nuages, le nouveau se
   *  lève dans un halo et une onde de lumière. */
  private cycleTransition(day: boolean) {
    this.cycleUntil = Date.now() + 1500;
    this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 3000);   // + les « +1 / −1 » jour / nuit sur les cartes
    sfx(day ? 'astre' : 'astre_nuit');   // carillon à vent, plus grave la nuit
    const old = this.skyAstre;
    this.skyAstre = null; this.skyIdle?.remove(); this.skyIdle = null;
    if (reducedMotion) { old?.destroy(); this.setSky(day); return; }
    const S = PlayScene.SKY, tint = day ? 0xffd070 : 0x9ab8ff, sx = this.sky.x, sy = this.sky.y;
    // l'ancien astre plonge et s'éteint
    if (old) this.tweens.add({ targets: old, y: S * 0.55, alpha: 0, angle: old.angle + (day ? -40 : 40), duration: 550, ease: 'Sine.in', onComplete: () => old.destroy() });
    // le mot s'efface, puis revient (réécrit par setSky) avec un petit rebond
    this.tweens.add({ targets: this.skyWord, alpha: 0, duration: 200, onComplete: () => this.tweens.add({ targets: this.skyWord, alpha: 1, scale: { from: 1.3, to: 1 }, duration: 450, delay: 150, ease: 'Back.out' }) });
    // les halos s'éteignent puis se rallument dans la couleur de la nouvelle phase
    this.skyRays.setVisible(false);
    // nuages : ils arrivent avec la nuit, s'en vont avec le jour
    this.skyClouds.forEach((c, k) => {
      if (day) this.tweens.add({ targets: c, alpha: 0, duration: 450, onComplete: () => c.setVisible(false).setAlpha(1) });
      else { c.setVisible(true).setAlpha(0); this.tweens.add({ targets: c, alpha: 1, duration: 600, delay: 400 + k * 120 }); }
    });
    this.tweens.add({ targets: this.skyGlow, alpha: 0, duration: 250, onComplete: () => {
      this.skyGlow.setTint(tint); this.skyHalos.forEach((h) => h.setTint(day ? 0xffc860 : 0x8fb0ff));
      this.tweens.add({ targets: this.skyGlow, alpha: { from: 1, to: day ? 0.55 : 0.4 }, duration: 900 });
    } });
    // onde de lumière
    const ring = this.add.graphics({ x: sx, y: sy }).setDepth(D.bar + 1).setBlendMode('ADD');
    this.tweens.addCounter({ from: 0, to: 1, duration: 700, delay: 350, ease: 'Sine.out', onUpdate: (t) => {
      const k = t.getValue() ?? 1;
      ring.clear().lineStyle(5 * (1 - k) + 1, tint, 0.8 * (1 - k)).strokeCircle(0, 0, S * (0.45 + k * 0.9));
    }, onComplete: () => ring.destroy() });
    // le nouvel astre se lève en tournant
    this.time.delayedCall(250, () => {
      if (!this.scene.isActive()) return;
      this.setSky(day, true);
      const a = this.skyAstre;
      if (!a) return;
      this.skyIdle?.pause();
      const sc = a.scale;
      a.setPosition(0, S * 0.6).setScale(sc * 0.4).setAlpha(0).setAngle(day ? -90 : 40);
      this.tweens.add({ targets: a, y: 0, scale: sc, alpha: 1, angle: 0, duration: 650, ease: 'Back.out', onComplete: () => this.skyIdle?.resume() });
      this.time.delayedCall(350, () => sparks(this, sx, sy, day ? 0xffe08a : 0xc3ccff, 10, 320));
    });
  }



  /** Animation plein écran d'un événement de bataille, jouée avant sa carte et AVANT que ses effets n'arrivent. */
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
        T = 2400;
        break;
      }
      case 'e_aube': {
        // une lumière dorée descend sur chaque Cœur
        veil(0xffd890, 0.14, 1300, true);
        for (const s of [0, 1]) {
          const hi = this.bars[s]?.heartIcon; if (!hi) continue;
          const a = { x: hi.x, y: hi.y, r: 60 };   // sur le Cœur, pas sur le portrait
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
      const faction = mine ? state.faction : this.oppFaction;
      // tapis de jeu du peuple de ce joueur (repli : tapis commun)
      mat(this, BAR.x, y, BAR.w, BAR.h, this.textures.exists(`tapis_${faction}`) ? `tapis_${faction}` : 'tapis').setDepth(D.bar - 1);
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
      // titre centré entre la défausse et la pioche (qui ont grossi), réduit s'il le faut pour ne pas les toucher
      if (LAND) { const tl = text(this, (DISCARD_X + DECK_X) / 2, y - 100, mine ? L('Toi', 'You') : L('Adversaire', 'Opponent'), 30, '#b3ab98').setDepth(D.bar); const room = DECK_X - DISCARD_X - PILE_CW - 50; if (tl.width > room) tl.setScale(room / tl.width); }
      text(this, LAND ? CX - AD / 2 - 22 : hcx, LAND ? hy - 18 : y - 76, mine ? hero.name : this.online ? `${this.online.opp} · ${hero.name}` : L(`${hero.name} (adv.)`, `${hero.name} (opp.)`), LAND ? 30 : 28, '#e8d9b8').setOrigin(LAND ? 1 : 0.5, 0.5).setDepth(D.bar);
      if (LAND) text(this, CX - AD / 2 - 22, hy + 20, L(`${hero.power.name} · ${hero.power.cost} Lueur`, `${hero.power.name} · ${hero.power.cost} Glimmer`), 22, '#f0c24b').setOrigin(1, 0.5).setDepth(D.bar);
      const heartIcon = this.add.container(hcx, cy).setDepth(D.bar);
      const hearts = [this.add.image(0, 0, 'i_coeur').setDisplaySize(hs, hs)];
      const heartTxt = text(this, 0, -2, String(this.g.players[side].heart), Math.round(hs * 0.42));
      heartIcon.add([...hearts, heartTxt]);
      heartIcon.setData('txt', heartTxt);
      // panneau danger : une brèche (colonne vide sur les deux lignes) laisse ce Cœur à portée d'attaque
      const danger = this.add.image(apos.x - AD * 0.4, apos.y - AD * 0.38, 'i_danger').setDisplaySize(AD * 0.5, AD * 0.5).setDepth(D.bar + 4).setVisible(false);
      danger.setData('s0', danger.scale);
      heartIcon.setData('danger', danger);
      // Lueur : à droite du Cœur (là où le regard se pose déjà), une icône avec le chiffre dessus
      const mana = this.add.container(hcx + hs / 2 + 16 + GLIM / 2, cy).setDepth(D.bar);
      const manaTxt = text(this, 0, my, '', 40, '#ffd070').setOrigin(0, 0.5).setDepth(D.bar);
      const py = y + pileDY(mine);
      if (mine) this.myDiscard = { x: DISCARD_X, y: py };
      text(this, DISCARD_X, py + 2, L('défausse', 'discard'), 22, '#776f60').setDepth(D.pile - 1);
      this.add.rectangle(DISCARD_X, py, PILE_CW, PILE_CW * 4 / 3).setStrokeStyle(3, 0xffffff, 0.15).setDepth(D.pile - 2);
      {
        // défausse touchable : ouvre la liste des cartes jouées / perdues ; un compteur rond (comme un bouton) le montre
        const dz = this.add.zone(DISCARD_X, py, PILE_CW + 24, PILE_CW * 1.6).setInteractive({ useHandCursor: true }).setDepth(D.pile + 21);
        const bd = 58, bx = DISCARD_X + PILE_CW * 0.46, by = py + PILE_CW * BADGE_DY;   // coin bas droit, comme le compteur de la pioche
        const num = text(this, 0, -2, '0', 30);
        // pastille de la défausse : une flaque de sang (les cartes mortes) ; repli sur le bouton rond
        const puddle = this.textures.exists('flaque_sang') ? this.add.image(0, 2, 'flaque_sang').setDisplaySize(bd * 1.3, bd * 1.3) : this.add.image(0, 0, 'bouton_rond').setDisplaySize(bd, bd);
        const badge = this.add.container(bx, by, [puddle, num]).setDepth(D.pile + 60).setVisible(false);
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
      const deck = this.add.container(DECK_X, py).setDepth(D.pile);
      // compteur de la pioche : même pastille ronde que la défausse, même coin
      const deckN = text(this, 0, -2, '', 30);
      this.add.container(DECK_X + PILE_CW * 0.46, py + PILE_CW * BADGE_DY, [this.add.image(0, 0, 'bouton_rond').setDisplaySize(58, 58), deckN]).setDepth(D.pile + 20);
      if (mine) {
        // Ravitaillement : toucher sa pioche pour piocher (coût en Lueur, autant de fois qu'on peut payer)
        this.supplyTxt = text(this, DECK_X, y - 96, '', 28, '#ffd070').setDepth(D.pile + 20).setVisible(!LAND);
        // icône de Lueur à côté du coût : piocher se paie en Lueur
        this.supplyIcon = this.add.image(DECK_X, this.supplyTxt.y, 'i_lueur').setDisplaySize(40, 40).setDepth(D.pile + 20).setVisible(false);
        if (LAND) {
          // ordinateur : un vrai bouton « Piocher · coût ★ » sous la pioche
          const bw = 300, bh = 84, sc = 0.66;
          this.supplyBtn = button(this, DECK_X, py + PILE_CW * 2 / 3 + 14 + (bh * sc) / 2, bw, '', () => this.supply(), true, bh).setScale(sc).setDepth(D.pile + 22);
          this.supplyBtn.add(this.supplyBtnIcon = this.add.image(0, -2, 'i_lueur').setDisplaySize(46, 46));
        }
        const z = this.add.zone(DECK_X, py, PILE_CW + 40, PILE_CW * 1.6).setInteractive({ useHandCursor: true }).setDepth(D.pile + 21);
        // ordinateur : cliquer la pioche montre les cartes qui restent (on pioche avec le bouton) ;
        // téléphone : toucher pioche quand c'est possible (sinon montre les cartes qui restent), appui long les montre toujours
        // (tutoriel : cliquer la pioche pioche aussi, pour ne jamais rester bloqué à l'étape du Ravitaillement)
        if (LAND) z.on('pointerup', () => {
          const g = this.g;
          if (this.tuto && g.active === this.me && g.winner === null && legalActions(g, false).some((a) => a.type === 'supply')) this.supply();
          else this.openGrave(this.me, 0, true);
        });
        else tapOrHold(z, () => '', () => {
          const g = this.g, can = g.active === this.me && g.winner === null && legalActions(g, false).some((a) => a.type === 'supply');
          if (can) this.supply(); else this.openGrave(this.me, 0, true);
        }, 380, false, () => { this.openGrave(this.me, 0, true); return () => undefined; });
        z.on('pointerover', () => this.tweens.add({ targets: deck, scale: 1.1, duration: 100 }));
        z.on('pointerout', () => this.tweens.add({ targets: deck, scale: 1, duration: 100 }));
      }
      // avatar du héros : halo (pouvoir prêt / Cœur attaquable), portrait, gemme du coût du pouvoir
      const pw = hero.power;
      const glow = this.add.image(0, 0, 'spark').setDisplaySize(AD * 1.75, AD * 1.75).setTint(FACTION[faction].glow).setBlendMode('ADD').setAlpha(0);
      const medal = this.add.image(0, 0, `avatar_${hero.id}`).setDisplaySize(AD, AD);
      // coût du pouvoir : en bas à droite du portrait, sauf mon héros sur ordinateur (en haut : la main est juste dessous)
      const gy = LAND && mine ? -0.36 : 0.36;
      const gem = this.add.image(AD * 0.38, AD * gy, 'gemme_cout').setDisplaySize(AD * 0.36, AD * 0.36);
      const cost = text(this, AD * 0.38, AD * (gy + 0.01), String(pw.cost), AD * 0.21);
      const parts: Phaser.GameObjects.GameObject[] = [glow, medal, gem, cost];
      if (!LAND) parts.push(text(this, 0, AD * 0.56, pw.name, 22, '#f0c24b'));
      const power = this.add.container(apos.x, apos.y, parts).setDepth(D.bar + 2).setSize(AD, AD).setInteractive({ useHandCursor: true });
      power.setData('glow', glow).setData('medal', medal);
      // tap : pouvoir (le sien) ou attaque du Cœur (l'adversaire) ; appui long : fiche du pouvoir en grand
      tapOrHold(power, () => '', () => (mine ? this.onPower() : this.onHeart(side)), 380, false, () => this.showPowerSheet(side));
      power.on('pointerover', () => { this.tweens.add({ targets: power, scale: 1.08, duration: 100 }); if (LAND) this.setPowerInfo(side); });
      power.on('pointerout', () => this.tweens.add({ targets: power, scale: 1, duration: 100 }));
      // zone tactile des cœurs (attaque directe)
      const zone = this.add.zone(hcx, cy, room + 40, hs + 40).setInteractive().setDepth(D.bar + 1);
      zone.on('pointerup', () => this.onHeart(side));
      this.bars[side] = { hearts, heartIcon, mana, manaTxt, deck, deckN, zone, power };
    }
    this.oppHand = this.add.container(OPP_HAND.x, OPP_HAND.y).setDepth(D.pile);
    if (!this.tuto) {   // en ligne et contre l'ordinateur (pas dans le tutoriel) : émotes ; chrono de 60 s par tour en ligne seulement
      this.emoteButton();
      this.time.addEvent({ delay: 100, loop: true, callback: () => this.tickClock() });
    }
  }

  /** Paysage : cadre de détail à droite, qui montre en grand la carte survolée ou touchée. */
  private infoMat: Phaser.GameObjects.Image | null = null;
  private infoMatF = '';
  /** « Survole une carte… » : caché dès que le cadre montre quelque chose (la fiche du pouvoir n'a pas de fond opaque). */
  private infoPh: Phaser.GameObjects.Text | null = null;
  private buildInfoPanel() {
    this.infoMat = null; this.infoMatF = '';
    this.setInfoMat(state.faction);
    this.infoPh = text(this, RIGHT_X, 400, L('Survole une carte\npour la voir en grand', 'Hover over a card\nto see it up close'), 30, '#8a8270', { align: 'center' }).setDepth(D.bar);
  }

  /** Tapis du cadre de détail : celui du peuple de la carte (ou du héros) montrée, en fondu. */
  private setInfoMat(faction: string | undefined) {
    if (this.infoPh && this.infoId) this.infoPh.setVisible(false);
    if (!faction || faction === this.infoMatF) return;
    this.infoMatF = faction;
    const key = this.textures.exists(`tapis_${faction}`) ? `tapis_${faction}` : 'tapis';
    const old = this.infoMat, m = mat(this, RIGHT_X, 400, 400, 440, key).setDepth(D.bar - 1).setAlpha(old ? 0 : 1);
    if (old) { this.tweens.add({ targets: m, alpha: 1, duration: ms(160) }); this.tweens.add({ targets: old, alpha: 0, duration: ms(160), onComplete: () => old.destroy() }); }
    this.infoMat = m;
  }

  /** Valeurs du moment d'une carte en main (clé « id#exemplaire ») : bonus « morts depuis la pioche », alliés, jour… */
  private handLive(key: string) {
    const id = cid(key), c = CARD_BY_ID[id];
    if (c.kind !== 'creature') return undefined;
    const hs = handStats(this.g, this.me, id, Number(key.split('#')[1] ?? 0));
    const w = this.g.players[this.me].wounds?.find((x) => x.id === id);
    return { atk: hs.atk, hp: w ? Math.max(1, hs.hp - w.damage) : hs.hp, hurt: !!w?.damage };
  }
  /** Valeurs du moment d'une créature en jeu. */
  private boardLive(uid: number) {
    for (const side of [0, 1] as Side[]) {
      const c = this.g.players[side].board.find((x) => x.uid === uid);
      if (c) { const st = statsOf(this.g, side, c); return { atk: st.atk, hp: Math.max(0, st.hp - c.damage), hurt: c.damage > 0 }; }
    }
    return undefined;
  }
  private infoLive: (() => { atk: number; hp: number; hurt?: boolean } | undefined) | null = null;
  /** Cadre de détail : remet à jour les valeurs de la carte montrée (elles évoluent pendant la partie). */
  private refreshInfo() {
    const st = this.infoLive?.();
    if (st && this.infoCard instanceof CardView) this.infoCard.setStats(st.atk, st.hp, !!st.hurt);
  }

  private setInfo(id: string, live?: () => { atk: number; hp: number; hurt?: boolean } | undefined) {
    if (!LAND) return;
    this.infoLive = live ?? null;
    if (id === this.infoId) { this.refreshInfo(); return; }
    this.infoId = id;
    this.setInfoMat(CARD_BY_ID[id]?.faction);
    const old = this.infoCard;
    if (old) this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: () => old.destroy() });
    const v = new CardView(this, id, 270).setPosition(RIGHT_X, 397).setDepth(D.bar + 2).setAlpha(0).setScale(0.92);
    v.addAt(softShadow(this, 0, 10, v.cardW * 0.96, v.cardH * 0.96, 22), 0);   // ombre portée sur le tapis
    this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(140) });
    this.infoCard = v;
    this.refreshInfo();
  }

  // =====================================================================================================
  // Rendu : synchronise l'affichage avec l'état et anime les changements
  // =====================================================================================================
  /** Téléphone : en début de partie, libère la mémoire graphique (décors des autres écrans, cartes hors partie) et
   *  charge les émotes des deux camps. Une seule fois par partie. */
  private memDone: GameState | null = null;
  private freeMem() {
    if (!LAZY_ON || !this.g || this.memDone === this.g) return;
    this.memDone = this.g;
    freeForBattle(this, new Set(JSON.stringify(this.g).match(/[a-z]{1,2}_[a-z0-9_]+/g) ?? []));
    const fs = [...new Set(this.g.players.map((p) => heroOf(p).faction))];
    loadLazy(this, [...fs.flatMap((f) => PlayScene.EMOTES.map((e) => `emote_${f}_${e.id}`)), ...fs.map((f) => `cadre_heros_${f}`)]);   // cadres de portrait : fiche du pouvoir
    this.load.start();
  }

  private refresh(): Promise<void> {
    this.freeMem();
    this.refreshInfo();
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
        // créature poussée par une carte posée qui attend sa cible : elle laisse déjà la place
        const sh = side === this.me ? this.aimShift(c) : null;
        const x = slotX(sh?.slot ?? c.slot), y = rowY(side === this.me, sh?.row ?? c.row);
        if (!v) {
          v = new CardView(this, c.cardId, BOARD_CW, { compact: true }).setPosition(x, y).setDepth(D.board).setInteractive({ useHandCursor: true });
          v.meta = { uid: c.uid, side };
          const uid = c.uid;
          tapOrHold(v, () => c.cardId, () => { this.setInfo(c.cardId, () => this.boardLive(uid)); this.onCreature(uid); }, 380, false, undefined, () => this.boardLive(uid));
          if (side === this.me) v.on('pointerdown', (p: Phaser.Input.Pointer) => { this.aimDown = { uid, x: p.worldX, y: p.worldY }; });
          const view = v;
          v.on('pointerover', () => { this.setInfo(c.cardId, () => this.boardLive(uid)); sfx('hover_carte'); if (!view.meta.busy) { view.setDepth(D.board + 3); this.tweens.add({ targets: view, scale: 1.08, duration: ms(110), ease: 'Sine.out' }); } });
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
        v.setDim(!isTarget && mine && myTurn && !((ready && !blocked) || this.canMove(c)))   /* grisée : plus rien à faire ce tour-ci (ni attaque, ni déplacement) */.setSleeping(!isTarget && (shielded || asleep || (sleeping && !blocked) || fog || wall), shielded ? 'i_rempart' : asleep ? 'i_sommeil' : fog ? 'i_brouillard' : wall ? 'i_bloque' : 'i_sommeil');
        if (c.uid !== this.pendingUid) this.tweens.add({ targets: v, scale: sel ? 1.07 : 1, duration: ms(120) });
        // changements depuis le rendu précédent
        const before = this.prev.get(c.uid);
        if (before) {
          // PV perdus seulement parce que le Jour / la Nuit baisse les PV max : montré par le malus de phase, pas comme une blessure ;
          // l'éclaboussure verte n'est que pour le poison
          const phaseLoss = phaseFlipped && s.max < before.max && before.left - s.left <= before.max - s.max && !before.poison;
          const own = this.hitFxFor.get(c.uid) ?? this.hitFx;
          const hitK = own === 'fx_poison' && !before.poison ? null : own;
          if (s.left < before.left && !phaseLoss) { floatNum(this, v.x, v.y - 40, s.left - before.left); this.hitShake(v); ouch(victimOf(c.cardId) === 'monstre' ? 'monstre' : 'humain'); if (hitK) fx(this, hitK, v.x, v.y, BOARD_CW * 1.2); }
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
          if (!s.armor && before.armor) { sfx('armure_casse', 0.08); sparks(this, v.x, v.y, 0xd8e0f0, 22, 480); }   // l'Armure vole en éclats
        }
      });
    }
    this.hitFx = 'fx_epee'; this.hitFxFor.clear();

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
      b.hearts[0].setTint(p.heart <= 0 && b.hearts[0].texture.key !== 'coeur_vide' ? 0x2a2530 : 0xffffff);
      if (this.prevHeart) {
        const d = hearts[side] - this.prevHeart[side];
        const h = b.hearts[0], hx = b.heartIcon.x, hy = b.heartIcon.y;
        if (d < 0 && p.heart <= 0 && this.textures.exists('coeur_casse_4')) this.heartBreak(h, hx, hy, d);
        else if (d < 0) {
          fx(this, 'fx_explosion', hx, hy, 220, 0, false); sfx('verre');   // chaque coup sur le Cœur : bruit de verre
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
        // texte + icône de Lueur centrés ensemble au-dessus de la pioche
        // (le groupe reste dans le tapis : décalé vers la gauche s'il dépasserait le bord droit)
        const iw = 40, gap = 6, tw = this.supplyTxt.width, gw = tw + gap + iw;
        const gx = Math.min(DECK_X, BAR.x + BAR.w / 2 - 34 - gw / 2), x0 = gx - gw / 2;
        this.supplyTxt.setX(x0 + tw / 2);
        this.supplyIcon.setPosition(x0 + tw + gap + iw / 2, this.supplyTxt.y).setVisible(can && !LAND).setAlpha(1);   // ordinateur : c'est le bouton qui porte l'icône
        if (can && !this.supplyTxt.getData('pulse')) this.supplyTxt.setData('pulse', this.tweens.add({ targets: [this.supplyTxt, this.supplyIcon], alpha: 0.45, duration: 650, yoyo: true, repeat: -1 }));
        if (!can && this.supplyTxt.getData('pulse')) { (this.supplyTxt.getData('pulse') as Phaser.Tweens.Tween).remove(); this.supplyTxt.setData('pulse', null); }
        if (this.supplyBtn && this.supplyBtnIcon) {
          // libellé + icône de Lueur centrés ensemble sur le bouton ; grisé quand on ne peut pas piocher
          this.supplyBtn.setLabel(L(`Piocher · ${supplyCost(g)}`, `Draw · ${supplyCost(g)}`)).setEnabled(can);
          const lbl = this.supplyBtn.list[2] as Phaser.GameObjects.Text, iw = 46, gap = 10;
          lbl.setX(-(iw + gap) / 2);
          this.supplyBtnIcon.setX(lbl.x + lbl.displayWidth / 2 + gap + iw / 2);
        }
      }
      // pouvoir : brille s'il est utilisable, s'éteint une fois utilisé ou trop cher
      {
        const pp = g.players[side];
        const ready = g.active === side && g.winner === null && legalActions(g, false).some((a) => a.type === 'power');
        const medal = b.power.getData('medal') as Phaser.GameObjects.Image, glow = b.power.getData('glow') as Phaser.GameObjects.Image;
        medal.setTint(pp.powered || (g.active === side && !ready) ? 0x6a6458 : 0xffffff);
        b.power.setAlpha(pp.powered ? 0.6 : 1);
        const armed = side === this.me && this.selPower;
        glow.setTint(FACTION[pp.faction].glow);   // Cœur attaquable : c'est le Cœur qui pulse, pas le portrait
        if ((ready && side === this.me) || armed) {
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
    if (!phaseFlipped) this.setSky(day);   // au changement, c'est cycleTransition qui fait passer les astres
    this.statusPill.set(myTurn ? L('À toi', 'Your turn') : L('Adversaire', 'Opponent'), myTurn ? '#a8f0bd' : '#f6e7cc');
    this.setHint(this.hintText());
    const sel = this.selHand ? CARD_BY_ID[cid(this.selHand)] : null;
    this.btnEnd.setVisible(myTurn).setLabel(L('Fin du tour', 'End turn'));
    this.btnCancel.setVisible(myTurn && (this.selHand !== null || this.selAtt !== null || this.selMove !== null || this.selPower));
    this.btnCast.setVisible(myTurn && !!sel && sel.kind === 'spell' && sel.target === 'none' && !this.mustDiscard());
    this.btnDiscard.setVisible(myTurn && !!this.selHand && this.mustDiscard());
    this.discardWarning(myTurn && this.mustDiscard(), g.players[this.me].discardDue ?? 1);
    const moving = this.selMove !== null ? g.players[this.me].board.find((c) => c.uid === this.selMove) : undefined;
    this.btnRecall.setVisible(myTurn && !sel && !!moving && recallable(moving.cardId))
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
    fx(this, 'fx_poussiere', v.x, v.y + v.cardH * 0.3, BOARD_CW * 1.3, 0, false); sfx('pose', 0.12);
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
          this.setInfo(cid(view.meta.key as string), () => this.handLive(view.meta.key as string));
          if (view.meta.dragging || view.meta.flying || this.selHand === view.meta.key) return;
          view.setDepth(D.lifted - 1);
          sfx('hover_carte');   // petit glissement de carte, comme au survol des cartes de la boutique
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
        const hs = this.handLive(id)!; v.setStats(hs.atk, hs.hp, hs.hurt);   // bonus du moment (morts depuis la pioche…) et blessures du rappel
        v.setKeywords(currentEvent(g) === 'e_terre_brulee' ? ['terre_brulee'] : []).setCost(costOf(g, cd.id));   // Terre brûlée : coûte 1 Lueur de plus, coût en rouge
      }
      // carte choisie : en paysage le cadre de droite la montre en grand ; en portrait (pas de survol au doigt),
      // elle se soulève et grossit pour qu'on la lise sans appui long
      const big = LAND ? 1.1 : 1.12, bx = Math.min(W - HAND_CW * big * 0.55, Math.max(HAND_CW * big * 0.55, slot.x));
      const target = sel ? { x: LAND ? slot.x : bx, y: slot.y - (LAND ? 60 : 12), angle: 0, scale: big }   /* téléphone : reste sous la rangée de boutons (Annuler, Lancer, Fin) */ : { x: slot.x, y: slot.y, angle: slot.angle, scale: 1 };
      v.meta.hy = slot.y; v.meta.ha = slot.angle; v.meta.hi = i;
      if (isNew && !this.known[this.me].has(id)) {
        // pioche : part du tas, se retourne en route
        const deck = this.bars[this.me].deck;
        v.setPosition(deck.x, deck.y).setScale(PILE_CW / HAND_CW).setAngle(jitter(i) * 20).setDepth(D.fly + i);
        const delay = drawIdx++ * 150;
        jobs.push((async () => {
          await wait(this, delay);
          sfx('draw');   // chaque carte a son glissement, au moment où elle part vers la main (une à une, comme l'animation)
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
    const fits = () => this.hint.height <= HINT.h - (LAND ? 12 : 2);   // téléphone : 2 lignes au plus
    while (!fits() && size > 18) this.hint.setFontSize(--size);
    // toujours trop long (journal du bot) : on coupe
    while (!fits() && str.length > 10) { str = str.slice(0, -2); this.hint.setText(str.trimEnd() + '…'); }
  }

  private hintText(): string {
    const g = this.g;
    if (g.winner !== null) return '';
    if (g.active !== this.me) return LAND ? this.lastMsg || L("Tour de l'adversaire…", 'Opponent’s turn…') : '';
    const me = g.players[this.me];
    if (this.mustDiscard()) { const n = me.discardDue ?? 1; return L(`L’adversaire t’oblige à défausser ${n > 1 ? `${n} cartes` : 'une carte'} : touche celle que tu jettes, puis « Jeter ».`, `Your opponent forces you to discard ${n > 1 ? `${n} cards` : 'a card'}: tap the one you throw away, then “Discard”.`); }
    if (this.aimPlace) { const c = CARD_BY_ID[cid(this.aimPlace.key)]; return L(`${c.name} arrive (${c.onPlay.map(effectText).join(', ')}) : choisis la cible (créature ennemie en surbrillance).`, `${c.name} arrives (${c.onPlay.map(effectText).join(', ')}): pick the target (highlighted enemy creature).`); }
    if (this.selHand) {
      const c = CARD_BY_ID[cid(this.selHand)];
      if (c.kind === 'creature') return L(`Emplacement : en 2e ligne, elle est protégée par la créature devant elle${isRangedId(c.id) ? ' (et tire quand même)' : ' (et n’attaque que si la case devant est libre)'}`, `Pick a slot: in the back row, it’s shielded by the creature in front${isRangedId(c.id) ? ' (and still shoots)' : ' (and only attacks if the slot in front is free)'}`);
      if (c.target === 'none') return L('Touche « Lancer » ou glisse le sort vers le plateau.', 'Tap “Cast” or drag the spell onto the board.');
      // la consigne dit ce que l'effet va faire au moment de choisir sa cible
      const who = c.target === 'enemy' ? L('touche une créature ennemie en surbrillance', 'tap a highlighted enemy creature') : L('touche une de tes créatures en surbrillance', 'tap one of your highlighted creatures');
      if (twoTargets(c)) {
        const [e1, e2] = c.onPlay.filter((e) => TARGETED.has(e.t));
        return this.second?.key === this.selHand
          ? L(`${c.name}, 2e effet : ${effectText(e2)}. Choisis sa cible : ${who} (la même si tu veux).`, `${c.name}, 2nd effect: ${effectText(e2)}. Choose its target: ${who} (the same one if you like).`)
          : L(`${c.name}, 1er effet : ${effectText(e1)}. Choisis sa cible : ${who}.`, `${c.name}, 1st effect: ${effectText(e1)}. Choose its target: ${who}.`);
      }
      return L(`${c.name} : ${c.onPlay.map(effectText).join(', ')}. Pour cela, ${who}.`, `${c.name}: ${c.onPlay.map(effectText).join(', ')}. To do so, ${who}.`);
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
      if (this.selMove !== null && canMoveC(g, sel)) parts.push(L('ou déplace-la (emplacement bleu)', 'or move it (blue slot)'));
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
    const moving = !!mv && canMoveC(g, mv);
    if (!placing && !moving) return;
    const color = placing ? 0xf0c24b : 0x6fb8ff;
    for (const f of freeSlots(g.players[this.me])) {
      const r = this.add.rectangle(slotX(f.slot), rowY(true, f.row), BOARD_CW, BOARD_CW * 4 / 3, color, 0.22).setStrokeStyle(5, color, 0.95).setDepth(D.board + 5).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: r, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
      r.on('pointerover', () => r.setFillStyle(color, 0.45));
      r.on('pointerout', () => r.setFillStyle(color, 0.22));
      r.on('pointerup', () => {
        if (this.aimDrag || this.moveDrag !== null) return;   // glisser-déposer : géré au lâcher (scène)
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
      // l'aperçu du décalage peut encore être en cours : on l'arrête, sinon il finit APRÈS le retour et la carte reste décalée
      if (v) { this.tweens.killTweensOf(v); this.tweens.add({ targets: v, x: this.pushPreview.x, y: this.pushPreview.y, duration: ms(140) }); }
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
        sfx('hover_carte');   // la créature en place glisse pour faire de la place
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
      // défausse imposée : toucher choisit la carte (ou la reprend), le bouton « Jeter » confirme
      if (this.mustDiscard()) { if (!afterHold) { this.selHand = this.selHand === key() ? null : key(); sfx(this.selHand ? 'card' : 'click'); void this.refresh(); } return; }
      const g = this.g;
      const can = g.active === this.me && g.winner === null && costOf(g, cid(key())) <= g.players[this.me].mana;
      if (afterHold && !can) return;   // simple consultation de la carte : rien à faire
      this.selAtt = null; this.selMove = null;
      this.selHand = can && (afterHold || this.selHand !== key()) ? key() : null;   // après l'aperçu : la carte est prête à poser
      sfx(this.selHand ? 'card' : can ? 'click' : 'nope');
      void this.refresh();
    }, 380, true, undefined, () => this.handLive(key()));
    v.on('dragstart', () => {
      v.meta.dragged = 0;
      if (this.busy) return;
      // défausse imposée : on peut aussi glisser la carte sur sa défausse
      if (this.mustDiscard()) { v.meta.dragging = 2; this.dragCur = true; this.selHand = key(); void this.refresh(); v.setDepth(D.fly).setAngle(0); return; }
      if (!this.canPlay(key())) return;
      v.meta.dragging = 1; this.dragCur = true;
      this.selHand = key(); this.selAtt = null;
      void this.refresh();
      v.setDepth(D.fly).setAngle(0);
    });
    v.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => {
      if (!v.meta.dragging) return;
      v.meta.dragged = 1;
      v.setPosition(x, y).setScale(0.9);
      if (v.meta.dragging === 2) { this.discardHover(this.overDiscard(x, y)); return; }
      if (CARD_BY_ID[cid(key())].kind === 'creature') this.previewPush(this.spotAt(x, y));
    });
    v.on('dragend', (p: Phaser.Input.Pointer) => {
      if (!v.meta.dragging) return;
      const discarding = v.meta.dragging === 2;
      v.meta.dragging = 0; this.dragCur = false; this.syncCursor();
      this.time.delayedCall(0, () => { v.meta.dragged = 0; });
      if (discarding) {
        this.discardHover(false);
        if (v.meta.dragged && this.overDiscard(p.worldX, p.worldY) && this.mustDiscard()) { this.selHand = key(); this.discardSelected(); }
        else if (v.meta.dragged) { this.selHand = null; void this.refresh(); }
        return;
      }
      if (!v.meta.dragged) return;
      const c = CARD_BY_ID[cid(key())];
      const spot = c.kind === 'creature' ? this.spotAt(p.worldX, p.worldY) ?? this.nearestFree(p.worldX, p.worldY) : null;
      this.previewPush(null);
      if (spot) {
        this.playCard(key(), { row: spot.row, slot: spot.slot, push: (spot as { push?: -1 | 1 | 'v' }).push }, true);
      } else if (c.kind === 'spell' && c.target !== 'none') {
        const t = this.validTargets();
        const hit = [...this.creatures.values()].find((cv) => t.creatures.has(cv.meta.uid as number) && Math.abs(cv.x - p.worldX) < BOARD_CW / 2 && Math.abs(cv.y - p.worldY) < BOARD_CW * 0.67);
        if (hit) { const s2 = this.second?.key === key() ? this.second : null; this.playCard(key(), s2 ? { target: s2.first, target2: hit.meta.idx as number } : { target: hit.meta.idx as number }, true); }
        else void this.refresh();
      } else if (c.kind === 'spell' && p.worldY < (LAND ? Y.hand - 160 : Y.buttons - 60)) {
        this.playCard(key(), {}, true);
      } else void this.refresh();
    });
  }

  /** Aperçu plein écran d'une carte ; le toucher suivant le referme. */
  private openPreview(id: string, uid?: number) {
    const close = showPreview(this, id, 1000, uid !== undefined ? this.boardLive(uid) : undefined);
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
    if (g.active !== this.me || g.winner !== null) { if (!LAND) this.openPreview(v.card.id, uid); return; }
    const t = this.validTargets();
    if (this.aimPlace) {
      if (side !== this.me && t.creatures.has(uid)) { const a = this.aimPlace; this.clearAim(true); this.playCard(a.key, { row: a.row, slot: a.slot, push: a.push, target: idx }, true); }
      return;
    }
    if (this.selHand && t.creatures.has(uid)) { const s2 = this.second?.key === this.selHand ? this.second : null; this.playCard(this.selHand, s2 ? { target: s2.first, target2: idx } : { target: idx }); return; }
    if (this.selPower) { if (t.creatures.has(uid)) this.run({ type: 'power', idx }); else { this.selPower = false; void this.refresh(); } return; }
    if (side !== this.me) {
      if (this.selAtt !== null && t.creatures.has(uid)) this.attack(idx);
      else if (!LAND) this.openPreview(v.card.id, uid);   // rien à faire dessus : on la montre en grand (un toucher referme)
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
    this.setHint(L(`${h.name} · ${pw.name} (${pw.cost} Lueur) : ${pw.text}`, `${h.name} · ${pw.name} (${pw.cost} Glimmer): ${pw.text}`));
    // ordinateur : la fiche du pouvoir dans le cadre de détail (à la place de la carte survolée)
    const id = `pouvoir:${side}`;
    if (!LAND || this.infoId === id) return;
    this.infoId = id;
    this.setInfoMat(heroOf(this.g.players[side]).faction);
    const old = this.infoCard;
    if (old) this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: () => old.destroy() });
    const v = this.powerSheet(side, 360, 410, false).setPosition(RIGHT_X, 400).setDepth(D.bar + 2).setAlpha(0).setScale(0.92);
    this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: ms(140) });
    this.infoCard = v;
  }

  /** Fiche du pouvoir d'un héros : portrait, nom, pouvoir, coût, effet. */
  private powerSheet(side: Side, w: number, h: number, border = true): Phaser.GameObjects.Container {
    const hero = heroOf(this.g.players[side]), pw = hero.power;
    // marge : au moins l'épaisseur du bois du panneau (coin du cadre à l'échelle), pour que rien ne déborde sur le bord
    const fk = this.textures.exists('panneau_cadre') ? 'panneau_cadre' : 'panneau';
    const fsrc = this.textures.get(fk).getSourceImage() as { width: number; height: number };
    const edge = Math.min(fsrc.height * 0.28, w / 2, h / 2);
    const top = -h / 2, pad = border ? Math.max(h * 0.05, edge * 0.7) : 0;
    const inner = w - 2 * (border ? Math.max(22, edge * 0.7) + 12 : 22);   // largeur utile, entre les montants du cadre
    // téléphone : posée sur un panneau de bois ; ordinateur : directement sur le tapis du cadre de détail
    const parts: Phaser.GameObjects.GameObject[] = border ? [panel(this, 0, 0, w, h)] : [];
    // portrait dans le cadre ornementé du peuple (comme au choix du héros), gemme du coût sur le coin du cadre
    const fw = Math.min(w * 0.55, h * 0.4, (h * 0.5 - 2 * pad) / 1.1), fh = fw * 1.1, py = top + pad + fh / 2;
    parts.push(...framedHero(this, hero, 0, py, fw));
    const gs = fw * 0.3;
    parts.push(this.add.image(fw * 0.4, py + fh * 0.36, 'gemme_cout').setDisplaySize(gs, gs), text(this, fw * 0.4, py + fh * 0.37, String(pw.cost), Math.round(gs * 0.58)));
    let y = top + pad + fh + 4;
    // nom du héros sur un ruban de parchemin (étiré par le milieu : les bouts enroulés gardent leur forme)
    const rsrc = this.textures.get('ruban_nom').getSourceImage() as { width: number; height: number };
    const rh = h * 0.15, k = rh / rsrc.height, rw = Math.min(w * 0.92, Math.max(rsrc.width * k, w * 0.8));
    const rib = this.add.nineslice(0, y + rh / 2, 'ruban_nom', undefined, rw / k, rsrc.height, rsrc.width * 0.3, rsrc.width * 0.3, 0, 0).setScale(k);
    const hname = this.add.text(0, y + rh * 0.42, hero.name, { fontFamily: FONT, fontSize: `${Math.round(rh * 0.42)}px`, color: '#3a2412' }).setOrigin(0.5);
    fit(hname, rw - rsrc.width * 0.42 * k, rh * 0.5, Math.round(rh * 0.42), 12);
    parts.push(rib, hname);
    y += rh + 2;
    // puis le nom du pouvoir, à la couleur du peuple
    const name = text(this, 0, y, pw.name, Math.round(h * 0.07), FACTION[hero.faction].color).setOrigin(0.5, 0);
    fit(name, inner, h * 0.09, Math.round(h * 0.07), 14); name.setWordWrapWidth(null as unknown as number);
    y += name.height + 2;
    const fsz = Math.round(h * 0.05);
    // coût : le nombre suivi de l'icône de Lueur, centrés ensemble
    const csz = Math.round(h * 0.065);
    const foot = text(this, 0, h / 2 - pad, String(pw.cost), csz, '#f3e6b8').setOrigin(0.5, 1);
    const gem = this.add.image(0, 0, 'i_lueur'); gem.setScale(csz * 1.3 / Math.max(gem.width, gem.height));
    const gap = 4, tw = foot.width + gap + gem.displayWidth;
    foot.setX(-tw / 2 + foot.width / 2); gem.setPosition(tw / 2 - gem.displayWidth / 2, h / 2 - pad - foot.height / 2);
    parts.push(gem);
    const bsz = Math.round(h * 0.052);
    const body = this.add.text(0, y, pw.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: `${bsz}px`, color: '#efe8d8', align: 'center', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0);
    fit(body, inner, h / 2 - pad - foot.height - 6 - y, bsz, 14);
    parts.push(name, body, foot);
    return this.add.container(0, 0, parts);
  }

  /** Téléphone (appui long sur un portrait) : la fiche du pouvoir en grand, jusqu'au relâchement. */
  private showPowerSheet(side: Side): () => void {
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.78).setDepth(1200).setAlpha(0);
    const sw = Math.min(W * 0.84, 760), sh = sw * 1.12;
    const v = this.powerSheet(side, sw, sh).setPosition(W / 2, H * 0.42).setDepth(1201).setAlpha(0).setScale(0.7);
    this.tweens.add({ targets: dim, alpha: 1, duration: 140 });
    this.tweens.add({ targets: v, alpha: 1, scale: 1, duration: 200, ease: 'Back.out' });
    return () => this.tweens.add({ targets: [dim, v], alpha: 0, duration: 120, onComplete: () => { dim.destroy(); v.destroy(); } });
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
  /** Illustration de l'événement, son nom sur un ruban de parchemin et son effet en dessous, par-dessus l'animation plein écran.
   *  Renvoie la fonction qui le range (il file vers la pastille de l'événement). */
  private eventTitle(id: string): () => Promise<void> {
    const ev = EVENTS[id], src = this.textures.get('ruban_nom').getSourceImage() as { width: number; height: number };
    const rh = LAND ? 120 : 130, k = rh / src.height, rw = LAND ? 620 : Math.min(W * 0.86, 700);
    const rib = this.add.nineslice(0, 0, 'ruban_nom', undefined, rw / k, src.height, src.width * 0.3, src.width * 0.3, 0, 0).setScale(k);
    const name = this.add.text(0, -rh * 0.08, ev.name, { fontFamily: FONT, fontSize: `${Math.round(rh * 0.42)}px`, color: '#3a2412' }).setOrigin(0.5);
    fit(name, rw - src.width * 0.42 * k, rh * 0.5, Math.round(rh * 0.42), 14);
    const desc = this.add.text(0, rh * 0.62, ev.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '34px', color: '#efe8d8', align: 'center', stroke: '#000', strokeThickness: 6, wordWrap: { width: rw * 0.95 } }).setOrigin(0.5, 0);
    fit(desc, rw * 0.95, 110, 34, 16);
    // l'illustration de l'événement au-dessus, sans cadre de bois : ombre douce et liseré doré ; le ruban mord sur son bas
    const iw = LAND ? 300 : Math.min(W * 0.6, 420), iy = -rh * 0.35 - iw / 2;
    const shadow = softShadow(this, 0, iy + 10, iw, iw, 12);
    const img = this.add.image(0, iy, this.textures.exists(id) ? id : 'spark').setDisplaySize(iw, iw);
    const edge = this.add.rectangle(0, iy, iw + 6, iw + 6).setStrokeStyle(4, 0xf0c24b, 0.95);
    const c = this.add.container(CX, LAND ? 470 : H * 0.42, [shadow, img, edge, rib, name, desc]).setDepth(1900).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: ms(320), ease: 'Back.out' });
    return () => new Promise<void>((resolve) => {
      const p = this.badgePos();
      this.tweens.add({ targets: c, x: p.x, y: p.y, scale: 0.15, alpha: 0, duration: ms(420), ease: 'Cubic.in', onComplete: () => { c.destroy(); resolve(); } });
    });
  }

  private revealEvent(id: string, auto: boolean, silent = false): Promise<void> {
    if (this.eventCardClose) { this.eventCardClose(); if (!auto) return Promise.resolve(); }   // déjà ouverte : un 2e clic la range
    return new Promise((resolve) => {
      const w = LAND ? 420 : 560;
      // cadre allongé vers le bas (haut inchangé) : la description tient sur deux lignes sans toucher la bordure
      const bg = panel(this, 0, w * 0.075, w, w * 1.4);
      // illustration dans la fenêtre du cadre (bordure de bois ≈ 9 % de chaque côté), avec un liseré doré
      const iw = w * 0.68, iy = -w * 0.17;
      const img = this.add.image(0, iy, id).setDisplaySize(iw, iw);
      const edge = this.add.rectangle(0, iy, iw + 6, iw + 6).setStrokeStyle(3, 0xf0c24b, 0.9);
      const t1 = text(this, 0, w * 0.32, EVENTS[id].name, Math.round(w * 0.085), '#f0c24b');
      const t2 = text(this, 0, w * 0.5, EVENTS[id].text, Math.round(w * 0.055), '#efe8d8', { align: 'center', wordWrap: { width: w * 0.84 } });
      fit(t2, w * 0.8, w * 0.2, Math.round(w * 0.055), 12);
      const head = text(this, 0, -w * 0.69, L('Événement', 'Event'), Math.round(w * 0.06), '#b3ab98');
      const c = this.add.container(CX, LAND ? 520 : H * 0.45, [bg, img, edge, t1, t2, head]).setDepth(990).setScale(0.3, 0.3).setAlpha(0).setSize(w, w * 1.4).setInteractive();
      sparks(this, c.x, c.y, 0xd8b0ff, 30, 600);
      if (!silent) sfx(`evt_${id}`);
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

  /** Sort à deux effets ciblés : 1re cible déjà choisie, on attend celle du 2e effet. */
  private second: { key: string; first: number } | null = null;

  private playCard(id: string, o: { row?: 0 | 1; slot?: number; push?: -1 | 1 | 'v'; target?: number; target2?: number }, dragged = false) {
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
    // sort à deux effets ciblés : après la 1re cible, le joueur choisit celle du 2e effet (la même s'il veut)
    if (twoTargets(c0) && o.target !== undefined && o.target2 === undefined) {
      this.second = { key: id, first: o.target };
      this.selHand = id;
      void this.refresh();   // la consigne (hintText) annonce le 2e effet
      return;
    }
    this.second = null;
    this.run({ type: 'play', handIdx, ...(o.row !== undefined ? { row: o.row, slot: o.slot } : {}), ...(o.push ? { push: o.push } : {}), ...(o.target !== undefined ? { target: { idx: o.target, ...(o.target2 !== undefined ? { idx2: o.target2 } : {}) } } : {}) }, dragged);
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
    // emplacement occupé : la créature en place glisse tout de suite sur sa nouvelle case (comme une fois la carte jouée)
    this.pushPreview = null;
    const occ = push ? this.g.players[this.me].board.find((c) => c.row === row && c.slot === slot) : undefined;
    const sh = occ ? this.aimShift(occ) : null, ov = occ ? this.creatures.get(occ.uid) : undefined;
    if (sh && ov) { this.tweens.killTweensOf(ov); this.tweens.add({ targets: ov, x: slotX(sh.slot), y: rowY(true, sh.row), duration: reducedMotion ? 0 : ms(200), ease: 'Cubic.out' }); }
    this.selHand = key; this.selAtt = null; this.selMove = null; this.selPower = false;
    sfx('place');
    void this.refresh().then(() => { if (this.tuto && this.aimPlace) this.tutoShow(); });
  }

  /** Pendant la visée d'un effet d'entrée posé sur un emplacement occupé : où la créature déjà là est poussée. */
  private aimShift(c: { row: 0 | 1; slot: number }): { row: 0 | 1; slot: number } | null {
    const a = this.aimPlace;
    if (!a?.push || c.row !== a.row || c.slot !== a.slot) return null;
    const me = this.g.players[this.me];
    if (a.push === 'v') return slotFree(me, 1 - a.row, a.slot) ? { row: (1 - a.row) as 0 | 1, slot: a.slot } : null;
    const to = pushTarget(me, a.row, a.slot, a.push);
    return to === null ? null : { row: a.row, slot: to };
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
  private discardSelected() {
    if (!this.selHand || !this.mustDiscard()) return;
    const handIdx = handIndexOf(this.g.players[this.me].hand, this.selHand);
    this.selHand = null;
    if (handIdx >= 0) this.run({ type: 'discard', handIdx });
  }

  private discardWarn?: Phaser.GameObjects.Container;
  private discardVeil?: Phaser.GameObjects.Rectangle;
  private discardSpot?: Phaser.GameObjects.Container;
  private myDiscard = { x: 0, y: 0 };
  /** Le pointeur est sur ma défausse (zone large, pour un glisser au doigt). */
  private overDiscard(x: number, y: number) {
    return Math.abs(x - this.myDiscard.x) < PILE_CW * 1.1 && Math.abs(y - this.myDiscard.y) < PILE_CW * 1.2;
  }
  private discardHover(on: boolean) {
    const sp = this.discardSpot; if (!sp) return;
    sp.setData('hover', on); (sp.getData('ring') as Phaser.GameObjects.Image).setAngle(on ? -12 : 0);
    sp.setScale(on ? 1.15 : 1);
  }
  /** Défausse imposée : tout s'assombrit sauf ma main ; au-dessus de la main, sur le voile, la carte déchirée et
   *  « Défausse une carte ! », qui bat tant qu'il reste une carte à jeter. Les boutons Jeter / Annuler passent devant le voile. */
  private discardWarning(on: boolean, n: number) {
    const lift = (up: boolean) => [this.btnDiscard, this.btnCancel].forEach((b) => b.setDepth(up ? D.lifted + 2 : D.bar));
    if (!on) {
      if (this.discardWarn) {
        const w = this.discardWarn, v = this.discardVeil, sp = this.discardSpot; this.discardWarn = undefined; this.discardVeil = undefined; this.discardSpot = undefined;
        if (sp) { this.tweens.killTweensOf(sp); sp.destroy(); }
        this.tweens.killTweensOf(w); lift(false);
        this.tweens.add({ targets: [w, v].filter(Boolean), alpha: 0, duration: ms(220), onComplete: () => { w.destroy(); v?.destroy(); } });
      }
      return;
    }
    const head = n > 1 ? L(`Défausse ${n} cartes !`, `Discard ${n} cards!`) : L('Défausse une carte !', 'Discard a card!');
    lift(true);
    if (this.discardWarn) { (this.discardWarn.getData('head') as Phaser.GameObjects.Text).setText(head); return; }
    // voile sombre sur tout l'écran (plateau, barres, tapis) : seules les cartes de la main restent en pleine lumière
    const veil = this.add.rectangle(W / 2, H / 2, W * 3, H * 3, 0x000000, 0.62).setDepth(D.hand - 1).setAlpha(0);
    const pw = Math.min(W * (LAND ? 0.52 : 0.86), 760), ph = 230, icon = ph * 0.7;
    const ic = this.add.image(-pw / 2 + 30 + icon / 2, 0, 'i_defausse').setDisplaySize(icon, icon);
    const tx = -pw / 2 + 50 + icon, tw = pw / 2 - 34 - tx;
    const t = text(this, tx + tw / 2, -38, head, 64, '#ffcf6a'); fit(t, tw, 74, 64, 24);
    const sub = text(this, tx + tw / 2, 34, L('Glisse une carte sur ta défausse, ou touche-la puis « Jeter »', 'Drag a card onto your discard pile, or tap it then “Discard”'), 26, '#fff4dc'); sub.setWordWrapWidth(tw).setAlign('center'); fit(sub, tw, 70, 26, 14);
    const py = LAND ? Y.hand - 290 : Y.hand - 360;
    const c = this.add.container(CX, py, [ic, t, sub]).setDepth(D.hand - 1).setData('head', t).setScale(0.3).setAlpha(0);
    this.discardWarn = c; this.discardVeil = veil;
    // ma défausse reste éclairée sous le voile : un cadre doré qui bat, la carte déchirée, « Glisse ici »
    {
      const { x, y } = this.myDiscard, cw = PILE_CW + 26, chh = PILE_CW * 4 / 3 + 26;
      const hole = this.add.rectangle(0, 0, cw, chh, 0x000000, 0).setStrokeStyle(6, 0xffd070, 1);
      const ring = this.add.image(0, -chh / 2 - 6, 'i_defausse').setDisplaySize(PILE_CW * 0.55, PILE_CW * 0.55);
      const lab = text(this, 0, chh / 2 + 24, L('Glisse ici', 'Drop here'), 26, '#ffd070'); fit(lab, cw + 60, 34, 26, 14);
      const sp = this.add.container(x, y, [hole, ring, lab]).setDepth(D.hand - 1).setData('ring', ring);
      this.discardSpot = sp;
      this.tweens.add({ targets: hole, alpha: 0.35, duration: ms(560), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    sfx('nope'); shake(this, 0.004);
    this.tweens.add({ targets: veil, alpha: 1, duration: ms(260) });
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: ms(320), ease: 'Back.out', onComplete: () => {
      if (this.discardWarn === c) this.tweens.add({ targets: ic, angle: { from: -8, to: 8 }, scale: ic.scale * 1.08, duration: ms(520), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } });
  }

  private mustDiscard() {
    const g = this.g, me = g.players[this.me];
    return g.active === this.me && g.winner === null && !!me.discardDue && me.hand.length > 0;
  }

  /** La créature peut encore changer d'emplacement ce tour-ci (ni déplacée, ni déjà utilisée, une place libre). */
  private canMove(c: Creature) {
    return canMoveC(this.g, c) && freeSlots(this.g.players[this.me]).length > 0;
  }

  /** Emplacement libre de mon côté sous (x, y), s'il y en a un. */
  private freeSlotAt(x: number, y: number): { row: 0 | 1; slot: number } | null {
    for (const f of freeSlots(this.g.players[this.me]))
      if (Math.abs(x - slotX(f.slot)) <= BOARD_CW / 2 && Math.abs(y - rowY(true, f.row)) <= BOARD_CW * 2 / 3) return f;
    return null;
  }

  private moveSelected(row: 0 | 1, slot: number) {
    const idx = this.g.players[this.me].board.findIndex((c) => c.uid === this.selMove);
    const c = this.g.players[this.me].board[idx];
    if (!c) return;
    if (c.movedTurn === this.g.turn) { this.setHint(L('Cette créature a déjà bougé ce tour-ci.', 'This creature already moved this turn.')); return; }
    if (!canMoveC(this.g, c)) { this.setHint(L('Cette créature dort (zzz) : elle ne peut pas changer de place.', 'This creature is asleep (zzz): it can’t change places.')); return; }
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
    // renvoi (ou rappel) : un souffle, l'icône de renvoi qui tourne, la carte s'envole — pas l'éclat ni le son du Renfort (c'est un malus)
    sfx('swing'); sfx('card', 0.12);
    fx(this, 'fx_nuage', v.x, v.y, BOARD_CW * 1.1, 0, false);
    if (!reducedMotion) {
      const ic = this.add.image(v.x, v.y, 'i_renvoi').setDepth(D.fly + 1).setAlpha(0);
      const sz = (BOARD_CW * 0.6) / ic.width;
      this.tweens.chain({ targets: ic, tweens: [
        { alpha: 1, scale: { from: 0, to: sz }, angle: { from: 90, to: 0 }, duration: ms(200), ease: 'Back.out' },
        { alpha: 0, angle: -180, scale: sz * 0.6, duration: ms(320), ease: 'Cubic.in' },
      ], onComplete: () => ic.destroy() });
    }
    await tween(this, { targets: v, x, y, scale: y === Y.hand ? HAND_CW / BOARD_CW : 0.5, angle: 0, alpha: 0.2, duration: ms(380), ease: 'Cubic.in' });
    v.destroy();
  }

  /** Cible valable sous le pointeur pendant la visée : créature ennemie en surbrillance, ou le Cœur (portrait / cœurs). */
  private aimTargetAt(x: number, y: number): { target: number | 'heart'; x: number; y: number; ally?: boolean } | null {
    const t = this.validTargets(), opp = (1 - this.me) as Side;
    let hit: { target: number | 'heart'; x: number; y: number; ally?: boolean } | null = null;
    for (const side of [opp, this.me]) this.g.players[side].board.forEach((c, idx) => {
      const v = this.creatures.get(c.uid);
      if (!hit && v && t.creatures.has(c.uid) && v.getBounds().contains(x, y)) hit = { target: idx, x: v.x, y: v.y, ally: side === this.me };
    });
    if (!hit && t.heart) {
      const b = this.bars[opp];
      if (b.power.getBounds().contains(x, y) || b.zone.getBounds().contains(x, y)) hit = { target: 'heart', x: b.heartIcon.x, y: b.heartIcon.y };   // on vise le Cœur, pas le portrait
    }
    return hit;
  }

  /** Désélection : la flèche affichée repart vers sa base en un éclair (rien si aucune flèche n'était visible). */
  private retractAim(): boolean {
    const src = this.aimSource(), end = this.aimEnd;
    if (!src || !end || (!LAND && !this.aimDrag)) return false;
    this.aimRetract = { sx: src.x, sy: src.y, fx: end.x, fy: end.y, t0: this.time.now };
    return true;
  }

  /** Clic dans le vide avec une flèche : une petite onomatopée de BD surgit là où on a cliqué. */
  private onomatopoeia(x: number, y: number) {
    const words = [L('Rien !', 'Nothing!'), L('Raté !', 'Missed!'), L('Aïe !', 'Ouch!'), L('Oups !', 'Oops!'), L('Pouf !', 'Poof!'), L('Dans le vent !', 'Whiff!')];
    const w = words[Math.floor(Math.random() * words.length)];
    x = Math.max(180, Math.min(W - 180, x)); y = Math.max(120, Math.min(H - 60, y));   // jamais coupée par le bord
    const t = text(this, x, y, w, 46, '#ffe08a').setDepth(D.fly + 6).setStroke('#24120a', 10).setAngle(Math.random() * 16 - 8).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, delay: 380, duration: 420, ease: 'Sine.in', onComplete: () => t.destroy() });
  }

  /** D'où part la flèche de visée : la créature qui attaque, le portrait (pouvoir), le sort choisi en main, ou la
   *  créature qui vient d'être posée et attend la cible de son effet. Rien si aucune cible n'est à choisir. */
  private aimSource(): { x: number; y: number } | null {
    if (this.selAtt !== null) { const v = this.creatures.get(this.selAtt); return v ? { x: v.x, y: v.y - 20 } : null; }
    if (this.aimPlace) return { x: this.aimPlace.ghost.x, y: this.aimPlace.ghost.y - 20 };
    if (this.selPower && heroOf(this.g.players[this.me]).power.target !== 'none') { const pw = this.bars[this.me].power; return { x: pw.x, y: pw.y }; }
    if (this.selHand) {
      const c = CARD_BY_ID[cid(this.selHand)], v = this.hand.get(this.selHand);
      if (((c.kind === 'spell' && c.target !== 'none') || c.kind === 'creature') && v && !v.meta.dragging) return { x: v.x, y: v.y - 40 };
    }
    return null;
  }

  /** Le pointeur est sur le plateau (une créature, une case, un portrait) sans cible valide : le coup n'y est pas possible. */
  private blockedAt(x: number, y: number): boolean {
    for (const v of this.creatures.values()) if (v.active && v.getBounds().contains(x, y)) return true;
    const hw = BOARD_CW / 2 + 6, hh = (BOARD_CW * 4 / 3) / 2 + 6;
    for (const mine of [true, false]) for (const row of [0, 1]) for (let sl = 0; sl < CONFIG.ROW_SIZE; sl++)
      if (Math.abs(x - slotX(sl)) < hw && Math.abs(y - rowY(mine, row)) < hh) return true;
    return this.bars.some((b) => b.power.getBounds().contains(x, y));
  }

  /** Pose d'une créature choisie en main : emplacement libre visé (la flèche s'y accroche). */
  private placeTargetAt(x: number, y: number): { x: number; y: number; place: true } | null {
    if (!this.selHand || this.aimPlace || CARD_BY_ID[cid(this.selHand)].kind !== 'creature') return null;
    const f = this.spotAt(x, y);
    return f ? { x: slotX(f.slot), y: rowY(true, f.row), place: true } : null;
  }

  /** Dessine la flèche de visée : une courbe de chevrons dorés qui défilent, rouge avec une mire quand elle vise une cible. */
  private drawAim() {
    const gx = this.aimGfx;
    if (!gx) return;
    gx.clear();
    this.noEntry?.setVisible(false);
    const was = this.aimEnd; this.aimEnd = null;
    // pose d'une créature choisie en main (ordinateur) : survoler une créature en place montre où elle sera poussée
    const hv = this.selHand ? this.hand.get(this.selHand) : undefined;
    const placing = LAND && !this.touchPtr && !this.busy && !this.aimPlace && this.g.active === this.me && this.g.winner === null && !!this.selHand && CARD_BY_ID[cid(this.selHand)].kind === 'creature' && !!hv && !hv.meta.dragging;
    if (placing) { this.previewPush(this.spotAt(this.aimPtr.x, this.aimPtr.y)); this.aimPushing = true; }
    else if (this.aimPushing) { this.aimPushing = false; if (!hv?.meta.dragging) this.previewPush(null); }
    const now = this.time.now;
    const live = this.busy || this.g.active !== this.me || this.g.winner !== null || ((!LAND || this.touchPtr) && !this.aimDrag) ? null : this.aimSource();
    let src = live, ex = this.aimPtr.x, ey = this.aimPtr.y, t: ReturnType<typeof this.aimTargetAt> | ReturnType<typeof this.placeTargetAt> = null;
    const r = this.aimRetract;
    if (r && (live || this.busy || now - r.t0 >= 90)) this.aimRetract = null;   // fini, ou une nouvelle visée commence
    else if (r) { const e = ((now - r.t0) / 90) ** 2; src = { x: r.sx, y: r.sy }; ex = r.fx + (r.sx - r.fx) * e; ey = r.fy + (r.sy - r.fy) * e; }
    if (!src) return;
    if (src === live) t = this.aimTargetAt(ex, ey) ?? this.placeTargetAt(ex, ey);
    // le bout de la flèche reste sous le pointeur (pas de saut vers la cible) ; la cible survolée a sa mire
    const key = t ? `${t.x},${t.y}` : '';
    const since = was && was.key === key ? was.since : now;
    // rien à faire ici (carte adverse sous une créature à poser, case pleine, cible non valide) : sens interdit
    if (!t && src === live && this.noEntry && this.blockedAt(ex, ey)) {
      this.noEntry.setPosition(ex + 34, ey - 34).setVisible(true);
    }
    if (key && src === live && was?.key !== key && !this.pushPreview) sfx('hover');   // la mire se pose sur une nouvelle cible : petit déclic (glissement si une créature se pousse)
    this.aimEnd = { x: ex, y: ey, t: now, key, since };
    const x0 = src.x, y0 = src.y;
    const dist = Math.hypot(ex - x0, ey - y0);
    if (dist < 60) return;
    // couleurs : face, tranche (dessous en relief), reflet — or neutre, rouge ennemi, vert allié, or pâle pour poser
    // attaque ou sort de poison : flèche vert acide (vert venin, plus jaune que le vert « allié ») dès qu'elle vise un ennemi
    const srcId = this.selAtt !== null ? this.g.players[this.me].board.find((c) => c.uid === this.selAtt)?.cardId : this.selHand && !this.aimPlace ? cid(this.selHand) : undefined;
    const venom = !!srcId && (['poison', 'crachat', 'fleche_poison'].includes(elemOf(srcId)) || CARD_BY_ID[srcId]?.keywords.includes('venin'));
    const pal = !t ? [0xffc23a, 0xa05a0a, 0xfff2b8] : 'place' in t ? [0xf6cf55, 0x94650e, 0xfff6d0] : t.ally ? [0x5ad66e, 0x1e7434, 0xd4ffd9]
      : venom ? [0xa8e82a, 0x3f6a0c, 0xf0ffc0] : [0xff5038, 0x8c1a0e, 0xffc6b8];
    const [col, side, light] = pal, ink = 0x24120a;
    const mx = (x0 + ex) / 2, my = (y0 + ey) / 2 - Math.min(140, dist * 0.22);
    const at = (k: number) => ({ x: (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * ex, y: (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * ey });
    const dir = (k: number) => { const a = at(Math.max(0, k - 0.01)), b = at(Math.min(1, k + 0.01)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
    // une forme (points en repère local : u le long de la flèche, v en travers) posée en k, taille s, décalée de (ox, oy)
    const shape = (pts: number[][], k: number, s: number, sc: number, ox: number, oy: number, c: number, a = 1) => {
      const p = at(k), d = dir(k);
      gx.fillStyle(c, a);
      gx.fillPoints(pts.map(([u, v]) => new Phaser.Math.Vector2(p.x + ox + (d.x * u - d.y * v) * s * sc, p.y + oy + (d.y * u + d.x * v) * s * sc)), true);
    };
    // relief en aplats : contour sombre, tranche décalée vers le bas, face, reflet clair sur la moitié haute
    const solid = (pts: number[][], hi: number[][], k: number, s: number) => {
      const depth = s * 0.22;
      shape(pts, k, s, 1.16, 0, depth, ink, 0.9);
      shape(pts, k, s, 1.16, 0, 0, ink, 0.9);
      shape(pts, k, s, 1, 0, depth, side);
      shape(pts, k, s, 1, 0, 0, col);
      shape(hi, k, s, 1, 0, 0, light, 0.85);
    };
    const HEAD = [[1, 0], [-0.5, -1], [-0.22, 0], [-0.5, 1]];
    const HEAD_HI = [[0.8, -0.08], [-0.34, -0.82], [-0.17, -0.08]];
    // corps : un seul ruban qui s'étire de la source à la pointe (fin au départ, large au bout), en relief comme la pointe
    const headK = 1 - 50 / dist, N = 28;
    const band = (w0: number, w1: number, ox: number, oy: number, c: number, a: number, off = 0) => {
      const L: Phaser.Math.Vector2[] = [], R: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= N; i++) {
        const k = (i / N) * headK, p = at(k), d = dir(k), n = { x: -d.y, y: d.x }, w = w0 + (w1 - w0) * (i / N);
        const up = n.y <= 0 ? 1 : -1;   // côté « haut » de l'écran, pour le reflet
        const a1 = off ? off * up * w : w / 2, a2 = off ? (off - 0.22) * up * w : -w / 2;
        L.push(new Phaser.Math.Vector2(p.x + ox + n.x * a1, p.y + oy + n.y * a1));
        R.push(new Phaser.Math.Vector2(p.x + ox + n.x * a2, p.y + oy + n.y * a2));
      }
      gx.fillStyle(c, a);
      gx.fillPoints([...L, ...R.reverse()], true);
    };
    const W0 = 14, W1 = 38, depth = 7;
    // base : un disque en relief d'où part la flèche (pas de pointe fine qui flotte sur la carte)
    const b0 = at(0), BR = 22;
    gx.fillStyle(ink, 0.9); gx.fillCircle(b0.x, b0.y + depth, BR + 5); gx.fillCircle(b0.x, b0.y, BR + 5);
    gx.fillStyle(side, 1); gx.fillCircle(b0.x, b0.y + depth, BR);
    band(W0 + 9, W1 + 10, 0, depth, ink, 0.9);
    band(W0 + 9, W1 + 10, 0, 0, ink, 0.9);
    band(W0, W1, 0, depth, side, 1);
    band(W0, W1, 0, 0, col, 1);
    band(W0, W1, 0, 0, light, 0.7, 0.36);   // reflet le long du bord haut
    gx.fillStyle(col, 1); gx.fillCircle(b0.x, b0.y, BR);
    gx.fillStyle(light, 0.8); gx.fillCircle(b0.x - BR * 0.25, b0.y - BR * 0.3, BR * 0.45);
    gx.fillStyle(side, 1); gx.fillCircle(b0.x, b0.y + 2, BR * 0.32);
    // quelques segments marqués, toujours en même nombre : ils s'allongent quand la flèche s'étire
    gx.lineStyle(3, side, 0.75);
    for (let i = 1; i <= 4; i++) {
      const k = (i / 5) * headK, p = at(k), d = dir(k), n = { x: -d.y, y: d.x }, w = (W0 + (W1 - W0) * (i / 5)) / 2;
      gx.lineBetween(p.x + n.x * w, p.y + n.y * w, p.x - n.x * w, p.y - n.y * w);
    }
    solid(HEAD, HEAD_HI, headK, 58);
    if (t) {   // mire sur la cible
      const grow = 1 - (1 - Math.min(1, (now - since) / 180)) ** 3;   // la mire se referme sur la cible
      const pulse = (1 + 0.5 * (1 - grow)) * (1 + 0.06 * Math.sin(now / 90));
      gx.lineStyle(12, ink, 0.85 * grow); gx.strokeCircle(t.x, t.y + 4, 62 * pulse);
      gx.lineStyle(8, side, grow); gx.strokeCircle(t.x, t.y + 4, 62 * pulse);
      gx.lineStyle(8, col, grow); gx.strokeCircle(t.x, t.y, 62 * pulse);
      gx.lineStyle(3, light, 0.9 * grow); gx.strokeCircle(t.x, t.y - 2, 60 * pulse);
    }
  }

  private attack(target: number | 'heart') {
    this.aimDrag = false; this.aimGfx?.clear();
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
    // nouveau tour : un séparateur, avant ce qui arrive en début de tour (pioche, poison…)
    if (action.type === 'endTurn' && g.winner === null) this.log.push(`§${L('Tour', 'Turn')} ${Math.floor(g.turn / 2) + 1} · ${g.active === this.me ? L('à toi', 'you') : L('adversaire', 'opponent')}`);
    this.log.push(...lines);
    if (!this.online) this.persist();
    this.selHand = null;
    this.selAtt = null;
    this.selMove = null;
    this.selPower = false;
    return lines.join(' · ');
  }

  /** Adversaire de vrai niveau pour les quêtes hardcore : en ligne, partie rapide, héros difficiles de la campagne (pas les défis). */
  /** Combat de boss (musique à part) : boss de campagne, boss final d'une histoire de faction, ou défi. */
  private bossFight() { const c = this.start.campaign; return !!this.start.challenge || (!!c && (isBossId(c) || storyChapter(c)?.heart !== undefined)); }
  private hardFoe() { return !this.start.challenge && (!this.start.campaign || (foeOf(this.start.campaign)?.level ?? 0) >= 2); }

  /** Joue un coup (animations comprises) et compte la progression des quêtes du jour. */
  private async perform(action: Action, isBot: boolean, dragged = false) {
    const g = this.g, side = g.active, foe = g.players[1 - this.me];
    const heart0 = foe.heart, uids0 = new Set(foe.board.map((c) => c.uid));
    const mine = side === this.me && !this.tuto;
    const kind = mine && action.type === 'play' ? CARD_BY_ID[g.players[side].hand[action.handIdx]]?.kind : undefined;
    await this.performRaw(action, isBot, dragged);
    if (this.tuto || this.game0() !== g) return;
    setHardOk(this.hardFoe());
    const done: Quest[] = [];
    if (kind === 'creature') done.push(...bump('creatures'));
    if (kind === 'spell') done.push(...bump('spells'));
    if (mine && action.type === 'power') done.push(...bump('power'));
    done.push(...bump('heart', Math.max(0, heart0 - foe.heart)));
    done.push(...bump('kills', [...uids0].filter((u) => !foe.board.some((c) => c.uid === u)).length));
    this.questToasts(done);
  }

  /** Bandeau « Haut fait » : médaille du palier gagné, nom du badge (après ceux des quêtes). */
  private badgeToasts(list: { badge: Badge; tier: number }[], delay = 0) {
    const TIER = [L('', ''), L('bronze', 'bronze'), L('argent', 'silver'), L('or', 'gold')];
    list.slice(0, 4).forEach(({ badge, tier }, i) => this.time.delayedCall(delay + i * 2000, () => {
      if (!this.scene.isActive()) return;
      const med = medalOf(badge, tier), single = badge.steps.length === 1;
      const label = single ? L(`Haut fait : ${badge.name}`, `Achievement: ${badge.name}`) : L(`Haut fait : ${badge.name} (${TIER[tier]})`, `Achievement: ${badge.name} (${TIER[tier]})`);
      const t = this.add.text(0, 0, label, { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#f3ead8' }).setOrigin(0, 0.5);
      fit(t, W - 320, 44, 30, 16); t.setWordWrapWidth(null as unknown as number);
      const D = 84, bw = t.width + D + 70, bh = 92, gr = this.add.graphics();
      gr.fillStyle(0x1d1530, 0.96).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 26).lineStyle(4, 0xf0c24b, 1).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 26);
      const mx = -bw / 2 + 20 + D / 2;
      const parts: Phaser.GameObjects.GameObject[] = [gr];
      if (this.textures.exists(med)) parts.push(this.add.image(mx, 0, med).setDisplaySize(D, D));
      if (this.textures.exists(`bd_${badge.id}`)) parts.push(this.add.image(mx, 0, `bd_${badge.id}`).setDisplaySize(D * 0.6, D * 0.6));
      t.setX(mx + D / 2 + 18); parts.push(t);
      const y = LAND ? 160 : Y.top + 130;
      const c = this.add.container(W / 2, y - 40, parts).setDepth(1600).setAlpha(0);
      sfx('medaille');
      this.tweens.add({ targets: c, y, alpha: 1, duration: 300, ease: 'Back.out' });
      this.tweens.add({ targets: c, alpha: 0, y: y - 30, delay: 3000, duration: 300, onComplete: () => c.destroy() });
    }));
  }

  /** Petit bandeau « Quête accomplie » en haut de l'écran. */
  private questToasts(list: Quest[], delay = 0) {
    list.forEach((q, i) => this.time.delayedCall(delay + i * 1600, () => {
      if (!this.scene.isActive()) return;
      const t = this.add.text(0, 0, L(`Quête accomplie : ${questText(q)}  ·  +${q.gems}`, `Quest complete: ${questText(q)}  ·  +${q.gems}`), { fontFamily: FONT_BODY, fontStyle: '900', fontSize: '30px', color: '#2a1a04' }).setOrigin(0.5);
      fit(t, W - 260, 44, 30, 16); t.setWordWrapWidth(null as unknown as number);
      const gem = this.add.image(t.width / 2 + 30, 0, 'gemme_verte').setDisplaySize(40, 41);
      t.setX(-22);
      gem.setX(t.width / 2 + 8);
      const bw = t.width + 100, bh = 70, gr = this.add.graphics();
      gr.fillStyle(0xf0c24b, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22).lineStyle(4, 0x6b4708, 1).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
      const y = LAND ? 150 : Y.top + 120;
      const c = this.add.container(W / 2, y - 40, [gr, t, gem]).setDepth(1600).setAlpha(0);
      sfx('chime');
      this.tweens.add({ targets: c, y, alpha: 1, duration: 260, ease: 'Back.out' });
      this.tweens.add({ targets: c, alpha: 0, y: y - 30, delay: 2600, duration: 300, onComplete: () => c.destroy() });
    }));
  }

  private async performRaw(action: Action, isBot: boolean, dragged = false) {
    const g = this.g;
    if (action.type === 'play') { await this.performPlay(action, isBot, dragged); return; }
    if (action.type === 'discard') { await this.performDiscard(action.handIdx); return; }
    if (action.type === 'power') { await this.performPower(action.idx, isBot); return; }
    if (action.type === 'attack') {
      const side = g.active;
      const attacker = g.players[side].board[action.attacker];
      const av = attacker ? this.creatures.get(attacker.uid) : undefined;
      const el: Elem = attacker ? elemOf(attacker.cardId) : 'physique';
      // l'éclat du type est montré à l'impact : pas d'entaille en plus sur la cible (la riposte garde la sienne)
      this.hitFx = '';
      // riposte : l'attaquant reçoit le coup de l'arme du défenseur (épée, crocs, hache…), la cible a déjà son éclat
      if (attacker && action.target !== 'heart') { const d = g.players[1 - side].board[action.target]; if (d) this.hitFxFor.set(attacker.uid, meleeFx(d.cardId, BARE_HANDS.has(d.cardId) ? 'poing' : attacker.armor ? 'armure' : 'normal')); }
      // Cœur visé : l'icône du Cœur (jamais le portrait du héros)
      const foeHeart = this.bars[(1 - side) as Side].heartIcon;
      let tx = foeHeart.x, ty = foeHeart.y;
      if (action.target !== 'heart') { const tv = this.creatures.get(g.players[1 - side].board[action.target].uid); if (tv) { tx = tv.x; ty = tv.y; } }
      const pp = piercePath(g, side, action.attacker, action.target);   // Perforant : trajet de l'excédent, avant le coup
      if (av && !reducedMotion && attacker && isRanged(attacker)) {
        // tir : la créature recule d'un pas, son projectile (flèche, boule de feu, éclat de glace…) part, la cible est
        // touchée — pas de riposte
        const ox = av.x, oy = av.y;
        await tween(this, { targets: av, y: oy + (ty > oy ? -14 : 14), scale: 1.06, duration: 110, ease: 'Sine.out' });
        void tween(this, { targets: av, y: oy, scale: 1, duration: 200, ease: 'Back.out' });
        await shoot(this, el === 'physique' ? 'fleche' : el, ox, oy, tx, ty, BOARD_CW, 0, action.target === 'heart' ? 'coeur' : victimOf(g.players[1 - side].board[action.target].cardId));
        if (action.target === 'heart') sfx('heart');
        await this.pierceFx(pp, side, tx, ty);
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
        // coup de la créature : entaille, flammes, givre, poison… selon son type ; un coup de poing pour qui se bat à mains nues
        // lame contre une créature sans armure : la chair transpercée ; contre une Armure : le coup sur le métal
        const tc = action.target !== 'heart' ? g.players[1 - side].board[action.target] : undefined;
        const soft = !!tc && !tc.armor;
        // coup qui tue (sans Armure) : le bruit d'une attaque sanglante
        const fatal = soft && !!attacker && statsOf(g, side, attacker).atk >= statsOf(g, (1 - side) as Side, tc!).hp - tc!.damage;
        const fists = el === 'physique' && !!attacker && BARE_HANDS.has(attacker.cardId);
        // image du coup selon l'arme (épée, hache, masse, lance, crocs, griffes de bête, poing) et son issue
        const look = el === 'physique' && attacker ? meleeFx(attacker.cardId, fists ? 'poing' : fatal ? 'fatal' : tc && !soft ? 'armure' : 'normal') : undefined;
        impact(this, el, tx, ty, BOARD_CW, undefined, fists || (el === 'physique' && action.target === 'heart') ? 'poing' : el === 'physique' ? (fatal ? 'coup_sanglant' : soft ? 'chair' : tc ? 'coup_armure' : undefined) : el === 'sacre' ? 'hit' : undefined, look);
        if (fists && attacker) fist(this, fistFx(attacker.cardId), tx, ty, BOARD_CW);
        // coup porté au Cœur : le bruit d'un coup de poing (le verre du Cœur qui se fêle suit, quand le compteur baisse) ;
        // (au corps à corps, le poing est le son d'impact ci-dessus ; un coup de feu, de givre… y ajoute le poing, décalé de
        // 0,03 s pour passer le filtre « un seul impact à la fois ») ; le coup qui brise le Cœur : poing et cassure mêlés
        const breaks = action.target === 'heart' && g.players[1 - side].heart <= 1;   // une attaque retire toujours 1 PV au Cœur
        if (action.target === 'heart') { if (el !== 'physique') sfx('poing', 0.03); if (breaks) sfx('heart', 0.06); }
        await this.pierceFx(pp, side, tx, ty);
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
      // (état intermédiaire, rejoué à part : le moteur est déterministe), la ronde des astres, l'animation plein écran puis sa carte ; ensuite seulement ses effets (flèches, pioche, soin…) arrivent sur le plateau.
      const id = currentEvent(g)!;
      pre.events = [];
      setLogger(null);
      applyAction(pre, action);
      this.gReal = g;
      this.g = pre;
      try {
        await this.refresh();
        while (Date.now() < this.cycleUntil && this.scene.isActive()) await wait(this, 100);   // après la lune / le soleil, bien visible
        // l'effet plein écran et, en même temps, son nom sur un ruban de parchemin (sans la carte) ; le ruban file
        // ensuite vers la pastille de l'événement (qui rouvre la carte au toucher)
        sfx(`evt_${id}`);
        const title = this.eventTitle(id);
        await Promise.all([this.eventFx(id), wait(this, ms(2200))]);
        await title();
      } finally { this.g = g; this.gReal = null; }
      this.hitFx = id === 'e_pluie_fleches' && this.textures.exists('fx_impact') ? 'fx_impact' : 'fx_epee';
      done = this.refresh();
      this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 900);
    } else done = this.refresh();
    if (newRound) await done;   // l'événement a fini d'agir sur les cartes : alors seulement, la suite
    if (action.type === 'endTurn' && g.winner === null) {
      const day = isDay(g);
      const left = CONFIG.MAX_TURNS_EACH ? CONFIG.MAX_TURNS_EACH - Math.floor(g.turn / 2) : 99;   // tours restants (celui-ci compris)
      const warn = left <= 2 ? (left === 1 ? L(' · Dernier tour !', ' · Last turn!') : L(' · Avant-dernier tour', ' · Second-to-last turn')) : '';
      const turnOf = g.active, g0 = g;
      // le bandeau du tour attend la fin de la bascule Jour / Nuit (lancée par le rafraîchissement) : une chose à la fois
      void (async () => {
        await wait(this, 60);
        while (Date.now() < this.cycleUntil && this.scene.isActive()) await wait(this, 100);
        if (!this.scene.isActive() || this.game0() !== g0 || g0.winner !== null || g0.active !== turnOf) return;
        banner(this, `${day ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${turnOf === this.me ? L('À toi de jouer !', 'Your turn!') : L("Tour de l'adversaire", 'Opponent’s turn')}${warn}`, day ? 'i_jour' : 'i_nuit');
        if (wasDay !== null && wasDay !== day) sparks(this, W / 2, H * 0.42, day ? 0xffd070 : 0x9fb0ff, 30, 700);
      })();
    }
    await done;
  }

  /** Perforant : un trait de lumière part de la cible, traverse jusqu'à la créature de 2e ligne derrière elle, puis jusqu'au
   *  Cœur s'il reste de l'excédent ; s'il est arrêté (PV ou Armure de la créature de derrière), il s'éteint sur elle. */
  private async pierceFx(pp: ReturnType<typeof piercePath>, side: Side, tx: number, ty: number) {
    if (!pp || reducedMotion) return;
    const pts = [{ x: tx, y: ty }];
    if (pp.back) { const bv = this.creatures.get(pp.back.uid); if (bv) pts.push({ x: bv.x, y: bv.y }); }
    if (pp.heart) { const hi = this.bars[(1 - side) as Side].heartIcon; pts.push({ x: hi.x, y: hi.y }); }
    if (pts.length < 2) return;
    const col = 0xff7a40;
    const gfx = this.add.graphics().setDepth(D.fly + 2).setBlendMode('ADD');
    const head = this.add.image(tx, ty, 'spark').setTint(col).setBlendMode('ADD').setDisplaySize(70, 70).setDepth(D.fly + 3);
    const icon = this.textures.exists('i_perforant') ? this.add.image(tx, ty - 10, 'i_perforant').setDisplaySize(64, 64).setDepth(D.fly + 4) : null;
    const draw = (upto: number, x: number, y: number) => {
      gfx.clear();
      for (const [w, c, al] of [[16, col, 0.3], [5, 0xffe6c0, 0.95]] as const) {
        gfx.lineStyle(w, c, al); gfx.beginPath(); gfx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k <= upto; k++) gfx.lineTo(pts[k].x, pts[k].y);
        gfx.lineTo(x, y); gfx.strokePath();
      }
    };
    sfx('arrow');
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], p = { t: 0 };
      await tween(this, { targets: p, t: 1, duration: 190, ease: 'Sine.in', onUpdate: () => {
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        head.setPosition(x, y); draw(i - 1, x, y);
      } });
      const last = i === pts.length - 1;
      sparks(this, b.x, b.y, last && !pp.heart ? 0xb0b0b0 : col, last && !pp.heart ? 10 : 14);
      if (last && pp.heart) { sfx('heart'); shake(this, 0.003); } else sfx('hit');
    }
    head.destroy();
    if (icon) void tween(this, { targets: icon, y: icon.y - 40, alpha: 0, duration: 500, ease: 'Sine.out' }).then(() => icon.destroy());
    void tween(this, { targets: gfx, alpha: 0, duration: 350, delay: 120 }).then(() => gfx.destroy());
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
    // son de départ (le trajet et l'impact ont les leurs) : cri de guerre pour la rage, incantation pour le soutien et le poison
    const start = { rage: 'cri', bless: 'sacre_lancer', curse: 'nature_lancer' }[pw.fx as string];
    if (start) sfx(start);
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
        fx(this, 'fx_poussiere', nv.x, nv.y + nv.cardH * 0.3, BOARD_CW * 1.6, 0, false); sfx('pose');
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
    else { fx(this, 'fx_poison', tv.x, tv.y, BOARD_CW * 1.5); sparks(this, tv.x, tv.y, COL[0], 22, 380); }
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
  /** Le Cœur de cristal tombe à 0 : il éclate (projectiles.heartShatter), il ne reste que le cadre vide. */
  private heartBreak(h: Phaser.GameObjects.Image, hx: number, hy: number, d: number) {
    const size = h.displayWidth * (h.parentContainer?.scale ?? 1), hs = h.displayWidth;
    h.setAlpha(0);
    floatNum(this, hx, hy - 70, d);
    heartShatter(this, hx, hy, size, () => {
      h.setTexture('coeur_vide').setDisplaySize(hs, hs).clearTint();
      this.tweens.add({ targets: h, alpha: 1, duration: ms(300), delay: ms(150) });
    });
  }

  /** Émoji de rage qui jaillit au-dessus de la créature, tremble de colère puis s'efface. */
  private rageEmoji(x: number, y: number, size: number) {
    if (!this.textures.exists('fx_rage')) return;
    const e = this.add.image(x, y + size * 0.3, 'fx_rage').setDepth(940).setAlpha(0);
    const k = size / Math.max(e.width, e.height);
    e.setScale(k * 0.2);
    this.tweens.chain({ targets: e, tweens: [
      { scale: k * 1.15, alpha: 1, y, duration: ms(220), ease: 'Back.out' },
      { angle: { from: -9, to: 9 }, duration: ms(60), yoyo: true, repeat: 4 },
      { scale: k * 0.9, alpha: 0, y: y - size * 0.35, angle: 0, duration: ms(380), delay: ms(250), ease: 'Sine.in' },
    ], onComplete: () => e.destroy() });
  }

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
    this.rageEmoji(v.x, v.y - v.cardH * 0.1, BOARD_CW * 0.62);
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
    // gloutons, buveurs et piliers de taverne : un rot sonore en arrivant
    if (/glouton|goute_tonneau|taverne|tavernier|taverniere|videur|goinfre|banquet|gamelle|biere|festin|soupe/.test(id)) sfx('rot', 0.7);
    // poules (la Poule guerrière du Fermier) : caquètement
    if (card.kind === 'creature' && (/poule/.test(id) || card.onPlay.some((e) => 'id' in e && /poule/.test(String(e.id))))) sfx('poule', 0.45);
    // bêtes : leur cri à l'entrée en jeu (chien, chat, hibou, cheval…)
    else if (animalCry(id)) sfx(animalCry(id)!, 0.3);
    if (card.kind === 'creature') {
          // cri de guerre grave : seulement les gros bras (guerriers costauds des peuples guerriers) ; petit cri pour les fées à effet
          const NOT_WARRIOR = ['bete', 'golem', 'esprit', 'fantome', 'sirene', 'perroquet', 'navire', 'objet', 'clerc', 'archer', 'gobelin', 'paysan', 'cuisinier'];
          const tough = ['humains', 'orcs', 'nains', 'pirates'].includes(card.faction) && card.atk + card.hp >= 8 && !card.tags.some((t) => NOT_WARRIOR.includes(t));
          if (tough) sfx('cri', 0.12);
          else if (card.faction === 'fees' && card.onPlay.length) sfx('cri_petit', 0.12);
        }   // créature à effet d'entrée : son cri de guerre (petit cri aigu chez les fées)
    if (!(dragged && card.kind === 'creature')) {
      await tween(this, { targets: v, ...show, angle: 0, scale: SHOW_CW / HAND_CW, duration: ms(320), ease: 'Cubic.out' });
      if (!mine) { await v.flip(false); await wait(this, 600); } else await wait(this, 140);
    }
    // effets visibles d'un sort : positions prises avant l'action (les cibles peuvent mourir)
    const allFx = this.effectSpots(side, card, action.target?.idx);
    // attaques (dégâts, poison, Cœur) : un projectile du type de la carte part d'elle vers chaque cible, AVANT que les
    // dégâts ne s'affichent ; le reste (soin, renfort, armure…) s'affiche comme avant
    const hits = allFx.filter((f) => f[3]), spellFx = allFx.filter((f) => !f[3]);
    if (hits.length && !reducedMotion) {
      const el = elemOf(id);
      let from = { x: v.x, y: v.y };
      if (card.kind === 'creature' && action.slot !== undefined) {
        // la créature se pose d'abord à sa place, puis tire en arrivant
        const px = slotX(action.slot), py = rowY(mine, action.row ?? 0);
        await tween(this, { targets: v, x: px, y: py, angle: 0, scale: BOARD_CW / HAND_CW, duration: ms(260), ease: 'Cubic.in' });
        fx(this, 'fx_poussiere', px, py + BOARD_CW * 0.4, BOARD_CW * 1.5, 0, false); sfx('pose');
        from = { x: px, y: py };
        await tween(this, { targets: v, y: py + (hits[0][2] > py ? -14 : 14), scale: (BOARD_CW / HAND_CW) * 1.06, duration: 110, ease: 'Sine.out' });
        void tween(this, { targets: v, y: py, scale: BOARD_CW / HAND_CW, duration: 200, ease: 'Back.out' });
      }
      const foeF = heroOf(g.players[1 - side]).faction, hv = this.bars[(1 - side) as Side].heartIcon;
      const victim = (x: number, y: number): Victim => x === hv.x && y === hv.y ? 'coeur' : MONSTRES.has(foeF) ? 'monstre' : 'humain';
      const ranged = card.tags.some((t) => RANGED_TAGS.includes(t));
      if (card.kind === 'creature' && action.slot !== undefined && !ranged) {
        // créature de mêlée : son attaque d'arrivée reprend son attaque normale (élan vers chaque cible, coup, même son)
        const ox = from.x, oy = from.y;
        v.setDepth(D.fly);
        for (const [, x, y] of hits) {
          sfx('swing');
          await tween(this, { targets: v, x: ox + (x - ox) * 0.25, y: oy + (y - oy) * 0.25 - 20, angle: -6, scale: (BOARD_CW / HAND_CW) * 1.12, duration: 130, ease: 'Sine.out' });
          await tween(this, { targets: v, x: ox + (x - ox) * 0.72, y: oy + (y - oy) * 0.72, angle: 4, duration: 110, ease: 'Cubic.in' });
          impact(this, el, x, y, BOARD_CW, undefined, el === 'physique' && BARE_HANDS.has(id) ? 'poing' : el === 'sacre' ? 'hit' : undefined, el === 'physique' ? meleeFx(id, BARE_HANDS.has(id) ? 'poing' : 'normal') : undefined);
          if (el === 'physique' && BARE_HANDS.has(id)) fist(this, fistFx(id), x, y, BOARD_CW);
          await tween(this, { targets: v, x: ox, y: oy, angle: 0, scale: BOARD_CW / HAND_CW, duration: 220, ease: 'Back.out' });
        }
      } else {
        // tireur ou sort : le même projectile que son attaque normale (un tireur « physique » tire une flèche)
        const shot: Elem = card.kind === 'creature' && ranged && el === 'physique' ? 'fleche' : el;
        await Promise.all(hits.map(([, x, y], i) => shoot(this, shot, from.x, from.y, x, y, BOARD_CW, i * 90, victim(x, y))));
      }
      this.hitFx = '';   // l'impact est déjà montré
    }
    if (card.kind === 'creature') this.pendingUid = g.nextUid;
    const graveBefore = (g.players[side].grave ?? []).filter((x) => x === id).length;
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
        fx(this, 'fx_poussiere', dest.x, dest.y + dest.cardH * 0.3, BOARD_CW * 1.5, 0, false); sfx('pose');   // la carte frappe le plateau : paf !
        sparks(this, dest.x, dest.y + dest.cardH * 0.4, 0xd8c8a0, 14, 300);
        shake(this, 0.003);
        for (const [k, x, y] of spellFx.filter(([k]) => k !== 'fx_renfort')) fx(this, k, x, y, BOARD_CW * 1.3, 100);
        void this.refresh();
      } else {
        // pas sur le plateau : renvoyée en main (la carte y retourne), ou morte dès son arrivée (effet adverse, malus
        // de nuit qui la met à 0 PV…) : on la voit alors mourir et partir sur le tas de défausse, au lieu de s'évaporer
        const uid = this.pendingUid;
        this.pendingUid = -1;
        if (g.bounced?.includes(uid)) { v.destroy(); void this.refresh(); }
        else if ((g.players[side].grave ?? []).filter((x) => x === id).length > graveBefore) { v.meta.flying = 0; await this.dies(v, side); void this.refresh(); }
        else { v.destroy(); void this.refresh(); }
      }
      await done;
    } else {
      const done = this.refresh();
      for (const [k, x, y] of spellFx) { fx(this, k, x, y, BOARD_CW * 1.45); sparks(this, x, y, k === 'fx_soin' ? 0x80ff90 : k === 'fx_poison' ? 0x90ff50 : 0xffd070, 12, 320); }
      await wait(this, 520);
      await Promise.all([done, this.toDiscard(side, v)]);
    }
  }

  /** Où montrer les effets d'une carte (sort ou effet d'entrée). */
  private effectSpots(side: Side, card: Card, targetIdx?: number): [string, number, number, boolean][] {
    const g = this.g, foe = (1 - side) as Side, out: [string, number, number, boolean][] = [];
    const at = (s: Side, i: number) => { const c = g.players[s].board[i]; const v = c && this.creatures.get(c.uid); return v ? [v.x, v.y] as const : null; };
    const all = (s: Side) => g.players[s].board.map((_, i) => at(s, i)).filter(Boolean) as (readonly [number, number])[];
    const heart = (s: Side) => [this.bars[s].heartIcon.x, this.bars[s].heartIcon.y] as const;   // le Cœur (jamais le portrait)
    const tgt = targetIdx !== undefined ? at(card.kind === 'creature' || card.target === 'enemy' ? foe : side, targetIdx) : null;
    const ATK = ['fx_entaille', 'fx_poison', 'fx_explosion'];   // effets offensifs : montrés par un projectile
    const push = (k: string, p: readonly [number, number] | null, atk = ATK.includes(k)) => { if (p) out.push([k, p[0], p[1], atk]); };
    for (const e of card.onPlay) {
      switch (e.t) {
        case 'hitTarget': case 'hitEnemy': push('fx_entaille', tgt); break;
        case 'poisonEnemy': push('fx_poison', tgt); break;
        case 'killTargetIfHpLE': push(card.faction === 'humains' || card.faction === 'elfes' ? 'fx_lumiere' : 'fx_poison', tgt, true); break;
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
      fx(this, poisoned ? 'fx_poison' : 'fx_impact', v.x, v.y, BOARD_CW * 1.2, 0, false);
      // cri de mort : une bête pousse son cri (poule, chien, chat…), un humain crie, sinon 3 prises au hasard
      sfx(animalCry(v.card.id) ?? (['humains', 'pirates'].includes(v.card.faction) ? 'mort_humain' : 'death'));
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
    const y = (side === this.me ? Y.meBar : Y.oppBar) + pileDY(side === this.me);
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
      const y = (side === this.me ? Y.meBar : Y.oppBar) + pileDY(side === this.me);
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
  private graveKey() { return this.g.players.map((p) => (p.grave ?? []).join(',')).join('|') + `#${this.g.players[this.me].deck.length}`; }

  private refreshGrave() {
    const ui = this.graveUi;
    if (ui && ui.key !== this.graveKey()) this.openGrave(ui.side, ui.m.getScroll(), ui.deck);
  }

  /** Ferme la fenêtre de la défausse / pioche ; `instant` : sans animation (elle est aussitôt reconstruite). */
  private closeGrave(instant = false) {
    const ui = this.graveUi;
    if (!ui) return;
    this.graveUi = null;
    ui.zoom?.();
    ui.off();
    ui.m.close(instant);
  }

  /** Défausse (ou pioche) : la fenêtre commune (ui.modal) — ruban de titre, bascule Moi / Adversaire, grille de cartes
   *  qui défile (découpée net, barre de défilement, glisser, molette), toucher une carte l'agrandit. */
  private openGrave(side: Side, scroll = 0, deck = false) {
    if (!this.g) return;
    const reopen = !!this.graveUi;
    this.closeGrave(true);
    if (!reopen) sfx('draw');
    const g = this.g;
    const D0 = 1100;
    const PW = LAND ? Math.min(W - 160, 1560) : W - 40, PH = LAND ? H - 70 : Math.min(H - 220, 2000);
    const cx = W / 2, cy = LAND ? H / 2 + 20 : H / 2 + 30;   // le ruban dépasse du bord haut : un peu de place au-dessus
    const nDeck = g.players[this.me].deck.length;
    const m = modal(this, {
      w: PW, h: PH - (LAND ? 40 : 20), cx, cy, depth: D0, veilAlpha: 0.78, scroll: true, scrollStart: scroll, animate: !reopen,
      title: deck ? L('Ta pioche', 'Your deck') : L('Défausse', 'Discard pile'),
      // pioche : seulement la sienne (celle de l'adversaire reste secrète), triée par coût : l'ordre de pioche ne se voit pas
      subtitle: deck ? (nDeck > 1 ? L(`${nDeck} cartes restantes · ordre secret`, `${nDeck} cards left · order hidden`) : nDeck === 1 ? L('1 carte restante', '1 card left') : L('Plus aucune carte', 'No cards left')) : undefined,
      headerH: deck ? 0 : 120,
      footer: deck ? L('Touche une carte pour l’agrandir · triées par coût', 'Tap a card to enlarge it · sorted by cost') : L('Touche une carte pour l’agrandir · la plus récente d’abord', 'Tap a card to enlarge it · most recent first'),
      escape: () => { if (this.graveUi?.zoom) { closeZoom(); return true; } return false; },
      onClose: () => { if (this.graveUi?.m === m) { this.graveUi.zoom?.(); this.graveUi.off(); this.graveUi = null; } },
    });
    // bascule Moi / Adversaire (le camp affiché est le bouton doré)
    if (!deck) {
      const tw = Math.min(400, (PW - 120) / 2), ty = m.headY + 56;
      for (const [i, s] of [[0, this.me], [1, (1 - this.me) as Side]] as const) {
        const n = (g.players[s].grave ?? []).length;
        const lbl = s === this.me ? L(`Moi · ${n}`, `You · ${n}`) : L(`Adversaire · ${n}`, `Opponent · ${n}`);
        m.track(button(this, cx + (i === 0 ? -1 : 1) * (tw / 2 + 12), ty, tw, lbl, () => { if (s !== side) { sfx('card'); this.time.delayedCall(0, () => this.openGrave(s)); } }, s === side, 92).setDepth(D0 + 4));
      }
    }
    // grille
    const ids = deck
      ? g.players[this.me].deck.filter((id) => CARD_BY_ID[id]).slice().sort((a, b) => costOf(g, a) - costOf(g, b) || CARD_BY_ID[a].name.localeCompare(CARD_BY_ID[b].name))
      : (g.players[side].grave ?? []).filter((id) => CARD_BY_ID[id]).slice().reverse();
    const view = m.body;
    const gap = LAND ? 30 : 28, cw = LAND ? 210 : Math.min(290, (view.w - 30 - gap * 2) / 3);   // marge : badges qui débordent
    const ch = cw * RATIO;
    const cols = Math.max(1, Math.floor((view.w + gap) / (cw + gap)));
    const stepX = cw + gap, stepY = ch + gap + 8;
    const rows = Math.ceil(ids.length / cols);
    ids.forEach((id, i) => {
      const col = i % cols, row = Math.floor(i / cols), inRow = Math.min(cols, ids.length - row * cols);
      const px = view.x + view.w / 2 + (col - (inRow - 1) / 2) * stepX, py = view.y + m.pad + ch / 2 + row * stepY;
      const v = new CardView(this, id, cw, { still: true }).setPosition(px, py).setInteractive({ useHandCursor: true });
      v.on('pointerover', () => this.tweens.add({ targets: v, scale: 1.05, duration: 100 }));
      v.on('pointerout', () => this.tweens.add({ targets: v, scale: 1, duration: 100 }));
      v.on('pointerup', () => { if (!m.moved() && this.graveUi && !this.graveUi.zoom) zoom(id); });
      if (!reopen) { v.setScale(0.9); this.tweens.add({ targets: v, scale: 1, duration: ms(220), delay: Math.min(i, 12) * 25, ease: 'Back.out' }); }
      m.add(v);
    });
    if (!ids.length) {
      const empty = text(this, cx, view.y + view.h * 0.35, deck ? L('Ta pioche est vide.', 'Your deck is empty.') : side === this.me ? L('Aucune carte dans ta défausse pour l’instant.', 'No cards in your discard pile yet.') : L('Aucune carte dans la défausse adverse pour l’instant.', 'No cards in your opponent’s discard pile yet.'), 36, '#b3ab98', { align: 'center' }).setDepth(D0 + 3);
      fit(empty, view.w - 60, 140, 36, 20);
      m.track(empty);
    }
    m.setScroll(view.y + m.pad + rows * stepY - gap - 8);
    // carte agrandie (fiche de la carte, comme l'appui long) ; toucher à côté ou Échap la referme
    let zoneClose: Phaser.GameObjects.Zone | null = null;
    const closeZoom = () => { const ui = this.graveUi; ui?.zoom?.(); if (ui) ui.zoom = null; zoneClose?.destroy(); zoneClose = null; m.hide(false); };
    const zoom = (id: string) => {
      if (!this.graveUi) return;
      sfx('card');
      this.graveUi.zoom = showPreview(this, id, 1200);
      m.hide(true);   // la grille découpée se dessine par-dessus tout : cachée pendant la fiche agrandie
      zoneClose = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1199).setInteractive();
      zoneClose.on('pointerup', closeZoom);
    };
    this.graveUi = { m, side, key: this.graveKey(), zoom: null, off: () => { zoneClose?.destroy(); zoneClose = null; }, deck };
  }

  private async botLoop() {
    const g = this.g;
    if (this.botRunning) return;
    this.botRunning = true;
    let first = true;   // 1er coup de son tour : une pause, le temps de voir que c'est à lui
    try {
      while (this.game0() === g && this.scene.isActive() && g.winner === null && g.active !== this.me) {
        while (Date.now() < Math.max(this.cycleUntil, this.botHoldUntil) && this.scene.isActive()) await wait(this, 150);   // toutes les animations finies
        // une seule IA pour tous les combats (hors tutoriel) : la difficulté vient des decks et des bonus
        const a = this.tuto ? this.tutoOpp() : strategistAgent(g, state.rng);
        // tutoriel : chaque coup adverse bien visible ; sinon un rythme lisible (et un tour vide ne passe pas en un éclair)
        await wait(this, (this.tuto ? (a.type === 'endTurn' ? 1200 : 2000) : a.type === 'endTurn' ? 700 : 800) + (first ? 900 : 0));
        first = false;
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
  private closeOverlay() { const o = this.overlay; this.overlay = []; modalOut(this, o); }

  private showLog() {
    if (this.overlay.length) return;
    openBattleLog(this.log);
  }

  /** Fin de partie : victoire d'histoire ou de campagne, gemmes, quêtes, historique — enregistrés une seule fois, DÈS la fin du
   *  combat (avant le récit de fin : quitter pendant le récit ne doit pas faire perdre le chapitre gagné). */
  private settle() {
    if (this.rewarded) return;
    this.rewarded = true;
    const g = this.g, won = g.winner === this.me, draw = g.winner === 'draw';
    // récompense de la 1re victoire (histoire, campagne, défi) : notée ici, encaissée par claimEndReward
    let claim: RewardClaim | null = null, packs: PackKind[] = [], card: string | null = null;
    if (won && this.start.campaign) {
      const story = storyChapter(this.start.campaign);
      const sr = story ? winStory(story.id) : null;
      if (sr) {
        this.chReward = sr; claim = { kind: 'story', chapter: story!.id }; packs = sr.pack ? [sr.pack] : []; card = sr.card;
        if (sr.pack || sr.card) this.campReward = { faction: storyForChapter(story!.id)!.faction, n: sr.pack ? 1 : 0, legendary: sr.card };
      }
      const r = story ? null : winAgainst(this.start.campaign);
      if (r) {
        claim = { kind: 'campaign', hero: this.start.campaign }; packs = r.packs; card = r.card;
        this.campReward = { faction: r.packs[0], n: r.packs.length, legendary: r.card };
      }
    }
    if (won && this.start.challenge) {
      const r = winChallenge(this.start.challenge);
      if (r) {
        this.chReward = r; claim = { kind: 'challenge', id: this.start.challenge }; packs = r.pack ? [r.pack] : []; card = r.card;
        if (r.pack || r.card) this.campReward = { faction: r.pack ?? CHALLENGE_BY_ID[this.start.challenge].faction, n: r.pack ? 1 : 0, legendary: r.card };
      }
    }
    this.gainGems = this.tuto ? 0 : (this.start.challenge || storyChapter(this.start.campaign)) ? (this.chReward?.gems ?? 0) : this.start.campaign ? (this.campReward ? WIN_GEMS : 0) : won ? WIN_GEMS : LOSS_GEMS;   // LOSS_GEMS = 0 : perdre ou capituler ne rapporte rien
    // victoire ordinaire contre l'ordinateur ; en ligne, c'est le serveur qui arbitre la partie et paie le vainqueur
    if (!claim && won && !this.tuto && !this.start.campaign && !this.online) claim = { kind: 'win' };
    if (claim && !this.online) this.claimEndReward(claim, packs, card);
    // quêtes du jour : parties jouées / gagnées (pas le tutoriel)
    if (!this.tuto) {
      const f = heroOf(g.players[this.me]).faction;
      const quit = !won && g.endReason === 'abandon';   // capituler ne compte pas comme une partie jouée (quête)
      const me = g.players[this.me];
      setHardOk(this.hardFoe());
      const done = [...(quit ? [] : bump('play')), ...(won ? [...bump('win'), ...bump('winFaction', 1, f)] : []), ...(this.online ? bump('online') : []), ...(this.online && won ? bump('winOnline') : []),
        ...(quit && !won ? bumpEnd({ won: false, heart: 0, heartMax: CONFIG.HEART, turns: 0, byHeart: false }) : bumpEnd({ won, heart: me.heart, heartMax: CONFIG.HEART, turns: Math.ceil(g.turn / 2), byHeart: g.endReason === 'cœur' }))];
      recordGame({ result: draw ? 'égalité' : won ? 'victoire' : 'défaite', faction: f, hero: me.hero, online: !!this.online, turns: Math.ceil(g.turn / 2), heart: me.heart, heartMax: CONFIG.HEART, byHeart: g.endReason === 'cœur' });
      const gained = gainedSince(this.badges0);
      for (const { badge, tier } of gained) report('badge', { id: badge.id, name: badge.name, tier, single: badge.steps.length === 1 });   // journal du serveur
      this.toasts = { done, gained };
    }
  }

  /** Encaisse la récompense de la partie : en ligne, le serveur la vérifie et la donne (gemmes, packs, carte) ;
   *  hors ligne, elle est appliquée ici. Mêmes règles des deux côtés : l'écran de fin affiche déjà le bon gain. */
  private claimEndReward(claim: RewardClaim, packs: PackKind[], card: string | null) {
    void claimReward(claim, () => {
      addGems(this.gainGems);
      packs.forEach((kind) => addPendingPack(kind));
      if (card) grantCard(card);
    });
  }

  private gameOver() {
    this.closeGrave();
    if (this.overlay.length) return;
    if (this.tuto) { this.tutoUi.forEach((o) => o.destroy()); this.tutoUi = []; this.tutoPoint(); }   // la bulle du tutoriel s'efface
    const g = this.g;
    // campagne : le héros adverse a le dernier mot (et, après l'Éclipse vaincue, l'épilogue), puis le panneau de fin
    if (this.start.campaign && !this.online && this.endTalk !== 2) {
      if (this.endTalk === 1) return;
      const story = storyChapter(this.start.campaign);
      const firstWin = !!story && !storyWon(story.id);
      this.settle();   // le chapitre est gagné tout de suite, même si on quitte pendant le récit
      const last = story ? (g.winner === this.me ? story.win : story.lose) : endLine(this.start.campaign, g.winner === this.me);
      if (last) {
        this.endTalk = 1;
        // contre l'Éclipse : l'épilogue ; contre un héros, la suite de l'histoire se raconte au retour sur la carte du royaume
        const won = g.winner === this.me;
        const scene = story && won ? (story.scene ? [story.scene] : storyForChapter(story.id)?.epilogue) : undefined;
        const unlocks = story && won && firstWin && storyForChapter(story.id)?.chapters.at(-1)?.id === story.id ? PLAYABLE_HEROES_OF(storyForChapter(story.id)!.faction).filter(h => h.hidden) : [];
        const lines: Line[] = [last, ...(scene ? scene.map(l => ({ ...l, who: l.who === 'h_brandon' && storyForChapter(story?.id)?.faction === 'humains' ? state.hero : l.who, img: l.img && !this.textures.exists(l.img) ? 'fond_menu' : l.img })) : []), ...(isBossId(this.start.campaign) && won ? epilogueOf(campOf(this.start.campaign)) : []), ...unlocks.map(h => ({ who: NARRATOR, img: 'fond_menu', text: L(`Nouveau héros : ${h.name}`, `New hero: ${h.name}`) }))];
        const imageKeys = [...new Set((scene ?? []).flatMap(l => l.img ? [l.img] : []))];
        const showEnd = () => { const illustrated = lines.map((l, n) => n > 0 && scene?.[n - 1]?.img && this.textures.exists(scene[n - 1].img!) ? { ...l, img: scene[n - 1].img } : l); this.time.delayedCall(700, () => dialogue(this, illustrated, () => { this.endTalk = 2; this.gameOver(); })); };
        const missing = imageKeys.filter(key => !this.textures.exists(key));
        if (missing.length) { const v = (globalThis as { CREP_V?: string }).CREP_V; this.load.setPath('art/'); missing.forEach(key => this.load.image(key, `${key}.webp${v ? `?v=${v}` : ''}`)); this.load.once('complete', showEnd); if (!this.load.isLoading()) this.load.start(); } else showEnd();
        return;
      }
    }
    // combat standard : un des deux héros a le mot de la fin (réplique de victoire ou de défaite), puis le panneau
    if (!this.start.campaign && this.endTalk !== 2) {
      if (this.endTalk === 1) return;
      const lines = this.barkLines('end');
      if (lines.length) { this.endTalk = 1; this.time.delayedCall(700, () => dialogue(this, lines, () => { this.endTalk = 2; this.gameOver(); })); return; }
    }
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
    // gemmes gagnées (une seule fois par partie) ; campagne : seulement la 1re victoire contre ce héros, avec un pack
    // qui attend dans la boutique (ouvert tout de suite si on veut)
    this.settle();
    if (this.toasts) { this.questToasts(this.toasts.done, 1200); this.badgeToasts(this.toasts.gained, 1200 + this.toasts.done.length * 1600); this.toasts = null; }
    const gain = this.gainGems;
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
        oppFaction: opp.faction, oppHero: opp.hero, turns: Math.ceil(g.turn / 2), reason: g.endReason, gems: gain, ...(this.start.campaign ? { campaign: true } : {}), ...(this.start.challenge ? { challenge: this.start.challenge } : {}) }).catch(() => null);
      clearGame();
    }
    const on = this.online, camp = this.start.campaign && !this.online ? foeOf(this.start.campaign) : null, cr = this.campReward;
    const ranked = (!!on || !!this.botReport) && !camp && !this.start.campaign && !this.start.challenge && !draw;   // campagne et défis : pas de trophées   // campagne : pas de trophées
    // récompenses : rien que des icônes et leur valeur, en une rangée ; elles s'envolent ensuite vers les compteurs du haut
    type Chip = { icon: Phaser.GameObjects.Image; txt: Phaser.GameObjects.Text; w: number };
    const chips: Chip[] = [];
    const chip = (key: string, label: string, color: string, ih: number) => {
      const icon = this.add.image(0, 40, key).setAlpha(0);
      icon.setScale(ih / icon.height);
      const txt = text(this, 0, 40, label, 48, color).setOrigin(0, 0.5).setAlpha(0);
      const c = { icon, txt, w: icon.displayWidth + 14 + Math.max(70, txt.width) }; chips.push(c); return c;
    };
    const gemChip = gain > 0 ? chip('gemme_verte', `+${gain}`, '#8dff7a', 66) : null;
    const cupChip = ranked ? chip(won ? 'i_trophee' : 'i_trophee_perdu', '…', won ? '#ffe08a' : '#ff9a8a', 62) : null;
    const packChip = cr && cr.n > 0 && this.textures.exists(`pack_${cr.faction}`) ? chip(`pack_${cr.faction}`, `×${cr.n}`, '#ffd96a', 110) : null;
    // héros 3 : la carte légendaire offerte, en petit (toucher pour l'agrandir)
    if (cr?.legendary) {
      const id = cr.legendary, LW = 96;
      const v = new CardView(this, id, LW, { still: true }).setPosition(0, 40).setAlpha(0).setSize(LW, LW * RATIO);
      v.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        // aperçu en grand ; un voile capte le toucher suivant (qu'il ne tombe pas sur un bouton dessous) et le ferme
        const close = showPreview(this, id, 1300);
        const veil = this.add.rectangle(W / 2, H / 2, W, H, 0, 0).setDepth(1500).setInteractive();   // au-dessus de la zone d'inclinaison de la carte
        veil.once('pointerup', () => { veil.destroy(); close(); });
      });
      const txt = text(this, 0, 40, '×1', 48, '#ffb347').setOrigin(0, 0.5).setAlpha(0);
      chips.push({ icon: v as unknown as Phaser.GameObjects.Image, txt, w: LW + 14 + Math.max(70, txt.width) });
    }
    const layout = () => {
      const GAP = 60, tot = chips.reduce((t, c) => t + c.w, 0) + GAP * (chips.length - 1);
      let x = -tot / 2;
      for (const c of chips) { c.icon.setX(x + c.icon.displayWidth / 2); c.txt.setX(x + c.icon.displayWidth + 14); x += c.w + GAP; }
    };
    layout();
    const chipObjs = chips.flatMap((c) => [c.icon, c.txt]);
    // compteurs en haut de l'écran (au-dessus du voile) : les gemmes et les trophées y arrivent
    const hud: Phaser.GameObjects.GameObject[] = [];
    const counter = (x: number, key: string, value: number, color: string) => {
      const ic = this.add.image(x, 62, key).setDepth(1103).setAlpha(0); ic.setScale(54 / ic.height).setData('s0', ic.scale);
      const tx = text(this, x + 36, 62, String(value), 40, color).setOrigin(0, 0.5).setDepth(1103).setAlpha(0);
      hud.push(ic, tx);
      this.tweens.add({ targets: [ic, tx], alpha: 1, duration: 300, delay: 600 });
      return { ic, tx };
    };
    const gemHud = gemChip ? counter(W - (cupChip && won ? 470 : 260), 'gemme_verte', collection.gems - gain, '#8dff7a') : null;
    const cupHud = cupChip && won ? counter(W - 260, 'i_trophee', Math.max(0, account.trophies ?? 0), '#ffe08a') : null;
    const fly = (c: Chip, hudc: { ic: Phaser.GameObjects.Image; tx: Phaser.GameObjects.Text }, total: number, from: number, tex: string, tint: number) => {
      if (!c.icon.active) return;
      const n = Math.max(1, Math.min(10, Math.round((total - from) / 10) || 1));
      const sx = box.x + c.icon.x * box.scaleX, sy = box.y + c.icon.y * box.scaleY;
      flyGems(this, sx, sy, hudc.ic.x, hudc.ic.y, n, (i) => {
        if (!hudc.tx.active) return;
        hudc.tx.setText(String(Math.round(from + ((total - from) * (i + 1)) / n)));
        const s0 = hudc.ic.getData('s0') as number;
        this.tweens.killTweensOf(hudc.ic);
        this.tweens.add({ targets: hudc.ic, scale: { from: s0 * 1.35, to: s0 }, duration: 180 });
      }, () => { if (hudc.tx.active) hudc.tx.setText(String(total)); }, 1104, tex, tint);
    };
    // en ligne / contre l'ordinateur : trophées gagnés ou perdus (calculés par le serveur), affichés dès qu'ils arrivent
    if (cupChip) {
      const showT = (t: { delta: number; total: number; capped: boolean; bot?: boolean } | null) => {
        if (!cupChip.txt.active) return;
        if (t && this.histDate) setHistoryTrophies(this.histDate, t.delta);
        if (!t) { cupChip.icon.setVisible(false); cupChip.txt.setVisible(false); return; }
        const d = t.capped ? 0 : t.delta;
        cupChip.txt.setText(`${d >= 0 ? '+' : '−'}${Math.abs(d)}`).setColor(d > 0 ? '#ffe08a' : d < 0 ? '#ff9a8a' : '#b3ab98');
        this.tweens.add({ targets: [cupChip.icon, cupChip.txt], alpha: 1, duration: 300 });
        this.tweens.add({ targets: cupChip.icon, scale: { from: cupChip.icon.scale * 1.7, to: cupChip.icon.scale }, duration: 500, ease: 'Back.out' });
        const before = account.trophies ?? t.total - d;
        account.trophies = t.total;
        if (d > 0) { sfx('chime'); if (cupHud) this.time.delayedCall(500, () => fly(cupChip, cupHud, t.total, before, 'i_trophee', 0xffd070)); }
        else if (cupHud) cupHud.tx.setText(String(t.total));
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
    const by = chips.length ? 170 : 130;
    // victoire : on avance (Histoire, Défis…) en bouton principal, « Rejouer » en secondaire ; défaite : l'inverse
    // campagne : « Ouvrir le pack » (s'il vient d'être gagné ; sinon il attend dans la boutique) ou « Rejouer »
    const again = cr && cr.n > 0
      ? button(this, -180, by, 320, cr.n > 1 ? L('Ouvrir les packs', 'Open the packs') : L('Ouvrir le pack', 'Open the pack'), () => this.scene.start('shop', { back: this.start.challenge ? 'defis' : 'campagne', openPending: pendingPacks().length - 1 }), true)
      : button(this, -180, by, 320, L('Rejouer', 'Play again'), () => { this.closeOverlay(); if (this.online) this.scene.start('deck'); else this.scene.restart({ opp: this.start.opp, campaign: this.start.campaign, challenge: this.start.challenge }); }, !won);
    const chal = this.start.challenge ? CHALLENGE_BY_ID[this.start.challenge] : null;
    if (this.chReward?.title) { sub.setText(`${sub.text}\n${L(`Titre gagné : ${this.chReward.title}`, `Title earned: ${this.chReward.title}`)}`).setColor('#ffe08a'); fit(sub, 740, 90, 34, 20); sub.setY(-82); t.setY(-178); }
    const menu = storyChapter(this.start.campaign) ? button(this, 180, by, 320, L('Histoire', 'Story'), () => this.scene.start('campagne', { stories: true, storyList: true, storyFaction: storyForChapter(this.start.campaign)?.faction }), won) : chal ? button(this, 180, by, 320, L('Défis', 'Challenges'), () => this.scene.start('defis', { faction: chal.faction }), won) : camp ? button(this, 180, by, 320, L('Campagne', 'Campaign'), () => this.scene.start('campagne', camp.level === 3 ? { camp: campOf(camp.hero) } : { camp: campOf(camp.hero), faction: camp.faction }), won) : button(this, 180, by, 320, L('Accueil', 'Home'), () => this.scene.start('menu'), this.tuto || won);
    if (this.tuto) { again.setVisible(false); menu.setX(0); }   // tutoriel : pas de « Rejouer », juste le retour à l'accueil
    const box = this.add.container(W / 2, H / 2, [bg, t, sub, ...chipObjs, again, menu]).setDepth(1101);
    this.overlay = [dim, box, ...hud];
    this.tweens.add({ targets: dim, fillAlpha: 0.75, duration: 300 });
    const gemsIn = (delay: number) => {
      const show = chips.filter((c) => c !== cupChip);
      show.forEach((c, i) => {
        this.tweens.add({ targets: [c.icon, c.txt], alpha: 1, duration: 300, delay: delay + i * 180 });
        this.tweens.add({ targets: c.icon, scale: { from: c.icon.scale * 1.6, to: c.icon.scale }, duration: 500, delay: delay + i * 180, ease: 'Back.out' });
      });
      if (gemChip && gemHud) this.time.delayedCall(delay + 900, () => fly(gemChip, gemHud, collection.gems, collection.gems - gain, 'gemme_verte', 0x8dff7a));
      if (packChip) this.tweens.add({ targets: packChip.icon, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: delay + 500 });
    };
    if (won) {
      // VICTOIRE : le panneau jaillit et rebondit, pluie de cotillons, gerbes dorées, titre qui pulse
      music.play(this.bossFight() ? 'bossVictory' : 'victory');
      sfx('applaudissements', 0.2);   // la foule applaudit
      box.setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 700, ease: 'Elastic.out', easeParams: [1, 0.6] });
      this.tweens.add({ targets: t, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 700 });
      gemsIn(700);
      this.confetti();
      // la coupe tombe sur le panneau, halo doré qui tourne derrière, scintillements
      const rays = this.add.image(0, -390, 'spark').setTint(0xffd070).setBlendMode('ADD').setDisplaySize(560, 560).setAlpha(0);
      // campagne : le trophée du héros battu (art/web/tr_<héros>.webp) à la place de la coupe
      const storyTrophy = storyChapter(this.start.campaign)?.trophy;
      const trophy = storyTrophy && this.textures.exists(storyTrophy) ? storyTrophy : camp && this.textures.exists(`tr_${camp.hero}`) ? `tr_${camp.hero}` : null;
      const cup = this.add.image(0, -1200, trophy ?? 'fin_coupe');
      if (trophy) cup.setScale(340 / cup.height); else cup.setDisplaySize(300, 300);
      box.addAt(rays, 0); box.add(cup);
      this.tweens.add({ targets: cup, y: -390, duration: 650, delay: 250, ease: 'Bounce.out', onComplete: () => {
        sfx('bless');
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
        sfx('heart'); sfx('death', 0.05); sfx('huee', 0.25);   // la foule hue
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
      // (posé SUR le bord haut du panneau, entièrement visible ; pas de fumée en boucle : elle rejouait un bruit de carte)
      const skull = this.add.image(0, -1400, 'fin_crane').setDisplaySize(230, 230).setAngle(-20).setOrigin(0.5, 0.92);
      box.add(skull);
      this.tweens.add({ targets: skull, y: -292, angle: 4, duration: 700, delay: 700, ease: 'Bounce.out', onComplete: () => {
        sfx('thud');
        this.tweens.add({ targets: skull, angle: 9, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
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
