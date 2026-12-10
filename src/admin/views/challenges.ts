// Défis : bilan de chaque défi (comparé au taux visé) et éditeur pour les modifier, les créer ou les désactiver.
//
// Chaque peuple a ses défis du jeu (un par difficulté : normal, moyen, dur) et autant de défis créés qu'on veut, de
// n'importe quelle difficulté (identifiant « <peuple>_<difficulté>_<n> »). L'éditeur règle les textes, l'adversaire, le héros et le deck imposés au joueur, la difficulté
// (Cœur et Lueur de l'adversaire) et, pour un défi dur, la carte et le titre gagnés.

import { CARDS_OF } from '../../cards/index.ts';
import { DEFIS } from '../../cards/defis.ts';
import { maxCopies } from '../../cards/rarity.ts';
import {
    challengeDataOf,
    challengeDataState,
    isCodeChallenge,
    newChallengeId,
    parseChallengeId,
    type ChallengeData,
} from '../../challenge-data.ts';
import { CONFIG } from '../../config.ts';
import { challengeTrophyKey } from '../../visuals.ts';
import { bindVisualSlots, visualSlot } from './visuals.ts';
import { ALL_FACTION_IDS } from '../../factions.ts';
import { HERO_BY_ID, HEROES, HIDDEN_HEROES } from '../../heroes.ts';
import type { Faction } from '../../types.ts';
import { api, type Json } from '../core/api.ts';
import { loadOverrides } from '../core/card-data.ts';
import { $, $$, cardName, esc, factionName, factionTag, heroName, modal, toast, view } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';
import { EMPTY, TALLY_HEAD, sum, table, tallyCells } from './content.ts';

const DIFFICULTY = ['★ Normal', '★★ Moyen', '★★★ Dur'];
/** Taux de victoire visé par difficulté (repère sur chaque barre). */
const TARGET = [0.65, 0.45, 0.3];

// ---------- liste ----------

/** Identifiants de tous les défis connus : ceux du jeu et ceux enregistrés dans l'admin. */
function knownIds(): string[] {
    const ids = new Set([...ORIGINAL_IDS(), ...Object.keys(challengeDataState())]);
    return [...ids].filter((id) => parseChallengeId(id));
}

/** Défis du jeu (d'origine), d'après la liste des places de base qu'ils occupent. */
const ORIGINAL_IDS = (): string[] =>
    ALL_FACTION_IDS.flatMap((f) => [0, 1, 2].map((d) => `${f}_${d}`)).filter(isCodeChallenge);

/** Fiches des défis d'un peuple, rangées par difficulté puis par identifiant. */
function factionChallenges(faction: Faction): ChallengeData[] {
    return knownIds()
        .map(challengeDataOf)
        .filter((d) => d.faction === faction)
        .sort((a, b) => a.diff - b.diff || a.id.localeCompare(b.id, 'fr', { numeric: true }));
}

/** Bouton « ＋ Nouveau défi » d'un peuple : ouvre une fiche neuve, au premier numéro libre. */
function addButton(faction: Faction): string {
    return `<a class="btn petit" href="#defi/${newChallengeId(faction, new Set(knownIds()))}">＋ Nouveau défi</a>`;
}

