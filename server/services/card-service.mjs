// Gestion des cartes depuis l'espace admin : modifier une carte (nom, peuple, valeurs, effets, texte, métadonnées),
// remplacer son illustration, revenir à la version du code, et bilans par carte (possession, decks, packs, parties).
//
// Les modifications sont appliquées tout de suite au moteur du serveur (src/cards/overrides.ts) ; les fils de calcul
// de l'ordinateur les reçoivent avec leur prochain coup ; le jeu les charge au lancement de la page.

import { CARD_BY_ID } from '../../src/cards/index.ts';
import { applyCardOverrides, cardOverridesState, checkOverride, nextVersion } from '../../src/cards/overrides.ts';
import { codeVersion } from '../../src/cards/versions.ts';
import { applyVisuals, factionVisuals, SITE_ICON_KEY, visualKindOf, visualsState } from '../../src/visuals.ts';
import { SITE_ICONS } from '../../src/game-icons.ts';
import { applyHeroData, checkHeroData, heroDataState, isCodeHero } from '../../src/hero-data.ts';
import { applyFactionData, checkFactionData, factionDataState, publishProblems } from '../../src/faction-data.ts';
import { HERO_BY_ID } from '../../src/heroes.ts';
import { FACTION, FACTIONS } from '../../src/factions.ts';
import {
    applyChallengeData,
    challengeDataState,
    checkChallengeData,
    parseChallengeId,
} from '../../src/challenge-data.ts';
import { applyFrameLayouts, checkFrameLayout, frameKeysOf, frameLayoutState } from '../../src/frame-data.ts';
import { heroSources } from '../../src/game/faction-stories.ts';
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
        const label = String(raw ?? '')
            .trim()
            .replace(/\s+/g, ' ')
            .slice(0, MAX_LABEL_LENGTH);
        const key = label.toLowerCase();

        if (label && !seen.has(key) && out.length < MAX_LABELS) {
            seen.add(key);
            out.push(label);
        }
    }

    return out;
}

/** Signature d'un fichier WebP : « RIFF » … « WEBP ». */
/** Fiches de héros publiées pour le jeu (sans l'auteur ni la date). */
function publicHeroes() {
    const factions = factionDataState();
    return Object.fromEntries(
        Object.entries(heroDataState().heroes)
            // héros d'un peuple encore en brouillon : réservés à l'admin
            .filter(([, h]) => !(factions[h.faction]?.created && !factions[h.faction].published))
            .map(([id, { updatedAt, by, ...rest }]) => [id, rest]),
    );
}

/** Réglages des cadres pour le jeu (sans l'auteur ni la date). */
function publicFrames() {
    return Object.fromEntries(
        Object.entries(frameLayoutState()).map(([key, { updatedAt, by, ...rest }]) => [key, rest]),
    );
}

/** Défis modifiés ou créés, pour le jeu (sans l'auteur ni la date ; un défi désactivé est retiré par le jeu). */
function publicChallenges() {
    return Object.fromEntries(
        Object.entries(challengeDataState()).map(([id, { updatedAt, by, ...rest }]) => [id, rest]),
    );
}

/** Fiches des peuples publiées pour le jeu (sans l'auteur ni la date). */
function publicFactions() {
    return Object.fromEntries(
        Object.entries(factionDataState())
            // brouillon jamais publié : réservé à l'admin (un peuple retiré reste, ses cartes doivent s'afficher)
            .filter(([, f]) => !f.created || f.published)
            .map(([id, { updatedAt, by, ...rest }]) => [id, rest]),
    );
}

/**
 * Police envoyée en base64 (avec ou sans préfixe « data: ») : son format d'après sa signature, ou null.
 *
 * @param {unknown} value
 * @returns {{ ext: string, buffer: Buffer } | null}
 */
