// Hauts faits (badges du profil) : 30 badges en 6 familles. Chacun a un symbole (art/web/bd_<id>.webp) posé sur une
// médaille (med_bronze / med_argent / med_or ; med_verrou tant qu'il n'est pas gagné).
//   - à paliers (3 seuils) : bronze → argent → or ;
//   - uniques (1 seuil) : or directement.
// Les valeurs se lisent dans les compteurs (stats.ts), la collection, la campagne et le compte : rien n'est stocké en
// double, sauf le palier « déjà vu » (pour marquer les nouveaux dans le profil).

import { L } from '../i18n.ts';
import { CARDS_OF, CARD_BY_ID } from '../cards/index.ts';
import { rarityOf } from '../cards/rarity.ts';
import { FACTION_IDS } from '../factions.ts';
import { BOSS, BOSS2 } from '../heroes.ts';
import { account, scheduleSync } from './account.ts';
import { beatenAt, CAMPS } from './campaign.ts';
import { isWon as challengeWon, myTitle } from './challenges.ts';
import { CHALLENGES } from '../challenges.ts';
import { collection, owned } from './collection.ts';
import { friendsData } from './friends.ts';
import { storyWon } from './faction-stories.ts';
import { emptyStats, markBadgeSeen, mergeStats, recordMax, stats, statsFromHistory, type Stats } from './stats.ts';
import type { GameRecord } from './session.ts';

