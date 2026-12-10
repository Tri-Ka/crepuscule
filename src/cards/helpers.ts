// Constructeurs de cartes + génération automatique du texte de règles.

import type { SpellTarget } from '../types.ts';
import type { Card, Effect, Faction, Grow, Keyword, Scaling, ScalingCond, SlotMark, Weapon, Figure } from '../types.ts';
import { FACTION } from '../factions.ts';
import { EN, L } from '../i18n.ts';
import { NAMES_EN } from './names-en.ts';
import { isTrap, markText } from '../marks.ts';

export interface CreatureOpts {
    tags?: string[];
    kw?: Keyword[];
    scaling?: Scaling[];
    onPlay?: Effect[];
    onDeath?: Effect[];
    grow?: Grow[];
    /** Dort (n'attaque pas) le Jour ou la Nuit : à compenser par de grosses stats. */
    sleeps?: 'day' | 'night';
    /** Arme tenue sur l'illustration (image et son du coup au corps à corps). */
    weapon?: Weapon;
    /** Personnages de l'illustration (genre ou espèce, nombre). */
    figures?: Figure[];
}

export const atk = (amount: number, when: ScalingCond): Scaling => ({ stat: 'atk', amount, when });
export const hp = (amount: number, when: ScalingCond): Scaling => ({ stat: 'hp', amount, when });
/** Croissance permanente à chaque Jour / Nuit passé sur le plateau. */
export const grow = (stat: 'atk' | 'hp', amount: number, when: 'day' | 'night'): Grow => ({ stat, amount, when });

// Effets de marque d'emplacement (pièges, bénédictions), pour alléger l'écriture des cartes.
/** Sort : piège l'emplacement vide ennemi choisi (cible 'enemySlot'). */
export const trap = (mark: SlotMark): Effect => ({ t: 'markEnemySlot', mark });
/** Sort : bénit l'emplacement vide allié choisi (cible 'allySlot'). */
export const bless = (mark: SlotMark): Effect => ({ t: 'markAllySlot', mark });
/** Piège tous les emplacements vides ennemis. */
export const trapAll = (mark: SlotMark): Effect => ({ t: 'markEnemySlots', mark });
/** Bénit tous ses emplacements vides. */
export const blessAll = (mark: SlotMark): Effect => ({ t: 'markAllySlots', mark });
/** Créature : bénit les emplacements vides voisins (même ligne). */
export const blessNear = (mark: SlotMark): Effect => ({ t: 'markAdjacentSlots', mark });
/** Créature, à sa mort : laisse la marque sur l'emplacement qu'elle libère. */
export const blessOwn = (mark: SlotMark): Effect => ({ t: 'markOwnSlot', mark });

/** Noms des cartes invoquées, pour le texte des effets (à définir avant les cartes qui les invoquent). */
const NAME_BY_ID: Record<string, string> = {};

const KW_FR: Record<Keyword, string> = {
    raid: L('Raid', 'Charge'),
    venin: L('Venin', 'Venom'),
    perforant: L('Perforant', 'Piercing'),
    armure: L('Armure', 'Armor'),
    rempart: L('Rempart', 'Bulwark'),
};

/** Types de créature au singulier, pour le texte des effets (même nom que sur la carte). */
const TAGN: Record<string, string> = EN
    ? {
          bete: 'beast',
          grunt: 'warrior',
          mortvivant: 'undead',
          soldat: 'soldier',
          gobelin: 'goblin',
          squelette: 'skeleton',
      }
    : { bete: 'bête', grunt: 'guerrier', mortvivant: 'mort-vivant' };
const tagn = (t: string) => TAGN[t] ?? t;

