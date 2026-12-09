// Gestion des cartes depuis l'espace admin : modifier une carte (nom, peuple, valeurs, effets, texte, métadonnées),
// remplacer son illustration, revenir à la version du code, et bilans par carte (possession, decks, packs, parties).
//
// Les modifications sont appliquées tout de suite au moteur du serveur (src/cards/overrides.ts) ; les fils de calcul
// de l'ordinateur les reçoivent avec leur prochain coup ; le jeu les charge au lancement de la page.

import { CARD_BY_ID } from '../../src/cards/index.ts';
import { applyCardOverrides, cardOverridesState, checkOverride } from '../../src/cards/overrides.ts';
import { fail, ok } from '../domain/result.mjs';
import { savedDecks } from '../domain/save.mjs';
import { readWallet } from '../domain/wallet.mjs';

/** @typedef {import('../../src/cards/overrides.ts').CardOverride} CardOverride */
/** @typedef {import('../domain/types.mjs').Session} Session */

/** Taille maximale d'une illustration envoyée (WebP déjà réduit par le navigateur de l'admin). */
const MAX_ART_BYTES = 3 * 1024 * 1024;

/** Nombre et longueur maximum des étiquettes d'une carte. */
const MAX_LABELS = 20;
const MAX_LABEL_LENGTH = 40;

/**
 * Étiquettes nettoyées : textes sans espaces autour, non vides, raccourcis, sans doublon (sans tenir compte de la casse).
 *
 * @param {unknown} labels
 * @returns {string[]}
 */
function cleanLabels(labels) {
    const seen = new Set();
    const out = [];

    for (const raw of Array.isArray(labels) ? labels : []) {
        const label = String(raw ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_LABEL_LENGTH);
        const key = label.toLowerCase();

        if (label && !seen.has(key) && out.length < MAX_LABELS) {
            seen.add(key);
            out.push(label);
        }
    }

    return out;
}

/** Signature d'un fichier WebP : « RIFF » … « WEBP ». */
const isWebp = (buffer) =>
    buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';

