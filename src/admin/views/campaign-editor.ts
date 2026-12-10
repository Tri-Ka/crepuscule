// Éditeur de campagnes : créer une campagne (générale ou d'un peuple), régler ses étapes (récit avant et après la
// bataille, boss avec son Cœur, sa Lueur et son deck, récompense), son prologue, son épilogue, ses images et sa carte.
// Une campagne est soit une suite d'étapes, soit (comme Crépuscule et Les Éclats) des royaumes ouverts en même temps,
// chacun avec sa carte et ses étapes, puis des étapes finales (le boss).
//
// Les campagnes livrées avec le jeu (src/campagnes/) se modifient de la même façon : la version retouchée est rangée
// par le serveur et remplace celle du code, tant que le code ne passe pas à une version plus récente (règle « x.y »).
//
// Fonctionnement de la page : une copie de travail (`draft`) que chaque champ modifie directement grâce à son chemin
// (data-p="chapters.0.title.fr", "parts.1.chapters.2.foe"…). Ajouter, déplacer ou retirer un élément redessine la page.

import { api } from '../core/api.ts';
import { $, busy, cardName, esc, factionName, toast, view, when } from '../core/dom.ts';
import { campaignTabs, pageHeader, panel, setActive } from '../core/layout.ts';
import { autocomplete, type Suggestion } from '../core/autocomplete.ts';
import { artUrl, loadOverrides } from '../core/card-data.ts';
import { rarityOf } from '../../cards/rarity.ts';
import {
    cardSuggestions,
    factionSuggestions,
    GENERAL,
    heroImage,
    heroSuggestions,
    NARRATOR,
} from '../core/suggestions.ts';
import {
    isSlug,
    stepsOf,
    STORY_ART_DIR,
    type CampaignDef,
    type ChapterDef,
    type LineDef,
    type PartDef,
    type Txt,
} from '../../campaign-defs.ts';
import { FACTION, ALL_FACTION_IDS } from '../../factions.ts';
import { HERO_BY_ID, HIDDEN_HEROES, PLAYABLE_HEROES_OF } from '../../heroes.ts';
import type { Faction } from '../../types.ts';
import { CARD_BY_ID } from '../../cards/index.ts';
import { foeDeck } from '../../game/campaign.ts';
import { withCodeMap } from '../../game/faction-stories.ts';
import { CONFIG } from '../../config.ts';
import { narrationKey, recordingsOf } from '../../game/narration-key.ts';

/** Réponse du serveur : campagnes du code, retouches et créations, état de chacune. */
interface CampaignList {
    code: CampaignDef[];
    custom: Record<string, CampaignDef>;
    status: Record<string, 'retouchee' | 'depassee' | 'creee'>;
    deckSize: number;
}

let list: CampaignList | null = null;

/** Copie de travail de la campagne ouverte. */
let draft: CampaignDef | null = null;
/** La campagne ouverte n'existe pas encore (identifiant modifiable). */
let creating = false;
/** Modifications pas encore enregistrées. */
let dirty = false;

/**
 * Partie affichée : « general », « carte », « prologue », « revelation », « epilogue »,
 * « royaume:<n> » (réglages d'un royaume) ou « etape:<chemin> » (chemin de l'étape : chapters.2, parts.1.chapters.0,
 * finale.0).
 */
let section = 'general';

/** Onglets d'une étape. */
// dans l'ordre du récit : l'étape, ce qui précède le combat, le combat (boss), sa fin, la récompense
const STEP_TABS = [
    { id: 'etape', label: 'Étape' },
    { id: 'avant', label: 'Avant la bataille' },
    { id: 'boss', label: 'Boss' },
    { id: 'fin', label: 'Fin du combat' },
    { id: 'recompense', label: 'Récompense' },
] as const;
type StepTab = (typeof STEP_TABS)[number]['id'];

/** Langue des textes affichés (onglets Français / Anglais, en haut de l'éditeur). */
let lang: 'fr' | 'en' = 'fr';

/** Onglet ouvert dans les étapes (gardé d'une étape à l'autre). */
let stepTab: StepTab = 'etape';

/** Chemin de l'étape affichée (null : une autre partie). */
const currentStep = (): string | null => (section.startsWith('etape:') ? section.slice(6) : null);

/** Royaume affiché (null : une autre partie). */
const currentPart = (): number | null => (section.startsWith('royaume:') ? Number(section.slice(8)) : null);

/** La campagne a-t-elle des royaumes (sous-campagnes) ? */
const isGrand = (def: CampaignDef): boolean => !!def.parts?.length;

/** Liste qui contient l'étape (« parts.1.chapters ») et sa place dans la liste. */
function stepPlace(path: string): { list: string; n: number } {
    const at = path.lastIndexOf('.');
    return { list: path.slice(0, at), n: Number(path.slice(at + 1)) };
}

/**
 * Héros verrouillés que la 1re victoire de l'étape débloque : une case par héros verrouillé (ceux du peuple de la
 * campagne d'abord). Un héros se verrouille ou se crée dans la page Héros.
 */
function rewardHeroes(c: ChapterDef, p: string): string {
    const chosen = new Set(c.reward.heroes ?? []);
    // héros verrouillés pas encore choisis, groupés par peuple (celui de la campagne d'abord)
    const byPeople = new Map<string, typeof HIDDEN_HEROES>();
    for (const h of HIDDEN_HEROES)
        if (!chosen.has(h.id)) byPeople.set(h.faction, [...(byPeople.get(h.faction) ?? []), h]);
    const groups = [...byPeople.entries()]
        .sort(([a], [b]) => Number(b === draft!.faction) - Number(a === draft!.faction))
        .map(
            ([f, heroes]) =>
                `<optgroup label="${esc(factionName(f as Faction))}">${heroes.map((h) => `<option value="${esc(h.id)}">${esc(h.name)}</option>`).join('')}</optgroup>`,
        )
        .join('');
    const add = groups
        ? `<select data-add="${p}.reward.heroes" data-ac="hero"><option value="">Ajouter un héros verrouillé…</option>${groups}</select>`
        : '';

    return `<div class="champ large"><span>Héros débloqués (1re victoire)</span>
        ${idChips(`${p}.reward.heroes`, c.reward.heroes, 'hero', 'Aucun héros débloqué.')}
        ${add}
        <small>Seuls les héros verrouillés sont proposés. Les verrouiller ou en créer : <a href="#heros">page Héros</a>.</small></div>`;
}

/** Nom lisible d'une étape : « Étape 2 », « Humains · étape 1 », « Étape finale 1 ». */
function stepLabel(path: string): string {
    const { list, n } = stepPlace(path);
    if (list === 'finale') return `Étape finale ${n + 1}`;
    const part = list.match(/^parts\.(\d+)\.chapters$/);
    if (part) return `${draft!.parts![Number(part[1])].title.fr || 'Royaume'} · étape ${n + 1}`;
    return `Étape ${n + 1}`;
}

// ---------- données ----------

async function loadList(): Promise<CampaignList> {
    // héros (verrouillés, créés dans l'admin) tels que le jeu les voit, pour les récompenses et les duels
    [list] = await Promise.all([api<CampaignList>('campaigns'), loadOverrides()]);
    return list;
}

/** La campagne telle que le jeu la voit : retouche de l'admin si elle s'applique, sinon celle du code. */
function currentDef(id: string): CampaignDef | undefined {
    const custom = list!.custom[id];
    const code = list!.code.find((c) => c.id === id);
    // retouche faite avant que le code n'ait sa carte : elle reprend la carte du code (faction-stories.ts)
    if (custom && list!.status[id] !== 'depassee') return code ? withCodeMap(custom, code) : custom;
    return code ?? custom;
}

/** Toutes les campagnes, dans l'ordre du jeu (celles du code puis celles créées ici). */
function allIds(): string[] {
    const ids = list!.code.map((c) => c.id);
    for (const id of Object.keys(list!.custom)) if (!ids.includes(id)) ids.push(id);
    return ids;
}

/** Version affichée « x.y ». */
function versionOf(id: string): string {
    const custom = list!.custom[id];
    const code = list!.code.find((c) => c.id === id);
    if (custom && list!.status[id] !== 'depassee') return `v${custom.version}.${custom.patch ?? 0}`;
    return `v${code?.version ?? custom?.version ?? 1}.0`;
}

/** Adresse d'une image de campagne : envoyée depuis l'admin, sinon image du jeu. */
function imageUrl(key: string | undefined): string {
    if (!key) return '';
    const stamp = draft?.art?.[key];
    return stamp ? `art/${STORY_ART_DIR}${key}.webp?v=${encodeURIComponent(stamp)}` : `art/${key}.webp`;
}

// ---------- liste des campagnes ----------

