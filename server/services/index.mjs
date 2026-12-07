// Assemblage des services du serveur.
import { createAdminService } from './admin-service.mjs';
import { createAuthService } from './auth-service.mjs';
import { createSaveService } from './save-service.mjs';
import { createProfileService } from './profile-service.mjs';
import { createFriendService } from './friend-service.mjs';
import { createRankingService } from './ranking-service.mjs';
import { createEventService } from './event-service.mjs';
import { createRoomService } from './room-service.mjs';

/**
 * Crée les services.
 * @param {object} repos Dépôts.
 * @returns {object} Services assemblés.
 */
export function createServices(repos) {
    const auth = createAuthService({ repos });
    const save = createSaveService({ repos });
    const profile = createProfileService({ repos, save });
    const ranking = createRankingService({ repos });
    const event = createEventService({ repos, ranking });
    let friend;
    const room = createRoomService({
        repos,
        ranking,
        prepareInvite: (...args) => friend.prepare(...args),
    });
    friend = createFriendService({ repos, rooms: room });
    return {
        save,
        profile,
        ranking,
        event,
        room,
        auth,
        admin: createAdminService({ repos, profile, save, auth }),
        friend,
    };
}
