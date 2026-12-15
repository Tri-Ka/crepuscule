// Grandes campagnes : des sous-campagnes (royaumes) ouvertes toutes à la fois, chacune avec ses étapes à la suite, puis
// les étapes finales (le boss), ouvertes une fois tous les royaumes finis. Crépuscule et Les Éclats en sont, et l'admin
// peut en créer d'autres (CampaignDef avec `parts`, voir campaign-defs.ts).
//
// Tout le contenu est en données (src/campagnes/crepuscule.ts, eclats.ts, retouches de l'admin) : boss, Cœur et Lueur,
// récompenses, récits, répliques, cartes. Ce module en tire les règles :
//   - une étape d'un royaume s'ouvre quand la précédente est gagnée ; les étapes finales quand tous les royaumes le sont ;
//   - la 1re victoire d'une étape rapporte sa récompense (WIN_GEMS gemmes, ses paquets, sa carte) ; on peut la rejouer
//     sans nouvelle récompense ;
//   - chaque texte (récit, réplique) est écrit tel qu'il sera lu : aucune phrase n'est calculée selon la progression.
//
// Progression : localStorage, une clé par campagne (« crepuscule.campagne », « crepuscule.campagne2 », puis
// « crepuscule.campagne.<id> »), synchronisée avec le compte. Les identifiants d'étape sont uniques dans tout le jeu
// (à Crépuscule et aux Éclats, ce sont ceux des héros affrontés) : les fonctions qui prennent une étape retrouvent
// seules sa campagne (campOf).

import type { Faction } from '../types.ts';
import { FACTION } from '../factions.ts';
import { HERO_BY_ID, type Hero } from '../heroes.ts';
import { HERO_LOSE_REPLIES, HERO_WIN_REPLIES, VICTORY_LINES } from './victory-replies.ts';
import { CAMPAIGN_DECKS } from '../campaign-decks.ts';
import { STORY_BOSS_DECKS } from '../story-boss-decks.ts';
import { BOSS_DECK } from '../campaign-boss.ts';
import { BOSS_DECK2 } from '../campaign-boss2.ts';
import { MYSTERY } from '../economy.ts';
import type { CampaignDef, ChapterDef, LineDef, PartDef, TauntDef, Txt } from '../campaign-defs.ts';
import crepuscule from '../campagnes/crepuscule.ts';
import eclats from '../campagnes/eclats.ts';
import { L } from '../i18n.ts';
import { CONFIG } from '../config.ts';
import { scheduleSync } from './account.ts';
import type { PackKind } from './collection.ts';

/** Identifiant d'une grande campagne (« crepuscule », « eclats », ou créée dans l'admin). */
export type CampId = string;

/** Grandes campagnes livrées avec le jeu. */
export const CODE_GRAND: CampaignDef[] = [crepuscule, eclats];

/** Campagne par défaut (étape inconnue). */
const FIRST: CampId = crepuscule.id;

/** Clé de sauvegarde d'une campagne (toutes les clés « crepuscule.* » sont synchronisées avec le compte). */
export const campKey = (c: CampId): string =>
    c === 'crepuscule' ? 'crepuscule.campagne' : c === 'eclats' ? 'crepuscule.campagne2' : `crepuscule.campagne.${c}`;

/** Une étape de grande campagne, vue du jeu : le boss à affronter et sa place dans la campagne. */
export interface Foe {
    /** identifiant de l'étape (progression, récompense) */
    id: string;
    /** héros adverse */
    hero: string;
    /** peuple du royaume (paquets offerts, couleurs) ; pour une étape finale, celui du boss */
    faction: Faction;
    /** rang dans le royaume (0 = la première étape) ; 3 = étape finale */
    level: number;
    camp: CampId;
    /** royaume (null : étape finale) */
    part: string | null;
    chapter: ChapterDef;
}

/** Une grande campagne prête à jouer. */
export interface Grand {
    def: CampaignDef;
    parts: PartDef[];
    /** étapes des royaumes, royaume après royaume */
    foes: Foe[];
    /** étapes finales */
    finale: Foe[];
    /** le boss final (dernière étape finale) */
    boss: Foe;
}

/** Grandes campagnes jouables, dans l'ordre d'affichage. */
export const CAMPS: Record<CampId, Grand> = {};
/** Toutes les étapes, par identifiant. */
const FOE_BY_ID = new Map<string, Foe>();