/** Page « Éditeur de campagnes » : toutes les campagnes, et le bouton pour en créer une. */
export async function campaignList(): Promise<void> {
    setActive('editeur', [['Campagnes']]);
    await loadList();

    const rows = allIds()
        .map((id) => {
            const def = currentDef(id)!;
            const status = list!.status[id];
            const state = def.hidden
                ? '<span class="badge">Brouillon</span>'
                : status === 'creee'
                  ? '<span class="badge ok">Créée ici</span>'
                  : status === 'retouchee'
                    ? '<span class="badge ok">Retouchée</span>'
                    : status === 'depassee'
                      ? '<span class="badge alerte" title="Le code a été mis à jour depuis ta retouche : c\'est le code qui s\'affiche">Retouche dépassée</span>'
                      : '<span class="badge">Code</span>';
            return `<tr data-id="${esc(id)}" class="cliquable">
                <td><b>${esc(def.title.fr)}</b><br><span class="doux petit">${esc(id)}</span></td>
                <td>${def.faction ? esc(FACTION[def.faction].name) : 'Générale'}${isGrand(def) ? ` · ${def.parts!.length} royaumes` : ''}</td>
                <td data-align="droite">${stepsOf(def).length}</td>
                <td>${versionOf(id)}</td>
                <td>${state}</td>
                <td>${list!.custom[id]?.updatedAt ? when(list!.custom[id].updatedAt) : '<span class="doux">—</span>'}</td>
            </tr>`;
        })
        .join('');

    view().innerHTML = `
        ${pageHeader(
            'Campagnes',
            "Toutes les campagnes du jeu. Une campagne est générale (tout héros) ou d'un peuple ; chaque étape a son récit, son boss réglable et sa récompense. Version x.y : x = version du code, y = retouches faites ici.",
            '<button class="btn primaire" id="nouvelle">Nouvelle campagne</button>',
        )}
        ${campaignTabs('editeur')}
        ${panel(
            'Campagnes',
            `<div class="table-cadre"><table class="donnees"><thead><tr><th>Campagne</th><th>Type</th><th data-align="droite">Étapes</th><th>Version</th><th>État</th><th>Modifiée</th></tr></thead><tbody>${rows}</tbody></table></div>`,
        )}`;

    view()
        .querySelectorAll<HTMLElement>('tr[data-id]')
        .forEach((row) =>
            row.addEventListener('click', () => (location.hash = `edition/${encodeURIComponent(row.dataset.id!)}`)),
        );
    $('#nouvelle').addEventListener('click', () => (location.hash = 'edition/'));
}

// ---------- éditeur ----------

const txt = (fr = '', en = ''): Txt => ({ fr, en });
const blankLine = (who = NARRATOR): LineDef => ({ who, text: txt() });

/** Identifiant libre, à partir d'une base (base, base_2, base_3…). */
function freeId(base: string, taken: Set<string>): string {
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}_${n}`;
    return id;
}

/** Identifiants d'étapes déjà pris par les autres campagnes. */
function takenChapterIds(): Set<string> {
    const ids = allIds().filter((id) => id !== draft?.id);
    return new Set(ids.flatMap((id) => stepsOf(currentDef(id) ?? { chapters: [] }).map((c) => c.id)));
}

/** Nouvelle étape, avec un identifiant libre dans tout le jeu. */
function newChapter(def: CampaignDef): ChapterDef {
    const steps = stepsOf(def);
    const taken = new Set([...takenChapterIds(), ...steps.map((c) => c.id)]);
    const chapter: ChapterDef = {
        id: freeId(`hist_${def.id}_${steps.length + 1}`, taken),
        title: txt(`Étape ${steps.length + 1}`),
        pitch: txt(),
        tale: txt(),
        foe: Object.keys(HERO_BY_ID)[0],
        before: [blankLine()],
        win: blankLine(),
        lose: blankLine(),
        after: [blankLine()],
        reward: { gems: 50 },
    };
    // toutes les campagnes : duel d'ouverture ; les étapes d'un royaume offrent d'emblée un paquet de son peuple
    chapter.taunt = { open: txt(), back: txt() };
    if (isGrand(def)) chapter.reward = { packs: 1 };
    return chapter;
}

/** Nouveau royaume, avec une première étape. */
function newPart(def: CampaignDef): PartDef {
    const ids = new Set((def.parts ?? []).map((p) => p.id));
    const n = (def.parts?.length ?? 0) + 1;
    return {
        id: freeId(`royaume_${n}`, ids),
        faction: null,
        title: txt(`Royaume ${n}`),
        arrival: [blankLine()],
        chapters: [],
    };
}

function newCampaign(): CampaignDef {
    const def: CampaignDef = {
        id: freeId('nouvelle', new Set(allIds())),
        version: 1,
        faction: null,
        title: txt('Nouvelle campagne'),
        pitch: txt(),
        titleReward: txt(),
        intro: [blankLine()],
        chapters: [],
        epilogue: [blankLine()],
        art: {},
        hidden: true,
    };
    def.chapters.push(newChapter(def));
    return def;
}

/**
 * Récompenses au réglage commun : l'ancien « pack » (un paquet du peuple) devient « packs: 1 », pour que toutes les
 * campagnes se règlent avec le même champ (nombre de paquets, mystère ou non).
 */
function packsCounted(def: CampaignDef): CampaignDef {
    for (const step of stepsOf(def)) {
        if (step.reward.pack) {
            step.reward.packs ??= 1;
            delete step.reward.pack;
        }
    }
    return def;
}

/** Page d'édition d'une campagne (identifiant vide : nouvelle campagne). */
export async function campaignEditor(id: string): Promise<void> {
    await loadList();
    creating = !id;
    const source = creating ? newCampaign() : currentDef(id);
    if (!source) {
        view().innerHTML = '<p class="vide">Campagne inconnue.</p>';
        return;
    }

    draft = packsCounted(structuredClone(source));
    dirty = creating;
    section = 'general';
    setActive('editeur', [['Campagnes', '#editeur'], [draft.title.fr]]);
    draw();
}

/** Redessine toute la page (après un ajout, un déplacement ou un retrait). */
function draw(): void {
    const def = draft!;
    const status = list!.status[def.id];
    const custom = !!list!.custom[def.id];
    const fromCode = list!.code.some((c) => c.id === def.id);
    const scroll = window.scrollY;

    view().innerHTML = `<div id="ce-racine">
        ${pageHeader(
            def.title.fr || 'Sans titre',
            `${creating ? 'Nouvelle campagne' : versionOf(def.id)}${status === 'depassee' ? ' · ta retouche est dépassée : le code a changé depuis' : ''}`,
            `${langTabs()}
             <span id="non-enregistre" class="badge alerte" ${dirty ? '' : 'hidden'}>Non enregistré</span>
             ${custom ? `<button class="btn danger" data-act="retirer">${fromCode ? 'Revenir au code' : 'Supprimer'}</button>` : ''}
             <button class="btn primaire" data-act="enregistrer">Enregistrer</button>`,
        )}
        <div class="ce-grille">
            ${sideMenu(def)}
            <div class="campagne-editeur">${sectionBody(def)}</div>
        </div>
        </div></div>`;

    bindEditor();
    window.scrollTo(0, scroll);
}

/** Entrée du menu ; `image` : portrait ou emblème à gauche. */
function menuEntry(id: string, label: string, image = '', className = ''): string {
    const img = image ? `<img src="${esc(image)}" alt="" onerror="this.style.visibility='hidden'">` : '';
    return `<button class="ce-entree ${className} ${section === id ? 'actif' : ''}" data-act="section" data-s="${esc(id)}">${img}<span>${label}</span></button>`;
}

/** Entrées des étapes d'une liste (portrait du boss, numéro, titre, Cœur). */
function stepEntries(list: string, chapters: ChapterDef[], className = ''): string {
    return chapters
        .map((c, n) =>
            menuEntry(
                `etape:${list}.${n}`,
                `<b>${n + 1}. ${esc(c.title.fr || 'Sans titre')}</b><small>${esc(HERO_BY_ID[c.foe]?.name ?? c.foe)}${c.heart ? ` · Cœur ${c.heart}` : ''}</small>`,
                heroImage(c.foe),
                className,
            ),
        )
        .join('');
}

/** Emblème d'un peuple (royaumes). */
const emblem = (faction: string | null | undefined): string => (faction ? `art/i_embleme_${faction}.webp` : '');

/** Menu de la campagne : général, prologue, les étapes (ou les royaumes et leurs étapes), épilogue. */
function sideMenu(def: CampaignDef): string {
    const body = isGrand(def)
        ? `<div class="ce-titre-menu">Royaumes</div>
           ${def
               .parts!.map(
                   (
                       part,
                       p,
                   ) => `${menuEntry(`royaume:${p}`, `<b>${esc(part.title.fr || 'Royaume')}</b><small>${part.chapters.length} étapes</small>`, emblem(part.faction), 'royaume')}
                   ${stepEntries(`parts.${p}.chapters`, part.chapters, 'sous')}
                   <button class="btn petit fantome sous" data-act="ajouter-etape" data-path="parts.${p}.chapters">+ Étape</button>`,
               )
               .join('')}
           <button class="btn petit" data-act="ajouter-royaume">+ Ajouter un royaume</button>
           <div class="ce-titre-menu">Fin de la campagne</div>
           ${menuEntry('revelation', `Révélation <small>${def.reveal?.length ?? 0} §</small>`)}
           ${stepEntries('finale', def.finale ?? [])}
           <button class="btn petit" data-act="ajouter-etape" data-path="finale">+ Étape finale</button>`
        : `${menuEntry('carte', `Carte${def.map ? '' : ' <span class="badge alerte">obligatoire</span>'}`)}
           <div class="ce-titre-menu">Étapes</div>
           ${stepEntries('chapters', def.chapters)}
           <button class="btn petit" data-act="ajouter-etape" data-path="chapters">+ Ajouter une étape</button>
           <div class="ce-titre-menu"></div>`;

    return `<nav class="ce-menu">
        ${menuEntry('general', 'Général')}
        ${menuEntry('prologue', `Prologue <small>${def.intro.length} §</small>`)}
        ${body}
        ${menuEntry('epilogue', `Épilogue <small>${def.epilogue.length} §</small>`)}
    </nav>`;
}

/** Contenu de la partie choisie dans le menu. */
function sectionBody(def: CampaignDef): string {
    const step = currentStep();
    const chapter = step ? (getAt(step) as ChapterDef | undefined) : undefined;
    if (step && chapter) return chapterPanel(chapter, step);

    const p = currentPart();
    if (p !== null && def.parts?.[p]) return partPanel(def.parts[p], p);

    switch (section) {
        case 'carte':
            return panel('Carte de la campagne', storyMaps(def), {
                help: "Une image où tu places chaque étape : glisse les pastilles numérotées. Dans le jeu, la campagne s'ouvre sur cette carte. Le téléphone tenu droit a ses propres places (et, si tu veux, sa propre image).",
            });
        case 'prologue':
            return panel('Prologue', linesEditor('intro', def.intro, 'Ajouter un paragraphe', true), {
                help: 'Raconté à la première ouverture de la campagne. Dans une campagne à royaumes, chaque paragraphe est une page illustrée avec son titre.',
            });
        case 'epilogue':
            return panel('Épilogue', linesEditor('epilogue', def.epilogue, 'Ajouter un paragraphe'), {
                help: 'Raconté après la dernière étape.',
            });
        case 'revelation':
            return panel('Révélation', linesEditor('reveal', def.reveal ?? [], 'Ajouter un paragraphe'), {
                help: "Racontée quand tous les royaumes sont libérés : les étapes finales s'ouvrent.",
            });
        default:
            return panel('Général', generalFields(def));
    }
}

/** Réglages d'un royaume : nom, peuple, carte (étapes à placer), prologue et épilogue du royaume. */
function partPanel(part: PartDef, p: number): string {
    const path = `parts.${p}`;
    const body = `<div class="formulaire">
            <label class="champ"><span>Peuple du royaume (paquets offerts, emblème)</span><input data-p="${path}.faction" data-ac="faction" data-faction value="${esc(part.faction ?? GENERAL)}" placeholder="Aucun ou peuple…"></label>
            ${input(`${path}.id`, part.id, 'Identifiant', 'disabled')}
            ${bilingual(`${path}.title`, part.title, "Titre du royaume (pages de son récit ; sa case affiche le nom du peuple, s'il y en a un)", 1)}
        </div>
        <h3 class="sous-titre">Carte du royaume</h3>
        ${partMaps(part, p)}
        <h3 class="sous-titre">Prologue du royaume (1re visite)</h3>
        ${linesEditor(`${path}.arrival`, part.arrival, 'Ajouter un paragraphe')}
        <h3 class="sous-titre">Épilogue du royaume (ses boss tous vaincus ; l’épilogue de la campagne vient après le boss final)</h3>
        ${linesEditor(`${path}.freed`, part.freed ?? [], 'Ajouter un paragraphe', true)}`;

    const actions = `<span class="outils">
        <button class="btn petit fantome" data-act="monter" data-path="parts" data-n="${p}">↑</button>
        <button class="btn petit fantome" data-act="descendre" data-path="parts" data-n="${p}">↓</button>
        <button class="btn petit danger" data-act="supprimer" data-path="parts" data-n="${p}">Retirer le royaume</button>
    </span>`;

    return panel(`Royaume — ${part.title.fr || 'sans nom'}`, body, {
        actions,
        help: `${part.chapters.length} étapes, jouées dans l'ordre.`,
    });
}

