// Éditeur d'une carte : tout ce qui la définit peut être changé (peuple, type, rareté, nom FR / EN, coût, ATQ, PV,
// mots-clés, effets, texte, types de créature, arme, sommeil, personnages, cible, illustration).
//
// La page garde un brouillon : l'aperçu suit chaque frappe. À l'enregistrement, seuls les champs qui diffèrent de
// la carte du code sont envoyés ; « Revenir à la carte du code » retire la modification (l'illustration à part).
// L'aperçu se bascule en « Image entière » : l'illustration complète, avec par-dessus la fenêtre que montre la carte,
// qu'on déplace à la souris (molette : zoom) pour recadrer.

import { ALL_CARDS, CARD_BY_ID } from '../../cards/index.ts';
import { NAMES_EN } from '../../cards/names-en.ts';
import {
    cropRect,
    isOutdated,
    KEYWORDS,
    LIMITS,
    originalCard,
    RARITIES,
    RULE_FIELDS,
    TARGETS,
    WEAPONS,
    versionLabel,
    ZOOM_LIMITS,
    type ArtCrop,
    type CardOverride,
} from '../../cards/overrides.ts';
import { EDITION_NAME, EDITIONS, RARITY_NAME, type Edition } from '../../cards/rarity.ts';
import { ALL_FACTION_IDS } from '../../factions.ts';
import type { Card, Rarity } from '../../types.ts';
import { api } from '../core/api.ts';
import {
    artUrl,
    cardStats,
    emblemUrl,
    knownLabels,
    labelsOf,
    neighbours,
    NO_STATS,
    overrideOf,
    saveLabels,
    setOverride,
} from '../core/card-data.ts';
import { artWindow, cardPreview, KEYWORD_NAMES, placeArt, prepareArt } from '../core/card-preview.ts';
import { $, $$, busy, esc, factionName, fullDate, modal, num, pct, playerLink, toast, view } from '../core/dom.ts';
import { bindEffectsEditor, effectsEditor } from '../core/effects-editor.ts';
import { bindRowsEditor, FIGURE_ROWS, GROW_ROWS, rowsEditor, SCALING_ROWS } from '../core/rules-editor.ts';
import { panel, setActive } from '../core/layout.ts';
import { tagInput } from '../core/tag-input.ts';
import { giveCards } from './player.ts';

/** Champs modifiables et leur valeur (même forme que CardOverride, sans l'illustration ni l'auteur). */
type Draft = Required<Omit<CardOverride, 'art' | 'updatedAt' | 'by' | 'created' | 'version' | 'patch'>>;

/** Champs JSON (listes d'objets) édités dans une zone de texte. */
/** Listes de la carte éditées ligne à ligne (effets, bonus, croissance, personnages). */
type ListField = 'onPlay' | 'onDeath' | 'scaling' | 'grow' | 'figures';

const TARGET_NAMES: Record<string, string> = {
    none: 'Aucune',
    enemy: 'Une créature ennemie',
    ally: 'Une créature alliée',
    enemySlot: 'Un emplacement ennemi vide',
    allySlot: 'Un de mes emplacements vides',
};

const WEAPON_NAMES: Record<string, string> = {
    lame: 'Lame',
    hache: 'Hache',
    lance: 'Lance',
    contondant: 'Contondant',
    mains: 'Mains nues',
    crocs: 'Crocs',
    griffes: 'Griffes',
};

/** Brouillon de la carte ouverte, et sa version d'origine (code). */
let draft: Draft;
let origin: Draft;
let cardId = '';
let dirty = false;
/** Aperçu montré : la carte, ou l'image entière avec sa fenêtre de recadrage. */
let artMode: 'carte' | 'entiere' = 'carte';

window.addEventListener('beforeunload', (event) => {
    if (dirty) {
        event.preventDefault();
    }
});

/** Affiche l'éditeur de la carte `id`. */
export async function cardEditor(id: string): Promise<void> {
    const card = CARD_BY_ID[id];
    if (!card) {
        throw new Error(`Carte inconnue : ${id}`);
    }

    setActive('cartes', [['Cartes', '#cartes'], [card.name]]);

    cardId = id;
    origin = originalDraft(id);
    draft = { ...structuredClone(origin), ...structuredClone(stripMeta(overrideOf(id))) };
    dirty = false;

    view().innerHTML = layout(card);
    bindForm();
    refreshPreview();
    void fillStats(id);
}

// ---------- valeurs ----------

