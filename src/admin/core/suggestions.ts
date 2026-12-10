// Listes de suggestions partagées par les champs à recherche (autocomplete.ts) : cartes, héros, peuples.

import { ALL_CARDS } from '../../cards/index.ts';
import { FACTION, ALL_FACTION_IDS } from '../../factions.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import type { Suggestion } from './autocomplete.ts';
import { artUrl, emblemUrl, visualUrl } from './card-data.ts';
import { visualsState } from '../../visuals.ts';
import { factionName } from './dom.ts';

/** Valeur du narrateur dans les répliques. */
export const NARRATOR = 'narrateur';

/** Valeur « campagne générale » dans le choix du peuple. */
export const GENERAL = 'generale';

/**
 * Cartes, avec leur illustration.
 *
 * @param all  aussi les cartes hors collection (exclusives de campagne, jetons…)
 */
export function cardSuggestions(all = false): Suggestion[] {
    return ALL_CARDS.filter((c) => all || c.collectible).map((c) => ({
        value: c.id,
        label: c.name,
        hint: `${c.id} · ${factionName(c.faction)} · coût ${c.cost}${c.collectible ? '' : ' · hors collection'}`,
        image: artUrl(c.id),
    }));
}

/** Portrait d'un héros : celui envoyé depuis l'admin s'il existe (héros créés dans l'admin), sinon celui du jeu. */
export const heroImage = (id: string): string =>
    visualsState()[`heros_${id}`] ? visualUrl(`heros_${id}`) : `art/heros_${id}.webp`;

/**
 * Héros de tous les peuples, avec leur portrait.
 *
 * @param withNarrator  ajoute le narrateur en tête (répliques)
 */
export function heroSuggestions(withNarrator = false): Suggestion[] {
    const heroes = Object.values(HERO_BY_ID).map((h) => ({
        value: h.id,
        label: h.name,
        hint: `${h.id} · ${factionName(h.faction)}`,
        image: heroImage(h.id),
    }));

    return withNarrator ? [{ value: NARRATOR, label: 'Narrateur', hint: 'voix du récit' }, ...heroes] : heroes;
}

/** Peuples (avec leur emblème), précédés de « Générale » (tout héros). */
export function factionSuggestions(): Suggestion[] {
    return [
        { value: GENERAL, label: 'Générale', hint: 'tout héros peut la mener' },
        ...ALL_FACTION_IDS.map((f) => ({ value: f, label: FACTION[f].name, hint: f, image: emblemUrl(f) })),
    ];
}
