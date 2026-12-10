// Histoires de faction, indépendantes de la campagne. Un peuple peut en avoir plusieurs : chacune a son identifiant
// (la première porte le nom du peuple, les suivantes un autre, ex. « humains_2 »), qui préfixe ses chapitres et ses
// illustrations (hist_humains_2_1, couv_hist_humains_2…). Pour en ajouter une : un fichier story-<nom>.ts écrit avec
// story({ id: 'humains_2', faction: 'humains', … }), puis STORIES.humains_2 = … plus bas. Elle apparaît d'elle-même
// dans Campagne → Campagnes de faction → son peuple.
import type { Hero } from '../heroes.ts';
import { L, LANG, pairOf } from '../i18n.ts';
import { narrationKey } from './narration-key.ts';
import type { Faction } from '../types.ts';
import { CODE_GRAND, NARRATOR, isBeaten, setGrandCampaigns, type Line } from './campaign.ts';
import {
    setStoryArt,
    stepsOf,
    type CampaignDef,
    type ChapterDef,
    type LineDef,
    type RewardDef,
    type TauntDef,
    type Txt,
} from '../campaign-defs.ts';
import { MYSTERY } from '../economy.ts';
import type { PackKind } from './collection.ts';
import { HIDDEN_HEROES } from '../heroes.ts';
import { isCodeHero } from '../hero-data.ts';
import { CODE_CAMPAIGNS } from '../campagnes/index.ts';
import { scheduleSync } from './account.ts';
import { setMutedTexts, setTextVoices } from './narration.ts';

export interface StoryChapter {
    id: string;
    title: string;
    pitch: string;
    tale: string;
    foe: string;
    heart?: number;
    mana?: number;
    /** Cœur et Lueur max en plus du joueur (malus ou bonus de l'étape) */
    playerHeart?: number;
    playerMana?: number;
    before: Line[];
    win: Line;
    lose: Line;
    scene?: Line;
    /** récompense de la 1re victoire : mêmes réglages que les étapes des campagnes à royaumes */
    reward: RewardDef;
    trophy: string;
    /** illustration de l'étape (campagnes de l'admin) ; sinon hist_<histoire>_ch<n> */
    img?: string;
    /** illustration du combat, en tête des répliques dans le livre une fois l'étape gagnée */
    battleImg?: string;
    /** note de difficulté (fiche du boss) */
    note?: Txt;
    /** duel d'ouverture : pique du boss, réponse du héros du joueur selon son peuple, riposte */
    taunt?: TauntDef;
    /** réponses du héros du joueur au dernier mot du boss, selon son peuple (absentes : au hasard) */
    winReplies?: ChapterDef['winReplies'];
    loseReplies?: ChapterDef['loseReplies'];
    /** deck du boss imposé depuis l'admin */
    deck?: string[];
    /** place sur la carte de la campagne (0 à 1) */
    pos?: { x: number; y: number };
    /** place sur la carte en hauteur (téléphone tenu droit) ; absente : `pos` */
    posTall?: { x: number; y: number };
}
export interface FactionStory {
    /**
     * Identifiant de l'histoire : préfixe de ses chapitres et de ses illustrations (hist_<id>_ch1, couv_hist_<id>…).
     * La première histoire d'un peuple porte le nom du peuple (« humains ») ; les suivantes un autre (« humains_2 »).
     */
    id: string;
    faction: Faction;
    /**
     * Héros cachés débloqués en finissant cette histoire. Sans liste, la première histoire d'un peuple débloque les
     * héros cachés de ce peuple qu'aucune autre histoire ne réclame.
     */
    unlocks?: string[];
    title: string;
    pitch: string;
    intro: Line[];
    chapters: StoryChapter[];
    epilogue: Line[];
    titleReward: string;
    /** campagne générale : tout héros peut la mener (faction ne sert alors qu'au décor par défaut) */
    general?: boolean;
    /** héros jouables imposés (sinon la règle du code, puis tous ceux du peuple) */
    heroes?: string[];
    /** carte de la campagne (clé d'image) où les étapes sont posées */
    map?: string;
    /** carte en hauteur (téléphone tenu droit) ; absente : `map`, recadrée au centre */
    mapTall?: string;
}
/** Toutes les campagnes jouables, par identifiant : les données de src/campagnes/, puis les retouches et créations de l'admin. */
export const STORIES: Record<string, FactionStory> = {};

export const allStories = () => Object.values(STORIES);

/** Histoires d'un peuple, dans l'ordre où elles ont été ajoutées (la première porte le nom du peuple). */
export const storiesOf = (faction: Faction) =>
    allStories().filter((story) => !story.general && story.faction === faction);