export function condText(w: ScalingCond): string {
    switch (w.c) {
        case 'adjAlly':
            return L('par voisin allié', 'per adjacent ally');
        case 'adjTag':
            return L(`par ${tagn(w.tag)} voisin`, `per adjacent ${tagn(w.tag)}`);
        case 'allyTag':
            return L(`par autre ${tagn(w.tag)} allié`, `per other allied ${tagn(w.tag)}`);
        case 'allies':
            return L('par autre allié', 'per other ally');
        case 'enemies':
            return L('par créature ennemie', 'per enemy creature');
        case 'dead':
            return L('par allié mort depuis sa pioche', 'per ally slain since drawn');
        case 'alone':
            return L('si seul', 'if alone');
        case 'full':
            return L('si le plateau est plein', 'if your board is full');
        case 'heartLE':
            return L(`si Cœur ≤ ${w.n}`, `if Heart ≤ ${w.n}`);
        case 'day':
            return L('de jour', 'by day');
        case 'night':
            return L('de nuit', 'at night');
        case 'front':
            return L('en 1re ligne', 'in the front row');
        case 'back':
            return L('en 2e ligne', 'in the back row');
    }
}

function effectTextFr(e: Effect): string {
    switch (e.t) {
        case 'healHeart':
            return `soigne ${e.n} PV au Cœur`;
        case 'hurtHeart':
            return `retire ${e.n} PV au Cœur ennemi`;
        case 'hitEnemy':
            return `${e.n} dégât${e.n > 1 ? 's' : ''} à la créature ennemie la plus forte`;
        case 'hitAllEnemies':
            return `${e.n} dégât${e.n > 1 ? 's' : ''} à chaque créature ennemie`;
        case 'buffAdjacent':
            return `+${e.atk}/+${e.hp} aux voisins`;
        case 'buffAllies':
            return `+${e.atk}/+${e.hp} aux autres alliés`;
        case 'buffSelf':
            return `+${e.atk}/+${e.hp}`;
        case 'draw':
            return `pioche ${e.n} carte${e.n > 1 ? 's' : ''}`;
        case 'hitTarget':
            return `${e.n} dégât${e.n > 1 ? 's' : ''} à une créature ennemie`;
        case 'killTargetIfHpLE':
            return `détruit une créature ennemie ayant ${e.n} PV ou moins`;
        case 'buffTarget':
            return `+${e.atk}/+${e.hp} à un allié`;
        case 'healTarget':
            return `soigne ${e.n} à un allié`;
        case 'armorTarget':
            return 'donne Armure à un allié';
        case 'poisonTarget':
            return 'empoisonne une créature ennemie';
        case 'weakenTarget':
            return `−${e.atk} ATQ à une créature ennemie`;
        case 'summon':
            return `invoque ${e.n > 1 ? e.n + '× ' : ''}${NAME_BY_ID[e.id] ?? e.id}`;
        case 'summonFromDeck':
            return `pose ${e.n} créature${e.n > 1 ? 's' : ''} de ton deck`;
        case 'poisonEnemy':
            return 'empoisonne la créature ennemie la plus forte';
        case 'poisonAllEnemies':
            return 'empoisonne toutes les créatures ennemies';
        case 'sleepTarget':
            return 'endort une créature ennemie';
        case 'sleepEnemy':
            return 'endort la créature ennemie la plus forte';
        case 'sleepAllEnemies':
            return 'endort toutes les créatures ennemies';
        case 'returnFromGrave':
            return e.n > 1
                ? `reprend en main tes ${e.n} dernières créatures mortes`
                : 'reprend en main ta dernière créature morte';
        case 'reviveFromGrave':
            return e.n > 1
                ? `ramène en jeu tes ${e.n} dernières créatures mortes`
                : 'ramène en jeu ta dernière créature morte';
        case 'bounceTarget':
            return 'renvoie une créature ennemie dans la main adverse';
        case 'bounceEnemy':
            return 'renvoie la créature ennemie la plus forte dans la main adverse';
        case 'bounceAllEnemies':
            return `renvoie en main les créatures ennemies de coût ${e.maxCost} ou moins`;
        case 'discardEnemy':
            return e.n > 1
                ? `l'adversaire défausse ${e.n} cartes de son choix`
                : "l'adversaire défausse 1 carte de son choix";
        case 'markEnemySlot':
            return `piège un emplacement ennemi vide (${markText(e.mark, false)})`;
        case 'markAllySlot':
            return `bénit un de tes emplacements vides (${markText(e.mark, false)})`;
        case 'markEnemySlots':
            return `piège tous les emplacements ennemis vides (${markText(e.mark, false)})`;
        case 'markAllySlots':
            return `bénit tous tes emplacements vides (${markText(e.mark, false)})`;
        case 'markAdjacentSlots':
            return `${isTrap(e.mark) ? 'piège' : 'bénit'} les emplacements vides voisins (${markText(e.mark, false)})`;
        case 'markOwnSlot':
            return `laisse ${isTrap(e.mark) ? 'un piège' : 'une bénédiction'} sur son emplacement (${markText(e.mark, false)})`;
    }
}