function decodeFont(value) {
    if (typeof value !== 'string') return null;
    const buffer = Buffer.from(value.replace(/^data:[^,]*,/, ''), 'base64');
    if (buffer.length < 12 || buffer.length > 2 * 1024 * 1024) return null;
    const head = buffer.toString('latin1', 0, 4);
    if (head === 'wOF2') return { ext: 'woff2', buffer };
    if (head === 'OTTO') return { ext: 'otf', buffer };
    if (head === 'true' || buffer.readUInt32BE(0) === 0x00010000) return { ext: 'ttf', buffer };
    return null;
}

/**
 * Visuel remplaçable : liste fixe, portrait/avatar d'un héros qui existe, ou trophée d'un défi bien nommé d'un
 * peuple qui existe (le défi peut ne pas être encore enregistré : l'admin envoie l'image en le créant).
 */
function knownVisual(key) {
    const kind = visualKindOf(key);
    if (kind === 'portrait' || kind === 'avatar') return Boolean(HERO_BY_ID[key.slice(key.indexOf('_') + 1)]);
    if (kind === 'trophee') {
        const place = parseChallengeId(key.slice('tr_defi_'.length));
        return Boolean(place && FACTION[place.faction]);
    }
    return Boolean(kind);
}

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
        // les peuples d'abord : les cartes et les héros créés dans l'admin en dépendent
        applyFactionData(await this.cards.loadFactions());
        applyCardOverrides(await this.#stampVersions(await this.cards.loadOverrides()));
        applyHeroData(await this.cards.loadHeroes());
        applyVisuals(await this.cards.loadVisuals());
        applyFrameLayouts(await this.cards.loadFrames());
        applyChallengeData(await this.cards.loadChallenges());
    }

    /** Modifications publiées pour le jeu (sans l'auteur ni la date). */
    publicOverrides() {
        const { overrides } = cardOverridesState();
        const factions = publicFactions();
        const published = {};

        for (const [id, override] of Object.entries(overrides)) {
            // cartes d'un peuple encore en brouillon : réservées à l'admin
            if (override.created && factionDataState()[override.faction]?.created && !factions[override.faction])
                continue;
            const { updatedAt, by, ...rest } = override;
            published[id] = rest;
        }

        return ok({
            overrides: published,
            visuals: visualsState(),
            heroes: publicHeroes(),
            factions: publicFactions(),
            frames: publicFrames(),
            challenges: publicChallenges(),
        });
    }

    /** Toutes les modifications, avec l'auteur et la date (pour l'admin). */
    adminOverrides() {
        return ok({
            overrides: cardOverridesState().overrides,
            visuals: visualsState(),
            heroes: heroDataState().heroes,
            factions: factionDataState(),
            frames: frameLayoutState(),
            challenges: challengeDataState(),
        });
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
        // version « x.y » : x = version du code de la carte, y = retouches sur cette version
        const next = { ...checked.override, ...nextVersion(cardId, previous) };
        delete next.art;
        // carte créée dans l'admin : elle le reste, et reste dans son peuple
        if (previous?.created) {
            next.created = true;
            next.faction = previous.faction;
            // modification reçue sans nom : celui d'avant reste (sans lui, le jeu n'aurait plus que l'identifiant)
            if (!next.name && previous.name) next.name = previous.name;
        }

        if (previous?.art) {
            next.art = previous.art;
        }

        await this.#store(admin, cardId, next, `carte modifiée v${next.version}.${next.patch}`, {
            fields: Object.keys(checked.override),
        });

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

    /**
     * Crée une carte dans un peuple (créature 1/1 à 1 de mana, à compléter dans l'éditeur de cartes).
     *
     * @param {Session} admin
     * @param {{ faction?: unknown, name?: unknown }} input
     */
    async createCard(admin, { faction, name }) {
        const info = FACTION[String(faction ?? '')];
        const title = String(name ?? '')
            .trim()
            .slice(0, 60);
        if (!info) return fail('card_refused', undefined, { reason: 'Peuple inconnu.' });
        if (!title) return fail('card_refused', undefined, { reason: 'Donne un nom à la carte.' });

        // identifiant : préfixe du peuple + nom sans accents (« gn_soldat_de_plomb »), numéroté s'il est pris
        const slug =
            title
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_|_$/g, '')
                .slice(0, 30) || 'carte';
        let id = `${info.prefix}_${slug}`;
        for (let n = 2; CARD_BY_ID[id]; n++) id = `${info.prefix}_${slug}_${n}`;

        const card = {
            created: true,
            faction: info.id,
            name: title,
            kind: 'creature',
            cost: 1,
            atk: 1,
            hp: 1,
            collectible: true,
        };
        await this.#store(admin, id, card, 'carte créée', {});

        return ok({ ok: true, id, override: cardOverridesState().overrides[id] });
    }

    /**
     * Supprime une carte créée dans l'admin, tant que son peuple n'a jamais été publié (personne ne peut l'avoir).
     *
     * @param {Session} admin
     * @param {{ id?: unknown }} input
     */
    async deleteCard(admin, { id }) {
        const cardId = String(id ?? '');
        const override = cardOverridesState().overrides[cardId];
        if (!override?.created)
            return fail('card_refused', undefined, { reason: 'Seule une carte créée dans l’admin se supprime.' });
        const faction = factionDataState()[override.faction];
        if (!faction?.created || faction.published)
            return fail('card_refused', undefined, {
                reason: 'Des joueurs ont peut-être cette carte : rends-la non jouable en deck au lieu de la supprimer.',
            });

        await this.cards.deleteArt(cardId);
        await this.#store(admin, cardId, {}, 'carte supprimée', {});

        return ok({ ok: true });
    }

    // ---------- héros ----------

    /**
     * Enregistre la fiche d'un héros (modifié ou créé). Sans fiche (null) : un héros du code redevient celui du code,
     * un héros créé ici est supprimé (son portrait aussi).
     *
     * @param {Session} admin
     * @param {{ id?: unknown, hero?: unknown }} input
     */
    async updateHero(admin, { id, hero }) {
        const heroId = String(id ?? '');
        const heroes = { ...heroDataState().heroes };
        const created = !isCodeHero(heroId);

        if (hero === null || hero === undefined) {
            if (!heroes[heroId]) return fail('hero_missing');
            // un héros offert par une étape ne disparaît pas : la campagne ne pourrait plus s'enregistrer
            const offered = created ? heroSources(HERO_BY_ID[heroId]) : [];
            if (offered.length) {
                const where = offered.map((o) => `${o.step.fr} (${o.campaign.fr})`).join(', ');
                return fail('hero_invalid', undefined, {
                    reason: `Ce héros est offert par : ${where}. Retire-le d’abord de ces récompenses.`,
                });
            }
            delete heroes[heroId];
            if (created) {
                await this.#dropPortrait(heroId);
            }
        } else {
            // un héros créé ne peut pas prendre l'identifiant d'un boss ou d'un autre héros du code
            if (created && HERO_BY_ID[heroId] && !heroes[heroId])
                return fail('hero_invalid', undefined, { reason: 'Identifiant déjà pris.' });
            const checked = checkHeroData(heroId, hero);
            if (!checked.ok) return fail('hero_invalid', undefined, { reason: checked.error });
            heroes[heroId] = { ...checked.hero, updatedAt: new Date().toISOString(), by: admin.user.pseudo };
        }

        await this.cards.saveHeroes(heroes);
        applyHeroData(heroes);
        this.events.log('admin', admin.user.pseudo, {
            by: admin.user.pseudo,
            action: hero ? 'héros modifié' : 'héros retiré',
            hero: heroId,
        });

        return ok({ ok: true, heroes: heroDataState().heroes });
    }

    // ---------- peuples ----------

    /**
     * Enregistre la fiche d'un peuple (sans fiche, null : le peuple redevient celui du code, police envoyée comprise).
     *
     * @param {Session} admin
     * @param {{ id?: unknown, faction?: unknown }} input
     */
    async updateFaction(admin, { id, faction }) {
        const factionId = String(id ?? '');
        const factions = { ...factionDataState() };
        const previous = factions[factionId];

        if (faction === null || faction === undefined) {
            if (previous?.created) return this.#deleteFaction(admin, factionId, previous);
            delete factions[factionId];
            await this.cards.deleteFont(factionId);
            return this.#storeFactions(admin, factions, 'peuple d’origine', factionId);
        }

        // la police envoyée reste celle du serveur : l'admin ne peut pas en inventer une
        const checked = checkFactionData(factionId, { ...faction, fontFile: previous?.fontFile }, previous);
        if (!checked.ok) return fail('faction_invalid', undefined, { reason: checked.error });
        const next = checked.faction;
        // un peuple créé reste en brouillon tant qu'il lui manque de quoi être joué
        if (next.created && !next.hidden) {
            const missing = publishProblems({ ...next, fontFile: previous?.fontFile });
            if (missing.length)
                return fail('faction_invalid', undefined, { reason: `Pas encore publiable : ${missing.join(' ; ')}.` });
        }
        factions[factionId] = { ...next, updatedAt: new Date().toISOString(), by: admin.user.pseudo };
        const action = !previous
            ? 'peuple créé'
            : previous.hidden !== next.hidden
              ? next.hidden
                  ? 'peuple retiré du jeu'
                  : 'peuple publié'
              : 'peuple modifié';

        return this.#storeFactions(admin, factions, action, factionId);
    }

    /** Supprime un peuple créé jamais publié, avec ses cartes, ses héros, ses images et sa police. */
    async #deleteFaction(admin, factionId, previous) {
        if (previous.published) {
            return fail('faction_invalid', undefined, {
                reason: 'Ce peuple a déjà été publié : des joueurs ont peut-être ses cartes. Retire-le du jeu au lieu de le supprimer.',
            });
        }
        // cartes et héros du peuple
        const overrides = Object.fromEntries(
            Object.entries(cardOverridesState().overrides).filter(([, o]) => !(o.created && o.faction === factionId)),
        );
        const heroes = Object.fromEntries(
            Object.entries(heroDataState().heroes).filter(([, h]) => h.faction !== factionId),
        );
        for (const [id, o] of Object.entries(cardOverridesState().overrides))
            if (o.created && o.faction === factionId) await this.cards.deleteArt(id);
        // images (celles du peuple, et les portraits de ses héros)
        const gone = new Set([
            ...factionVisuals(factionId, previous.prefix).map((v) => v.key),
            ...Object.keys(heroDataState().heroes)
                .filter((h) => !heroes[h])
                .flatMap((h) => [`heros_${h}`, `avatar_${h}`]),
        ]);
        const visuals = Object.fromEntries(Object.entries(visualsState()).filter(([key]) => !gone.has(key)));
        for (const key of gone) await this.cards.deleteVisual(key);
        await this.cards.deleteFont(factionId);

        const factions = { ...factionDataState() };
        delete factions[factionId];
        await this.cards.saveOverrides(overrides);
        await this.cards.saveHeroes(heroes);
        await this.cards.saveVisuals(visuals);
        applyCardOverrides(overrides);
        applyHeroData(heroes);
        applyVisuals(visuals);

        return this.#storeFactions(admin, factions, 'peuple supprimé', factionId);
    }

    /**
     * Règle les emplacements d'un cadre (illustration, nom, texte) ; layout: null rend les mesures du code.
     *
     * @param {Session} admin
     * @param {{ key?: unknown, layout?: unknown }} input
     */
    async updateFrame(admin, { key, layout }) {
        const frameKey = String(key ?? '');
        if (!FACTIONS.some((f) => frameKeysOf(f.prefix).some((k) => k.key === frameKey))) {
            return fail('card_refused', undefined, { reason: 'Cadre inconnu.' });
        }
        const frames = { ...frameLayoutState() };
        if (layout === null || layout === undefined) {
            delete frames[frameKey];
        } else {
            const checked = checkFrameLayout(frameKey, layout);
            if (!checked.ok) return fail('card_refused', undefined, { reason: checked.error });
            frames[frameKey] = { ...checked.layout, updatedAt: new Date().toISOString(), by: admin.user.pseudo };
        }
        await this.cards.saveFrames(frames);
        applyFrameLayouts(frames);
        this.events.log('admin', admin.user.pseudo, {
            by: admin.user.pseudo,
            action: layout ? 'cadre réglé' : 'cadre d’origine',
            frame: frameKey,
        });

        return ok({ ok: true, frames: frameLayoutState() });
    }

    /**
     * Enregistre la fiche d'un défi ; challenge: null rend le défi du code (ou retire un défi créé).
     *
     * @param {Session} admin
     * @param {{ id?: unknown, challenge?: unknown }} input
     */
    async updateChallenge(admin, { id, challenge }) {
        const challengeId = String(id ?? '');
        const challenges = { ...challengeDataState() };
        if (challenge === null || challenge === undefined) {
            if (!challenges[challengeId]) return fail('card_refused', undefined, { reason: 'Défi inconnu.' });
            delete challenges[challengeId];
        } else {
            const checked = checkChallengeData(challengeId, challenge);
            if (!checked.ok) return fail('card_refused', undefined, { reason: checked.error });
            challenges[challengeId] = {
                ...checked.challenge,
                updatedAt: new Date().toISOString(),
                by: admin.user.pseudo,
            };
        }
        await this.cards.saveChallenges(challenges);
        applyChallengeData(challenges);
        this.events.log('admin', admin.user.pseudo, {
            by: admin.user.pseudo,
            action: challenge ? 'défi modifié' : 'défi d’origine',
            challenge: challengeId,
        });

        return ok({ ok: true, challenges: challengeDataState() });
    }

    /** Script chargé par le jeu et l'admin avant leur code : les fiches des peuples (créés, retirés). */
    factionsScript() {
        return `globalThis.CREP_FACTIONS=${JSON.stringify(publicFactions()).replace(/</g, '\\u003c')};`;
    }

    /**
     * Envoie la police d'un peuple (woff2, ttf ou otf en base64, 2 Mo au plus) ; font: null la retire.
     *
     * @param {Session} admin
     * @param {{ id?: unknown, font?: unknown }} input
     */
    async uploadFont(admin, { id, font }) {
        const factionId = String(id ?? '');
        const factions = { ...factionDataState() };
        const current = factions[factionId];
        if (!current) return fail('faction_invalid', undefined, { reason: 'Enregistre d’abord la fiche du peuple.' });

        if (font === null) {
            await this.cards.deleteFont(factionId);
            const { fontFile, ...rest } = current;
            factions[factionId] = rest;
            return this.#storeFactions(admin, factions, 'police d’origine', factionId);
        }

        const decoded = decodeFont(font);
        if (!decoded)
            return fail('faction_invalid', undefined, {
                reason: 'Police invalide : woff2, ttf ou otf de 2 Mo au plus.',
            });
        await this.cards.saveFont(factionId, decoded.ext, decoded.buffer);
        factions[factionId] = { ...current, fontFile: `${Date.now().toString(36)}.${decoded.ext}` };

        return this.#storeFactions(admin, factions, 'police envoyée', factionId);
    }

    /** Enregistre les fiches des peuples, les applique et le note au journal. */
    async #storeFactions(admin, factions, action, faction) {
        await this.cards.saveFactions(factions);
        applyFactionData(factions);
        this.events.log('admin', admin.user.pseudo, { by: admin.user.pseudo, action, faction });

        return ok({ ok: true, factions: factionDataState() });
    }

    /** Retire le portrait et l'avatar envoyés pour un héros supprimé. */
    async #dropPortrait(heroId) {
        const visuals = { ...visualsState() };
        for (const key of [`heros_${heroId}`, `avatar_${heroId}`]) {
            if (!visuals[key]) continue;
            await this.cards.deleteVisual(key);
            delete visuals[key];
        }
        await this.cards.saveVisuals(visuals);
        applyVisuals(visuals);
    }

    // ---------- visuels du jeu (emblèmes, dos de carte) ----------

    /**
     * Remplace l'image d'un visuel du jeu (WebP en base64).
     *
     * @param {Session} admin
     * @param {{ key?: unknown, image?: unknown }} input
     */
    async uploadVisual(admin, { key, image, icons }) {
        const name = String(key ?? '');
        if (!knownVisual(name)) {
            return fail('visual_missing');
        }

        const buffer = decodeImage(image);
        if (!buffer) {
            return fail('art_invalid');
        }

        // icône du site : ses déclinaisons PNG (préparées par l'admin) arrivent avec elle, toutes ou aucune
        const pngs = name === SITE_ICON_KEY ? decodeSiteIcons(icons) : null;
        if (name === SITE_ICON_KEY && !pngs) {
            return fail('art_invalid');
        }
        for (const [file, png] of Object.entries(pngs ?? {})) await this.cards.saveSiteIcon(file, png);

        await this.cards.saveVisual(name, buffer);

        return this.#storeVisuals(
            admin,
            name,
            { ...visualsState(), [name]: Date.now().toString(36) },
            'visuel remplacé',
        );
    }

    /**
     * Rend l'image d'origine d'un visuel.
     *
     * @param {Session} admin
     * @param {{ key?: unknown }} input
     */
    async resetVisual(admin, { key }) {
        const name = String(key ?? '');
        if (!knownVisual(name)) {
            return fail('visual_missing');
        }

        await this.cards.deleteVisual(name);
        if (name === SITE_ICON_KEY) for (const file of Object.keys(SITE_ICONS)) await this.cards.deleteSiteIcon(file);
        const { [name]: _removed, ...rest } = visualsState();

        return this.#storeVisuals(admin, name, rest, 'visuel d’origine');
    }

    /** Enregistre la liste des visuels, l'applique et le note au journal. */
    async #storeVisuals(admin, key, visuals, action) {
        await this.cards.saveVisuals(visuals);
        applyVisuals(visuals);
        this.events.log('admin', admin.user.pseudo, { by: admin.user.pseudo, action, visual: key });

        return ok({ ok: true, visuals: visualsState() });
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
     * Retouches enregistrées avant le versioning des cartes : elles prennent la version actuelle du code de leur carte
     * (x.1), pour ne pas devenir « dépassées » d'un coup. Rien d'autre ne change ; le fichier n'est réécrit que si
     * une retouche a été tamponnée.
     *
     * @param {Record<string, CardOverride>} overrides
     * @returns {Promise<Record<string, CardOverride>>}
     */
    async #stampVersions(overrides) {
        const missing = Object.entries(overrides ?? {}).filter(([, o]) => o.version === undefined);
        if (!missing.length) return overrides ?? {};
        const stamped = { ...overrides };
        for (const [id, o] of missing) stamped[id] = { ...o, version: o.created ? 1 : codeVersion(id), patch: 1 };
        await this.cards.saveOverrides(stamped);
        return stamped;
    }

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
        // la version seule ne fait pas une retouche : sans autre champ, la carte revient au code
        const { version, patch, ...changes } = content;

        if (Object.keys(changes).length) {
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
/**
 * Déclinaisons PNG de l'icône du site, une par fichier de SITE_ICONS, ou null s'il en manque une ou si l'une n'est pas
 * un PNG.
 *
 * @param {unknown} icons  nom du fichier → image en base64
 */
function decodeSiteIcons(icons) {
    const out = {};
    for (const file of Object.keys(SITE_ICONS)) {
        const value = icons && typeof icons === 'object' ? icons[file] : null;
        if (typeof value !== 'string') return null;
        const buffer = Buffer.from(value.replace(/^data:image\/png;base64,/, ''), 'base64');
        const isPng = buffer.length > 8 && buffer.readUInt32BE(0) === 0x89504e47;
        if (!isPng || buffer.length > MAX_ART_BYTES) return null;
        out[file] = buffer;
    }
    return out;
}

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
