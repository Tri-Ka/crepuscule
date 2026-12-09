// Campagne : affronter les 18 héros (3 par faction), dans l'ordre au sein de chaque faction.
//   héros 1 : normal (Cœur 10, deck de classiques)
//   héros 2 : Cœur 15, deck avec des rares
//   héros 3 : Cœur 15, Lueur max 7 au lieu de 6, deck « vénère » (légendaires), adversaire plus prudent
//   boss final (L'Éclipse, après les 18) : Cœur 15, Lueur max 7, deck des six peuples
// Réglé au simulateur (decks d'élite, IA « tacticien » des deux côtés) : héros 3 ≈ 30 % de victoires, boss ≈ 12 %
// (+1 Lueur dès le départ rendait les héros 3 quasi imbattables : ≈ 5 %).
// Une victoire est notée sur la feuille de campagne ; la première rapporte une récompense unique (WIN_GEMS gemmes + des
// packs de la faction du héros battu) : héros 1 → 1 pack, héros 2 → 2 packs, héros 3 → 2 packs ;
// boss final → 1 pack et sa légendaire exclusive (BOSS_CARD, une carte de son propre deck). On peut rejouer un héros battu, sans nouvelle récompense.
// Progression : localStorage « crepuscule.campagne » (synchronisée avec le compte comme le reste de la sauvegarde).
//
// Deux campagnes, indépendantes (le joueur peut jouer la 2e sans avoir fini la 1re) :
//   1. « Crépuscule » : 18 héros des six peuples d'origine, boss L'Éclipse ; sauvegarde « crepuscule.campagne » ;
//   2. « Les Éclats » : 12 héros des quatre peuples lointains (Fées, Sauriens, Pirates, Dragons), boss le Reflet de
//      l'Éclipse (même difficulté) ; sauvegarde « crepuscule.campagne2 ». Textes dans campaign2-data.ts.
// Les identifiants de héros sont distincts : les fonctions qui prennent un héros retrouvent seules sa campagne
// (campOf) ; celles qui n'en prennent pas (beatenCount, wasSeen, markSeen, insight…) prennent la campagne en option
// (1 par défaut).

import { ORIGINAL_FACTIONS, type Faction } from '../types.ts';
import { FACTION, FACTION_IDS } from '../factions.ts';
import { BOSS, BOSS2, HERO_BY_ID, HEROES_OF } from '../heroes.ts';
import { CAMPAIGN_DECKS } from '../campaign-decks.ts';
import { STORY_BOSS_DECKS } from '../story-boss-decks.ts';
import { BOSS_DECK } from '../campaign-boss.ts';
import { BOSS_DECK2 } from '../campaign-boss2.ts';
import {
    BOSS2_LEVEL_TEXT,
    CHAPTER2,
    EPILOGUE2,
    FACTIONS2,
    free2,
    INTRO2,
    KINGDOM2,
    LINES2,
    deName,
    more2,
    REPLY_BOSS2,
    REPLY_SPELL2,
    REVEAL2,
    STORY2,
    wake2,
} from './campaign2-data.ts';
import { L } from '../i18n.ts';
import { scheduleSync } from './account.ts';
import { MYSTERY, type PackKind } from './collection.ts';

export type CampId = 1 | 2;
/** Clé de sauvegarde de chaque campagne (toutes les clés « crepuscule.* » sont synchronisées avec le compte). */
export const CAMP_KEY: Record<CampId, string> = { 1: 'crepuscule.campagne', 2: 'crepuscule.campagne2' };

export interface Foe {
    hero: string;
    faction: Faction;
    level: 0 | 1 | 2 | 3;
}
/** Difficulté par niveau : PV du Cœur adverse, Lueur maximum en plus ; récompense de la 1re victoire : packs.
 *  La légendaire n'est donnée qu'au boss final (BOSS_CARD). */
export const LEVELS = [
    { heart: 10, mana: 0, packs: 1 },
    { heart: 15, mana: 0, packs: 2 },
    { heart: 15, mana: 1, packs: 2 },
    // boss final (niveau 3) : dur, mais pas impossible
    { heart: 15, mana: 1, packs: 1 },
] as const;

/** Légendaire exclusive offerte en battant le boss final d'une campagne : une carte de son propre deck
 *  (jamais en pack ; voir src/cards/defis.ts). */
export const BOSS_CARD: Record<string, string> = { x_eclipse: 'de_fil_eclipse', x_reflet: 'fe_eclat_reflet' };

export const FOES: Foe[] = ORIGINAL_FACTIONS.flatMap((f) =>
    HEROES_OF(f).map((h, i) => ({ hero: h.id, faction: f, level: i as 0 | 1 | 2 })),
);
/** Le boss final, L'Éclipse : se dévoile une fois les 18 héros battus. */
export const BOSS_FOE: Foe = { hero: BOSS.id, faction: BOSS.faction, level: 3 };
/** Campagne 2 : les 12 héros des quatre peuples lointains, puis le Reflet de l'Éclipse. */
export const FOES2: Foe[] = FACTIONS2.flatMap((f) =>
    HEROES_OF(f).map((h, i) => ({ hero: h.id, faction: f, level: i as 0 | 1 | 2 })),
);
export const BOSS_FOE2: Foe = { hero: BOSS2.id, faction: BOSS2.faction, level: 3 };
/** Les héros, les royaumes et le boss de chaque campagne. */
export const CAMPS: Record<CampId, { foes: Foe[]; factions: readonly Faction[]; boss: Foe }> = {
    1: { foes: FOES, factions: ORIGINAL_FACTIONS, boss: BOSS_FOE },
    2: { foes: FOES2, factions: FACTIONS2, boss: BOSS_FOE2 },
};
const ALL_FOES: Foe[] = [...FOES, ...FOES2];
export const foeOf = (hero: string) =>
    hero === BOSS.id ? BOSS_FOE : hero === BOSS2.id ? BOSS_FOE2 : (ALL_FOES.find((x) => x.hero === hero) ?? null);
/** Héros d'histoire sans deck à lui : il reprend celui d'un héros proche (même peuple, même niveau de menace). */
const DECK_ALIAS: Record<string, string> = { sq_general: 'sq_osric' };
/** Deck de l'adversaire. `boss` : chapitre final d'une histoire → son deck de boss s'il en a un. Ailleurs (campagne, chapitres
 *  ordinaires, défis), le deck de campagne passe d'abord : Brunnar, boss final des Dragons, garde son deck normal en campagne. */
export const foeDeck = (hero: string, boss = false): string[] => {
    const id = DECK_ALIAS[hero] ?? hero;
    const base = id === BOSS.id ? BOSS_DECK : id === BOSS2.id ? BOSS_DECK2 : CAMPAIGN_DECKS[id];
    return (boss ? (STORY_BOSS_DECKS[id] ?? base) : (base ?? STORY_BOSS_DECKS[id])) ?? [];
};
/** Campagne d'un héros (ou d'un boss) ; 1 si inconnu. */
export const campOf = (hero: string): CampId => (hero === BOSS2.id || FOES2.some((x) => x.hero === hero) ? 2 : 1);
/** Campagne d'un royaume. */
export const campOfFaction = (f: Faction): CampId => (FACTIONS2.includes(f) ? 2 : 1);
/** Le boss d'une campagne en tant que héros. */
export const bossOf = (c: CampId) => (c === 2 ? BOSS2 : BOSS);

