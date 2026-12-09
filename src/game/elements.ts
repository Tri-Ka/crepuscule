// Type d'attaque d'une carte (feu, glace, poison, flèche…) : choisit le projectile et l'éclat d'impact de ses attaques et
// de ses effets d'entrée / de sort (src/game/projectiles.ts). Déduit de la carte : mots du nom et du texte (FR et EN),
// mots-clés (Venin), tags (archer, canonnier, mage, dragon…), puis peuple par défaut.

import { CARD_BY_ID } from '../cards/index.ts';
import type { Card, Faction, Weapon } from '../types.ts';

export type Elem =
    | 'feu'
    | 'glace'
    | 'poison'
    | 'foudre'
    | 'fleche'
    | 'fleche_feu'
    | 'fleche_poison'
    | 'balle'
    | 'boulet'
    | 'hache'
    | 'crachat'
    | 'arcane'
    | 'sacre'
    | 'ombre'
    | 'nature'
    | 'physique';

const W_FOUDRE = /foudr|\béclairs?\b|\borages?\b|tonnerre|lightning|thunder|\bstorm|\bbolt/i;
const W_GLACE = /glac|givr|\bgel[ésée]*\b|neige|frimas|blizzard|congel|\bice\b|\bicy\b|frost|snow|freez/i;
const W_FEU =
    /\bfeux?\b|flamm|brais|incend|brûl|ardent|\blave\b|magma|pyro|cendr|fournaise|\bfire|flame|burn|blaze|ember|lava|inferno|scorch/i;
const W_ARME_FEU = /pistolet|mousquet|tromblon|fusil|arquebuse|pistol|musket|blunderbuss|rifle/i;
const W_EXPLOSIF = /bomb|pétard|petard|poudre|tonnelet|baril|explos|canon|mortier|grenade|powder|keg|cannon|mortar/i;
const W_ARME = /javelot|\blances?\b|hache|fronde|\bjavelin|\bspear|\baxe|\bsling/i;
const W_TRAIT = /flèche|fleche|carreau|\btraits?\b|salves? des remparts|\btirs? de barrage|\barrow|\bbolt|\bvolley/i; // « Salve de proue » reste un boulet (pirates)
const W_LAME = /sabre|\blames?\b|épée|\bcoup\b|frappe|marteau|\bsword|\bblade|\bstrike|\bhammer|\bslash/i;
const W_NECRO = /nécro|necro/i;
const W_POISON = /poison|venin|toxi|peste|acide|venom|plague|\bacid/i;
const W_SACRE = /sacr|saint|béni|bénédiction|divin|lumière|\bholy|blessed|divine|\blight\b|radian/i;
const W_OMBRE = /ombre|ténèbr|maudi|malédiction|nécro|âme|\bshadow|dark|curse|necro|\bsoul/i;

