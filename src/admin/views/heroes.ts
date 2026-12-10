// Héros : liste par peuple, et fiche d'un héros (nom, titre, pouvoir, portrait, déblocage).
// Un héros est disponible d'emblée, ou verrouillé : le joueur le débloque en battant une étape de campagne qui l'offre
// (récompense de l'étape, dans l'éditeur de campagnes). Les joueurs voient les changements à leur prochain chargement.

import { applyCampaigns, heroSources } from '../../game/faction-stories.ts';
import { stepsOf, type CampaignDef } from '../../campaign-defs.ts';
import { FACTION, ALL_FACTION_IDS } from '../../factions.ts';
import { HERO_FX, heroDataOf, heroDataState, isCodeHero, type HeroData } from '../../hero-data.ts';
import { HERO_BY_ID, HEROES, HIDDEN_HEROES, heroArtFile, type Hero } from '../../heroes.ts';
import type { Faction } from '../../types.ts';
import { visualsState } from '../../visuals.ts';
import { api } from '../core/api.ts';
import { loadOverrides, setVisuals, visualUrl } from '../core/card-data.ts';
import { $, $$, esc, factionName, modal, toast, view } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';
import { aimedCount, bindEffectsEditor, effectsEditor, powerTargetOf, targetOf } from '../core/effects-editor.ts';
import { fitImage } from './visuals.ts';
import { BARKS } from '../../game/hero-barks.ts';
import { bindTextItems, loadTexts, textItem } from '../core/text-patches.ts';

/** Noms des cibles et des effets visuels du pouvoir. */
const TARGET_NAMES: Record<string, string> = {
    ally: 'Un allié',
    enemy: 'Une créature ennemie',
    none: 'Aucune',
    each: 'Une créature par effet visé, choisie l’une après l’autre',
};
const FX_NAMES: Record<string, string> = {
    bless: 'Bénédiction (lumière)',
    rage: 'Rage (rouge)',
    summon: 'Invocation',
    shot: 'Tir',
    curse: 'Malédiction (violet)',
};

/** Fiche en cours d'édition, et le héros édité (vide : nouveau héros). */
let draft: HeroData | null = null;
/** Campagnes en brouillon (cachées aux joueurs) : leurs étapes ne débloquent rien en jeu tant qu'elles le restent. */
let drafts: CampaignDef[] = [];
let editing = '';

// ---------- données ----------

/** Charge les héros (fiches du serveur) et les campagnes publiées (pour savoir quelle étape débloque quoi). */
async function load(): Promise<void> {
    const [, campaigns] = await Promise.all([
        loadOverrides(),
        api<{ custom: Record<string, CampaignDef> }>('campaigns'),
    ]);
    applyCampaigns(Object.values(campaigns.custom));
    drafts = Object.values(campaigns.custom).filter((def) => def.hidden);
}

/** Tous les héros jouables, dans l'ordre du jeu. */
const allHeroes = (): Hero[] => [...HEROES, ...HIDDEN_HEROES];

/** Adresse du portrait d'un héros (envoyé depuis l'admin, sinon celui du jeu, sinon l'emblème de son peuple). */
function portraitUrl(hero: Hero): string {
    const key = `heros_${hero.id}`;
    if (visualsState()[key]) return visualUrl(key);
    if (isCodeHero(hero.id)) return `art/${heroArtFile(hero.id, 'heros')}.webp`;
    return visualUrl(`i_embleme_${hero.faction}`);
}

/** Étapes des campagnes en brouillon qui offrent ce héros (titre de l'étape, titre de la campagne). */
const draftSources = (hero: Hero) =>
    drafts.flatMap((def) =>
        stepsOf(def)
            .filter((step) => step.reward.heroes?.includes(hero.id))
            .map((step) => ({ step: step.title, campaign: def.title })),
    );

/** Phrase « débloqué par … » d'un héros verrouillé (les étapes en brouillon sont signalées comme telles). */
function unlockText(hero: Hero): string {
    const sources = heroSources(hero);
    if (sources.length)
        return sources.map((s) => `${esc(s.step.fr)} <span class="doux">(${esc(s.campaign.fr)})</span>`).join(', ');

    const waiting = draftSources(hero);
    if (waiting.length)
        return waiting
            .map((s) => `${esc(s.step.fr)} <span class="doux">(${esc(s.campaign.fr)}, brouillon)</span>`)
            .join(', ');

    return '<span class="badge alerte">aucune étape ne le débloque</span>';
}

// ---------- liste ----------

