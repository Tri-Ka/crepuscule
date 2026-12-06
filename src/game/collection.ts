// Collection du joueur (sauvegardée dans le navigateur) : gemmes, exemplaires possédés, ouverture de packs.
// Départ : les 20 cartes de base de chaque faction en 2 exemplaires et de quoi ouvrir un pack.

import { EXCLUSIVE } from '../cards/defis.ts';
import { CARD_BY_ID, CARDS_OF } from '../cards/index.ts';
import { editionOf, maxCopies, rarityOf, rarityRank, type Edition } from '../cards/rarity.ts';
import type { Faction, Rarity } from '../types.ts';
import { FACTION_IDS } from '../factions.ts';
import { report, scheduleSync } from './account.ts';
import type { QuestDay, QuestWeek } from './quests.ts';
import { bumpStat } from './stats.ts';

const KEY = 'crepuscule.collection';
export const PACK_PRICE = 100;
export const PACK_SIZE = 5;
export const WIN_GEMS = 50, LOSS_GEMS = 0;   // perdre (ou capituler) ne rapporte rien
/** Prix de revente d'un exemplaire (fiche de la carte, dans le deck). */
export const REFUND: Record<Rarity, number> = { commune: 5, rare: 15, legendaire: 60 };
/** Chances d'une carte de pack par rareté (%). La 5e carte est au moins rare. */
const WEIGHTS: [Rarity, number][] = [['commune', 70], ['rare', 27], ['legendaire', 3]];
/** Parmi les légendaires tirées, chances de chaque édition (%) : une illustrée ou une or est plus rare, carte par carte, qu'une légendaire standard. */
const EDITIONS: [Edition, number][] = [['standard', 83], ['illustree', 12], ['or', 4], ['prisme', 1]];
/** Revente des légendaires selon l'édition. */
const REFUND_ED: Record<Edition, number> = { standard: 60, illustree: 150, or: 400, prisme: 1000 };

/** daily : jour (local, « AAAA-MM-JJ ») du dernier cadeau journalier ouvert. */
interface Save { gems: number; owned: Record<string, number>; seen: Record<string, boolean>; daily?: string; quests?: QuestDay; weekly?: QuestWeek; /** packs gagnés (campagne) pas encore ouverts */ pending?: PackKind[] }

function starter(): Save {
  const owned: Record<string, number> = {};
  for (const f of FACTION_IDS) for (const c of CARDS_OF[f]) if (c.basic) owned[c.id] = 2;
  return { gems: PACK_PRICE, owned, seen: {} };
}

function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && typeof s.gems === 'number' && s.owned) {
      for (const [id, n] of Object.entries(starter().owned)) s.owned[id] = Math.max(s.owned[id] ?? 0, n);   // nouvelles cartes de base
      s.seen ??= {};
      return s;
    }
  } catch { /* ignoré */ }
  return starter();
}

export const collection = load();
export const saveCollection = () => { try { localStorage.setItem(KEY, JSON.stringify(collection)); } catch { /* ignoré */ } scheduleSync(); };
/** Relit la collection (après chargement de la sauvegarde d'un compte). */
export function reloadCollection() { const s = load(); collection.gems = s.gems; collection.owned = s.owned; collection.seen = s.seen; collection.daily = s.daily; collection.quests = s.quests; collection.weekly = s.weekly; collection.pending = s.pending; }

export const owned = (id: string) => collection.owned[id] ?? 0;
/** Exemplaires utilisables dans un deck (possédés, dans la limite de la rareté). */
export const usable = (id: string) => Math.min(owned(id), maxCopies(id));
export const poolOf = (f: Faction) => Object.fromEntries(CARDS_OF[f].map((c) => [c.id, usable(c.id)]));
export const ownedCount = (f: Faction) => CARDS_OF[f].filter((c) => owned(c.id) > 0).length;

export function addGems(n: number) { collection.gems += n; saveCollection(); }

/** Packs gagnés en attente d'ouverture (récompenses de campagne) : ils attendent dans la boutique. */
export const pendingPacks = (): PackKind[] => collection.pending ?? [];
export function addPendingPack(kind: PackKind) { (collection.pending ??= []).push(kind); saveCollection(); }
/** Ouvre le pack en attente n° i (gratuit) : ses cartes rejoignent la collection. */
export function openPendingPack(i: number, rng: () => number = Math.random): { kind: PackKind; cards: PackCard[] } | null {
  const list = collection.pending ?? [], kind = list[i];
  if (kind === undefined) return null;
  list.splice(i, 1);
  const cards = openPack(kind, rng, 0) ?? [];
  saveCollection();
  return { kind, cards };
}

