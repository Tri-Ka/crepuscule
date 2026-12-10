// Contenu joué : campagnes (bilan par héros adverse), histoires de faction (par chapitre) et défis (par défi).
// Victoires et défaites du point de vue du joueur ; un taux bas = adversaire difficile.

import { ALL_FACTION_IDS } from '../../factions.ts';
import { allStories } from '../../game/faction-stories.ts';
import { BOSS, BOSS2, HEROES_OF } from '../../heroes.ts';
import { ORIGINAL_FACTIONS, type Faction } from '../../types.ts';
import { api, type Json } from '../core/api.ts';
import { esc, factionTag, heroName, num, view, when } from '../core/dom.ts';
import { campaignTabs, pageHeader, panel, setActive } from '../core/layout.ts';

export const EMPTY = { played: 0, wins: 0, losses: 0, draws: 0, players: 0, winners: 0, last: null };

/**
 * Cellule de taux de victoire : pourcentage et petite barre, colorés si le taux s'écarte de la cible.
 *
 * @param entry   bilan { played, wins }
 * @param target  taux visé (0 à 1) ; écart de plus de 20 points signalé
 */
function rateCell(entry: Json, target = 0.5): string {
    if (!entry.played) {
        return '<span class="doux">—</span>';
    }

    const value = entry.wins / entry.played;
    const tone = value < target - 0.2 ? 'bas' : value > target + 0.2 ? 'haut' : '';

    return `<span class="mini-taux ${tone}" title="Cible : ${Math.round(target * 100)} %">
        <span class="mini-barre"><i style="width:${Math.round(value * 100)}%"></i><b style="left:${Math.round(target * 100)}%"></b></span>
        <b>${Math.round(value * 100)} %</b>
    </span>`;
}

/** Colonnes communes : parties, victoires, défaites, taux, joueurs, dernière partie. */
export function tallyCells(entry: Json, target?: number, withWinners = false): string {
    return `<td data-align="droite">${num(entry.played)}</td>
        <td data-align="droite" class="ok">${num(entry.wins)}</td>
        <td data-align="droite" class="ko">${num(entry.losses)}</td>
        <td>${rateCell(entry, target)}</td>
        <td data-align="droite">${num(entry.players)}</td>
        ${withWinners ? `<td data-align="droite">${num(entry.winners)}</td>` : ''}
        <td class="date">${entry.last ? when(entry.last) : '—'}</td>`;
}

export const TALLY_HEAD = (withWinners = false) =>
    `<th data-align="droite">Parties</th><th data-align="droite">V</th><th data-align="droite">D</th><th>% victoires</th>
     <th data-align="droite">Joueurs</th>${withWinners ? '<th data-align="droite">Réussi par</th>' : ''}<th>Dernière</th>`;

/** Somme des parties, victoires et défaites d'une liste de bilans. */
export function sum(entries: Json[]): string {
    const total = entries.reduce((t, e) => ({ p: t.p + e.played, w: t.w + e.wins, l: t.l + e.losses }), {
        p: 0,
        w: 0,
        l: 0,
    });
    return `${num(total.p)} parties · ${num(total.w)} victoires · ${num(total.l)} défaites`;
}

export const table = (head: string, rows: string) =>
    `<div class="table-cadre"><table class="donnees"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;

// ---------- campagnes ----------

const RANKS = ['★ Normal', '★★ Coriace', '★★★ Redoutable', 'Boss final'];

/** Affiche le bilan des deux campagnes. */
export async function campaign(): Promise<void> {
    setActive('editeur', [['Campagnes', '#editeur'], ['Bilan de la campagne']]);

    const { heroes } = await api('campaign');
    const byHero: Record<string, Json> = Object.fromEntries((heroes as Json[]).map((h) => [h.hero, h]));
    const secondCampaign = ALL_FACTION_IDS.filter((f) => !(ORIGINAL_FACTIONS as readonly string[]).includes(f));

    view().innerHTML = `
        ${pageHeader('Campagnes', 'Parties contre chaque héros de campagne, sur tout le journal. Un taux bas signale un adversaire difficile.')}
        ${campaignTabs('campagne')}
        ${campaignBlock('Campagne 1 · Crépuscule', foesOf(ORIGINAL_FACTIONS, BOSS), byHero)}
        ${campaignBlock('Campagne 2 · Les Éclats', foesOf(secondCampaign, BOSS2), byHero)}`;
}

/** Héros d'une campagne dans l'ordre du jeu (3 par royaume), puis le boss final. */
function foesOf(factions: readonly Faction[], boss: { id: string; faction: string }) {
    return [
        ...factions.flatMap((f) => HEROES_OF(f).map((h, level) => ({ hero: h.id, faction: f as string, level }))),
        { hero: boss.id, faction: boss.faction, level: 3 },
    ];
}

function campaignBlock(
    title: string,
    foes: { hero: string; faction: string; level: number }[],
    byHero: Record<string, Json>,
): string {
    const entries = foes.map((f) => byHero[f.hero] ?? EMPTY);
    const rows = foes
        .map(
            (
                f,
                i,
            ) => `<tr${f.level === 0 ? ' class="separe"' : ''}><td><b>${esc(heroName(f.hero))}</b></td><td>${factionTag(f.faction)}</td>
                <td>${esc(RANKS[f.level])}</td>${tallyCells(entries[i])}</tr>`,
        )
        .join('');

    return panel(title, table(`<th>Héros</th><th>Peuple</th><th>Rang</th>${TALLY_HEAD()}`, rows), {
        help: sum(entries),
    });
}

// ---------- histoires ----------

/** Affiche le bilan de chaque chapitre des histoires de faction. */
export async function stories(): Promise<void> {
    setActive('editeur', [['Campagnes', '#editeur'], ['Bilan des histoires']]);

    const { chapters } = await api('stories');
    const byChapter: Record<string, Json> = Object.fromEntries((chapters as Json[]).map((c) => [c.id, c]));

    const blocks = allStories().map((story) => {
        const entries = story.chapters.map((chapter) => byChapter[chapter.id] ?? EMPTY);
        const rows = story.chapters
            .map(
                (
                    chapter,
                    i,
                ) => `<tr><td>${i + 1}</td><td><b>${esc(chapter.title)}</b></td><td>${esc(heroName(chapter.foe))}</td>
                    ${tallyCells(entries[i], 0.5, true)}</tr>`,
            )
            .join('');

        return panel(
            `${story.title}`,
            table(`<th>Ch.</th><th>Chapitre</th><th>Adversaire</th>${TALLY_HEAD(true)}`, rows),
            {
                help: `${factionTag(story.faction)} · ${sum(entries)}`,
            },
        );
    });

    view().innerHTML = `
        ${pageHeader('Campagnes', 'Histoires de peuple, relevé par chapitre depuis le 7 décembre 2026. « Réussi par » : joueurs différents qui l’ont gagné.')}
        ${campaignTabs('histoires')}
        ${blocks.join('')}`;
}
