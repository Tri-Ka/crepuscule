// Donne ou retire le rôle admin d'un compte, en ligne de commande (pour le tout premier admin, ensuite l'espace admin suffit).
//   node server/role.mjs <pseudo> admin     → admin
//   node server/role.mjs <pseudo> joueur    → joueur
//   node server/role.mjs                    → liste des admins
// DATA_DIR comme le serveur (par défaut : ./data à côté de server/).

import { readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USERS = path.join(process.env.DATA_DIR || path.join(ROOT, 'data'), 'users');
const [pseudo, role] = process.argv.slice(2);

if (!pseudo) {
  const admins = readdirSync(USERS).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(path.join(USERS, f), 'utf8'))).filter((u) => u.role === 'admin').map((u) => u.pseudo);
  console.log(admins.length ? `Admins : ${admins.join(', ')}` : 'Aucun admin.');
  process.exit(0);
}
if (role !== 'admin' && role !== 'joueur') { console.error('Usage : node server/role.mjs <pseudo> admin|joueur'); process.exit(1); }
const file = path.join(USERS, `${encodeURIComponent(pseudo.normalize('NFC').toLowerCase())}.json`);
let u;
try { u = JSON.parse(readFileSync(file, 'utf8')); } catch { console.error(`Compte « ${pseudo} » introuvable.`); process.exit(1); }
if (role === 'admin') u.role = 'admin'; else delete u.role;
writeFileSync(`${file}.tmp`, JSON.stringify(u));
renameSync(`${file}.tmp`, file);
console.log(`${u.pseudo} : ${role}.`);
