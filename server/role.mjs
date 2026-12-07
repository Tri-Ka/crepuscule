// Donne ou retire le rôle admin d'un compte, en ligne de commande (pour le tout premier admin ;
// ensuite, l'espace admin suffit). DATA_DIR comme le serveur (par défaut : ./data à côté de server/).
//   node server/role.mjs <pseudo> admin     → admin
//   node server/role.mjs <pseudo> joueur    → joueur
//   node server/role.mjs                    → liste des admins

import { DATA, STORE } from './config.mjs';
import { createRepos } from './repositories/index.mjs';

const { users } = createRepos(STORE, DATA);
const [pseudo, role] = process.argv.slice(2);

if (!pseudo) {
    const admins = (await users.list()).filter((user) => user.role === 'admin').map((user) => user.pseudo);

    console.log(admins.length ? `Admins : ${admins.join(', ')}` : 'Aucun admin.');
    process.exit(0);
}

if (role !== 'admin' && role !== 'joueur') {
    console.error('Usage : node server/role.mjs <pseudo> admin|joueur');
    process.exit(1);
}

const user = await users.get(pseudo);

if (!user) {
    console.error(`Compte « ${pseudo} » introuvable.`);
    process.exit(1);
}

if (role === 'admin') {
    user.role = 'admin';
} else {
    delete user.role;
}

await users.save(user);
console.log(`${user.pseudo} : ${role}.`);
