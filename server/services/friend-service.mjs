// Gestion des amis, de leur présence et des invitations en duel.
import { randomInt } from 'node:crypto';

const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
const ONLINE_MS = 40_000;
const INVITE_MS = 120_000;
const TRIES_MS = 10 * 60_000;

/**
 * Indique si une valeur diffère de la valeur exclue.
 * @param {*} excluded Valeur exclue.
 * @param {*} item Valeur examinée.
 * @returns {boolean} Vrai si la valeur est conservée.
 */
function differsFrom(excluded, item) {
    return item !== excluded;
}

/**
 * Indique si une entrée est encore valide.
 * @param {number} now Heure courante.
 * @param {number} lifetime Durée de validité.
 * @param {boolean} dated Présence d'une propriété at.
 * @param {*} entry Entrée examinée.
 * @returns {boolean} Vrai si l'entrée est active.
 */
function isActive(now, lifetime, dated, entry) {
    return now - (dated ? entry.at : entry) < lifetime;
}

/**
 * Tire un caractère du code ami.
 * @returns {string} Caractère aléatoire.
 */
function randomCodeCharacter() {
    return CODE_ABC[randomInt(CODE_ABC.length)];
}

/**
 * Compare deux statuts par présence puis par pseudo.
 * @param {object} first Premier statut.
 * @param {object} second Second statut.
 * @returns {number} Ordre des statuts.
 */
function compareStatus(first, second) {
    return Number(second.online) - Number(first.online) || first.pseudo.localeCompare(second.pseudo);
}

/**
 * Expose les informations publiques d'une invitation.
 * @param {object} invite Invitation enregistrée.
 * @returns {object} Expéditeur et code.
 */
function publicInvite(invite) {
    return { from: invite.from, code: invite.code };
}

/**
 * Vérifie le code d'une invitation.
 * @param {string} code Code recherché.
 * @param {object} invite Invitation examinée.
 * @returns {boolean} Vrai si les codes correspondent.
 */
function hasInviteCode(code, invite) {
    return invite.code === code;
}

/**
 * Vérifie que le code d'une invitation est différent.
 * @param {string} code Code exclu.
 * @param {object} invite Invitation examinée.
 * @returns {boolean} Vrai si les codes diffèrent.
 */
function hasOtherInviteCode(code, invite) {
    return invite.code !== code;
}

/**
 * Vérifie que l'expéditeur d'une invitation est différent.
 * @param {string} pseudo Expéditeur exclu.
 * @param {object} invite Invitation examinée.
 * @returns {boolean} Vrai si les expéditeurs diffèrent.
 */
function hasOtherSender(pseudo, invite) {
    return invite.from !== pseudo;
}

/**
 * Normalise un code ami.
 * @param {*} value Valeur à normaliser.
 * @returns {string} Code valide ou chaîne vide.
 */
function normalizeCode(value) {
    const code = String(value)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');

    return code.length === 5 ? code : '';
}

/**
 * Ajoute une valeur sans doublon.
 * @param {Array} list Liste initiale.
 * @param {*} value Valeur à ajouter.
 * @returns {Array} Nouvelle liste.
 */
function addValue(list, value) {
    return [...new Set([...(list ?? []), value])];
}

/**
 * Retire une valeur d'une liste.
 * @param {Array} list Liste initiale.
 * @param {*} value Valeur à retirer.
 * @returns {Array} Nouvelle liste.
 */
function removeValue(list, value) {
    return (list ?? []).filter(differsFrom.bind(null, value));
}

/**
 * Supprime les liens et demandes entre deux utilisateurs.
 * @param {object} user Premier utilisateur.
 * @param {object} target Second utilisateur.
 * @returns {void} Aucun résultat.
 */
function unlink(user, target) {
    user.friends = removeValue(user.friends, target.pseudo);
    target.friends = removeValue(target.friends, user.pseudo);
    user.friendIn = removeValue(user.friendIn, target.pseudo);
    target.friendOut = removeValue(target.friendOut, user.pseudo);
    user.friendOut = removeValue(user.friendOut, target.pseudo);
    target.friendIn = removeValue(target.friendIn, user.pseudo);
}

