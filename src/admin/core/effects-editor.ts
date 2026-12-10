// Éditeur d'effets lisible par un humain : une ligne par effet, une phrase à choisir dans une liste, et de petits
// champs pour ses nombres (pas de JSON). Sert au pouvoir des héros et aux effets des cartes.
//
// Usage : container.innerHTML = effectsEditor(list) ; bindEffectsEditor(container, list, onChange).

import { effectText } from '../../cards/helpers.ts';
import { ALL_CARDS, CARD_BY_ID } from '../../cards/index.ts';
import type { Effect, SlotMark } from '../../types.ts';
import { FACTION } from '../../factions.ts';
import { esc } from './dom.ts';

/** Champ d'un effet : un nombre, une carte (invocation) ou une marque d'emplacement. */
interface Param {
    key: string;
    label: string;
    kind: 'num' | 'card' | 'mark';
    /** Valeur proposée à l'ajout. */
    initial: number | string | SlotMark;
}

/** Sur qui porte l'effet : la créature visée (alliée ou ennemie), sinon personne à choisir. */
export type EffectTarget = 'ally' | 'enemy' | 'none';

interface EffectInfo {
    label: string;
    group: string;
    params: Param[];
    target: EffectTarget;
    /** Sort qui vise un emplacement vide (cartes seulement : un pouvoir de héros vise au plus une créature). */
    slot?: boolean;
}

/** Options de l'éditeur. */
export interface EffectsOptions {
    /** Proposer les effets qui visent un emplacement vide (sorts de piège ou de bénédiction). */
    slots?: boolean;
}

const n = (label = 'Nombre', initial = 1): Param => ({ key: 'n', label, kind: 'num', initial });
const atk: Param = { key: 'atk', label: 'ATQ', kind: 'num', initial: 1 };
const hp: Param = { key: 'hp', label: 'PV', kind: 'num', initial: 1 };
const mark: Param = { key: 'mark', label: 'Marque', kind: 'mark', initial: { dmg: 1 } };