/** Affiche toutes les places de défi, peuple par peuple, avec leur bilan. */
export async function challenges(): Promise<void> {
    setActive('defis', [['Contenu'], ['Défis']]);

    const [{ challenges: list }] = await Promise.all([api('challenges'), loadOverrides()]);
    const byChallenge: Record<string, Json> = Object.fromEntries((list as Json[]).map((c) => [c.id, c]));
    const entries: Json[] = [];

    const rows = ALL_FACTION_IDS.flatMap((faction) => {
        const list = factionChallenges(faction);
        const lines = list.map((d, i) => {
            const first = i === 0 ? factionTag(faction) : '';
            const separe = i === 0 ? ' class="separe"' : '';
            const entry = byChallenge[d.id] ?? EMPTY;
            entries.push(entry);
            const state = d.disabled
                ? '<span class="badge alerte">Désactivé</span>'
                : challengeDataState()[d.id]
                  ? `<span class="badge modif">${d.created ? 'Créé' : 'Modifié'}</span>`
                  : '';

            return `<tr${separe}><td>${first}</td>
                <td><a href="#defi/${d.id}"><b>${esc(d.title.fr)}</b></a> ${state}</td>
                <td>${esc(DIFFICULTY[d.diff])}</td><td>${esc(heroName(d.hero))}</td><td>${esc(heroName(d.foe))}</td>
                <td>${esc(d.heart)}${d.mana ? ` · ${d.mana > 0 ? '+' : ''}${d.mana} Lueur` : ''}</td>
                ${tallyCells(entry, TARGET[d.diff], true)}</tr>`;
        });
        // dernière ligne du peuple : ajouter un défi (seule ligne s'il n'en a encore aucun)
        const separe = list.length ? '' : ' class="separe"';
        lines.push(`<tr${separe}><td>${list.length ? '' : factionTag(faction)}</td>
            <td colspan="12" class="ajout-defi">${addButton(faction)}</td></tr>`);
        return lines;
    }).join('');

    view().innerHTML = `
        ${pageHeader('Défis', 'Autant de défis que tu veux par peuple. Chacun peut demander d’en avoir gagné un autre avant (réglage « Se débloque après ») ; sans condition, il est ouvert tout de suite. Cible du réglage : 65 %, 45 % et 30 % de victoires (repère sur chaque barre). Clique un défi pour le modifier.')}
        ${panel(
            'Tous les défis',
            table(
                `<th>Peuple</th><th>Défi</th><th>Difficulté</th><th>Joueur</th><th>Adversaire</th><th>Cœur adv.</th>${TALLY_HEAD(true)}`,
                rows,
            ),
            { help: sum(entries) },
        )}`;
}

// ---------- éditeur ----------

let editing = '';
let draft: ChallengeData | null = null;

/** Ouvre l'éditeur d'un défi (« peuple_difficulté[_n] »), existant ou nouveau. */
export async function challengeEditor(id: string): Promise<void> {
    await loadOverrides();
    const place = parseChallengeId(id);
    if (!place || !ALL_FACTION_IDS.includes(place.faction)) {
        view().innerHTML = '<p class="vide">Défi inconnu.</p>';
        return;
    }

    editing = id;
    draft = challengeDataOf(id);
    draw();
}

/** Le défi existe-t-il déjà (code ou enregistré) ? */
const exists = (): boolean => Boolean(challengeDataState()[editing]) || isCodeChallenge(editing);

function draw(): void {
    const d = draft!;
    const saved = challengeDataState()[editing];
    const title = exists() ? d.title.fr : 'Nouveau défi';
    setActive('defis', [['Défis', '#defis'], [title]]);

    const actions = [
        saved && isCodeChallenge(editing)
            ? '<button class="btn" data-act="origine">Revenir au défi du jeu</button>'
            : '',
        saved && !isCodeChallenge(editing) ? '<button class="btn danger" data-act="supprimer">Supprimer</button>' : '',
        '<button class="btn primaire" data-act="enregistrer">Enregistrer</button>',
    ].join('');

    view().innerHTML = `
        ${pageHeader(title, `${esc(factionName(d.faction))} · ${esc(DIFFICULTY[d.diff])} · <code>${esc(editing)}</code>`, actions)}
        ${panel('Présentation', presentationFields(d))}
        ${panel('Adversaire et difficulté', foeFields(d))}
        ${panel('Récompense de la 1re victoire', rewardFields(d), { help: 'Préremplie selon la difficulté (normal : gemmes ; moyen : + un pack ; dur : + la carte exclusive et un titre), avec un trophée pour chaque défi ; tout se change.' })}
        ${panel('Deck imposé au joueur', deckFields(d), { help: `Exactement ${CONFIG.DECK_SIZE} cartes du peuple ; le joueur ne peut pas le changer.` })}`;

    bind();
}

/** Champ de formulaire : libellé + contrôle + aide. */
function field(label: string, control: string, help = '', wide = false): string {
    return `<label class="champ${wide ? ' large' : ''}"><span>${esc(label)}</span>${control}${help ? `<small>${help}</small>` : ''}</label>`;
}