/** Page des héros, groupés par peuple. */
export async function heroes(): Promise<void> {
    setActive('heros', [['Héros']]);
    await load();

    const tiles = (f: Faction) =>
        allHeroes()
            .filter((h) => h.faction === f)
            .map(heroTile)
            .join('');

    view().innerHTML = `
        ${pageHeader(
            'Héros',
            'Héros jouables de chaque peuple. Un héros verrouillé se débloque en battant une étape de campagne qui l’offre (récompense de l’étape, dans l’éditeur de campagnes).',
            '<a class="btn primaire" href="#heros/">＋ Nouveau héros</a>',
        )}
        ${ALL_FACTION_IDS.map((f) => panel(factionName(f), `<div class="grille-heros">${tiles(f)}</div>`)).join('')}`;
}

function heroTile(hero: Hero): string {
    const changed = !!heroDataState().heroes[hero.id];

    return `<a class="tuile-heros" href="#heros/${encodeURIComponent(hero.id)}">
        <img alt="" src="${esc(portraitUrl(hero))}">
        <strong>${esc(hero.name)}</strong>
        <small>${esc(hero.title)}</small>
        <span class="heros-etat">${hero.hidden ? `🔒 ${unlockText(hero)}` : 'Disponible d’emblée'}</span>
        ${changed ? `<span class="badge modif">${isCodeHero(hero.id) ? 'modifié' : 'créé ici'}</span>` : ''}
    </a>`;
}

// ---------- fiche ----------

/** Fiche d'un héros (identifiant vide : nouveau héros). */
export async function heroEditor(id: string): Promise<void> {
    await load();
    editing = id;
    const hero = HERO_BY_ID[id];
    if (id && (!hero || !allHeroes().includes(hero))) {
        view().innerHTML = '<p class="vide">Héros inconnu.</p>';
        return;
    }

    draft = hero ? heroDataOf(hero) : blankHero();
    setActive('heros', [['Héros', '#heros'], [hero ? hero.name : 'Nouveau héros']]);
    draw();
}

/** Nouveau héros : un modèle à compléter. */
function blankHero(): HeroData {
    return {
        id: '',
        faction: 'humains',
        name: { fr: '', en: '' },
        title: { fr: '', en: '' },
        locked: true,
        power: {
            name: { fr: '', en: '' },
            text: { fr: '', en: '' },
            cost: 2,
            target: 'ally',
            effects: [{ t: 'buffTarget', atk: 1, hp: 1 }],
            fx: 'bless',
        },
    };
}

function draw(): void {
    const d = draft!;
    const hero = HERO_BY_ID[editing];
    const own = heroDataState().heroes[editing];
    const actions = [
        editing && own && isCodeHero(editing)
            ? '<button class="btn" data-act="origine">Revenir au héros du jeu</button>'
            : '',
        editing && !isCodeHero(editing) ? '<button class="btn danger" data-act="supprimer">Supprimer</button>' : '',
        '<button class="btn primaire" data-act="enregistrer">Enregistrer</button>',
    ].join('');

    view().innerHTML = `
        ${pageHeader(hero ? hero.name : 'Nouveau héros', editing ? `<code>${esc(editing)}</code>` : 'Le héros est créé à l’enregistrement.', actions)}
        <div class="fiche-heros">
            ${panel('Portrait', portraitPanel(hero))}
            <div>
                ${panel('Identité', identityFields(d))}
                ${panel('Déblocage', unlockFields(d, hero))}
                ${panel('Pouvoir', powerFields(d))}
                ${BARKS[editing] ? panel('Répliques', '<div id="heros-repliques"><p class="doux">Chargement…</p></div>', { help: 'Ce que le héros dit en début de partie, quand il gagne et quand il perd (une phrase tirée au hasard). Chaque correction s’enregistre à part.' }) : ''}
            </div>
        </div>`;

    bind();
    showTarget();
    void drawBarks(editing);
}

/** Moments où un héros parle, dans l'ordre de la partie. */
const BARK_MOMENTS: [string, string][] = [
    ['start', 'Début de partie'],
    ['win', 'Victoire'],
    ['lose', 'Défaite'],
];

/** Répliques du héros (textes du code, corrigeables comme dans la page Textes), rangées par moment. */
async function drawBarks(id: string): Promise<void> {
    if (!BARKS[id]) return;
    const entries = (await loadTexts()).filter((t) => t.file === 'game/hero-barks.ts' && t.path?.[1]?.k === id);
    const host = document.querySelector<HTMLElement>('#heros-repliques');
    if (!host || editing !== id) return;

    host.innerHTML = BARK_MOMENTS.map(([moment, label]) => {
        const lines = entries.filter((t) => t.path?.[2]?.k === moment);
        return lines.length
            ? `<h3 class="repliques-moment">${esc(label)}</h3>${lines.map((t) => textItem(t)).join('')}`
            : '';
    }).join('');
    bindTextItems(host, () => void drawBarks(id));
}

