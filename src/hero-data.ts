// Héros modifiés ou créés dans l'espace admin, appliqués par-dessus les définitions de src/heroes.ts.
//
// Les fiches vivent sur le serveur (DATA_DIR/cards/heroes.json) et sont appliquées :
//   - par le serveur au démarrage et à chaque enregistrement (moteur des parties, validation des armées) ;
//   - par les fils de calcul de l'ordinateur, avec leur prochain coup ;
//   - par le jeu au chargement de la page (GET api/cards), avant que Phaser ne démarre.
//
// Une fiche est complète (tous les champs du héros) : appliquer un nouvel ensemble repart toujours des héros du code,
// et retirer la fiche d'un héros du code le rend tel qu'il était.

import type { Effect, Faction } from './types.ts';
import { ALL_FACTION_IDS } from './factions.ts';
import { L, pairOf } from './i18n.ts';
import { HERO_BY_ID, HEROES, HIDDEN_HEROES, type Hero, type HeroPower } from './heroes.ts';
import { ALLY_TARGETED, TARGETED } from './engine.ts';

/** Texte bilingue d'une fiche. */
export interface HeroTxt {
    fr: string;
    en: string;
}

/** Fiche d'un héros telle que l'admin l'édite. */
export interface HeroData {
    id: string;
    faction: Faction;
    name: HeroTxt;
    title: HeroTxt;
    /** Verrouillé par défaut : le joueur le débloque en battant une étape de campagne qui l'offre. */
    locked: boolean;
    power: {
        name: HeroTxt;
        text: HeroTxt;
        cost: number;
        target: HeroPower['target'];
        effects: Effect[];
        fx: HeroPower['fx'];
    };
    /** Version du portrait envoyé depuis l'admin (sans elle, le portrait d'origine). */
    art?: string;
    /** Dernière modification : date ISO et pseudo de l'admin. */
    updatedAt?: string;
    by?: string;
}

export type HeroDatas = Record<string, HeroData>;

export const HERO_TARGETS: HeroPower['target'][] = ['ally', 'enemy', 'none', 'each'];
export const HERO_FX: HeroPower['fx'][] = ['bless', 'rage', 'summon', 'shot', 'curse'];

/** Héros du code, tels qu'au chargement (pour rendre un héros d'origine quand sa fiche est retirée). */
const ORIGINAL = new Map<string, Hero>(
    [...HEROES, ...HIDDEN_HEROES].map((h) => [h.id, { ...h, power: { ...h.power } }]),
);
/** Ordre d'origine des listes (les héros créés dans l'admin viennent après). */
const CODE_HEROES = [...HEROES];
const CODE_HIDDEN = [...HIDDEN_HEROES];

let state: { version: number; heroes: HeroDatas } = { version: 0, heroes: {} };

/** Fiches appliquées (et leur version, qui change à chaque application). */
export const heroDataState = () => state;

/** Le héros vient-il du code (et non de l'admin) ? */
export const isCodeHero = (id: string): boolean => ORIGINAL.has(id);

/** Fiche d'un héros du jeu tel qu'il est maintenant (pour l'éditer). */
export function heroDataOf(hero: Hero): HeroData {
    const own = state.heroes[hero.id];
    if (own) return structuredClone(own);

    return {
        id: hero.id,
        faction: hero.faction,
        name: pairOf(hero.name),
        title: pairOf(hero.title),
        locked: !!hero.hidden,
        power: {
            name: pairOf(hero.power.name),
            text: pairOf(hero.power.text),
            cost: hero.power.cost,
            target: hero.power.target,
            effects: structuredClone(hero.power.effects),
            fx: hero.power.fx,
        },
    };
}

/** Héros du jeu construit d'après une fiche (textes dans la langue du joueur). */
function heroOf(data: HeroData): Hero {
    const tr = (t: HeroTxt) => L(t.fr, t.en || t.fr);

    return {
        id: data.id,
        faction: data.faction,
        name: tr(data.name),
        title: tr(data.title),
        ...(data.locked ? { hidden: true } : {}),
        power: {
            name: tr(data.power.name),
            text: tr(data.power.text),
            cost: data.power.cost,
            target: data.power.target,
            effects: structuredClone(data.power.effects),
            fx: data.power.fx,
        },
    };
}

/**
 * Applique un ensemble de fiches : chaque héros du code repart de son origine, puis reçoit sa fiche s'il en a une ;
 * les héros créés dans l'admin s'ajoutent. Les objets Hero gardent leur identité (les listes du jeu les comparent).
 */
