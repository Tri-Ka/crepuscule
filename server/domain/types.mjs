/**
 * @typedef {object} User Compte enregistré et données de session associées.
 * @property {string} pseudo Pseudo du compte.
 * @property {string} [email] Adresse de courriel.
 * @property {string} [salt] Sel du mot de passe.
 * @property {string} [hash] Hash du mot de passe.
 * @property {Array<{t: string, at: number}>} [tokens] Sessions actives.
 * @typedef {object} Room Salon de jeu enregistré.
 * @property {string} code Code du salon.
 * @typedef {{u: User, secret: string}} Session Compte authentifié et secret de session.
 * @typedef {{error?: string, data?: object}} ServiceResult Résultat métier ou code d’erreur.
 */
export {};