/** Tous les effets du moteur (src/types.ts), avec leur phrase et leurs champs. */
export const EFFECTS: Record<string, EffectInfo> = {
    hitTarget: {
        label: 'Blesser la créature ennemie visée',
        group: 'Créature visée',
        params: [n('Dégâts')],
        target: 'enemy',
    },
    killTargetIfHpLE: {
        label: 'Détruire la créature ennemie visée si ses PV sont au plus…',
        group: 'Créature visée',
        params: [n('PV max')],
        target: 'enemy',
    },
    weakenTarget: {
        label: 'Retirer de l’ATQ à la créature ennemie visée',
        group: 'Créature visée',
        params: [atk],
        target: 'enemy',
    },
    poisonTarget: {
        label: 'Empoisonner la créature ennemie visée',
        group: 'Créature visée',
        params: [],
        target: 'enemy',
    },
    sleepTarget: { label: 'Endormir la créature ennemie visée', group: 'Créature visée', params: [], target: 'enemy' },
    bounceTarget: {
        label: 'Renvoyer en main la créature ennemie visée',
        group: 'Créature visée',
        params: [],
        target: 'enemy',
    },
    buffTarget: { label: 'Renforcer l’allié visé', group: 'Créature visée', params: [atk, hp], target: 'ally' },
    healTarget: { label: 'Soigner l’allié visé', group: 'Créature visée', params: [n('PV')], target: 'ally' },
    armorTarget: { label: 'Donner Armure à l’allié visé', group: 'Créature visée', params: [], target: 'ally' },

    hitEnemy: {
        label: 'Blesser la créature ennemie la plus forte',
        group: 'Ennemis',
        params: [n('Dégâts')],
        target: 'none',
    },
    hitAllEnemies: {
        label: 'Blesser toutes les créatures ennemies',
        group: 'Ennemis',
        params: [n('Dégâts')],
        target: 'none',
    },
    poisonEnemy: {
        label: 'Empoisonner la créature ennemie la plus forte',
        group: 'Ennemis',
        params: [],
        target: 'none',
    },
    poisonAllEnemies: {
        label: 'Empoisonner toutes les créatures ennemies',
        group: 'Ennemis',
        params: [],
        target: 'none',
    },
    sleepEnemy: { label: 'Endormir la créature ennemie la plus forte', group: 'Ennemis', params: [], target: 'none' },
    sleepAllEnemies: { label: 'Endormir toutes les créatures ennemies', group: 'Ennemis', params: [], target: 'none' },
    bounceEnemy: {
        label: 'Renvoyer en main la créature ennemie la plus forte',
        group: 'Ennemis',
        params: [],
        target: 'none',
    },
    bounceAllEnemies: {
        label: 'Renvoyer en main les créatures ennemies qui coûtent au plus…',
        group: 'Ennemis',
        params: [{ key: 'maxCost', label: 'Coût max', kind: 'num', initial: 2 }],
        target: 'none',
    },
    hurtHeart: { label: 'Blesser le Cœur ennemi', group: 'Ennemis', params: [n('Dégâts')], target: 'none' },
    discardEnemy: {
        label: 'L’adversaire défausse des cartes',
        group: 'Ennemis',
        params: [n('Cartes')],
        target: 'none',
    },

    buffAllies: { label: 'Renforcer tous les alliés', group: 'Alliés', params: [atk, hp], target: 'none' },
    buffAdjacent: { label: 'Renforcer les alliés voisins', group: 'Alliés', params: [atk, hp], target: 'none' },
    buffSelf: { label: 'Se renforcer (la créature elle-même)', group: 'Alliés', params: [atk, hp], target: 'none' },
    healHeart: { label: 'Soigner son Cœur', group: 'Alliés', params: [n('PV')], target: 'none' },
    draw: { label: 'Piocher des cartes', group: 'Alliés', params: [n('Cartes')], target: 'none' },
    summon: {
        label: 'Invoquer une créature',
        group: 'Alliés',
        params: [{ key: 'id', label: 'Créature', kind: 'card', initial: 'h_x_recrue' }, n('Combien')],
        target: 'none',
    },
    summonFromDeck: {
        label: 'Poser les premières créatures du deck',
        group: 'Alliés',
        params: [n('Combien')],
        target: 'none',
    },
    returnFromGrave: {
        label: 'Reprendre en main les derniers alliés morts',
        group: 'Alliés',
        params: [n('Combien')],
        target: 'none',
    },
    reviveFromGrave: {
        label: 'Ramener sur le plateau les derniers alliés morts',
        group: 'Alliés',
        params: [n('Combien')],
        target: 'none',
    },

    markEnemySlot: {
        label: 'Piéger l’emplacement vide ennemi visé',
        group: 'Emplacements',
        params: [mark],
        target: 'none',
        slot: true,
    },
    markAllySlot: {
        label: 'Bénir son emplacement vide visé',
        group: 'Emplacements',
        params: [{ ...mark, initial: { atk: 1 } }],
        target: 'none',
        slot: true,
    },
    markEnemySlots: {
        label: 'Piéger tous les emplacements vides ennemis',
        group: 'Emplacements',
        params: [mark],
        target: 'none',
    },
    markAllySlots: {
        label: 'Bénir tous ses emplacements vides',
        group: 'Emplacements',
        params: [{ ...mark, initial: { atk: 1 } }],
        target: 'none',
    },
    markAdjacentSlots: {
        label: 'Marquer les emplacements vides voisins',
        group: 'Emplacements',
        params: [mark],
        target: 'none',
    },
    markOwnSlot: {
        label: 'Marquer l’emplacement laissé vide (à la mort)',
        group: 'Emplacements',
        params: [mark],
        target: 'none',
    },
};

/** Effets proposés : sans ceux qui visent un emplacement, sauf demande (cartes). */
const choicesOf = (opts: EffectsOptions) => Object.entries(EFFECTS).filter(([, info]) => opts.slots || !info.slot);

/** Ce que peut faire une marque d'emplacement. */
const MARK_FIELDS: { key: keyof SlotMark; label: string; kind: 'num' | 'bool' }[] = [
    { key: 'atk', label: 'ATQ', kind: 'num' },
    { key: 'hp', label: 'PV', kind: 'num' },
    { key: 'dmg', label: 'Dégâts', kind: 'num' },
    { key: 'armor', label: 'Armure', kind: 'bool' },
    { key: 'poison', label: 'Poison', kind: 'bool' },
    { key: 'sleep', label: 'Sommeil', kind: 'bool' },
    { key: 'raid', label: 'Raid', kind: 'bool' },
];

/**
 * Cible imposée par une liste d'effets : la créature visée par l'un d'eux, sinon aucune.
 * Renvoie null si deux effets visent des camps différents (une carte n'a qu'une cible ; un pouvoir, lui, passe en
 * « une cible par effet » : voir `powerTargetOf`).
 */