/** Valeurs de la carte telle que le code la définit. */
function originalDraft(id: string): Draft {
    const { card, rarity, edition } = originalCard(id)!;

    return {
        name: card.name,
        nameEn: NAMES_EN[id] ?? card.name,
        faction: card.faction,
        kind: card.kind,
        rarity,
        edition,
        collectible: card.collectible,
        basic: card.basic ?? false,
        exclusive: card.exclusive ?? false,
        disabled: false,
        cost: card.cost,
        atk: card.atk,
        hp: card.hp,
        keywords: [...card.keywords],
        tags: [...card.tags],
        scaling: structuredClone(card.scaling),
        onPlay: structuredClone(card.onPlay),
        onDeath: structuredClone(card.onDeath),
        grow: structuredClone(card.grow ?? []),
        sleeps: card.sleeps ?? null,
        weapon: card.weapon ?? null,
        figures: structuredClone(card.figures ?? []),
        target: card.target,
        text: '',
        textEn: '',
        crop: artWindow(card, rarity, edition).crop,
    } as Draft;
}

/**
 * Modification sans l'illustration, l'auteur, la date ni la version. Retouche dépassée par une nouvelle version du
 * code : ses champs de règles ne s'appliquent plus, le brouillon part donc des règles du code.
 */
function stripMeta(override?: CardOverride): Partial<Draft> {
    const { art, updatedAt, by, created, version, patch, ...rest } = override ?? {};
    if (!isOutdated(cardId, override)) return rest as Partial<Draft>;
    return Object.fromEntries(Object.entries(rest).filter(([k]) => !RULE_FIELDS.has(k))) as Partial<Draft>;
}

/** Champs du brouillon qui diffèrent de la carte du code. */
function changes(): Partial<Draft> {
    const out: Record<string, unknown> = {};

    for (const key of Object.keys(draft) as (keyof Draft)[]) {
        if (JSON.stringify(draft[key]) !== JSON.stringify(origin[key])) {
            out[key] = draft[key];
        }
    }

    return out as Partial<Draft>;
}

/** JSON aux clés triées : deux objets égaux donnent le même texte, quel que soit l'ordre des clés. */
function canonical(value: unknown): string {
    return JSON.stringify(value, (_key, v) =>
        v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v,
    );
}

/** Carte telle qu'elle sera, pour l'aperçu. */
function previewCard(): Card {
    const base = CARD_BY_ID[cardId];

    return {
        ...base,
        ...draft,
        sleeps: draft.sleeps ?? undefined,
        weapon: draft.weapon ?? undefined,
        customText: draft.text || undefined,
        text: draft.text,
    } as Card;
}

// ---------- page ----------

function layout(card: Card): string {
    const override = overrideOf(card.id);
    const meta = override?.created
        ? `Créée dans l’admin · modifiée le ${esc(fullDate(override.updatedAt))} par ${override.by ? playerLink(override.by) : '?'}`
        : override
          ? `Modifiée le ${esc(fullDate(override.updatedAt))} par ${override.by ? playerLink(override.by) : '?'}`
          : 'Carte du code, jamais modifiée';
    const outdated = isOutdated(card.id, override)
        ? ' <span class="badge alerte" title="Le code de la carte a changé depuis ta retouche : ce sont ses règles qui s\'appliquent">Retouche dépassée</span>'
        : '';

    return `
        <div class="entete">
            <div>
                <h1 class="titre-embleme"><img id="embleme-titre" alt="" src="${esc(emblemUrl(draft.faction))}">${esc(card.name)}</h1>
                <p class="sous-titre"><code>${esc(card.id)}</code> · <b>${versionLabel(card.id, override)}</b>${outdated} · ${meta} <span id="etat" class="badge modif" hidden>non enregistrée</span></p>
            </div>
            <div class="entete-actions">
                ${navButtons(card.id)}
                <button class="btn" id="donner">Donner à un joueur</button>
                ${
                    created()
                        ? '<button class="btn danger" id="supprimer">Supprimer la carte</button>'
                        : `<button class="btn" id="origine" ${override ? '' : 'disabled'}>Revenir à la carte du code</button>`
                }
                <button class="btn primaire" id="enregistrer" disabled>Enregistrer</button>
            </div>
        </div>
        <div class="editeur">
            <aside class="editeur-gauche">
                <div class="vue-apercu">
                    <div class="segment">
                        <button data-vue="carte" class="${artMode === 'carte' ? 'actif' : ''}">Carte</button>
                        <button data-vue="entiere" class="${artMode === 'entiere' ? 'actif' : ''}">Image entière</button>
                    </div>
                </div>
                <div id="apercu"></div>
                ${panel('Illustration', artPanel(card), { className: 'compact' })}
                ${panel('Bilan', '<div id="bilan"><p class="vide">Calcul…</p></div>', { className: 'compact' })}
            </aside>
            <div class="editeur-droite">
                ${panel('Étiquettes', '<div id="etiquettes"></div>', { help: 'Repères pour retrouver la carte dans le catalogue (filtre « étiquettes » et recherche). Enregistrées tout de suite, sans effet sur le jeu.' })}
                ${panel('Identité', identityFields())}
                ${panel('Valeurs', valueFields())}
                ${panel('Effets', effectFields(), { help: 'Une ligne par effet : choisis la phrase, règle ses nombres ; le texte du jeu s’affiche au bout de la ligne.' })}
                ${panel('Texte de la carte', textFields(), { help: 'Laisser vide : le texte est calculé d’après les effets (recommandé). Un texte écrit ici remplace l’affichage, pas les règles.' })}
                ${panel('Métadonnées', metadataFields())}
            </div>
        </div>
        <datalist id="tags-connus">${knownTags()
            .map((t) => `<option value="${esc(t)}">`)
            .join('')}</datalist>`;
}

