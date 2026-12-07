// Assemblage des services du serveur.
import { createAuthService } from './auth-service.mjs';
import { createSaveService } from './save-service.mjs';
import { createProfileService } from './profile-service.mjs';
import { createFriendService } from './friend-service.mjs';

/**
 * Crée les services.
 * @param {object} repos Dépôts.
 * @param {object} rooms Fonctions de salon.
 * @returns {object} Services assemblés.
 */
export function createServices(repos, rooms) {
  const save = createSaveService({ repos });
  const profile = createProfileService({ repos, save });
  return { save, profile, auth: createAuthService({ repos }), friend: createFriendService({ repos, rooms }) };
}
