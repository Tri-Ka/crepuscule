// Textes du jeu corrigés depuis l'espace admin (campagnes, histoires, défis, répliques, interface).
//
// Numéro de version « x.y » de chaque texte :
//   - x : version du code. 1 à la première lecture ; +1 chaque fois que le texte change dans le code (déploiement).
//   - y : corrections faites dans l'admin sur cette version du code (1, 2, 3…).
// Le jeu montre la version la plus grande : une correction x.y s'applique tant que le code est en x ; dès que le
// code passe en x+1 (texte corrigé dans le code), c'est lui qui s'affiche (x+1.0) et la correction est mise de côté.
//
// Un texte est repéré par « fichier#n » (n-ième texte du fichier, dist/textes.json). Si des textes sont ajoutés
// plus haut dans le fichier, les numéros glissent : une correction suit alors son texte d'origine dans le fichier.

import { fail, ok } from '../domain/result.mjs';

/** Longueur maximale d'un texte corrigé. */
const MAX_TEXT = 4000;

/**
 * @typedef {object} TextPatch
 * @property {number} x        version du code corrigée
 * @property {number} y        numéro de la correction sur cette version
 * @property {string} baseFr   texte du code au moment de la correction
 * @property {string} baseEn
 * @property {string} fr       texte corrigé
 * @property {string} en
 * @property {string} updatedAt
 * @property {string} by
 */

/** Clé d'un texte : la même que src/i18n.ts (textKey). */
const keyOf = (fr, en) => `${fr}\u0000${en}`;