/** Choix du menu de rareté : classique, rare, puis les quatre éditions de légendaire (« legendaire:or »…). */
function rarityChoices(): [string, string][] {
    return [
        ...RARITIES.filter((r) => r !== 'legendaire').map((r): [string, string] => [r, RARITY_NAME[r]]),
        ...EDITIONS.map((e): [string, string] => [
            e === 'standard' ? 'legendaire' : `legendaire:${e}`,
            EDITION_NAME[e],
        ]),
    ];
}

/** Valeur du menu de rareté pour le brouillon. */
const rarityValue = (): string =>
    draft.rarity !== 'legendaire' || draft.edition === 'standard' ? draft.rarity : `legendaire:${draft.edition}`;

/**
 * Rareté choisie : rareté et édition du brouillon. Si l'illustration avait le cadrage habituel de l'ancienne fenêtre,
 * elle prend celui de la nouvelle (pleine image : en haut ; fenêtre du cadre : un peu au-dessus du centre).
 */
function readRarity(value: string): void {
    const [rarity, edition] = value.split(':') as [Rarity, Edition | undefined];
    const card = previewCard();
    const before = artWindow(card, draft.rarity, draft.edition).crop;

    draft.rarity = rarity;
    // une classique ou une rare n'a pas d'édition : elle garde celle du code (sans effet hors légendaire)
    draft.edition = rarity === 'legendaire' ? (edition ?? 'standard') : origin.edition;
    if (JSON.stringify(draft.crop) === JSON.stringify(before)) {
        draft.crop = artWindow(card, draft.rarity, draft.edition).crop;
    }
    changed();
}

/** Interrupteur oui / non d'un champ du brouillon. */
function toggle(name: 'collectible' | 'basic' | 'exclusive' | 'disabled', label: string, help: string, inverted = false): string {
    const on = inverted ? !draft[name] : draft[name];
    return `<label class="champ interrupteur"><span>${esc(label)}</span>
        <span class="bascule"><input type="checkbox" data-bascule="${name}" ${inverted ? 'data-inverse' : ''} ${on ? 'checked' : ''}><i></i></span>
        <small>${esc(help)}</small></label>`;
}

/** Champ de formulaire : libellé + contrôle. */
function field(label: string, control: string, help = '', wide = false): string {
    return `<label class="champ${wide ? ' large' : ''}"><span>${esc(label)}</span>${control}${help ? `<small>${help}</small>` : ''}</label>`;
}