/**
 * Cartes d'un royaume. Les cartes du jeu ont une version paysage (« _l ») et une en hauteur, avec chacune ses places
 * (pos, posTall) ; une carte envoyée d'ici sert pour les deux.
 */
function partMaps(part: PartDef, p: number): string {
    const list = `parts.${p}.chapters`;
    const tall = part.chapters.some((c) => c.posTall);
    if (!tall) return mapPanel(`parts.${p}.map`, part.map, part.chapters, list);

    return `<p class="doux petit">Paysage (ordinateur, téléphone couché) :</p>
        ${mapPanel(`parts.${p}.map`, part.map ? `${part.map}_l` : undefined, part.chapters, list, 'pos', false)}
        <p class="doux petit">En hauteur (téléphone tenu droit) :</p>
        ${mapPanel(`parts.${p}.map`, part.map, part.chapters, list, 'posTall')}`;
}

/**
 * Cartes d'une campagne à étapes : la carte paysage (ordinateur, téléphone couché) et, pour le téléphone tenu droit,
 * ses propres places (posTall) sur sa propre image si elle existe, sinon sur la carte paysage recadrée au centre.
 */
function storyMaps(def: CampaignDef): string {
    return `<p class="doux petit">Paysage (ordinateur, téléphone couché) :</p>
        ${mapPanel('map', def.map, def.chapters, 'chapters')}
        <p class="doux petit">En hauteur (téléphone tenu droit)${
            def.mapTall ? '' : ' : sans image à part, la carte paysage recadrée ; seule la bande claire est visible'
        } :</p>
        ${mapPanel('mapTall', def.mapTall ?? def.map, def.chapters, 'chapters', 'posTall', true, !def.mapTall)}`;
}

// ---------- morceaux de formulaire ----------

/** Champ texte simple lié à un chemin. */
function input(path: string, value: unknown, label: string, attrs = ''): string {
    return `<label class="champ"><span>${esc(label)}</span><input data-p="${path}" value="${esc(value ?? '')}" ${attrs}></label>`;
}

/**
 * Texte bilingue : seule la langue de l'onglet choisi est affichée (Français / Anglais, en haut de l'éditeur).
 * En anglais, le français est rappelé dessous ; un texte pas encore traduit est signalé.
 */
function bilingual(path: string, value: Txt | undefined, label: string, rows = 2, sound = false): string {
    const text = value?.[lang] ?? '';
    const other = lang === 'fr' ? value?.en : value?.fr;
    const missing = !text && !!other;
    const area = `<textarea data-p="${path}.${lang}" rows="${Math.max(rows, Math.ceil(text.length / 120))}" placeholder="${lang === 'fr' ? 'Texte en français' : 'Texte en anglais'}">${esc(text)}</textarea>`;
    const reminder = lang === 'en' && value?.fr ? `<small class="rappel-fr">FR : ${esc(value.fr)}</small>` : '';
    const title =
        label || missing
            ? `<span>${esc(label)}${missing ? ` <span class="badge alerte">${lang === 'fr' ? 'français manquant' : 'à traduire'}</span>` : ''}</span>`
            : '';
    return `<div class="champ large">${title}${area}${reminder}${sound ? soundBar(`${path}.${lang}`) : ''}</div>`;
}

/** Onglets de langue des textes. */
function langTabs(): string {
    return `<div class="segment ce-langues">
        <button data-act="langue" data-s="fr" class="${lang === 'fr' ? 'actif' : ''}">Français</button>
        <button data-act="langue" data-s="en" class="${lang === 'en' ? 'actif' : ''}">Anglais</button>
    </div>`;
}

/** Choix d'un héros (ou du narrateur) : champ à recherche, comme partout dans l'admin (autocomplete.ts). */
function heroSelect(path: string, value: string, withNarrator: boolean): string {
    return `<input data-p="${path}" data-ac="${withNarrator ? 'who' : 'hero'}" value="${esc(value)}" placeholder="Nom ou identifiant…">`;
}

/** Choix d'une carte : champ à recherche. */
function cardField(path: string, value: string | undefined, label: string): string {
    const name = value && CARD_BY_ID[value] ? ` : ${cardName(value)}` : '';
    return `<label class="champ"><span>${esc(label)}${esc(name)}</span><input data-p="${path}" data-ac="card" value="${esc(value ?? '')}" placeholder="Nom ou identifiant…"></label>`;
}