export class CardService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     */
    constructor({ repos }) {
        this.cards = repos.cards;
        this.users = repos.users;
        this.events = repos.events;
    }

    /** Au démarrage du serveur : applique les modifications enregistrées. */
    async load() {
        applyCardOverrides(await this.cards.loadOverrides());
    }

    /** Modifications publiées pour le jeu (sans l'auteur ni la date). */
    publicOverrides() {
        const { overrides } = cardOverridesState();
        const published = {};

        for (const [id, override] of Object.entries(overrides)) {
            const { updatedAt, by, ...rest } = override;
            published[id] = rest;
        }

        return ok({ overrides: published });
    }

    /** Toutes les modifications, avec l'auteur et la date (pour l'admin). */
    adminOverrides() {
        return ok({ overrides: cardOverridesState().overrides });
    }

    // ---------- modifier ----------

    /**
     * Remplace la modification d'une carte. Une modification vide (ou null) rend la carte du code,
     * sauf l'illustration envoyée, qui se retire à part.
     *
     * @param {Session} admin
     * @param {{ id?: unknown, override?: unknown }} input
     */
    async update(admin, { id, override }) {
        const cardId = String(id ?? '');
        if (!CARD_BY_ID[cardId]) {
            return fail('card_missing');
        }

        const checked = checkOverride(cardId, override ?? {});
        if (!checked.ok) {
            return fail('card_invalid', undefined, { reason: checked.error });
        }

        const previous = cardOverridesState().overrides[cardId];
        const next = { ...checked.override };
        delete next.art;

        if (previous?.art) {
            next.art = previous.art;
        }

        await this.#store(admin, cardId, next, 'carte modifiée', { fields: Object.keys(checked.override) });

        return ok({ ok: true, override: cardOverridesState().overrides[cardId] ?? null });
    }

    /**
     * Remplace l'illustration d'une carte (WebP envoyés en base64 : grande et réduite pour téléphone).
     *
     * @param {Session} admin
     * @param {{ id?: unknown, large?: unknown, small?: unknown }} input
     */
    async uploadArt(admin, { id, large, small }) {
        const cardId = String(id ?? '');
        if (!CARD_BY_ID[cardId]) {
            return fail('card_missing');
        }

        const images = { large: decodeImage(large), small: decodeImage(small) };
        if (!images.large || !images.small) {
            return fail('art_invalid');
        }

        await this.cards.saveArt(cardId, images);

        const previous = cardOverridesState().overrides[cardId] ?? {};
        const stamp = Date.now().toString(36);

        await this.#store(admin, cardId, { ...previous, art: stamp }, 'illustration', {});

        return ok({ ok: true, override: cardOverridesState().overrides[cardId] });
    }

    /**
     * Rend l'illustration d'origine.
     *
     * @param {Session} admin
     * @param {{ id?: unknown }} input
     */
    async resetArt(admin, { id }) {
        const cardId = String(id ?? '');
        if (!CARD_BY_ID[cardId]) {
            return fail('card_missing');
        }

        await this.cards.deleteArt(cardId);

        const { art, ...rest } = cardOverridesState().overrides[cardId] ?? {};
        await this.#store(admin, cardId, rest, 'illustration d’origine', {});

        return ok({ ok: true, override: cardOverridesState().overrides[cardId] ?? null });
    }

    // ---------- étiquettes ----------

    /** Étiquettes posées par l'admin pour retrouver des cartes (id → étiquettes). */
    async labels() {
        return ok({ labels: await this.cards.loadLabels() });
    }

    /**
     * Remplace les étiquettes d'une carte (liste vide : retirées). Simples repères de l'admin, sans effet sur le jeu.
     *
     * @param {{ id?: unknown, labels?: unknown }} input
     */
    async setLabels({ id, labels }) {
        const cardId = String(id ?? '');
        if (!CARD_BY_ID[cardId]) {
            return fail('card_missing');
        }

        const clean = cleanLabels(labels);
        const all = await this.cards.loadLabels();

        if (clean.length) {
            all[cardId] = clean;
        } else {
            delete all[cardId];
        }

        await this.cards.saveLabels(all);

        return ok({ ok: true, labels: clean });
    }

    // ---------- bilans ----------

    /**
     * Bilan de chaque carte : joueurs qui la possèdent, exemplaires, decks qui la contiennent, sorties de packs,
     * reventes, et parties jouées / gagnées avec elle (parties notées avec leur deck, depuis l'ajout de ce relevé).
     */
    async stats() {
        const cards = {};
        const entry = (id) => (cards[id] ??= { owners: 0, copies: 0, decks: 0, opened: 0, sold: 0, games: 0, wins: 0 });

        const users = await this.users.list();
        for (const user of users) {
            countCollection(user, entry);
        }

        await this.events.scan((event) => countEvent(event, entry));

        return ok({ cards, players: users.length });
    }

    // ---------- aides internes ----------

    /**
     * Enregistre la modification d'une carte (vide : retirée), l'applique et la note dans le journal.
     *
     * @param {Session} admin
     * @param {string} id
     * @param {CardOverride} override
     * @param {string} action
     * @param {object} details
     */
    async #store(admin, id, override, action, details) {
        const overrides = { ...cardOverridesState().overrides };
        const { updatedAt, by, ...content } = override;

        if (Object.keys(content).length) {
            overrides[id] = { ...content, updatedAt: new Date().toISOString(), by: admin.user.pseudo };
        } else {
            delete overrides[id];
        }

        await this.cards.saveOverrides(overrides);
        applyCardOverrides(overrides);

        this.events.log('admin', admin.user.pseudo, { by: admin.user.pseudo, action, card: id, ...details });
    }
}

/**
 * Image envoyée en base64 (avec ou sans préfixe « data: »), ou null si ce n'est pas un WebP acceptable.
 *
 * @param {unknown} value
 * @returns {Buffer|null}
 */
function decodeImage(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const buffer = Buffer.from(value.replace(/^data:image\/webp;base64,/, ''), 'base64');

    return buffer.length <= MAX_ART_BYTES && isWebp(buffer) ? buffer : null;
}

/**
 * Ajoute au bilan les cartes possédées par un joueur et celles de ses decks.
 *
 * @param {import('../domain/types.mjs').User} user
 * @param {(id: string) => object} entry
 */
function countCollection(user, entry) {
    const wallet = readWallet(user.save);

    for (const [id, count] of Object.entries(wallet?.owned ?? {})) {
        if (count > 0) {
            entry(id).owners++;
            entry(id).copies += Number(count) || 0;
        }
    }

    for (const deck of Object.values(savedDecks(user.save))) {
        for (const id of new Set(Array.isArray(deck) ? deck : [])) {
            entry(id).decks++;
        }
    }
}

/**
 * Ajoute au bilan un événement du journal : carte sortie d'un pack, revendue, ou jouée dans un deck.
 *
 * @param {object} event
 * @param {(id: string) => object} entry
 */
function countEvent(event, entry) {
    if (event.type === 'pack') {
        for (const card of event.cards ?? []) {
            entry(card.id).opened++;
        }
    } else if (event.type === 'sell' && event.card) {
        entry(event.card).sold++;
    } else if (event.type === 'game' && Array.isArray(event.deck)) {
        for (const id of new Set(event.deck)) {
            entry(id).games++;
            if (event.result === 'victoire') {
                entry(id).wins++;
            }
        }
    }
}
