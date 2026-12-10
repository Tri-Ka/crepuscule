// Moteur de règles : pur, déterministe (RNG injecté), sans dépendance à une UI.
//
// Tour d'un joueur : début de tour (Lueur +1, pioche), puis dans l'ordre voulu : poser, déplacer, rappeler,
// se ravitailler, attaquer ; puis fin de tour. Chaque manche (les deux joueurs) a son événement de bataille.
//
// Plateau : 2 lignes de ROW_SIZE emplacements. La 1re ligne protège : tant qu'elle n'est pas vide, l'adversaire ne
// peut viser qu'elle (Rempart d'abord). Ligne vide : la 2e ligne et le Cœur deviennent attaquables.
// En 2e ligne, seuls les tireurs (archers, mages, chamans) attaquent.
// Cœur : CONFIG.HEART PV ; chaque coup qui l'atteint retire 1 PV, quelle que soit l'attaque.

import { CONFIG } from './config.ts';
import { CARD_BY_ID, guardOf } from './cards/index.ts';
import type { Action, Card, Creature, Effect, Faction, GameState, PlacedMark, Player, SlotMark } from './types.ts';

import { HERO_BY_ID, HEROES_OF, type HeroPower } from './heroes.ts';
import { L } from './i18n.ts';
import { isTrap, markText } from './marks.ts';

/** Héros d'un joueur (repli : le premier de sa faction). */
export const heroOf = (p: Player) => HERO_BY_ID[p.hero] ?? HEROES_OF(p.faction)[0];
export type Rng = () => number;
type Side = 0 | 1;

// ---------- utilitaires ----------

