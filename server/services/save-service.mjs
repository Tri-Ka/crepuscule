// Lecture et mise à jour des sauvegardes.
import { MAX_SAVE } from '../config.mjs';
import { COLL, STAMP } from '../domain/save-keys.mjs';

/**
 * Analyse une sauvegarde JSON ou renvoie la valeur par défaut.
 * @param {string} source Texte JSON à analyser.
 * @param {*} defaultValue Valeur utilisée en cas d'échec ou de résultat nul.
 * @returns {Promise<*>} Valeur analysée ou valeur par défaut.
 */
async function parse(source, defaultValue) {
    try {
        return JSON.parse(source) ?? defaultValue;
    } catch {
        return defaultValue;
    }
}

/**
 * Vérifie et enregistre une nouvelle version de sauvegarde.
 * @param {object} repos Dépôts nécessaires à l'enregistrement.
 * @param {object} user Utilisateur dont la sauvegarde est modifiée.
 * @param {*} save Sauvegarde proposée.
 * @param {number} version Version attendue.
 * @returns {Promise<object>} Résultat de l'enregistrement.
 */
async function put(repos, user, save, version) {
    if (!save || typeof save !== 'object' || JSON.stringify(save).length > MAX_SAVE) {
        return { error: 'invalid' };
    }

    const currentVersion = user.saveVer ?? 0;
    if (version !== currentVersion) {
        return { error: 'conflict', ver: currentVersion };
    }

    await repos.saveHistory.keep(user);
    user.save = save;
    user.saveVer = currentVersion + 1;
    user.savedAt = new Date().toISOString();
    await repos.users.save(user);

    return { ok: true, ver: user.saveVer };
}

/**
 * Modifie les gemmes d'une sauvegarde existante.
 * @param {object} repos Dépôts nécessaires à l'enregistrement.
 * @param {object} user Utilisateur dont la sauvegarde est modifiée.
 * @param {*} gems Nouvelle valeur des gemmes.
 * @param {boolean} self Indique si l'utilisateur modifie sa propre sauvegarde.
 * @returns {Promise<object>} Ancienne valeur ou erreur si la sauvegarde manque.
 */
async function setGems(repos, user, gems, self) {
    const collection = await parse(user.save?.[COLL], null);
    if (!collection) {
        return { error: 'no_save' };
    }

    const before = collection.gems;
    collection.gems = gems;
    await repos.saveHistory.keep(user);
    user.save[COLL] = JSON.stringify(collection);
    user.save[STAMP] = String(Date.now());
    user.saveVer = (user.saveVer ?? 0) + 1;
    if (!self) {
        user.tokens = [];
    }
    await repos.users.save(user);

    return { before };
}

/**
 * Crée le service des sauvegardes.
 * @param {object} deps Dépendances du service.
 * @param {object} deps.repos Dépôts nécessaires.
 * @returns {object} Méthodes de sauvegarde.
 */
export function createSaveService({ repos }) {
    return {
        parse,
        put: put.bind(null, repos),
        setGems: setGems.bind(null, repos),
    };
}
