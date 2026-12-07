// Configuration et chemins du serveur.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');
export const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
export const PORT = Number(process.env.PORT || 8100);
export const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
export const HOST = process.env.IP || '0.0.0.0';
export const MAX_SAVE = 256 * 1024;
export const MAX_TOKENS = 8;