function select(name: string, options: [string, string][], value: string): string {
    return `<select data-f="${name}">${options
        .map(([v, label]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(label)}</option>`)
        .join('')}</select>`;
}

function identityFields(): string {
    return `<div class="formulaire">
        ${field('Nom (français)', `<input data-f="name" value="${esc(draft.name)}" maxlength="60">`)}
        ${field('Nom (anglais)', `<input data-f="nameEn" value="${esc(draft.nameEn)}" maxlength="60">`)}
        ${field(
            'Peuple',
            select(
                'faction',
                ALL_FACTION_IDS.map((f) => [f, factionName(f)]),
                draft.faction,
            ).replace('<select', created() ? '<select disabled' : '<select'),
            created()
                ? 'Carte créée dans ce peuple : elle y reste.'
                : 'Changer de peuple retire la carte des decks de son ancien peuple.',
        )}
        ${field(
            'Type',
            select(
                'kind',
                [
                    ['creature', 'Créature'],
                    ['spell', 'Sort'],
                ],
                draft.kind,
            ),
        )}
        ${field(
            'Rareté',
            `<select id="rarete">${rarityChoices()
                .map(
                    ([value, label]) =>
                        `<option value="${value}" ${value === rarityValue() ? 'selected' : ''}>${esc(label)}</option>`,
                )
                .join('')}</select>`,
            'Change le cadre, les packs et le nombre d’exemplaires par deck. Pleine illustration, or et prismatique : l’image occupe toute la carte (son cadrage change).',
        )}
        <div class="ligne-bascules">
        ${toggle('disabled', 'Active', 'Désactivée : absente du jeu pour les joueurs (collection, packs, decks), sans rien effacer.', true)}
        ${toggle('collectible', 'Jouable en deck', 'Sinon : carte invoquée, hors des decks.')}
        ${toggle('basic', 'Carte de base', 'Offerte en 2 exemplaires à tous ; sinon à gagner (packs, récompenses).')}
        ${toggle('exclusive', 'Exclusive', 'Jamais en pack ni en légendaire offerte : se gagne seulement en récompense (campagne, défi).')}
        </div>
    </div>`;
}

function valueFields(): string {
    const number = (name: 'cost' | 'atk' | 'hp') =>
        `<input type="number" data-f="${name}" min="${LIMITS[name][0]}" max="${LIMITS[name][1]}" value="${draft[name]}">`;
    const keywords = KEYWORDS.map(
        (k) =>
            `<label class="case"><input type="checkbox" data-kw="${k}" ${draft.keywords.includes(k) ? 'checked' : ''}> ${esc(KEYWORD_NAMES[k])}</label>`,
    ).join('');

    return `<div class="formulaire trois">
        ${field('Coût (Lueur)', number('cost'))}
        ${field('Attaque', number('atk'))}
        ${field('Points de vie', number('hp'))}
        ${field('Mots-clés', `<div class="cases">${keywords}</div>`, '', true)}
    </div>`;
}

function effectFields(): string {
    const list = (name: ListField, label: string) => `
        <div class="liste-champ"><span class="liste-titre">${esc(label)}</span><div data-liste="${name}"></div></div>`;

    return `<div class="formulaire une-colonne">
        ${list('onPlay', 'À l’entrée (créature) / effet du sort')}
        ${list('onDeath', 'À la mort')}
        ${list('scaling', 'Bonus selon le plateau')}
        ${list('grow', 'Croissance (Jour / Nuit)')}
    </div>`;
}

function textFields(): string {
    return `<div class="formulaire">
        ${field('Texte (français)', `<textarea data-f="text" rows="3" maxlength="400" placeholder="${esc(CARD_BY_ID[cardId].text)}">${esc(draft.text)}</textarea>`, 'Une ligne par règle.', true)}
        ${field('Texte (anglais)', `<textarea data-f="textEn" rows="3" maxlength="400" placeholder="Computed from effects">${esc(draft.textEn)}</textarea>`, '', true)}
    </div>`;
}

function metadataFields(): string {
    return `<div class="formulaire">
        ${field('Types de créature (tags)', `<input data-f="tags" list="tags-connus" value="${esc(draft.tags.join(', '))}">`, 'Séparés par des virgules (ex. soldat, chevalier). Servent aux effets « par allié X ».', true)}
        ${field('Arme sur l’illustration', select('weapon', [['', '— devinée d’après le nom'], ...WEAPONS.map((w) => [w, WEAPON_NAMES[w]] as [string, string])], draft.weapon ?? ''), 'Choisit l’image et le son du coup.')}
        ${field(
            'Sommeil',
            select(
                'sleeps',
                [
                    ['', 'Jamais'],
                    ['day', 'Dort le Jour'],
                    ['night', 'Dort la Nuit'],
                ],
                draft.sleeps ?? '',
            ),
        )}
        ${field(
            'Cible (sorts)',
            select(
                'target',
                TARGETS.map((t) => [t, TARGET_NAMES[t]]),
                draft.target,
            ),
        )}
        <div class="liste-champ large"><span class="liste-titre">Personnages de l’illustration</span>
            <div data-liste="figures"></div>
            <small class="doux">Les cris, les voix et certains effets en dépendent.</small></div>
    </div>`;
}

function artPanel(card: Card): string {
    const custom = Boolean(overrideOf(card.id)?.art);

    return `<p class="doux">${custom ? 'Illustration remplacée depuis l’admin.' : 'Illustration d’origine.'} Format conseillé : portrait, comme les autres cartes (900 px de large au moins).</p>
        <input type="file" id="art-fichier" accept="image/png,image/jpeg,image/webp" hidden>
        <div class="boutons">
            <button class="btn" id="art-choisir">Choisir une image…</button>
            ${custom ? '<button class="btn" id="art-origine">Illustration d’origine</button>' : ''}
        </div>
        <div class="curseurs">
            ${cropSlider('zoom', 'Zoom', ZOOM_LIMITS[0], ZOOM_LIMITS[1], 0.05)}
            ${cropSlider('x', 'Horizontal', 0, 1, 0.01)}
            ${cropSlider('y', 'Vertical', 0, 1, 0.01)}
        </div>
        <div class="boutons">
            <button class="btn" id="cadrage-origine">Cadrage d’origine</button>
        </div>
        <div id="art-envoi" hidden>
            <p class="doux" id="art-info"></p>
            <button class="btn primaire" id="art-envoyer">Envoyer l’illustration</button>
            <button class="btn" id="art-annuler">Annuler</button>
        </div>`;
}

/** Curseur d'un réglage du cadrage. */
function cropSlider(key: keyof ArtCrop, label: string, min: number, max: number, step: number): string {
    return `<label><span>${label}</span><input type="range" data-crop="${key}" min="${min}" max="${max}" step="${step}"><output data-crop-v="${key}"></output></label>`;
}

/** Types de créature déjà utilisés par les cartes. */
function knownTags(): string[] {
    return [...new Set(ALL_CARDS.flatMap((c) => c.tags))].sort();
}

// ---------- formulaire ----------

function bindForm(): void {
    $$<HTMLInputElement>('[data-f]').forEach((input) => input.addEventListener('input', () => readField(input)));
    $<HTMLSelectElement>('#rarete').addEventListener('change', (event) =>
        readRarity((event.target as HTMLSelectElement).value),
    );
    $$<HTMLInputElement>('[data-kw]').forEach((box) => box.addEventListener('change', readKeywords));
    $$<HTMLInputElement>('[data-bascule]').forEach((box) =>
        box.addEventListener('change', () => {
            // « Active » range l'inverse : disabled
            (draft as Record<string, unknown>)[box.dataset.bascule!] = box.hasAttribute('data-inverse')
                ? !box.checked
                : box.checked;
            changed();
        }),
    );
    bindLists();

    $<HTMLButtonElement>('#enregistrer').addEventListener(
        'click',
        (event) => void save(event.currentTarget as HTMLButtonElement),
    );
    $('#origine')?.addEventListener('click', confirmReset);
    $('#supprimer')?.addEventListener('click', confirmDelete);
    $('#donner').addEventListener('click', () => giveCards('', cardId));
    $$<HTMLButtonElement>('[data-aller]').forEach((button) =>
        button.addEventListener('click', () => goTo(button.dataset.aller!)),
    );
    bindLabels();
    bindArt();
}

// ---------- carte précédente / suivante ----------

/** Boutons vers la carte d'avant et d'après, dans l'ordre du catalogue (filtres et tri compris). */
function navButtons(id: string): string {
    const { prev, next } = neighbours(
        id,
        ALL_CARDS.map((c) => c.id),
    );
    const button = (target: string | undefined, label: string) =>
        `<button class="btn" ${target ? `data-aller="${esc(target)}" title="${esc(CARD_BY_ID[target].name)}"` : 'disabled'}>${label}</button>`;

    return `<div class="nav-cartes">${button(prev, '‹ Précédente')}${button(next, 'Suivante ›')}</div>`;
}

/** Ouvre une autre carte ; si la carte en cours a des changements non enregistrés, demande d'abord. */
function goTo(id: string): void {
    const open = () => {
        location.hash = `carte/${encodeURIComponent(id)}`;
    };

    if (!dirty) {
        open();
        return;
    }

    modal({
        title: 'Changements non enregistrés',
        intro: `Les modifications de « ${esc(CARD_BY_ID[cardId].name)} » seront perdues.`,
        confirm: 'Changer de carte sans enregistrer',
        danger: true,
        onSubmit: () => {
            dirty = false;
            open();
        },
    });
}

// ---------- étiquettes ----------

/** Champ d'étiquettes : chaque ajout ou retrait est enregistré sur le serveur aussitôt. */
function bindLabels(): void {
    const id = cardId;
    const field = tagInput($('#etiquettes'), {
        value: labelsOf(id),
        suggestions: knownLabels,
        placeholder: 'Ajouter une étiquette (Entrée pour créer)…',
        onChange: (labels) => {
            saveLabels(id, labels)
                .then((saved) => field.set(saved))
                .catch((error: Error) => {
                    toast(`Étiquettes non enregistrées : ${error.message}`, 'erreur');
                    field.set(labelsOf(id));
                });
        },
    });
}

/** Lit un champ simple dans le brouillon. */
function readField(input: HTMLInputElement): void {
    const name = input.dataset.f as keyof Draft;
    const raw = input.value;
    const values: Record<string, unknown> = {
        cost: Number(raw),
        atk: Number(raw),
        hp: Number(raw),
        collectible: raw === 'true',
        basic: raw === 'true',
        tags: raw
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        weapon: raw || null,
        sleeps: raw || null,
    };

    (draft as Record<string, unknown>)[name] = name in values ? values[name] : raw;
    changed();
}

function readKeywords(): void {
    draft.keywords = $$<HTMLInputElement>('[data-kw]')
        .filter((box) => box.checked)
        .map((box) => box.dataset.kw as Draft['keywords'][number]);
    changed();
}

/** Lit une zone JSON : valide, elle remplace le champ du brouillon ; sinon l'erreur s'affiche dessous. */

/** Branche les éditeurs ligne à ligne (ils modifient le brouillon sur place). */
function bindLists(): void {
    const host = (name: ListField) => $(`[data-liste="${name}"]`);
    const effects = (name: 'onPlay' | 'onDeath') => {
        host(name).innerHTML = effectsEditor(draft[name], { slots: true });
        bindEffectsEditor(host(name), draft[name], changed, { slots: true });
    };
    effects('onPlay');
    effects('onDeath');
    host('scaling').innerHTML = rowsEditor(draft.scaling, SCALING_ROWS);
    bindRowsEditor(host('scaling'), draft.scaling, SCALING_ROWS, changed);
    host('grow').innerHTML = rowsEditor(draft.grow, GROW_ROWS);
    bindRowsEditor(host('grow'), draft.grow, GROW_ROWS, changed);
    host('figures').innerHTML = rowsEditor(draft.figures, FIGURE_ROWS);
    bindRowsEditor(host('figures'), draft.figures, FIGURE_ROWS, changed);
}

/** Le brouillon a changé : aperçu, état, bouton d'enregistrement. */
function changed(): void {
    dirty = canonical(changes()) !== canonical(stripMeta(overrideOf(cardId)));
    refreshPreview();
    refreshSaveButton();
}

function refreshSaveButton(): void {
    const invalid = $$('textarea.invalide').length > 0;

    $<HTMLButtonElement>('#enregistrer').disabled = !dirty || invalid;
    $('#etat').hidden = !dirty;
}

/** Aperçu : la carte telle qu'elle sera, ou l'image entière à recadrer. */
function refreshPreview(): void {
    const card = previewCard();
    const { ratio } = artWindow(card, draft.rarity, draft.edition);
    const src = pendingArt?.large ?? artUrl(cardId, false);
    const host = $('#apercu');
    const emblem = document.querySelector<HTMLImageElement>('#embleme-titre');
    if (emblem && !emblem.src.endsWith(emblemUrl(draft.faction))) {
        emblem.src = emblemUrl(draft.faction); // le peuple a changé dans le brouillon
    }

    if (artMode === 'entiere') {
        showWholeArt(host, src, ratio);
    } else {
        host.innerHTML = cardPreview(card, src, draft.rarity, ratio);
        placeArt($<HTMLImageElement>('.ap-image img', host), ratio, draft.crop);
    }

    refreshCropInputs();
}

// ---------- enregistrer ----------

async function save(button: HTMLButtonElement): Promise<void> {
    try {
        await busy(button, async () => {
            const result = await api('card', { id: cardId, override: changes() });
            setOverride(cardId, result.override);
        });

        dirty = false;
        toast('Carte enregistrée : les joueurs la verront à leur prochain chargement.');
        await cardEditor(cardId);
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

/** La carte ouverte a-t-elle été créée dans l'admin ? */
const created = (): boolean => Boolean(overrideOf(cardId)?.created);

/** Supprime une carte créée dans l'admin (refusé par le serveur si son peuple a déjà été publié). */
function confirmDelete(): void {
    modal({
        title: `Supprimer ${draft.name}`,
        intro: 'La carte et son illustration seront effacées définitivement. Cette suppression ne peut pas être annulée.',
        confirm: 'Supprimer définitivement',
        danger: true,
        onSubmit: async () => {
            const faction = draft.faction;
            await api('card-delete', { id: cardId });
            setOverride(cardId, null);
            dirty = false;
            toast('Carte supprimée.');
            location.hash = `#peuple/${faction}`;
        },
    });
}