const SHOWCASE = 'crepuscule.vitrine';
/** Ta carte mise en avant (présentoir du profil) : synchronisée avec le compte comme toutes les clés « crepuscule.* ». */
export const myShowcase = (): string | null => {
    try {
        const id = localStorage.getItem(SHOWCASE);
        return id && CARD_BY_ID[id] && owned(id) > 0 ? id : null;
    } catch {
        return null;
    }
};
export function setShowcase(id: string) {
    try {
        localStorage.setItem(SHOWCASE, id);
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

/** Ce dont les badges ont besoin : ton profil (lu en local) ou celui d'un autre joueur (envoyé par le serveur). */
export interface Src {
    stats: Stats;
    /** date de la 1re victoire contre un héros de campagne, ou null */
    beaten: (hero: string) => string | null;
    owned: (id: string) => number;
    gems: number;
    friends: number;
    trophies: number;
    /** carte mise en avant sur le profil (présentoir), ou null */
    showcase: string | null;
    /** défi gagné ? (id de src/challenges.ts) */
    challenge: (id: string) => boolean;
    /** titre de profil choisi (id du défi dur qui l'a donné), ou null */
    title: string | null;
    /** chapitre d'histoire de faction gagné ? (id hist_<faction>_<n>) */
    story: (id: string) => boolean;
}
export function localSrc(): Src {
    recordMax('maxGems', collection.gems);
    recordMax('maxFriends', friendsData().friends.length);
    return {
        stats: stats(),
        beaten: beatenAt,
        owned,
        gems: collection.gems,
        friends: friendsData().friends.length,
        trophies: account.trophies ?? 0,
        showcase: myShowcase(),
        challenge: challengeWon,
        title: myTitle(),
        story: storyWon,
    };
}
/** Profil d'un autre joueur, à partir de sa sauvegarde publique (voir /api/profile). */
export function remoteSrc(d: {
    challenges?: Record<string, string>;
    title?: string | null;
    stats?: Partial<Stats> | null;
    journal?: Partial<Stats> | null;
    history?: GameRecord[];
    beaten?: Record<string, string>;
    owned?: Record<string, number>;
    trophies?: number;
    friends?: number;
    showcase?: string | null;
    stories?: Record<string, string> | null;
}): Src {
    // compteurs : le plus haut entre sa sauvegarde, le journal du serveur et son historique (joueur pas encore passé à cette version)
    const st = mergeStats(
        { ...emptyStats(), ...(d.stats ?? {}) } as Stats,
        d.journal,
        statsFromHistory(Array.isArray(d.history) ? d.history : []),
    );
    return {
        stats: st,
        beaten: (h) => d.beaten?.[h] ?? null,
        owned: (id) => d.owned?.[id] ?? 0,
        gems: 0,
        friends: d.friends ?? 0,
        trophies: d.trophies ?? 0,
        challenge: (id) => !!d.challenges?.[id],
        title: typeof d.title === 'string' ? d.title : null,
        showcase: d.showcase && CARD_BY_ID[d.showcase] ? d.showcase : null,
        story: (id) => !!d.stories?.[id],
    };
}
const beatenIn = (d: Src) => [...CAMPS[1].foes, ...CAMPS[2].foes].filter((f) => d.beaten(f.hero)).length;

export type Family = 'combat' | 'campagne' | 'defis' | 'armee' | 'collection' | 'fidelite';
export const FAMILIES: { id: Family; name: string }[] = [
    { id: 'combat', name: L('Combat', 'Combat') },
    { id: 'campagne', name: L('Campagne', 'Campaign') },
    { id: 'defis', name: L('Défis', 'Challenges') },
    { id: 'armee', name: L('Champ de bataille', 'Battlefield') },
    { id: 'collection', name: L('Collection', 'Collection') },
    { id: 'fidelite', name: L('Fidélité', 'Loyalty') },
];

export interface Badge {
    id: string;
    family: Family;
    name: string;
    /** objectif, avec le seuil du palier visé */
    goal: (n: number) => string;
    steps: number[];
    value: (d: Src) => number;
}

const nonBasic = FACTION_IDS.flatMap((f) => CARDS_OF[f]).filter((c) => !c.basic);
const legends = nonBasic.filter((c) => rarityOf(c.id) === 'legendaire');

export const BADGES: Badge[] = [
    // combat
    {
        id: 'premiere',
        family: 'combat',
        name: L('Première victoire', 'First victory'),
        steps: [1],
        value: (d) => d.stats.wins,
        goal: () => L('Gagne ta première partie.', 'Win your first game.'),
    },
    {
        id: 'victoires',
        family: 'combat',
        name: L('Vainqueur', 'Victor'),
        steps: [10, 50, 200],
        value: (d) => d.stats.wins,
        goal: (n) => L(`Gagne ${n} parties.`, `Win ${n} games.`),
    },
    {
        id: 'veteran',
        family: 'combat',
        name: L('Vétéran', 'Veteran'),
        steps: [25, 100, 500],
        value: (d) => d.stats.games,
        goal: (n) => L(`Joue ${n} parties.`, `Play ${n} games.`),
    },
    {
        id: 'duelliste',
        family: 'combat',
        name: L('Duelliste', 'Duelist'),
        steps: [5, 25, 100],
        value: (d) => d.stats.onlineWins,
        goal: (n) => L(`Gagne ${n} parties en ligne.`, `Win ${n} online games.`),
    },
    {
        id: 'serie',
        family: 'combat',
        name: L('Inarrêtable', 'Unstoppable'),
        steps: [3, 5, 10],
        value: (d) => d.stats.bestStreak,
        goal: (n) => L(`Gagne ${n} parties d’affilée.`, `Win ${n} games in a row.`),
    },
    {
        id: 'eclair',
        family: 'combat',
        name: L('Éclair', 'Lightning'),
        steps: [1],
        value: (d) => d.stats.fastWins,
        goal: () => L('Détruis le Cœur adverse en 6 tours ou moins.', 'Destroy the enemy Heart in 6 turns or fewer.'),
    },
    {
        id: 'fil',
        family: 'combat',
        name: L('Sur le fil', 'Close call'),
        steps: [1],
        value: (d) => d.stats.clutchWins,
        goal: () => L('Gagne avec 2 PV de Cœur ou moins.', 'Win with 2 Heart HP or less.'),
    },
    {
        id: 'intouchable',
        family: 'combat',
        name: L('Intouchable', 'Untouchable'),
        steps: [1, 5, 20],
        value: (d) => d.stats.flawless,
        goal: (n) =>
            n === 1
                ? L('Gagne sans perdre un seul PV de Cœur.', 'Win without losing a single Heart HP.')
                : L(`Gagne ${n} fois sans perdre un PV de Cœur.`, `Win ${n} times without losing a Heart HP.`),
    },
    // campagne
    {
        id: 'liberateur',
        family: 'campagne',
        name: L('Libérateur', 'Liberator'),
        steps: [1],
        value: (d) => (d.beaten(BOSS.id) ? 1 : 0),
        goal: () => L('Bats L’Éclipse, boss de la 1re campagne.', 'Defeat The Eclipse, boss of the 1st campaign.'),
    },
    {
        id: 'reflets',
        family: 'campagne',
        name: L('Briseur de reflets', 'Mirror breaker'),
        steps: [1],
        value: (d) => (d.beaten(BOSS2.id) ? 1 : 0),
        goal: () =>
            L(
                'Bats le Reflet de l’Éclipse, boss de la 2e campagne.',
                'Defeat the Eclipse’s Reflection, boss of the 2nd campaign.',
            ),
    },
    {
        id: 'conquerant',
        family: 'campagne',
        name: L('Conquérant', 'Conqueror'),
        steps: [6, 15, 30],
        value: beatenIn,
        goal: (n) => L(`Libère ${n} héros en campagne.`, `Free ${n} heroes in the campaigns.`),
    },
    {
        id: 'heros',
        family: 'campagne',
        name: L('Héros de légende', 'Legendary hero'),
        steps: [5, 15, 30],
        value: (d) => Object.keys(d.stats.heroWins).length,
        goal: (n) => L(`Gagne avec ${n} héros différents.`, `Win with ${n} different heroes.`),
    },
    // défis
    {
        id: 'defieur',
        family: 'defis',
        name: L('Défieur', 'Challenger'),
        steps: [3, 15, 30],
        value: (d) => CHALLENGES.filter((c) => d.challenge(c.id)).length,
        goal: (n) => L(`Réussis ${n} défis.`, `Complete ${n} challenges.`),
    },
    {
        id: 'maitre_defis',
        family: 'defis',
        name: L('Maître des défis', 'Challenge master'),
        steps: [1, 5, 10],
        value: (d) => CHALLENGES.filter((c) => c.diff === 2 && d.challenge(c.id)).length,
        goal: (n) =>
            n === 1
                ? L('Réussis un défi dur.', 'Complete a hard challenge.')
                : L(`Réussis ${n} défis durs.`, `Complete ${n} hard challenges.`),
    },
    {
        id: 'peuple_defis',
        family: 'defis',
        name: L('Champion d’un peuple', 'Champion of a people'),
        steps: [1, 5, 10],
        value: (d) =>
            FACTION_IDS.filter((f) => CHALLENGES.filter((c) => c.faction === f).every((c) => d.challenge(c.id))).length,
        goal: (n) =>
            n === 1
                ? L('Réussis les trois défis d’un même peuple.', 'Complete all three challenges of one people.')
                : L(`Réussis les trois défis de ${n} peuples.`, `Complete all three challenges of ${n} peoples.`),
    },
    // champ de bataille
    {
        id: 'massacre',
        family: 'armee',
        name: L('Massacre', 'Carnage'),
        steps: [100, 500, 2000],
        value: (d) => d.stats.kills,
        goal: (n) => L(`Détruis ${n} créatures ennemies.`, `Destroy ${n} enemy creatures.`),
    },
    {
        id: 'armee',
        family: 'armee',
        name: L('Armée', 'Army'),
        steps: [100, 500, 2000],
        value: (d) => d.stats.creatures,
        goal: (n) => L(`Pose ${n} créatures.`, `Play ${n} creatures.`),
    },
    {
        id: 'sorcier',
        family: 'armee',
        name: L('Sorcier', 'Sorcerer'),
        steps: [50, 250, 1000],
        value: (d) => d.stats.spells,
        goal: (n) => L(`Lance ${n} sorts.`, `Cast ${n} spells.`),
    },
    {
        id: 'pouvoir',
        family: 'armee',
        name: L('Pouvoir héroïque', 'Heroic power'),
        steps: [50, 250, 1000],
        value: (d) => d.stats.power,
        goal: (n) => L(`Utilise ${n} fois le pouvoir de ton héros.`, `Use your hero’s power ${n} times.`),
    },
    // collection
    {
        id: 'collection',
        family: 'collection',
        name: L('Collectionneur', 'Collector'),
        steps: [100, 500, 1000],
        value: (d) => nonBasic.filter((c) => d.owned(c.id) > 0).length,
        goal: (n) =>
            L(
                `Possède ${n} cartes différentes (hors cartes de base).`,
                `Own ${n} different cards (basic cards excluded).`,
            ),
    },
    {
        id: 'legendaires',
        family: 'collection',
        name: L('Légendaire', 'Legendary'),
        steps: [1, 10, 40],
        value: (d) => legends.filter((c) => d.owned(c.id) > 0).length,
        goal: (n) =>
            n === 1
                ? L('Obtiens une carte légendaire.', 'Get a legendary card.')
                : L(`Possède ${n} légendaires différentes.`, `Own ${n} different legendaries.`),
    },
    {
        id: 'packs',
        family: 'collection',
        name: L('Ouvreur de packs', 'Pack opener'),
        steps: [10, 50, 200],
        value: (d) => d.stats.packs,
        goal: (n) => L(`Ouvre ${n} packs.`, `Open ${n} packs.`),
    },
    {
        id: 'marchand',
        family: 'collection',
        name: L('Marchand', 'Merchant'),
        steps: [10, 50, 200],
        value: (d) => d.stats.sold,
        goal: (n) => L(`Revends ${n} cartes en double.`, `Sell ${n} duplicate cards.`),
    },
    {
        id: 'tresor',
        family: 'collection',
        name: L('Trésor', 'Treasure'),
        steps: [500, 1000, 2500],
        value: (d) => Math.max(d.stats.maxGems, d.gems),
        goal: (n) => L(`Possède ${n} gemmes en même temps.`, `Hold ${n} gems at once.`),
    },
    // fidélité
    {
        id: 'touche',
        family: 'fidelite',
        name: L('Touche-à-tout', 'Jack of all trades'),
        steps: [3, 6, 10],
        value: (d) => Object.values(d.stats.factionWins).filter((n) => (n ?? 0) > 0).length,
        goal: (n) => L(`Gagne avec ${n} factions différentes.`, `Win with ${n} different factions.`),
    },
    {
        id: 'fidele',
        family: 'fidelite',
        name: L('Fidèle', 'Loyal'),
        steps: [25, 100, 250],
        value: (d) => Math.max(0, ...Object.values(d.stats.factionWins).map((n) => n ?? 0)),
        goal: (n) => L(`Gagne ${n} parties avec une même faction.`, `Win ${n} games with the same faction.`),
    },
    {
        id: 'quetes',
        family: 'fidelite',
        name: L('Aventurier', 'Adventurer'),
        steps: [10, 50, 200],
        value: (d) => d.stats.quests,
        goal: (n) => L(`Accomplis ${n} quêtes du jour.`, `Complete ${n} daily quests.`),
    },
    {
        id: 'assidu',
        family: 'fidelite',
        name: L('Assidu', 'Regular'),
        steps: [7, 30, 100],
        value: (d) => d.stats.daily,
        goal: (n) => L(`Ouvre ${n} cadeaux du jour.`, `Open ${n} daily gifts.`),
    },
    {
        id: 'amis',
        family: 'fidelite',
        name: L('Bons amis', 'Good friends'),
        steps: [1, 5, 15],
        value: (d) => Math.max(d.stats.maxFriends, d.friends),
        goal: (n) =>
            L(`Aie ${n} ami${n > 1 ? 's' : ''} dans ta liste.`, `Have ${n} friend${n > 1 ? 's' : ''} in your list.`),
    },
    {
        id: 'grimpeur',
        family: 'fidelite',
        name: L('Grimpeur', 'Climber'),
        steps: [500, 1400, 2000],
        value: (d) => d.trophies,
        goal: (n) =>
            L(
                `Atteins ${n} trophées (rang ${n >= 2000 ? 'Légende' : n >= 1400 ? 'Diamant' : 'Or'}).`,
                `Reach ${n} trophies (${n >= 2000 ? 'Legend' : n >= 1400 ? 'Diamond' : 'Gold'} rank).`,
            ),
    },
];

/** Palier atteint : 0 = pas encore, puis 1, 2, 3 (badge unique : 0 ou 1). */
export function tierOf(b: Badge, d: Src, v = b.value(d)) {
    return b.steps.filter((n) => v >= n).length;
}
/** Médaille d'un palier : un badge unique gagné est en or. */
export function medalOf(b: Badge, tier: number) {
    if (!tier) return 'med_verrou';
    const full = b.steps.length === 1 ? 3 : tier;
    return full === 1 ? 'med_bronze' : full === 2 ? 'med_argent' : 'med_or';
}
export const isNew = (b: Badge, tier: number) => tier > (stats().seen[b.id] ?? 0);
export const markSeen = (b: Badge, tier: number) => markBadgeSeen(b.id, tier);

/** Photo des paliers (avant une partie), pour annoncer ce qui vient d'être gagné à la fin. */
export function snapshot(): Record<string, number> {
    const d = localSrc();
    return Object.fromEntries(BADGES.map((b) => [b.id, tierOf(b, d)]));
}
export function gainedSince(before: Record<string, number>): { badge: Badge; tier: number }[] {
    const d = localSrc();
    return BADGES.map((b) => ({ badge: b, tier: tierOf(b, d) })).filter((x) => x.tier > (before[x.badge.id] ?? 0));
}
/** Nombre de badges (paliers) gagnés pas encore vus dans le profil : pastille du menu. */
export const unseenCount = () => {
    const d = localSrc();
    return BADGES.filter((b) => isNew(b, tierOf(b, d))).length;
};
/** Bilan : médailles gagnées (chaque palier compte) sur le total des paliers, et badges finis en or. */
export function score(d: Src) {
    const t = BADGES.map((b) => ({ b, t: tierOf(b, d) }));
    return {
        got: t.reduce((n, x) => n + x.t, 0),
        gold: t.filter((x) => x.t === x.b.steps.length).length,
        total: BADGES.reduce((n, b) => n + b.steps.length, 0),
    };
}
