// Journal : tous les événements, filtrables par famille, par type et par joueur.

import { api } from '../core/api.ts';
import { $, esc, view } from '../core/dom.ts';
import { eventTable, GROUPS, TYPES } from '../core/events.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';
import { pager } from '../core/table.ts';

const PER_PAGE = 25;

/** Affiche le journal. */
export async function journal(): Promise<void> {
    setActive('journal', [['Système'], ['Journal']]);

    const groups = Object.keys(GROUPS)
        .map((group) => `<option value="${esc(group)}">${esc(group[0].toUpperCase() + group.slice(1))}</option>`)
        .join('');
    const types = Object.entries(TYPES)
        .map(([type, label]) => `<option value="=${esc(type)}">· ${esc(label)}</option>`)
        .join('');

    view().innerHTML = `
        ${pageHeader('Journal', 'Tout ce qui se passe sur le serveur, du plus récent au plus ancien.')}
        ${panel(
            'Événements',
            `<div class="filtres">
                <select id="type"><option value="">Tous les événements</option><optgroup label="Familles">${groups}</optgroup><optgroup label="Types">${types}</optgroup></select>
                <input id="qui" type="search" placeholder="Pseudo exact…" autocomplete="off">
            </div>
            <div id="evenements"></div>`,
        )}`;

    const list = pager($('#evenements'), PER_PAGE, async (offset) => {
        const choice = $<HTMLSelectElement>('#type').value;
        const pseudo = $<HTMLInputElement>('#qui').value.trim();
        const typeList = choice.startsWith('=') ? [choice.slice(1)] : choice ? GROUPS[choice] : [];
        const query = [
            `limit=${PER_PAGE}`,
            `offset=${offset}`,
            ...(typeList.length ? [`type=${typeList.join(',')}`] : []),
            ...(pseudo ? [`pseudo=${encodeURIComponent(pseudo)}`] : []),
        ].join('&');

        const page = await api(`events?${query}`);
        return { html: eventTable(page.events, true), total: page.total };
    });

    $('#type').addEventListener('change', () => list.reset());
    $('#qui').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            list.reset();
        }
    });
    $('#qui').addEventListener('search', () => list.reset());
}