/**
 * Lie deux utilisateurs et efface leurs demandes.
 * @param {object} user Premier utilisateur.
 * @param {object} target Second utilisateur.
 * @returns {void} Aucun résultat.
 */
function link(user, target) {
    user.friends = addValue(user.friends, target.pseudo);
    target.friends = addValue(target.friends, user.pseudo);
    user.friendIn = removeValue(user.friendIn, target.pseudo);
    target.friendOut = removeValue(target.friendOut, user.pseudo);
    user.friendOut = removeValue(user.friendOut, target.pseudo);
    target.friendIn = removeValue(target.friendIn, user.pseudo);
}

/**
 * Élimine les entrées expirées d'une collection de listes.
 * @param {Map} collection Entrées par pseudo.
 * @param {number} now Heure courante.
 * @param {number} lifetime Durée de validité.
 * @param {boolean} dated Indique si les entrées possèdent une date at.
 * @returns {void} Aucun résultat.
 */
function purgeLists(collection, now, lifetime, dated) {
    for (const [pseudo, entries] of collection) {
        const active = entries.filter(isActive.bind(null, now, lifetime, dated));
        if (active.length) {
            collection.set(pseudo, active);
        } else {
            collection.delete(pseudo);
        }
    }
}

/**
 * Élimine les présences, invitations et tentatives expirées.
 * @param {object} state État du service.
 * @returns {void} Aucun résultat.
 */
function purge(state) {
    const now = Date.now();
    for (const [pseudo, entry] of state.presence) {
        if (now - entry.at >= ONLINE_MS) {
            state.presence.delete(pseudo);
        }
    }

    purgeLists(state.invites, now, INVITE_MS, true);
    purgeLists(state.codeTries, now, TRIES_MS, false);
}

/**
 * Garantit qu'un utilisateur possède un code ami unique.
 * @param {object} state Dépendances du service.
 * @param {object} user Utilisateur concerné.
 * @returns {Promise<string>} Code ami.
 */
async function ensureCode(state, user) {
    if (user.friendCode && (await state.repos.users.getByFriendCode(user.friendCode)) === user.pseudo) {
        return user.friendCode;
    }

    let code;
    do {
        code = normalizeCode(Array.from({ length: 5 }, randomCodeCharacter).join(''));
    } while (await state.repos.users.hasFriendCode(code));

    user.friendCode = code;
    await state.repos.users.save(user);
    return code;
}

/**
 * Calcule le statut de présence d'un pseudo.
 * @param {object} state État du service.
 * @param {string} pseudo Pseudo recherché.
 * @returns {object} Statut de présence.
 */
function status(state, pseudo) {
    const entry = state.presence.get(pseudo);
    const online = !!entry && Date.now() - entry.at < ONLINE_MS;

    return { pseudo, online, inGame: online && entry.where === 'game' };
}

/**
 * Recherche les invitations encore actives.
 * @param {object} state État et dépendances du service.
 * @param {string} pseudo Destinataire.
 * @returns {Promise<Array>} Invitations actives.
 */
async function activeInvites(state, pseudo) {
    const active = [];
    for (const invite of state.invites.get(pseudo) ?? []) {
        if (Date.now() - invite.at < INVITE_MS && (await state.repos.rooms.get(invite.code))?.status === 'waiting') {
            active.push(invite);
        }
    }

    state.invites.set(pseudo, active);
    return active;
}

/**
 * Met à jour la présence et retourne les informations d'amitié.
 * @param {object} state État et dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} options Emplacement courant.
 * @returns {Promise<object>} Amis, demandes et invitations.
 */
async function friends(state, user, { where = 'menu' }) {
    state.presence.set(user.pseudo, { at: Date.now(), where: where === 'game' ? 'game' : 'menu' });
    const active = await activeInvites(state, user.pseudo);

    return {
        code: await ensureCode(state, user),
        friends: (user.friends ?? []).map(status.bind(null, state)).sort(compareStatus),
        incoming: user.friendIn ?? [],
        outgoing: user.friendOut ?? [],
        invites: active.map(publicInvite),
    };
}