/**
 * Images d'une campagne : celles nommées dans ses données (prologue, étapes, répliques, épilogue, carte, trophées),
 * la couverture couv_hist_<id> et les noms d'usage hist_<id>_… des campagnes d'origine.
 */
export function storyArtKeys(story: FactionStory): string[] {
    const lines = [
        ...story.intro,
        ...story.epilogue,
        ...story.chapters.flatMap((c) => [...c.before, c.win, c.lose, c.scene]),
    ];
    const legacy = [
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
    ];

    return [
        ...new Set([
            `couv_hist_${story.id}`,
            ...legacy.map((k) => `hist_${story.id}_${k}`),
            ...lines.map((l) => l?.img),
            ...story.chapters.flatMap((c) => [c.img, c.battleImg, c.trophy]),
            story.map,
            story.mapTall,
        ]),
    ].filter((k): k is string => !!k);
}

/** Campagnes générales (tout héros), créées depuis l'admin. */
export const generalStories = () => allStories().filter((story) => story.general);

/** Chapitres gagnés sur l'ensemble des histoires données, et leur nombre total. */
export function storiesProgress(stories: FactionStory[]): { won: number; total: number } {
    const chapters = stories.flatMap((story) => story.chapters);
    return { won: chapters.filter((chapter) => storyWon(chapter.id)).length, total: chapters.length };
}

export const storyForChapter = (id?: string) => allStories().find((s) => s.chapters.some((c) => c.id === id));
export const storyChapter = (id?: string) => storyForChapter(id)?.chapters.find((c) => c.id === id);

/** Un personnage affronté dans le récit reste un adversaire sous ses autres formes jouables. */
/** Héros jouables imposés par le récit (champ heroes des données) ; sans liste, tout héros du peuple non adversaire. */
export const storyHeroAllowed = (story: FactionStory, heroId: string) => {
    return !story.heroes?.length || story.heroes.includes(heroId);
};

export function isStoryOpponent(story: FactionStory, heroId: string): boolean {
    const characterId = heroId === 'h_varn_repenti' ? 'h_varn' : heroId;
    return story.chapters.some((chapter) => chapter.foe === characterId);
}
/** Ce héros peut-il mener cette histoire ? (peuple de l'histoire, permis par le récit, pas l'un de ses adversaires) */
export const storyHeroFits = (story: FactionStory, hero: Hero) =>
    (story.general || hero.faction === story.faction) &&
    storyHeroAllowed(story, hero.id) &&
    !isStoryOpponent(story, hero.id);
const KEY = 'crepuscule.histoires';
function load(): Record<string, string> {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '{}') || {};
    } catch {
        return {};
    }
}
export const storyWon = (id: string) => !!load()[id];
export const storyOpen = (story: FactionStory, i: number) => storyOpenBy(story, i, storyWon);
/** Même règle, avec « déjà gagné ? » fourni par l'appelant (le serveur lit ses propres notes). */
export const storyOpenBy = (story: FactionStory, i: number, won: (id: string) => boolean) =>
    i === 0 || won(story.chapters[i - 1].id);
/** Récompense de la 1re victoire d'un chapitre (gemmes, pack du peuple, carte, titre), ou null si le chapitre n'existe pas.
 *  Partagée avec le serveur, qui la recalcule lui-même. */
export function chapterReward(
    id: string,
): { gems: number; packs: PackKind[]; card: string | null; title: string | null } | null {
    const story = storyForChapter(id);
    const chapter = story?.chapters.find((c) => c.id === id);
    if (!story || !chapter) return null;
    const reward = chapter.reward;
    // paquets : « packs » (nombre) ou l'ancien « pack » (un seul) ; mystère, ou ceux du peuple de l'histoire
    // (une histoire générale n'a pas de peuple : ses paquets sont mystère)
    const kind: PackKind = reward.mystery || story.general ? MYSTERY : story.faction;
    return {
        gems: reward.gems ?? 0,
        packs: Array.from({ length: reward.packs ?? (reward.pack ? 1 : 0) }, () => kind),
        card: reward.card ?? null,
        title: reward.title ? story.titleReward : null,
    };
}

/** Chapitre gagné : noté (et le titre posé) ; rend la récompense la première fois. Gemmes, pack et carte sont encaissés
 *  par l'écran de fin de partie (claimReward : en ligne, c'est le serveur qui les donne). */
