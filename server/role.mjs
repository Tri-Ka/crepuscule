// Donne ou retire le rôle admin d’un compte en ligne de commande.
//   node server/role.mjs <pseudo> admin     → admin
//   node server/role.mjs <pseudo> joueur    → joueur
//   node server/role.mjs                    → liste des admins
// DATA_DIR comme le serveur (par défaut : ./data à côté de server/).

import { DATA } from './config.mjs';
import { createRepos } from './repositories/index.mjs';

const repos = createRepos('json', DATA);
const [pseudo, role] = process.argv.slice(2);

if (!pseudo) {
    const admins = repos.users
        .list()
        .filter((u) => u.role === 'admin')
        .map((u) => u.pseudo);
    console.log(admins.length ? `Admins : ${admins.join(', ')}` : 'Aucun admin.');
    process.exit(0);
}
if (role !== 'admin' && role !== 'joueur') {
    console.error('Usage : node server/role.mjs <pseudo> admin|joueur');
    process.exit(1);
}
const u = repos.users.get(pseudo);
if (!u) {
    console.error(`Compte « ${pseudo} » introuvable.`);
    process.exit(1);
}
if (role === 'admin') {
    u.role = 'admin';
} else {
    delete u.role;
}
repos.users.save(u);
console.log(`${u.pseudo} : ${role}.`);