export function applyHeroData(heroes: HeroDatas): void {
    const created: Hero[] = [];

    // héros du code : origine, puis fiche
    for (const [id, original] of ORIGINAL) {
        const hero = HERO_BY_ID[id];
        const data = heroes[id];
        for (const key of Object.keys(hero)) delete (hero as unknown as Record<string, unknown>)[key];
        Object.assign(hero, data ? heroOf(data) : { ...original, power: { ...original.power } });
    }

    // héros créés dans l'admin : même objet d'une application à l'autre
    for (const data of Object.values(heroes)) {
        if (ORIGINAL.has(data.id)) continue;
        const hero = HERO_BY_ID[data.id] ?? ({} as Hero);
        for (const key of Object.keys(hero)) delete (hero as unknown as Record<string, unknown>)[key];
        Object.assign(hero, heroOf(data));
        HERO_BY_ID[data.id] = hero;
        created.push(hero);
    }
    for (const id of Object.keys(HERO_BY_ID)) {
        if (!ORIGINAL.has(id) && !heroes[id] && HERO_BY_ID[id].power && !created.includes(HERO_BY_ID[id])) {
            // héros créé puis supprimé : seulement s'il venait de l'admin (les boss du code restent)
            if (state.heroes[id]) delete HERO_BY_ID[id];
        }
    }

    // listes du jeu : verrouillés d'un côté, disponibles d'emblée de l'autre, dans l'ordre d'origine
    const all = [...CODE_HEROES, ...CODE_HIDDEN, ...created].map((h) => HERO_BY_ID[h.id]);
    HEROES.splice(0, HEROES.length, ...all.filter((h) => !h.hidden));
    HIDDEN_HEROES.splice(0, HIDDEN_HEROES.length, ...all.filter((h) => h.hidden));

    state = { version: state.version + 1, heroes: structuredClone(heroes) };
}

// ---------- vérification d'une fiche envoyée par l'admin ----------

export type HeroCheck = { ok: true; hero: HeroData } | { ok: false; error: string };

/**
 * Vérifie et nettoie une fiche (serveur). Lève les erreurs en français, lisibles par l'admin.
 *
 * @param id     identifiant du héros
 * @param input  fiche envoyée
 */
export function checkHeroData(id: string, input: unknown): HeroCheck {
    try {
        if (!/^[a-z][a-z0-9_]{2,40}$/.test(id))
            throw new Error('Identifiant invalide (lettres minuscules, chiffres, _).');
        const raw = plain(input, 'fiche');
        const power = plain(raw.power, 'pouvoir');
        const faction = String(raw.faction ?? '') as Faction;
        if (!ALL_FACTION_IDS.includes(faction)) throw new Error('Peuple inconnu.');
        const target = String(power.target ?? '') as HeroPower['target'];
        if (!HERO_TARGETS.includes(target)) throw new Error('Cible du pouvoir inconnue.');
        const fx = String(power.fx ?? '') as HeroPower['fx'];
        if (!HERO_FX.includes(fx)) throw new Error('Effet visuel du pouvoir inconnu.');
        const cost = Number(power.cost);
        if (!Number.isInteger(cost) || cost < 0 || cost > 10) throw new Error('Coût du pouvoir : entier de 0 à 10.');
        const effects = power.effects;
        if (!Array.isArray(effects) || !effects.length || effects.length > 6)
            throw new Error('Pouvoir : de 1 à 6 effets.');
        for (const effect of effects) {
            const e = plain(effect, 'effet');
            if (typeof e.t !== 'string') throw new Error('Chaque effet doit avoir un type (« t »).');
            for (const v of Object.values(e))
                if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('Effet : nombre invalide.');
        }
        checkPowerTarget(target, effects as Effect[]);

        const hero: HeroData = {
            id,
            faction,
            name: txt(raw.name, 'Nom', 40),
            title: txt(raw.title, 'Titre', 60),
            locked: raw.locked === true,
            power: {
                name: txt(power.name, 'Nom du pouvoir', 40),
                text: txt(power.text, 'Texte du pouvoir', 160),
                cost,
                target,
                effects: structuredClone(effects) as Effect[],
                fx,
            },
        };
        if (typeof raw.art === 'string' && /^[a-z0-9]{1,16}$/.test(raw.art)) hero.art = raw.art;

        return { ok: true, hero };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/**
 * La cible du pouvoir doit aller avec ses effets « … visée » : aucun pour `none`, tous du même camp pour
 * `ally`/`enemy`, au moins deux pour `each` (une cible par effet). Sinon le jeu ne saurait pas quoi faire viser.
 */
function checkPowerTarget(target: HeroPower['target'], effects: Effect[]): void {
    const sides = effects.filter((e) => TARGETED.has(e.t)).map((e) => (ALLY_TARGETED.has(e.t) ? 'ally' : 'enemy'));
    const ok =
        target === 'none'
            ? !sides.length
            : target === 'each'
              ? sides.length >= 2
              : sides.length > 0 && sides.every((s) => s === target);
    if (!ok) throw new Error('Cible du pouvoir : elle ne correspond pas à ses effets visés.');
}

/** Un objet simple, sinon une erreur qui nomme le champ. */
function plain(value: unknown, field: string): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`« ${field} » : objet attendu.`);
    return value as Record<string, unknown>;
}

/** Texte bilingue : français obligatoire, anglais facultatif (repris du français par le jeu). */
function txt(value: unknown, label: string, max: number): HeroTxt {
    const t = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
    const fr = String(t.fr ?? '').trim();
    const en = String(t.en ?? '').trim();
    if (!fr) throw new Error(`${label} : le français est obligatoire.`);
    if (fr.length > max || en.length > max) throw new Error(`${label} : ${max} caractères au plus.`);

    return { fr, en };
}
