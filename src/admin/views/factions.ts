// Peuples : liste, création, et fiche d'un peuple (nom, description, accroche, couleurs, police, visuels, cartes,
// héros, publication).
//
// Un peuple créé ici naît en brouillon, invisible des joueurs ; il se publie quand il a ses images, sa police et
// un héros (publishProblems ; peu de cartes : simple avertissement). Tant qu'il n'a jamais été publié, il se supprime avec tout ce qu'il contient.
// Un peuple publié (du code ou créé) ne se supprime plus — des joueurs ont ses cartes — il se retire du jeu (et peut y
// revenir). Les joueurs voient les changements à leur prochain chargement du jeu.

import { CARDS_OF } from '../../cards/index.ts';
import { rarityOf, RARITY_NAME } from '../../cards/rarity.ts';
import {
    customFontName,
    factionDataOf,
    factionDataState,
    GAME_FONTS,
    loadFactionFonts,
    MIN_BASIC,
    MIN_CARDS,
    publishProblems,
    publishWarnings,
    type FactionData,
} from '../../faction-data.ts';
import { ALL_FACTION_IDS, CODE_FACTION_IDS, FACTION } from '../../factions.ts';
import { HEROES, HIDDEN_HEROES } from '../../heroes.ts';
import type { Faction } from '../../types.ts';
import { emblemKey, factionVisuals } from '../../visuals.ts';
import { frameKeysOf } from '../../frame-data.ts';
import { api } from '../core/api.ts';
import { emblemUrl, loadOverrides, visualUrl } from '../core/card-data.ts';
import { $, $$, esc, modal, toast, view } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';
import { bindFramesPanel, framesPanel } from './frame-editor.ts';
import { bindVisualSlots, visualSlot } from './visuals.ts';

/** Fiche en cours d'édition, et le peuple édité. */
let draft: FactionData | null = null;
let editing: Faction = 'humains';

/** Police affichée d'un peuple : celle envoyée, sinon celle choisie. */
const fontOf = (d: FactionData): string => (d.fontFile ? customFontName(d.id) : d.font);

/** Peuple créé dans l'admin (et non venu du code). */
const isCreated = (id: Faction): boolean => !CODE_FACTION_IDS.includes(id);

/** État d'un peuple pour les joueurs. */
function statusOf(d: FactionData): { label: string; className: string } {
    if (!d.hidden) return { label: 'en jeu', className: 'ok' };
    if (d.created && !d.published) return { label: 'brouillon', className: 'modif' };
    return { label: 'retiré du jeu', className: 'banni' };
}

// ---------- liste ----------

/** Page des peuples. */
export async function factions(): Promise<void> {
    setActive('peuples', [['Peuples']]);
    await loadOverrides();
    await loadFactionFonts();

    view().innerHTML = `
        ${pageHeader(
            'Peuples',
            'Nom, description, couleurs, police, visuels et cartes de chaque peuple. Les joueurs voient les changements à leur prochain chargement du jeu.',
            '<button class="btn primaire" data-act="nouveau">＋ Nouveau peuple</button>',
        )}
        <div class="grille-peuples">${ALL_FACTION_IDS.map(factionTile).join('')}</div>`;

    $('[data-act="nouveau"]').addEventListener('click', newFaction);
}

function factionTile(id: Faction): string {
    const d = factionDataOf(id);
    const changed = !!factionDataState()[id] && !d.created;
    const status = statusOf(d);

    return `<a class="tuile-peuple" href="#peuple/${id}" style="--peuple:${esc(d.color)}">
        <img alt="" src="${esc(visualUrl(emblemKey(id)))}">
        <strong style="font-family:'${esc(fontOf(d))}';color:${esc(d.color)}">${esc(d.name.fr)}</strong>
        <small>${esc(d.tagline.fr)}</small>
        <span class="badges">
            ${d.hidden ? `<span class="badge ${status.className}">${status.label}</span>` : ''}
            ${d.created ? '<span class="badge">créé ici</span>' : ''}
            ${changed ? '<span class="badge modif">modifié</span>' : ''}
        </span>
    </a>`;
}

