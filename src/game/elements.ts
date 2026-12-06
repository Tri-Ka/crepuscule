// Type d'attaque d'une carte (feu, glace, poison, flèche…) : choisit le projectile et l'éclat d'impact de ses attaques et
// de ses effets d'entrée / de sort (src/game/projectiles.ts). Déduit de la carte : mots du nom et du texte (FR et EN),
// mots-clés (Venin), tags (archer, canonnier, mage, dragon…), puis peuple par défaut.

import { CARD_BY_ID } from '../cards/index.ts';
import type { Card, Faction } from '../types.ts';

export type Elem = 'feu' | 'glace' | 'poison' | 'foudre' | 'fleche' | 'fleche_feu' | 'fleche_poison' | 'balle' | 'boulet' | 'hache' | 'crachat'
  | 'arcane' | 'sacre' | 'ombre' | 'nature' | 'physique';

const W_FOUDRE = /foudr|\béclairs?\b|\borages?\b|tonnerre|lightning|thunder|\bstorm|\bbolt/i;
const W_GLACE = /glac|givr|\bgel[ésée]*\b|neige|frimas|blizzard|congel|\bice\b|\bicy\b|frost|snow|freez/i;
const W_FEU = /\bfeux?\b|flamm|brais|incend|brûl|ardent|\blave\b|magma|pyro|cendr|fournaise|\bfire|flame|burn|blaze|ember|lava|inferno|scorch/i;
const W_EXPLOSIF = /bomb|pétard|petard|poudre|tonnelet|baril|explos|canon|mortier|grenade|powder|keg|cannon|mortar/i;
const W_ARME = /javelot|\blances?\b|hache|fronde|\bjavelin|\bspear|\baxe|\bsling/i;
const W_TRAIT = /flèche|fleche|carreau|\btraits?\b|\barrow|\bbolt/i;
const W_LAME = /sabre|\blames?\b|épée|\bcoup\b|frappe|marteau|\bsword|\bblade|\bstrike|\bhammer|\bslash/i;
const W_NECRO = /nécro|necro/i;
const W_POISON = /poison|venin|toxi|peste|acide|venom|plague|\bacid/i;
const W_SACRE = /sacr|saint|béni|bénédiction|divin|lumière|\bholy|blessed|divine|\blight\b|radian/i;
const W_OMBRE = /ombre|ténèbr|maudi|malédiction|nécro|âme|\bshadow|dark|curse|necro|\bsoul/i;

const BY_FACTION: Record<Faction, Elem> = {
  humains: 'sacre', orcs: 'hache', squelettes: 'ombre', elfes: 'nature', nains: 'arcane', demons: 'feu',
  fees: 'arcane', sauriens: 'poison', pirates: 'boulet', dragons: 'feu',
};

const cache = new Map<string, Elem>();

/** Type d'attaque d'une carte. `ranged` : la carte tire (sinon, mêlée : le type ne sert qu'à l'impact). */
export function elemOf(id: string): Elem {
  const hit = cache.get(id);
  if (hit) return hit;
  const c = CARD_BY_ID[id];
  const e = c ? compute(c) : 'physique';
  cache.set(id, e);
  return e;
}

function compute(c: Card): Elem {
  // le nom dit l'élément (le texte peut citer d'autres cartes : « invoque Feu follet ») ; le texte ne compte que pour
  // ses verbes d'effet (brûle, gèle, empoisonne)
  const words = `${c.name} ${(c.text ?? '').match(/brûl\S*|enflamm\S*|gèle\S*|congèle\S*|empoisonn\S*|burn\S*|freez\S*|poison\S*/gi)?.join(' ') ?? ''}`;
  const tags = c.tags ?? [], has = (...t: string[]) => t.some((x) => tags.includes(x));
  const fire = W_FEU.test(words), ice = W_GLACE.test(words);
  // tireurs à arme : la forme du projectile prime
  if (has('archer', 'arbaletrier', 'rodeur', 'vigie')) return fire ? 'fleche_feu' : ice ? 'glace'
    : (c.keywords ?? []).includes('venin') || W_POISON.test(words) ? 'fleche_poison' : 'fleche';
  if (has('mousquetaire', 'flibustier')) return 'balle';
  if (has('canonnier', 'artilleur', 'navire') || W_EXPLOSIF.test(c.name)) return 'boulet';
  if (has('cracheur')) return fire ? 'feu' : 'crachat';
  // éléments nommés dans la carte
  if (W_FOUDRE.test(words)) return 'foudre';
  if (ice) return 'glace';
  if (fire) return 'feu';
  if ((c.keywords ?? []).includes('venin') || W_POISON.test(words)) return 'poison';
  // lanceurs (javelots, hachettes, frondes)
  if (has('lanceur') || W_ARME.test(c.name)) return 'hache';
  if (c.kind !== 'creature' && W_TRAIT.test(c.name)) return 'fleche';
  if (W_NECRO.test(c.name)) return 'ombre';
  // lanceurs de sorts et créatures typées
  if (has('dragon', 'wyverne', 'dragonnier', 'diablotin', 'demoniste', 'demon')) return 'feu';
  if (has('clerc')) return 'sacre';
  if (has('sorcier')) return c.faction === 'squelettes' || c.faction === 'demons' ? 'ombre' : 'arcane';
  if (has('mage', 'runiste', 'fee', 'lutin', 'farfadet', 'sirene')) return 'arcane';
  if (has('druide', 'chaman', 'sylvain', 'champignon', 'korrigan')) return 'nature';
  if (has('squelette', 'mortvivant', 'fantome', 'esprit') && c.faction === 'squelettes') return 'ombre';
  if (c.kind !== 'creature') {
    if (W_LAME.test(c.name)) return 'physique';
    if (W_SACRE.test(words)) return 'sacre';
    if (W_OMBRE.test(words)) return 'ombre';
    return BY_FACTION[c.faction as Faction] ?? 'arcane';
  }
  return 'physique';
}