export function mulberry32(seed: number): Rng {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function shuffle<T>(arr: T[], rng: Rng): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** Créature qu'on peut rappeler dans sa main : les cartes de collection, et les gardes posés en début de partie. */
export const recallable = (id: string) => {
    const c = card(id);
    return c.collectible || (c.tags ?? []).includes('garde');
};
/** Carte que ce joueur ne voit pas (main ou pioche adverse en ligne : voir src/hidden.ts). */
export const HIDDEN_CARD = '?';
/** Ce que le moteur sait d'une carte cachée : rien (ni créature, ni effet). */
const HIDDEN_DEF: Card = {
    id: HIDDEN_CARD,
    name: '?',
    faction: 'humains',
    kind: 'spell',
    collectible: false,
    cost: 0,
    atk: 0,
    hp: 0,
    tags: [],
    keywords: [],
    scaling: [],
    onPlay: [],
    onDeath: [],
    grow: [],
    target: 'none',
    text: '',
};
export const card = (id: string): Card => {
    const c = CARD_BY_ID[id];
    if (!c) {
        if (id === HIDDEN_CARD) return HIDDEN_DEF;
        throw new Error(`Carte inconnue: ${id}`);
    }
    return c;
};

let logger: ((msg: string) => void) | null = null;
export function setLogger(fn: ((msg: string) => void) | null) {
    logger = fn;
}
/** Exécute `fn` sans journal (utile pour les coups simulés par les bots). */
export function muted<T>(fn: () => T): T {
    const prev = logger;
    logger = null;
    try {
        return fn();
    } finally {
        logger = prev;
    }
}
const log = (m: string) => logger && logger(m);

export const other = (s: Side): Side => (s === 0 ? 1 : 0);

// ---------- création et tours ----------

export function newGame(deckA: string[], deckB: string[], rng: Rng, heroes: [string?, string?] = []): GameState {
    const mk = (deck: string[], handSize: number, hero?: string): Player => {
        const faction = card(deck[0]).faction;
        const d = shuffle(deck, rng);
        const hand: string[] = [];
        for (let i = 0; i < handSize; i++) hand.push(d.pop()!);
        return {
            heart: CONFIG.HEART,
            deck: d,
            hand,
            board: [],
            recalled: [],
            supplied: false,
            faction,
            hero: hero && HERO_BY_ID[hero]?.faction === faction ? hero : HEROES_OF(faction)[0].id,
            powered: false,
            mana: 0,
            maxMana: 0,
            dead: 0,
            played: 0,
            grave: [],
        };
    };
    const g: GameState = {
        players: [
            mk(deckA, CONFIG.HAND_START, heroes[0]),
            mk(deckB, CONFIG.HAND_START + CONFIG.SECOND_PLAYER_BONUS, heroes[1]),
        ],
        active: 0,
        turn: 0,
        phase: 'main',
        events: shuffle(EVENT_IDS, rng),
        nextUid: 1,
        winner: null,
        endReason: '',
    };
    // Gardes : endormis au tout premier tour de la partie seulement (ceux du 2e joueur sont donc éveillés à son
    // premier tour : c'est voulu, cela compense le fait de jouer en second)
    if (CONFIG.GUARDS)
        for (const p of g.players)
            for (let s = 0; s < CONFIG.ROW_SIZE; s++) {
                const c = makeCreature(g, guardOf(p.faction), 0, s);
                c.summonedTurn = 0;
                p.board.push(c);
            }
    g.players[1].maxMana = CONFIG.SECOND_PLAYER_MANA; // compensation du 2e joueur (0 par défaut)
    beginTurn(g, CONFIG.FIRST_DRAW === 1); // le 1er joueur pioche aussi à son 1er tour (FIRST_DRAW=0 pour l'en priver)
    syncDeadMarks(g);
    return g;
}

/** Main de départ : remplace les cartes choisies (elles retournent dans le deck, mélangé), une seule fois, avant le 1er tour. */
export function mulligan(g: GameState, side: Side, handIdxs: number[], rng: Rng) {
    const p = g.players[side];
    const out = [...new Set(handIdxs)].filter((i) => i >= 0 && i < p.hand.length).sort((a, b) => b - a);
    const back = out.map((i) => p.hand.splice(i, 1)[0]);
    const drawn: string[] = [];
    for (let k = 0; k < back.length && p.deck.length; k++) drawn.push(p.deck.pop()!);
    p.deck = shuffle([...p.deck, ...back], rng);
    p.hand.push(...drawn);
    syncDeadMarks(g);
    if (back.length)
        log(
            L(
                `J${side + 1} remplace ${back.length} carte${back.length > 1 ? 's' : ''}`,
                `J${side + 1} swaps ${back.length} card${back.length > 1 ? 's' : ''}`,
            ),
        );
}

/** Choix automatique du mulligan (bots) : on remplace les cartes chères (coût ≥ 4). */
export function autoMulligan(g: GameState, side: Side, rng: Rng) {
    mulligan(
        g,
        side,
        g.players[side].hand.map((id, i) => (card(id).cost >= 4 ? i : -1)).filter((i) => i >= 0),
        rng,
    );
}

/** Passage Jour / Nuit : un changement de cycle ne tue jamais. Une créature que le cycle ferait tomber à 0 PV reste à
 *  1 PV et s'endort pour la manche ; les PV ainsi « prêtés » sont repris au changement suivant (pas de PV gagné au passage). */
function cycleExhaustion(g: GameState) {
    g.players.forEach((pl, side) => {
        for (const c of pl.board) {
            if (c.cycleDebt) {
                c.damage += c.cycleDebt;
                c.cycleDebt = 0;
            }
            const left = statsOf(g, side as Side, c).hp - c.damage;
            if (left > 0) continue;
            c.cycleDebt = 1 - left;
            c.damage -= c.cycleDebt;
            c.sleepUntil = Math.max(c.sleepUntil ?? -1, g.turn + 1);
            log(
                L(
                    `  ${card(c.cardId).name} est épuisé(e) par ${isDay(g) ? 'le Jour' : 'la Nuit'} : 1 PV, endormi(e)`,
                    `  ${card(c.cardId).name} is worn out by the ${isDay(g) ? 'Day' : 'Night'}: 1 HP, asleep`,
                ),
            );
        }
    });
}

function beginTurn(g: GameState, doDraw: boolean) {
    const p = g.players[g.active];
    // nouvelle manche (le Jour et la Nuit alternent) : les créatures qui grandissent gagnent leur bonus, dans les deux camps
    if (g.turn > 0 && g.turn % 2 === 0) {
        const when = isDay(g) ? 'day' : 'night';
        cycleExhaustion(g);
        for (const pl of g.players)
            for (const c of pl.board)
                for (const gr of card(c.cardId).grow) {
                    if (gr.when !== when && !ev(g, 'e_eclipse')) continue;
                    if (gr.stat === 'atk') c.buffAtk += gr.amount;
                    else c.buffHp += gr.amount;
                    log(
                        L(
                            `  ${card(c.cardId).name} grandit (+${gr.amount} ${gr.stat === 'atk' ? 'ATQ' : 'PV'})`,
                            `  ${card(c.cardId).name} grows (+${gr.amount} ${gr.stat === 'atk' ? 'ATK' : 'HP'})`,
                        ),
                    );
                }
    }
    p.maxMana = Math.min(p.manaCap ?? CONFIG.MAX_MANA, p.maxMana + 1);
    // coup de pouce du 2e joueur : Lueur en plus à ses SECOND_TURNS premiers tours (tours globaux 1, 3, …)
    p.mana = p.maxMana + (g.active === 1 && g.turn < 2 * CONFIG.SECOND_TURNS ? CONFIG.SECOND_FIRST_TURN : 0);
    for (const c of p.board) c.attacked = false;
    // poison : chaque créature empoisonnée de ce camp perd des PV
    let poisoned = false;
    for (const c of p.board)
        if (c.poison && c.poison > 0) {
            c.damage += CONFIG.POISON_DMG;
            c.poison--;
            poisoned = true;
            log(
                L(
                    `  ${card(c.cardId).name} souffre du poison (-${CONFIG.POISON_DMG})`,
                    `  ${card(c.cardId).name} suffers from poison (-${CONFIG.POISON_DMG})`,
                ),
            );
        }
    if (poisoned) cleanup(g);
    p.recalled = [];
    p.supplied = false;
    p.powered = false;
    if (doDraw) {
        // usure : pioche vide, chaque pioche de début de tour manquée coûte 1 PV au Cœur (la partie finit toujours)
        if (!p.deck.length && CONFIG.FATIGUE) {
            log(L(`J${g.active + 1} n'a plus de cartes : usure`, `J${g.active + 1} is out of cards: fatigue`));
            hurtHeart(g, g.active, CONFIG.FATIGUE);
            cleanup(g);
        } else draw(g, g.active, 1);
    }
}

// ---------- cycle Jour / Nuit ----------

/** Le cycle change à chaque tour COMPLET (les deux joueurs jouent dans la même phase) : manche 1 = Jour, manche 2 = Nuit… */
export const isDay = (g: GameState): boolean => Math.floor(g.turn / 2) % 2 === 0;

// ---------- événements de bataille ----------

/** Événements de bataille : de temps en temps, une manche est perturbée, pour les deux camps. */
export const EVENTS: Record<string, { name: string; text: string }> = {
    e_brouillard: { name: L('Brouillard', 'Fog'), text: L('Aucune créature ne peut tirer.', 'No creature can shoot.') },
    e_pluie_fleches: {
        name: L('Colère des cieux', 'Wrath of the Skies'),
        text: L(
            'Début de manche : 1 dégât à chaque créature de 1re ligne.',
            'Start of round: 1 damage to each front-row creature.',
        ),
    },
    e_convoi: {
        name: L('Convoi de ravitaillement', 'Supply Convoy'),
        text: L('Début de manche : chaque joueur pioche 1 carte.', 'Start of round: each player draws 1 card.'),
    },
    e_eclipse: {
        name: L('Éclipse', 'Eclipse'),
        text: L('Les bonus de jour et de nuit sont tous actifs.', 'Day and Night bonuses are both active.'),
    },
    e_aube: {
        name: L('Aube sacrée', 'Holy Dawn'),
        text: L('Début de manche : chaque Cœur regagne 1 PV.', 'Start of round: each Heart regains 1 HP.'),
    },
    e_terre_brulee: {
        name: L('Terre brûlée', 'Scorched Earth'),
        text: L('Poser une créature coûte 1 Lueur de plus.', 'Playing a creature costs 1 more Glimmer.'),
    },
    e_charge: {
        name: L('Charge', 'Stampede'),
        text: L('Toutes les créatures ont Raid.', 'All creatures have Charge.'),
    },
    e_marche_noir: {
        name: L('Marché noir', 'Black Market'),
        text: L('Le Ravitaillement ne coûte que 1 Lueur.', 'Supply costs only 1 Glimmer.'),
    },
};
export const EVENT_IDS = Object.keys(EVENTS);
export const roundOf = (g: GameState) => Math.floor(g.turn / 2);
/** Un événement toutes les EVENT_EVERY manches (manches 2, 5, 8, 11 par défaut), le temps d'une seule manche. */
export const currentEvent = (g: GameState): string | null => {
    const r = roundOf(g),
        k = CONFIG.EVENT_EVERY;
    if (!k || r < 1 || (r - 1) % k !== 0 || !g.events?.length) return null;
    return g.events[((r - 1) / k) % g.events.length];
};
const ev = (g: GameState, id: string) => currentEvent(g) === id;

/** Coût réel d'une carte (Terre brûlée : créatures +1). */
export const costOf = (g: GameState, id: string) =>
    card(id).cost + (card(id).kind === 'creature' && ev(g, 'e_terre_brulee') ? 1 : 0);
export const supplyCost = (g: GameState) => (ev(g, 'e_marche_noir') ? 1 : CONFIG.SUPPLY_COST);

/** Effets de début de manche. */
function startRound(g: GameState) {
    const e = currentEvent(g);
    if (!e) return;
    log(L(`Événement : ${EVENTS[e].name}`, `Event: ${EVENTS[e].name}`));
    if (e === 'e_pluie_fleches') {
        for (const s of [0, 1] as Side[]) for (const c of g.players[s].board) if (c.row === 0) dealDamage(c, 1);
        cleanup(g);
    }
    if (e === 'e_convoi') {
        draw(g, 0, 1);
        draw(g, 1, 1);
    }
    if (e === 'e_aube') for (const p of g.players) p.heart = Math.min(p.maxHeart ?? CONFIG.HEART, p.heart + 1);
}

// ---------- statistiques dynamiques ----------

export interface Stats {
    atk: number;
    hp: number;
}

export function statsOf(g: GameState, side: Side, c: Creature): Stats {
    const me = g.players[side];
    const foe = g.players[other(side)];
    const def = card(c.cardId);
    let atk = def.atk + c.buffAtk;
    let hp = def.hp + c.buffHp;
    if (def.scaling.length) {
        const adj = me.board.filter((x) => x.row === c.row && Math.abs(x.slot - c.slot) === 1);
        const others = me.board.length - 1;
        const hasTag = (cr: Creature, tag: string) => card(cr.cardId).tags.includes(tag);
        for (const sc of def.scaling) {
            let mult = 0;
            const w = sc.when;
            switch (w.c) {
                case 'adjAlly':
                    mult = adj.length;
                    break;
                case 'adjTag':
                    mult = adj.filter((x) => hasTag(x, w.tag)).length;
                    break;
                case 'allyTag':
                    mult = me.board.filter((x) => x !== c && hasTag(x, w.tag)).length;
                    break;
                case 'allies':
                    mult = others;
                    break;
                case 'enemies':
                    mult = foe.board.length;
                    break;
                case 'dead':
                    mult = me.dead - (c.deadBase ?? 0);
                    break;
                case 'alone':
                    mult = others === 0 ? 1 : 0;
                    break;
                case 'full':
                    mult = me.board.length >= CONFIG.BOARD_SIZE ? 1 : 0;
                    break;
                case 'heartLE':
                    mult = me.heart <= w.n ? 1 : 0;
                    break;
                case 'day':
                    mult = isDay(g) || ev(g, 'e_eclipse') ? 1 : 0;
                    break;
                case 'night':
                    mult = !isDay(g) || ev(g, 'e_eclipse') ? 1 : 0;
                    break;
                case 'front':
                    mult = c.row === 0 ? 1 : 0;
                    break;
                case 'back':
                    mult = c.row === 1 ? 1 : 0;
                    break;
            }
            if (sc.stat === 'atk') atk += sc.amount * mult;
            else hp += sc.amount * mult;
        }
    }
    return { atk: Math.max(0, atk), hp: Math.max(1, hp) };
}

/** Valeurs d'une carte encore en main, si on la posait maintenant : bonus qui ne dépendent pas de l'emplacement
 *  (morts, alliés, ennemis, jour / nuit, Cœur…). Les bonus liés à la place (ligne, voisins) ne sont pas comptés. */
export function handStats(g: GameState, side: Side, cardId: string, copy = 0) {
    const me = g.players[side],
        foe = g.players[other(side)],
        def = card(cardId);
    let atk = def.atk,
        hp = def.hp;
    for (const sc of def.scaling) {
        const w = sc.when;
        let mult = 0;
        switch (w.c) {
            case 'allyTag':
                mult = me.board.filter((x) => card(x.cardId).tags.includes(w.tag)).length;
                break;
            case 'allies':
                mult = me.board.length;
                break;
            case 'enemies':
                mult = foe.board.length;
                break;
            case 'dead':
                mult = me.dead - (me.deadMarks?.[cardId]?.[copy] ?? me.deadMarks?.[cardId]?.[0] ?? me.dead);
                break;
            case 'alone':
                mult = me.board.length === 0 ? 1 : 0;
                break;
            case 'heartLE':
                mult = me.heart <= w.n ? 1 : 0;
                break;
            case 'day':
                mult = isDay(g) || ev(g, 'e_eclipse') ? 1 : 0;
                break;
            case 'night':
                mult = !isDay(g) || ev(g, 'e_eclipse') ? 1 : 0;
                break;
            default:
                mult = 0;
        }
        if (sc.stat === 'atk') atk += sc.amount * mult;
        else hp += sc.amount * mult;
    }
    return { atk: Math.max(0, atk), hp: Math.max(1, hp) };
}

// ---------- effets ----------

function dealDamage(c: Creature | undefined, n: number) {
    if (!c || n <= 0) return;
    if (c.armor) {
        c.armor = false;
        log(L(`  Armure de ${card(c.cardId).name} absorbe ${n}`, `  ${card(c.cardId).name}'s Armor absorbs ${n}`));
        return;
    }
    c.damage += n;
}

/** Retire `n` PV au Cœur (les attaques en retirent toujours 1). */
function hurtHeart(g: GameState, side: Side, n: number) {
    if (n <= 0) return;
    g.players[side].heart -= n;
    log(`  ${L('Cœur', 'Heart')} ${side === 0 ? 'J1' : 'J2'} -${n} (${g.players[side].heart})`);
}

function draw(g: GameState, side: Side, n: number) {
    const p = g.players[side];
    for (let i = 0; i < n && p.deck.length; i++) p.hand.push(p.deck.pop()!);
}

function makeCreature(g: GameState, cardId: string, row: 0 | 1, slot: number): Creature {
    return {
        uid: g.nextUid++,
        cardId,
        damage: 0,
        buffAtk: 0,
        buffHp: 0,
        armor: card(cardId).keywords.includes('armure'),
        summonedTurn: g.turn,
        attacked: false,
        row,
        slot,
        movedTurn: -1,
    };
}

/** Garde le plateau trié par ligne puis emplacement (les index des actions suivent cet ordre). */
function sortBoard(p: Player) {
    p.board.sort((a, b) => a.row - b.row || a.slot - b.slot);
}

export const slotFree = (p: Player, row: number, slot: number) =>
    slot >= 0 && slot < CONFIG.ROW_SIZE && !p.board.some((c) => c.row === row && c.slot === slot);

/** Poser sur un emplacement occupé : où la créature déjà là peut-elle glisser (même ligne, côté `prefer` d'abord) ?
 *  Renvoie l'emplacement libre voisin, ou null. */
export function pushTarget(p: Player, row: number, slot: number, prefer: -1 | 1): number | null {
    if (slotFree(p, row, slot)) return null;
    for (const d of [prefer, -prefer]) if (slotFree(p, row, slot + d)) return slot + d;
    return null;
}

/** Emplacements libres. */
export function freeSlots(p: Player): { row: 0 | 1; slot: number }[] {
    const out: { row: 0 | 1; slot: number }[] = [];
    for (const row of [0, 1] as const)
        for (let slot = 0; slot < CONFIG.ROW_SIZE; slot++) if (slotFree(p, row, slot)) out.push({ row, slot });
    return out;
}

// ---------- emplacements marqués (pièges, bénédictions) ----------

/** Marques posées sur l'emplacement (row, slot) de ce joueur. */
export const marksAt = (p: Player, row: number, slot: number): PlacedMark[] =>
    (p.marks ?? []).filter((m) => m.row === row && m.slot === slot);

export { isTrap, markText };

/** Pose une marque sur l'emplacement (vide) d'un joueur ; rien s'il est occupé. */
function placeMark(g: GameState, owner: Side, row: 0 | 1, slot: number, mark: SlotMark, by: Side, src: string) {
    const p = g.players[owner];
    if (!slotFree(p, row, slot)) return;
    // une seule marque par emplacement : la nouvelle remplace l'ancienne
    p.marks = (p.marks ?? []).filter((m) => m.row !== row || m.slot !== slot);
    p.marks.push({ ...mark, row, slot, by, src });
    log(
        L(
            `  ${card(src).name} marque un emplacement (J${owner + 1}, ${row === 0 ? '1re' : '2e'} ligne)`,
            `  ${card(src).name} marks a slot (J${owner + 1}, ${row === 0 ? 'front' : 'back'} row)`,
        ),
    );
}

/** Une créature arrive sur un emplacement : ses marques s'appliquent (dans l'ordre de pose), puis disparaissent. */
function landOn(g: GameState, side: Side, c: Creature) {
    const p = g.players[side];
    if (!p.marks?.length) return;
    const here = marksAt(p, c.row, c.slot);
    if (!here.length) return;
    p.marks = p.marks.filter((m) => !here.includes(m));
    if (!p.marks.length) delete p.marks;
    for (const m of here) {
        log(
            L(
                `  ${card(c.cardId).name} déclenche ${card(m.src).name} (${markText(m)})`,
                `  ${card(c.cardId).name} triggers ${card(m.src).name} (${markText(m)})`,
            ),
        );
        if (m.atk) c.buffAtk += m.atk;
        if (m.hp) c.buffHp += m.hp;
        if (m.armor) c.armor = true;
        if (m.raid) c.rush = true;
        if (m.dmg) dealDamage(c, m.dmg);
        if (m.poison && !c.armor) c.poison = CONFIG.POISON_TURNS;
        if (m.sleep) sleep(g, c);
    }
    (g.triggered ??= []).push({ side, row: c.row, slot: c.slot, trap: here.some(isTrap) });
}

/** Créature capable d'attaquer depuis la 2e ligne. */
/** Archer : tire sans subir de riposte. */
export const isArcher = (c: Creature) => card(c.cardId).tags.includes('archer');
export const isRanged = (c: Creature) => card(c.cardId).tags.some((t) => RANGED_TAGS.includes(t));
/** Tags des tireurs : ils attaquent depuis la 2e ligne et ne subissent pas de riposte.
 *  Archers et mages (Humains) ; chamans et lanceurs — javelots, pétards, bombes (Orcs). */
export const RANGED_TAGS = [
    'archer',
    'mage',
    'chaman',
    'lanceur',
    'sorcier',
    'druide',
    'arbaletrier',
    'artilleur',
    'runiste',
    'demoniste',
    'fee',
    'cracheur',
    'canonnier',
    'mousquetaire',
    'dragonnier',
];

/** Contexte d'un effet : `self` = créature source (peut être déjà morte : sa ligne et son emplacement restent connus), `target` = cible d'un sort. */
/** Effets qui portent sur la cible choisie d'un sort. */
export const TARGETED = new Set([
    'hitTarget',
    'killTargetIfHpLE',
    'buffTarget',
    'healTarget',
    'armorTarget',
    'poisonTarget',
    'weakenTarget',
    'sleepTarget',
    'bounceTarget',
]);
/** Effets ciblés qui visent un allié (les autres effets ciblés visent une créature ennemie). */
export const ALLY_TARGETED = new Set(['buffTarget', 'healTarget', 'armorTarget']);

/**
 * Camps des cibles à choisir pour un pouvoir, dans l'ordre : aucune, une seule (partagée par tous ses effets),
 * ou une par effet « … visée » pour un pouvoir `each`.
 */
export function powerAims(pw: { target: string; effects: Effect[] }): ('ally' | 'enemy')[] {
    if (pw.target === 'none') return [];
    if (pw.target !== 'each') return [pw.target as 'ally' | 'enemy'];
    return pw.effects.filter((e) => TARGETED.has(e.t)).map((e) => (ALLY_TARGETED.has(e.t) ? 'ally' : 'enemy'));
}

/** Nombre maximal de façons de viser listées pour un pouvoir `each` (l'ordinateur n'en essaie pas davantage). */
const MAX_AIM_CHOICES = 40;

/**
 * Façons de viser d'un pouvoir `each` : une créature par effet visé (-1 quand son camp est vide).
 * Bornée à MAX_AIM_CHOICES pour l'ordinateur (le serveur vérifie les choix du joueur avec powerAimsValid) ;
 * vide si aucune créature n'est visable.
 */
export function powerAimChoices(g: GameState, side: Side, pw: { target: string; effects: Effect[] }): number[][] {
    const boards = powerAims(pw).map((s) => g.players[s === 'ally' ? side : other(side)].board.length);
    if (!boards.some((n) => n > 0)) return [];
    let out: number[][] = [[]];
    for (const n of boards) {
        const next: number[][] = [];
        for (const pre of out) for (let i = 0; i < Math.max(1, n); i++) next.push([...pre, n ? i : -1]);
        out = next.slice(0, MAX_AIM_CHOICES);
    }
    return out;
}

/**
 * Les cibles choisies pour un pouvoir `each` sont-elles valables ? Une par effet visé : une créature du bon camp,
 * ou -1 quand ce camp n'a aucune créature ; au moins une créature visée.
 */
export function powerAimsValid(
    g: GameState,
    side: Side,
    pw: { target: string; effects: Effect[] },
    aims: unknown,
): boolean {
    const sides = powerAims(pw);
    if (!Array.isArray(aims) || aims.length !== sides.length) return false;
    let any = false;
    const ok = sides.every((s, i) => {
        const n = g.players[s === 'ally' ? side : other(side)].board.length;
        const v = aims[i];
        if (!n) return v === -1;
        any = true;
        return Number.isInteger(v) && v >= 0 && v < n;
    });
    return ok && any;
}

/** Effets qui posent des créatures sur le plateau : sur un sort ou un pouvoir sans cible, le joueur choisit l'emplacement. */
export const PLACING = new Set(['summon', 'summonFromDeck', 'reviveFromGrave']);
/** Vrai si l'un des effets pose une créature (la 1re va sur l'emplacement choisi, les suivantes à côté). */
export const placesCreature = (effects: Effect[]) => effects.some((e) => PLACING.has(e.t));

/** Sort à deux effets ciblés : le joueur choisit une cible pour chacun. */
export const twoTargets = (c: Card) =>
    c.kind !== 'creature' && c.target !== 'none' && c.onPlay.filter((e) => TARGETED.has(e.t)).length >= 2;
interface Ctx {
    self?: Creature;
    target?: Creature;
    /** Créature ennemie choisie par le joueur pour les effets d'entrée (sinon : la plus forte). */
    aim?: Creature;
    /** Emplacement vide choisi (sorts de marque). */
    spot?: { row: 0 | 1; slot: number };
    /** Carte d'où vient l'effet (id) ; absent pour un pouvoir de héros. */
    source?: string;
}

/** Effets d'entrée « sur une créature ennemie » : à la pose, le joueur choisit la cible (À la mort : la plus forte). */
export const AIMED_EFFECTS = new Set(['hitEnemy', 'poisonEnemy', 'sleepEnemy', 'bounceEnemy']);
export const isAimed = (c: Card) => c.kind === 'creature' && c.onPlay.some((e) => AIMED_EFFECTS.has(e.t));

/** Carte dont un bonus compte les alliés morts. */
const countsDead = (id: string) => card(id).scaling.some((sc) => sc.when.c === 'dead');
/** Note, pour chaque exemplaire arrivé en main d'une carte qui compte les morts, combien d'alliés étaient déjà morts :
 *  seuls ceux qui tombent ensuite comptent (sinon une telle carte, piochée tard, arrive démesurée). */
export function syncDeadMarks(g: GameState) {
    for (const p of g.players) {
        const n: Record<string, number> = {};
        for (const id of p.hand) if (countsDead(id)) n[id] = (n[id] ?? 0) + 1;
        const old = p.deadMarks ?? {},
            marks: Record<string, number[]> = {};
        for (const id in n) {
            const m = (old[id] ?? []).slice(0, n[id]);
            while (m.length < n[id]) m.push(p.dead);
            marks[id] = m;
        }
        if (Object.keys(marks).length || p.deadMarks) p.deadMarks = marks;
    }
}

/** Invoque à côté de la source : emplacement libre le plus proche dans sa ligne, sinon dans l'autre ligne. */
function summonNear(g: GameState, side: Side, cardId: string, near?: { row: number; slot: number }): boolean {
    const p = g.players[side];
    const free = freeSlots(p);
    if (!free.length) return false;
    const row = near?.row ?? 0,
        slot = near?.slot ?? 0;
    free.sort(
        (a, b) =>
            (a.row !== row ? 10 : 0) - (b.row !== row ? 10 : 0) ||
            Math.abs(a.slot - slot) - Math.abs(b.slot - slot) ||
            b.slot - a.slot,
    );
    const at = free[0];
    const nc = makeCreature(g, cardId, at.row, at.slot);
    if (countsDead(cardId)) nc.deadBase = p.dead;
    p.board.push(nc);
    sortBoard(p);
    log(L(`  ${card(cardId).name} est invoqué(e) (J${side + 1})`, `  ${card(cardId).name} is summoned (J${side + 1})`));
    landOn(g, side, nc);
    return true;
}

/** Créature ennemie la plus forte (ATQ), la plus à gauche en cas d'égalité, parmi celles que les Remparts laissent viser. */
function strongest(g: GameState, side: Side): Creature | undefined {
    let best: Creature | undefined,
        bestAtk = -1;
    const board = g.players[side].board;
    for (const c of shieldedTargets(board).map((i) => board[i])) {
        const a = statsOf(g, side, c).atk;
        if (a > bestAtk) {
            best = c;
            bestAtk = a;
        }
    }
    return best;
}

/** Cible choisie si elle est encore sur le plateau et visable (Remparts), sinon la plus forte. */
function aimOf(g: GameState, side: Side, ctx: Ctx): Creature | undefined {
    const board = g.players[side].board;
    const ok = !!ctx.aim && shieldedTargets(board).includes(board.indexOf(ctx.aim));
    return ok ? ctx.aim : strongest(g, side);
}

/** Renvoie une créature dans la main de son propriétaire (bonus, blessures et poison effacés) ; une créature
 *  invoquée (hors deck) disparaît simplement. */
function bounce(g: GameState, side: Side, c: Creature) {
    const p = g.players[side],
        i = p.board.indexOf(c);
    if (i < 0) return;
    p.board.splice(i, 1);
    (g.bounced ??= []).push(c.uid);
    if (card(c.cardId).collectible) p.hand.unshift(c.cardId); // en tête de main : « dernière carte piochée » reste la vraie
    log(
        L(
            `  ${card(c.cardId).name} est renvoyée en main (J${side + 1})`,
            `  ${card(c.cardId).name} is returned to hand (J${side + 1})`,
        ),
    );
}

/** Endort : la créature n'attaque pas avant la fin du prochain tour de son camp. */
function sleep(g: GameState, c: Creature) {
    c.sleepUntil = g.turn + 1 + (g.players[g.active].board.includes(c) ? 1 : 0);
    log(L(`  ${card(c.cardId).name} s'endort`, `  ${card(c.cardId).name} falls asleep`));
}

/** Index de la dernière créature du deck morte dans la défausse, -1 s'il n'y en a pas. */
function lastDeadCreature(p: Player): number {
    p.grave ??= [];
    for (let i = p.grave.length - 1; i >= 0; i--) {
        const c = card(p.grave[i]);
        if (c.kind === 'creature' && c.collectible) return i;
    }
    return -1;
}

function runEffect(g: GameState, side: Side, e: Effect, ctx: Ctx = {}) {
    const foeSide = other(side);
    const me = g.players[side];
    const foe = g.players[foeSide];
    switch (e.t) {
        case 'healHeart':
            const hmax = me.maxHeart ?? CONFIG.HEART;
            if (me.heart < hmax) log(`  ${L('Cœur', 'Heart')} J${side + 1} +${Math.min(e.n, hmax - me.heart)}`);
            me.heart = Math.min(hmax, me.heart + e.n);
            break;
        case 'hurtHeart':
            hurtHeart(g, foeSide, e.n);
            break;
        case 'hitEnemy':
            dealDamage(aimOf(g, foeSide, ctx), e.n);
            break;
        case 'hitAllEnemies':
            for (const c of foe.board) dealDamage(c, e.n);
            break;
        case 'buffAdjacent':
            if (ctx.self)
                for (const c of me.board)
                    if (c !== ctx.self && c.row === ctx.self.row && Math.abs(c.slot - ctx.self.slot) === 1) {
                        c.buffAtk += e.atk;
                        c.buffHp += e.hp;
                    }
            break;
        case 'buffAllies':
            for (const c of me.board)
                if (c !== ctx.self) {
                    c.buffAtk += e.atk;
                    c.buffHp += e.hp;
                }
            break;
        case 'buffSelf':
            if (ctx.self) {
                ctx.self.buffAtk += e.atk;
                ctx.self.buffHp += e.hp;
            }
            break;
        case 'draw':
            draw(g, side, e.n);
            break;
        case 'hitTarget':
            dealDamage(ctx.target, e.n);
            break;
        case 'killTargetIfHpLE':
            if (ctx.target && statsOf(g, foeSide, ctx.target).hp - ctx.target.damage <= e.n) {
                if (ctx.target.armor) ctx.target.armor = false;
                else ctx.target.damage += 9999;
            }
            break;
        case 'buffTarget':
            if (ctx.target) {
                ctx.target.buffAtk += e.atk;
                ctx.target.buffHp += e.hp;
            }
            break;
        case 'healTarget':
            if (ctx.target) ctx.target.damage = Math.max(0, ctx.target.damage - e.n);
            break;
        case 'weakenTarget':
            if (ctx.target) ctx.target.buffAtk -= e.atk;
            break;
        case 'poisonTarget':
            if (ctx.target && !ctx.target.armor) ctx.target.poison = CONFIG.POISON_TURNS;
            break;
        case 'armorTarget':
            if (ctx.target) ctx.target.armor = true;
            break;
        case 'summon':
            for (let k = 0; k < e.n; k++) if (!summonNear(g, side, e.id, ctx.spot ?? ctx.self)) break;
            break;
        case 'poisonEnemy': {
            const t = aimOf(g, foeSide, ctx);
            if (t && !t.armor) t.poison = CONFIG.POISON_TURNS;
            break;
        }
        case 'poisonAllEnemies':
            for (const c of foe.board) if (!c.armor) c.poison = CONFIG.POISON_TURNS;
            break;
        case 'sleepTarget':
            if (ctx.target) sleep(g, ctx.target);
            break;
        case 'bounceTarget':
            if (ctx.target) bounce(g, foeSide, ctx.target);
            break;
        case 'bounceEnemy': {
            const t = aimOf(g, foeSide, ctx);
            if (t) bounce(g, foeSide, t);
            break;
        }
        case 'bounceAllEnemies':
            for (const c of foe.board.slice())
                if (card(c.cardId).collectible && card(c.cardId).cost <= e.maxCost) bounce(g, foeSide, c);
            break;
        case 'discardEnemy':
            // l'adversaire choisira la carte à défausser au début de son prochain tour (avant toute autre action)
            foe.discardDue = (foe.discardDue ?? 0) + e.n;
            if (ctx.source) foe.discardFrom = ctx.source;
            log(
                L(
                    `  J${foeSide + 1} devra défausser ${e.n} carte${e.n > 1 ? 's' : ''} de son choix`,
                    `  J${foeSide + 1} will have to discard ${e.n} card${e.n > 1 ? 's' : ''} of their choice`,
                ),
            );
            break;
        case 'sleepEnemy': {
            const t = aimOf(g, foeSide, ctx);
            if (t) sleep(g, t);
            break;
        }
        case 'sleepAllEnemies':
            for (const c of foe.board) sleep(g, c);
            break;
        case 'returnFromGrave':
            for (let k = 0; k < e.n; k++) {
                const i = lastDeadCreature(me);
                if (i < 0) break;
                const [id] = me.grave.splice(i, 1);
                me.hand.push(id);
                log(
                    L(
                        `  ${card(id).name} revient en main (J${side + 1})`,
                        `  ${card(id).name} returns to hand (J${side + 1})`,
                    ),
                );
            }
            break;
        case 'reviveFromGrave':
            for (let k = 0; k < e.n; k++) {
                const i = lastDeadCreature(me);
                if (i < 0 || me.board.length >= CONFIG.BOARD_SIZE) break;
                const [id] = me.grave.splice(i, 1);
                summonNear(g, side, id, ctx.spot ?? ctx.self);
            }
            break;
        case 'markEnemySlot':
        case 'markAllySlot': {
            const owner = e.t === 'markEnemySlot' ? foeSide : side;
            if (ctx.spot) placeMark(g, owner, ctx.spot.row, ctx.spot.slot, e.mark, side, ctx.source ?? '?');
            break;
        }
        case 'markEnemySlots':
        case 'markAllySlots': {
            const owner = e.t === 'markEnemySlots' ? foeSide : side;
            for (const f of freeSlots(g.players[owner]))
                placeMark(g, owner, f.row, f.slot, e.mark, side, ctx.source ?? '?');
            break;
        }
        case 'markAdjacentSlots':
            if (ctx.self)
                for (const d of [-1, 1])
                    placeMark(g, side, ctx.self.row, ctx.self.slot + d, e.mark, side, ctx.self.cardId);
            break;
        case 'markOwnSlot':
            if (ctx.self) placeMark(g, side, ctx.self.row, ctx.self.slot, e.mark, side, ctx.self.cardId);
            break;
        case 'summonFromDeck': {
            // prend les premières CRÉATURES du dessus du deck ; les sorts rencontrés restent dans le deck
            let done = 0;
            for (let i = me.deck.length - 1; i >= 0 && done < e.n; i--) {
                if (card(me.deck[i]).kind !== 'creature') continue;
                if (me.board.length >= CONFIG.BOARD_SIZE) break;
                const [id] = me.deck.splice(i, 1);
                summonNear(g, side, id, ctx.spot ?? ctx.self);
                done++;
            }
            break;
        }
    }
}

// ---------- morts et fin de partie ----------

function checkWinner(g: GameState) {
    if (g.winner !== null) return;
    const [a, b] = g.players;
    if (a.heart <= 0 && b.heart <= 0) {
        g.winner = 'draw';
        g.endReason = 'double KO';
    } else if (a.heart <= 0) {
        g.winner = 1;
        g.endReason = 'cœur';
    } else if (b.heart <= 0) {
        g.winner = 0;
        g.endReason = 'cœur';
    }
}

function cleanup(g: GameState) {
    for (let guard = 0; guard < 50; guard++) {
        const dying: { side: Side; idx: number; c: Creature }[] = [];
        for (const side of [g.active, other(g.active)] as Side[]) {
            g.players[side].board.forEach((c, idx) => {
                if (c.damage >= statsOf(g, side, c).hp) dying.push({ side, idx, c });
            });
        }
        if (!dying.length) break;
        for (const d of [...dying].sort((a, b) => b.idx - a.idx)) {
            g.players[d.side].board.splice(d.idx, 1);
            g.players[d.side].dead++;
            (g.players[d.side].grave ??= []).push(d.c.cardId); // ??= : parties sauvegardées avant la défausse
            log(
                L(
                    `  ${card(d.c.cardId).name} (J${d.side + 1}) meurt`,
                    `  ${card(d.c.cardId).name} (J${d.side + 1}) dies`,
                ),
            );
        }
        for (const d of dying)
            for (const e of card(d.c.cardId).onDeath) runEffect(g, d.side, e, { self: d.c, source: d.c.cardId });
    }
    checkWinner(g);
}

// ---------- règles d'attaque ----------

/** Endormie (effet de sommeil, épuisée par le Jour / la Nuit, ou diurne / nocturne qui dort) : pour l'affichage « zzz ». */
export function isAsleep(g: GameState, c: Creature): boolean {
    if (c.sleepUntil !== undefined && g.turn <= c.sleepUntil) return true;
    return cycleAsleep(g, c);
}

/** Diurne qui dort de Nuit / nocturne qui dort de Jour (sauf Éclipse, ou réveillée par une attaque pendant cette phase). */
function cycleAsleep(g: GameState, c: Creature): boolean {
    const def = card(c.cardId);
    return (
        !!def.sleeps &&
        (def.sleeps === 'day' ? isDay(g) : !isDay(g)) &&
        !ev(g, 'e_eclipse') &&
        c.wokePhase !== Math.floor(g.turn / 2)
    );
}

/** Peut changer d'emplacement ce tour-ci : ni déjà utilisée ou déplacée, ni endormie (sommeil, cycle, ou tout juste
 *  arrivée sans Raid / Charge : les « zzz »). */
export function canMove(g: GameState, c: Creature): boolean {
    const def = card(c.cardId);
    const fresh = c.summonedTurn === g.turn && !def.keywords.includes('raid') && !c.rush && !ev(g, 'e_charge');
    return !c.attacked && c.movedTurn !== g.turn && !fresh && !isAsleep(g, c);
}

export function isReady(g: GameState, c: Creature, side: Side = g.active): boolean {
    const def = card(c.cardId);
    // 2e ligne : un tireur attaque d'où il est ; un combattant au corps à corps seulement si l'emplacement devant lui est libre
    const me = g.players[side];
    // Brouillard : aucun tir, sur aucune ligne
    if (isRanged(c) && ev(g, 'e_brouillard')) return false;
    const canFromRow = c.row === 0 || isRanged(c) || !me.board.some((x) => x.row === 0 && x.slot === c.slot);
    if (isAsleep(g, c)) return false; // sommeil d'un effet, ou diurne / nocturne qui dort
    return (
        !c.attacked &&
        canFromRow &&
        (c.summonedTurn !== g.turn || def.keywords.includes('raid') || c.rush || ev(g, 'e_charge')) &&
        statsOf(g, side, c).atk > 0
    );
}

/** Créatures d'un plateau (indices) qu'un tir ou un effet d'entrée peut viser : les Remparts protègent les autres.
 *  Un Rempart de 1re ligne doit tomber avant toute autre créature ; un Rempart de 2e ligne protège sa ligne. */
export function shieldedTargets(board: Creature[]): number[] {
    const isRempart = (c: Creature) => card(c.cardId).keywords.includes('rempart');
    const idx = (f: (c: Creature) => boolean) => board.map((c, i) => (f(c) ? i : -1)).filter((i) => i >= 0);
    const frontRemparts = idx((c) => c.row === 0 && isRempart(c));
    if (frontRemparts.length) return frontRemparts;
    const rearRempart = board.some((c) => c.row === 1 && isRempart(c));
    return idx((c) => c.row === 0 || !rearRempart || isRempart(c));
}

/** Créatures ennemies (indices) que les effets d'entrée du joueur `side` peuvent viser, Remparts compris. */
export const aimTargets = (g: GameState, side: Side): number[] => shieldedTargets(g.players[other(side)].board);

/** Cibles valides pour une attaque du joueur actif : la 1re ligne adverse (Rempart d'abord) et les créatures de
 *  2e ligne sans personne devant elles ; si la 1re ligne est vide, toute la 2e ligne. Un tireur (`attacker` à distance) vise les deux lignes,
 *  mais respecte les Remparts : un Rempart de 1re ligne passe avant tout, un Rempart de 2e ligne protège sa ligne.
 *  Le Cœur (le héros) est attaquable dès qu'une colonne adverse est vide sur les deux lignes (HEART_SHIELD=1 : une
 *  brèche) ; un Rempart en 1re ligne oblige toujours les attaques au corps à corps à le viser d'abord. */
export function attackTargets(g: GameState, attacker?: Creature): (number | 'heart')[] {
    const foe = g.players[other(g.active)];
    const idx = (f: (c: Creature) => boolean) => foe.board.map((c, i) => (f(c) ? i : -1)).filter((i) => i >= 0);
    const front = idx((c) => c.row === 0);
    const empty = (s: number) => !foe.board.some((c) => c.slot === s);
    // brèche : une colonne vide sur les deux lignes, n'importe où ; toute créature peut alors viser le Cœur
    const breach = Array.from({ length: CONFIG.ROW_SIZE }, (_, s) => s).some(empty);
    const heartOpen = CONFIG.HEART_SHIELD ? breach : front.length === 0;
    const withHeart = (t: (number | 'heart')[]) => (heartOpen ? [...t, 'heart' as const] : t);
    // un Rempart, sur n'importe quelle ligne, couvre le Cœur : ni corps à corps ni tir ne l'atteignent tant qu'il tient
    const guarded = foe.board.some((c) => card(c.cardId).keywords.includes('rempart'));
    const meleeHeart = (t: (number | 'heart')[]) => (guarded ? t : withHeart(t));
    const isRempart = (c: Creature) => card(c.cardId).keywords.includes('rempart');
    // 2e ligne : un Rempart de 2e ligne doit tomber avant les autres créatures de cette ligne
    const rearRempart = foe.board.some((c) => c.row === 1 && isRempart(c));
    // tir : vise les deux lignes, mais les Remparts arrêtent aussi les flèches — un Rempart de 1re ligne doit tomber
    // avant toute autre créature ; un Rempart de 2e ligne protège les autres créatures de la 2e ligne
    if (attacker && CONFIG.RANGED_REACH && isRanged(attacker)) return meleeHeart(shieldedTargets(foe.board));
    const rear = (reachable: (c: Creature) => boolean) =>
        idx((c) => c.row === 1 && reachable(c) && (!rearRempart || isRempart(c)));
    if (front.length) {
        const remparts = idx((c) => c.row === 0 && isRempart(c));
        if (remparts.length) return remparts;
        // 2e ligne à découvert : personne devant elle dans sa colonne → attaquable au corps à corps
        return meleeHeart([...front, ...rear((c) => !foe.board.some((x) => x.row === 0 && x.slot === c.slot))]);
    }
    return meleeHeart(rear(() => true));
}

/** Actions possibles. `withRepositioning` : inclure les déplacements et rappels (les bots simples s'en passent). */
export function legalActions(g: GameState, withRepositioning = true): Action[] {
    const side = g.active;
    const me = g.players[side];
    const foe = g.players[other(side)];
    const out: Action[] = [];
    const seen = new Set<string>();
    // défausse imposée : rien d'autre tant qu'elle n'est pas faite
    if (me.discardDue && me.hand.length) {
        me.hand.forEach((id, handIdx) => {
            if (!seen.has(id)) {
                seen.add(id);
                out.push({ type: 'discard', handIdx });
            }
        });
        return out;
    }
    me.hand.forEach((id, handIdx) => {
        const c = card(id);
        if (costOf(g, id) > me.mana || seen.has(id) || me.recalled.includes(id)) return;
        seen.add(id);
        if (c.kind === 'creature') {
            const aims = isAimed(c) && foe.board.length ? aimTargets(g, side).map((idx) => ({ idx })) : [undefined];
            for (const f of freeSlots(me))
                for (const target of aims)
                    out.push({ type: 'play', handIdx, row: f.row, slot: f.slot, ...(target ? { target } : {}) });
        } else if (c.target === 'none') {
            // sort qui invoque : un coup par emplacement libre (sinon, lancé sans emplacement)
            const free = placesCreature(c.onPlay) ? freeSlots(me) : [];
            if (free.length) for (const f of free) out.push({ type: 'play', handIdx, row: f.row, slot: f.slot });
            else out.push({ type: 'play', handIdx });
        } else if (c.target === 'enemySlot' || c.target === 'allySlot') {
            for (const f of freeSlots(c.target === 'enemySlot' ? foe : me))
                out.push({ type: 'play', handIdx, row: f.row, slot: f.slot });
        } else {
            const b = c.target === 'enemy' ? foe.board : me.board;
            b.forEach((_, idx) => out.push({ type: 'play', handIdx, target: { idx } }));
        }
    });
    if (me.deck.length && me.mana >= supplyCost(g)) out.push({ type: 'supply' });
    {
        const pw = heroOf(me).power;
        if (!me.powered && me.mana >= pw.cost) {
            if (pw.target === 'each')
                for (const aims of powerAimChoices(g, g.active, pw)) out.push({ type: 'power', aims });
            else if (pw.target === 'ally') me.board.forEach((_, idx) => out.push({ type: 'power', idx }));
            else if (pw.target === 'enemy') foe.board.forEach((_, idx) => out.push({ type: 'power', idx }));
            else if (placesCreature(pw.effects) && freeSlots(me).length)
                for (const f of freeSlots(me)) out.push({ type: 'power', row: f.row, slot: f.slot });
            else if (!pw.effects.some((e) => e.t === 'summon')) out.push({ type: 'power' });
        }
    }
    me.board.forEach((c, attacker) => {
        if (isReady(g, c)) for (const target of attackTargets(g, c)) out.push({ type: 'attack', attacker, target });
    });
    if (withRepositioning) {
        const free = freeSlots(me);
        me.board.forEach((c, idx) => {
            if (canMove(g, c)) for (const f of free) out.push({ type: 'move', idx, row: f.row, slot: f.slot });
            if (me.mana >= CONFIG.RECALL_COST && recallable(c.cardId)) out.push({ type: 'recall', idx });
        });
    }
    out.push({ type: 'endTurn' });
    return out;
}

/**
 * Le coup reçu est-il permis maintenant ? (le serveur vérifie ainsi chaque coup d'une partie en ligne avant de
 * l'appliquer : un jeu modifié ne peut ni attaquer deux fois, ni passer un Rempart, ni jouer hors de son tour…)
 * Attaque, déplacement, rappel, pouvoir, ravitaillement : le coup doit figurer dans legalActions.
 * Pose d'une carte et défausse : legalActions n'en liste qu'une forme par carte (1er exemplaire, cases libres) ;
 * on vérifie donc que cette carte est jouable, puis les bornes de la case et des cibles (le moteur fait le reste).
 */
export function isLegalAction(g: GameState, action: unknown): boolean {
    const a = action as Action;
    if (!a || typeof a !== 'object' || g.winner !== null) return false;
    if (a.type === 'endTurn') return true;
    const legal = legalActions(g);
    const me = g.players[g.active];
    const foe = g.players[other(g.active)];
    const sameCard = (x: Action, handIdx: number) => 'handIdx' in x && me.hand[x.handIdx] === me.hand[handIdx];
    switch (a.type) {
        case 'discard':
            return Number.isInteger(a.handIdx) && legal.some((x) => x.type === 'discard' && sameCard(x, a.handIdx));
        case 'play': {
            if (!Number.isInteger(a.handIdx) || me.hand[a.handIdx] === undefined) return false;
            const forms = legal.filter((x) => x.type === 'play' && sameCard(x, a.handIdx)) as Extract<
                Action,
                { type: 'play' }
            >[];
            if (!forms.length) return false;
            const c = card(me.hand[a.handIdx]);
            if (c.kind === 'creature') {
                const slotOk =
                    (a.row === 0 || a.row === 1) &&
                    Number.isInteger(a.slot) &&
                    a.slot! >= 0 &&
                    a.slot! < CONFIG.ROW_SIZE;
                const pushOk = a.push === undefined || a.push === -1 || a.push === 1 || a.push === 'v';
                const aimOk = a.target === undefined || aimTargets(g, g.active).includes(a.target.idx);
                return slotOk && pushOk && aimOk && (!forms[0].target || a.target !== undefined);
            }
            if (c.target === 'none') {
                if (a.target !== undefined) return false;
                if (a.row === undefined && a.slot === undefined) return true;
                // sort qui invoque : l'emplacement choisi doit être libre chez le joueur
                return (
                    placesCreature(c.onPlay) &&
                    (a.row === 0 || a.row === 1) &&
                    Number.isInteger(a.slot) &&
                    slotFree(me, a.row, a.slot!)
                );
            }
            if (c.target === 'enemySlot' || c.target === 'allySlot')
                return (
                    a.target === undefined &&
                    (a.row === 0 || a.row === 1) &&
                    Number.isInteger(a.slot) &&
                    slotFree(c.target === 'enemySlot' ? foe : me, a.row, a.slot!)
                );
            const board = c.target === 'enemy' ? foe.board : me.board;
            return (
                !!a.target &&
                inBoard(board, a.target.idx) &&
                (a.target.idx2 === undefined || inBoard(board, a.target.idx2))
            );
        }
        case 'power': {
            const pw = heroOf(me).power;
            // pouvoir à plusieurs cibles : trop de combinaisons pour les lister, on vérifie chaque cible
            if (pw.target === 'each')
                return (
                    legal.some((x) => x.type === 'power') &&
                    a.idx === undefined &&
                    a.row === undefined &&
                    powerAimsValid(g, g.active, pw, a.aims)
                );
            const key = actionKey(a);
            return legal.some((x) => actionKey(x) === key);
        }
        default: {
            const key = actionKey(a);
            return legal.some((x) => actionKey(x) === key);
        }
    }
}

/** Clé d'un coup, indépendante de l'ordre de ses champs (et sans les champs vides). */
const actionKey = (a: Action) =>
    JSON.stringify(
        Object.entries(a)
            .filter(([, v]) => v !== undefined)
            .sort(([x], [y]) => x.localeCompare(y)),
    );

/** Indice valide d'une créature de ce plateau ? */
const inBoard = (board: Creature[], idx: unknown) =>
    Number.isInteger(idx) && (idx as number) >= 0 && (idx as number) < board.length;

/** Perforant : trajet de l'excédent d'une attaque (avant de l'appliquer). Rien si la cible a une Armure ou si le coup
 *  ne la tue pas. Cible en 1re ligne : l'excédent touche d'abord la créature de 2e ligne de la même colonne (`backDmg`
 *  dégâts) ; s'il en reste après elle (et qu'elle n'a pas d'Armure), ou s'il n'y a personne derrière, le Cœur perd 1 PV. */
export function piercePath(
    g: GameState,
    side: Side,
    attacker: number,
    target: number | 'heart',
): { back?: Creature; backDmg: number; heart: boolean } | null {
    if (target === 'heart') return null;
    const a = g.players[side].board[attacker],
        foeSide = other(side),
        d = g.players[foeSide].board[target];
    if (!a || !d || !card(a.cardId).keywords.includes('perforant') || d.armor) return null;
    const atk = statsOf(g, side, a).atk,
        dRemain = statsOf(g, foeSide, d).hp - d.damage;
    let over = atk - Math.max(0, dRemain);
    if (over <= 0) return null;
    const back = d.row === 0 ? g.players[foeSide].board.find((x) => x.row === 1 && x.slot === d.slot) : undefined;
    let backDmg = 0;
    if (back) {
        const bRemain = statsOf(g, foeSide, back).hp - back.damage;
        backDmg = over;
        over = back.armor ? 0 : over - Math.max(0, bRemain);
    }
    return { back, backDmg, heart: over > 0 };
}

function doAttack(g: GameState, attacker: number, target: number | 'heart') {
    const side = g.active;
    const me = g.players[side];
    const foeSide = other(side);
    const foe = g.players[foeSide];
    const a = me.board[attacker];
    const ad = card(a.cardId);
    const as = statsOf(g, side, a);
    a.attacked = true;
    if (target === 'heart') {
        log(L(`  ${ad.name} frappe le Cœur`, `  ${ad.name} strikes the Heart`));
        hurtHeart(g, foeSide, 1);
    } else {
        const d = foe.board[target];
        const dd = card(d.cardId);
        const ds = statsOf(g, foeSide, d);
        const dRemain = ds.hp - d.damage;
        const aArmor = a.armor;
        const dArmor = d.armor;
        log(
            `  ${ad.name} (${as.atk}/${as.hp - a.damage}) ${L('attaque', 'attacks')} ${dd.name} (${ds.atk}/${dRemain})`,
        );
        // une attaque à distance (archers, mages, chamans, lanceurs) ne subit pas de riposte ; une créature endormie
        // non plus (elle dort), mais le coup la réveille
        const asleep = isAsleep(g, d);
        const pierce = piercePath(g, side, attacker, target); // calculé avant les dégâts
        const riposte = !(CONFIG.RANGED_SAFE && isRanged(a)) && !asleep;
        dealDamage(d, as.atk);
        if (riposte) dealDamage(a, ds.atk);
        if (asleep) {
            d.sleepUntil = undefined;
            d.wokePhase = Math.floor(g.turn / 2);
            if (d.damage < ds.hp) log(L(`  ${dd.name} se réveille en sursaut`, `  ${dd.name} wakes with a start`));
        }
        // Venin : la cible est empoisonnée (sauf Armure) ; elle perd des PV au début des prochains tours de son camp
        if (ad.keywords.includes('venin') && !dArmor && as.atk > 0) d.poison = CONFIG.POISON_TURNS;
        if (riposte && dd.keywords.includes('venin') && !aArmor && ds.atk > 0) a.poison = CONFIG.POISON_TURNS;
        // Perforant : l'excédent traverse la cible, touche la créature de 2e ligne juste derrière, puis le Cœur s'il en reste
        const pp = pierce;
        if (pp) {
            if (pp.back) {
                log(
                    L(
                        `  ${ad.name} transperce jusqu'à ${card(pp.back.cardId).name} (${pp.backDmg})`,
                        `  ${ad.name} pierces through to ${card(pp.back.cardId).name} (${pp.backDmg})`,
                    ),
                );
                dealDamage(pp.back, pp.backDmg);
            }
            if (pp.heart) hurtHeart(g, foeSide, 1);
        }
    }
    cleanup(g);
}

function doPlay(g: GameState, action: Extract<Action, { type: 'play' }>) {
    const side = g.active;
    const me = g.players[side];
    const foe = g.players[other(side)];
    // coup interdit (le serveur applique les coups reçus tels quels : c'est ici qu'on les refuse) : carte absente,
    // Lueur insuffisante, ou créature rappelée ce tour-ci (sinon rappel + rejeu immédiat effacerait poison, sommeil…)
    const id0 = me.hand[action.handIdx];
    if (id0 === undefined || costOf(g, id0) > me.mana || me.recalled.includes(id0))
        throw new Error(`coup refusé : ${id0 ?? '?'}`);
    const copy = me.hand.slice(0, action.handIdx).filter((x) => x === id0).length; // quel exemplaire (bonus « morts depuis la pioche »)
    const id = me.hand.splice(action.handIdx, 1)[0];
    const c = card(id);
    me.mana -= costOf(g, id);
    me.played++;
    log(L(`J${side + 1} joue ${c.name} (${c.cost} Lueur)`, `J${side + 1} plays ${c.name} (${c.cost} Glimmer)`));
    if (c.kind === 'creature') {
        let row = action.row ?? 0,
            slot = action.slot ?? 0;
        // emplacement occupé : la créature déjà là glisse sur l'emplacement voisin libre (côté `push` d'abord)
        // poussée vers le haut / le bas : la créature en place passe sur l'autre ligne, même colonne (si c'est libre)
        if (action.push === 'v' && !slotFree(me, row, slot) && slotFree(me, 1 - row, slot)) {
            const occ = me.board.find((x) => x.row === row && x.slot === slot)!;
            occ.row = (1 - row) as 0 | 1;
            log(L(`  ${card(occ.cardId).name} change de ligne`, `  ${card(occ.cardId).name} switches rows`));
            landOn(g, side, occ);
        }
        const to = action.push && action.push !== 'v' ? pushTarget(me, row, slot, action.push) : null;
        if (to !== null) {
            const occ = me.board.find((x) => x.row === row && x.slot === slot)!;
            occ.slot = to;
            log(L(`  ${card(occ.cardId).name} se décale`, `  ${card(occ.cardId).name} shifts over`));
            landOn(g, side, occ);
        } else if (!slotFree(me, row, slot)) {
            const f = freeSlots(me)[0];
            if (!f) throw new Error('plateau plein');
            row = f.row;
            slot = f.slot;
        }
        const nc = makeCreature(g, id, row, slot);
        if (countsDead(id)) nc.deadBase = me.deadMarks?.[id]?.splice(copy, 1)[0] ?? me.dead;
        const wi = me.wounds?.findIndex((w) => w.id === id) ?? -1;
        if (wi >= 0) {
            const w = me.wounds!.splice(wi, 1)[0];
            nc.damage = Math.min(w.damage, Math.max(0, c.hp - 1)); // jamais assez pour mourir en arrivant
            if (w.poison) nc.poison = w.poison;
            log(
                L(
                    `  ${c.name} revient blessée (−${nc.damage} PV${w.poison ? ', empoisonnée' : ''})`,
                    `  ${c.name} comes back wounded (−${nc.damage} HP${w.poison ? ', poisoned' : ''})`,
                ),
            );
        }
        me.board.push(nc);
        sortBoard(me);
        landOn(g, side, nc); // pièges et bénédictions de l'emplacement
        const aim = action.target ? foe.board[action.target.idx] : undefined; // cible choisie (index du plateau ennemi)
        for (const e of c.onPlay) runEffect(g, side, e, { self: nc, aim, source: c.id });
    } else if (c.target === 'enemySlot' || c.target === 'allySlot') {
        const spot = { row: (action.row ?? 0) as 0 | 1, slot: action.slot ?? 0 };
        for (const e of c.onPlay) runEffect(g, side, e, { spot, source: id });
        (me.grave ??= []).push(id);
    } else {
        const b = (c.target === 'enemy' ? foe : me).board;
        // sort qui invoque : emplacement choisi pour la 1re créature posée
        const spot = action.row !== undefined ? { row: action.row as 0 | 1, slot: action.slot ?? 0 } : undefined;
        const target = action.target ? b[action.target.idx] : undefined;
        // deux effets ciblés : le joueur peut choisir une 2e cible pour le 2e (sinon, la même) ; cibles fixées avant les effets
        const target2 = action.target?.idx2 !== undefined ? (b[action.target.idx2] ?? target) : target;
        let nT = 0;
        for (const e of c.onPlay)
            runEffect(g, side, e, {
                target: TARGETED.has(e.t) && nT++ >= 1 ? target2 : target,
                source: c.id,
                spot,
            });
        (me.grave ??= []).push(id);
    }
    cleanup(g);
}

/** Applique une action du joueur actif. Gère les changements de phase et de joueur. */
export function applyAction(g: GameState, action: Action) {
    if (g.winner !== null) return;
    if (g.bounced?.length) g.bounced = [];
    if (g.triggered?.length) g.triggered = [];
    {
        const p = g.players[g.active];
        if (p.discardDue && !p.hand.length) p.discardDue = 0;
        if (!p.discardDue) delete p.discardFrom;
        if (p.discardDue && action.type !== 'discard') throw new Error('défausse imposée d’abord');
    }
    switch (action.type) {
        case 'discard': {
            const p = g.players[g.active],
                id = p.hand[action.handIdx];
            if (!p.discardDue || id === undefined) throw new Error('défausse refusée');
            p.hand.splice(action.handIdx, 1);
            (p.grave ??= []).push(id);
            p.discardDue--;
            if (!p.discardDue) delete p.discardFrom;
            log(L(`J${g.active + 1} défausse ${card(id).name}`, `J${g.active + 1} discards ${card(id).name}`));
            break;
        }
        case 'play':
            doPlay(g, action);
            break;
        case 'move': {
            const p = g.players[g.active];
            const c = p.board[action.idx];
            if (!c || !canMove(g, c) || !slotFree(p, action.row, action.slot)) break;
            c.row = action.row;
            c.slot = action.slot;
            c.movedTurn = g.turn;
            c.attacked = true;
            sortBoard(p);
            landOn(g, g.active, c);
            cleanup(g);
            log(
                L(
                    `J${g.active + 1} déplace ${card(c.cardId).name} en ${action.row === 0 ? '1re' : '2e'} ligne`,
                    `J${g.active + 1} moves ${card(c.cardId).name} to the ${action.row === 0 ? 'front' : 'back'} row`,
                ),
            );
            break;
        }
        case 'recall': {
            const p = g.players[g.active];
            const c = p.board[action.idx];
            if (!c || p.mana < CONFIG.RECALL_COST || !recallable(c.cardId)) break;
            p.mana -= CONFIG.RECALL_COST;
            p.board.splice(action.idx, 1);
            p.hand.push(c.cardId);
            p.recalled.push(c.cardId);
            // le rappel ne soigne pas : PV perdus et poison reviennent avec elle (bonus et Armure, eux, sont perdus)
            if (c.damage > 0 || c.poison)
                (p.wounds ??= []).push({ id: c.cardId, damage: c.damage, ...(c.poison ? { poison: c.poison } : {}) });
            log(
                L(
                    `J${g.active + 1} rappelle ${card(c.cardId).name}`,
                    `J${g.active + 1} recalls ${card(c.cardId).name}`,
                ),
            );
            cleanup(g); // les voisins peuvent perdre un bonus
            break;
        }
        case 'supply': {
            const p = g.players[g.active];
            const cost = supplyCost(g);
            if (p.mana < cost || !p.deck.length) break; // autant de fois qu'on a de quoi payer
            p.mana -= cost;
            p.supplied = true;
            draw(g, g.active, 1);
            log(L(`J${g.active + 1} se ravitaille (pioche 1)`, `J${g.active + 1} resupplies (draws 1)`));
            break;
        }
        case 'power': {
            const side = g.active,
                p = g.players[side];
            const pw = heroOf(p).power;
            if (pw.target === 'each') {
                runPowerEach(g, side, pw, action.aims ?? []);
                break;
            }
            const target =
                pw.target === 'none'
                    ? undefined
                    : g.players[pw.target === 'ally' ? side : other(side)].board[action.idx ?? -1];
            if (p.powered || p.mana < pw.cost || (pw.target !== 'none' && !target)) break;
            p.mana -= pw.cost;
            p.powered = true;
            log(
                `J${side + 1}${L(' : ', ': ')}${pw.name}${target ? `${L(' sur ', ' on ')}${card(target.cardId).name}` : ''}`,
            );
            // pouvoir qui invoque : emplacement choisi pour la 1re créature posée
            const spot = action.row !== undefined ? { row: action.row as 0 | 1, slot: action.slot ?? 0 } : undefined;
            for (const e of pw.effects) runEffect(g, side, e, { target, spot });
            cleanup(g);
            break;
        }
        case 'attack':
            doAttack(g, action.attacker, action.target);
            break;
        case 'endTurn':
            finishTurn(g);
            break;
    }
    syncDeadMarks(g);
}

/**
 * Pouvoir `each` : chaque effet « … visée » frappe sa propre cible (fixées toutes avant les effets) ; les autres
 * effets s'appliquent normalement. Refusé si une cible manque dans un camp qui a des créatures.
 */
function runPowerEach(g: GameState, side: Side, pw: HeroPower, aims: number[]) {
    const p = g.players[side];
    const sides = powerAims(pw);
    const targets = sides.map((s, i) => g.players[s === 'ally' ? side : other(side)].board[aims[i] ?? -1]);
    const ok = sides.every((s, i) => targets[i] || !g.players[s === 'ally' ? side : other(side)].board.length);
    if (p.powered || p.mana < pw.cost || !ok || !targets.some(Boolean)) return;
    p.mana -= pw.cost;
    p.powered = true;
    const names = [...new Set(targets.filter(Boolean).map((t) => card(t!.cardId).name))];
    log(`J${side + 1}${L(' : ', ': ')}${pw.name}${names.length ? `${L(' sur ', ' on ')}${names.join(', ')}` : ''}`);
    let n = 0;
    for (const e of pw.effects) runEffect(g, side, e, { target: TARGETED.has(e.t) ? targets[n++] : undefined });
    cleanup(g);
}

export function boardPower(g: GameState, side: Side): number {
    let t = 0;
    for (const c of g.players[side].board) {
        const s = statsOf(g, side, c);
        t += s.atk + Math.max(0, s.hp - c.damage);
    }
    return t;
}

function finishTurn(g: GameState) {
    g.turn++;
    // pas de limite de tours (MAX_TURNS=0) : seule une garde de sécurité très lointaine, jamais atteinte en pratique
    if (g.turn >= (CONFIG.MAX_TURNS_EACH || 60) * 2) {
        const [a, b] = g.players;
        if (a.heart !== b.heart) g.winner = a.heart > b.heart ? 0 : 1;
        else {
            const pa = boardPower(g, 0);
            const pb = boardPower(g, 1);
            g.winner = pa === pb ? 'draw' : pa > pb ? 0 : 1;
        }
        g.endReason = 'limite de tours';
        return;
    }
    g.active = other(g.active);
    if (g.turn % 2 === 0) startRound(g); // nouvelle manche : nouvel événement
    if (g.winner !== null) return;
    beginTurn(g, true);
}

/** Copie rapide de l'état (utilisée en masse par les bots). */
export function cloneState(g: GameState): GameState {
    const cp = (p: Player): Player => ({
        ...p,
        deck: p.deck.slice(),
        hand: p.hand.slice(),
        board: p.board.map((c) => ({ ...c })),
        recalled: p.recalled.slice(),
        ...(p.wounds ? { wounds: p.wounds.slice() } : {}),
        ...(p.marks ? { marks: p.marks.slice() } : {}),
        grave: (p.grave ?? []).slice(),
    });
    return { ...g, players: [cp(g.players[0]), cp(g.players[1])] }; // events : partagé, jamais modifié
}

export function describeState(g: GameState): string {
    const row = (side: Side) =>
        g.players[side].board
            .map((c) => {
                const tag = c.row === 0 ? '' : '²';
                const s = statsOf(g, side, c);
                return `[${tag}${card(c.cardId).name.slice(0, 12)} ${s.atk}/${s.hp - c.damage}${c.armor ? '🛡' : ''}]`;
            })
            .join(' ') || '(vide)';
    const hdr = (side: Side) => {
        const p = g.players[side];
        return `J${side + 1} ❤${p.heart} lueur ${p.mana}/${p.maxMana} main ${p.hand.length}`;
    };
    return `${hdr(1)}\n  ${row(1)}\n  ${row(0)}\n${hdr(0)}`;
}
