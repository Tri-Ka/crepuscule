// Composition et démarrage du serveur du jeu.
import http from 'node:http';
import { DATA, PORT, BASE, HOST } from './config.mjs';
import { createRepos } from './repositories/index.mjs';
import { createServices } from './services/index.mjs';
import { createRouter } from './http/router.mjs';
import { initMail } from './mail.mjs';

const repos = createRepos(undefined, DATA);
const services = createServices(repos);
initMail(DATA);

// La migration précède l'ouverture du serveur.
try {
    await services.ranking.migrateTrophies();
} catch (error) {
    console.error('migration trophées :', error?.message ?? error);
}

http.createServer(createRouter(services, BASE)).listen(PORT, HOST, () => {
    console.log(`Crépuscule : http://${HOST}:${PORT}  (données : ${DATA})`);
});