function effectTextEn(e: Effect): string {
    switch (e.t) {
        case 'healHeart':
            return `restore ${e.n} HP to your Heart`;
        case 'hurtHeart':
            return `${e.n} damage to the enemy Heart`;
        case 'hitEnemy':
            return `${e.n} damage to the strongest enemy creature`;
        case 'hitAllEnemies':
            return `${e.n} damage to each enemy creature`;
        case 'buffAdjacent':
            return `+${e.atk}/+${e.hp} to neighbors`;
        case 'buffAllies':
            return `+${e.atk}/+${e.hp} to other allies`;
        case 'buffSelf':
            return `+${e.atk}/+${e.hp}`;
        case 'draw':
            return `draw ${e.n} card${e.n > 1 ? 's' : ''}`;
        case 'hitTarget':
            return `${e.n} damage to an enemy creature`;
        case 'killTargetIfHpLE':
            return `destroy an enemy creature with ${e.n} HP or less`;
        case 'buffTarget':
            return `+${e.atk}/+${e.hp} to an ally`;
        case 'healTarget':
            return `heal an ally for ${e.n}`;
        case 'armorTarget':
            return 'give an ally Armor';
        case 'poisonTarget':
            return 'poison an enemy creature';
        case 'weakenTarget':
            return `−${e.atk} ATK to an enemy creature`;
        case 'summon':
            return `summon ${e.n > 1 ? e.n + '× ' : ''}${NAME_BY_ID[e.id] ?? e.id}`;
        case 'summonFromDeck':
            return `put ${e.n} creature${e.n > 1 ? 's' : ''} from your deck into play`;
        case 'poisonEnemy':
            return 'poison the strongest enemy creature';
        case 'poisonAllEnemies':
            return 'poison all enemy creatures';
        case 'sleepTarget':
            return 'put an enemy creature to sleep';
        case 'sleepEnemy':
            return 'put the strongest enemy creature to sleep';
        case 'sleepAllEnemies':
            return 'put all enemy creatures to sleep';
        case 'returnFromGrave':
            return e.n > 1
                ? `return your last ${e.n} dead creatures to your hand`
                : 'return your last dead creature to your hand';
        case 'reviveFromGrave':
            return e.n > 1
                ? `bring your last ${e.n} dead creatures back into play`
                : 'bring your last dead creature back into play';
        case 'bounceTarget':
            return "return an enemy creature to its owner's hand";
        case 'bounceEnemy':
            return "return the strongest enemy creature to its owner's hand";
        case 'bounceAllEnemies':
            return `return enemy creatures costing ${e.maxCost} or less to their owner's hand`;
        case 'discardEnemy':
            return `your opponent discards ${e.n} card${e.n > 1 ? 's' : ''} of their choice`;
        case 'markEnemySlot':
            return `trap an empty enemy slot (${markText(e.mark, true)})`;
        case 'markAllySlot':
            return `bless one of your empty slots (${markText(e.mark, true)})`;
        case 'markEnemySlots':
            return `trap every empty enemy slot (${markText(e.mark, true)})`;
        case 'markAllySlots':
            return `bless all your empty slots (${markText(e.mark, true)})`;
        case 'markAdjacentSlots':
            return `${isTrap(e.mark) ? 'trap' : 'bless'} the empty neighboring slots (${markText(e.mark, true)})`;
        case 'markOwnSlot':
            return `leaves a ${isTrap(e.mark) ? 'trap' : 'blessing'} on its slot (${markText(e.mark, true)})`;
    }
}

export const effectText = EN ? effectTextEn : effectTextFr;