/** Étapes d'un royaume ou étapes finales, prêtes à jouer. */
function foesOf(def: CampaignDef, part: PartDef | null, chapters: ChapterDef[]): Foe[] {
    return chapters.map((chapter, i) => ({
        id: chapter.id,
        hero: chapter.foe,
        faction: part?.faction ?? HERO_BY_ID[chapter.foe]?.faction ?? 'humains',
        level: part ? i : 3,
        camp: def.id,
        part: part?.id ?? null,
        chapter,
    }));
}

/**
 * Remplace les grandes campagnes jouables (au chargement, puis après chaque retouche de l'admin).
 *
 * @param defs  campagnes à sous-campagnes, dans l'ordre d'affichage (brouillons déjà écartés)
 */
export function setGrandCampaigns(defs: CampaignDef[]): void {
    for (const id of Object.keys(CAMPS)) delete CAMPS[id];
    FOE_BY_ID.clear();

    for (const def of defs) {
        const parts = def.parts ?? [];
        const foes = parts.flatMap((part) => foesOf(def, part, part.chapters));
        const finale = foesOf(def, null, def.finale ?? []);
        const last = finale.at(-1) ?? foes.at(-1);
        if (!last) continue;

        CAMPS[def.id] = { def, parts, foes, finale, boss: last };
        for (const foe of [...foes, ...finale]) FOE_BY_ID.set(foe.id, foe);
    }
}

setGrandCampaigns(CODE_GRAND);

/** Identifiants des grandes campagnes, dans l'ordre. */
export const grandIds = (): CampId[] => Object.keys(CAMPS);

/** Toutes les étapes des royaumes, toutes campagnes confondues. */
export const allFoes = (): Foe[] => Object.values(CAMPS).flatMap((c) => c.foes);

/** Étapes finales de toutes les campagnes. */
export const allBosses = (): Foe[] => Object.values(CAMPS).flatMap((c) => c.finale);

/** L'étape de grande campagne qui porte cet identifiant, ou null. */
export const foeOf = (id: string): Foe | null => FOE_BY_ID.get(id) ?? null;

/** Royaume d'une campagne. */
export const partOf = (c: CampId, part: string): PartDef | undefined => CAMPS[c]?.parts.find((p) => p.id === part);

/** Étapes d'un royaume. */
export const partFoes = (c: CampId, part: string): Foe[] => CAMPS[c]?.foes.filter((o) => o.part === part) ?? [];

/** Héros d'histoire sans deck à lui : il reprend celui d'un héros proche (même peuple, même niveau de menace). */
const DECK_ALIAS: Record<string, string> = { sq_general: 'sq_osric' };

/** Deck de l'adversaire. `boss` : chapitre final d'une histoire → son deck de boss s'il en a un. Ailleurs (campagne, chapitres
 *  ordinaires, défis), le deck de campagne passe d'abord : Brunnar, boss final des Dragons, garde son deck normal en campagne. */
export const foeDeck = (hero: string, boss = false): string[] => {
    const id = DECK_ALIAS[hero] ?? hero;
    const base = id === 'x_eclipse' ? BOSS_DECK : id === 'x_reflet' ? BOSS_DECK2 : CAMPAIGN_DECKS[id];

    return (boss ? (STORY_BOSS_DECKS[id] ?? base) : (base ?? STORY_BOSS_DECKS[id])) ?? [];
};

/** Deck du boss d'une étape : celui réglé dans l'étape, sinon le deck habituel de ce héros. */
export const stepDeck = (foe: Foe): string[] => (foe.chapter.deck?.length ? foe.chapter.deck : foeDeck(foe.hero));

/** Campagne d'une étape ; la première si inconnue. */
export const campOf = (id: string): CampId => foeOf(id)?.camp ?? FIRST;

/** Le boss final d'une campagne, en tant que héros. */
export const bossOf = (c: CampId): Hero => HERO_BY_ID[CAMPS[c]?.boss.hero ?? 'x_eclipse'];

/** L'étape est-elle une étape finale (le boss, après tous les royaumes) ? */
export const isFinale = (id: string): boolean => {
    const f = foeOf(id);

    return !!f && !f.part;
};

/** Le héros adverse est-il le boss final d'une campagne ? (halo, musique, réplique du joueur) */
export const isBossId = (hero: string): boolean => allBosses().some((f) => f.hero === hero);

// ---------- progression ----------

interface Progress {
    beaten: Record<string, string>;
    rewarded: Record<string, boolean>;
    seen?: Record<string, boolean>;
}