function confirmReset(): void {
    modal({
        title: 'Revenir à la carte du code',
        intro: 'Toutes les modifications de cette carte seront retirées (l’illustration envoyée reste, elle se retire à part).',
        confirm: 'Revenir à l’origine',
        danger: true,
        onSubmit: async () => {
            const result = await api('card', { id: cardId, override: {} });
            setOverride(cardId, result.override);
            dirty = false;
            toast('Carte rendue telle que dans le code.');
            await cardEditor(cardId);
        },
    });
}

// ---------- illustration ----------

let pendingArt: { large: string; small: string } | null = null;

function bindArt(): void {
    const input = $<HTMLInputElement>('#art-fichier');

    $('#art-choisir').addEventListener('click', () => input.click());
    input.addEventListener('change', () => void pickArt(input));
    $('#art-annuler').addEventListener('click', cancelArt);
    $<HTMLButtonElement>('#art-envoyer').addEventListener(
        'click',
        (event) => void uploadArt(event.currentTarget as HTMLButtonElement),
    );
    $('#art-origine')?.addEventListener('click', confirmArtReset);

    $$<HTMLButtonElement>('[data-vue]').forEach((button) =>
        button.addEventListener('click', () => {
            artMode = button.dataset.vue as typeof artMode;
            $$('[data-vue]').forEach((b) => b.classList.toggle('actif', b === button));
            refreshPreview();
        }),
    );
    $$<HTMLInputElement>('[data-crop]').forEach((input) =>
        input.addEventListener('input', () => setCrop({ ...draft.crop, [input.dataset.crop!]: Number(input.value) })),
    );
    $('#cadrage-origine').addEventListener('click', () => setCrop(structuredClone(origin.crop)));
}