/**
 * Liste d'identifiants (héros jouables, deck du boss) : une pastille par élément (image, nom, nombre, retrait) et un
 * champ à recherche pour en ajouter.
 *
 * @param path    chemin de la liste dans la campagne
 * @param ids     éléments (un identifiant peut revenir : il est alors compté)
 * @param kind    sorte d'éléments (suggestions et images)
 * @param empty   texte quand la liste est vide
 */
function idList(path: string, ids: string[] | undefined, kind: 'hero' | 'card', empty: string): string {
    return `${idChips(path, ids, kind, empty)}
        <input data-add="${path}" data-ac="${kind}" placeholder="Ajouter : nom ou identifiant…">`;
}

/** Pastilles d'une liste d'identifiants (image, nom, nombre, ✕ pour retirer) ; voir idList. */
function idChips(path: string, ids: string[] | undefined, kind: 'hero' | 'card', empty: string): string {
    const counts = new Map<string, number>();
    for (const id of ids ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);

    const chips = [...counts.entries()]
        .map(([id, count]) => {
            const name = kind === 'hero' ? (HERO_BY_ID[id]?.name ?? id) : cardName(id);
            const image = kind === 'hero' ? heroImage(id) : artUrl(id);
            const known = kind === 'hero' ? !!HERO_BY_ID[id] : !!CARD_BY_ID[id];
            return `<span class="pastille-id ${known ? '' : 'inconnue'}" title="${esc(id)}">
                <img src="${esc(image)}" alt="" onerror="this.style.visibility='hidden'">${esc(name)}${count > 1 ? ` <b>×${count}</b>` : ''}
                <button type="button" data-act="retirer-id" data-path="${path}" data-id="${esc(id)}" aria-label="Retirer">✕</button>
            </span>`;
        })
        .join('');

    return `<div class="liste-ids">${chips || `<span class="doux petit">${esc(empty)}</span>`}</div>`;
}

/** Vignette d'image avec ses boutons « Image » et « Retirer ». */
function imageSlot(path: string, key: string | undefined, label = 'Image', whole = false): string {
    // whole : image montrée en entier (trophée détouré), sinon recadrée en 3:2 comme une illustration
    return `<div class="image-case ${whole ? 'entiere' : ''}">
        ${key ? `<img src="${imageUrl(key)}" alt="" onerror="this.classList.add('absente')">` : '<div class="image-vide">Sans image</div>'}
        <div class="boutons">
            <button class="btn petit" data-act="image" data-path="${path}">${esc(label)}</button>
            ${key ? `<button class="btn petit fantome" data-act="sans-image" data-path="${path}">Retirer</button>` : ''}
        </div>
    </div>`;
}

function generalFields(def: CampaignDef): string {
    const factions = `<label class="champ"><span>Type (général ou peuple)</span><input data-p="faction" data-ac="faction" data-faction value="${esc(def.faction ?? GENERAL)}" placeholder="Générale ou peuple…"></label>`;

    return `<div class="formulaire">
        ${input('id', def.id, 'Identifiant', creating ? 'data-id-field' : 'disabled')}
        ${factions}
        ${bilingual('title', def.title, 'Titre', 1)}
        ${bilingual('pitch', def.pitch, 'Présentation')}
        ${bilingual('titleReward', def.titleReward, 'Titre gagné en finissant la campagne', 1)}
        ${
            // campagne à royaumes : tout héros peut la mener (pas de liste)
            isGrand(def)
                ? ''
                : `<div class="champ large"><span>Héros jouables (aucun : ${def.faction ? 'tous ceux du peuple' : 'tous'})</span>${idList('heroes', def.heroes, 'hero', 'Tous les héros')}</div>`
        }
        <div class="champ large"><label class="case"><input type="checkbox" data-p="hidden" ${def.hidden ? 'checked' : ''}> Brouillon (invisible pour les joueurs)</label></div>
        <div class="champ large"><span>Couverture</span>${imageSlot('cover', def.cover ?? `couv_hist_${def.id}`, 'Changer la couverture')}</div>
        ${structureFields(def)}
    </div>`;
}

/** Structure : étapes à la suite, avec le bouton pour passer en royaumes (rien à régler une fois en royaumes). */
function structureFields(def: CampaignDef): string {
    if (!isGrand(def)) {
        return `<div class="champ large"><span>Structure : étapes à la suite</span>
            <div class="boutons"><button class="btn petit" data-act="en-royaumes">Découper en royaumes</button></div>
            <small class="doux">Royaumes : comme Crépuscule, plusieurs sous-campagnes ouvertes en même temps (chacune avec sa carte et ses étapes), puis des étapes finales.</small></div>`;
    }

    return '';
}

/**
 * Carte : image de fond et une pastille par étape, à glisser.
 *
 * @param path       chemin de l'image dans la campagne (« map », « parts.0.map »)
 * @param key        image affichée
 * @param chapters   étapes à placer
 * @param list       chemin de ces étapes (« chapters », « parts.0.chapters »)
 * @param field      place réglée : pos, ou posTall (carte en hauteur)
 * @param buttons    boutons pour changer l'image
 * @param phone      carte paysage vue sur un téléphone tenu droit : seule une bande au centre est visible
 */
function mapPanel(
    path: string,
    key: string | undefined,
    chapters: ChapterDef[],
    list: string,
    field: 'pos' | 'posTall' = 'pos',
    buttons = true,
    phone = false,
): string {
    const pins = chapters
        .map((c, n) => {
            const placed = c[field] ?? (field === 'posTall' ? c.pos : undefined);
            const pos = placed ?? { x: 0.1 + (0.8 * n) / Math.max(1, chapters.length - 1), y: 0.5 };
            return `<button class="pastille ${placed ? '' : 'non-placee'}" data-pin="${list}.${n}" data-field="${field}" style="left:${pos.x * 100}%;top:${pos.y * 100}%" title="${esc(c.title.fr)}">${n + 1}</button>`;
        })
        .join('');
    const current = getAt(path) as string | undefined;

    const tall = field === 'posTall' && !phone && !!key;

    return `<div class="carte-campagne ${key ? '' : 'sans-image'} ${tall ? 'en-hauteur' : ''}">
        ${key ? `<img src="${imageUrl(key)}" alt="">` : '<div class="image-vide">Pas encore de carte : envoie une image</div>'}
        ${phone && key ? '<div class="bande-telephone"></div>' : ''}
        ${pins}
    </div>
    ${
        buttons
            ? `<div class="boutons">
        <button class="btn petit" data-act="image" data-path="${path}">${current ? "Changer l'image" : path === 'mapTall' ? 'Envoyer une image en hauteur' : 'Envoyer une image'}</button>
        ${current ? `<button class="btn petit fantome" data-act="sans-image" data-path="${path}">Retirer la carte</button>` : ''}
    </div>`
            : ''
    }`;
}

// ---------- voix du conteur ----------

/** Enregistrements du conteur par langue (art/narration/liste.json), chargés à la première page qui en montre. */
let voiceKeys: Record<'fr' | 'en', Set<string>> | null = null;
let voiceLoading = false;

/** Charge la liste des enregistrements, puis redessine pour afficher les boutons d'écoute. */
function loadVoiceKeys(): void {
    if (voiceLoading) return;
    voiceLoading = true;
    fetch('art/narration/liste.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then((list: Partial<Record<'fr' | 'en', string[]>>) => {
            voiceKeys = { fr: new Set(list.fr ?? []), en: new Set(list.en ?? []) };
            if (draft) draw();
        });
}

/** Enregistrements d'un texte dans la langue affichée ([] : pas encore de voix pour ce texte exact). */
function voiceOf(text: string): string[] {
    return voiceKeys && text.trim() ? recordingsOf(text, voiceKeys[lang]) : [];
}

/** Case « Sans voix » d'un paragraphe du chroniqueur (le conteur ne le lit pas ; un son envoyé joue quand même). */
function voiceTools(p: string, line: LineDef): string {
    if ((line.who || NARRATOR) !== NARRATOR) return '';

    return `<label class="case voix-conteur" title="Le conteur ne lit pas ce paragraphe"><input type="checkbox" data-p="${p}.mute" ${line.mute ? 'checked' : ''}> Sans voix du conteur</label>`;
}

/** Clé du son d'un texte dans `voices` : langue affichée et empreinte du texte exact. */
const soundKey = (text: string) => `${lang}:${narrationKey(text)}`;

/** Paragraphe (`….text.fr`) marqué « sans voix » ? */
function mutedAt(path: string): boolean {
    const m = /^(.*)\.text\.(fr|en)$/.exec(path);
    return !!(m && (getAt(m[1]) as LineDef | undefined)?.mute);
}

/** Barre son sous un texte : écouter, envoyer ou retirer un son ; `path` : chemin du texte dans la langue affichée. */
function soundBar(path: string): string {
    return `<div class="son-texte" data-son="${path}">${soundState(path)}</div>`;
}

/**
 * Contenu de la barre son : le son envoyé pour ce texte exact, sinon la voix du conteur (si le texte est enregistré tel
 * qu'écrit), sinon rien. Un texte modifié perd son son : il faut en renvoyer un.
 */