/**
 * Recherche le propriétaire d'un code et limite les essais invalides.
 * @param {object} state État et dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {*} code Code recherché.
 * @returns {Promise<object>} Pseudo trouvé ou erreur.
 */
async function findCodeOwner(state, user, code) {
    const now = Date.now();
    const tries = (state.codeTries.get(user.pseudo) ?? []).filter(isActive.bind(null, now, TRIES_MS, false));
    if (tries.length >= 20) {
        return { error: 'tries' };
    }

    const normalized = normalizeCode(code);
    const owner = normalized ? await state.repos.users.getByFriendCode(normalized) : undefined;
    if (!owner) {
        state.codeTries.set(user.pseudo, [...tries, now]);
        return { error: 'code' };
    }
    if (owner === user.pseudo) {
        return { error: 'own_code' };
    }

    return { pseudo: owner };
}

/**
 * Enregistre deux utilisateurs dans leur ordre initial.
 * @param {object} state Dépendances du service.
 * @param {object} user Premier utilisateur.
 * @param {object} target Second utilisateur.
 * @returns {Promise<void>} Fin des écritures.
 */
async function savePair(state, user, target) {
    await state.repos.users.save(user);
    await state.repos.users.save(target);
}

/**
 * Accepte une demande d'amitié existante.
 * @param {object} state Dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} target Utilisateur visé.
 * @returns {Promise<object>} Résultat ou erreur.
 */
async function acceptFriend(state, user, target) {
    if (!(user.friendIn ?? []).includes(target.pseudo)) {
        return { error: 'no_request' };
    }

    link(user, target);
    await savePair(state, user, target);
    return { ok: true, state: 'ami', pseudo: target.pseudo };
}

/**
 * Crée ou accepte une demande d'amitié.
 * @param {object} state Dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} target Utilisateur visé.
 * @param {string} action Action demandée.
 * @returns {Promise<object>} Résultat ou erreur.
 */
async function addFriend(state, user, target, action) {
    if ((user.friends ?? []).includes(target.pseudo)) {
        return { ok: true, state: 'ami', pseudo: target.pseudo };
    }
    if (action === 'accept' || (user.friendIn ?? []).includes(target.pseudo)) {
        return acceptFriend(state, user, target);
    }
    if ((target.friendIn ?? []).length >= 50) {
        return { error: 'too_many_requests' };
    }

    target.friendIn = addValue(target.friendIn, user.pseudo);
    user.friendOut = addValue(user.friendOut, target.pseudo);
    await savePair(state, user, target);
    return { ok: true, state: 'demande', pseudo: target.pseudo };
}

/**
 * Retire localement les références à un utilisateur absent.
 * @param {object} state Dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {string} pseudo Pseudo à retirer.
 * @returns {Promise<object>} Résultat de l'opération.
 */
async function removeMissingFriend(state, user, pseudo) {
    user.friends = removeValue(user.friends, pseudo);
    user.friendIn = removeValue(user.friendIn, pseudo);
    user.friendOut = removeValue(user.friendOut, pseudo);
    await state.repos.users.save(user);
    return { ok: true };
}

/**
 * Applique une action d'amitié à un utilisateur existant.
 * @param {object} state Dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} target Utilisateur visé.
 * @param {string} action Action demandée.
 * @returns {Promise<object>} Résultat ou erreur.
 */
async function applyFriendAction(state, user, target, action) {
    if (!target || target.pseudo === user.pseudo) {
        return { error: 'pseudo' };
    }
    if (action === 'add' || action === 'accept') {
        return addFriend(state, user, target, action);
    }
    if (action === 'refuse' || action === 'remove') {
        unlink(user, target);
        await savePair(state, user, target);
        return { ok: true };
    }

    return { error: 'action' };
}

/**
 * Recherche la cible et traite une action d'amitié.
 * @param {object} state État et dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} options Action, pseudo et code fournis.
 * @returns {Promise<object>} Résultat ou erreur.
 */