/** Fenêtre de création : identifiant, préfixe, nom ; le peuple naît en brouillon. */
function newFaction(): void {
    modal({
        title: 'Nouveau peuple',
        intro: 'Le peuple naît en brouillon, invisible des joueurs. Tu le publieras quand il aura ses images, sa police et un héros (le nombre de cartes n’est qu’un conseil).',
        fields: [
            { name: 'name', label: 'Nom (français)', placeholder: 'Gnomes' },
            {
                name: 'id',
                label: 'Identifiant',
                placeholder: 'gnomes',
                help: '3 à 20 lettres minuscules sans accent. Définitif.',
            },
            {
                name: 'prefix',
                label: 'Préfixe des cartes',
                placeholder: 'gn',
                help: '1 à 3 lettres, différent de ceux des autres peuples (gn_soldat, cadre_gn_creature). Définitif.',
            },
        ],
        confirm: 'Créer le brouillon',
        onSubmit: async ({ name, id, prefix }) => {
            const faction: Partial<FactionData> = {
                prefix: prefix.trim(),
                name: { fr: name.trim(), en: '' },
                desc: { fr: 'Description à écrire.', en: '' },
                tagline: { fr: 'Accroche à écrire.', en: '' },
                color: '#e0c080',
                glow: '#ffd27a',
                font: GAME_FONTS[0],
                hidden: true,
            };
            await api('faction', { id: id.trim(), faction });
            await loadOverrides();
            toast('Peuple créé en brouillon.');
            location.hash = `#peuple/${id.trim()}`;
        },
    });
}

// ---------- fiche ----------

/** Fiche d'un peuple. */
export async function factionEditor(id: string): Promise<void> {
    await loadOverrides();
    if (!ALL_FACTION_IDS.includes(id as Faction)) {
        view().innerHTML = '<p class="vide">Peuple inconnu.</p>';
        return;
    }
    await loadFactionFonts();
    editing = id as Faction;
    draft = factionDataOf(editing);
    setActive('peuples', [['Peuples', '#peuples'], [draft.name.fr]]);
    draw();
}

function draw(): void {
    const d = draft!;
    const own = factionDataState()[editing];
    const actions = [
        own && !d.created ? '<button class="btn" data-act="origine">Revenir au peuple du jeu</button>' : '',
        '<button class="btn primaire" data-act="enregistrer">Enregistrer</button>',
    ].join('');

    view().innerHTML = `
        ${pageHeader(d.name.fr, `<code>${esc(editing)}</code> · préfixe des cartes <code>${esc(FACTION[editing].prefix)}_</code>`, actions)}
        ${panel('Publication', publicationPanel(d))}
        <div class="fiche-heros">
            <div>
                ${panel('Aperçu', preview(d))}
                ${panel('Cartes', cardsPanel())}
                ${panel('Héros', heroesPanel())}
            </div>
            <div>
                ${panel('Textes', textFields(d))}
                ${panel('Couleurs et police', styleFields(d))}
            </div>
        </div>
        ${panel('Visuels', visualsPanel(), { help: 'Une image envoyée remplace celle du jeu pour tous les joueurs, à leur prochain chargement. Elle est recadrée au centre à la taille du jeu.' })}
        ${panel('Cadres des cartes', framesPanel(editing), { help: 'L’image de chaque cadre, et où le jeu y place l’illustration, le nom et le texte. Déplace les zones (ou leurs bords) à la souris, ou règle-les dans les champs ; l’exemple montre une vraie carte du peuple.' })}`;

    bind();
    bindVisualSlots(() => factionEditor(editing), $('.grille-visuels-peuple'));
    bindFramesPanel(() => factionEditor(editing));
}

