import type { Card, Faction } from '../types.ts';
import { HUMAINS } from './humains.ts';
import { ORCS } from './orcs.ts';
import { HUMAINS2 } from './humains2.ts';
import { ORCS2 } from './orcs2.ts';
import { SQUELETTES } from './squelettes.ts';
import { ELFES } from './elfes.ts';
import { SQUELETTES2 } from './squelettes2.ts';
import { ELFES2 } from './elfes2.ts';
import { NAINS } from './nains.ts';
import { NAINS2 } from './nains2.ts';
import { DEMONS } from './demons.ts';
import { DEMONS2 } from './demons2.ts';
import { HUMAINS3 } from './humains3.ts';
import { ORCS3 } from './orcs3.ts';
import { SQUELETTES3 } from './squelettes3.ts';
import { ELFES3 } from './elfes3.ts';
import { NAINS3 } from './nains3.ts';
import { DEMONS3 } from './demons3.ts';
import { HUMAINS4 } from './humains4.ts';
import { ORCS4 } from './orcs4.ts';
import { SQUELETTES4 } from './squelettes4.ts';
import { ELFES4 } from './elfes4.ts';
import { NAINS4 } from './nains4.ts';
import { DEMONS4 } from './demons4.ts';
import { BASIC, rarityOf } from './rarity.ts';
import { applyCycle } from './cycle.ts';
import { LEGENDES } from './legendes.ts';
import { builder } from './helpers.ts';
import { FACTIONS } from '../factions.ts';

/** Gardes de départ : chaque joueur commence avec une rangée de Gardes 1/1 en 1re ligne (CONFIG.GUARDS). */
const GUARD_NAME: Record<string, string> = { humains: 'Garde du royaume', orcs: 'Garde orc', squelettes: 'Garde squelette', elfes: 'Sentinelle elfe', nains: 'Garde nain', demons: 'Garde diablotin' };
export const GUARDS = FACTIONS.map((f) => builder(f.id).summoned('garde', GUARD_NAME[f.id] ?? 'Garde', 1, 1, { tags: ['garde'] }));
export const guardOf = (f: Faction) => `${FACTIONS.find((x) => x.id === f)!.prefix}_x_garde`;

export const ALL_CARDS: Card[] = [...HUMAINS, ...HUMAINS2, ...ORCS, ...ORCS2, ...SQUELETTES, ...SQUELETTES2, ...ELFES, ...ELFES2, ...NAINS, ...NAINS2, ...DEMONS, ...DEMONS2, ...HUMAINS3, ...ORCS3, ...SQUELETTES3, ...ELFES3, ...NAINS3, ...DEMONS3, ...HUMAINS4, ...ORCS4, ...SQUELETTES4, ...ELFES4, ...NAINS4, ...DEMONS4, ...GUARDS, ...LEGENDES];
for (const c of ALL_CARDS) { c.rarity = rarityOf(c.id); c.basic = BASIC.has(c.id); }
applyCycle(ALL_CARDS);   // bonus et malus de Jour / Nuit carte par carte (src/cards/cycle.ts)

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c]));

/** Cartes jouables en deck, par faction (hors cartes invoquées). */
export const CARDS_OF: Record<Faction, Card[]> = {
  humains: [...HUMAINS, ...HUMAINS2, ...HUMAINS3, ...HUMAINS4, ...LEGENDES.filter((c) => c.faction === 'humains')].filter((c) => c.collectible),
  orcs: [...ORCS, ...ORCS2, ...ORCS3, ...ORCS4, ...LEGENDES.filter((c) => c.faction === 'orcs')].filter((c) => c.collectible),
  squelettes: [...SQUELETTES, ...SQUELETTES2, ...SQUELETTES3, ...SQUELETTES4, ...LEGENDES.filter((c) => c.faction === 'squelettes')].filter((c) => c.collectible),
  elfes: [...ELFES, ...ELFES2, ...ELFES3, ...ELFES4, ...LEGENDES.filter((c) => c.faction === 'elfes')].filter((c) => c.collectible),
  nains: [...NAINS, ...NAINS2, ...NAINS3, ...NAINS4, ...LEGENDES.filter((c) => c.faction === 'nains')].filter((c) => c.collectible),
  demons: [...DEMONS, ...DEMONS2, ...DEMONS3, ...DEMONS4, ...LEGENDES.filter((c) => c.faction === 'demons')].filter((c) => c.collectible),
};
