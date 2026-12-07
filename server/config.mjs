// Réglages du serveur, lus dans l'environnement (alwaysdata fournit PORT et IP).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Dossier du projet (jeu-cartes/). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Jeu construit par build-web.mjs, servi tel quel. */
export const DIST = path.join(ROOT, 'dist');

/** Données des joueurs (comptes, salons, journal). */
export const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');

/** Type de stockage : 'json' (fichiers) ; voir repositories/index.mjs. */
export const STORE = process.env.STORE || 'json';

export const PORT = Number(process.env.PORT || 8100);
export const HOST = process.env.IP || '0.0.0.0';

/** Préfixe d'URL quand le site est servi sous un chemin (ex. « domaine/crepuscule »). */
export const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');

/** Adresse publique du site, pour les liens des e-mails (sinon déduite de la requête). */
export const SITE_URL = process.env.SITE_URL || '';

/** Sessions ouvertes par compte (une par appareil). */
export const MAX_SESSIONS = 8;
