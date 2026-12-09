// Planches de l'extension « Grand Horizon » (complétion des peuples à 300 cartes) et des cartes existantes
// rhabillées en clins d'œil pop culture (src/cards/references.ts). Écrit un prompt complet et un manifeste par
// planche 3 × 3, sans toucher aux planches déjà générées.
// Usage (depuis le dossier du jeu) :
//   node art/prompts/cartes-horizon.mjs
//   node art/generer-planches.mjs planche-horizon --parallele 3
import fs from 'node:fs';
import { writeSheets } from './planches.mjs';

const { ART_HORIZON } = await import('../../src/cards/horizon.ts');
const { ART_REFERENCES } = await import('../../src/cards/references.ts');

/** Préfixe d'identifiant de carte → peuple (pour regrouper les rhabillages par planche de peuple). */
const PEUPLE_DU_PREFIXE = {
    h: 'humains',
    o: 'orcs',
    sq: 'squelettes',
    el: 'elfes',
    na: 'nains',
    de: 'demons',
    fe: 'fees',
    sa: 'sauriens',
    pi: 'pirates',
    dr: 'dragons',
};

/** Consigne ajoutée à chaque prompt : les références restent des clins d'œil, jamais des copies. */
const CONSIGNE_REFERENCES = `
Certaines cases contiennent un clin d'œil à une œuvre connue (Seigneur des Anneaux, Marvel, Star Wars, Pirates des
Caraïbes, Game of Thrones) : le reproduire par la pose, la situation ou un objet, transposé dans le style et le peuple
du jeu. Ne jamais copier un personnage trait pour trait, ni un costume, un logo ou un visage d'acteur.
Univers strictement heroic fantasy médiéval : aucun anachronisme (pas de chapeau moderne, fedora, lunettes de soleil,
électricité, moteur, laser, arme à feu moderne, robot, vêtement contemporain). Une référence moderne se transpose en
équivalent médiéval-fantastique (magie, runes, mécanique de bois, de cuivre et de vapeur pour les Nains seulement).
Tout voyageur, marchand, paysan ou passant porte une tenue médiévale : cape à capuche ou chaperon, tunique, braies,
bâton de marche, besace ou baluchon de toile ; jamais de sac à dos, de chapeau de randonneur, de chapeau mou ni de
vêtement moderne.
`;

/**
 * Écrit les planches d'une liste d'illustrations et ajoute la consigne sur les références à chaque prompt.
 *
 * @param {string} prefixe début du nom des planches
 * @param {[string, string][]} art illustrations [id, « Nom : description »]
 * @returns {string[]} noms des planches écrites
 */
function planches(prefixe, art) {
    const tags = writeSheets(prefixe, art);
    for (const tag of tags) fs.appendFileSync(`art/prompts/${tag}.txt`, CONSIGNE_REFERENCES);
    return tags;
}

const tags = [];
for (const [peuple, art] of Object.entries(ART_HORIZON)) tags.push(...planches(`planche-horizon-${peuple}`, art));

const refsParPeuple = {};
for (const entree of ART_REFERENCES) {
    const peuple = PEUPLE_DU_PREFIXE[entree[0].split('_')[0]];
    (refsParPeuple[peuple] ??= []).push(entree);
}
for (const [peuple, art] of Object.entries(refsParPeuple)) tags.push(...planches(`planche-horizon-refs-${peuple}`, art));

console.log(`${tags.length} planches :`);
console.log(tags.join('\n'));
