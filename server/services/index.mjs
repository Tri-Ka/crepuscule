import { createSaveService } from './save-service.mjs';
import { createProfileService } from './profile-service.mjs';

export function createServices(repos) {
  const save = createSaveService({ repos });
  const profile = createProfileService({ repos, save });
  return { save, profile };
}
