// Événements du journal en clair : noms des types, regroupements, description d'une ligne, tableau d'événements.

import { CHALLENGE_BY_ID } from '../../challenges.ts';
import { FACTION } from '../../factions.ts';
import { storyChapter } from '../../game/faction-stories.ts';
import type { Faction } from '../../types.ts';
import type { Json } from './api.ts';
import { cardLink, esc, factionTag, heroName, playerLink, rarityTag, when } from './dom.ts';

/** Nom affiché de chaque type d'événement. */
export const TYPES: Record<string, string> = {
    register: 'Inscription',
    guest: 'Partie en invité',
    upgrade: 'Invité devenu compte',
    delete_self: 'Compte supprimé par le joueur',
    login: 'Connexion',
    session: 'Reprise de session',
    login_fail: 'Échec de connexion',
    logout: 'Déconnexion',
    email: 'Adresse e-mail changée',
    email_ok: 'E-mail confirmé',
    mail: 'E-mail envoyé',
    mail_fail: 'E-mail en échec',
    forgot: 'Mot de passe oublié',
    recover: 'Mot de passe retrouvé',
    game: 'Partie',
    badge: 'Haut fait',
    quest: 'Quête accomplie',
    pack: 'Pack acheté',
    sell: 'Carte revendue',
    gift: 'Carte offerte',
    invite: 'Invitation en duel',
    admin: 'Action admin',
};

/** Familles d'événements (filtres du journal, onglets de la fiche joueur). */
export const GROUPS: Record<string, string[]> = {
    connexions: [
        'register',
        'guest',
        'upgrade',
        'delete_self',
        'login',
        'session',
        'login_fail',
        'logout',
        'forgot',
        'recover',
    ],
    'e-mails': ['email', 'email_ok', 'mail', 'mail_fail'],
    parties: ['game', 'invite', 'badge', 'quest'],
    boutique: ['pack', 'sell', 'gift'],
    admin: ['admin'],
};

/** Couleur de la pastille de type (famille). */
const TYPE_TONE: Record<string, string> = {
    login_fail: 'rouge',
    admin: 'violet',
    pack: 'or',
    sell: 'or',
    gift: 'or',
    game: 'vert',
};

/** Pastille de résultat d'une partie. */
export function resultTag(result?: string): string {
    const tone = result === 'victoire' ? 'ok' : result === 'défaite' ? 'ko' : 'neutre';
    const label = result ? result[0].toUpperCase() + result.slice(1) : '—';

    return `<span class="tag ${tone}">${esc(label)}</span>`;
}

const PACK_NAME = (kind: string) => (kind === 'mystere' ? 'Mystère' : (FACTION[kind as Faction]?.name ?? kind));
const devices = (e: Json) => [e.device, e.ip].filter(Boolean).map(esc).join(' · ');
const balance = (e: Json) => (e.gemsAfter != null ? ` · solde ${esc(e.gemsAfter)}` : '');

/** Une ligne du journal en clair (sans la date ni le joueur). */
export function describe(e: Json): string {
    switch (e.type) {
        case 'register':
        case 'guest':
        case 'delete_self':
        case 'login':
        case 'session':
        case 'logout':
            return devices(e);
        case 'mail':
        case 'mail_fail':
            return `${e.kind === 'reset' ? 'code mot de passe oublié' : 'code de confirmation'}${e.error ? ` · <b class="ko">${esc(e.error)}</b>` : ''}`;
        case 'email':
        case 'upgrade':
        case 'email_ok':
        case 'forgot':
            return esc(e.ip ?? '');
        case 'recover':
            return `${e.by === 'email' ? 'par e-mail' : 'question secrète'} · ${devices(e)}`;
        case 'login_fail':
            return `${e.banned ? 'compte suspendu' : 'mauvais mot de passe'} · ${devices(e)}`;
        case 'game':
            return describeGame(e);
        case 'pack':
            return describePack(e);
        case 'badge':
            return `🏅 ${esc(e.name ?? e.id)}${e.single ? '' : ` · palier ${esc(['', 'bronze', 'argent', 'or'][e.tier] ?? e.tier)}`}`;
        case 'quest':
            return `${esc(e.kind ?? '')} · +${esc(e.gems ?? 0)} gemmes${balance(e)}`;
        case 'sell':
            return `${cardLink(e.card)} · +${esc(e.price)} gemmes${balance(e)}`;
        case 'invite':
            return `défie ${playerLink(e.to)}`;
        case 'gift':
            return `${cardLink(e.card)} offerte${e.reason === 'campaign' ? ' (campagne)' : ''}`;
        case 'admin':
            return describeAdmin(e);
        default:
            return esc(JSON.stringify(e));
    }
}

