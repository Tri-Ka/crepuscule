// Contrat : les appelants utiliseront await ; les méthodes peuvent renvoyer des promesses.
// users : get(pseudo) et getByEmail(email) → compte ou null ; getByFriendCode(code) → pseudo ou undefined ;
// hasFriendCode(code) → booléen ; list() → comptes ; save(compte), delete(pseudo) → rien.
// rooms : get(code) → salon ou null ; cached(code) → salon ou undefined ;
// save(salon), delete(code) → rien ; cache(salon) → cache.
// events : log(type, pseudo, détails) → rien ; query(filtres) → { events, total } ;
// playerTotals(pseudo), playerGameStats(pseudo), stats(jours) → bilan ;
// campaignStats(), challengeStats(), eventsAsc(type) → listes.
// saveHistory : keep(compte) → rien. flags : has(nom) → booléen ; set(nom) → rien.
import { createUserRepo } from './json/user-repo.mjs';
import { createRoomRepo } from './json/room-repo.mjs';
import { createEventRepo } from './json/event-repo.mjs';
import { createSaveHistoryRepo } from './json/save-history-repo.mjs';
import { createFlags } from './json/flags.mjs';

export function createRepos(kind = process.env.STORE || 'json', dataDir) {
    if (kind !== 'json') throw new Error(`Type de stockage inconnu : ${kind}`);
    return {
        users: createUserRepo(dataDir),
        rooms: createRoomRepo(dataDir),
        events: createEventRepo(dataDir),
        saveHistory: createSaveHistoryRepo(dataDir),
        flags: createFlags(dataDir),
    };
}