function load(c: CampId = FIRST): Progress {
    try {
        const p = JSON.parse(localStorage.getItem(campKey(c)) ?? 'null') as Progress | null;
        if (p && p.beaten && p.rewarded) return p;
    } catch {
        /* ignoré */
    }

    return { beaten: {}, rewarded: {} };
}

function save(p: Progress, c: CampId = FIRST) {
    try {
        localStorage.setItem(campKey(c), JSON.stringify(p));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

export const isBeaten = (id: string) => !!load(campOf(id)).beaten[id];
/** Date (ISO) de la première victoire de cette étape, ou null. */
export const beatenAt = (id: string): string | null => load(campOf(id)).beaten[id] ?? null;
/** Récompense de la 1re victoire déjà prise ? */
export const isRewarded = (id: string) => !!load(campOf(id)).rewarded[id];
/** 1re étape de chaque royaume toujours ouverte ; les suivantes une fois la précédente gagnée. */
export const isUnlocked = (id: string) => isUnlockedBy(id, isBeaten);

/** Même règle, avec « déjà gagnée ? » fourni par l'appelant (le serveur lit ses propres notes). */
export function isUnlockedBy(id: string, beaten: (id: string) => boolean): boolean {
    const f = foeOf(id);
    if (!f) return false;
    const camp = CAMPS[f.camp];
    if (!f.part) {
        // étape finale : tous les royaumes finis, et les étapes finales d'avant
        const before = camp.finale.slice(0, camp.finale.indexOf(f));

        return [...camp.foes, ...before].every((o) => beaten(o.id));
    }
    if (f.level === 0) return true;

    return beaten(partFoes(f.camp, f.part)[f.level - 1].id);
}

/** Étapes des royaumes déjà gagnées. */
export const beatenCount = (c: CampId = FIRST) => (CAMPS[c]?.foes ?? []).filter((f) => isBeaten(f.id)).length;

/** Scènes racontées une seule fois (« intro », « reveal », « k_<royaume> »…) : vues ou pas, puis notées comme vues. */
export const wasSeen = (k: string, c: CampId = FIRST) => !!load(c).seen?.[k];

export function markSeen(k: string, c: CampId = FIRST) {
    const p = load(c);
    (p.seen ??= {})[k] = true;
    save(p, c);
}

// ---------- récompenses ----------

/** Récompense de la 1re victoire d'une étape. */
export interface CampReward {
    packs: PackKind[];
    card: string | null;
    faction: Faction;
    /** gemmes réglées dans l'étape (sinon les gemmes d'une victoire) */
    gems?: number;
}

/** Cartes exclusives des boss finals : étape → carte (jamais en pack ; voir src/cards/defis.ts). */
export const bossCards = (): Record<string, string> =>
    Object.fromEntries(allBosses().flatMap((f) => (f.chapter.reward.card ? [[f.id, f.chapter.reward.card]] : [])));

/** Récompense de la 1re victoire d'une étape (paquets, carte), ou null si ce n'en est pas une.
 *  Partagée avec le serveur, qui la recalcule lui-même. */
export function campaignReward(id: string): CampReward | null {
    const f = foeOf(id);
    if (!f) return null;
    const r = f.chapter.reward;
    const kind: PackKind = r.mystery ? MYSTERY : f.faction;
    const count = r.packs ?? (r.pack ? 1 : 0);

    return {
        packs: Array.from({ length: count }, () => kind),
        card: r.card ?? null,
        faction: f.faction,
        ...(r.gems !== undefined ? { gems: r.gems } : {}),
    };
}

/** Victoire dans une étape : notée ; rend la récompense si c'est la première fois (sinon null). */
export function winAgainst(id: string): CampReward | null {
    const f = foeOf(id);
    if (!f) return null;
    const c = f.camp,
        p = load(c);
    p.beaten[id] ??= new Date().toISOString();
    let reward: CampReward | null = null;
    if (!p.rewarded[id]) {
        p.rewarded[id] = true;
        reward = campaignReward(id);
    }
    save(p, c);

    return reward;
}

// ---------- récits ----------

export interface Line {
    who: string;
    text: string;
    me?: boolean;
    /** illustration au-dessus de la bulle */ img?: string;
    /** courte narration glissée entre les répliques, écrite sans nom ni guillemets dans le livre */ aside?: boolean;
    /** chroniqueur : titre de la page du livre (royaume, héros, « Épilogue »…) ; sans titre, « ✦ ✦ ✦ » */ title?: string;
    /** chroniqueur : héros montré en médaillon à la place de l'illustration (nouveau héros débloqué) */ hero?: string;
}

export const NARRATOR = 'narrateur';

/** Texte dans la langue du joueur (les corrections de la page Textes s'appliquent aussi). */
export const tr = (t: Txt | undefined): string =>
    // anglais pas encore traduit : le français
    t ? L(t.fr, t.en || t.fr) : '';

/** Réplique des données → réplique du jeu. */
const lineOf = (l: LineDef): Line => ({
    who: l.who || NARRATOR,
    text: tr(l.text),
    ...(l.img ? { img: l.img } : {}),
    ...(l.title ? { title: tr(l.title) } : {}),
});

/** Paragraphes écrits (les lignes laissées vides dans l'éditeur ne sont pas racontées). */
const said = (lines: LineDef[] | undefined): LineDef[] => (lines ?? []).filter((l) => l.text.fr || l.text.en || l.img);

/** Donne un titre aux pages du chroniqueur qui n'en ont pas encore. */
export const titled = (lines: Line[], title?: string): Line[] =>
    title ? lines.map((l) => (l.who === NARRATOR && !l.title ? { ...l, title } : l)) : lines;

/** Quelques mots du boss selon son rang (feuille de campagne). */
export const LEVEL_NAME = [
    L('Normal', 'Normal'),
    L('Coriace', 'Tough'),
    L('Redoutable', 'Fearsome'),
    L('Légendaire', 'Legendary'),
];

/** Nom du rang d'une étape (au-delà du 3e boss d'un royaume : « Redoutable »). */
export const levelName = (foe: Foe): string => LEVEL_NAME[foe.part ? Math.min(foe.level, 2) : 3];

/** Difficulté d'une étape : Cœur et Lueur max du boss (d'après ses réglages), puis la note de l'étape (« deck d'élite »). */
export const levelText = (foe: Foe): string => stepLevelText(foe.chapter);

/** Difficulté d'une étape, d'après ses réglages (toutes les campagnes, à royaumes ou à étapes). */
export const stepLevelText = (
    step: Pick<ChapterDef, 'heart' | 'mana' | 'note' | 'playerHeart' | 'playerMana'>,
): string => {
    const { heart, mana, note, playerHeart, playerMana } = step;
    return [
        L(`Cœur ${heart ?? CONFIG.HEART}`, `Heart ${heart ?? CONFIG.HEART}`),
        mana ? L(`Lueur max ${CONFIG.MAX_MANA + mana}`, `max Glimmer ${CONFIG.MAX_MANA + mana}`) : '',
        playerHeart ? L(`ton Cœur ${playerHeart}`, `your Heart ${playerHeart}`) : '',
        playerMana
            ? L(`ta Lueur max ${CONFIG.MAX_MANA + playerMana}`, `your max Glimmer ${CONFIG.MAX_MANA + playerMana}`)
            : '',
        tr(note),
    ]
        .filter(Boolean)
        .join(' · ');
};

/** Dialogue du début de combat : pique du boss, réponse du héros du joueur (selon son peuple), riposte. */
export function introLines(id: string, myHero: string): Line[] {
    const f = foeOf(id);
    const duel = f ? duelLines(f.hero, f.chapter.taunt, myHero) : [];

    return duel.length ? duel : [{ who: f?.hero ?? id, text: L('En garde !', 'En garde!') }];
}

/**
 * Duel d'ouverture d'une étape (toutes les campagnes) : pique du boss, réponse du héros du joueur selon son peuple,
 * riposte. Les textes laissés vides sont sautés ; rien d'écrit : aucune ligne.
 *
 * @param boss    héros adverse
 * @param taunt   duel réglé dans l'admin
 * @param myHero  héros du joueur
 */
export function duelLines(boss: string, taunt: TauntDef | undefined, myHero: string): Line[] {
    if (!taunt) return [];
    const written = (t: Txt | undefined): t is Txt => !!t && !!(t.fr || t.en);
    const mine = taunt.replies?.[HERO_BY_ID[myHero]?.faction ?? 'humains'];
    const out: Line[] = [];
    if (written(taunt.open)) out.push({ who: boss, text: tr(taunt.open) });
    if (written(mine)) out.push({ who: myHero, me: true, text: tr(mine) });
    if (written(taunt.back)) out.push({ who: boss, text: tr(taunt.back) });

    return out;
}

/**
 * Réponse du héros du joueur au dernier mot du boss, après une victoire ou une défaite : celle écrite dans l'admin
 * pour son peuple, sinon une réplique au hasard de la réserve de son peuple (src/game/victory-replies.ts).
 *
 * @param id      étape
 * @param myHero  héros du joueur
 * @param won     le joueur a gagné
 */
export function endReply(id: string, myHero: string, won: boolean): Line | null {
    const f = foeOf(id);

    return f ? heroEndReply(f.chapter, myHero, won) : null;
}

/**
 * Réponse du héros du joueur au dernier mot du boss (toutes les campagnes) : celle écrite pour son peuple dans l'étape,
 * sinon une réplique au hasard de la réserve de son peuple.
 *
 * @param step    réglages de l'étape (réponses par peuple)
 * @param myHero  héros du joueur
 * @param won     le joueur a gagné
 */
export function heroEndReply(step: Pick<ChapterDef, 'winReplies' | 'loseReplies'>, myHero: string, won: boolean): Line {
    const people = HERO_BY_ID[myHero]?.faction ?? 'humains';
    const own = (won ? step.winReplies : step.loseReplies)?.[people];
    if (own && (own.fr || own.en)) return { who: myHero, me: true, text: tr(own) };
    const pool = won ? HERO_WIN_REPLIES : HERO_LOSE_REPLIES;
    const [fr, en] = pick(pool[people] ?? pool.autre);

    return { who: myHero, me: true, text: L(fr, en) };
}

/** Mot de fin du boss : vaincu (le joueur gagne) ou vainqueur. */
export function endLine(id: string, playerWon: boolean): Line | null {
    const f = foeOf(id);
    const l = f ? (playerWon ? f.chapter.win : f.chapter.lose) : null;
    if (!f || !l || !(l.text.fr || l.text.en)) return null;

    return { who: l.who || f.hero, text: tr(l.text) };
}

/** Un élément au hasard d'une liste. */
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** Une ligne de victoire au hasard, avec les noms du vainqueur et du perdant. */
function victoryLine(winner: string, loser: string): string {
    const [fr, en] = pick(VICTORY_LINES);
    const fill = (t: string) => t.replaceAll('{v}', winner).replaceAll('{p}', loser);

    return L(fill(fr), fill(en));
}

/**
 * Page du conteur montrée juste avant la partie, après le duel d'ouverture : l'illustration du combat (toutes les
 * campagnes). Rien quand l'étape n'a pas d'illustration de combat.
 *
 * @param img     illustration du combat (réglée dans l'admin)
 * @param myHero  héros du joueur
 * @param boss    héros adverse
 */
export function battleOpening(img: string | undefined, myHero: string, boss: string): Line[] {
    if (!img) return [];
    const me = HERO_BY_ID[myHero]?.name ?? '',
        foe = HERO_BY_ID[boss]?.name ?? '';

    return [
        {
            who: NARRATOR,
            img,
            title: L('Le combat', 'The battle'),
            text: L(`${me} affronte ${foe}.`, `${me} faces ${foe}.`),
        },
    ];
}

/** Ligne de narration « X a vaincu Y » (au hasard), entre l'échange du combat et le dernier mot du vaincu. */
export function wonLine(myHero: string, boss: string): Line {
    return {
        who: NARRATOR,
        aside: true,
        text: victoryLine(HERO_BY_ID[myHero]?.name ?? '', HERO_BY_ID[boss]?.name ?? ''),
    };
}

/**
 * Le combat d'une étape gagnée, pour le relire : l'échange du début (pique du boss, réponse du héros, riposte),
 * une ligne de narration (« X a vaincu Y. »), le mot de défaite du boss et la réponse du héros.
 *
 * @param id      étape
 * @param myHero  héros du joueur (sa réponse dépend de son peuple)
 */
export function battleLines(id: string, myHero: string): Line[] {
    const end = endLine(id, true);
    // entre l'échange et le mot du vaincu : qui a gagné
    const won = wonLine(myHero, foeOf(id)?.hero ?? '');

    const reply = endReply(id, myHero, true);
    // l'illustration du combat, posée sur la 1re réplique : la page du livre la reprend (sinon, celle du récit d'avant)
    const img = foeOf(id)?.chapter.battleImg;
    const intro = introLines(id, myHero).map((l, i) => (i === 0 && img ? { ...l, img } : l));

    return [...intro, won, ...(end ? [end] : []), ...(reply ? [reply] : [])];
}

/** Page illustrée du prologue (1re ouverture de la campagne, puis bouton « Histoire »). */
export interface Page {
    img: string;
    title: string;
    text: string;
}

/** Pages du prologue d'une campagne. */
export const introOf = (c: CampId): Page[] =>
    said(CAMPS[c]?.def.intro).map((l) => ({ img: l.img ?? '', title: tr(l.title), text: tr(l.text) }));

/** Récit d'arrivée dans un royaume (1re visite), titré du nom du royaume. */
export const arrivalLines = (c: CampId, part: string): Line[] => {
    const p = partOf(c, part);

    return p ? titled(said(p.arrival).map(lineOf), tr(p.title)) : [];
};

/** Nom d'un boss (titre des pages qui le racontent). */
const foeName = (f: Foe) => tr(f.chapter.title) || HERO_BY_ID[f.hero]?.name || f.hero;

/** Titre des pages qui racontent une étape (nom du chapitre, sinon du boss). */
export const foeTitle = (id: string): string => {
    const f = foeOf(id);

    return f ? foeName(f) : '';
};

/** Récit avant le 1er combat d'une étape (avec sa scène illustrée). */
export const contextLines = (id: string): Line[] => {
    const f = foeOf(id);

    return f ? titled(said(f.chapter.before).map(lineOf), foeName(f)) : [];
};

/** Rang de libération d'une étape (1 = la première gagnée), d'après les dates de victoire. */
function freedRank(id: string) {
    const c = campOf(id),
        b = load(c).beaten;
    const order = Object.keys(b)
        .filter((h) => CAMPS[c].foes.some((f) => f.id === h))
        .sort((x, y) => b[x].localeCompare(b[y]));
    const i = order.indexOf(id);

    return i < 0 ? order.length + 1 : i + 1;
}

/** Chapitres pas encore racontés d'un royaume : ses étapes gagnées, dans l'ordre des victoires. */
export const pendingChapters = (c: CampId, part: string) =>
    partFoes(c, part)
        .filter((o) => isBeaten(o.id) && !wasSeen(`chap_${o.id}`, c))
        .map((o) => o.id)
        .sort((x, y) => freedRank(x) - freedRank(y));

/** Le chapitre d'une étape gagnée : la suite dans le royaume, puis l'épilogue du royaume après sa dernière victoire
 *  (une seule fois, même quand le récit du royaume est rejoué en entier). */
export function chapterLines(id: string): Line[] {
    const f = foeOf(id);
    if (!f || !f.part) return [];
    const out = said(f.chapter.after).map(lineOf);
    const foes = partFoes(f.camp, f.part);
    const lastWin = foes.every((o) => isBeaten(o.id)) && foes.every((o) => freedRank(o.id) <= freedRank(id));
    if (lastWin) out.push(...said(partOf(f.camp, f.part)!.freed).map(lineOf));

    return titled(out, foeName(f));
}

/** Rebondissement (les étapes finales s'ouvrent) et épilogue d'une campagne. */
export const revealOf = (c: CampId) => titled(said(CAMPS[c]?.def.reveal).map(lineOf), L('Révélation', 'Revelation'));
export const epilogueOf = (c: CampId) => titled(said(CAMPS[c]?.def.epilogue).map(lineOf), L('Épilogue', 'Epilogue'));

/** Toutes les images d'une grande campagne (couverture, cartes, récits, trophées), pour les charger avant de l'ouvrir. */
export function grandArtKeys(c: CampId): string[] {
    const def = CAMPS[c]?.def;
    if (!def) return [];
    const steps = [...CAMPS[c].foes, ...CAMPS[c].finale].map((f) => f.chapter);
    const lines = [
        ...def.intro,
        ...(def.reveal ?? []),
        ...def.epilogue,
        ...CAMPS[c].parts.flatMap((p) => [...p.arrival, ...(p.freed ?? [])]),
        ...steps.flatMap((s) => [...s.before, ...s.after, s.win, s.lose]),
    ];
    const keys = [
        def.cover,
        ...CAMPS[c].parts.map((p) => p.map),
        ...lines.map((l) => l?.img),
        ...steps.flatMap((s) => [s.img, s.battleImg, s.trophy]),
    ];

    return [...new Set(keys.filter((k): k is string => !!k))];
}