export function targetOf(effects: Effect[]): EffectTarget | null {
    const targets = new Set(effects.map((e) => EFFECTS[e.t]?.target ?? 'none').filter((t) => t !== 'none'));
    if (targets.size > 1) return null;
    return ([...targets][0] as EffectTarget | undefined) ?? 'none';
}

/** Nombre d'effets d'une liste qui visent une créature. */
export function aimedCount(effects: Effect[]): number {
    return effects.filter((e) => (EFFECTS[e.t]?.target ?? 'none') !== 'none').length;
}

/**
 * Cible d'un pouvoir de héros : aucune, une seule (partagée par ses effets), ou `each` (une par effet visé).
 * `each` est imposé quand les effets visent des camps différents ; sinon il n'est pris que si `perEffect` le demande.
 */
export function powerTargetOf(effects: Effect[], perEffect: boolean): EffectTarget | 'each' {
    const one = targetOf(effects);
    if (one === null) return 'each';
    return perEffect && one !== 'none' && aimedCount(effects) >= 2 ? 'each' : one;
}

/** Phrase calculée par le jeu pour un effet (ou « ? » si elle échoue). */
function sentence(effect: Effect): string {
    try {
        return effectText(effect);
    } catch {
        return '?';
    }
}

/** Liste de choix d'un type d'effet, groupée. */
function typeSelect(i: number, current: string, opts: EffectsOptions): string {
    const CHOICES = choicesOf(opts);
    const groups = [...new Set(CHOICES.map(([, info]) => info.group))];
    const options = groups
        .map(
            (g) =>
                `<optgroup label="${esc(g)}">${CHOICES.filter(([, info]) => info.group === g)
                    .map(
                        ([t, info]) =>
                            `<option value="${t}" ${t === current ? 'selected' : ''}>${esc(info.label)}</option>`,
                    )
                    .join('')}</optgroup>`,
        )
        .join('');
    // effet du code que l'éditeur ne connaît pas : gardé tel quel
    const unknown = EFFECTS[current] ? '' : `<option value="${esc(current)}" selected>${esc(current)}</option>`;

    return `<select data-ef-type="${i}">${unknown}${options}</select>`;
}

/** Champs d'un effet. */
function paramFields(i: number, effect: Effect): string {
    const info = EFFECTS[effect.t];
    if (!info) return '';
    const value = effect as unknown as Record<string, unknown>;

    return info.params
        .map((p) => {
            if (p.kind === 'num')
                return `<label class="ef-champ"><span>${esc(p.label)}</span><input type="number" min="0" max="20" data-ef-num="${i}" data-key="${p.key}" value="${esc(value[p.key] ?? p.initial)}"></label>`;
            if (p.kind === 'card')
                return `<label class="ef-champ large"><span>${esc(p.label)}</span>${summonSelect(i, String(value[p.key] ?? p.initial))}</label>`;
            const m = (value.mark ?? {}) as Record<string, unknown>;
            return MARK_FIELDS.map((f) =>
                f.kind === 'num'
                    ? `<label class="ef-champ"><span>${f.label}</span><input type="number" min="-9" max="9" data-ef-mark="${i}" data-key="${f.key}" value="${esc(m[f.key] ?? '')}"></label>`
                    : `<label class="case"><input type="checkbox" data-ef-mark="${i}" data-key="${f.key}" ${m[f.key] ? 'checked' : ''}> ${f.label}</label>`,
            ).join('');
        })
        .join('');
}

/** HTML de l'éditeur pour une liste d'effets. */
export function effectsEditor(effects: Effect[], opts: EffectsOptions = {}): string {
    const rows = effects
        .map(
            // une ligne : phrase à choisir, ses nombres, l'aperçu du texte, puis la croix
            (effect, i) => `<div class="ef-ligne">
                ${typeSelect(i, effect.t, opts)}
                <div class="ef-champs">${paramFields(i, effect)}</div>
                <p class="ef-phrase">« ${esc(sentence(effect))} »</p>
                <button type="button" class="btn petit fantome" data-ef-remove="${i}" title="Retirer cet effet">✕</button>
            </div>`,
        )
        .join('');

    return `<div class="ef-liste">${rows || '<p class="doux">Aucun effet.</p>'}</div>
        <button type="button" class="btn petit" data-ef-add>＋ Ajouter un effet</button>`;
}