function portraitPanel(hero: Hero | undefined): string {
    if (!hero) return '<p class="doux">Enregistre d’abord le héros pour lui envoyer un portrait.</p>';
    const custom = !!visualsState()[`heros_${hero.id}`];

    return `<img class="portrait-heros" alt="" src="${esc(portraitUrl(hero))}">
        <p class="doux">${custom ? 'Portrait envoyé depuis l’admin.' : isCodeHero(hero.id) ? 'Portrait d’origine.' : 'Pas encore de portrait : le jeu montre l’emblème du peuple.'} Image carrée (384 px), le personnage au centre.</p>
        <div class="boutons">
            <button class="btn" data-act="portrait">Choisir une image…</button>
            ${custom ? '<button class="btn" data-act="portrait-origine">Portrait d’origine</button>' : ''}
        </div>`;
}

/** Champ d'un formulaire. */
function field(label: string, control: string, help = '', wide = false): string {
    return `<label class="champ${wide ? ' large' : ''}"><span>${esc(label)}</span>${control}${help ? `<small>${help}</small>` : ''}</label>`;
}

/** Champ texte d'une donnée de la fiche (chemin pointé, ex. power.name.fr). */
function input(path: string, value: string, max = 60, placeholder = ''): string {
    return `<input data-h="${path}" value="${esc(value)}" maxlength="${max}" placeholder="${esc(placeholder)}">`;
}

