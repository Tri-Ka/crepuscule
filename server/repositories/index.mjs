// Point d'entrée du stockage. C'est le SEUL endroit qui sait où vivent les données.
//
// Aujourd'hui : des fichiers JSON (repositories/json/). Pour passer à une base de données :
//   1. écrire repositories/sql/ avec les mêmes méthodes que les contrats ci-dessous ;
//   2. l'ajouter dans createRepos() ;
//   3. lancer le serveur avec STORE=sql.
// Rien d'autre ne change : les services appellent toujours les repositories avec `await`, une implémentation
// peut donc renvoyer des valeurs (fichiers) ou des promesses (base de données).

import { JsonUserRepo } from './json/user-repo.mjs';
import { JsonRoomRepo } from './json/room-repo.mjs';
import { createEventRepo } from './json/event-repo.mjs';
import { createSaveHistoryRepo } from './json/save-history-repo.mjs';
import { createFlagRepo } from './json/flag-repo.mjs';

/**
 * Comptes des joueurs.
 *
 * @typedef {object} UserRepo
 * @property {(pseudo: string) => User|null} get                  Compte par pseudo (sans tenir compte de la casse).
 * @property {(email: string) => User|null} getByEmail            Compte par adresse e-mail (déjà normalisée).
 * @property {(code: string) => string|undefined} pseudoByFriendCode  Pseudo du joueur qui a ce code d'ami.
 * @property {() => User[]} list                                  Tous les comptes.
 * @property {(user: User) => void} save                          Crée ou remplace le compte.
 * @property {(pseudo: string) => void} delete                    Supprime le compte.
 */

/**
 * Salons des parties en ligne.
 *
 * @typedef {object} RoomRepo
 * @property {(code: string) => Room|null} get   Salon par code. Renvoie toujours le même objet pour un même code
 *                                               (les attentes longues des joueurs partagent cet objet).
 * @property {(room: Room) => void} save         Crée ou remplace le salon.
 * @property {(code: string) => void} delete     Supprime le salon.
 */

/**
 * Journal des événements.
 *
 * @typedef {object} EventRepo
 * @property {(type: string, pseudo: string, details?: object) => void} log  Ajoute un événement daté.
 * @property {(visit: (event: object) => boolean|void, options?: { since?: string }) => void} scan
 *           Parcourt du plus récent au plus ancien ; `visit` renvoie false pour arrêter.
 * @property {(filters: { pseudo?: string, types?: string[], offset?: number, limit?: number }) =>
 *           { events: object[], total: number }} query  Une page d'événements filtrés.
 * @property {(type: string) => object[]} listOldestFirst  Tous les événements d'un type, du plus ancien au plus récent.
 */

/**
 * Copies de sauvegarde avant remplacement.
 *
 * @typedef {object} SaveHistoryRepo
 * @property {(user: User) => void} keep  Garde une copie de la sauvegarde actuelle du compte.
 */

/**
 * Marqueurs d'opérations uniques.
 *
 * @typedef {object} FlagRepo
 * @property {(name: string) => boolean} has
 * @property {(name: string) => void} set
 */

/**
 * @typedef {import('../domain/types.mjs').User} User
 * @typedef {import('../domain/types.mjs').Room} Room
 *
 * @typedef {object} Repos
 * @property {UserRepo} users
 * @property {RoomRepo} rooms
 * @property {EventRepo} events
 * @property {SaveHistoryRepo} saveHistory
 * @property {FlagRepo} flags
 */

/**
 * Crée tous les repositories d'un type de stockage.
 *
 * @param {string} kind     'json' (seul disponible pour l'instant).
 * @param {string} dataDir  Dossier des données.
 * @returns {Repos}
 */
export function createRepos(kind, dataDir) {
    if (kind !== 'json') {
        throw new Error(`Type de stockage inconnu : ${kind}`);
    }

    return {
        users: new JsonUserRepo(dataDir),
        rooms: new JsonRoomRepo(dataDir),
        events: createEventRepo(dataDir),
        saveHistory: createSaveHistoryRepo(dataDir),
        flags: createFlagRepo(dataDir),
    };
}
