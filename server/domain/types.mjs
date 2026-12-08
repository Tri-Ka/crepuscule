// Formes des données manipulées par le serveur (documentation seulement : aucun code ici).
// Les autres fichiers y font référence avec `import('../domain/types.mjs').User`.

/**
 * Compte d'un joueur, tel qu'il est stocké.
 *
 * @typedef {object} User
 * @property {string} pseudo            Pseudo affiché (la casse d'origine est conservée).
 * @property {string} [email]           Adresse e-mail, en minuscules.
 * @property {boolean} [emailOk]        Adresse confirmée par code.
 * @property {boolean} [guest]          Compte invité : ni adresse ni mot de passe connu, retrouvé seulement par sa session.
 * @property {string} salt              Sel du mot de passe (hexadécimal).
 * @property {string} hash              Empreinte scrypt du mot de passe (hexadécimal).
 * @property {string} created           Date d'inscription (ISO).
 * @property {'admin'} [role]           Absent pour un joueur ordinaire.
 * @property {{ at: string, by: string, reason: string }} [banned]  Suspension en cours.
 * @property {string} [lastSeen]        Dernière visite (ISO).
 * @property {string} [lastIp]          Adresse de la dernière visite.
 * @property {{ t: string, at: number, seen?: number }[]} tokens  Sessions ouvertes (secret, ouverture, dernière visite).
 * @property {Record<string, string>|null} save    Sauvegarde du jeu (clés du localStorage du navigateur).
 * @property {number} [saveVer]         Version de la sauvegarde (augmente à chaque écriture).
 * @property {string} [savedAt]         Date de la dernière sauvegarde (ISO).
 * @property {string} [friendCode]      Code d'ami à 5 caractères.
 * @property {string[]} [friends]       Pseudos des amis.
 * @property {string[]} [friendIn]      Demandes d'ami reçues.
 * @property {string[]} [friendOut]     Demandes d'ami envoyées.
 * @property {number} [trophies]        Trophées actuels.
 * @property {number} [bestTrophies]    Record de trophées.
 * @property {number} [rankedGames]     Parties classées jouées en ligne.
 * @property {object[]} [ranked]        Parties classées en ligne des dernières 24 h.
 * @property {{ at: number, delta: number }[]} [botRanked]  Parties classées contre l'ordinateur des dernières 24 h.
 * @property {string} [secretQ]         Question secrète.
 * @property {string} [secretA]         Empreinte de la réponse secrète.
 * @property {Record<string, string>} [claims]  Récompenses uniques déjà touchées (clé → date), notées par le serveur.
 * @property {import('../../src/game/stats-core.ts').Stats} [stats]  Compteurs des hauts faits tenus par le serveur.
 * @property {number} [tz]              Décalage horaire du joueur en minutes (Date.getTimezoneOffset).
 * @property {string} [secretSalt]      Sel de la réponse secrète.
 * @property {Record<string, MailCode>} [codes]  Codes envoyés par e-mail, par usage ('verify', 'reset').
 */

/**
 * Code à 6 chiffres envoyé par e-mail (seule son empreinte est gardée).
 *
 * @typedef {object} MailCode
 * @property {string} salt   Sel de l'empreinte.
 * @property {string} h      Empreinte du code.
 * @property {number} exp    Date d'expiration (ms).
 * @property {number} tries  Essais faux déjà faits.
 * @property {number} sent   Date d'envoi (ms).
 */

/**
 * Salon d'une partie en ligne.
 *
 * @typedef {object} Room
 * @property {string} code      Code à 5 caractères.
 * @property {'waiting'|'mulligan'|'playing'|'done'|'declined'|'cancelled'} status
 * @property {{ pseudo: string, faction: string, hero: string, deck: string[] }[]} players  Hôte puis invité.
 * @property {[number, number]|null} seats   Place de chaque joueur (la place 0 commence).
 * @property {object|null} g                 État de la partie (moteur du jeu).
 * @property {{ seat: number, action: object, timeout?: boolean }[]} actions  Coups joués, dans l'ordre.
 * @property {number} version                Nombre de coups joués (sert à la synchronisation).
 * @property {number} created                Date de création (ms).
 * @property {number} [updated]              Dernière écriture (ms).
 */

/**
 * Session reconnue à partir de l'en-tête Authorization.
 *
 * @typedef {object} Session
 * @property {User} user     Compte connecté.
 * @property {string} secret Secret de la session utilisée.
 */

/**
 * Résultat d'une opération de service : des données, ou un code d'erreur que le contrôleur traduit.
 *
 * @typedef {object} ServiceResult
 * @property {object} [data]    Corps de la réponse en cas de succès.
 * @property {string} [error]   Code d'erreur (clé de la table d'erreurs du contrôleur).
 * @property {object} [extra]   Champs ajoutés tels quels à la réponse d'erreur (ex. `{ ver }`).
 * @property {object} [params]  Valeurs insérées dans le message d'erreur (ex. `{ pseudo }`).
 */

export {};