// ---------- recadrage ----------

/** Nouveau cadrage (borné) : brouillon, aperçu, curseurs. */
function setCrop(crop: ArtCrop): void {
    const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
    const round = (v: number) => Math.round(v * 1000) / 1000;

    draft.crop = {
        x: round(clamp(crop.x, 0, 1)),
        y: round(clamp(crop.y, 0, 1)),
        zoom: round(clamp(crop.zoom, ZOOM_LIMITS[0], ZOOM_LIMITS[1])),
    };
    changed();
}

/** Curseurs et valeurs affichées d'après le brouillon. */
function refreshCropInputs(): void {
    for (const key of ['zoom', 'x', 'y'] as const) {
        const input = document.querySelector<HTMLInputElement>(`[data-crop="${key}"]`);
        if (input && document.activeElement !== input) {
            input.value = String(draft.crop[key]);
        }

        const out = document.querySelector(`[data-crop-v="${key}"]`);
        if (out) {
            out.textContent =
                key === 'zoom' ? `×${draft.crop.zoom.toFixed(2)}` : `${Math.round(draft.crop[key] * 100)} %`;
        }
    }
}

/**
 * Image entière, assombrie, avec la fenêtre de la carte par-dessus. Construite une fois par image : ensuite,
 * seule la fenêtre bouge (le glisser garde ainsi la main sur la fenêtre).
 */
