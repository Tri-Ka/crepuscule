// Serveur du jeu (Node 22.18+ : lit directement le moteur TypeScript de src/, aucune dépendance npm).
// Sert le jeu construit (dist/) et l'API des comptes, amis, parties en ligne et de l'admin.
// Lancement : node server/index.mjs   (réglages : voir config.mjs ; organisation : voir ARCHITECTURE.md)

import http from 'node:http';
import { BASE, DATA, HOST, MAX_SESSIONS, PORT, STORE } from './config.mjs';
import { createRouter } from './http/router.mjs';
import { initMail } from './mail.mjs';
import { createRepos } from './repositories/index.mjs';
import { createServices } from './services/index.mjs';

initMail(DATA);

const repos = createRepos(STORE, DATA);
const services = createServices(repos, { maxSessions: MAX_SESSIONS });

// cartes modifiées dans l'espace admin : appliquées avant la première partie
try {
    await services.cards.load();
} catch (error) {
    console.error('cartes modifiées :', error?.message ?? error);
}

// textes corrigés dans l'espace admin : versions du code mises à jour, corrections publiées pour le jeu
try {
    await services.texts.load();
    await services.campaigns.load();
} catch (error) {
    console.error('textes corrigés :', error?.message ?? error);
}

try {
    await services.ranking.migrateOnce();
    await services.economy.migrateOnce();
} catch (error) {
    console.error('migration trophées :', error?.message ?? error);
}

http.createServer(createRouter(services, BASE)).listen(PORT, HOST, () => {
    console.log(`Crépuscule : http://${HOST}:${PORT}  (données : ${DATA})`);
});