export function winStory(id: string) {
    const story = storyForChapter(id);
    if (!story) return null;
    const i = story.chapters.findIndex((c) => c.id === id);
    if (i < 0 || !storyOpen(story, i) || storyWon(id)) return null;
    const p = load();
    p[id] = new Date().toISOString();
    try {
        localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
        /* ignoré */
    }
    scheduleSync();
    const reward = chapterReward(id)!;
    if (reward.card && reward.title) {
        try {
            if (!localStorage.getItem('crepuscule.titre')) localStorage.setItem('crepuscule.titre', id);
        } catch {
            /* ignoré */
        }
    }
    return reward;
}

/**
 * L'histoire qui débloque ce héros caché : celle qui le nomme dans `unlocks`, sinon la première histoire de son peuple.
 */
export function storyUnlocking(hero: Hero): FactionStory | undefined {
    return allStories().find((story) => story.unlocks?.includes(hero.id)) ?? STORIES[hero.faction];
}

/** Étape de campagne qui débloque un héros : sa clé de récompense (story:<étape> ou campaign:<étape>) et son nom. */
export interface HeroSource {
    key: string;
    campaign: Txt;
    step: Txt;
}

/** Héros → étapes qui l'offrent (récompense « heroes » des étapes), recalculé à chaque application des campagnes. */
const HERO_SOURCES = new Map<string, HeroSource[]>();

/** Note les héros offerts par chaque étape des campagnes jouables. */
function setHeroSources(defs: CampaignDef[]): void {
    HERO_SOURCES.clear();
    for (const def of defs) {
        const kind = def.parts?.length ? 'campaign' : 'story';
        for (const step of stepsOf(def))
            for (const hero of step.reward.heroes ?? []) {
                const list = HERO_SOURCES.get(hero) ?? [];
                list.push({ key: `${kind}:${step.id}`, campaign: def.title, step: step.title });
                HERO_SOURCES.set(hero, list);
            }
    }
}

/**
 * Étapes qui débloquent un héros verrouillé. Un héros qu'aucune étape n'offre garde l'ancienne règle : la dernière
 * étape de l'histoire qui le nomme dans `unlocks`, sinon de l'histoire de son peuple (jamais de héros reperdu).
 */
export function heroSources(hero: Hero): HeroSource[] {
    const own = HERO_SOURCES.get(hero.id);
    if (own?.length) return own;
    // un héros créé dans l'admin n'a que les étapes qui l'offrent vraiment
    if (!isCodeHero(hero.id)) return [];
    const story = storyUnlocking(hero);
    const last = story?.chapters.at(-1);

    return story && last
        ? [
              {
                  key: `story:${last.id}`,
                  campaign: pairOf(story.title),
                  step: pairOf(last.title),
              },
          ]
        : [];
}

/** Héros verrouillés que la 1re victoire de cette étape débloque (clé story:<étape> ou campaign:<étape>). */
export const heroesOfferedBy = (key: string): Hero[] =>
    HIDDEN_HEROES.filter((hero) => heroSources(hero).some((s) => s.key === key));

/** Une étape gagnée, d'après sa clé de récompense. */
const stepWon = (key: string): boolean =>
    key.startsWith('story:') ? storyWon(key.slice(6)) : isBeaten(key.slice(key.indexOf(':') + 1));

/** Héros jouable : disponible d'emblée, ou débloqué par une étape gagnée. */
export const heroUnlocked = (hero: Hero) => heroUnlockedBy(hero, stepWon);
/** Même règle, avec « étape gagnée ? » (par clé de récompense) fourni par l'appelant (le serveur lit ses notes). */
export function heroUnlockedBy(hero: Hero, won: (key: string) => boolean): boolean {
    return !hero.hidden || heroSources(hero).some((s) => won(s.key));
}

// ---------- campagnes réglées depuis l'admin ----------

/** Texte dans la langue du joueur (les corrections de la page Textes s'appliquent aussi). */
const tr = (t: Txt | undefined): string =>
    // anglais pas encore traduit : le français
    t ? L(t.fr, t.en || t.fr) : '';

const lineOf = ({ who, text, title, ...rest }: LineDef): Line => ({
    ...rest,
    who: who || NARRATOR,
    text: tr(text),
    ...(title ? { title: tr(title) } : {}),
});