function soundState(path: string): string {
    if (!voiceKeys) loadVoiceKeys();
    const text = String(getAt(path) ?? '');
    if (!text.trim()) return '';

    const file = draft?.voices?.[soundKey(text)];
    const narrator = !file && !mutedAt(path) ? voiceOf(text) : [];
    const urls = file ? [`art/custom/voix/${file}`] : narrator.map((k) => `art/narration/${lang}/${k}.mp3`);
    const listenButton = urls.length
        ? `<button type="button" class="btn petit fantome" data-act="ecouter" data-src="${esc(urls.join('|'))}">▶ Écouter</button>`
        : '';
    const state = file ? 'Son envoyé' : narrator.length ? 'Voix du conteur' : mutedAt(path) ? 'Muet' : 'Pas de son';
    const manage = file
        ? `<button type="button" class="btn petit fantome" data-act="son" data-path="${path}">Remplacer</button>
           <button type="button" class="btn petit fantome" data-act="sans-son" data-path="${path}">Retirer le son</button>`
        : `<button type="button" class="btn petit fantome" data-act="son" data-path="${path}">Ajouter un son</button>`;

    return `${listenButton}<span class="doux petit">${state}</span>${manage}`;
}

/** Lecture en cours dans l'admin (un seul passage à la fois). */
let listening: { audio: HTMLAudioElement; button: HTMLButtonElement } | null = null;

/** Arrête l'écoute en cours. */
function stopListening(): void {
    if (!listening) return;
    listening.audio.onended = null;
    listening.audio.pause();
    listening.button.textContent = '▶ Écouter';
    listening = null;
}

/** Joue (ou arrête) la voix d'un passage : ses enregistrements à la suite. */
function listen(button: HTMLButtonElement): void {
    const again = listening?.button === button;
    stopListening();
    if (again) return;

    const queue = (button.dataset.src ?? '').split('|').filter(Boolean);
    const next = () => {
        const url = queue.shift();
        if (!url) return stopListening();
        const audio = new Audio(url);
        listening = { audio, button };
        audio.onended = next;
        void audio.play().catch(stopListening);
    };
    button.textContent = '■ Arrêter';
    next();
}

/** Liste de répliques ou de paragraphes, chacun avec son personnage, son texte et son image. */
function linesEditor(path: string, lines: LineDef[], addLabel: string, titles = false): string {
    const items = lines
        .map((line, n) => {
            const p = `${path}.${n}`;
            return `<div class="replique">
                <div class="replique-tete">
                    ${heroSelect(`${p}.who`, line.who, true)}
                    ${voiceTools(p, line)}
                    <span class="outils">
                        <button class="btn petit fantome" data-act="monter" data-path="${path}" data-n="${n}" title="Monter">↑</button>
                        <button class="btn petit fantome" data-act="descendre" data-path="${path}" data-n="${n}" title="Descendre">↓</button>
                        <button class="btn petit fantome" data-act="supprimer" data-path="${path}" data-n="${n}" title="Retirer">✕</button>
                    </span>
                </div>
                ${titles || line.title ? bilingual(`${p}.title`, line.title, 'Titre de la page', 1) : ''}
                <div class="replique-corps">
                    ${bilingual(`${p}.text`, line.text, '', 2, true)}
                    ${imageSlot(`${p}.img`, line.img)}
                </div>
            </div>`;
        })
        .join('');

    return `${items}<button class="btn petit" data-act="ajouter-ligne" data-path="${path}">+ ${esc(addLabel)}</button>`;
}

/** Une étape, en onglets. `p` : son chemin (« chapters.2 », « parts.0.chapters.1 », « finale.0 »). */
function chapterPanel(c: ChapterDef, p: string): string {
    const { list: parent, n } = stepPlace(p);
    const grand = isGrand(draft!);
    const boss = HERO_BY_ID[c.foe];
    const deckInfo = deckSummary(c);

    const tabs = `<div class="segment ce-onglets">${STEP_TABS.map(
        (t) =>
            `<button data-act="onglet" data-s="${t.id}" class="${t.id === stepTab ? 'actif' : ''}">${t.label}</button>`,
    ).join('')}</div>`;

    const parts: Record<StepTab, () => string> = {
        etape: () => `<div class="formulaire">
            ${bilingual(`${p}.title`, c.title, 'Titre', 1)}
            ${bilingual(`${p}.pitch`, c.pitch, 'Enjeu (une phrase)')}
            ${bilingual(`${p}.tale`, c.tale, "Récit de l'étape", 3, true)}
            <div class="champ large"><span>Illustration de l'étape</span>${imageSlot(`${p}.img`, c.img)}</div>
        </div>`,
        boss: () => `<div class="formulaire trois">
            <label class="champ"><span>Héros adverse</span>${heroSelect(`${p}.foe`, c.foe, false)}</label>
            ${input(`${p}.heart`, c.heart, `Cœur du boss (vide : ${CONFIG.HEART})`, 'type="number" min="1" max="99" data-num')}
            ${input(`${p}.mana`, c.mana, 'Lueur max en plus', 'type="number" min="-5" max="10" data-num')}
            <div class="champ large"><span class="doux petit">Le joueur, pour cette étape (malus ou bonus ; vide : normal)</span></div>
            ${input(`${p}.playerHeart`, c.playerHeart, `Cœur du joueur (vide : ${CONFIG.HEART})`, 'type="number" min="1" max="99" data-num')}
            ${input(`${p}.playerMana`, c.playerMana, 'Lueur max du joueur en plus (négatif : malus)', 'type="number" min="-5" max="10" data-num')}
            <div class="champ large"><span>${
                // l'illustration du combat : en tête des répliques du combat dans le livre (toutes les campagnes)
                grand
                    ? 'Illustration du combat (répliques dans le livre ; vide : celle du récit d’avant)'
                    : 'Illustration du combat (en tête des répliques dans le livre ; vide : pas d’image)'
            }</span>${imageSlot(`${p}.battleImg`, c.battleImg)}</div>
            ${bilingual(`${p}.note`, c.note, 'Note de difficulté (fiche du boss, après le Cœur et la Lueur ; ex. « deck d’élite »)', 1)}
            <div class="champ large"><span>Deck du boss (${list!.deckSize} cartes ; vide : deck habituel de ${esc(boss?.name ?? '?')})</span>
                ${c.deck?.length ? `${deckCards(c.deck, `${p}.deck`)}<input data-add="${p}.deck" data-ac="card" placeholder="Ajouter une carte : nom ou identifiant…">` : deckCards(foeDeck(c.foe, c.heart !== undefined))}
                <small class="deck-info">${deckInfo}</small>
                <div class="boutons">
                    <button class="btn petit" data-act="deck-habituel" data-path="${p}">Partir du deck habituel</button>
                    ${c.deck?.length ? `<button class="btn petit fantome" data-act="deck-vide" data-path="${p}">Reprendre le deck habituel</button>` : ''}
                </div>
            </div>
        </div>`,
        avant: () => `${linesEditor(`${p}.before`, c.before, grand ? 'Ajouter un paragraphe' : 'Ajouter une réplique')}
            ${tauntFields(c, p)}`,
        fin: () => `${endDuel(c, p, true)}${endDuel(c, p, false)}
            <h3 class="sous-titre">Récit après la victoire</h3>
            ${linesEditor(`${p}.after`, c.after, 'Ajouter un paragraphe')}`,
        recompense: () => `<div class="formulaire trois">
            ${input(`${p}.reward.gems`, c.reward.gems, 'Gemmes', 'type="number" min="0" data-num')}
            ${cardField(`${p}.reward.card`, c.reward.card, 'Carte offerte')}
            ${input(`${p}.reward.packs`, c.reward.packs, 'Paquets', 'type="number" min="0" max="10" data-num')}
            <div class="champ"><span>Sorte de paquets, titre</span><div class="cases">
                <label class="case"><input type="checkbox" data-p="${p}.reward.mystery" ${c.reward.mystery ? 'checked' : ''}> Mystère (sinon ceux du peuple ${grand ? 'du royaume' : 'de la campagne'})</label>
                <label class="case"><input type="checkbox" data-p="${p}.reward.title" ${c.reward.title ? 'checked' : ''}> Titre de la campagne</label>
            </div></div>
            <div class="champ"><span>Trophée (image montrée à la victoire)</span>${imageSlot(`${p}.trophy`, c.trophy, 'Trophée', true)}</div>
            ${rewardHeroes(c, p)}
        </div>`,
    };
    const body = `${tabs}<div class="ce-onglet">${parts[stepTab]()}</div>`;

    const actions = `<span class="outils">
        <button class="btn petit fantome" data-act="monter" data-path="${parent}" data-n="${n}">↑</button>
        <button class="btn petit fantome" data-act="descendre" data-path="${parent}" data-n="${n}">↓</button>
        <button class="btn petit danger" data-act="supprimer" data-path="${parent}" data-n="${n}">Retirer l'étape</button>
    </span>`;

    return panel(`${stepLabel(p)} — ${c.title.fr || 'sans titre'}`, body, {
        help: `Boss : ${esc(boss?.name ?? '?')}${c.heart ? ` · Cœur ${c.heart}` : ''}${c.mana ? ` · Lueur +${c.mana}` : ''} · identifiant ${esc(c.id)}`,
        actions,
        className: 'etape',
    });
}