function showWholeArt(host: HTMLElement, src: string, ratio: number): void {
    let frame = host.querySelector<HTMLElement>('.recadrage');

    if (!frame || frame.dataset.src !== src) {
        host.innerHTML = `<div class="recadrage" data-src="${esc(src)}">
                <img alt="" src="${esc(src)}">
                <div class="fenetre"><img alt="" src="${esc(src)}"></div>
            </div>
            <p class="doux petit recadrage-aide">Le cadre doré montre ce qu’affiche la carte : glisser pour le déplacer, molette pour zoomer.</p>`;
        frame = host.querySelector<HTMLElement>('.recadrage')!;
        bindCropDrag(frame);
    }

    const box = frame;
    box.dataset.ratio = String(ratio);
    const whole = box.querySelector<HTMLImageElement>(':scope > img')!;
    const place = () => placeWindow(box, whole, ratio);

    if (whole.complete) {
        place();
    } else {
        whole.addEventListener('load', place, { once: true });
    }
}

/** Fenêtre posée sur l'image entière à l'endroit gardé par le cadrage. */
function placeWindow(frame: HTMLElement, whole: HTMLImageElement, ratio: number): void {
    const iw = whole.naturalWidth,
        ih = whole.naturalHeight;
    if (!iw) {
        return;
    }

    const r = cropRect(iw, ih, ratio, draft.crop);
    const win = frame.querySelector<HTMLElement>('.fenetre')!;

    Object.assign(win.style, {
        left: `${(r.left / iw) * 100}%`,
        top: `${(r.top / ih) * 100}%`,
        width: `${(r.width / iw) * 100}%`,
        height: `${(r.height / ih) * 100}%`,
    });
    placeArt(win.querySelector<HTMLImageElement>('img')!, ratio, draft.crop);
}