/** Partie : résultat, armées, adversaire, durée, mode. */
function describeGame(e: Json): string {
    const opponent = e.opp ? `${playerLink(e.opp)} · ` : 'l’ordinateur · ';
    const gems = e.gems != null ? ` · +${esc(e.gems)} gemmes` : '';
    let mode = '';

    if (e.challenge) {
        mode = ` · <b>défi ${esc(CHALLENGE_BY_ID[e.challenge]?.title ?? e.challenge)}</b>`;
    } else if (e.story) {
        mode = ` · <b>histoire ${esc(storyChapter(e.story)?.title ?? e.story)}</b>`;
    } else if (e.campaign) {
        mode = ' · campagne';
    }

    return `${resultTag(e.result)} ${factionTag(e.faction)} (${esc(heroName(e.hero))}) contre ${opponent}${factionTag(e.oppFaction)}
        (${esc(heroName(e.oppHero))}) · ${esc(e.turns ?? '?')} tours${e.reason ? ` · ${esc(e.reason)}` : ''}${gems}${mode}`;
}

/** Pack : type, prix, cartes obtenues. */
function describePack(e: Json): string {
    const price = e.daily ? ' · <b>cadeau du jour</b>' : ` · −${esc(e.price)} gemmes`;
    const cards = (e.cards ?? [])
        .map((c: Json) => `${cardLink(c.id)} ${rarityTag(c.rarity)}${c.isNew ? ' <b class="neuf">nouvelle</b>' : ''}`)
        .join(', ');

    return `Pack ${esc(PACK_NAME(e.kind))}${price} · ${cards}${balance(e)}`;
}

/** Action d'un admin : qui, quoi, détails. */
function describeAdmin(e: Json): string {
    const parts = [`${esc(e.action)} par ${playerLink(e.by)}`];

    if (e.role) {
        parts.push(`→ ${esc(e.role)}`);
    }
    if (e.reason) {
        parts.push(`« ${esc(e.reason)} »`);
    }
    if (e.card) {
        parts.push(cardLink(e.card));
    }
    if (e.before !== undefined) {
        parts.push(`${esc(e.before)} → ${esc(e.after)}${e.card ? ' exemplaires' : ' gemmes'}`);
    }
    if (e.fields?.length) {
        parts.push(`champs : ${esc(e.fields.join(', '))}`);
    }

    return parts.join(' · ');
}

/** Tableau d'événements (avec ou sans la colonne du joueur). */
export function eventTable(events: Json[], withPlayer: boolean): string {
    if (!events.length) {
        return '<p class="vide">Rien pour l’instant.</p>';
    }

    const rows = events
        .map((e) => {
            const player = withPlayer ? `<td>${e.pseudo ? playerLink(e.pseudo) : '—'}</td>` : '';
            const tone = TYPE_TONE[e.type] ?? '';

            return `<tr><td class="date">${when(e.at)}</td>${player}<td><span class="type ${tone}">${esc(TYPES[e.type] ?? e.type)}</span></td><td>${describe(e)}</td></tr>`;
        })
        .join('');

    return `<div class="table-cadre"><table class="donnees journal">
        <thead><tr><th>Date</th>${withPlayer ? '<th>Joueur</th>' : ''}<th>Type</th><th>Détails</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`;
}