const BY_FACTION: Record<Faction, Elem> = {
    humains: 'sacre',
    orcs: 'hache',
    squelettes: 'ombre',
    elfes: 'nature',
    nains: 'arcane',
    demons: 'feu',
    fees: 'arcane',
    sauriens: 'poison',
    pirates: 'boulet',
    dragons: 'feu',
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
    // une arme tenue (même lancée à la main, ex. le grimoire de la bibliothécaire) : un coup physique, pas un sort
    if (c.weapon) return 'physique';
    // le nom dit l'élément (le texte peut citer d'autres cartes : « invoque Feu follet ») ; le texte ne compte que pour
    // ses verbes d'effet (brûle, gèle, empoisonne)
    const words = `${c.name} ${(c.text ?? '').match(/brûl\S*|enflamm\S*|gèle\S*|congèle\S*|empoisonn\S*|burn\S*|freez\S*|poison\S*/gi)?.join(' ') ?? ''}`;
    const tags = c.tags ?? [],
        has = (...t: string[]) => t.some((x) => tags.includes(x));
    const fire = W_FEU.test(words),
        ice = W_GLACE.test(words);
    // tireurs à arme : la forme du projectile prime
    if (has('archer', 'arbaletrier', 'rodeur', 'vigie'))
        return fire
            ? 'fleche_feu'
            : ice
              ? 'glace'
              : (c.keywords ?? []).includes('venin') || W_POISON.test(words)
                ? 'fleche_poison'
                : 'fleche';
    if (has('mousquetaire', 'flibustier') || W_ARME_FEU.test(c.name)) return 'balle';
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

// ---------- éclat d'un coup au corps à corps, selon l'arme de la créature ----------
const W_MASSE = /marteau|masse|massue|gourdin|enclume|maillet|\bpoings? de pierre|hammer|mace|club|maul/i;
const W_HACHE = /hache|hachette|cognée|\baxe/i;
const W_LANCE = /lance|pique|javelot|trident|hallebarde|\bspear|\bpike|trident|halberd|lancer/i;
const BITE_TAGS = new Set(['croco', 'tortue', 'grenouille']);
const CLAW_TAGS = new Set(['bete']);
const SMASH_TAGS = new Set(['golem', 'brute']);
/** Image d'impact de chaque arme d'illustration (le son suit l'image, voir FX_SOUND dans src/game/audio.ts). */
const WEAPON_FX: Record<Weapon, string> = {
    lame: 'fx_epee',
    hache: 'fx_hache',
    lance: 'fx_lance',
    contondant: 'fx_masse',
    mains: 'fx_poing',
    crocs: 'fx_morsure',
    griffes: 'fx_entaille',
};
/** Image d'impact d'un coup au corps à corps : `kind` = coup normal, fatal (sans Armure), sur une Armure, ou à mains nues. */
export function meleeFx(id: string, kind: 'normal' | 'fatal' | 'armure' | 'poing'): string {
    if (kind === 'poing') return 'fx_poing';
    if (kind === 'armure') return 'fx_metal';
    const c = CARD_BY_ID[id];
    const name = c?.name ?? '';
    const tags = c?.tags ?? [];
    let w = 'fx_epee';
    if (c?.weapon)
        w = WEAPON_FX[c.weapon]; // l'arme de l'illustration, si la carte la donne
    else if (W_MASSE.test(name) || tags.some((t) => SMASH_TAGS.has(t))) w = 'fx_masse';
    else if (W_HACHE.test(name) || tags.includes('grunt')) w = 'fx_hache';
    else if (W_LANCE.test(name)) w = 'fx_lance';
    else if (tags.some((t) => BITE_TAGS.has(t))) w = 'fx_morsure';
    else if (tags.some((t) => CLAW_TAGS.has(t))) w = 'fx_entaille'; // griffes : réservées aux bêtes
    if (kind === 'fatal') return w === 'fx_masse' ? 'fx_critique' : 'fx_sang';
    return w;
}

/** Coup contondant ou à mains nues (masse, marteau, golem, grimoire, poings…) : il sonne comme un coup de poing. */
export const isBlunt = (id: string) => ['fx_masse', 'fx_poing'].includes(meleeFx(id, 'normal'));

/** Poing qui frappe (coups à mains nues), selon qui cogne : pierre (golems, colosses), peau verte (orcs), gantelet (humains, nains),
 *  gant clouté (pirates), poing bandé (brutes, videurs), sinon poing nu. */
export function fistFx(id: string): string {
    const c = CARD_BY_ID[id];
    const tags = c?.tags ?? [];
    if (tags.includes('golem') || /golem|colosse|titan|geant|gardien_portes/.test(id)) return 'fx_poing_main_7';
    if (c?.faction === 'orcs') return 'fx_poing_main_2';
    if (id === 'h_hercule') return 'fx_poing_main_1';
    if (c?.faction === 'humains' || c?.faction === 'nains') return 'fx_poing_main_4';
    if (c?.faction === 'pirates') return 'fx_poing_main_3';
    if (tags.includes('brute') || /videur|bagarreur|lutteur|cogneur/.test(id)) return 'fx_poing_main_6';
    return 'fx_poing_main_1';
}