/** Carte légendaire offerte (récompense de campagne) : une de la faction, de préférence pas encore possédée. */
export function grantLegendary(f: Faction, rng: () => number = Math.random): string | null {
  const all = CARDS_OF[f].filter((c) => !c.basic && !EXCLUSIVE.has(c.id) && rarityOf(c.id) === 'legendaire');
  const fresh = all.filter((c) => owned(c.id) === 0), pool = fresh.length ? fresh : all;
  if (!pool.length) return null;
  const c = pool[Math.floor(rng() * pool.length)];
  collection.owned[c.id] = owned(c.id) + 1;
  saveCollection();
  report('gift', { card: c.id, reason: 'campaign' });
  return c.id;
}

export interface PackCard { id: string; rarity: Rarity; isNew: boolean; extra: boolean }

/** Pack « mystère » : cartes de toutes les factions mélangées. */
export const MYSTERY = 'mystere';
export type PackKind = Faction | typeof MYSTERY;

/** Ouvre un pack (paie `price`, PACK_PRICE par défaut) : 5 cartes hors cartes de base, la dernière au moins rare ; mystère : toutes factions. */
export function openPack(f: PackKind, rng: () => number = Math.random, price = PACK_PRICE, daily = false): PackCard[] | null {
  if (collection.gems < price) return null;
  collection.gems -= price;
  const pool = (f === MYSTERY ? FACTION_IDS.flatMap((x) => CARDS_OF[x]) : CARDS_OF[f]).filter((c) => !c.basic && !EXCLUSIVE.has(c.id));
  const out: PackCard[] = [];
  for (let i = 0; i < PACK_SIZE; i++) {
    let r: Rarity = 'commune';
    let x = rng() * 100;
    for (const [rar, w] of WEIGHTS) { if (x < w) { r = rar; break; } x -= w; }
    if (i === PACK_SIZE - 1 && r === 'commune') r = 'rare';
    let cands = pool.filter((c) => rarityOf(c.id) === r);
    if (r === 'legendaire') {
      let e: Edition = 'standard', y = rng() * 100;
      for (const [ed, w] of EDITIONS) { if (y < w) { e = ed; break; } y -= w; }
      const byEd = cands.filter((c) => editionOf(c.id) === e);
      if (byEd.length) cands = byEd;
    }
    if (!cands.length) cands = pool;
    const c = cands[Math.floor(rng() * cands.length)];
    const before = owned(c.id);
    collection.owned[c.id] = before + 1;   // exemplaires sans limite : les doubles se revendent depuis la fiche de la carte
    out.push({ id: c.id, rarity: rarityOf(c.id), isNew: before === 0, extra: before >= maxCopies(c.id) });
  }
  // les légendaires en dernier : la meilleure carte se révèle à la fin
  out.sort((a, b) => rarityRank(a.id) - rarityRank(b.id));
  saveCollection();
  bumpStat('packs');
  report('pack', { kind: f, price, ...(daily ? { daily: true } : {}), cards: out.map((c) => ({ id: c.id, rarity: c.rarity, isNew: c.isNew })), gemsAfter: collection.gems });
  return out;
}

// ----- cadeau journalier : un pack mystère offert par jour (jour du calendrier local, renouvelé à minuit) -----
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Le cadeau du jour attend d'être ouvert. */
export const dailyReady = () => collection.daily !== dayKey();
/** Temps avant le prochain cadeau (minuit, heure locale), en ms. */
export function msToNextDaily() {
  const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
  return m.getTime() - n.getTime();
}
/** Ouvre le cadeau du jour (pack mystère gratuit), ou null s'il est déjà pris. */
export function claimDaily(): PackCard[] | null {
  if (!dailyReady()) return null;
  collection.daily = dayKey();
  bumpStat('daily');
  return openPack(MYSTERY, Math.random, 0, true);
}

/** Carte encore jamais regardée dans le deck (pastille « nouveau »). */
export const isUnseen = (id: string) => owned(id) > 0 && !CARD_BY_ID[id].basic && !collection.seen[id];
export const markSeen = (id: string) => { if (!collection.seen[id]) { collection.seen[id] = true; saveCollection(); } };

/** Exemplaires qu'on peut revendre : tous sauf le dernier (les 2 offerts pour une carte de base). */
export const sellable = (id: string) => Math.max(0, owned(id) - (CARD_BY_ID[id].basic ? 2 : 1));
export const sellPrice = (id: string) => (rarityOf(id) === 'legendaire' ? REFUND_ED[editionOf(id)] : REFUND[rarityOf(id)]);
/** Revend un exemplaire contre des gemmes. */
export function sellOne(id: string): boolean {
  if (sellable(id) <= 0) return false;
  collection.owned[id] = owned(id) - 1;
  collection.gems += sellPrice(id);
  saveCollection();
  bumpStat('sold');
  report('sell', { card: id, price: sellPrice(id), gemsAfter: collection.gems });
  return true;
}