/** État du peuple pour les joueurs, ce qui manque pour le publier, et les boutons qui vont avec. */
function publicationPanel(d: FactionData): string {
    const status = statusOf(d);
    const problems = d.created ? publishProblems(d) : [];
    const buttons: string[] = [];

    if (d.hidden) {
        const label = d.published || !d.created ? 'Remettre en jeu' : 'Publier';
        buttons.push(
            `<button class="btn primaire" data-act="publier" ${problems.length ? 'disabled' : ''}>${label}</button>`,
        );
    } else {
        buttons.push('<button class="btn" data-act="retirer">Retirer du jeu</button>');
    }
    if (d.created && !d.published)
        buttons.push('<button class="btn danger" data-act="supprimer">Supprimer le peuple</button>');

    const warnings = d.created ? publishWarnings(d.id) : [];
    const missing = problems.length
        ? `<p class="doux">Il manque encore :</p><ul class="liste-simple">${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`
        : '';
    const advice = warnings.length
        ? `<p class="avertissement">⚠ Publiable, mais ${warnings.map(esc).join(' ; ')}.</p>`
        : '';
    const help = d.hidden
        ? d.created && !d.published
            ? 'Brouillon : seul l’admin le voit. Une fois publié, il ne pourra plus être supprimé (seulement retiré du jeu).'
            : 'Retiré : plus proposé aux joueurs (choix du peuple, boutique, adversaires). Leurs cartes et leurs decks restent.'
        : 'Proposé à tous les joueurs.';

    return `<div class="publication">
        <p><span class="badge ${status.className}">${status.label}</span> ${help}</p>
        <div class="boutons">${buttons.join('')}</div>
        ${missing}
        ${advice}
    </div>`;
}

/** Emblème du peuple sur son halo, son nom (police et couleur du peuple) sur le ruban de parchemin du jeu, l'accroche. */
function preview(d: FactionData): string {
    return `<div class="apercu-peuple" id="apercu" style="--halo:${esc(d.glow)}">
        <img class="apercu-embleme" src="${esc(emblemUrl(editing))}" alt="" onerror="this.hidden=true">
        <div class="apercu-ruban"><span style="font-family:'${esc(fontOf(d))}';color:${esc(d.color)}">${esc(d.name.fr)}</span></div>
        <small>${esc(d.tagline.fr)}</small>
    </div>`;
}

/** Toutes les images propres au peuple (emblème, dos, cadres, carte du choix, paquet) ; un peuple créé doit toutes les fournir. */
function visualsPanel(): string {
    const created = isCreated(editing);
    // les cadres de carte se remplacent dans le panneau des cadres, avec leurs emplacements
    const frames = new Set(frameKeysOf(FACTION[editing].prefix).map((f) => f.key));
    const slots = factionVisuals(editing, FACTION[editing].prefix)
        .filter((v) => !frames.has(v.key))
        .map((v) => visualSlot(v.key, v.label, !created));

    return `<div class="grille-visuels-peuple">${slots.join('')}</div>`;
}

/** Cartes jouables du peuple : nombre, liste (peuple créé), création. */
function cardsPanel(): string {
    const cards = [...(CARDS_OF[editing] ?? [])].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    const basics = cards.filter((c) => c.basic).length;
    const goal = isCreated(editing)
        ? ` <span class="doux">Conseillé : ${MIN_CARDS} cartes dont ${MIN_BASIC} de base.</span>`
        : '';
    const list = isCreated(editing) ? `<ul class="liste-simple">${cards.map(cardLine).join('')}</ul>` : '';

    return `<p>${cards.length} cartes jouables, dont ${basics} de base (offertes à tous).${goal}</p>
        ${list}
        <div class="boutons">
            <button class="btn petit" data-act="carte">＋ Nouvelle carte</button>
            <a class="btn petit" href="#cartes">Catalogue des cartes</a>
        </div>`;
}

/** Ligne d'une carte : nom (lien vers son éditeur), coût, valeurs, rareté. */
function cardLine(c: (typeof CARDS_OF)[Faction][number]): string {
    const stats = c.kind === 'spell' ? 'sort' : `${c.atk}/${c.hp}`;
    const basic = c.basic ? ' · de base' : '';

    return `<li><a href="#carte/${esc(c.id)}">${esc(c.name)}</a>
        <span class="doux petit">${c.cost} · ${stats} · ${esc(RARITY_NAME[rarityOf(c.id)])}${basic}</span></li>`;
}