/** Peuples que le joueur peut mener dans cette campagne (héros jouables, peuple imposé, sinon tous). */
function playablePeoples(def: CampaignDef): (typeof ALL_FACTION_IDS)[number][] {
    if (isGrand(def)) return [...ALL_FACTION_IDS];
    if (def.heroes?.length) return ALL_FACTION_IDS.filter((f) => def.heroes!.some((h) => HERO_BY_ID[h]?.faction === f));
    return def.faction ? [def.faction] : [...ALL_FACTION_IDS];
}

/** Peuple dont la réponse est affichée dans l'aperçu du duel (gardé d'une étape à l'autre). */
let duelPeople: Faction | null = null;

/** Texte écrit (dans au moins une langue) ? */
const written = (t: Txt | undefined): boolean => !!(t && (t.fr || t.en));

/** Bulle de l'aperçu du duel : portrait, nom, puis le champ ; `side` : boss à gauche, joueur à droite. */
function duelBubble(side: 'boss' | 'joueur', portrait: string, name: string, field: string): string {
    return `<div class="duel-bulle ${side}">
        <img src="${esc(portrait)}" alt="" onerror="this.style.visibility='hidden'">
        <div><b>${esc(name)}</b>${field}</div>
    </div>`;
}

/** Peuple dont on édite la réponse (choisi par les emblèmes, gardé d'une étape et d'un duel à l'autre). */
function duelPeopleOf(): Faction {
    const peoples = playablePeoples(draft!);
    return duelPeople && peoples.includes(duelPeople) ? duelPeople : peoples[0];
}

/**
 * Zone de texte d'une réplique dans la langue éditée, avec son son.
 *
 * @param placeholder  pour une réponse par peuple : ce qui se passe quand elle reste vide (la case vidée est alors
 *                     retirée de la table, voir pruneTxt) ; absent : réplique ordinaire
 */
function duelArea(path: string, value: Txt | undefined, placeholder?: string): string {
    const ph = placeholder ?? (lang === 'fr' ? 'Texte en français' : 'Texte en anglais');
    return `<textarea data-p="${path}.${lang}" ${placeholder ? 'data-txt' : ''} rows="2" placeholder="${esc(ph)}">${esc(value?.[lang] ?? '')}</textarea>
        ${soundBar(`${path}.${lang}`)}`;
}

/**
 * Réponse du héros du joueur, écrite peuple par peuple : les emblèmes (un repère sur ceux déjà écrits), puis la bulle
 * du peuple choisi.
 *
 * @param table        réponses déjà écrites, par peuple
 * @param path         chemin de la table (« parts.0.chapters.1.taunt.replies »…)
 * @param label        nom de la réplique dans la bulle (« réponse », « après la victoire »…)
 * @param placeholder  ce qui se passe quand la case reste vide
 */
function peopleReply(
    table: Partial<Record<Faction, Txt>> | undefined,
    path: string,
    label: string,
    placeholder: string,
): string {
    const peoples = playablePeoples(draft!);
    const people = duelPeopleOf();
    const hero = PLAYABLE_HEROES_OF(people)[0];
    const chips = peoples
        .map((f) => {
            const done = written(table?.[f]);
            return `<button type="button" class="duel-peuple ${f === people ? 'actif' : ''} ${done ? 'ecrite' : ''}"
                data-act="duel-peuple" data-s="${f}" title="${esc(FACTION[f].name)}${done ? ' : réponse écrite' : ' : pas encore écrite'}">
                <img src="${emblem(f)}" alt="">
            </button>`;
        })
        .join('');
    const count = peoples.filter((f) => written(table?.[f])).length;

    return `<div class="duel-peuples">
            <span class="doux petit">Le héros du joueur répond selon son peuple · ${count}/${peoples.length} écrites</span>
            <div>${chips}</div>
        </div>
        ${duelBubble('joueur', heroImage(hero?.id ?? ''), `${FACTION[people].name} (${hero?.name ?? ''}) · ${label}`, duelArea(`${path}.${people}`, table?.[people], placeholder))}`;
}

/**
 * Duel d'ouverture (toutes les campagnes), en aperçu de dialogue : pique du boss, réponse du héros du joueur (selon son
 * peuple ; vide, il ne répond pas), riposte.
 */
function tauntFields(c: ChapterDef, p: string): string {
    const boss = HERO_BY_ID[c.foe];

    return `<h3 class="sous-titre">Duel d'ouverture</h3>
        <div class="duel">
            ${duelBubble('boss', heroImage(c.foe), `${boss?.name ?? c.foe} · pique`, duelArea(`${p}.taunt.open`, c.taunt?.open))}
            ${peopleReply(c.taunt?.replies, `${p}.taunt.replies`, 'réponse', 'Vide : le héros ne répond pas')}
            ${duelBubble('boss', heroImage(c.foe), `${boss?.name ?? c.foe} · riposte`, duelArea(`${p}.taunt.back`, c.taunt?.back))}
        </div>`;
}

/**
 * Duel de fin (toutes les campagnes) : le dernier mot du boss, puis la réponse du héros du joueur selon son peuple
 * (vide : une réplique au hasard de son peuple, src/game/victory-replies.ts).
 *
 * @param won  duel de victoire (sinon de défaite)
 */
function endDuel(c: ChapterDef, p: string, won: boolean): string {
    const line = won ? c.win : c.lose;
    const key = won ? 'win' : 'lose';
    const who = line.who || c.foe;
    const name = HERO_BY_ID[who]?.name ?? who;

    return `<h3 class="sous-titre">${won ? 'Duel de victoire (le joueur gagne)' : 'Duel de défaite (le joueur perd)'}</h3>
        <div class="duel">
            ${duelBubble('boss', heroImage(who), `${name} · dernier mot`, duelArea(`${p}.${key}.text`, line.text))}
            ${peopleReply(
                won ? c.winReplies : c.loseReplies,
                `${p}.${won ? 'winReplies' : 'loseReplies'}`,
                won ? 'après sa victoire' : 'après sa défaite',
                `Vide : une réplique de ${won ? 'victoire' : 'défaite'} du peuple, au hasard`,
            )}
        </div>`;
}

/**
 * Cartes d'un deck en tuiles d'illustration (comme la page Cartes), triées par coût, avec leur nombre d'exemplaires.
 * `path` : deck modifiable (✕ retire un exemplaire) ; absent : deck habituel, en lecture seule.
 */
function deckCards(ids: string[], path?: string): string {
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    const cost = (id: string) => CARD_BY_ID[id]?.cost ?? 99;

    const tiles = [...counts.entries()]
        .sort(([a], [b]) => cost(a) - cost(b) || cardName(a).localeCompare(cardName(b)))
        .map(([id, count]) => {
            const card = CARD_BY_ID[id];
            const remove = path
                ? `<button type="button" class="deck-retirer" data-act="retirer-id" data-path="${path}" data-id="${esc(id)}" title="Retirer un exemplaire">✕</button>`
                : '';
            return `<div class="tuile-carte rar-${card ? rarityOf(id) : 'commune'} ${card ? '' : 'inconnue'}" title="${esc(id)}">
                <img loading="lazy" alt="" src="${esc(artUrl(id))}" onerror="this.style.visibility='hidden'">
                ${card ? `<span class="tc-cout">${card.cost}</span>` : ''}
                ${count > 1 ? `<span class="deck-nombre">×${count}</span>` : ''}
                <span class="tc-nom">${esc(card ? cardName(id) : `${id} (inconnue)`)}</span>
                ${card?.kind === 'creature' ? `<span class="tc-stats">${card.atk} / ${card.hp}</span>` : ''}
                ${remove}
            </div>`;
        })
        .join('');

    return `<div class="grille-cartes deck-cartes">${tiles || '<span class="doux petit">Aucune carte</span>'}</div>`;
}

/** Résumé du deck du boss : nombre de cartes et cartes inconnues. */
function deckSummary(c: ChapterDef): string {
    const deck = c.deck ?? [];
    if (!deck.length) return `Deck habituel (${foeDeck(c.foe, c.heart !== undefined).length} cartes).`;
    const unknown = deck.filter((id) => !CARD_BY_ID[id]);
    const size =
        deck.length === list!.deckSize
            ? `<span class="ok">${deck.length} cartes</span>`
            : `<span class="ko">${deck.length} / ${list!.deckSize} cartes</span>`;
    return `${size}${unknown.length ? ` · <span class="ko">inconnues : ${esc(unknown.join(', '))}</span>` : ''}`;
}

// ---------- lecture et écriture par chemin ----------