/** Histoire jouable à partir d'une campagne de l'admin. */
export function storyFromDef(def: CampaignDef): FactionStory {
    return {
        id: def.id,
        faction: def.faction ?? 'humains',
        general: !def.faction,
        heroes: def.heroes,
        map: def.map,
        mapTall: def.mapTall,
        unlocks: def.unlocks,
        title: tr(def.title),
        pitch: tr(def.pitch),
        titleReward: tr(def.titleReward),
        intro: def.intro.map(lineOf),
        epilogue: def.epilogue.map(lineOf),
        chapters: def.chapters.map((c): StoryChapter => {
            const after = c.after.filter((l) => l.text.fr || l.text.en || l.img);
            return {
                id: c.id,
                title: tr(c.title),
                pitch: tr(c.pitch),
                tale: tr(c.tale),
                foe: c.foe,
                heart: c.heart,
                mana: c.mana,
                playerHeart: c.playerHeart,
                playerMana: c.playerMana,
                deck: c.deck,
                img: c.img,
                battleImg: c.battleImg,
                note: c.note,
                taunt: c.taunt,
                winReplies: c.winReplies,
                loseReplies: c.loseReplies,
                pos: c.pos,
                posTall: c.posTall,
                before: c.before.map(lineOf),
                win: lineOf(c.win),
                lose: lineOf(c.lose),
                scene: after.length
                    ? {
                          who: NARRATOR,
                          text: after.map((l) => tr(l.text)).join('\n\n'),
                          img: after.find((l) => l.img)?.img,
                      }
                    : undefined,
                reward: c.reward ?? {},
                trophy: c.trophy ?? '',
            };
        }),
    };
}

/**
 * Bâtit les campagnes jouables : celles du code (src/campagnes/), puis celles de l'admin. Une campagne de l'admin au
 * même identifiant qu'une campagne du code la remplace, sauf si le code est passé à une version plus récente que celle
 * qu'elle retouchait (le code gagne). Les brouillons (hidden) restent invisibles. Appelée au chargement (jeu et serveur)
 * et par le serveur après chaque modification.
 */
/** Textes des paragraphes marqués « sans voix », tels qu'affichés (corrections de la page Textes comprises). */
function mutedTexts(defs: CampaignDef[]): string[] {
    const out: string[] = [];
    const walk = (value: unknown): void => {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') {
            const line = value as Partial<LineDef>;
            if (line.mute && line.text) out.push(tr(line.text), line.text.fr, line.text.en);
            else Object.values(value).forEach(walk);
        }
    };
    walk(defs);

    return out.filter(Boolean);
}

/**
 * Sons des textes d'une campagne (clé « langue:empreinte » → fichier). Un texte retouché dans la page Textes garde son
 * son : il est aussi rangé sous l'empreinte du texte affiché.
 */
function textVoices(def: CampaignDef): [string, string][] {
    const voices = def.voices ?? {};
    const out = Object.entries(voices);
    if (!out.length) return out;
    const walk = (value: unknown): void => {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') {
            const t = value as Partial<Txt>;
            if (typeof t.fr === 'string') {
                const raw = (LANG === 'en' ? t.en : t.fr) || t.fr;
                const file = voices[`${LANG}:${narrationKey(raw)}`];
                const shown = tr(t as Txt);
                if (file && shown !== raw) out.push([`${LANG}:${narrationKey(shown)}`, file]);
            }
            Object.values(value).forEach(walk);
        }
    };
    walk(def);

    return out;
}

/**
 * Retouche de l'admin faite avant que la campagne du code n'ait sa carte : elle reprend la carte du code et la place
 * des étapes qu'elle n'a pas (même identifiant d'étape), sans rien perdre de la retouche.
 */
export function withCodeMap(def: CampaignDef, code: CampaignDef): CampaignDef {
    if (def.map || !code.map) return def;
    const pos = new Map(code.chapters.map((c) => [c.id, c.pos]));

    return {
        ...def,
        map: code.map,
        chapters: def.chapters.map((c) => (c.pos || !pos.get(c.id) ? c : { ...c, pos: pos.get(c.id) })),
    };
}

export function applyCampaigns(defs: CampaignDef[]): void {
    const code = [...CODE_GRAND, ...CODE_CAMPAIGNS];
    const merged = new Map(code.map((def) => [def.id, def]));
    for (const def of defs.filter((d) => !d.hidden)) {
        const original = merged.get(def.id);
        if (original && code.includes(original) && original.version > def.version) continue;
        merged.set(def.id, original && code.includes(original) ? withCodeMap(def, original) : def);
    }

    const playable = [...merged.values()].filter((def) => !def.hidden);
    setStoryArt(playable);
    setHeroSources(playable);
    setMutedTexts(mutedTexts(playable));
    setTextVoices(playable.flatMap(textVoices));
    // campagnes à sous-campagnes (Crépuscule, Les Éclats…) d'un côté, histoires à étapes de l'autre
    setGrandCampaigns(playable.filter((def) => def.parts?.length));
    for (const id of Object.keys(STORIES)) delete STORIES[id];
    for (const def of playable) {
        if (!def.parts?.length) STORIES[def.id] = storyFromDef(def);
    }
}

applyCampaigns((globalThis as { CREP_CAMPAIGNS?: CampaignDef[] }).CREP_CAMPAIGNS ?? []);