interface Progress {
    beaten: Record<string, string>;
    rewarded: Record<string, boolean>;
    seen?: Record<string, boolean>;
}
function load(c: CampId = 1): Progress {
    try {
        const p = JSON.parse(localStorage.getItem(CAMP_KEY[c]) ?? 'null') as Progress | null;
        if (p && p.beaten && p.rewarded) return p;
    } catch {
        /* ignoré */
    }
    return { beaten: {}, rewarded: {} };
}
function save(p: Progress, c: CampId = 1) {
    try {
        localStorage.setItem(CAMP_KEY[c], JSON.stringify(p));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

export const isBeaten = (hero: string) => !!load(campOf(hero)).beaten[hero];
/** Date (ISO) de la première victoire contre ce héros, ou null. */
export const beatenAt = (hero: string): string | null => load(campOf(hero)).beaten[hero] ?? null;
/** Récompense de la 1re victoire déjà prise ? */
export const isRewarded = (hero: string) => !!load(campOf(hero)).rewarded[hero];
/** Héros 1 de chaque faction toujours ouvert ; les suivants une fois le précédent battu. */
export const isUnlocked = (hero: string) => isUnlockedBy(hero, isBeaten);
/** Même règle, avec « déjà battu ? » fourni par l'appelant (le serveur lit ses propres notes). */
export function isUnlockedBy(hero: string, beaten: (hero: string) => boolean) {
    const f = foeOf(hero);
    if (!f) return false;
    if (f.level === 3) return CAMPS[campOf(hero)].foes.every((o) => beaten(o.hero));
    if (f.level === 0) return true;
    return beaten(HEROES_OF(f.faction)[f.level - 1].id);
}
export const beatenCount = (c: CampId = 1) => CAMPS[c].foes.filter((f) => isBeaten(f.hero)).length;
/** Scènes racontées une seule fois (« prologue », « reveal ») : vues ou pas, puis notées comme vues. */
export const wasSeen = (k: string, c: CampId = 1) => !!load(c).seen?.[k];
export function markSeen(k: string, c: CampId = 1) {
    const p = load(c);
    (p.seen ??= {})[k] = true;
    save(p, c);
}

/** Victoire contre un héros de la campagne : notée ; rend la récompense si c'est la première fois (sinon null). */
export interface CampReward {
    packs: PackKind[];
    card: string | null;
    faction: Faction;
}

/** Récompense de la 1re victoire contre un héros de campagne (packs, et la carte du boss final), ou null s'il n'en est pas un.
 *  Partagée avec le serveur, qui la recalcule lui-même. */
export function campaignReward(hero: string): CampReward | null {
    const f = foeOf(hero);
    if (!f) return null;
    const kind: PackKind = f.level === 3 ? MYSTERY : f.faction;
    return {
        packs: Array.from({ length: LEVELS[f.level].packs }, () => kind),
        card: BOSS_CARD[hero] ?? null,
        faction: f.faction,
    };
}
export function winAgainst(hero: string): CampReward | null {
    const f = foeOf(hero);
    if (!f) return null;
    const c = campOf(hero),
        p = load(c);
    p.beaten[hero] ??= new Date().toISOString();
    let reward: CampReward | null = null;
    if (!p.rewarded[hero]) {
        p.rewarded[hero] = true;
        reward = campaignReward(hero);
    }
    save(p, c);
    return reward;
}

/** Une réplique : un héros (portrait et nom) ou le chroniqueur (NARRATOR), et son texte. */
export interface Line {
    who: string;
    text: string;
    me?: boolean;
    /** héros encore envoûté : halo violet sur son portrait */ spell?: boolean;
    /** campagne 2 : l'envoûtement est un éclat de miroir (halo argenté, pas de fil) */ shard?: boolean;
    /** illustration au-dessus de la bulle */ img?: string;
    /** chroniqueur : titre de la page du livre (royaume, héros, « Épilogue »…) ; sans titre, « ✦ ✦ ✦ » */ title?: string;
}

/** Donne un titre aux pages du chroniqueur qui n'en ont pas encore. */
export const titled = (lines: Line[], title?: string): Line[] =>
    title ? lines.map((l) => (l.who === NARRATOR && !l.title ? { ...l, title } : l)) : lines;

/** Titre de l'arrivée dans un royaume : ce qui le ronge, en quelques mots (le texte, lui, nomme déjà le royaume). */
const KINGDOM_TITLE: Record<string, [string, string]> = {
    humains: ['Les cloches sans ennemi', 'Bells Without an Enemy'],
    orcs: ['Le tambour volé', 'The Stolen Drum'],
    squelettes: ['Le réveil des tombes', 'The Graves Awaken'],
    elfes: ['La forêt close', 'The Closed Forest'],
    nains: ['Le client sans visage', 'The Faceless Client'],
    demons: ['Le soleil noir', 'The Black Sun'],
    fees: ['Le poison des miroirs', 'The Poison of Mirrors'],
    sauriens: ['Le marais sans sommeil', 'The Sleepless Swamp'],
    pirates: ['Tout, et plus encore', 'Everything, and More'],
    dragons: ['La montagne qui gronde', 'The Rumbling Mountain'],
};
const kingdomTitle = (f: string) => (KINGDOM_TITLE[f] ? L(...KINGDOM_TITLE[f]) : undefined);

/** Titre de la fin d'un royaume. */
const FREED_TITLE = () => L('Trois héros libres', 'Three Heroes Free');
export const NARRATOR = 'narrateur';
export const BOSS_ID = BOSS.id;
/** L'un des deux boss finals. */
export const isBossId = (id: string) => id === BOSS.id || id === BOSS2.id;

// Pour chaque héros : sa pique d'ouverture, sa riposte après la réponse du joueur, et ses mots de fin (vaincu / vainqueur).
// Fil rouge : à mesure que la campagne avance, les héros vaincus laissent échapper qu'« elle » les a poussés à la guerre…
const LINES1: Record<string, { open: string; back: string; lose: string; win: string }> = {
    h_aube: {
        open: L(
            'Que la lumière guide ta main… et qu’elle te pardonne ta défaite.',
            'May the light guide your hand… and forgive your defeat.',
        ),
        back: L('Courageux. Les braves meurent aussi pour leurs rois.', 'Brave. The brave die for their kings too.'),
        lose: L(
            'Ce vitrail… ce n’était pas la lumière qui me parlait. Mais alors, qui ?',
            'That window… it wasn’t the light speaking to me. Then who was it?',
        ),
        win: L(
            'Relève-toi et prie. Tu en auras besoin pour la suite.',
            'Get up and pray. You’ll need it for what comes next.',
        ),
    },
    h_brandon: {
        open: L(
            'En garde ! Mes recrues ont besoin de vivre jusqu’à demain.',
            'On guard! My recruits must live to see tomorrow.',
        ),
        back: L(
            'Recrues, en ligne ! Tenez bon, pour ceux qui sont tombés.',
            'Recruits, fall in! Hold fast, for those who have fallen.',
        ),
        lose: L(
            'Repli ! …Attendez. Pourquoi combattions-nous ? Ma tête est encore pleine de brouillard.',
            'Retreat! …Wait. Why were we fighting? My head is still full of fog.',
        ),
        win: L('La ligne tient. Nous reprendrons la marche à l’aube.', 'The line holds. We march again at dawn.'),
    },
    h_fleche: {
        open: L(
            'Je t’ai pris pour cible. N’avance pas, ou je tire.',
            'I have you in my sights. Come no closer, or I shoot.',
        ),
        back: L('Fuis si tu veux. Mes carreaux t’atteindront.', 'Run if you like. My bolts will find you.'),
        lose: L(
            'Raté… Une voix m’avait juré que tu serais une cible facile.',
            'Missed… A voice swore to me you’d be an easy target.',
        ),
        win: L('En plein dans le Cœur. Comme toujours.', 'Right in the Heart. As always.'),
    },
    o_grok: {
        open: L(
            'Grok défendra la horde. Tu mourras avant de la prendre.',
            'Grok will defend the horde. You die before it falls.',
        ),
        back: L('Tes paroles ne sauveront pas les tiens.', 'Your words will not save them.'),
        lose: L(
            'Grok… se réveille ? Ce brouillard violet dans ma tête… qui me l’a imposé ?',
            'Grok… awake? That violet fog in my head… who put it there?',
        ),
        win: L('La horde vivra. Toi, tu ne passeras pas.', 'The horde lives. You shall not pass.'),
    },
    o_zog: {
        open: L(
            'J’ai bâti cette machine pour la horde. Elle broiera ceux qui nous menacent.',
            'I built this machine for the horde. It will crush those who threaten us.',
        ),
        back: L(
            'La mèche est prête. Tu ne franchiras pas nos terres vivant.',
            'The fuse is ready. You will not cross our lands alive.',
        ),
        lose: L(
            'Le fracas cesse… Mon esprit s’éclaircit. Qui m’a fait construire cette machine ?',
            'The thunder fades… My mind clears. Who made me build this machine?',
        ),
        win: L('Elle tient encore. La horde tiendra aussi.', 'It still holds. So will the horde.'),
    },
    o_vipere: {
        open: L(
            'Approche, mon petit… mon venin a faim, et il n’est pas pressé.',
            'Come closer, little one… my venom is hungry, and in no hurry.',
        ),
        back: L('Tu sens ce picotement ? C’est le début.', 'Feel that tingle? That’s the beginning.'),
        lose: L(
            'Ssss… Elle avait dit que les autres peuples nous voulaient du mal. Elle a menti ?',
            'Ssss… She said the other peoples wished us harm. Did she lie?',
        ),
        win: L('Dors bien. Très, très longtemps.', 'Sleep well. For a very, very long time.'),
    },
    sq_mortifer: {
        open: L(
            'Tes soldats tomberont. Puis ils se relèveront… pour moi.',
            'Your soldiers will fall. Then they will rise… for me.',
        ),
        back: L('Tu entends ces os ? Ils réclament leurs morts.', 'Hear those bones? They demand their dead.'),
        lose: L(
            'Mes os ne me tirent plus… Qui donc les commandait à ma place ?',
            'My bones no longer pull at me… Who commanded them in my stead?',
        ),
        win: L(
            'Un mort de plus. Tu serviras dans mes rangs.',
            'One more dead for my army. You will serve in my ranks.',
        ),
    },
    sq_ombrelle: {
        open: L(
            'Ton âme m’appartiendra. Elle connaîtra la même nuit que les autres.',
            'Your soul will be mine. It will know the same night as the others.',
        ),
        back: L('Ta malédiction te suivra, même au-delà de la tombe.', 'Your curse will follow you into the grave.'),
        lose: L(
            'Tu m’as eue… Mais l’ombre qui nous guide, elle, ne perd jamais.',
            'You got me… But the shadow guiding us never loses.',
        ),
        win: L(
            'Ton âme restera captive. Nul ne viendra la chercher.',
            'Your soul will remain captive. None will come for it.',
        ),
    },
    sq_osric: {
        open: L(
            'J’ai juré de garder ce champ, il y a trois siècles. Je ne fatigue pas.',
            'I swore to guard this field three centuries ago. I do not tire.',
        ),
        back: L('Ton courage ne te sauvera pas sur ce champ.', 'Your courage will not save you on this field.'),
        lose: L(
            'Mon serment… c’est elle qui me l’a fait prêter. Pour la première fois, je doute.',
            'My oath… she was the one who made me swear it. For the first time, I doubt.',
        ),
        win: L('Repose en paix. Ce champ reste gardé.', 'Rest in peace. This field stays guarded.'),
    },
    el_sylwen: {
        open: L(
            'Du haut de mon arbre, je t’ai vu venir depuis le matin.',
            'From my treetop, I’ve watched you coming since morning.',
        ),
        back: L(
            'Tes pas te trahissent. Les miens seront silencieux.',
            'Your footsteps betray you. Mine will be silent.',
        ),
        lose: L(
            'Mes yeux… le voile se dissipe. Je descends de mon arbre : nous devons parler.',
            'My eyes… the veil is lifting at last. I am coming down from my tree: we must speak.',
        ),
        win: L(
            'La forêt garde ses morts. Elle gardera aussi le souvenir de ton nom.',
            'The forest keeps its dead. It will remember your name too.',
        ),
    },
    el_faelar: {
        open: L(
            'La forêt soigne ses enfants. Les tiens, je n’en suis pas sûr.',
            'The forest heals its children. Yours, I’m not so sure.',
        ),
        back: L(
            'Chaque blessure que tu fais, je la referme. Combien de temps tiendras-tu ?',
            'Every wound you make, I close. How long can you last?',
        ),
        lose: L(
            'Le voile se lève… Je te prenais pour un ennemi. Pardonne-moi, voyageur.',
            'The veil lifts… I took you for an enemy. Forgive me, traveller.',
        ),
        win: L('La forêt survivra. Tes blessés devront attendre.', 'The forest will survive. Your wounded must wait.'),
    },
    el_ilyra: {
        open: L(
            'Tu entres dans mon royaume. Mesure tes pas, et tes paroles.',
            'You enter my kingdom. Mind your steps, and your words.',
        ),
        back: L(
            'Une reine ne se bat pas. Elle laisse ses ennemis se perdre.',
            'A queen does not fight. She lets her enemies lose themselves.',
        ),
        lose: L(
            'Une éclipse m’a promis l’éternité si je gardais la forêt fermée… J’aurais dû me méfier.',
            'An eclipse promised me eternity if I kept the forest closed… I should have been wary.',
        ),
        win: L(
            'Le royaume reste fermé. Repars par où tu es venu.',
            'The kingdom stays closed. Leave the way you came.',
        ),
    },
    na_durgan: {
        open: L(
            'Tu menaces le clan. Je défendrai ses portes jusqu’à la mort.',
            'You threaten the clan. I will defend its gates to the death.',
        ),
        back: L(
            'Le clan a creusé cette montagne. Il ne cédera pas devant toi.',
            'The clan carved out this mountain. It will not yield to you.',
        ),
        lose: L(
            'Ma tête bourdonne… comme après un charme. Combien des miens sont morts pour cette guerre ?',
            'My head is buzzing… as after a spell. How many of my people died for this war?',
        ),
        win: L(
            'Les portes tiennent. Les morts seront pleurés plus tard.',
            'The gates hold. The dead will be mourned later.',
        ),
    },
    na_brunhilde: {
        open: L(
            'Mon armure a été forgée trois jours sans dormir. Vas-y, frappe.',
            'My armour was forged three days without sleep. Go on, strike.',
        ),
        back: L('Entends l’acier. Il tiendra jusqu’à ma mort.', 'Hear the steel. It will hold until I die.'),
        lose: L(
            'Une fissure… et comme un charme qui se rompt. Pour qui je forgeais, moi ? Je n’en sais plus rien.',
            'A crack… and something like a spell breaking. Who was I forging for? I have no idea any more.',
        ),
        win: L('Mon armure tient. Les portes resteront closes.', 'My armour holds. The gates will remain shut.'),
    },
    na_helga: {
        open: L(
            'Helgor allume la mèche. Nul ne franchira nos portes !',
            'Helgor lights the fuse. No one shall pass our gates!',
        ),
        back: L('La poudre est prête. Tu ne passeras pas.', 'The powder is ready. You shall not pass.'),
        lose: L(
            'Ces canons, c’est elle qui nous les a fait forger. « Pour la guerre qui vient », qu’elle disait…',
            'She had us forge these cannons. “For the war to come”, she said…',
        ),
        win: L('Le feu a parlé. Recule.', 'The guns have spoken. Go.'),
    },
    de_malva: {
        open: L('Mes diablotins ont faim. Tu nourriras leurs flammes.', 'My imps hunger. You will feed them.'),
        back: L('Allez, mes petits. Ne lui laissez aucun répit.', 'Go, my little ones. Give them no respite.'),
        lose: L(
            'Mes diablotins ont lâché ce fil… et moi, je m’éveille. Qui nous a poussés à combattre ?',
            'My imps have dropped the thread… and I wake. Who drove us to fight?',
        ),
        win: L(
            'Les petits ont fini. Que tes morts nourrissent l’abîme.',
            'The little ones are done. Let your dead feed the abyss.',
        ),
    },
    de_azrak: {
        open: L('Les abîmes grondent. Ils réclament ton Cœur.', 'The abyss rumbles. It demands your Heart.'),
        back: L('Tu brûles déjà. Tu ne le sens pas encore.', 'You’re already burning. You just can’t feel it yet.'),
        lose: L(
            'Les abîmes se taisent… et la voix qui me poussait aussi. Pour la première fois depuis mille ans.',
            'The abyss falls silent… and so does the voice that drove me. For the first time in a thousand years.',
        ),
        win: L('Les abîmes ont mangé. Leur faim reviendra.', 'The abyss feeds. Its hunger returns.'),
    },
    de_vesper: {
        open: L(
            'Tu es venu jusqu’à moi ? Comme c’est touchant. Comme c’est inutile.',
            'You came all the way to me? How touching. How pointless.',
        ),
        back: L(
            'Regarde-moi dans les yeux… et oublie pourquoi tu te bats.',
            'Look into my eyes… and forget why you fight.',
        ),
        lose: L(
            'Même moi, je n’étais qu’un pion. Elle arrive. L’Éclipse…',
            'Even I was just a pawn. She is coming. The Eclipse…',
        ),
        win: L('Va. Tes morts ne reviendront pas avec toi.', 'Go. Your dead will not return with you.'),
    },
    x_eclipse: {
        open: L(
            'Six peuples, six guerres, un seul fil… et c’est moi qui le tenais.',
            'Six peoples, six wars, one single thread… and I was holding it.',
        ),
        back: L(
            'Tu as abattu mes pions un par un. Voyons si tu tiens face à leur reine.',
            'You toppled my pawns one by one. Let’s see if you can face their queen.',
        ),
        lose: L(
            'Impossible… Le soleil et la lune… se lèvent ensemble ? Alors c’est la fin du Crépuscule…',
            'Impossible… Sun and moon… rising together? Then this is the end of the Twilight…',
        ),
        win: L(
            'Le Crépuscule est éternel. Reviens quand tu auras compris pourquoi.',
            'The Twilight is eternal. Come back when you understand why.',
        ),
    },
};
const LINES: Record<string, { open: string; back: string; lose: string; win: string }> = { ...LINES1, ...LINES2 };
/** Réponse du joueur, selon sa faction. */
const REPLY: Record<Faction, string> = {
    humains: L('Pour le royaume ! Mes lames sont prêtes.', 'For the kingdom! My blades are ready.'),
    orcs: L('Assez parlé. La horde défendra les siens !', 'Enough talk. The horde will defend its own!'),
    squelettes: L('…Clac. Clac-clac. (Les os se mettent en marche.)', '…Clack. Clack-clack. (The bones march to war.)'),
    elfes: L('Nos flèches parleront pour nous.', 'Our arrows will speak for us.'),
    nains: L('On a vu plus solide dans nos mines. À l’attaque !', 'We’ve seen tougher in our mines. Charge!'),
    demons: L('Ton Cœur brûlera comme les autres.', 'Your Heart will burn like all the others.'),
    fees: L(
        'Que tes rêves te gardent… car nous allons combattre.',
        'May your dreams guard you… we are going to fight.',
    ),
    sauriens: L(
        'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
        'Ssso you want to fight? At least wait for daylight.',
    ),
    pirates: L(
        'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
        'Raise the flag, lads! We’ll plunder this one down to the boots!',
    ),
    dragons: L(
        'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
        'One of my dragons will be enough. I won’t bring the others.',
    ),
};
/** Réponse du joueur une fois l'envoûtement compris (à partir de 3 héros libérés). */
const REPLY_SPELL: Record<Faction, string> = {
    humains: L(
        'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
        'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
    ),
    orcs: L(
        'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
        'That violet thread holds you. I must defeat you to free your arm!',
    ),
    squelettes: L(
        '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
        '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
    ),
    elfes: L(
        'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
        'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
    ),
    nains: L(
        'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
        'That violet thread on your wrist condemns you. My hammer will set you free.',
    ),
    demons: L(
        'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
        'Someone pulls your thread like a leash. I will defeat you to break it.',
    ),
    fees: L(
        'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
        'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
    ),
    sauriens: L(
        'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
        'Your violet thread ssstinks of bad magic. My venom will eat through it.',
    ),
    pirates: L(
        'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
        'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
    ),
    dragons: L(
        'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
        'That violet thread on you… my dragon will burn it in a single breath.',
    ),
};
/** Réponse du joueur face au boss final. */
const REPLY_BOSS = L(
    'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
    'So it was you, all along. Tonight, the Twilight ends.',
);

/** Quelques mots du héros adverse selon la difficulté (affichés sur la feuille de campagne). */
export const LEVEL_NAME = [
    L('Normal', 'Normal'),
    L('Coriace', 'Tough'),
    L('Redoutable', 'Fearsome'),
    L('Légendaire', 'Legendary'),
];
export const levelText = (lvl: number, camp: CampId = 1) =>
    [
        L('Cœur 10', 'Heart 10'),
        L('Cœur 15', 'Heart 15'),
        L('Cœur 15 · Lueur max 7 · deck d’élite', 'Heart 15 · max Glimmer 7 · elite deck'),
        camp === 2
            ? BOSS2_LEVEL_TEXT
            : L(
                  'Cœur 15 · Lueur max 7 · cartes des six peuples',
                  'Heart 15 · max Glimmer 7 · cards of all six peoples',
              ),
    ][lvl];

/** Ce que le joueur a compris de l'histoire : 0 rien (les héros semblent hostiles), 1 une lueur violette étrange
 *  (1 ou 2 héros libérés), 2 l'envoûtement par les fils (à partir de 3). */
export const insight = (n = beatenCount()) => (n >= 3 ? 2 : n >= 1 ? 1 : 0);
/** Idem pour une campagne donnée. */
const insightOf = (c: CampId) => insight(beatenCount(c));

/** Dialogue du début de combat : pique du héros adverse, réponse du joueur, riposte. */
export function introLines(foe: string, myHero: string): Line[] {
    const me = HERO_BY_ID[myHero],
        l = LINES[foe];
    if (!l) return [{ who: foe, text: L('En garde !', 'En garde!') }];
    const c = campOf(foe),
        knows = insightOf(c) === 2,
        spell = knows && !isBossId(foe) && !isBeaten(foe),
        shard = spell && c === 2 ? true : undefined;
    const mine = isBossId(foe)
        ? c === 2
            ? REPLY_BOSS2
            : REPLY_BOSS
        : (knows ? (c === 2 ? REPLY_SPELL2 : REPLY_SPELL) : REPLY)[me?.faction ?? 'humains'];
    return [
        { who: foe, spell, shard, text: l.open },
        { who: myHero, me: true, text: mine },
        { who: foe, spell, shard, text: l.back },
    ];
}
/** Mot de fin du héros adverse : vaincu (le joueur gagne) ou vainqueur. */
export function endLine(foe: string, playerWon: boolean): Line | null {
    const l = LINES[foe];
    const c = campOf(foe),
        spell = !playerWon && insightOf(c) === 2 && !isBossId(foe) && !isBeaten(foe);
    return l ? { who: foe, text: playerWon ? l.lose : l.win, spell, shard: spell && c === 2 ? true : undefined } : null;
}

/** Fenêtre d'introduction (1re ouverture de la campagne, puis bouton « Histoire ») : pages illustrées. L'ennemi caché n'y
 *  est jamais nommé : une lettre, un sceau de cire noire au soleil éteint, des fils violets. */
export interface Page {
    img: string;
    title: string;
    text: string;
}
export const INTRO: Page[] = [
    {
        img: 'histoire_ciel',
        title: L('Le soleil qui ne se couche plus', 'The sun that never sets'),
        text: L(
            'Il y a sept lunes, le soleil s’est arrêté au ras de l’horizon. Depuis, ni jour ni nuit : un crépuscule sans fin. Dans les sabliers, le sable refuse de tomber.',
            'Seven moons ago, the sun stopped just above the horizon. Since then, neither day nor night: an endless twilight. In the hourglasses, the sand refuses to fall.',
        ),
    },
    {
        img: 'histoire_lettres',
        title: L('Six lettres', 'Six letters'),
        text: L(
            'La même nuit, six souverains reçurent une lettre sans signature. Toutes disaient la même chose : « Tes voisins préparent ta perte. Frappe le premier. » Le sceau était de cire noire, frappé d’un soleil éteint.',
            'That same night, six rulers received an unsigned letter. They all said the same thing: “Your neighbours are plotting your downfall. Strike first.” The seal was black wax, stamped with a dead sun.',
        ),
    },
    {
        img: 'histoire_guerre',
        title: L('La guerre', 'The war'),
        text: L(
            'À l’aube qui ne vint jamais, six peuples marchaient les uns contre les autres. Chacun se croyait trahi. Aucun ne se demanda qui avait écrit.',
            'At the dawn that never came, six peoples marched against one another. Each believed itself betrayed. None wondered who had written.',
        ),
    },
    {
        img: 'indice_lettre',
        title: L('Les regards', 'The eyes'),
        text: L(
            'Puis les héros changèrent. Les plus sages devinrent soupçonneux, les plus doux devinrent cruels. Et dans leurs yeux passait, par instants, une lueur violette. Tu crus l’avoir rêvée.',
            'Then the heroes changed. The wisest grew suspicious, the gentlest grew cruel. And now and then, a violet glimmer passed through their eyes. You thought you had dreamt it.',
        ),
    },
    {
        img: 'indice_fil',
        title: L('Ta quête', 'Your quest'),
        text: L(
            'Partout où tu passes, on te prend pour l’ennemi annoncé par les lettres. Les dix-huit héros des six royaumes se dressent contre toi, même ceux de ton peuple. Pour arrêter cette guerre, il faudra les affronter un à un… et découvrir qui a écrit ces lettres.',
            'Wherever you go, you are taken for the enemy the letters warned of. The eighteen heroes of the six kingdoms rise against you, even those of your own people. To end this war, you will have to face them one by one… and find out who wrote those letters.',
        ),
    },
];

/** Pages d'introduction de chaque campagne. */
export const introOf = (c: CampId): Page[] => (c === 2 ? INTRO2 : INTRO);

/** À la 1re visite de la carte d'un royaume : ce qui s'y passe. */
const K = (fr: string[], en: string[]): Line[] => fr.map((t, i) => ({ who: NARRATOR, text: L(t, en[i]) }));
/** Une illustration par réplique : royaume_<f>, royaume_<f>_2, royaume_<f>_3. */
const withImg = (img: string, ls: Line[]) => ls.map((l, i) => ({ ...l, img: i ? `${img}_${i + 1}` : img }));
const KINGDOM1: Record<string, Line[]> = {
    humains: withImg(
        'royaume_humains',
        K(
            [
                'Le royaume des Humains vit dans la peur. Les cloches sonnent pour une guerre que personne n’a déclarée.',
                'Dame Aube prie devant un vitrail apparu en une nuit, Sire Brandon entraîne des recrues trop jeunes, et Maître Flèche ne dort plus : il guette quelque chose dans le ciel.',
                'Tous parlent d’un « ennemi de l’Est ». Aucun ne l’a jamais vu. Et aucun ne remarque la lueur violette qui passe, parfois, dans ses yeux.',
            ],
            [
                'The kingdom of Humans lives in fear. The bells ring for a war no one declared.',
                'Lady Dawn prays before a stained-glass window that appeared overnight, Sir Brandon drills recruits far too young, and Master Arrow no longer sleeps: he watches something in the sky.',
                'Everyone speaks of an “enemy from the East”. No one has ever seen it. And no one notices the violet glimmer that sometimes crosses their eyes.',
            ],
        ),
    ),
    orcs: withImg(
        'royaume_orcs',
        K(
            [
                'Chez les Orcs, la guerre menace les clans. Cette fois, même les tambours se taisent.',
                'Le tambour sacré de la horde a disparu. Grok accuse les humains, Zog construit des machines qu’il ne comprend pas, et Mère Vipère écoute une voix dans sa fumée.',
                'Quelqu’un veut que la horde se mette en marche. Et la horde marche, les yeux étrangement vides.',
            ],
            [
                'Among the Orcs, war threatens the clans. This time, even the drums are silent.',
                'The horde’s sacred drum has vanished. Grok blames the humans, Zog builds machines he doesn’t understand, and Mother Viper listens to a voice in her smoke.',
                'Someone wants the horde on the march. And the horde marches, its eyes strangely empty.',
            ],
        ),
    ),
    squelettes: withImg(
        'royaume_squelettes',
        K(
            [
                'Les Squelettes dormaient depuis des siècles. Quelque chose les a réveillés.',
                'Mortifer jure que ce n’est pas sa magie. Dame Ombrelle garde une âme qu’elle n’arrive pas à ouvrir. Sire Osric défend un champ au nom d’une reine dont il a oublié le visage.',
                'Les morts marchent. Qui commande leurs pas ?',
            ],
            [
                'The Skeletons had slept for centuries. Something woke them.',
                'Mortifer swears it isn’t his magic. Lady Umbra keeps a soul she cannot open. Sir Osric guards a field in the name of a queen whose face he has forgotten.',
                'The dead are marching. Who commands their steps?',
            ],
        ),
    ),
    elfes: withImg(
        'royaume_elfes',
        K(
            [
                'La forêt des Elfes a fermé ses portes. En une seule nuit, les racines ont avalé les chemins.',
                'Sylwen a vu des lueurs descendre sur les arbres. Faelar soigne des blessures qui ne guérissent pas. Et la reine Ilyra dort, et dans son sommeil, quelqu’un lui parle.',
                'Les elfes croient se protéger. Ils se laissent enfermer.',
            ],
            [
                'The Elves’ forest has closed its gates. In a single night, the roots swallowed the paths.',
                'Sylwen saw glimmers coming down on the trees. Faelar tends wounds that won’t heal. And Queen Ilyra sleeps, and in her sleep, someone speaks to her.',
                'The elves think they are protecting themselves. They are letting themselves be locked in.',
            ],
        ),
    ),
    nains: withImg(
        'royaume_nains',
        K(
            [
                'Sous la montagne, les forges des Nains n’ont jamais tourné aussi fort.',
                'Durgan est payé en or noir par un client sans visage. Brunnar forge une armure pour un corps qu’il n’a jamais mesuré. Helgor pointe ses canons vers tous les royaumes à la fois.',
                'Les nains vendent des armes à la guerre. Et la guerre n’a qu’un seul client.',
            ],
            [
                'Under the mountain, the Dwarves’ forges have never roared so hard.',
                'Durgan is paid in black gold by a faceless client. Brunnar forges armour for a body he has never measured. Helgor aims his cannons at every kingdom at once.',
                'The dwarves sell weapons to the war. And the war has only one client.',
            ],
        ),
    ),
    demons: withImg(
        'royaume_demons',
        K(
            [
                'Même les Démons redoutent ce qui vient. Leur pouvoir ne les protège plus.',
                'Les diablotins de Malva tirent sur un fil qui monte jusqu’au ciel. L’abîme d’Azrak se penche vers un soleil noir. Seule Vesper sourit : elle croit savoir qui tire les ficelles.',
                'Elle se croit son alliée. Elle n’est que sa dernière marionnette.',
            ],
            [
                'Even the Demons fear what is coming. Their power no longer protects them.',
                'Malva’s imps pull on a thread that rises up to the sky. Azrak’s abyss leans towards a black sun. Only Vesper smiles: she thinks she knows who pulls the strings.',
                'She thinks she is her ally. She is only her latest puppet.',
            ],
        ),
    ),
};

/** Les deux campagnes : un royaume → ses répliques d'arrivée. */
export const KINGDOM: Record<string, Line[]> = Object.fromEntries(
    Object.entries({
        ...KINGDOM1,
        ...Object.fromEntries(
            Object.entries(KINGDOM2).map(([f, ts]) => [
                f,
                withImg(
                    `royaume_${f}`,
                    ts.map((text) => ({ who: NARRATOR, text })),
                ),
            ]),
        ),
    }).map(([f, ls]) => [f, titled(ls, kingdomTitle(f))]),
);

/** Avant le 1er combat contre un héros : son histoire (illustrée). Après la 1re victoire : l'indice qu'il laisse. */
const STORY1: Record<string, { ctx: string; clue: string; img?: string }> = {
    h_aube: {
        ctx: L(
            'Un matin, un vitrail inconnu est apparu dans la chapelle de Dame Aube : un soleil noir. Depuis, elle croit que la lumière lui ordonne de te combattre.',
            'One morning, an unknown stained-glass window appeared in Lady Dawn’s chapel: a black sun. Since then, she believes the light commands her to fight you.',
        ),
        clue: L(
            'Les bougies se redressent enfin. Sous le vitrail, tu ramasses un éclat de cire noire, encore tiède.',
            'The candles finally stand straight. Under the window, you pick up a shard of black wax, still warm.',
        ),
    },
    h_brandon: {
        ctx: L(
            'Sur la carte de Sire Brandon, une lettre clouée d’une dague désigne « l’Est ». Il y envoie des recrues qui n’ont jamais tenu une épée.',
            'On Sir Brandon’s map, a letter pinned with a dagger points to “the East”. He sends recruits there who have never held a sword.',
        ),
        clue: L(
            'Tu décloues la lettre. Pas de signature : juste un sceau de cire noire frappé d’un soleil éteint. Le premier vrai indice.',
            'You unpin the letter. No signature: just a seal of black wax stamped with a dead sun. The first real clue.',
        ),
        img: 'indice_lettre',
    },
    h_fleche: {
        ctx: L(
            'Chaque nuit, Maître Flèche tire sur une lueur violette dans le ciel. Ses carreaux passent au travers. Il commence à croire que cette lueur, c’est toi.',
            'Every night, Master Arrow shoots at a violet glimmer in the sky. His bolts pass right through. He is starting to think that glimmer is you.',
        ),
        clue: L(
            'Maître Flèche te tend une bobine de fil violet, trouvée au pied de sa tour : « Elle est tombée du ciel la nuit où le soleil s’est arrêté. »',
            'Master Arrow hands you a spool of violet thread, found at the foot of his tower: “It fell from the sky the night the sun stopped.”',
        ),
        img: 'indice_fil',
    },
    o_grok: {
        ctx: L(
            'Le tambour sacré de la horde a disparu. Seules traces : des empreintes d’ombre. Grok te croit coupable et veut protéger les siens.',
            'The horde’s sacred drum is gone. The only traces: footprints made of shadow. Grok blames you and means to protect his people.',
        ),
        clue: L(
            'Les empreintes d’ombre ne mènent pas chez les humains. Elles montent vers le ciel… et s’arrêtent net.',
            'The shadow footprints don’t lead to the humans. They climb towards the sky… and stop dead.',
        ),
    },
    o_zog: {
        ctx: L(
            'Zog a reçu des plans magnifiques, sous un sceau de cire noire. Il ne sait pas ce que fait la machine. Il sait seulement qu’elle doit marcher vers toi.',
            'Zog received magnificent blueprints under a black wax seal. He doesn’t know what the machine does. He only knows it must march towards you.',
        ),
        clue: L(
            'Au dos des plans, une note : « Pour la guerre qui vient. » La même écriture que la lettre de Brandon.',
            'On the back of the blueprints, a note: “For the war to come.” The same handwriting as Brandon’s letter.',
        ),
    },
    o_vipere: {
        ctx: L(
            'La fumée du chaudron de Mère Vipère lui parle. Elle dit que les autres peuples empoisonnent les puits. Mère Vipère veut sauver la horde, quel qu’en soit le prix.',
            'The smoke of Mother Viper’s cauldron speaks to her. It says the other peoples are poisoning the wells. Mother Viper will save the horde at any cost.',
        ),
        clue: L(
            'La fumée se tait quand tu t’approches. Avant de disparaître, elle souffle un seul mot : « Bientôt. »',
            'The smoke falls silent as you approach. Before vanishing, it breathes a single word: “Soon.”',
        ),
    },
    sq_mortifer: {
        ctx: L(
            'Toutes les nuits, les squelettes de Mortifer dansent, comme tirés par des cordes invisibles. Ce n’est pas sa magie. Il redoute ce pouvoir étranger.',
            'Every night, Mortifer’s skeletons dance, as if pulled by invisible strings. It is not his magic. He fears this alien power.',
        ),
        clue: L(
            'Des lueurs violettes se détachent de ses os et remontent vers le ciel. Mortifer murmure : « On me vole jusqu’à mes morts. »',
            'Violet glimmers come loose from his bones and rise back to the sky. Mortifer whispers: “Even my dead are being stolen.”',
        ),
    },
    sq_ombrelle: {
        ctx: L(
            'Dame Ombrelle a reçu en cadeau une âme dans un bocal noir. Elle n’arrive pas à l’ouvrir. Et l’âme… la regarde.',
            'Lady Umbra received a soul in a black jar as a gift. She cannot open it. And the soul… is watching her.',
        ),
        clue: L(
            'Le bocal noir ne contient pas d’âme. Juste une lueur en forme de soleil éteint, qui bat comme un cœur.',
            'The black jar holds no soul. Just a glow shaped like a dead sun, beating like a heart.',
        ),
        img: 'indice_bocal',
    },
    sq_osric: {
        ctx: L(
            'Il y a trois siècles, Sire Osric a juré de garder ce champ pour une reine voilée. Il a oublié son visage. Pas sa couronne : un soleil noir.',
            'Three centuries ago, Sir Osric swore to guard this field for a veiled queen. He has forgotten her face. Not her crown: a black sun.',
        ),
        clue: L(
            'Délivré de son serment, Osric murmure : « Elle n’était pas reine. Elle était gardienne… la gardienne du jour et de la nuit. »',
            'Freed from his oath, Osric whispers: “She was no queen. She was a keeper… the keeper of day and night.”',
        ),
    },
    el_sylwen: {
        ctx: L(
            'Du haut de sa vigie, Sylwen compte des lueurs violettes qui descendent du ciel. Elle en a compté dix-huit. Elle ne sait pas pourquoi ce nombre l’inquiète.',
            'From her lookout, Sylwen counts violet glimmers coming down from the sky. She has counted eighteen. She doesn’t know why that number worries her.',
        ),
        clue: L(
            '« Ils montent tous vers le même point du ciel, dit Sylwen. Là où le soleil s’est arrêté. »',
            '“They all rise to the same point in the sky,” says Sylwen. “Where the sun stopped.”',
        ),
    },
    el_faelar: {
        ctx: L(
            'Les blessés affluent à la source de Faelar. Leurs plaies brillent de violet et refusent de guérir. Il est sûr que c’est ta faute.',
            'The wounded flock to Faelar’s spring. Their wounds glow violet and refuse to heal. He is sure it’s your fault.',
        ),
        clue: L(
            'Faelar comprend enfin : ces plaies ne viennent pas des armes. Elles viennent de cette lueur violette, qui boit la force de ceux qu’elle tient.',
            'Faelar finally understands: these wounds don’t come from weapons. They come from that violet glimmer, which drinks the strength of those it holds.',
        ),
    },
    el_ilyra: {
        ctx: L(
            'La reine Ilyra a fermé la forêt après un rêve. Une voix lui promettait l’éternité. Depuis, elle ne se réveille presque plus.',
            'Queen Ilyra closed the forest after a dream. A voice promised her eternity. Since then, she barely wakes.',
        ),
        clue: L(
            'Ilyra s’éveille, tremblante : « La voix disait que le Crépuscule durerait toujours… si nous nous battions assez. »',
            'Ilyra wakes, trembling: “The voice said the Twilight would last forever… if we fought enough.”',
        ),
    },
    na_durgan: {
        ctx: L(
            'Un messager sans visage paie Durgan en or noir pour des armes. Beaucoup d’armes. Pour tout le monde.',
            'A faceless courier pays Durgan in black gold for weapons. Lots of weapons. For everyone.',
        ),
        clue: L(
            'L’or noir fond entre tes doigts comme de la cire. Sur chaque pièce : un soleil éteint.',
            'The black gold melts between your fingers like wax. On every coin: a dead sun.',
        ),
    },
    na_brunhilde: {
        ctx: L(
            'Brunnar forge une armure immense pour un client qu’il n’a jamais vu. Les mesures sont arrivées par lettre, sous un sceau noir.',
            'Brunnar is forging huge armour for a client he has never seen. The measurements came by letter, under a black seal.',
        ),
        clue: L(
            'L’armure n’est pas faite pour un guerrier. Elle est faite pour une silhouette fine, encapuchonnée, avec au dos la place d’un soleil.',
            'The armour isn’t made for a warrior. It’s made for a slender, hooded figure, with room on the back for a sun.',
        ),
    },
    na_helga: {
        ctx: L(
            'Les canons de Helgor visent les six royaumes à la fois. Sur chacun, un petit soleil noir gravé. « Pour la guerre », dit-il.',
            'Helgor’s cannons aim at all six kingdoms at once. On each one, a small engraved black sun. “For war,” he says.',
        ),
        clue: L(
            'Dans son registre de commandes, un seul client depuis le début. Une seule initiale : « É. »',
            'In his order book, a single client from the start. A single initial: “E.”',
        ),
    },
    de_malva: {
        ctx: L(
            'Les diablotins de Malva tirent sur une lueur violette qui monte jusqu’au ciel. À chaque secousse, quelque part, une guerre se rallume.',
            'Malva’s imps tug on a violet glimmer rising to the sky. With each pull, somewhere, a war flares up again.',
        ),
        clue: L(
            'Les diablotins lâchent la lueur : c’était un fil. Malva pâlit : « Il nous tient tous. C’est une laisse. »',
            'The imps drop the glimmer: it was a thread. Malva turns pale: “It holds us all. It is a leash.”',
        ),
    },
    de_azrak: {
        ctx: L(
            'Pour la première fois en mille ans, l’abîme d’Azrak a peur. Ses flammes se penchent toutes vers le soleil noir, comme des fleurs vers la lumière.',
            'For the first time in a thousand years, Azrak’s abyss is afraid. Its flames all lean towards the black sun, like flowers towards the light.',
        ),
        clue: L(
            'Azrak, à voix basse : « Je connais cette faim. Quelque chose se nourrit de nos guerres. Plus nous nous battons, plus le soleil s’éteint. »',
            'Azrak, quietly: “I know that hunger. Something feeds on our wars. The more we fight, the darker the sun grows.”',
        ),
    },
    de_vesper: {
        ctx: L(
            'Vesper sourit devant son miroir. Elle sait qui tire les fils, et croit qu’on lui a promis une place à ses côtés.',
            'Vesper smiles before her mirror. She knows who pulls the threads, and believes she was promised a place at her side.',
        ),
        clue: L(
            'Dans le miroir brisé, la silhouette ne sourit plus. Vesper : « Elle ne m’a jamais offert une place. Elle voulait me tenir en laisse. »',
            'In the shattered mirror, the figure no longer smiles. Vesper: “She never offered me a place. She meant to hold me on a leash.”',
        ),
    },
};
export const STORY: Record<string, { ctx: string; clue: string; img?: string }> = { ...STORY1, ...STORY2 };
/** Narration avant le 1er combat contre ce héros (avec sa scène illustrée). */
export const contextLines = (hero: string): Line[] => {
    const h = HERO_BY_ID[hero];
    if (!STORY[hero] || !h) return [];
    const text = contextText(hero, rankInKingdom(hero) - 1); // chaque royaume est une histoire indépendante
    return [{ who: NARRATOR, text, img: `scene_${hero}`, title: h.name }];
};

/**
 * Présentation d'un héros quand `nb` héros de sa campagne sont déjà libérés : son contexte, plus une phrase sur la
 * lueur ou le fil, seulement au moment où on les découvre (1er, 2e et 3e héros libérés), pas à chaque fois.
 * Fonction pure (sans lire la progression) : l'outil de narration en tire toutes les variantes à enregistrer.
 */
export const contextText = (hero: string, nb: number): string => {
    const h = HERO_BY_ID[hero],
        c = campOf(hero),
        k = insight(nb);
    const more =
        c === 2
            ? more2(h.name, k)
            : nb === 1
              ? L(
                    ` Quand ${h.name} lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.`,
                    ` When ${h.name} looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.`,
                )
              : nb === 2
                ? L(
                      ` Toi, maintenant, tu guettes cette lueur. Et chez ${h.name} aussi, elle est là.`,
                      ` You watch for that glimmer now. And in ${h.name}, too, it is there.`,
                  )
                : '';
    return STORY[hero].ctx + more;
};
/** Indice laissé par ce héros à sa 1re défaite. */
export const clueLines = (hero: string): Line[] => titled(clueLines0(hero), HERO_BY_ID[hero]?.name);
const clueLines0 = (hero: string): Line[] => wakeLines(hero, rankInKingdom(hero));

/**
 * Rang d'un héros dans son royaume (1 = le premier, qu'on y affronte d'abord). Chaque royaume est une histoire
 * indépendante : la lueur, puis le fil s'y découvrent avec ses 1er, 2e et 3e héros, quel que soit l'ordre des royaumes.
 */
export const rankInKingdom = (hero: string) => (foeOf(hero)?.level ?? 0) + 1;

/**
 * Réveil d'un héros libéré en `n`-ième (1 = le premier), puis son indice. Fonction pure (sans lire la progression) :
 * l'outil de narration en tire toutes les variantes à enregistrer.
 */
export const wakeLines = (hero: string, n: number): Line[] => {
    const h = HERO_BY_ID[hero];
    if (!STORY[hero] || !h) return [];
    if (campOf(hero) === 2) {
        const w = wake2(h.name, n);
        return [
            { who: NARRATOR, img: `eveil_${hero}`, text: w.text },
            ...(w.extra ? [{ who: NARRATOR, ...w.extra }] : []),
            { who: NARRATOR, text: STORY[hero].clue, img: `indice_${hero}` },
        ];
    }
    const wake: Line[] =
        n < 3
            ? [
                  {
                      who: NARRATOR,
                      img: `eveil_${hero}`,
                      text:
                          n === 1
                              ? L(
                                    `Le Cœur ${deName(h.name)} est tombé. Une lueur violette glisse de son poignet et s’évanouit. ${h.name} cligne des yeux, comme au sortir d’un long rêve.`,
                                    `${h.name}’s Heart has fallen. A violet glimmer slips from their wrist and fades. ${h.name} blinks, as if waking from a long dream.`,
                                )
                              : L(
                                    `${h.name} vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »`,
                                    `${h.name} collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”`,
                                ),
                  },
              ]
            : [
                  {
                      who: NARRATOR,
                      img: `eveil_${hero}`,
                      text: L(
                          `Le Cœur ${deName(h.name)} est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.`,
                          `${h.name}’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.`,
                      ),
                  },
                  {
                      who: NARRATOR,
                      img: 'histoire_fils',
                      text: L(
                          'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                          'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                      ),
                  },
              ];
    return [...wake, { who: NARRATOR, text: STORY[hero].clue, img: STORY[hero].img ?? `indice_${hero}` }];
};

/** De retour sur la carte après la 1re victoire contre un héros : ce qui change dans son royaume (illustré). */
const CHAPTER1: Record<string, [string[], string[]]> = {
    h_aube: [
        [
            'Dans la chapelle, le vitrail au soleil noir se fissure. Pour la première fois depuis sept lunes, les cloches se taisent une heure entière.',
            'Dame Aube prie pour les morts et pour la paix. Elle te confie une bougie : « Pour éclairer ton chemin. »',
        ],
        [
            'In the chapel, the black-sun window cracks. For the first time in seven moons, the bells fall silent for a whole hour.',
            'Lady Dawn prays for the dead and for peace. She gives you a candle: “To light your path.”',
        ],
    ],
    h_brandon: [
        [
            'Au camp, les recrues rentrent chez leurs mères. Brandon brûle sa carte de « l’Est » : il n’y avait rien, à l’Est.',
            'Mais la lettre au sceau noir, elle, ne brûle pas. Au milieu des flammes, la cire reste froide.',
        ],
        [
            'At the camp, the recruits go home to their families. Brandon burns his map of “the East”: there was nothing in the East.',
            'But the black-sealed letter does not burn. In the middle of the flames, the wax stays cold.',
        ],
    ],
    h_fleche: [
        [
            'Les villageois sortent sur la place et regardent le ciel en silence. Un chat dort au pied du clocher.',
            'Maître Flèche pointe l’horizon : « Là-bas aussi, des fils brillent. Ils remontent tous au même endroit. Va. »',
        ],
        [
            'The villagers come out onto the square and watch the sky in silence. A cat sleeps at the foot of the bell tower.',
            'Master Arrow points to the horizon: “Over there, threads are shining too. They all rise to the same place. Go.”',
        ],
    ],
    o_grok: [
        [
            'Grok rassemble la horde et annonce : « Je me suis trompé. » Les siens écoutent en silence, auprès de leurs morts.',
            'La horde suit les empreintes d’ombre jusqu’au bord d’une falaise. Elles s’arrêtent net, au-dessus du vide.',
        ],
        [
            'Grok gathers the horde and says: “I was wrong.” His people listen in silence beside their dead.',
            'The horde follows the shadow footprints to the edge of a cliff. They stop dead, above the void.',
        ],
    ],
    o_zog: [
        [
            'Zog démonte sa machine pièce par pièce. Au cœur, à la place du moteur : le tambour sacré de la horde, qui bat tout seul.',
            'Chaque battement résonne vers le ciel violet, comme un signal. Quelqu’un, là-haut, écoutait.',
        ],
        [
            'Zog takes his machine apart piece by piece. At its core, where the engine should be: the horde’s sacred drum, beating on its own.',
            'Each beat echoes towards the violet sky, like a signal. Someone, up there, was listening.',
        ],
    ],
    o_vipere: [
        [
            'Le tambour sacré retrouve sa place. La horde veille autour jusqu’à l’aube… qui ne vient toujours pas.',
            'Mère Vipère verse ses fioles dans le feu. Dans la fumée, une silhouette encapuchonnée apparaît une seconde, puis se dissipe.',
        ],
        [
            'The sacred drum is back in its place. The horde keeps watch until dawn… which still does not come.',
            'Mother Viper pours her vials into the fire. In the smoke, a hooded figure appears for a second, then fades.',
        ],
    ],
    sq_mortifer: [
        [
            'Les squelettes retournent dans leurs tombes. Sur le champ restent les traces de leur marche.',
            'Mortifer cherche la vérité : la magie qui les animait ne vient pas de la terre. Elle vient d’en haut.',
        ],
        [
            'The skeletons return to their graves. On the field remain the marks of their march.',
            'Mortifer seeks the truth: the magic that moved them comes not from the earth, but from above.',
        ],
    ],
    sq_ombrelle: [
        [
            'Dame Ombrelle libère les âmes de sa collection, une à une. Elles s’envolent sans un regard pour elle.',
            'Seul le bocal noir refuse de s’ouvrir. Dedans, la lueur en forme de soleil éteint bat de plus en plus vite.',
        ],
        [
            'Lady Umbra frees the souls in her collection, one by one. They fly away without looking back.',
            'Only the black jar refuses to open. Inside, the dead-sun glow beats faster and faster.',
        ],
    ],
    sq_osric: [
        [
            'Le cimetière s’endort enfin. Osric plante son épée dans le champ qu’il gardait depuis trois siècles, et s’assoit.',
            '« La reine voilée reviendra, dit-il. Elle revient toujours quand le soleil s’arrête. »',
        ],
        [
            'The graveyard finally falls asleep. Osric plants his sword in the field he guarded for three centuries, and sits down.',
            '“The veiled queen will return,” he says. “She always returns when the sun stops.”',
        ],
    ],
    el_sylwen: [
        [
            'Sylwen descend de sa vigie et refait ses comptes : dix-huit lueurs, une par héros. Et une dix-neuvième, plus grande, tout en haut.',
            'Les racines qui bloquaient les chemins frémissent, comme si la forêt hésitait à se rouvrir.',
        ],
        [
            'Sylwen climbs down from her lookout and counts again: eighteen glimmers, one per hero. And a nineteenth, bigger, at the very top.',
            'The roots blocking the paths quiver, as if the forest were wondering whether to open again.',
        ],
    ],
    el_faelar: [
        [
            'À la source, les plaies violettes se referment enfin. Les blessés se relèvent, marqués par la souffrance.',
            'Faelar garde une goutte de lumière violette dans une fiole. « Il faut savoir ce qui nous a bus », dit-il.',
        ],
        [
            'At the spring, the violet wounds finally close. The wounded rise, marked by their suffering.',
            'Faelar keeps a drop of violet light in a vial. “We must know what drank from us,” he says.',
        ],
    ],
    el_ilyra: [
        [
            'Les racines se retirent et les portes de la forêt se rouvrent. Les elfes sortent en plissant les yeux, comme après un très long sommeil.',
            'Ilyra se souvient de la voix de son rêve. Elle ne promettait pas l’éternité aux elfes. Elle se la promettait à elle-même.',
        ],
        [
            'The roots draw back and the forest gates open again. The elves come out squinting, as if after a very long sleep.',
            'Ilyra remembers the voice from her dream. It wasn’t promising eternity to the elves. It was promising it to itself.',
        ],
    ],
    na_durgan: [
        [
            'Durgan ferme sa caisse d’or noir à double tour. Dans la nuit, l’or fond et coule sous la porte, vers le ciel.',
            'Les forges ralentissent. Pour la première fois, les nains se demandent pour qui ils forgent.',
        ],
        [
            'Durgan double-locks his chest of black gold. In the night, the gold melts and flows under the door, towards the sky.',
            'The forges slow down. For the first time, the dwarves wonder who they are forging for.',
        ],
    ],
    na_brunhilde: [
        [
            'Brunnar démonte l’armure immense. Gravés à l’intérieur du casque : un soleil éteint, et une couronne d’étoiles.',
            '« Cette armure n’est pas faite pour se battre, dit-il. Elle est faite pour régner. »',
        ],
        [
            'Brunnar takes the huge armour apart. Engraved inside the helmet: a dead sun, and a crown of stars.',
            '“This armour isn’t made for fighting,” he says. “It’s made for ruling.”',
        ],
    ],
    na_helga: [
        [
            'Helgor tourne ses canons vers le ciel. « Ils ne viseront plus aucun royaume. »',
            'Sous la montagne, les forges se taisent. Dans le registre, l’initiale « É » est entourée de rouge.',
        ],
        [
            'Helgor turns his cannons towards the sky. “They will no longer aim at any kingdom.”',
            'Under the mountain, the forges fall silent. In the order book, the initial “E” is circled in red.',
        ],
    ],
    de_malva: [
        [
            'Les diablotins de Malva enterrent le fil sous un tas de cendres, puis montent la garde autour.',
            'Mais la cendre bouge. Dessous, quelque chose cherche encore à remonter vers le soleil noir.',
        ],
        [
            'Malva’s imps bury the thread under a pile of ash, then stand guard around it.',
            'But the ash moves. Underneath, something is still trying to rise towards the black sun.',
        ],
    ],
    de_azrak: [
        [
            'L’abîme d’Azrak se calme. Ses flammes se redressent et, pour la première fois, se détournent du soleil noir.',
            'Azrak te montre une faille dans la roche : tout au fond, l’ombre d’une tour que personne n’a jamais vue.',
        ],
        [
            'Azrak’s abyss calms down. Its flames straighten and, for the first time, turn away from the black sun.',
            'Azrak shows you a crack in the rock: deep down, the shadow of a tower no one has ever seen.',
        ],
    ],
    de_vesper: [
        [
            'Vesper brise ses derniers miroirs. Dans chaque éclat, la même silhouette lui tourne le dos.',
            '« Elle se croit à l’abri dans sa tour, dit Vesper. Libère les autres, et elle devra descendre. »',
        ],
        [
            'Vesper smashes her last mirrors. In every shard, the same figure turns its back on her.',
            '“She thinks she’s safe in her tower,” says Vesper. “Free the others, and she’ll have to come down.”',
        ],
    ],
};
export const CHAPTER: Record<string, [string[], string[]]> = { ...CHAPTER1, ...CHAPTER2 };
/** Rang de libération d'un héros (1 = le premier battu), d'après les dates de victoire. */
function freedRank(hero: string) {
    const c = campOf(hero),
        b = load(c).beaten;
    const order = Object.keys(b)
        .filter((h) => CAMPS[c].foes.some((f) => f.hero === h))
        .sort((x, y) => b[x].localeCompare(b[y]));
    const i = order.indexOf(hero);
    return i < 0 ? order.length + 1 : i + 1;
}
/** Chapitres pas encore racontés d'un royaume : ses héros battus, dans l'ordre de leur libération. */
export const pendingChapters = (f: Faction) =>
    CAMPS[campOfFaction(f)].foes
        .filter((o) => o.faction === f && isBeaten(o.hero) && !wasSeen(`chap_${o.hero}`, campOfFaction(f)))
        .map((o) => o.hero)
        .sort((x, y) => freedRank(x) - freedRank(y));
/**
 * Fin d'un royaume de la campagne 1 : ses trois héros sont libres, et il reste `left` fils au-dessus des autres.
 * @param kingdom Nom du peuple (« Humains »).
 * @param left Nombre de héros encore envoûtés dans la campagne.
 */
export const free1 = (kingdom: string, left: number) =>
    left > 0
        ? L(
              `Les trois héros du royaume des ${kingdom} sont libres. Mais au loin, au-dessus des autres royaumes, ${left} ${left > 1 ? 'fils violets brillent' : 'fil violet brille'} encore.`,
              `The three heroes of the ${kingdom} kingdom are free. But far away, above the other kingdoms, ${left} violet ${left > 1 ? 'threads still shine' : 'thread still shines'}.`,
          )
        : L(
              `Les trois héros du royaume des ${kingdom} sont libres. Dans tout le pays, plus un seul fil ne brille… sauf un, tout en haut du ciel.`,
              `The three heroes of the ${kingdom} kingdom are free. Across the land, not a single thread shines any more… except one, high up in the sky.`,
          );

/** Fin d'un royaume : le texte propre à chaque campagne. */
export const freeOf = (c: CampId) => (c === 2 ? free2 : free1);

/** Le chapitre d'un héros libéré : son réveil et son indice (sauf déjà vus en fin de combat), puis la suite dans son royaume. */
export function chapterLines(hero: string, withClue = true): Line[] {
    const c = CHAPTER[hero],
        f = foeOf(hero);
    if (!c || !f) return [];
    const out: Line[] = withClue ? clueLines(hero) : [];
    out.push(...c[0].map((t, i) => ({ who: NARRATOR, img: `chap_${hero}_${i + 1}`, text: L(t, c[1][i]) })));
    const cp = campOf(hero),
        foes = CAMPS[cp].foes,
        free = foes.filter((o) => o.faction === f.faction && isBeaten(o.hero)).length;
    if (free === 3) {
        const fa = FACTION[f.faction],
            left = foes.length - beatenCount(cp);
        out.push({
            who: NARRATOR,
            img: `libre_${f.faction}`,
            text: freeOf(cp)(fa.name, left),
            title: FREED_TITLE(),
        });
    }
    return titled(out, HERO_BY_ID[hero]?.name);
}

/** Rebondissement : les 18 héros vaincus, l'Éclipse se dévoile. */
export const REVEAL: Line[] = [
    {
        who: NARRATOR,
        img: 'histoire_ombre',
        text: L(
            'Le dernier fil tranché vibre, puis remonte vers le ciel. Le soleil, d’un coup, devient noir. Au sommet d’une tour que personne n’avait jamais vue, une silhouette lève les mains.',
            'The last cut thread quivers, then rises to the sky. All at once, the sun turns black. Atop a tower no one had ever seen, a figure raises her hands.',
        ),
    },
    {
        who: BOSS_ID,
        text: L(
            'Dix-huit héros, dix-huit fils tranchés… Tu as accompli exactement ce que j’attendais de toi.',
            'Eighteen heroes, eighteen severed threads… You have done exactly what I required of you.',
        ),
    },
    {
        who: BOSS_ID,
        text: L(
            'J’étais la gardienne du jour et de la nuit. J’ai arrêté le soleil, et vos guerres m’ont nourrie. Il ne me manquait qu’une chose : que quelqu’un abatte tous ceux qui auraient pu m’arrêter.',
            'I was the keeper of day and night. I stopped the sun, and your wars fed me. I lacked only one thing: someone to strike down everyone who could have stopped me.',
        ),
    },
    {
        who: NARRATOR,
        img: 'histoire_tour',
        text: L(
            'L’Éclipse t’attend. Elle commande aux six peuples… et ne laissera vivre aucun rival.',
            'The Eclipse awaits. She commands all six peoples… and will spare no rival.',
        ),
    },
];
/** Après la victoire contre l'Éclipse. */
export const EPILOGUE: Line[] = [
    {
        who: NARRATOR,
        img: 'histoire_aube',
        text: L(
            'L’Éclipse se brise comme un miroir. Les fils tombent du ciel en étincelles, et pour la première fois depuis sept lunes, le soleil se lève. Vraiment.',
            'The Eclipse shatters like a mirror. The threads fall from the sky in sparks, and for the first time in seven moons, the sun rises. Truly.',
        ),
    },
    {
        who: NARRATOR,
        img: 'histoire_fete',
        text: L(
            'Les fils tombés, les dix-huit héros se regardent en silence. Les guerres avaient été provoquées, mais leurs morts sont bien réels. Chacun repart enterrer les siens ; une trêve fragile tient, pour l’instant.',
            'With the threads fallen, the eighteen heroes look at one another in silence. The wars were provoked, but their dead are all too real. Each goes home to bury their own; a fragile truce holds, for now.',
        ),
    },
    {
        who: NARRATOR,
        img: 'histoire_champion',
        text: L(
            'Le Crépuscule est terminé. Les chroniques garderont ton nom, et le souvenir de ceux qui ont payé la victoire.',
            'The Twilight is over. The chronicles will keep your name, and remember those who paid for victory.',
        ),
    },
];

/** Rebondissement et épilogue de la campagne 2 (mêmes répliques que celles de la campagne 1 : narrateur ou boss). */
const bossLines = (ls: { img: string; text: string; boss?: boolean }[]): Line[] =>
    ls.map((l) => ({ who: l.boss ? BOSS2.id : NARRATOR, text: l.text, ...(l.img ? { img: l.img } : {}) }));
export const REVEAL_2: Line[] = bossLines(REVEAL2);
export const EPILOGUE_2: Line[] = bossLines(EPILOGUE2);
/** Rebondissement / épilogue de la campagne `c`. */
export const revealOf = (c: CampId) => titled(c === 2 ? REVEAL_2 : REVEAL, L('Révélation', 'Revelation'));
export const epilogueOf = (c: CampId) => titled(c === 2 ? EPILOGUE_2 : EPILOGUE, L('Épilogue', 'Epilogue'));