/** Glisser la fenêtre la déplace ; la molette zoome. */
function bindCropDrag(frame: HTMLElement): void {
    const win = frame.querySelector<HTMLElement>('.fenetre')!;
    const whole = frame.querySelector<HTMLImageElement>(':scope > img')!;
    let start: { px: number; py: number; crop: ArtCrop } | null = null;

    win.addEventListener('pointerdown', (event) => {
        start = { px: event.clientX, py: event.clientY, crop: { ...draft.crop } };
        win.setPointerCapture(event.pointerId);
    });
    win.addEventListener('pointermove', (event) => {
        if (!start || !whole.naturalWidth) {
            return;
        }

        // déplacement à l'écran → pixels de l'image → part de la marge (ce qui dépasse de la fenêtre)
        const iw = whole.naturalWidth,
            ih = whole.naturalHeight;
        const scale = iw / whole.clientWidth;
        const r = cropRect(iw, ih, Number(frame.dataset.ratio), start.crop);
        const spareX = iw - r.width,
            spareY = ih - r.height;

        setCrop({
            ...start.crop,
            x: spareX > 0 ? start.crop.x + ((event.clientX - start.px) * scale) / spareX : start.crop.x,
            y: spareY > 0 ? start.crop.y + ((event.clientY - start.py) * scale) / spareY : start.crop.y,
        });
    });
    const stop = () => {
        start = null;
    };
    win.addEventListener('pointerup', stop);
    win.addEventListener('pointercancel', stop);

    frame.addEventListener(
        'wheel',
        (event) => {
            event.preventDefault();
            setCrop({ ...draft.crop, zoom: draft.crop.zoom * Math.exp(-event.deltaY * 0.0015) });
        },
        { passive: false },
    );
}

/** Image choisie : préparée, montrée dans l'aperçu, en attente d'envoi. */
async function pickArt(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
        return;
    }

    try {
        const art = await prepareArt(file);
        pendingArt = { large: art.large, small: art.small };

        refreshPreview();
        $('#art-info').textContent =
            `${file.name} · ${art.width} × ${art.height} px → WebP ${kb(art.large)} + ${kb(art.small)}`;
        $('#art-envoi').hidden = false;
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function cancelArt(): void {
    pendingArt = null;
    $('#art-envoi').hidden = true;
    refreshPreview();
}

async function uploadArt(button: HTMLButtonElement): Promise<void> {
    if (!pendingArt) {
        return;
    }

    try {
        await busy(button, async () => {
            const result = await api('card-art', { id: cardId, ...pendingArt });
            setOverride(cardId, result.override);
        });

        pendingArt = null;
        toast('Illustration envoyée.');
        await cardEditor(cardId);
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function confirmArtReset(): void {
    modal({
        title: 'Illustration d’origine',
        intro: 'L’illustration envoyée sera supprimée ; la carte reprend celle du jeu.',
        confirm: 'Rétablir',
        onSubmit: async () => {
            const result = await api('card-art-reset', { id: cardId });
            setOverride(cardId, result.override);
            toast('Illustration d’origine rétablie.');
            await cardEditor(cardId);
        },
    });
}

/** Taille d'une « data URL » base64, en Ko. */
function kb(dataUrl: string): string {
    return `${Math.round((dataUrl.length * 0.75) / 1024)} Ko`;
}

// ---------- bilan ----------

async function fillStats(id: string): Promise<void> {
    const { cards, players } = await cardStats();
    const s = cards[id] ?? NO_STATS;
    const host = $('#bilan');
    if (!host || cardId !== id) {
        return;
    }

    const row = (label: string, value: string) => `<dt>${esc(label)}</dt><dd>${value}</dd>`;

    host.innerHTML = `<dl class="details">
        ${row('Possédée par', `${num(s.owners)} joueurs <small class="doux">(${pct(s.owners, players)})</small>`)}
        ${row('Exemplaires', num(s.copies))}
        ${row('Dans un deck', `${num(s.decks)} decks`)}
        ${row('Sortie de packs', num(s.opened))}
        ${row('Revendue', num(s.sold))}
        ${row('Parties jouées', num(s.games))}
        ${row('Victoires', s.games ? `${pct(s.wins, s.games)} <small class="doux">(${num(s.wins)})</small>` : '—')}
    </dl><p class="doux petit">Parties : relevées depuis l’ajout du deck au journal.</p>`;
}