/** À l'entrée d'une créature, les effets « sur la créature ennemie la plus forte » visent une créature choisie par le
 *  joueur : nommée une fois, puis reprise par un pronom (« 1 dégât à une créature ennemie, l'empoisonne »). */
function aimedText(e: Effect, first: boolean): string | null {
    const d = (n: number) => L(`${n} dégât${n > 1 ? 's' : ''}`, `${n} damage`);
    switch (e.t) {
        case 'hitEnemy':
            return first
                ? L(`${d(e.n)} à une créature ennemie`, `${d(e.n)} to an enemy creature`)
                : L(`lui inflige ${d(e.n)}`, `deals ${d(e.n)} to it`);
        case 'poisonEnemy':
            return first
                ? L('empoisonne une créature ennemie', 'poison an enemy creature')
                : L("l'empoisonne", 'poisons it');
        case 'sleepEnemy':
            return first
                ? L('endort une créature ennemie', 'put an enemy creature to sleep')
                : L("l'endort", 'puts it to sleep');
        case 'bounceEnemy':
            return first
                ? L('renvoie une créature ennemie dans la main adverse', "return an enemy creature to its owner's hand")
                : L('la renvoie dans la main adverse', "returns it to its owner's hand");
        default:
            return null;
    }
}
/** Textes des effets d'entrée, un par effet (la cible nommée une fois, puis reprise par un pronom). */
export function playParts(effects: Effect[]): string[] {
    let named = false;
    return effects.map((e) => {
        const t = aimedText(e, !named);
        if (t !== null) {
            named = true;
            return t;
        }
        return effectText(e);
    });
}
function playText(effects: Effect[]): string {
    return playParts(effects).join(', ');
}

/** Une ligne de règle (texte d'une carte découpé par effet) : l'encart de la carte en affiche une par ligne,
 *  précédée de son icône. `kind` dit de quel effet il s'agit (bonus de stat, de Jour / Nuit, sommeil, croissance,
 *  à l'entrée, à la mort, effet de sort). */
export interface TextLine {
    kind: 'stat' | 'cycle' | 'sleeps' | 'grow' | 'play' | 'death' | 'spell' | 'note';
    text: string;
    stat?: 'atk' | 'hp';
    when?: 'day' | 'night';
    effects?: Effect[];
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Lignes de règle d'une carte, hors mots-clés (affichés à part, en icônes). */
export const textLines = (c: Omit<Card, 'text'>): TextLine[] =>
    c.customText ? noteLines(c.customText) : rawLines(c).map((l) => ({ ...l, text: cap(l.text) }));

/** Texte écrit à la main dans l'espace admin : une ligne de règle par ligne du texte, sans icône. */
function noteLines(text: string): TextLine[] {
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => ({ kind: 'note' as const, text: line }));
}

function rawLines(c: Omit<Card, 'text'>): TextLine[] {
    const out: TextLine[] = [];
    for (const s of c.scaling) {
        const t = `${s.amount > 0 ? '+' : ''}${s.amount} ${s.stat === 'atk' ? L('ATQ', 'ATK') : L('PV', 'HP')} ${condText(s.when)}`;
        if (s.when.c === 'day' || s.when.c === 'night')
            out.push({ kind: 'cycle', text: t, stat: s.stat, when: s.when.c });
        else out.push({ kind: 'stat', text: t, stat: s.stat });
    }
    if (c.sleeps)
        out.push({
            kind: 'sleeps',
            when: c.sleeps,
            text: c.sleeps === 'day' ? L('Dort le Jour', 'Sleeps by Day') : L('Dort la Nuit', 'Sleeps at Night'),
        });
    // croissance : une phrase par moment du cycle (« +1 ATQ et +1 PV à chaque Nuit »)
    for (const when of ['day', 'night'] as const) {
        const gs = (c.grow ?? []).filter((g) => g.when === when);
        if (!gs.length) continue;
        const st = gs
            .map((g) => `+${g.amount} ${g.stat === 'atk' ? L('ATQ', 'ATK') : L('PV', 'HP')}`)
            .join(L(' et ', ' and '));
        out.push({
            kind: 'grow',
            when,
            text: L(
                `Grandit : ${st} ${when === 'day' ? 'à chaque Jour' : 'à chaque Nuit'}`,
                `Grows: ${st} ${when === 'day' ? 'every Day' : 'every Night'}`,
            ),
        });
    }
    if (c.onPlay.length) {
        if (c.kind === 'creature')
            out.push({
                kind: 'play',
                effects: c.onPlay,
                text: `${L("À l'entrée : ", 'On play: ')}${playText(c.onPlay)}`,
            });
        else for (const e of c.onPlay) out.push({ kind: 'spell', effects: [e], text: effectText(e) });
    }
    if (c.onDeath.length)
        out.push({
            kind: 'death',
            effects: c.onDeath,
            text: `${L('À la mort : ', 'On death: ')}${c.onDeath.map(effectText).join(', ')}`,
        });
    return out;
}