/**
 * Créatures à invoquer : les jetons (créatures hors collection), groupés par peuple, nommés avec leurs stats.
 * Une créature déjà choisie qui n'est pas un jeton reste proposée.
 */
function summonSelect(i: number, current: string): string {
    const tokens = ALL_CARDS.filter((c) => c.kind === 'creature' && c.collectible === false);
    const label = (c: (typeof tokens)[number]) => `${c.name} (${c.atk}/${c.hp})`;
    const groups = [...new Set(tokens.map((c) => c.faction))];
    const extra = CARD_BY_ID[current] && !tokens.includes(CARD_BY_ID[current]) ? [CARD_BY_ID[current]] : [];

    return `<select data-ef-card="${i}">${extra.map((c) => `<option value="${esc(c.id)}" selected>${esc(label(c))}</option>`).join('')}${groups
        .map(
            (f) =>
                `<optgroup label="${esc(FACTION[f]?.name ?? f)}">${tokens
                    .filter((c) => c.faction === f)
                    .map(
                        (c) =>
                            `<option value="${esc(c.id)}" ${c.id === current ? 'selected' : ''}>${esc(label(c))}</option>`,
                    )
                    .join('')}</optgroup>`,
        )
        .join('')}</select>`;
}

/** Nouvel effet d'un type, avec ses valeurs proposées. */
function freshEffect(t: string): Effect {
    const out: Record<string, unknown> = { t };
    for (const p of EFFECTS[t]?.params ?? []) out[p.key] = structuredClone(p.initial);
    return out as unknown as Effect;
}

/**
 * Branche l'éditeur : chaque changement modifie `effects` sur place, puis appelle `onChange`.
 * Un changement de type ou un ajout/retrait redessine l'éditeur.
 */
export function bindEffectsEditor(
    root: HTMLElement,
    effects: Effect[],
    onChange: () => void,
    opts: EffectsOptions = {},
): void {
    const redraw = () => {
        root.innerHTML = effectsEditor(effects, opts);
        bindEffectsEditor(root, effects, onChange, opts);
        onChange();
    };
    const at = (el: HTMLElement, attr: string) =>
        effects[Number(el.getAttribute(attr))] as unknown as Record<string, unknown>;

    root.querySelectorAll<HTMLSelectElement>('[data-ef-type]').forEach((el) =>
        el.addEventListener('change', () => {
            effects[Number(el.dataset.efType)] = freshEffect(el.value);
            redraw();
        }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-ef-remove]').forEach((el) =>
        el.addEventListener('click', () => {
            effects.splice(Number(el.dataset.efRemove), 1);
            redraw();
        }),
    );
    root.querySelector<HTMLButtonElement>('[data-ef-add]')!.addEventListener('click', () => {
        effects.push(freshEffect('buffTarget'));
        redraw();
    });

    // nombres, carte invoquée, marque : la phrase de la ligne suit sans tout redessiner
    const refresh = (el: HTMLElement, i: number) => {
        el.closest('.ef-ligne')!.querySelector('.ef-phrase')!.textContent = `« ${sentence(effects[i])} »`;
        onChange();
    };
    root.querySelectorAll<HTMLInputElement>('[data-ef-num]').forEach((el) =>
        el.addEventListener('input', () => {
            at(el, 'data-ef-num')[el.dataset.key!] = Math.max(0, Math.round(Number(el.value) || 0));
            refresh(el, Number(el.dataset.efNum));
        }),
    );
    root.querySelectorAll<HTMLSelectElement>('[data-ef-card]').forEach((el) =>
        el.addEventListener('change', () => {
            at(el, 'data-ef-card').id = el.value;
            refresh(el, Number(el.dataset.efCard));
        }),
    );
    root.querySelectorAll<HTMLInputElement>('[data-ef-mark]').forEach((el) =>
        el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
            const effect = at(el, 'data-ef-mark');
            const m = { ...((effect.mark as Record<string, unknown>) ?? {}) };
            if (el.type === 'checkbox') {
                if (el.checked) m[el.dataset.key!] = true;
                else delete m[el.dataset.key!];
            } else if (el.value === '' || Number(el.value) === 0) delete m[el.dataset.key!];
            else m[el.dataset.key!] = Math.round(Number(el.value));
            effect.mark = m;
            refresh(el, Number(el.dataset.efMark));
        }),
    );
}