function select(path: string, options: [string, string][], value: string): string {
    return `<select data-h="${path}">${options
        .map(([v, label]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(label)}</option>`)
        .join('')}</select>`;
}

function identityFields(d: HeroData): string {
    const prefix = FACTION[d.faction]?.prefix ?? '';

    return `<div class="formulaire">
        ${field(
            'Peuple',
            select(
                'faction',
                ALL_FACTION_IDS.map((f) => [f, factionName(f)]),
                d.faction,
            ),
        )}
        ${field(
            'Identifiant',
            editing ? `<input value="${esc(editing)}" disabled>` : input('id', d.id, 40, `${prefix}_nom`),
            editing
                ? 'Fixé à la création.'
                : `Lettres minuscules, chiffres et _ ; commence par le préfixe du peuple (${esc(prefix)}_…).`,
        )}
        ${field('Nom (français)', input('name.fr', d.name.fr, 40))}
        ${field('Nom (anglais)', input('name.en', d.name.en, 40, d.name.fr))}
        ${field('Titre (français)', input('title.fr', d.title.fr))}
        ${field('Titre (anglais)', input('title.en', d.title.en, 60, d.title.fr))}
    </div>`;
}

function unlockFields(d: HeroData, hero: Hero | undefined): string {
    const where = hero && d.locked ? `<p>Débloqué en battant : ${unlockText(hero)}</p>` : '';

    return `<div class="formulaire une-colonne">
        ${field(
            'Disponibilité',
            `<select id="heros-verrou"><option value="libre" ${d.locked ? '' : 'selected'}>Disponible d’emblée pour tous les joueurs</option><option value="verrou" ${d.locked ? 'selected' : ''}>Verrouillé : à débloquer en campagne</option></select>`,
        )}
        ${where}
        <p class="doux petit">L’étape qui le débloque se choisit dans l’éditeur de campagnes (onglet du boss, récompense « Héros débloqués »).</p>
    </div>`;
}

function powerFields(d: HeroData): string {
    const p = d.power;

    return `<div class="formulaire">
        ${field('Nom du pouvoir (français)', input('power.name.fr', p.name.fr, 40))}
        ${field('Nom du pouvoir (anglais)', input('power.name.en', p.name.en, 40, p.name.fr))}
        ${field('Texte (français)', input('power.text.fr', p.text.fr, 160), '', true)}
        ${field('Texte (anglais)', input('power.text.en', p.text.en, 160, p.text.fr), '', true)}
        ${field('Coût (Lueur)', `<input type="number" data-h="power.cost" min="0" max="10" value="${p.cost}">`)}
        ${field('Cible', '<input id="heros-cible" disabled>', 'Déduite des effets : la créature que vise un effet « … visée ». Des effets visant un allié et un ennemi : le joueur choisit une cible pour chacun.')}
        <div class="champ large" id="heros-chaque-ligne"><label class="case"><input type="checkbox" id="heros-chaque"${p.target === 'each' ? ' checked' : ''}> Une cible différente pour chaque effet visé</label></div>
        ${field(
            'Effet visuel',
            select(
                'power.fx',
                HERO_FX.map((f) => [f, FX_NAMES[f]]),
                p.fx,
            ),
        )}
        <div class="champ large"><span>Effets du pouvoir</span><div id="heros-effets">${effectsEditor(p.effects)}</div></div>
    </div>`;
}

// ---------- saisie ----------

function bind(): void {
    $$<HTMLInputElement>('[data-h]').forEach((el) => el.addEventListener('input', () => setPath(el.dataset.h!, el)));
    $<HTMLSelectElement>('#heros-verrou').addEventListener('change', (event) => {
        draft!.locked = (event.target as HTMLSelectElement).value === 'verrou';
    });
    bindEffectsEditor($('#heros-effets'), draft!.power.effects, showTarget);
    $<HTMLInputElement>('#heros-chaque').addEventListener('change', showTarget);
    $$<HTMLButtonElement>('[data-act]').forEach((b) => b.addEventListener('click', () => void act(b.dataset.act!)));
}

/** Recopie un champ dans la fiche (chemin pointé). */
function setPath(path: string, el: HTMLInputElement): void {
    const keys = path.split('.');
    let target = draft as unknown as Record<string, unknown>;
    for (const key of keys.slice(0, -1)) target = target[key] as Record<string, unknown>;
    target[keys.at(-1)!] = el.type === 'number' ? Number(el.value) : el.value;
    if (path === 'faction' && !editing) draw();
}

/** Cible du pouvoir, déduite de ses effets (affichée sous le coût). */
function showTarget(): void {
    const effects = draft!.power.effects;
    const box = $<HTMLInputElement>('#heros-chaque');
    const target = powerTargetOf(effects, box.checked);
    draft!.power.target = target;
    $<HTMLInputElement>('#heros-cible').value = TARGET_NAMES[target];
    // la case n'a de sens que pour plusieurs effets visant le même camp (camps mélangés : une cible par effet, d'office)
    $('#heros-chaque-ligne').hidden = !(targetOf(effects) && aimedCount(effects) >= 2);
}

// ---------- actions ----------

async function act(action: string): Promise<void> {
    if (action === 'enregistrer') return save();
    if (action === 'origine')
        return confirmRemove(
            'Revenir au héros du jeu',
            'La fiche modifiée sera retirée ; le héros redevient celui du jeu.',
        );
    if (action === 'supprimer')
        return confirmRemove(
            'Supprimer le héros',
            'Le héros et son portrait seront supprimés. Les joueurs qui le jouaient reprennent le premier héros de leur peuple.',
        );
    if (action === 'portrait') return pickPortrait();
    if (action === 'portrait-origine') return resetPortrait();
}

async function save(): Promise<void> {
    const d = draft!;
    if (!d.power.effects.length) return toast('Le pouvoir doit avoir au moins un effet.', 'erreur');
    const id = editing || d.id.trim();
    try {
        await api('hero', { id, hero: { ...d, id } });
        await loadOverrides();
        toast('Héros enregistré.');
        if (editing) await heroEditor(id);
        else location.hash = `#heros/${encodeURIComponent(id)}`;
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function confirmRemove(title: string, intro: string): void {
    modal({
        title,
        intro,
        confirm: 'Confirmer',
        danger: true,
        onSubmit: async () => {
            await api('hero', { id: editing, hero: null });
            await loadOverrides();
            toast('C’est fait.');
            if (isCodeHero(editing)) await heroEditor(editing);
            else location.hash = '#heros';
        },
    });
}

/** Choisit une image, la recadre en carré et l'envoie comme portrait et avatar du héros. */
async function pickPortrait(): Promise<void> {
    const file = await new Promise<File | null>((resolve) => {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'image/png,image/jpeg,image/webp';
        picker.addEventListener('change', () => resolve(picker.files?.[0] ?? null));
        picker.click();
    });
    if (!file) return;
    try {
        const [portrait, avatar] = await Promise.all([fitImage(file, 384, 384), fitImage(file, 320, 320)]);
        await api('visual', { key: `heros_${editing}`, image: portrait });
        const result = await api<{ visuals: Record<string, string> }>('visual', {
            key: `avatar_${editing}`,
            image: avatar,
        });
        setVisuals(result.visuals);
        toast('Portrait envoyé.');
        draw();
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

async function resetPortrait(): Promise<void> {
    await api('visual-reset', { key: `heros_${editing}` });
    const result = await api<{ visuals: Record<string, string> }>('visual-reset', { key: `avatar_${editing}` });
    setVisuals(result.visuals);
    toast('Portrait d’origine.');
    draw();
}
