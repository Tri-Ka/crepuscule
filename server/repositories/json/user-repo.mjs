import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { keyOf } from '../../domain/pseudo.mjs';

/**
 * Prépare le dossier et l'état des index du dépôt.
 * @param {string} dataDir Dossier des données.
 * @returns {object} État partagé du dépôt.
 */
function createState(dataDir) {
    const usersDir = path.join(dataDir, 'users');
    mkdirSync(usersDir, { recursive: true });

    return { usersDir, emailIndex: null, codeIndex: null };
}

/**
 * Construit le chemin du fichier associé à un pseudo.
 * @param {object} state État du dépôt.
 * @param {string} pseudo Pseudo de l'utilisateur.
 * @returns {string} Chemin du fichier JSON.
 */
function fileOf(state, pseudo) {
    return path.join(state.usersDir, `${encodeURIComponent(keyOf(pseudo))}.json`);
}

/**
 * Lit un utilisateur par son pseudo.
 * @param {object} state État du dépôt.
 * @param {string} pseudo Pseudo de l'utilisateur.
 * @returns {object|null} Utilisateur lu, ou null en cas d'échec.
 */
function get(state, pseudo) {
    try {
        return JSON.parse(readFileSync(fileOf(state, pseudo), 'utf8'));
    } catch {
        return null;
    }
}

/**
 * Lit tous les utilisateurs dont le fichier JSON est valide.
 * @param {object} state État du dépôt.
 * @returns {object[]} Utilisateurs lus dans l'ordre du dossier.
 */
function list(state) {
    const users = [];

    for (const filename of readdirSync(state.usersDir)) {
        if (!filename.endsWith('.json')) {
            continue;
        }

        try {
            users.push(JSON.parse(readFileSync(path.join(state.usersDir, filename), 'utf8')));
        } catch {
            /* fichier abîmé : ignoré */
        }
    }

    return users;
}

/**
 * Charge à la demande un index reliant une propriété au pseudo.
 * @param {object} state État du dépôt.
 * @param {string} indexName Nom de l'index dans l'état.
 * @param {string} property Nom de la propriété à indexer.
 * @returns {Map} Index demandé.
 */
function getIndex(state, indexName, property) {
    if (!state[indexName]) {
        state[indexName] = new Map();

        for (const user of list(state)) {
            if (user[property]) {
                state[indexName].set(user[property], user.pseudo);
            }
        }
    }

    return state[indexName];
}

/**
 * Enregistre un utilisateur puis met à jour ses index.
 * @param {object} state État du dépôt.
 * @param {object} user Utilisateur à enregistrer.
 * @returns {void} Aucun résultat.
 */
function save(state, user) {
    const filename = fileOf(state, user.pseudo);
    const temporaryFile = `${filename}.tmp`;

    writeFileSync(temporaryFile, JSON.stringify(user));
    renameSync(temporaryFile, filename);

    if (user.email) {
        getIndex(state, 'emailIndex', 'email').set(user.email, user.pseudo);
    }
    if (user.friendCode) {
        getIndex(state, 'codeIndex', 'friendCode').set(user.friendCode, user.pseudo);
    }
}

/**
 * Recherche un utilisateur par adresse électronique et vérifie sa valeur actuelle.
 * @param {object} state État du dépôt.
 * @param {string} email Adresse électronique recherchée.
 * @returns {object|null} Utilisateur correspondant, ou null.
 */
function getByEmail(state, email) {
    const pseudo = getIndex(state, 'emailIndex', 'email').get(email);
    const user = pseudo ? get(state, pseudo) : null;

    return user && user.email === email ? user : null;
}

/**
 * Recherche le pseudo associé à un code ami.
 * @param {object} state État du dépôt.
 * @param {string} code Code ami recherché.
 * @returns {string|undefined} Pseudo associé, s'il existe.
 */
function getByFriendCode(state, code) {
    return getIndex(state, 'codeIndex', 'friendCode').get(code);
}

/**
 * Vérifie la présence d'un code ami dans l'index.
 * @param {object} state État du dépôt.
 * @param {string} code Code ami recherché.
 * @returns {boolean} Présence du code.
 */
function hasFriendCode(state, code) {
    return getIndex(state, 'codeIndex', 'friendCode').has(code);
}

/**
 * Supprime le fichier d'un utilisateur.
 * @param {object} state État du dépôt.
 * @param {string} pseudo Pseudo de l'utilisateur.
 * @returns {void} Aucun résultat.
 */
function deleteUser(state, pseudo) {
    return rmSync(fileOf(state, pseudo));
}

/**
 * Assemble le dépôt JSON des utilisateurs.
 * @param {string} dataDir Dossier des données.
 * @returns {object} Fonctions du dépôt liées à son état.
 */
export function createUserRepo(dataDir) {
    const state = createState(dataDir);

    return {
        get: get.bind(null, state),
        getByEmail: getByEmail.bind(null, state),
        getByFriendCode: getByFriendCode.bind(null, state),
        hasFriendCode: hasFriendCode.bind(null, state),
        list: list.bind(null, state),
        save: save.bind(null, state),
        delete: deleteUser.bind(null, state),
    };
}