export function buildText(c: Omit<Card, 'text'>): string {
    const parts: string[] = [];
    if (c.keywords.length) parts.push(c.keywords.map((k) => KW_FR[k]).join(', '));
    const lines = rawLines(c);
    for (const l of lines) if (l.kind !== 'spell') parts.push(l.text);
    // sort : ses effets forment une seule phrase (« Soigne 3 PV au Cœur, pioche 1. »)
    const spell = lines.filter((l) => l.kind === 'spell').map((l) => l.text);
    // plusieurs effets sur la même cible : « 2 dégâts et −1 ATQ à une créature ennemie » (la cible n'est nommée qu'une fois)
    const tgt = L(' à une créature ennemie', ' to an enemy creature');
    const onTgt = spell.filter((s) => s.endsWith(tgt));
    if (onTgt.length > 1) {
        const merged = onTgt.map((s) => s.slice(0, -tgt.length)).join(L(' et ', ' and ')) + tgt;
        spell.splice(spell.indexOf(onTgt[0]), 1, merged);
        for (const s of onTgt.slice(1)) spell.splice(spell.indexOf(s), 1);
    }
    if (spell.length) parts.push(spell.join(', '));
    const t = parts.join('. ');
    return t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : '';
}

export function builder(faction: Faction) {
    const p = FACTION[faction].prefix;

    const make = (
        id: string,
        name: string,
        kind: 'creature' | 'spell',
        collectible: boolean,
        cost: number,
        a: number,
        h: number,
        o: CreatureOpts,
        target: SpellTarget,
    ): Card => {
        if (EN) name = NAMES_EN[id] ?? name;
        const base = {
            id,
            name,
            faction,
            kind,
            collectible,
            cost,
            atk: a,
            hp: h,
            tags: o.tags ?? [],
            keywords: o.kw ?? [],
            scaling: o.scaling ?? [],
            onPlay: o.onPlay ?? [],
            onDeath: o.onDeath ?? [],
            grow: o.grow ?? [],
            ...(o.sleeps ? { sleeps: o.sleeps } : {}),
            ...(o.weapon ? { weapon: o.weapon } : {}),
            ...(o.figures ? { figures: o.figures } : {}),
            target,
        };
        return { ...base, text: buildText(base) };
    };

    /** Créature jouable : `cost` mana. */
    const creature = (id: string, name: string, cost: number, a: number, h: number, o: CreatureOpts = {}): Card =>
        make(`${p}_${id}`, name, 'creature', true, cost, a, h, o, 'none');

    const spell = (id: string, name: string, cost: number, target: SpellTarget, onPlay: Effect[]): Card =>
        make(`${p}_s_${id}`, name, 'spell', true, cost, 0, 0, { onPlay }, target);

    /** Carte invoquée : jamais dans un deck. */
    const summoned = (id: string, name: string, a: number, h: number, o: CreatureOpts = {}): Card => {
        const full = `${p}_x_${id}`;
        NAME_BY_ID[full] = EN ? (NAMES_EN[full] ?? name) : name;
        return make(full, name, 'creature', false, 0, a, h, o, 'none');
    };
    /** Id d'une carte invoquée définie avec `summoned`. */
    const sid = (id: string) => `${p}_x_${id}`;

    return { creature, spell, summoned, sid };
}
