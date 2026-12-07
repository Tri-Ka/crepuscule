// Lecture des requêtes et réponses JSON communes aux contrôleurs.
import { MAX_SAVE } from '../config.mjs';

/**
 * Choisit le message selon la langue demandée.
 * @param {object} req Requête HTTP.
 * @param {string} fr Message français.
 * @param {string} en Message anglais.
 * @returns {string} Message choisi.
 */
export const tr = (req, fr, en) => (String(req.headers['x-lang'] ?? '').toLowerCase() === 'en' ? en : fr);

/**
 * Envoie une réponse JSON sans mise en cache.
 * @param {object} res Réponse HTTP.
 * @param {number} code Statut HTTP.
 * @param {object} body Corps de la réponse.
 * @returns {void} Aucun résultat.
 */
export const send = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

/**
 * Lit et décode le corps JSON d'une requête.
 * @param {object} req Requête HTTP.
 * @returns {Promise<object>} Corps décodé.
 */
export function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_SAVE + 4096) {
        reject(new Error('trop gros'));
        req.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('JSON invalide'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Extrait l'adresse du client.
 * @param {object} req Requête HTTP.
 * @returns {string} Première adresse transmise.
 */
export const ipOf = (req) => (req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '')
  .toString().split(',')[0].trim();

function identifyAgent(agent, candidates) {
  return candidates.find(([pattern]) => pattern.test(agent))?.[1] ?? '?';
}

/**
 * Décrit brièvement l'appareil du client.
 * @param {object} req Requête HTTP.
 * @returns {string} Navigateur et système d'exploitation.
 */
export function deviceOf(req) {
  const agent = String(req.headers['user-agent'] ?? '');
  const os = identifyAgent(agent, [
    [/iPhone|iPad/, 'iOS'], [/Android/, 'Android'], [/Windows/, 'Windows'],
    [/Mac OS X/, 'macOS'], [/Linux/, 'Linux'],
  ]);
  const browser = identifyAgent(agent, [
    [/Edg\//, 'Edge'], [/Firefox\//, 'Firefox'], [/Chrome\//, 'Chrome'], [/Safari\//, 'Safari'],
  ]);
  return `${browser} · ${os}`;
}