export class TextService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     */
    constructor({ repos }) {
        this.texts = repos.texts;
        this.events = repos.events;
        /** @type {import('../../outils/textes-catalogue.mjs').TextEntry[]} */
        this.catalog = [];
        /** @type {Map<string, import('../../outils/textes-catalogue.mjs').TextEntry>} */
        this.byId = new Map();
        /** @type {Record<string, { key: string, x: number }>} */
        this.versions = {};
        /** @type {Record<string, TextPatch>} */
        this.patches = {};
        /** Script publié pour le jeu (recalculé à chaque changement). */
        this.script = 'globalThis.CREP_TEXTS={};';
    }

    /**
     * Au démarrage : lit le catalogue du code, monte la version des textes changés, raccroche les corrections
     * à leur texte s'il a changé de numéro.
     */
    async load() {
        this.catalog = await this.texts.loadCatalog();
        this.byId = new Map(this.catalog.map((t) => [t.id, t]));
        this.versions = await this.texts.loadVersions();
        this.patches = await this.texts.loadPatches();

        const versionsChanged = this.#updateVersions();
        const patchesMoved = this.#followMovedTexts();

        if (versionsChanged) {
            await this.texts.saveVersions(this.versions);
        }
        if (patchesMoved) {
            await this.texts.savePatches(this.patches);
        }

        this.#publish();
    }

    /** Version du code de chaque texte : +1 quand son contenu a changé depuis la dernière lecture. */
    #updateVersions() {
        let changed = false;

        for (const text of this.catalog) {
            const key = keyOf(text.fr, text.en);
            const known = this.versions[text.id];

            if (!known) {
                this.versions[text.id] = { key, x: 1 };
                changed = true;
            } else if (known.key !== key && !this.#isShift(text.id, known.key)) {
                this.versions[text.id] = { key, x: known.x + 1 };
                changed = true;
            } else if (known.key !== key) {
                // texte simplement déplacé (numéro glissé) : il garde la version de son ancien numéro
                this.versions[text.id] = { key, x: this.#versionOfKey(text.file, key) ?? 1 };
                changed = true;
            }
        }

        return changed;
    }

    /** L'ancien texte de ce numéro existe-t-il encore ailleurs dans le même fichier (numéros glissés) ? */
    #isShift(id, oldKey) {
        const file = id.slice(0, id.lastIndexOf('#'));
        return this.catalog.some((t) => t.file === file && keyOf(t.fr, t.en) === oldKey);
    }

    /** Version déjà connue d'un texte (par son contenu) dans un fichier. */
    #versionOfKey(file, key) {
        for (const [id, version] of Object.entries(this.versions)) {
            if (id.startsWith(`${file}#`) && version.key === key && version.x > 1) {
                return version.x;
            }
        }
        return null;
    }

    /** Une correction dont le numéro a glissé suit son texte d'origine, s'il est toujours dans le fichier. */
    #followMovedTexts() {
        let moved = false;

        for (const [id, patch] of Object.entries(this.patches)) {
            const text = this.byId.get(id);
            const base = keyOf(patch.baseFr, patch.baseEn);
            if (text && keyOf(text.fr, text.en) === base) {
                continue;
            }

            const file = id.slice(0, id.lastIndexOf('#'));
            const target = this.catalog.find(
                (t) => t.file === file && keyOf(t.fr, t.en) === base && !this.patches[t.id],
            );
            if (target) {
                delete this.patches[id];
                this.patches[target.id] = patch;
                moved = true;
            }
        }

        return moved;
    }

    /**
     * La correction s'applique-t-elle ? Oui tant que le code n'a pas changé ce texte depuis (même version x).
     *
     * @param {string} id
     */
    #active(id) {
        const patch = this.patches[id];
        const text = this.byId.get(id);

        return Boolean(patch && text && keyOf(text.fr, text.en) === keyOf(patch.baseFr, patch.baseEn));
    }

    /** Recalcule le script lu par le jeu : texte d'origine → texte corrigé, pour les corrections en vigueur. */
    #publish() {
        const table = {};

        for (const [id, patch] of Object.entries(this.patches)) {
            if (this.#active(id)) {
                table[keyOf(patch.baseFr, patch.baseEn)] = [patch.fr, patch.en];
            }
        }

        // « < » échappé : le texte ne peut pas fermer la balise <script> de la page
        this.script = `globalThis.CREP_TEXTS=${JSON.stringify(table).replace(/</g, '\\u003c')};`;
    }

    // ---------- lecture ----------

    /** Script des corrections pour le jeu (posé avant son code). */
    publicScript() {
        return this.script;
    }

    /**
     * Pour l'admin : chaque texte du code avec sa version (x), et toutes les corrections, en vigueur ou dépassées.
     */
    adminList() {
        const versions = Object.fromEntries(this.catalog.map((t) => [t.id, this.versions[t.id]?.x ?? 1]));
        const patches = Object.fromEntries(
            Object.entries(this.patches).map(([id, patch]) => [id, { ...patch, active: this.#active(id) }]),
        );

        return ok({ versions, patches });
    }

    // ---------- corrections ----------

    /**
     * Corrige un texte (français et anglais). Le même texte que le code retire la correction.
     *
     * @param {import('../domain/types.mjs').Session} admin
     * @param {{ id?: unknown, fr?: unknown, en?: unknown }} input
     */
    async save(admin, { id, fr, en }) {
        const textId = String(id ?? '');
        const text = this.byId.get(textId);
        if (!text) {
            return fail('text_missing');
        }
        if (typeof fr !== 'string' || typeof en !== 'string' || !fr.trim() || !en.trim()) {
            return fail('text_invalid');
        }
        if (fr.length > MAX_TEXT || en.length > MAX_TEXT) {
            return fail('text_invalid');
        }

        if (fr === text.fr && en === text.en) {
            return this.reset(admin, { id: textId });
        }

        const x = this.versions[textId]?.x ?? 1;
        const previous = this.patches[textId];
        const y = previous && this.#active(textId) && previous.x === x ? previous.y + 1 : 1;

        this.patches[textId] = {
            x,
            y,
            baseFr: text.fr,
            baseEn: text.en,
            fr,
            en,
            updatedAt: new Date().toISOString(),
            by: admin.user.pseudo,
        };

        return this.#store(admin, textId, `texte corrigé ${x}.${y}`);
    }

    /**
     * Retire la correction d'un texte : le texte du code revient.
     *
     * @param {import('../domain/types.mjs').Session} admin
     * @param {{ id?: unknown }} input
     */
    async reset(admin, { id }) {
        const textId = String(id ?? '');
        if (!this.patches[textId]) {
            return ok({ ok: true, patch: null });
        }

        delete this.patches[textId];

        return this.#store(admin, textId, 'texte d’origine');
    }

    async #store(admin, id, action) {
        await this.texts.savePatches(this.patches);
        this.#publish();
        this.events.log('admin', admin.user.pseudo, { by: admin.user.pseudo, action, text: id });

        const patch = this.patches[id];

        return ok({ ok: true, patch: patch ? { ...patch, active: this.#active(id) } : null });
    }
}