/** Champ texte lié à un chemin de la fiche (ex. title.fr). */
function input(path: string, value: string, max = 60, placeholder = ''): string {
    return `<input data-d="${path}" value="${esc(value)}" maxlength="${max}" placeholder="${esc(placeholder)}">`;
}

/** Liste déroulante liée à un chemin de la fiche. */
function select(path: string, options: [string, string][], value: string): string {
    return `<select data-d="${path}">${options
        .map(([v, label]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(label)}</option>`)
        .join('')}</select>`;
}

/** Interrupteur oui / non (inversé : coché = champ faux, pour « Actif »). */
function toggle(path: 'disabled' | 'noSpells', label: string, help: string, inverted = false): string {
    const on = inverted ? !d0()[path] : Boolean(d0()[path]);
    return `<label class="champ interrupteur"><span>${esc(label)}</span>
        <span class="bascule"><input type="checkbox" data-bascule="${path}" ${inverted ? 'data-inverse' : ''} ${on ? 'checked' : ''}><i></i></span>
        <small>${esc(help)}</small></label>`;
}
const d0 = (): ChallengeData => draft!;

function presentationFields(d: ChallengeData): string {
    return `<div class="formulaire">
        ${field('Titre (français)', input('title.fr', d.title.fr, 60))}
        ${field('Titre (anglais)', input('title.en', d.title.en, 60, d.title.fr))}
        ${field('Ambiance (français)', `<textarea data-d="desc.fr" maxlength="200" rows="2">${esc(d.desc.fr)}</textarea>`, 'Une phrase : le thème du deck.')}
        ${field('Ambiance (anglais)', `<textarea data-d="desc.en" maxlength="200" rows="2" placeholder="${esc(d.desc.fr)}">${esc(d.desc.en)}</textarea>`)}
        ${field(
            'Difficulté',
            select(
                'diff',
                DIFFICULTY.map((label, i): [string, string] => [String(i), label]),
                String(d.diff),
            ),
            'Affichée au joueur (étoiles), et repère des bilans. La récompense se règle plus bas.',
        )}
        ${field('Se débloque après avoir gagné', select('after', unlockOptions(d), d.after ?? ''), 'Sans condition, le défi est ouvert tout de suite.', true)}
        <div class="ligne-bascules">
            ${toggle('disabled', 'Actif', 'Désactivé : absent du jeu pour les joueurs, et le défi suivant s’ouvre sans lui. Rien n’est effacé.', true)}
            ${toggle('noSpells', 'Sans sorts', 'Indication du thème : le deck ne contient aucun sort.')}
        </div>
    </div>`;
}

/** Choix du défi à gagner avant celui-ci : règle par défaut, puis tous les autres défis (ceux du peuple d'abord). */
function unlockOptions(d: ChallengeData): [string, string][] {
    const others = knownIds()
        .filter((id) => id !== editing)
        .map(challengeDataOf)
        .sort(
            (a, b) =>
                Number(b.faction === d.faction) - Number(a.faction === d.faction) ||
                a.id.localeCompare(b.id, 'fr', { numeric: true }),
        );
    return [
        ['', 'Rien : débloqué d’emblée'],
        ...others.map((o): [string, string] => [
            o.id,
            `${factionName(o.faction)} · ${DIFFICULTY[o.diff]} · ${o.title.fr}`,
        ]),
    ];
}

/** Héros d'un peuple (jouables et cachés), ou de tous les peuples. */
function heroOptions(faction?: Faction): [string, string][] {
    return [...HEROES, ...HIDDEN_HEROES]
        .filter((h) => !faction || h.faction === faction)
        .map((h) => [h.id, faction ? h.name : `${factionName(h.faction)} — ${h.name}`]);
}

function foeFields(d: ChallengeData): string {
    return `<div class="formulaire">
        ${field('Héros adverse', select('foe', [['', 'Choisir…'], ...heroOptions()], d.foe), 'Il joue son deck de campagne, tel quel.')}
        ${field('Héros du joueur', select('hero', [['', 'Choisir…'], ...heroOptions(d.faction)], d.hero), 'Imposé, avec son pouvoir.')}
        ${field('Cœur de l’adversaire', `<input type="number" data-d="heart" data-nombre min="1" max="60" value="${d.heart}">`, 'Plus il est haut, plus le défi est long et dur.')}
        ${field('Lueur max de l’adversaire', `<input type="number" data-d="mana" data-nombre min="-5" max="5" value="${d.mana}">`, 'En plus (+1) ou en moins (−1) de la normale.')}
    </div>`;
}

/** Récompense de la 1re victoire : gemmes, pack, carte et titre de profil (chacun peut être « rien »). */
function rewardFields(d: ChallengeData): string {
    const r = d.reward!;
    const exclusive = DEFIS.filter((c) => c.faction === d.faction);
    const cards = [...exclusive, ...(CARDS_OF[d.faction] ?? []).filter((c) => !exclusive.includes(c))];
    const packs = ALL_FACTION_IDS.map((f): [string, string] => [f, `Pack ${factionName(f)}`]);

    return `<div class="formulaire">
        ${field('Gemmes', `<input type="number" data-d="reward.gems" data-nombre min="0" max="5000" value="${r.gems}">`, 'Données à la 1re victoire (0 : aucune).')}
        ${field('Pack offert', select('reward.pack', [['', 'Aucun'], ...packs], r.pack))}
        ${field(
            'Carte gagnée',
            select(
                'reward.card',
                [
                    ['', 'Aucune'],
                    ...cards.map((c): [string, string] => [
                        c.id,
                        `${c.name}${exclusive.includes(c) ? ' (exclusive)' : ''}`,
                    ]),
                ],
                r.card,
            ),
            'Une carte introuvable en pack, de préférence (les exclusives du peuple en tête).',
            true,
        )}
        ${field('Titre de profil (français)', input('reward.title.fr', r.title.fr, 40, 'Aucun titre'))}
        ${field('Titre de profil (anglais)', input('reward.title.en', r.title.en, 40, r.title.fr))}
        <label class="champ interrupteur"><span>Donne un trophée</span>
            <span class="bascule"><input type="checkbox" id="trophee" ${r.trophy ? 'checked' : ''}><i></i></span>
            <small>Image montrée en grand à la victoire, comme le trophée d’une étape de campagne.</small></label>
        ${r.trophy ? `<div class="champ"><span>Image du trophée</span>${visualSlot(challengeTrophyKey(editing), 'Trophée', isCodeChallenge(editing))}</div>` : ''}
    </div>`;
}

// ---------- deck ----------

let deckSearch = '';

/** Nombre d'exemplaires de chaque carte dans le deck. */
function deckCounts(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const id of draft!.cards) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
}

function deckFields(d: ChallengeData): string {
    return `<div class="deck-defi">
        <div class="deck-defi-tete">
            <b id="deck-compte"></b>
            <input type="search" id="deck-recherche" placeholder="Chercher une carte du peuple…" value="${esc(deckSearch)}">
            <button class="btn petit" data-act="vider">Vider</button>
        </div>
        <div class="deck-defi-colonnes">
            <div><h3>Dans le deck</h3><div id="deck-choisies"></div></div>
            <div><h3>Cartes du peuple</h3><div id="deck-peuple"></div></div>
        </div>
    </div>`;
}

/** Ligne d'une carte : coût, nom, exemplaires et boutons − / +. */
function cardRow(id: string, count: number): string {
    const card = CARDS_OF[draft!.faction].find((c) => c.id === id);
    const full = count >= Math.min(2, maxCopies(id)) || draft!.cards.length >= CONFIG.DECK_SIZE;
    return `<div class="deck-ligne">
        <span class="deck-cout">${card?.cost ?? '?'}</span>
        <a href="#carte/${encodeURIComponent(id)}" target="_blank">${esc(cardName(id))}</a>
        ${count ? `<b>×${count}</b>` : ''}
        <button class="btn petit" data-moins="${esc(id)}" ${count ? '' : 'disabled'}>−</button>
        <button class="btn petit" data-plus="${esc(id)}" ${full ? 'disabled' : ''}>＋</button>
    </div>`;
}

/** Redessine les deux colonnes du deck et le compteur. */
function drawDeck(): void {
    const counts = deckCounts();
    const pool = (CARDS_OF[draft!.faction] ?? [])
        .filter((c) => c.collectible)
        .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    const needle = deckSearch.trim().toLowerCase();
    const byCost = (a: string, b: string) =>
        (pool.find((c) => c.id === a)?.cost ?? 0) - (pool.find((c) => c.id === b)?.cost ?? 0);

    const total = draft!.cards.length;
    $('#deck-compte').innerHTML =
        `${total} / ${CONFIG.DECK_SIZE} cartes ${total === CONFIG.DECK_SIZE ? '<span class="badge ok">Complet</span>' : ''}`;
    $('#deck-choisies').innerHTML =
        [...counts.keys()]
            .sort(byCost)
            .map((id) => cardRow(id, counts.get(id)!))
            .join('') || '<p class="doux">Aucune carte.</p>';
    $('#deck-peuple').innerHTML = pool
        .filter((c) => !needle || c.name.toLowerCase().includes(needle))
        .map((c) => cardRow(c.id, counts.get(c.id) ?? 0))
        .join('');

    $$<HTMLButtonElement>('[data-plus]').forEach((b) =>
        b.addEventListener('click', () => {
            draft!.cards.push(b.dataset.plus!);
            drawDeck();
        }),
    );
    $$<HTMLButtonElement>('[data-moins]').forEach((b) =>
        b.addEventListener('click', () => {
            draft!.cards.splice(draft!.cards.lastIndexOf(b.dataset.moins!), 1);
            drawDeck();
        }),
    );
}

// ---------- évènements ----------

/** Range une valeur dans la fiche à son chemin pointé (ex. rewardTitle.fr). */
function setPath(path: string, value: unknown): void {
    const keys = path.split('.');
    let target = draft as unknown as Record<string, unknown>;
    for (const key of keys.slice(0, -1)) {
        target[key] ??= { fr: '', en: '' };
        target = target[key] as Record<string, unknown>;
    }
    target[keys[keys.length - 1]] = value;
}

function bind(): void {
    $$<HTMLInputElement>('[data-d]').forEach((el) =>
        el.addEventListener('input', () =>
            setPath(el.dataset.d!, el.hasAttribute('data-nombre') ? Number(el.value) : el.value),
        ),
    );
    $<HTMLSelectElement>('[data-d="diff"]').addEventListener('change', (event) => {
        draft!.diff = Number((event.target as HTMLSelectElement).value) as ChallengeData['diff'];
    });
    $$<HTMLInputElement>('[data-bascule]').forEach((box) =>
        box.addEventListener('change', () =>
            setPath(box.dataset.bascule!, box.hasAttribute('data-inverse') ? !box.checked : box.checked),
        ),
    );
    $$<HTMLButtonElement>('[data-act]').forEach((b) => b.addEventListener('click', () => void act(b.dataset.act!)));
    // trophée : l'interrupteur montre ou cache l'envoi de son image (gérée comme les autres visuels du jeu)
    $<HTMLInputElement>('#trophee').addEventListener('change', (event) => {
        draft!.reward!.trophy = (event.target as HTMLInputElement).checked;
        draw();
    });
    bindVisualSlots(async () => draw());

    let timer = 0;
    $<HTMLInputElement>('#deck-recherche').addEventListener('input', (event) => {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
            deckSearch = (event.target as HTMLInputElement).value;
            drawDeck();
        }, 150);
    });
    drawDeck();
}

async function act(action: string): Promise<void> {
    if (action === 'enregistrer') return save();
    if (action === 'vider') {
        draft!.cards = [];
        return drawDeck();
    }
    if (action === 'origine')
        return confirmRemove('Revenir au défi du jeu', 'Tes réglages seront retirés ; le défi redevient celui du jeu.');
    if (action === 'supprimer')
        return confirmRemove(
            'Supprimer le défi',
            'Le défi disparaît du jeu et sa place redevient libre. Les victoires déjà notées des joueurs restent.',
        );
}

async function save(): Promise<void> {
    try {
        await api('challenge', { id: editing, challenge: draft });
        await loadOverrides();
        toast('Défi enregistré : les joueurs le verront à leur prochain chargement.');
        await challengeEditor(editing);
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
            await api('challenge', { id: editing, challenge: null });
            await loadOverrides();
            toast('C’est fait.');
            if (isCodeChallenge(editing)) await challengeEditor(editing);
            else location.hash = '#defis';
        },
    });
}
