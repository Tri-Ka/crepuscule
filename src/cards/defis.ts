// Cartes EXCLUSIVES du mode Défi : une légendaire par peuple, gagnée en remportant le défi « dur » de ce peuple
// (src/challenges.ts). Introuvables en pack, en légendaire offerte et dans les decks tirés au hasard.
// Même barème que les autres légendaires (node src/check.ts).

import { builder } from './helpers.ts';

const H = builder('humains'), O = builder('orcs'), SQ = builder('squelettes'), EL = builder('elfes'), NA = builder('nains'), DE = builder('demons');
const FE = builder('fees'), SA = builder('sauriens'), PI = builder('pirates'), DR = builder('dragons');

export const DEFIS = [
  H.creature('roi_archers', 'Le Roi des archers', 6, 4, 5, { tags: ['archer'], onPlay: [{ t: 'hitAllEnemies', n: 1 }, { t: 'hitEnemy', n: 2 }] }),
  O.creature('gorbag', 'Gorbag Cogne-Tout', 6, 7, 5, { tags: ['brute'], kw: ['raid', 'perforant'] }),
  SQ.creature('grand_liche', 'Le Grand Liche', 6, 3, 5, { tags: ['sorcier'], onPlay: [{ t: 'reviveFromGrave', n: 2 }] }),
  EL.creature('arbre_ancien', 'L’Arbre-Ancien', 6, 4, 7, { tags: ['druide'], kw: ['rempart'], onPlay: [{ t: 'healHeart', n: 2 }] }),
  NA.creature('colosse_runes', 'Le Colosse des runes', 6, 5, 7, { tags: ['golem'], kw: ['armure', 'rempart'] }),
  DE.creature('archiduc', 'L’Archiduc des abîmes', 6, 6, 5, { tags: ['demon'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
  FE.creature('oberonne', 'Obéronne, reine des songes', 6, 4, 5, { tags: ['fee'], onPlay: [{ t: 'sleepAllEnemies' }] }),
  SA.creature('grand_croc', 'Le Grand Croc', 6, 6, 6, { tags: ['croco'], kw: ['venin'] }),
  PI.creature('capitaine_fantome', 'Le Capitaine fantôme', 6, 5, 5, { tags: ['fantome'], kw: ['raid'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
  DR.creature('wyrm_origines', 'Le Wyrm des origines', 6, 7, 7, { tags: ['dragon'], kw: ['raid'] }),
];
export const STORY_CARDS = [H.creature('defenseur_hautemure', 'Le Défenseur de Hautemure', 6, 4, 7, { tags: ['soldat'], kw: ['rempart'], onPlay: [{ t: 'healHeart', n: 2 }] }), H.creature('passeuse_nuit', 'La Passeuse de nuit', 3, 2, 4, { tags: ['soldat'], kw: ['rempart'] })];
STORY_CARDS.push(O.creature('etendard_cendres', 'Le Khan couronné', 6, 6, 5, { tags: ['brute'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }), O.creature('gardienne_braises', 'La Gardienne des esprits', 3, 2, 4, { tags: ['brute'], kw: ['rempart'] }));
STORY_CARDS.push(SQ.creature('serment_general', 'Le Porte-Serment', 6, 3, 5, { tags: ['sorcier'], onPlay: [{ t: 'reviveFromGrave', n: 2 }] }), SQ.creature('gardienne_tombes', 'La Veilleuse des tombes', 3, 2, 4, { tags: ['mortvivant'], kw: ['rempart'] }));
STORY_CARDS.push(EL.creature('trait_astre', 'Le Trait des astres', 6, 4, 7, { tags: ['archer'], kw: ['rempart'], onPlay: [{ t: 'healHeart', n: 2 }] }), EL.creature('arc_aurore', 'L’Arc de l’aurore', 3, 2, 4, { tags: ['archer'], kw: ['rempart'] }));
STORY_CARDS.push(NA.creature('rempart_profondeurs', 'Le Marteau des profondeurs', 6, 5, 7, { tags: ['nain'], kw: ['armure', 'rempart'] }), NA.creature('marteau_braise', 'Le Forgeron des braises', 3, 2, 4, { tags: ['nain'], kw: ['rempart'] }));
export const EXCLUSIVE = new Set([...DEFIS, ...STORY_CARDS].map((c) => c.id));
export const RARITY_DEFIS = { ...Object.fromEntries([...DEFIS, STORY_CARDS[0]].map((c) => [c.id, 'legendaire' as const])), h_passeuse_nuit: 'rare' as const, o_etendard_cendres: 'legendaire' as const, o_gardienne_braises: 'rare' as const, sq_serment_general: 'legendaire' as const, sq_gardienne_tombes: 'rare' as const, na_rempart_profondeurs: 'legendaire' as const, na_marteau_braise: 'rare' as const, el_trait_astre: 'legendaire' as const, el_arc_aurore: 'rare' as const };