function heroesPanel(): string {
    const list = [...HEROES, ...HIDDEN_HEROES].filter((h) => h.faction === editing);
    return `<ul class="liste-simple">${list
        .map((h) => `<li><a href="#heros/${esc(h.id)}">${esc(h.name)}</a> ${h.hidden ? '🔒' : ''}</li>`)
        .join('')}</ul>
        <a class="btn petit" href="#heros/">＋ Nouveau héros</a>`;
}

/** Champ d'un formulaire. */
function field(label: string, control: string, help = '', wide = false): string {
    return `<label class="champ${wide ? ' large' : ''}"><span>${esc(label)}</span>${control}${help ? `<small>${help}</small>` : ''}</label>`;
}

/** Champ texte d'une donnée de la fiche (chemin pointé, ex. name.fr). */
function input(path: string, value: string, max: number, placeholder = ''): string {
    return `<input data-p="${path}" value="${esc(value)}" maxlength="${max}" placeholder="${esc(placeholder)}">`;
}

function area(path: string, value: string, max: number, placeholder = ''): string {
    return `<textarea data-p="${path}" rows="2" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
}

function textFields(d: FactionData): string {
    return `<div class="formulaire">
        ${field('Nom (français)', input('name.fr', d.name.fr, 30))}
        ${field('Nom (anglais)', input('name.en', d.name.en, 30, d.name.fr))}
        ${field('Accroche (français)', input('tagline.fr', d.tagline.fr, 80), 'Phrase courte du choix du peuple.')}
        ${field('Accroche (anglais)', input('tagline.en', d.tagline.en, 80, d.tagline.fr))}
        ${field('Description (français)', area('desc.fr', d.desc.fr, 200), 'Le style de jeu du peuple.', true)}
        ${field('Description (anglais)', area('desc.en', d.desc.en, 200, d.desc.fr), '', true)}
    </div>`;
}

function styleFields(d: FactionData): string {
    const fonts = GAME_FONTS.map(
        (f) =>
            `<option value="${esc(f)}" ${f === d.font ? 'selected' : ''} style="font-family:'${esc(f)}'">${esc(f)}</option>`,
    ).join('');
    const fontHelp = d.fontFile
        ? 'Remplacée par la police envoyée.'
        : d.created
          ? 'En attendant sa police propre (obligatoire pour publier).'
          : 'Polices déjà livrées avec le jeu.';

    return `<div class="formulaire">
        ${field('Couleur du nom', `<input type="color" data-p="color" value="${esc(d.color)}">`)}
        ${field('Couleur du halo', `<input type="color" data-p="glow" value="${esc(d.glow)}">`, 'Lueur autour du héros et des cartes.')}
        ${field('Police', `<select data-p="font" ${d.fontFile ? 'disabled' : ''}>${fonts}</select>`, fontHelp)}
        <div class="champ"><span>Police envoyée</span>
            <div class="boutons">
                <button class="btn petit" data-act="police">${d.fontFile ? 'Remplacer…' : 'Envoyer une police…'}</button>
                ${d.fontFile ? '<button class="btn petit fantome" data-act="police-retirer">Retirer</button>' : ''}
            </div>
            <small>Fichier woff2, ttf ou otf (Google Fonts…), 2 Mo au plus. Une police propre au peuple, que personne n’utilise encore.</small>
        </div>
    </div>`;
}

// ---------- saisie ----------

function bind(): void {
    $$<HTMLInputElement>('[data-p]').forEach((el) =>
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
            const keys = el.dataset.p!.split('.');
            let target = draft as unknown as Record<string, unknown>;
            for (const key of keys.slice(0, -1)) target = target[key] as Record<string, unknown>;
            target[keys.at(-1)!] = el.value;
            $('#apercu').outerHTML = preview(draft!);
        }),
    );
    $$<HTMLButtonElement>('[data-act]').forEach((b) => b.addEventListener('click', () => void act(b.dataset.act!)));
}

/** Enregistre la fiche (avec l'état de publication voulu) et redessine. */
async function save(hidden = draft!.hidden, message = 'Peuple enregistré.'): Promise<void> {
    await api('faction', { id: editing, faction: { ...draft, hidden } });
    toast(message);
    await factionEditor(editing);
}

async function act(action: string): Promise<void> {
    try {
        if (action === 'enregistrer') return await save();
        if (action === 'publier') return confirmPublish();
        if (action === 'retirer') return confirmRetire();
        if (action === 'supprimer') return confirmDelete();
        if (action === 'carte') return newCard();
        if (action === 'origine') return confirmOrigin();
        if (action === 'police') return await pickFont();
        if (action === 'police-retirer') {
            await api('faction-font', { id: editing, font: null });
            toast('Police envoyée retirée.');
            return await factionEditor(editing);
        }
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function confirmOrigin(): void {
    modal({
        title: 'Revenir au peuple du jeu',
        intro: 'La fiche modifiée et la police envoyée seront retirées ; le peuple redevient celui du jeu (et revient en jeu s’il était retiré).',
        confirm: 'Confirmer',
        danger: true,
        onSubmit: async () => {
            await api('faction', { id: editing, faction: null });
            toast('Peuple d’origine.');
            await factionEditor(editing);
        },
    });
}

function confirmPublish(): void {
    const first = draft!.created && !draft!.published;
    modal({
        title: first ? 'Publier le peuple' : 'Remettre le peuple en jeu',
        intro: first
            ? 'Le peuple sera proposé à tous les joueurs, à leur prochain chargement. Une fois publié, il ne pourra plus être supprimé : seulement retiré du jeu.'
            : 'Le peuple sera de nouveau proposé aux joueurs, à leur prochain chargement.',
        confirm: first ? 'Publier' : 'Remettre en jeu',
        onSubmit: () => save(false, first ? 'Peuple publié.' : 'Peuple remis en jeu.'),
    });
}

function confirmRetire(): void {
    modal({
        title: 'Retirer le peuple du jeu',
        intro: 'Il ne sera plus proposé aux joueurs (choix du peuple, boutique, adversaires). Rien n’est effacé : leurs cartes et leurs decks restent, et il pourra revenir en jeu.',
        confirm: 'Retirer du jeu',
        danger: true,
        onSubmit: () => save(true, 'Peuple retiré du jeu.'),
    });
}

function confirmDelete(): void {
    const cards = (CARDS_OF[editing] ?? []).length;
    const heroes = [...HEROES, ...HIDDEN_HEROES].filter((h) => h.faction === editing).length;
    modal({
        title: `Supprimer ${draft!.name.fr}`,
        intro: `Le brouillon sera effacé définitivement, avec ses ${cards} cartes, ses ${heroes} héros, ses images et sa police. Cette suppression ne peut pas être annulée.`,
        confirm: 'Supprimer définitivement',
        danger: true,
        onSubmit: async () => {
            await api('faction', { id: editing, faction: null });
            await loadOverrides();
            toast('Peuple supprimé.');
            location.hash = '#peuples';
        },
    });
}

/** Crée une carte du peuple (créature 1/1 à 1 de mana) et ouvre son éditeur. */
function newCard(): void {
    modal({
        title: `Nouvelle carte · ${draft!.name.fr}`,
        intro: 'La carte naît en créature 1/1 à 1 de mana : son éditeur s’ouvre ensuite pour tout régler (valeurs, effets, illustration).',
        fields: [{ name: 'name', label: 'Nom (français)', placeholder: 'Soldat de plomb' }],
        confirm: 'Créer',
        onSubmit: async ({ name }) => {
            const result = await api('card-create', { faction: editing, name });
            await loadOverrides();
            location.hash = `#carte/${result.id}`;
        },
    });
}

/** Choisit une police et l'envoie (la fiche doit être enregistrée d'abord). */
async function pickFont(): Promise<void> {
    // la fiche d'abord (la police s'y rattache, et rien de ce qui est en cours ne se perd)
    await api('faction', { id: editing, faction: draft });
    const file = await new Promise<File | null>((resolve) => {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = '.woff2,.ttf,.otf';
        picker.addEventListener('change', () => resolve(picker.files?.[0] ?? null));
        picker.click();
    });
    if (!file) return;
    const font = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
        reader.readAsDataURL(file);
    });
    await api('faction-font', { id: editing, font });
    toast('Police envoyée.');
    await factionEditor(editing);
}