function getAt(path: string): any {
    return path.split('.').reduce<any>((value, key) => value?.[key], draft);
}

function setAt(path: string, value: unknown): void {
    const keys = path.split('.');
    const last = keys.pop()!;
    const parent = keys.reduce<any>((obj, key) => (obj[key] ??= {}), draft);
    if (value === undefined) delete parent[last];
    else parent[last] = value;
}

/** Valeur d'un champ, selon sa sorte (nombre, liste, case à cocher, peuple). */
function fieldValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): unknown {
    if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.checked || undefined;
    if (el.hasAttribute('data-num')) return el.value === '' ? undefined : Number(el.value);
    if (el.hasAttribute('data-faction')) return el.value === GENERAL || !el.value ? null : el.value;
    return el.value;
}

/**
 * Retire un texte vidé dans les deux langues (« ….replies.orcs.fr » → plus d'entrée « orcs »), puis la table si elle
 * est vide : la campagne enregistrée ne garde que ce qui est écrit.
 */
function pruneTxt(path: string): void {
    const keys = path.split('.');
    keys.pop();
    const txtKey = keys.pop()!;
    const table = getAt(keys.join('.')) as Record<string, Txt> | undefined;
    if (!table || written(table[txtKey])) return;
    delete table[txtKey];
    if (!Object.keys(table).length) setAt(keys.join('.'), undefined);
}

function markDirty(): void {
    dirty = true;
    $('#non-enregistre')?.removeAttribute('hidden');
}

// ---------- évènements ----------

function bindEditor(): void {
    // la racine est recréée à chaque dessin : ses écouteurs partent avec elle
    const root = $('#ce-racine');

    root.addEventListener('input', onField);
    root.addEventListener('change', onField);
    root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((button) =>
        button.addEventListener('click', () => onAction(button)),
    );
    root.querySelectorAll<HTMLInputElement>('input[data-ac]').forEach((field) =>
        autocomplete(field, SOURCES[field.dataset.ac!]),
    );
    bindPins();
}

/** Suggestions des champs à recherche, par sorte (calculées une fois). */
const SOURCES: Record<string, () => Suggestion[]> = {
    card: once(() => cardSuggestions(true)),
    hero: once(() => heroSuggestions()),
    who: once(() => heroSuggestions(true)),
    faction: once(factionSuggestions),
};

function once<T>(make: () => T): () => T {
    let value: T | undefined;
    return () => (value ??= make());
}

/** Identifiant connu pour cette sorte de champ ? */
function known(kind: string | undefined, id: string): boolean {
    if (kind === 'card') return !!CARD_BY_ID[id];
    if (kind === 'hero') return !!HERO_BY_ID[id];
    if (kind === 'who') return id === NARRATOR || !!HERO_BY_ID[id];
    if (kind === 'faction') return id === GENERAL || (ALL_FACTION_IDS as readonly string[]).includes(id);
    return true;
}

/** Ajout à une liste d'identifiants (héros jouables, deck) dès qu'un identifiant connu est choisi. */
function onAdd(el: HTMLInputElement): void {
    const id = el.value.trim();
    if (!known(el.dataset.ac, id)) return;

    const path = el.dataset.add!;
    const items = ((getAt(path) as string[] | undefined) ?? []).slice();
    if (el.dataset.ac === 'hero' && items.includes(id)) return;
    items.push(id);
    setAt(path, items);
    markDirty();
    draw();
    $<HTMLInputElement>(`input[data-add="${path}"]`)?.focus();
}

function onField(event: Event): void {
    const el = event.target as HTMLInputElement;
    // liste d'identifiants : on ajoute ce qui est choisi dans les suggestions (évènement envoyé par autocomplete.ts)
    if (el.dataset?.add !== undefined) {
        // liste déroulante (héros débloqués) : l'élément choisi s'ajoute tout de suite
        if ((event.type === 'input' && !event.isTrusted) || (event.type === 'change' && el.tagName === 'SELECT'))
            onAdd(el);
        return;
    }
    const path = el.dataset?.p;
    if (!path || !draft) return;

    let value = fieldValue(el);
    if (path === 'id')
        value = String(value)
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_');
    setAt(path, value);
    if (el.hasAttribute('data-txt')) pruneTxt(path);
    markDirty();
    refreshVoice(path);

    // champs dont dépend l'affichage d'autres morceaux : on redessine dès qu'un choix valable est fait
    const chosen = el.dataset.ac && known(el.dataset.ac, el.value.trim()) && el.dataset.ac !== 'who';
    const picked = chosen && ((event.type === 'input' && !event.isTrusted) || event.type === 'change');
    // réponse d'un peuple écrite ou effacée : repères et compteur du duel à jour en quittant le champ
    const replyDone = event.type === 'change' && el.hasAttribute('data-txt');
    if ((event.type === 'change' && /\.heart$/.test(path)) || picked || replyDone) draw();
}

/** Texte ou case « Sans voix » modifié : sa barre son suit (sans tout redessiner). */
function refreshVoice(path: string): void {
    const target = path.endsWith('.mute') ? `${path.slice(0, -'.mute'.length)}.text.${lang}` : path;
    const slot = document.querySelector<HTMLElement>(`[data-son="${target}"]`);
    if (!slot) return;
    if (listening && slot.contains(listening.button)) stopListening();
    slot.innerHTML = soundState(target);
    slot.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((button) =>
        button.addEventListener('click', () => onAction(button)),
    );
}

async function onAction(button: HTMLButtonElement): Promise<void> {
    const def = draft!;
    const path = button.dataset.path ?? '';
    const n = Number(button.dataset.n);

    switch (button.dataset.act) {
        case 'enregistrer':
            await busy(button, save);
            return;
        case 'retirer':
            await busy(button, remove);
            return;
        case 'image':
            await pickImage(path);
            return;
        case 'sans-image':
            if (path === 'cover') return toast('La couverture se remplace, elle ne se retire pas.', 'erreur');
            setAt(path, undefined);
            break;
        case 'ajouter-etape': {
            const items = getAt(path) as ChapterDef[] | undefined;
            if (!items) setAt(path, []);
            const target = getAt(path) as ChapterDef[];
            target.push(newChapter(def));
            section = `etape:${path}.${target.length - 1}`;
            stepTab = 'etape';
            break;
        }
        case 'ajouter-royaume': {
            const part = newPart(def);
            def.parts!.push(part);
            part.chapters.push(newChapter(def));
            section = `royaume:${def.parts!.length - 1}`;
            break;
        }
        case 'en-royaumes':
            if (
                !confirm(
                    'Découper en royaumes ? Les étapes actuelles forment le premier royaume ; tu pourras en ajouter d’autres et des étapes finales.',
                )
            )
                return;
            def.parts = [{ ...newPart(def), faction: def.faction, chapters: def.chapters }];
            def.chapters = [];
            def.finale = [];
            def.reveal = [];
            delete def.map;
            section = 'royaume:0';
            break;
        case 'ajouter-ligne':
            // la liste peut ne pas exister encore (fin du royaume, réveil et indice)
            if (!getAt(path)) setAt(path, []);
            (getAt(path) as LineDef[]).push(blankLine());
            break;
        case 'monter':
        case 'descendre': {
            const items = getAt(path) as unknown[];
            const to = button.dataset.act === 'monter' ? n - 1 : n + 1;
            if (to < 0 || to >= items.length) return;
            [items[n], items[to]] = [items[to], items[n]];
            // la partie affichée suit l'étape ou le royaume déplacé
            if (isStepList(path)) section = `etape:${path}.${to}`;
            if (path === 'parts') section = `royaume:${to}`;
            break;
        }
        case 'supprimer': {
            const items = getAt(path) as unknown[];
            if (!confirmRemove(path, items.length)) return;
            items.splice(n, 1);
            if (isStepList(path)) section = n > 0 ? `etape:${path}.${n - 1}` : 'general';
            if (path === 'parts') section = 'general';
            break;
        }
        case 'section':
            section = button.dataset.s!;
            draw();
            window.scrollTo(0, 0);
            return;
        case 'ecouter':
            listen(button);
            return;
        case 'son':
            await pickSound(path);
            return;
        case 'sans-son':
            delete def.voices?.[soundKey(String(getAt(path) ?? ''))];
            markDirty();
            refreshVoice(path);
            return;
        case 'duel-peuple':
            duelPeople = button.dataset.s as Faction;
            draw();
            return;
        case 'langue':
            lang = button.dataset.s as 'fr' | 'en';
            draw();
            return;
        case 'onglet':
            stepTab = button.dataset.s as StepTab;
            draw();
            return;
        case 'retirer-id': {
            const items = ((getAt(path) as string[] | undefined) ?? []).slice();
            const at = items.lastIndexOf(button.dataset.id!);
            if (at >= 0) items.splice(at, 1);
            setAt(path, items.length ? items : undefined);
            break;
        }
        case 'deck-vide':
            delete (getAt(path) as ChapterDef).deck;
            break;
        case 'deck-habituel': {
            const c = getAt(path) as ChapterDef;
            c.deck = foeDeck(c.foe, c.heart !== undefined).slice();
            break;
        }
        default:
            return;
    }

    markDirty();
    draw();
}