async function friend(state, user, { action = '', pseudo = '', code = '' }) {
    let name = String(pseudo).trim();
    if (action === 'add') {
        const result = await findCodeOwner(state, user, code);
        if (result.error) {
            return result;
        }
        name = result.pseudo;
    }

    const target = PSEUDO_RE.test(name) ? await state.repos.users.get(name) : null;
    if (!target && (action === 'remove' || action === 'refuse')) {
        return removeMissingFriend(state, user, name);
    }

    return applyFriendAction(state, user, target, action);
}

/**
 * Vérifie que le destinataire peut recevoir une invitation.
 * @param {object} state État du service.
 * @param {object} user Utilisateur courant.
 * @param {string} pseudo Pseudo du destinataire.
 * @returns {object|null} Erreur éventuelle.
 */
function validateInvite(state, user, pseudo) {
    if (!(user.friends ?? []).includes(pseudo)) {
        return { error: 'not_friend' };
    }

    const entry = state.presence.get(pseudo);
    if (!entry || Date.now() - entry.at >= ONLINE_MS) {
        return { error: 'offline', pseudo };
    }
    if (entry.where === 'game') {
        return { error: 'in_game', pseudo };
    }

    return null;
}

/**
 * Crée et journalise une invitation en duel.
 * @param {object} state État et dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} options Destinataire, deck et héros.
 * @returns {Promise<object>} Salon public ou erreur.
 */
async function invite(state, user, { pseudo = '', deck, hero }) {
    const name = String(pseudo).trim();
    const validationError = validateInvite(state, user, name);
    if (validationError) {
        return validationError;
    }
    const error = await state.rooms.checkDeck(deck, hero);
    if (error) {
        return { error };
    }

    const room = await state.rooms.makeRoom(user, deck, hero);
    state.invites.set(name, [
        ...(state.invites.get(name) ?? []).filter(hasOtherSender.bind(null, user.pseudo)),
        { from: user.pseudo, code: room.code, at: Date.now() },
    ]);
    await state.repos.events.log('invite', user.pseudo, { to: name });
    return { data: await state.rooms.pub(room, user.pseudo) };
}

/**
 * Refuse une invitation et met à jour son salon si nécessaire.
 * @param {object} state État et dépendances du service.
 * @param {object} user Utilisateur courant.
 * @param {object} options Code du salon.
 * @returns {Promise<object>} Résultat de l'opération.
 */
async function decline(state, user, { code = '' }) {
    const normalized = String(code).toUpperCase();
    const mine = (state.invites.get(user.pseudo) ?? []).find(hasInviteCode.bind(null, normalized));
    state.invites.set(
        user.pseudo,
        (state.invites.get(user.pseudo) ?? []).filter(hasOtherInviteCode.bind(null, normalized)),
    );

    const room = mine ? await state.repos.rooms.get(normalized) : null;
    if (room && room.status === 'waiting') {
        room.status = 'declined';
        room.declinedBy = user.pseudo;
        await state.rooms.saveRoom(room);
    }

    return { ok: true };
}

/**
 * Prolonge une invitation avant son utilisation.
 * @param {object} state État du service.
 * @param {string} pseudo Destinataire.
 * @param {string} code Code du salon.
 * @returns {Promise<boolean>} Présence de l'invitation.
 */
async function prepare(state, pseudo, code) {
    const invitation = (state.invites.get(pseudo) ?? []).find(hasInviteCode.bind(null, code));
    if (!invitation) {
        return false;
    }

    invitation.at = Date.now();
    return true;
}

/**
 * Assemble le service des amis et initialise son nettoyage périodique.
 * @param {object} deps Dépôts et fonctions de salon.
 * @returns {object} Service des amis.
 */
export function createFriendService({ repos, rooms }) {
    const state = { repos, rooms, presence: new Map(), invites: new Map(), codeTries: new Map() };
    setInterval(purge.bind(null, state), INVITE_MS).unref();

    return {
        friends: friends.bind(null, state),
        friend: friend.bind(null, state),
        invite: invite.bind(null, state),
        decline: decline.bind(null, state),
        prepare: prepare.bind(null, state),
    };
}
