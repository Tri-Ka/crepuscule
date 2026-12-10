// Point d'entrée du stockage. C'est le SEUL endroit qui sait où vivent les données.
//
// Aujourd'hui : des fichiers JSON (repositories/json/). Pour passer à une base de données :
//   1. écrire repositories/sql/ avec les mêmes méthodes que les contrats ci-dessous ;
//   2. l'ajouter dans createRepos() ;
//   3. lancer le serveur avec STORE=sql.
// Rien d'autre ne change : toutes les méthodes renvoient des promesses et les services les attendent avec `await`.
//
// RÈGLE COMMUNE « un seul objet par compte et par salon » : tant qu'un compte (ou un salon) sert, get() renvoie
// le même objet à toutes les requêtes. Les services modifient cet objet puis appellent save() : deux requêtes
// simultanées sur le même compte ne peuvent donc pas s'écraser. Une implémentation SQL doit garder ce cache
// (ou poser de vrais verrous) pour conserver cette garantie.

import { JsonUserRepo } from './json/user-repo.mjs';
import { JsonRoomRepo } from './json/room-repo.mjs';
import { createEventRepo } from './json/event-repo.mjs';
import { createSaveHistoryRepo } from './json/save-history-repo.mjs';
import { createFlagRepo } from './json/flag-repo.mjs';
import { createCardRepo } from './json/card-repo.mjs';
import { createTextRepo } from './json/text-repo.mjs';
import { createCampaignRepo } from './json/campaign-repo.mjs';
import { DIST } from '../config.mjs';

/**
 * Comptes des joueurs.
 *
 * @typedef {object} UserRepo
 * @property {(pseudo: string) => Promise<User|null>} get         Compte par pseudo (sans tenir compte de la casse).
 *                                                                Même objet pour un même compte tant qu'il sert.
 * @property {(email: string) => Promise<User|null>} getByEmail   Compte par adresse e-mail (déjà normalisée).
 * @property {(code: string) => Promise<string|undefined>} pseudoByFriendCode  Pseudo du joueur qui a ce code d'ami.
 * @property {() => Promise<User[]>} list                         Tous les comptes (pour lire : classement, admin).
 * @property {(user: User) => Promise<void>} save                 Crée ou remplace le compte.
 * @property {(pseudo: string) => Promise<void>} delete           Supprime le compte.
 */

/**
 * Salons des parties en ligne.
 *
 * @typedef {object} RoomRepo
 * @property {(code: string) => Promise<Room|null>} get  Salon par code. Renvoie toujours le même objet pour un même
 *                                                       code (les attentes longues des joueurs partagent cet objet).
 * @property {(room: Room) => Promise<void>} save        Crée ou remplace le salon.
 * @property {(code: string) => Promise<void>} delete    Supprime le salon.
 * @property {() => Promise<string[]>} codes             Codes de tous les salons enregistrés.
 */

/**
 * Journal des événements.
 *
 * @typedef {object} EventRepo
 * @property {(type: string, pseudo: string, details?: object) => Promise<void>} log  Ajoute un événement daté
 *           (les appelants n'attendent pas : le journal ne doit jamais ralentir une réponse).
 * @property {(visit: (event: object) => boolean|void, options?: { since?: string }) => Promise<void>} scan
 *           Parcourt du plus récent au plus ancien ; `visit` renvoie false pour arrêter.
 * @property {(filters: { pseudo?: string, types?: string[], offset?: number, limit?: number }) =>
 *           Promise<{ events: object[], total: number }>} query  Une page d'événements filtrés.
 * @property {(type: string) => Promise<object[]>} listOldestFirst  Tous les événements d'un type, du plus ancien
 *           au plus récent.
 */

/**
 * Copies de sauvegarde avant remplacement.
 *
 * @typedef {object} SaveHistoryRepo
 * @property {(user: User) => Promise<void>} keep  Garde une copie de la sauvegarde actuelle du compte (figée dès
 *           l'appel : l'appelant peut remplacer la sauvegarde sans attendre la fin de l'écriture).
 */

/**
 * Marqueurs d'opérations uniques.
 *
 * @typedef {object} FlagRepo
 * @property {(name: string) => Promise<boolean>} has
 * @property {(name: string) => Promise<void>} set
 */

/**
 * Cartes modifiées dans l'espace admin (modifications et illustrations envoyées).
 *
 * @typedef {object} CardRepo
 * @property {() => Promise<Record<string, object>>} loadOverrides       Toutes les modifications (id → modification).
 * @property {(overrides: Record<string, object>) => Promise<void>} saveOverrides  Remplace toutes les modifications.
 * @property {(id: string, images: { large: Buffer, small: Buffer }) => Promise<void>} saveArt  Illustration WebP.
 * @property {(id: string) => Promise<void>} deleteArt                   Retire l'illustration envoyée.
 * @property {() => Promise<Record<string, string[]>>} loadLabels        Étiquettes de l'admin (id → étiquettes).
 * @property {(labels: Record<string, string[]>) => Promise<void>} saveLabels  Remplace toutes les étiquettes.
 * @property {() => Promise<Record<string, string>>} loadVisuals       Visuels remplacés (clé → version).
 * @property {(visuals: Record<string, string>) => Promise<void>} saveVisuals  Remplace la liste des visuels.
 * @property {(key: string, image: Buffer) => Promise<void>} saveVisual  Image WebP d'un visuel.
 * @property {(key: string) => Promise<void>} deleteVisual             Retire l'image d'un visuel.
 */

/**
 * Textes du jeu corrigés depuis l'admin.
 *
 * @typedef {object} TextRepo
 * @property {() => Promise<object[]>} loadCatalog                      Textes du code (dist/textes.json).
 * @property {() => Promise<Record<string, object>>} loadPatches        Corrections (id → correction).
 * @property {(patches: Record<string, object>) => Promise<void>} savePatches
 * @property {() => Promise<Record<string, { key: string, x: number }>>} loadVersions  Version du code de chaque texte.
 * @property {(versions: Record<string, object>) => Promise<void>} saveVersions
 */

/**
 * Campagnes réglées depuis l'admin.
 *
 * @typedef {object} CampaignRepo
 * @property {() => Promise<Record<string, object>>} load                    Campagnes (id → CampaignDef).
 * @property {(campaigns: Record<string, object>) => Promise<void>} save
 * @property {(key: string, image: Buffer) => Promise<void>} saveArt        Image d'une campagne (WebP).
 * @property {(key: string) => Promise<void>} deleteArt
 * @property {(file: string, sound: Buffer) => Promise<void>} saveSound   Son d'un texte (mp3 ou ogg).
 * @property {(file: string) => Promise<void>} deleteSound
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
 * @property {CardRepo} cards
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
        cards: createCardRepo(dataDir),
        texts: createTextRepo(dataDir, DIST),
        campaigns: createCampaignRepo(dataDir),
    };
}