/** Liste d'étapes (« chapters », « parts.1.chapters », « finale ») ? */
const isStepList = (path: string): boolean => /^(chapters|finale|parts\.\d+\.chapters)$/.test(path);

/** Demande confirmation avant de retirer une étape ou un royaume ; refuse de vider ce qui doit rester. */
function confirmRemove(path: string, count: number): boolean {
    if (path === 'chapters' && count <= 1) {
        toast('Une campagne garde au moins une étape.', 'erreur');
        return false;
    }
    if (/^parts\.\d+\.chapters$/.test(path) && count <= 1) {
        toast('Un royaume garde au moins une étape (retire plutôt le royaume).', 'erreur');
        return false;
    }
    if (path === 'parts' && count <= 1) {
        toast('Une campagne à royaumes en garde au moins un.', 'erreur');
        return false;
    }
    if (path === 'parts') return confirm('Retirer ce royaume et toutes ses étapes ?');
    if (isStepList(path)) return confirm('Retirer cette étape ? Les joueurs qui l’ont gagnée gardent leur récompense.');
    return true;
}

// ---------- enregistrement ----------

async function save(): Promise<void> {
    const def = draft!;
    if (!isSlug(def.id)) {
        toast('Identifiant : lettres minuscules, chiffres et « _ » seulement.', 'erreur');
        return;
    }

    try {
        pruneVoices(def);
        list = await api<CampaignList>('campaign', { campaign: def, isNew: creating });
    } catch (error) {
        toast((error as Error).message, 'erreur');
        return;
    }

    const wasNew = creating;
    creating = false;
    dirty = false;
    draft = structuredClone(list.custom[def.id]);
    toast(`Campagne enregistrée : ${versionOf(def.id)}`);
    if (wasNew) location.hash = `edition/${encodeURIComponent(def.id)}`;
    else draw();
}

async function remove(): Promise<void> {
    const def = draft!;
    const fromCode = list!.code.some((c) => c.id === def.id);
    const question = fromCode
        ? 'Revenir à la campagne du code ? Tes retouches et les images envoyées seront effacées.'
        : 'Supprimer cette campagne ? Ses images seront effacées.';
    if (!confirm(question)) return;

    list = await api<CampaignList>('campaign-remove', { id: def.id });
    dirty = false;
    toast(fromCode ? 'Campagne du code rétablie.' : 'Campagne supprimée.');
    if (fromCode) {
        draft = structuredClone(currentDef(def.id)!);
        draw();
    } else location.hash = 'editeur';
}

// ---------- images ----------

/** Nom d'image pour un emplacement : couverture et carte ont un nom fixe, les autres un nom tiré au hasard. */
function keyFor(path: string): string {
    const id = draft!.id;
    if (path === 'cover') return `couv_hist_${id}`;
    if (path === 'map') return `carte_hist_${id}`;
    if (path === 'mapTall') return `carte_hist_${id}_h`;
    if (/^parts\.\d+\.map$/.test(path)) return `hist_${id}_carte_${Math.random().toString(36).slice(2, 6)}`;
    return `hist_${id}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Choisit une image, la réduit (1600 px de large au plus), l'envoie et la pose à son emplacement. */
async function pickImage(path: string): Promise<void> {
    if (creating) {
        toast('Enregistre d’abord la campagne, puis ajoute ses images.', 'erreur');
        return;
    }

    const file = await chooseFile();
    if (!file) return;

    const key = keyFor(path);
    const image = await shrinkImage(file, 1600);
    const result = await api<CampaignList>('campaign-art', { id: draft!.id, key, image });
    list = result;

    // l'image est rangée ; la campagne ouverte garde ses modifications en cours
    draft!.art = { ...(result.custom[draft!.id]?.art ?? {}) };
    if (path === 'cover' && draft!.cover) draft!.cover = key;
    if (path !== 'cover') setAt(path, key);
    markDirty();
    draw();
    toast(path === 'cover' ? 'Couverture envoyée.' : 'Image envoyée : enregistre la campagne pour la garder.');
}

/** Envoie le son d'un texte (mp3 ou ogg) et le rattache à ce texte exact, dans la langue affichée. */
async function pickSound(path: string): Promise<void> {
    if (creating) {
        toast('Enregistre d’abord la campagne, puis ajoute ses sons.', 'erreur');
        return;
    }
    const text = String(getAt(path) ?? '');
    if (!text.trim()) return toast('Écris d’abord le texte : le son se rattache à lui.', 'erreur');

    const file = await chooseFile('audio/mpeg,audio/ogg,.mp3,.ogg');
    if (!file) return;
    const sound = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Son illisible.'));
        reader.readAsDataURL(file);
    });
    const result = await api<{ file: string }>('campaign-sound', { id: draft!.id, sound });

    draft!.voices = { ...(draft!.voices ?? {}), [soundKey(text)]: result.file };
    markDirty();
    refreshVoice(path);
    toast('Son envoyé : enregistre la campagne pour le garder.');
}

/** Sons dont le texte n'existe plus (texte modifié ou retiré) : on ne les garde pas. */
function pruneVoices(def: CampaignDef): void {
    if (!def.voices) return;
    const keys = new Set<string>();
    const walk = (value: unknown): void => {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') {
            const t = value as Partial<Txt>;
            if (typeof t.fr === 'string') keys.add(`fr:${narrationKey(t.fr)}`);
            if (typeof t.en === 'string') keys.add(`en:${narrationKey(t.en)}`);
            Object.entries(value).forEach(([k, v]) => k !== 'voices' && walk(v));
        }
    };
    walk(def);
    def.voices = Object.fromEntries(Object.entries(def.voices).filter(([key]) => keys.has(key)));
    if (!Object.keys(def.voices).length) delete def.voices;
}

function chooseFile(accept = 'image/png,image/jpeg,image/webp'): Promise<File | null> {
    return new Promise((resolve) => {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = accept;
        picker.addEventListener('change', () => resolve(picker.files?.[0] ?? null));
        picker.click();
    });
}

/** Image en WebP, réduite à `maxWidth` si besoin (proportions gardées). */
async function shrinkImage(file: File, maxWidth: number): Promise<string> {
    const url = URL.createObjectURL(file);
    try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Image illisible.'));
            img.src = url;
        });
        const scale = Math.min(1, maxWidth / image.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        const context = canvas.getContext('2d')!;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.88);
    } finally {
        URL.revokeObjectURL(url);
    }
}

// ---------- carte : pastilles à glisser ----------

function bindPins(): void {
    view()
        .querySelectorAll<HTMLElement>('.carte-campagne')
        .forEach((map) => {
            bindMapPins(map);
            bindPhoneBand(map);
        });
}

/** Proportions d'un téléphone tenu droit (largeur / hauteur de l'écran du jeu). */
const PHONE_RATIO = 1080 / 2100;

/**
 * Bande claire d'une carte paysage vue sur un téléphone tenu droit : le jeu recadre l'image pour couvrir l'écran, seule
 * une bande au centre reste visible (sa largeur dépend des proportions de l'image).
 */
function bindPhoneBand(map: HTMLElement): void {
    const band = map.querySelector<HTMLElement>('.bande-telephone');
    const img = map.querySelector<HTMLImageElement>('img');
    if (!band || !img) return;

    const fit = () => {
        if (!img.naturalWidth) return;
        const share = Math.min(1, PHONE_RATIO / (img.naturalWidth / img.naturalHeight));
        band.style.width = `${share * 100}%`;
    };
    if (img.complete) fit();
    else img.addEventListener('load', fit, { once: true });
}

/** Pastilles d'une carte : on les glisse pour placer les étapes. */
function bindMapPins(map: HTMLElement): void {
    map.querySelectorAll<HTMLElement>('[data-pin]').forEach((pin) => {
        pin.addEventListener('pointerdown', (down) => {
            down.preventDefault();
            pin.setPointerCapture(down.pointerId);
            const chapter = getAt(pin.dataset.pin!) as ChapterDef;
            const field = (pin.dataset.field ?? 'pos') as 'pos' | 'posTall';

            const move = (event: PointerEvent) => {
                const box = map.getBoundingClientRect();
                const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
                const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
                pin.style.left = `${x * 100}%`;
                pin.style.top = `${y * 100}%`;
                pin.classList.remove('non-placee');
                chapter[field] = { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 };
                markDirty();
            };
            const up = () => {
                pin.removeEventListener('pointermove', move);
                pin.removeEventListener('pointerup', up);
            };
            pin.addEventListener('pointermove', move);
            pin.addEventListener('pointerup', up);
        });
    });
}

/** L'éditeur a-t-il des modifications non enregistrées ? (pour prévenir avant de quitter la page) */
export const campaignDirty = (): boolean => dirty;
