// PIRATES — faction complète (150 cartes à collectionner + jetons).
// Identité : abordage (Raid), pillage (défausse adverse), butin (pioche), canons au Cœur, moussaillons invoqués
// et « équipage au complet » (bonus quand le plateau est plein). Peu d'Armure, de Rempart et de soins : ils doivent
// gagner vite. Barème : une créature de coût c ≈ 2c+1 points de stats ; mots-clés et effets se paient en points.
//
// Chaque carte est déclarée en une ligne par C / S / X : id, nom FR, nom EN, stats / effets, description d'illustration
// et drapeaux (b = carte de base, r = rare, l = légendaire, f = pleine illustration, g = carte d'or).

import type { Card, Effect, Rarity } from '../types.ts';
import type { Hero } from '../heroes.ts';
import { L } from '../i18n.ts';
import { atk, builder, grow, hp } from './helpers.ts';
import type { CreatureOpts } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

export const NAMES_EN_PIRATES: Record<string, string> = { pi_x_garde: 'Guard Sailor' };
Object.assign(NAMES_EN, NAMES_EN_PIRATES);

export const BASIC_PIRATES = new Set<string>();
export const RARITY_PIRATES: Record<string, 'rare' | 'legendaire'> = {};
export const FULL_ART_PIRATES = new Set<string>();
export const FULL_GOLD_PIRATES = new Set<string>();
export const ART_PIRATES: [string, string][] = [];

const { creature, spell, summoned, sid } = builder('pirates');

function reg(id: string, fr: string, en: string, art: string, flags: string, sortArt = false) {
  NAMES_EN_PIRATES[id] = en; NAMES_EN[id] = en;
  ART_PIRATES.push([id, `${fr}${sortArt ? ' (sort)' : ''} : ${art}`]);
  if (flags.includes('b')) BASIC_PIRATES.add(id);
  if (flags.includes('r')) RARITY_PIRATES[id] = 'rare';
  if (flags.includes('l')) RARITY_PIRATES[id] = 'legendaire';
  if (flags.includes('f')) FULL_ART_PIRATES.add(id);
  if (flags.includes('g')) { FULL_ART_PIRATES.add(id); FULL_GOLD_PIRATES.add(id); }
}
const P = 'pirate';
/** Réglage fin de l'équilibrage : bonus de stats par palier de coût (les dormeurs ont déjà de grosses stats). */
const BUMP_H = (cost: number, o: CreatureOpts) => (o.sleeps ? (cost >= 3 ? 1 : 0) : cost < 2 ? 0 : 1);
const BUMP_A = (cost: number, o: CreatureOpts) => (o.sleeps || cost < 4 ? 0 : 1);
/** Créature : id, nom FR, nom EN, coût, ATQ, PV, options, illustration, drapeaux. */
const C = (id: string, fr: string, en: string, cost: number, a: number, h: number, o: CreatureOpts, art: string, flags = ''): Card => {
  reg(`pi_${id}`, fr, en, art, flags);
  return creature(id, fr, cost, a + BUMP_A(cost, o), h + BUMP_H(cost, o), o);
};
/** Sort. */
const S = (id: string, fr: string, en: string, cost: number, target: 'none' | 'enemy' | 'ally', fx: Effect[], art: string, flags = ''): Card => {
  reg(`pi_s_${id}`, fr, en, art, flags, true);
  return spell(id, fr, cost, target, fx);
};
/** Jeton invoqué. */
const X = (id: string, fr: string, en: string, a: number, h: number, o: CreatureOpts, art: string): Card => {
  reg(`pi_x_${id}`, fr, en, art, '');
  return summoned(id, fr, a, h, o);
};
const sum = (id: string, n = 1): Effect => ({ t: 'summon', id: sid(id), n });

// ----- jetons (hors deck), définis avant les cartes qui les invoquent -----
const MOUSSAILLON = X('moussaillon', 'Moussaillon', 'Cabin Boy', 1, 1, { tags: [P, 'moussaillon'] },
  "Moussaillon : tout petit mousse en marinière trop grande, qui frotte le pont avec une brosse plus grande que lui, un seau sur la tête.");
const PERROQUET = X('perroquet', 'Perroquet pillard', 'Pillaging Parrot', 1, 1, { tags: ['bete', 'perroquet'], kw: ['raid'] },
  "Perroquet pillard : perroquet rouge et bleu en piqué qui arrache le tricorne d'un orc et crie « Au voleur ! » à pleine voix.");
const SINGE = X('singe', 'Singe de bord', 'Ship Monkey', 2, 1, { tags: ['bete'] },
  "Singe de bord : petit singe en gilet rayé qui se balance au gréement, une banane dans une main et un coutelas dans l'autre.");
const RAT = X('rat', 'Rat de cale', 'Bilge Rat', 1, 1, { tags: ['bete'] },
  "Rat de cale : gros rat moustachu en bandeau rouge qui grignote un biscuit de marin dur comme la pierre, une dent cassée.");
const FANTOME = X('fantome', 'Matelot fantôme', 'Ghost Sailor', 2, 1, { tags: [P, 'fantome'], kw: ['raid'] },
  "Matelot fantôme : matelot translucide et bleuté qui traverse la coque en riant, sa jambe de bois flotte quelques centimètres plus loin.");

export const PIRATES: Card[] = [
  MOUSSAILLON, PERROQUET, SINGE, RAT, FANTOME,

  // ===== COÛT 1 : créatures =====
  C('mousse', 'Mousse du bord', 'Ship’s Boy', 1, 2, 1, { tags: [P, 'moussaillon'] },
    "Mousse du bord : gamin à grosse tête et bandeau de travers qui brandit un coutelas de cuisine plus grand que son bras, une dent en moins.", 'b'),
  C('rat_cale', 'Rat de la cale', 'Hold Rat', 1, 1, 2, { tags: ['bete'] },
    "Rat de la cale : rat joufflu en foulard à pois qui sort d'un tonneau de biscuits, une miette de fromage sur la moustache.", 'b'),
  C('gamin_quais', 'Gamin des quais', 'Dockside Urchin', 1, 1, 1, { tags: [P], kw: ['raid'] },
    "Gamin des quais : petit voyou en chemise rayée qui saute du ponton sur le pont d'un navire, une pomme volée dans chaque main.", ''),
  C('perroquet_espion', 'Perroquet espion', 'Spy Parrot', 1, 1, 1, { tags: ['bete', 'perroquet'], onPlay: [{ t: 'draw', n: 1 }] },
    "Perroquet espion : perroquet vert à lunette de poche collée à l'œil, perché sur une vergue, qui note tout dans un petit carnet.", 'b'),
  C('vigie_novice', 'Vigie novice', 'Rookie Lookout', 1, 1, 1, { tags: [P, 'vigie'], onPlay: [{ t: 'hitEnemy', n: 1 }] },
    "Vigie novice : jeune pirate dans un nid-de-pie qui jette sa longue-vue sur la tête d'un ennemi en criant « Terre ! » par erreur.", 'b'),
  C('apprenti_canonnier', 'Apprenti canonnier', 'Cannon Apprentice', 1, 1, 1, { tags: [P, 'canonnier'], scaling: [atk(1, { c: 'back' })] },
    "Apprenti canonnier : gamin au visage noirci de suie qui allume un minuscule canon, les yeux fermés et les mains sur les oreilles.", ''),
  C('singe_chapardeur', 'Singe chapardeur', 'Pilfering Monkey', 1, 1, 1, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] },
    "Singe chapardeur : singe à tricorne qui détale avec une bourse bien remplie, une pièce d'or lui tombe de la bouche.", ''),
  C('marmiton', 'Marmiton du bord', 'Galley Boy', 1, 1, 1, { tags: [P, 'cuisinier'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] },
    "Marmiton du bord : petit mousse en toque trop grande qui verse une soupe fumante dans les gamelles de ses voisins, une chaussette flotte dedans.", ''),
  C('matelot_ivre', 'Matelot ivre', 'Drunken Sailor', 1, 1, 1, { tags: [P], scaling: [atk(1, { c: 'night' })] },
    "Matelot ivre : matelot rouge comme une tomate qui chante à tue-tête, une bouteille de rhum vide en guise de bâton de marche, de petites étoiles autour de la tête.", ''),
  C('novice_abordage', "Novice de l'abordage", 'Boarding Novice', 1, 1, 1, { tags: [P, 'moussaillon'], scaling: [atk(1, { c: 'adjTag', tag: 'moussaillon' })] },
    "Novice de l'abordage : jeune pirate qui se cache derrière un moussaillon plus costaud, un grappin tordu à la main, le regard déterminé.", ''),
  C('mousquetaire_recrue', 'Mousquetaire de fortune', 'Makeshift Musketeer', 1, 1, 1, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })] },
    "Mousquetaire de fortune : pirate maigrichon qui tient un énorme mousquet rafistolé avec de la ficelle, le recul le fait reculer de trois pas.", ''),
  C('coq_bord', 'Coq de bord', 'Ship’s Rooster', 1, 1, 1, { tags: ['bete'], grow: [grow('atk', 1, 'day')] },
    "Coq de bord : coq fier en bicorne perché sur la proue, qui chante si fort au lever du soleil que les voiles se gonflent.", ''),
  C('pirate_nuit', 'Pirate de la nuit noire', 'Midnight Pirate', 1, 3, 2, { tags: [P], sleeps: 'day' },
    "Pirate de la nuit noire : pirate aux énormes cernes, enroulé dans un hamac, une lanterne éteinte au bec, qui ronfle pendant que le soleil tape.", ''),
  C('sirene_apprentie', 'Sirène des bas-fonds', 'Shallow Mermaid', 1, 1, 2, { tags: ['sirene'] },
    "Sirène des bas-fonds : petite sirène à queue verte qui sort la tête de l'eau avec un crabe sur la tête, boudeuse, les bras croisés.", ''),
  C('baril_rhum', 'Baril de rhum', 'Rum Barrel', 1, 1, 2, { tags: ['objet'], onDeath: [{ t: 'buffAllies', atk: 1, hp: 0 }] },
    "Baril de rhum : tonneau à moustache et gros yeux ronds qui roule sur le pont en laissant couler une traînée de rhum, des pirates le suivent à quatre pattes.", ''),
  C('pirate_manchot', 'Pirate manchot', 'One-Armed Pirate', 1, 1, 1, { tags: [P], scaling: [atk(1, { c: 'front' })] },
    "Pirate manchot : pirate au crochet de fer brillant qui se gratte le nez avec, l'autre manche vide noué dans son dos, regard fier.", ''),
  C('bosco_novice', 'Bosco novice', 'Junior Bosun', 1, 1, 1, { tags: [P], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] },
    "Bosco novice : jeune maître d'équipage qui siffle dans un sifflet bien trop aigu, tous les chiens du port hurlent.", ''),

  // ===== COÛT 1 : sorts =====
  S('butin', 'Butin !', 'Loot!', 1, 'none', [{ t: 'draw', n: 2 }],
    "gros pirate qui ouvre un coffre débordant de pièces, de bijoux et de cartes à jouer, les yeux en forme de pièces d'or.", 'b'),
  S('coup_sabre', 'Coup de sabre', 'Cutlass Slash', 1, 'enemy', [{ t: 'hitTarget', n: 2 }],
    "pirate à bandeau rouge qui lance un coup de sabre en croix, un orc coupé en deux tranches de moustache.", ''),
  S('tournee_rhum', 'Tournée de rhum', 'Round of Rum', 1, 'ally', [{ t: 'buffTarget', atk: 2, hp: 0 }],
    "tavernier qui fait glisser une chope de rhum mousseuse sur le pont jusqu'à un pirate qui la rattrape en plein vol, tout rouge d'enthousiasme.", ''),
  S('fumee_poudre', 'Fumée de poudre', 'Gunpowder Smoke', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }],
    "nuage noir de fumée de canon qui enveloppe un orc en toussant, ses yeux pleurent et son arme lui tombe des mains.", ''),

  // ===== COÛT 2 : créatures =====
  C('flibustier', 'Flibustier', 'Buccaneer', 2, 2, 3, { tags: [P, 'flibustier'] },
    "Flibustier : pirate costaud au tricorne emplumé et au gilet rayé, les mains sur les hanches, qui se tient droit comme un i sur le pont.", 'b'),
  C('ecumeur', 'Écumeur des mers', 'Sea Reaver', 2, 3, 2, { tags: [P, 'flibustier'] },
    "Écumeur des mers : pirate aux bras tatoués d'ancres, sabre entre les dents, qui escalade la coque d'un navire marchand en grimaçant.", ''),
  C('bosco', "Maître d'équipage", 'Bosun', 2, 1, 1, { tags: [P], onPlay: [sum('moussaillon')] },
    "Maître d'équipage : grand pirate à la voix de stentor qui appelle son moussaillon d'un coup de sifflet, le petit arrive en courant avec une serpillière.", 'b'),
  C('canonnier_bord', 'Canonnier de bord', 'Ship’s Gunner', 2, 1, 2, { tags: [P, 'canonnier'], onPlay: [{ t: 'hitEnemy', n: 2 }] },
    "Canonnier de bord : canonnier à gros nez rouge qui bourre son canon d'un coup de refouloir, le boulet traverse déjà la voile de l'ennemi.", 'b'),
  C('mousquetaire_pont', 'Mousquetaire du pont', 'Deck Musketeer', 2, 2, 2, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })] },
    "Mousquetaire du pont : tireur à moustache cirée qui vise par-dessus l'épaule d'un camarade, un perroquet lui souffle des conseils à l'oreille.", 'b'),
  C('abordeur', 'Abordeur', 'Boarder', 2, 2, 2, { tags: [P], kw: ['raid'] },
    "Abordeur : pirate qui s'élance au bout d'une corde en hurlant, sabre au clair, au-dessus du vide entre deux navires.", 'b'),
  C('pilleur_cales', 'Pilleur de cales', 'Hold Plunderer', 2, 1, 2, { tags: [P], onPlay: [{ t: 'discardEnemy', n: 1 }] },
    "Pilleur de cales : pirate maigre et sournois qui sort d'une trappe avec un sac plein des cartes qu'il a chipées dans la main d'un orc, un doigt sur les lèvres.", 'r'),
  C('cuistot_bord', 'Cuistot de bord', 'Ship’s Cook', 2, 1, 2, { tags: [P, 'cuisinier'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] },
    "Cuistot de bord : cuisinier rond comme un tonneau qui distribue des tranches de lard à ses voisins du bout de sa louche, une cuillère coincée dans le bonnet.", ''),
  C('singe_acrobate', 'Singe acrobate', 'Acrobat Monkey', 2, 2, 2, { tags: ['bete'], kw: ['raid'] },
    "Singe acrobate : singe en veste rouge qui saute d'une vergue à l'autre en tenant un sabre par la queue, un tricorne sur l'oreille.", 'r'),
  C('vigie_mat', 'Vigie du grand mât', 'Mainmast Lookout', 2, 1, 2, { tags: [P, 'vigie'], onPlay: [{ t: 'draw', n: 1 }] },
    "Vigie du grand mât : vigie en haut d'un mât minuscule qui scrute l'horizon à la longue-vue, un oiseau de mer fait son nid sur son chapeau.", ''),
  C('perroquet_chapardeur', 'Perroquet chapardeur', 'Thieving Parrot', 2, 1, 2, { tags: ['bete', 'perroquet'], kw: ['raid'] },
    "Perroquet chapardeur : grand perroquet rouge qui s'envole avec le chapeau d'un général ennemi, le général court derrière lui en moulinant des bras.", ''),
  C('matelot_pont', 'Matelot de pont', 'Deckhand', 2, 2, 2, { tags: [P], scaling: [atk(1, { c: 'adjTag', tag: P })] },
    "Matelot de pont : matelot au bonnet de laine qui frotte le pont d'une brosse à l'unisson avec ses voisins, tous au même rythme.", ''),
  C('chef_bordee', 'Chef de bordée', 'Watch Leader', 2, 1, 2, { tags: [P], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] },
    "Chef de bordée : pirate au porte-voix de fer-blanc qui crie des ordres, tous les marins derrière lui se redressent et gonflent le torse.", 'r'),
  C('tireur_mat', 'Tireur du mât', 'Masthead Marksman', 2, 1, 3, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })] },
    "Tireur du mât : mousquetaire perché dans les hunes, un pied sur la vergue, qui tire sur une cible loin en bas, sa pipe fumant au vent.", ''),
  C('boucanier', 'Boucanier', 'Boucanier', 2, 3, 2, { tags: [P, 'flibustier'] },
    "Boucanier : boucanier barbu en tablier de cuir qui brandit une cuisse de viande fumée comme une massue, des mouches autour de sa barbe.", ''),
  C('fier_a_bras', 'Fier-à-bras', 'Braggart', 2, 2, 2, { tags: [P], scaling: [atk(2, { c: 'full' })] },
    "Fier-à-bras : pirate bedonnant qui bombe le torse devant tout son équipage au complet, ses boutons de gilet sautent un à un.", ''),
  C('pirate_noctambule', 'Pirate noctambule', 'Night Owl Pirate', 2, 4, 4, { tags: [P], sleeps: 'day' },
    "Pirate noctambule : colosse en bonnet de nuit rayé qui dort debout, adossé au mât, une lanterne sur la tête, un petit « Zzz » flotte autour de lui.", 'r'),
  C('crabe_ponton', 'Crabe du ponton', 'Jetty Crab', 2, 1, 3, { tags: ['bete'] },
    "Crabe du ponton : énorme crabe rouge qui pince le pied d'un pirate sur un ponton de bois, le pirate saute à cloche-pied sur la planche.", ''),
  C('mouette_pilleuse', 'Mouette pillarde', 'Raiding Gull', 2, 2, 1, { tags: ['bete'], scaling: [atk(1, { c: 'day' })] },
    "Mouette pillarde : mouette qui plonge sur un pirate ahuri pour lui voler sa tranche de pain, les plumes en bataille.", ''),
  C('tonnelier', 'Tonnelier du bord', 'Ship’s Cooper', 2, 1, 2, { tags: [P], onDeath: [{ t: 'buffAllies', atk: 1, hp: 0 }] },
    "Tonnelier du bord : petit homme au tablier de cuir qui cogne un cerceau sur un tonneau avec un maillet, un seul de ses doigts est bleu.", ''),
  C('accordeoniste', 'Accordéoniste du bord', 'Shipboard Accordionist', 2, 1, 2, { tags: [P], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] },
    "Accordéoniste du bord : pirate qui joue d'un accordéon avec tant d'énergie que ses voisins dansent la gigue en tapant des pieds.", ''),
  C('forban', 'Forban', 'Ruffian', 2, 3, 1, { tags: [P], kw: ['raid'] },
    "Forban : pirate à la dent en or qui bondit par-dessus la rambarde d'un navire ennemi, un couteau entre les dents et l'autre à la ceinture.", ''),
  C('chat_bord', 'Chat de bord', 'Ship’s Cat', 2, 2, 1, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] },
    "Chat de bord : gros chat tigré en bandeau de pirate qui dort sur un rouleau de cordage, une souris lui grimpe sur la queue.", ''),
  C('cracheur_feu', 'Cracheur de feu', 'Fire-Spitter', 2, 2, 2, { tags: [P, 'cracheur'] },
    "Cracheur de feu : pirate de foire qui souffle une grande flamme depuis une bouteille de rhum, sa moustache a pris feu.", ''),
  C('matelot_spectral', 'Matelot spectral', 'Spectral Sailor', 2, 2, 3, { tags: [P, 'fantome'], sleeps: 'night' },
    "Matelot spectral : matelot bleuté translucide qui traverse un mât en sifflotant, ses bottes ne touchent pas le pont.", ''),
  C('bosco_malin', 'Gabier agile', 'Nimble Topman', 2, 2, 2, { tags: [P], scaling: [atk(1, { c: 'back' })] },
    "Gabier agile : pirate qui court sur la vergue les bras en croix, un pied en l'air, pendant que tout le monde retient son souffle en bas.", ''),
  C('mousse_jumeaux', 'Mousses jumeaux', 'Twin Cabin Boys', 2, 1, 1, { tags: [P, 'moussaillon'], onPlay: [sum('moussaillon')] },
    "Mousses jumeaux : deux mousses identiques en marinière qui se tiennent dos à dos avec le même coutelas, les yeux fermés.", ''),

  // ===== COÛT 2 : sorts =====
  S('pistolet', 'Coup de pistolet', 'Pistol Shot', 2, 'enemy', [{ t: 'hitTarget', n: 3 }],
    "pirate au chapeau de travers qui tire au pistolet sans regarder, un orc en fuite perd son casque avec un petit trou rond.", 'b'),
  S('rapine', 'Rapine', 'Rapine', 2, 'none', [{ t: 'discardEnemy', n: 1 }, { t: 'draw', n: 1 }],
    "pirate à capuchon qui fouille les poches d'un orc endormi et en sort un jeu de cartes qu'il glisse dans sa propre manche, un clin d'œil au spectateur.", 'r'),
  S('mutinerie', 'Mutinerie !', 'Mutiny!', 2, 'none', [sum('moussaillon', 2)],
    "deux moussaillons qui sortent d'un tonneau en hurlant « Mutinerie ! » avec des spatules, le capitaine en caleçon les regarde, la bouche ouverte.", ''),
  S('planche', 'La planche !', 'Walk the Plank!', 2, 'enemy', [{ t: 'killTargetIfHpLE', n: 3 }],
    "pirate qui pousse un gobelin au bout d'une planche avec la pointe de son sabre, au-dessus d'une mer grouillante de requins avec des serviettes autour du cou.", ''),
  S('abordage_s', 'À l’abordage !', 'Board Them!', 2, 'none', [{ t: 'buffAllies', atk: 1, hp: 0 }],
    "toute une bordée de pirates qui s'élance sur des cordes en hurlant, sabres brandis, au-dessus d'un fossé d'eau, le capitaine en tête.", 'r'),
  S('fouille', 'Fouille du navire', 'Ship Search', 2, 'enemy', [{ t: 'hitTarget', n: 1 }, { t: 'draw', n: 1 }],
    "pirate qui retourne une cale en jetant des tonneaux par-dessus son épaule, un rat lui mord le doigt, un coffre apparaît sous les planches.", ''),

  // ===== COÛT 3 : créatures =====
  C('flibustier_aguerri', 'Flibustier aguerri', 'Seasoned Buccaneer', 3, 3, 4, { tags: [P, 'flibustier'] },
    "Flibustier aguerri : vieux pirate balafré, une jambe de bois et un bandeau sur l'œil, qui repose ses mains sur le pommeau de son sabre en souriant.", 'b'),
  C('canonnier_tribord', 'Canonnier de tribord', 'Starboard Gunner', 3, 3, 2, { tags: [P, 'canonnier'], onPlay: [{ t: 'hitEnemy', n: 1 }] },
    "Canonnier de tribord : canonnier au visage barbouillé de poudre qui allume la mèche d'un canon trop gros, une main sur l'oreille, l'autre sur le chapeau.", 'b'),
  C('mousquetaire_elite', 'Mousquetaire d’élite', 'Elite Musketeer', 3, 3, 2, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })] },
    "Mousquetaire d'élite : tireur en habit rouge, plume au chapeau, qui fait tourner son mousquet sur un doigt avant de tirer, un trou net dans une voile adverse.", 'r'),
  C('sirene_envoutante', 'Sirène envoûtante', 'Enchanting Mermaid', 3, 2, 2, { tags: ['sirene'], onPlay: [{ t: 'sleepEnemy' }] },
    "Sirène envoûtante : sirène aux longs cheveux verts qui chante assise sur un rocher, un orc qui s'endort debout avec un sourire béat.", 'r'),
  C('forban_masque', 'Forban masqué', 'Masked Ruffian', 3, 3, 3, { tags: [P], kw: ['raid'] },
    "Forban masqué : pirate au loup de velours noir qui surgit d'un hublot, un coutelas dans chaque main, avec un air très content de lui.", ''),
  C('quartier_maitre', 'Quartier-maître', 'Quartermaster', 3, 2, 2, { tags: [P], onPlay: [{ t: 'draw', n: 1 }, { t: 'buffAdjacent', atk: 1, hp: 0 }] },
    "Quartier-maître : pirate en gilet brodé qui compte les pièces d'un coffre à l'aide d'un registre, ses voisins s'impatientent derrière lui.", 'b'),
  C('maitre_queux', 'Maître-queux', 'Head Cook', 3, 2, 3, { tags: [P, 'cuisinier'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }], scaling: [atk(1, { c: 'allyTag', tag: 'cuisinier' })] },
    "Maître-queux : chef cuisinier à grosse moustache qui tient une marmite gigantesque, des os de poisson dépassent de sa toque.", ''),
  C('harponneur', 'Harponneur', 'Harpooner', 3, 3, 3, { tags: [P], scaling: [atk(1, { c: 'front' })] },
    "Harponneur : géant barbu qui lance un harpon dans une vague, une botte de rechange accrochée au bout de la corde.", ''),
  C('vigie_hune', 'Vigie de la hune', 'Crow’s-Nest Lookout', 3, 2, 2, { tags: [P, 'vigie'], onPlay: [{ t: 'draw', n: 1 }, { t: 'hitEnemy', n: 1 }] },
    "Vigie de la hune : pirate qui se penche du nid-de-pie avec sa longue-vue et hurle « Voile à bâbord ! », un perroquet se cache dans la longue-vue.", ''),
  C('spectre_hollandais', 'Spectre du Hollandais', 'Dutchman’s Spectre', 3, 5, 5, { tags: [P, 'fantome'], sleeps: 'day' },
    "Spectre du Hollandais : pirate fantôme aux orbites vides qui flotte au-dessus d'une brume verte, sa jambe de bois fait de la fumée.", 'r'),
  C('soulard_belliqueux', 'Soulard belliqueux', 'Belligerent Drunk', 3, 3, 3, { tags: [P], scaling: [atk(1, { c: 'night' })] },
    "Soulard belliqueux : pirate rouge qui se bat avec une bouteille vide contre sa propre ombre, un perroquet se moque de lui depuis un tonneau.", ''),
  C('contrebandier', 'Contrebandier', 'Smuggler', 3, 2, 3, { tags: [P], onPlay: [{ t: 'discardEnemy', n: 1 }] },
    "Contrebandier : pirate en cape sombre qui glisse une carte dans sa manche pendant qu'un orc regarde ailleurs, un sac de contrebande dans l'autre main.", 'r'),
  C('freres_armes', "Frères d'armes", 'Brothers in Arms', 3, 2, 2, { tags: [P], scaling: [atk(1, { c: 'adjAlly' }), hp(1, { c: 'adjAlly' })] },
    "Frères d'armes : deux pirates bras dessus bras dessous qui trinquent avec leur gobelet, un troisième pirate s'incruste entre eux en chantant faux.", 'r'),
  C('rameur_galere', 'Galérien repenti', 'Reformed Galley Slave', 3, 2, 4, { tags: [P] },
    "Galérien repenti : colosse en haillons qui tient encore un morceau de chaîne et une rame brisée, un sourire jusqu'aux oreilles.", ''),
  C('cracheur_feu_grand', 'Grand cracheur de feu', 'Great Fire-Spitter', 3, 2, 3, { tags: [P, 'cracheur'], onPlay: [{ t: 'hitEnemy', n: 1 }] },
    "Grand cracheur de feu : saltimbanque à gros moustaches qui souffle une langue de feu qui roussit les plumes d'une mouette en plein vol.", ''),
  C('coffre_piege', 'Coffre piégé', 'Booby-Trapped Chest', 3, 2, 3, { tags: ['objet'], onDeath: [{ t: 'hitAllEnemies', n: 1 }] },
    "Coffre piégé : coffre au trésor aux dents pointues qui s'ouvre en grand sur une explosion de pièces et de petits boulets, un pirate recule en pleurant.", ''),
  C('navigateur', 'Navigateur', 'Navigator', 3, 2, 3, { tags: [P], onPlay: [{ t: 'draw', n: 1 }] },
    "Navigateur : pirate qui déroule une carte au trésor en travers du pont et la regarde à l'envers, sans lunettes, une croix rouge en travers du nez.", ''),
  C('fiere_lame', 'Fine lame', 'Fine Blade', 3, 4, 2, { tags: [P, 'flibustier'] },
    "Fine lame : escrimeur à moustache fine qui fait une pose avec son fleuret pendant qu'une rangée d'orcs applaudit sans savoir pourquoi.", ''),
  C('singe_canonnier', 'Singe canonnier', 'Gunner Monkey', 3, 2, 2, { tags: ['bete', 'canonnier'], onPlay: [{ t: 'hitEnemy', n: 2 }] },
    "Singe canonnier : singe en gilet rayé qui allume un canon avec une torche tenue au bout de la queue, le boulet sort avec une petite fumée en forme de banane.", ''),
  C('pirate_equipage', "Matelot de l'équipage", 'Crewmate', 3, 2, 2, { tags: [P], scaling: [atk(2, { c: 'full' }), hp(1, { c: 'full' })] },
    "Matelot de l'équipage : matelot à grand sourire qui serre la main de tous ses compagnons, six camarades rayés alignés derrière lui sur le pont.", ''),
  C('chercheur_tresor', 'Chasseur de trésor', 'Treasure Hunter', 3, 3, 2, { tags: [P], onPlay: [{ t: 'draw', n: 1 }] },
    "Chasseur de trésor : pirate couvert de sable qui sort d'un trou profond avec une pelle, un coffre à ses pieds, de la terre dans son chapeau.", ''),
  C('duelliste_pont', 'Duelliste du pont', 'Deck Duelist', 3, 3, 3, { tags: [P] },
    "Duelliste du pont : pirate au chapeau à plume qui salue son adversaire avec grâce, un pied sur un baril, la lame au clair.", ''),
  C('moussaillon_chef', 'Capitaine des mousses', 'Cabin-Boy Captain', 3, 1, 3, { tags: [P, 'moussaillon'], onPlay: [sum('moussaillon', 2)] },
    "Capitaine des mousses : gamin à tricorne de papier suivi de deux moussaillons en rang, qui brandit une épée en bois d'un air martial.", ''),
  C('perroquet_capitaine', 'Perroquet du capitaine', 'Captain’s Parrot', 3, 2, 2, { tags: ['bete', 'perroquet'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 1 }] },
    "Perroquet du capitaine : perroquet géant au bandeau noir qui se perche sur l'épaule d'un capitaine en lui chuchotant les mauvais ordres.", ''),
  C('ecumeur_noir', 'Écumeur de la nuit', 'Night Reaver', 3, 5, 3, { tags: [P], sleeps: 'day' },
    "Écumeur de la nuit : pirate à cape noire qui se cache sous une couverture à pois pendant la journée, ses chaussures dépassent.", ''),
  C('garde_tresor', 'Garde du trésor', 'Treasure Guard', 3, 2, 4, { tags: [P], scaling: [atk(1, { c: 'back' })] },
    "Garde du trésor : pirate en faction devant un coffre ouvert, qui compte les pièces une à une avec la langue entre les dents.", ''),
  C('cuistot_pirate', 'Cuistot flibustier', 'Buccaneer Cook', 3, 3, 3, { tags: [P, 'cuisinier'], scaling: [atk(1, { c: 'allyTag', tag: 'cuisinier' })] },
    "Cuistot flibustier : cuisinier à la louche en guise d'arme, qui poursuit un orc affamé autour d'un chaudron fumant.", ''),

  C('anne_rouge', 'Anne la Rouge', 'Red Anne', 3, 3, 3, { tags: [P, 'capitaine'], onPlay: [{ t: 'discardEnemy', n: 1 }, { t: 'draw', n: 1 }] },
    "Anne la Rouge : pirate rousse aux cheveux en flammes, tricorne rouge à plume blanche, sourire en coin, un sabre dans une main et une carte volée dans l'autre.", 'l'),
  C('barbe_tressee', 'Pirate à barbe tressée', 'Braided-Beard Pirate', 3, 3, 4, { tags: [P, 'flibustier'] },
    "Pirate à barbe tressée : pirate dont la barbe est nouée en trois tresses ornées de rubans rouges, un perroquet y a fait son nid.", ''),

  // ===== COÛT 3 : sorts =====
  S('bordee', 'Bordée', 'Broadside', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }],
    "navire pirate qui lâche une bordée complète, une rangée de boulets en pleine mer, des orcs qui éternuent à cause de la fumée.", ''),
  S('pillage', 'Pillage en règle', 'Proper Plundering', 3, 'none', [{ t: 'discardEnemy', n: 2 }],
    "pirates qui vident une malle de cartes dans un grand sac, l'orc qui regarde, dépité, un petit nuage de pluie au-dessus de sa tête.", 'r'),
  S('grappin', 'Coup de grappin', 'Grapple Hook', 3, 'enemy', [{ t: 'bounceTarget' }],
    "pirate qui lance un grappin et ramène une grosse brute de l'autre côté de la mer, comme un poisson accroché à une canne à pêche.", ''),
  S('tir_canon', 'Tir de canon', 'Cannon Shot', 3, 'enemy', [{ t: 'hitTarget', n: 4 }],
    "canon fumant qui tire un énorme boulet sur un ogre avec un grand « BOUM » en lettres rouges, le canonnier sourit, les oreilles bouchées.", ''),
  S('appel_equipage', "Appel de l'équipage", 'All Hands!', 3, 'none', [sum('moussaillon', 2), { t: 'draw', n: 1 }],
    "capitaine qui sonne une cloche de bord, deux moussaillons émergent des écoutilles en courant, un troisième roule hors d'un tonneau.", 'b'),
  S('grog', 'Ration de grog', 'Grog Ration', 3, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }],
    "pirates qui trinquent tous ensemble autour d'un tonneau, les muscles gonflés comme des ballons, un perroquet saoul tourne en rond.", ''),

  // ===== COÛT 4 : créatures =====
  C('flibustier_veteran', 'Flibustier vétéran', 'Veteran Buccaneer', 4, 4, 5, { tags: [P, 'flibustier'] },
    "Flibustier vétéran : pirate cabossé aux dizaines de cicatrices qui bâille largement en tenant son sabre émoussé, ses boutons pendent.", 'b'),
  C('canonnier_cale', 'Canonnier de la grand-cale', 'Lower-Deck Gunner', 4, 3, 4, { tags: [P, 'canonnier'], scaling: [atk(1, { c: 'back' })], onPlay: [{ t: 'hitEnemy', n: 2 }] },
    "Canonnier de la grand-cale : géant barbu sous un plafond bas qui pousse un énorme canon par une écoutille, le boulet est plus gros que sa tête.", 'r'),
  C('mousquetaire_royal', 'Mousquetaire de la Couronne', 'Crown Musketeer', 4, 4, 3, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })] },
    "Mousquetaire de la Couronne : mousquetaire déserteur en habit bleu froissé, un drapeau pirate brodé au dos, qui vise avec arrogance.", ''),
  C('sirene_chanteuse', 'Sirène chanteuse', 'Singing Mermaid', 4, 3, 4, { tags: ['sirene'], onPlay: [{ t: 'sleepEnemy' }] },
    "Sirène chanteuse : sirène aux lèvres rouges qui chante sur un récif en jouant d'une lyre en coquillage, des pirates ravis se bouchent les oreilles avec des bouchons.", ''),
  C('abordeur_chef', "Chef d'abordage", 'Boarding Chief', 4, 4, 3, { tags: [P], kw: ['raid'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] },
    "Chef d'abordage : pirate à la voix puissante qui pointe son sabre vers le navire ennemi, tous ses voisins ont les yeux brillants.", 'r'),
  C('pilleur_royal', 'Pilleur de la Couronne', 'Crown Plunderer', 4, 3, 4, { tags: [P], onPlay: [{ t: 'discardEnemy', n: 1 }, { t: 'draw', n: 1 }] },
    "Pilleur de la Couronne : pirate en habit noble volé, trop grand pour lui, qui compte son butin sur un lit à baldaquin installé sur le pont.", 'r'),
  C('charpentier', 'Charpentier de marine', 'Ship’s Carpenter', 4, 3, 5, { tags: [P], onPlay: [sum('moussaillon')] },
    "Charpentier de marine : géant à tablier de cuir qui cloue une planche, un moussaillon passe en courant avec un seau de clous.", ''),
  C('vigie_vautour', 'Vigie du Vautour', 'Vulture Lookout', 4, 3, 3, { tags: [P, 'vigie'], onPlay: [{ t: 'hitEnemy', n: 2 }, { t: 'draw', n: 1 }] },
    "Vigie du Vautour : vigie à lunette de cuivre perchée sur une vergue, qui pointe un doigt vers un orc et lui jette un boulet depuis son perchoir.", ''),
  C('capitaine_flotte', 'Capitaine de flotte', 'Fleet Captain', 4, 3, 4, { tags: [P, 'capitaine'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }, sum('moussaillon')] },
    "Capitaine de flotte : capitaine en manteau rouge qui pointe la mer du doigt, deux navires derrière lui, un moussaillon agite un drapeau minuscule.", ''),
  C('boucanier_geant', 'Boucanier géant', 'Giant Boucanier', 4, 5, 4, { tags: [P, 'flibustier'] },
    "Boucanier géant : colosse barbu qui porte un tonneau sous chaque bras, les pieds enfoncés dans le plancher qui craque.", ''),
  C('maitre_canonnier', 'Maître canonnier', 'Master Gunner', 4, 3, 3, { tags: [P, 'canonnier'], onPlay: [{ t: 'hurtHeart', n: 1 }, { t: 'hitEnemy', n: 1 }] },
    "Maître canonnier : canonnier vétéran qui vise le fort ennemi à travers une longue-vue, le boulet siffle à l'horizon, ses oreilles sont bouchées avec du coton.", 'r'),
  C('equipage_complet', 'Équipage au complet', 'Full Crew', 4, 3, 3, { tags: [P], scaling: [atk(3, { c: 'full' }), hp(2, { c: 'full' })] },
    "Équipage au complet : pirate fier devant six camarades alignés qui chantent à pleins poumons, la mer au crépuscule derrière eux.", 'r'),
  C('maitre_cuistot', 'Maître-cuistot', 'Master Cook', 4, 3, 4, { tags: [P, 'cuisinier'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] },
    "Maître-cuistot : cuisinier massif qui sert un banquet sur un tonneau, ses voisins gonflent à vue d'œil en mâchant, une saucisse dans chaque main.", ''),
  C('singe_maitre', 'Singe des hautes vergues', 'Rigging Ape', 4, 4, 3, { tags: ['bete'], kw: ['raid'] },
    "Singe des hautes vergues : gorille en gilet rayé qui se balance à une corde en brandissant un sabre dans chaque pied, un tricorne trop petit sur la tête.", ''),
  C('mutin', 'Mutin', 'Mutineer', 4, 4, 4, { tags: [P], scaling: [atk(1, { c: 'allyTag', tag: 'moussaillon' })] },
    "Mutin : pirate au front barré d'un bandeau noir qui brandit un drapeau « Plus de rhum ! » devant des moussaillons enthousiastes.", ''),
  C('galion_fantome', 'Capitaine fantôme', 'Ghost Captain', 4, 6, 6, { tags: [P, 'capitaine', 'fantome'], sleeps: 'day' },
    "Capitaine fantôme : capitaine translucide au manteau en lambeaux debout sur le pont d'un navire fantôme, ses yeux brillent dans la brume verte.", ''),
  C('marin_pille', 'Marin pillard', 'Raiding Mariner', 4, 4, 3, { tags: [P], kw: ['raid'], scaling: [atk(1, { c: 'night' })] },
    "Marin pillard : pirate à capuchon qui grimpe sur le pont ennemi sous un clair de lune, un sac à l'épaule et un sourire jusqu'aux oreilles.", ''),
  C('cuirassier_pont', 'Duelliste du capitaine', 'Captain’s Duelist', 4, 4, 4, { tags: [P], onPlay: [{ t: 'hitEnemy', n: 1 }] },
    "Duelliste du capitaine : escrimeur élégant qui désarme un orc d'un coup de pointe, l'épée de l'orc plantée dans un mât.", ''),
  C('perroquet_vengeur', 'Perroquet vengeur', 'Vengeful Parrot', 4, 3, 3, { tags: ['bete', 'perroquet'], kw: ['raid'], onDeath: [{ t: 'hurtHeart', n: 1 }] },
    "Perroquet vengeur : perroquet furieux aux plumes hérissées qui picore la perruque d'un général ennemi en hurlant des insultes.", ''),
  C('corsaire', 'Corsaire du roi', 'King’s Privateer', 4, 4, 4, { tags: [P], scaling: [atk(1, { c: 'allies' })] },
    "Corsaire du roi : pirate en uniforme officiel mal boutonné qui présente une lettre de marque comme un laissez-passer, le sceau est à l'envers.", ''),
  C('rhumier', 'Rhumier fou', 'Mad Rummer', 4, 3, 4, { tags: [P], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }, { t: 'draw', n: 1 }] },
    "Rhumier fou : pirate qui verse une bouteille de rhum dans la gorge d'un perroquet hilare et distribue des gobelets à tous ses voisins.", ''),

  // ===== COÛT 4 : sorts =====
  S('feu_volonte', 'Feu à volonté !', 'Fire at Will!', 4, 'enemy', [{ t: 'hitTarget', n: 3 }, { t: 'hurtHeart', n: 1 }],
    "rangée de canons qui crachent des flammes dans toutes les directions, un boulet touche une grosse brute, un autre le château du fond.", ''),
  S('assaut', 'Assaut général', 'All-Out Assault', 4, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }, { t: 'draw', n: 1 }],
    "tout l'équipage qui saute sur le pont ennemi, le capitaine au milieu, un perroquet derrière qui hurle « Pas de quartier ! ».", ''),
  S('tempete_s', 'Tempête de mer', 'Sea Storm', 4, 'none', [{ t: 'sleepAllEnemies' }],
    "énorme vague qui s'écrase sur un navire ennemi et trempe tous les orcs jusqu'aux os, un éclair en arrière-plan, les pirates fous de rire sur leur navire.", ''),
  S('jugement_cap', 'Sentence du capitaine', "Captain’s Sentence", 4, 'enemy', [{ t: 'killTargetIfHpLE', n: 5 }],
    "capitaine au tricorne qui écrit « Pendu ! » sur une feuille de parchemin et la cloue sur le mât, un orc qui tremble en lisant par-dessus son épaule.", ''),
  S('canonnade_lente', 'Salve de proue', 'Bow Salvo', 4, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'hurtHeart', n: 1 }],
    "navire dont les canons de proue crachent ensemble, une pluie de petits boulets qui tombe sur toute l'armée ennemie, un phare qui tombe au loin.", 'r'),

  // ===== COÛT 5 : créatures =====
  C('capitaine_corsaire', 'Capitaine corsaire', 'Privateer Captain', 5, 4, 5, { tags: [P, 'capitaine'], kw: ['raid'], onPlay: [sum('moussaillon')] },
    "Capitaine corsaire : capitaine à plume de paon sur le chapeau qui s'élance sur un navire ennemi, un moussaillon accroché à sa jambe.", 'r'),
  C('canonnier_geant', 'Canonnier géant', 'Giant Gunner', 5, 4, 5, { tags: [P, 'canonnier'], onPlay: [{ t: 'hitEnemy', n: 2 }, { t: 'hurtHeart', n: 1 }] },
    "Canonnier géant : colosse qui transporte un énorme canon sur l'épaule comme un sac de pommes de terre, le museau fume déjà.", 'r'),
  C('mousquetaire_legende', 'Mousquetaire légendaire', 'Legendary Musketeer', 5, 5, 4, { tags: [P, 'mousquetaire'], scaling: [atk(1, { c: 'back' })], onPlay: [{ t: 'hitEnemy', n: 2 }] },
    "Mousquetaire légendaire : tireur d'élite à la cape étoilée qui tire un coup de mousquet sans regarder derrière lui, une pièce d'or en l'air.", 'r'),
  C('sirene_reine', 'Sirène des tempêtes', 'Storm Mermaid', 5, 4, 4, { tags: ['sirene'], onPlay: [{ t: 'sleepAllEnemies' }] },
    "Sirène des tempêtes : sirène aux cheveux dressés par le vent qui chante au sommet d'une vague gigantesque, un navire minuscule danse sur la crête.", 'r'),
  C('equipage_fantome', 'Équipage fantôme', 'Ghost Crew', 5, 6, 6, { tags: [P, 'fantome'], sleeps: 'day' },
    "Équipage fantôme : groupe de pirates translucides en ligne qui rame sur un navire de brume, les yeux creux, leurs bottes pleines d'eau.", ''),
  C('pillard_maitre', 'Maître pillard', 'Master Plunderer', 5, 4, 4, { tags: [P], onPlay: [{ t: 'discardEnemy', n: 1 }, { t: 'hitEnemy', n: 2 }] },
    "Maître pillard : pirate au long manteau de cuir qui sort un deck de cartes entier de la manche d'un orc éberlué, les cartes dégringolent.", 'r'),
  C('bosco_chef', 'Bosco en chef', 'Chief Bosun', 5, 3, 4, { tags: [P], onPlay: [sum('moussaillon', 2), { t: 'buffAllies', atk: 1, hp: 0 }] },
    "Bosco en chef : maître d'équipage qui souffle dans un sifflet géant, trois moussaillons déboulent sur le pont en courant.", ''),
  C('cogneur_pont', 'Cogneur du pont', 'Deck Brawler', 5, 6, 5, { tags: [P] },
    "Cogneur du pont : colosse tatoué qui roule les manches pour un bras de fer avec un orc, les deux transpirent et un tonneau explose derrière.", ''),
  C('mutins_masse', 'Meneur des mutins', 'Mutiny Leader', 5, 5, 5, { tags: [P], scaling: [atk(1, { c: 'allyTag', tag: 'moussaillon' })], onPlay: [sum('moussaillon')] },
    "Meneur des mutins : pirate aux cheveux hérissés qui lève le poing sur la dunette, un moussaillon armé d'une spatule le suit à quatre pattes.", ''),
  C('kraken_domestique', 'Calmar de compagnie', 'Pet Squid', 5, 5, 6, { tags: ['bete'] },
    "Calmar de compagnie : énorme calmar rose qui attrape un navire avec ses tentacules, un pirate le brosse avec une grosse brosse, le calmar fait des petits yeux.", ''),
  C('maitre_abordage', "Maître d'abordage", 'Boarding Master', 5, 5, 4, { tags: [P], kw: ['raid'], scaling: [atk(1, { c: 'allies' })] },
    "Maître d'abordage : pirate à cape rouge qui se balance sur une corde avec toute une bordée de pirates derrière lui, le sabre en travers.", ''),
  C('tresorier', 'Trésorier de la flotte', 'Fleet Treasurer', 5, 3, 5, { tags: [P], onPlay: [{ t: 'draw', n: 2 }] },
    "Trésorier de la flotte : pirate maigre à lunettes dorées qui jette des poignées de pièces d'or en l'air comme des confettis, ses poches débordent.", ''),
  C('lieutenant', 'Lieutenant de la flotte', 'Fleet Lieutenant', 5, 4, 5, { tags: [P], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }, { t: 'draw', n: 1 }] },
    "Lieutenant de la flotte : officier à épaulettes dorées qui donne des ordres à une rangée de pirates, la moitié ne l'écoute pas et joue aux dés.", ''),
  C('pirate_royal', 'Pirate de sang royal', 'Royal-Blooded Pirate', 5, 5, 5, { tags: [P], scaling: [atk(2, { c: 'full' })] },
    "Pirate de sang royal : pirate à couronne dorée et à bandeau noir sur le trône improvisé d'un tonneau, qui agite un sceptre en forme de jambe de bois.", ''),
  C('canonnier_fantome', 'Canonnier spectral', 'Spectral Gunner', 5, 5, 5, { tags: [P, 'canonnier', 'fantome'], sleeps: 'day', onPlay: [{ t: 'hitEnemy', n: 2 }] },
    "Canonnier spectral : squelette en tricorne qui allume un canon de brume, le boulet fantôme traverse les murs de la forteresse.", ''),
  C('sirene_mortelle', 'Sirène des abysses', 'Abyssal Mermaid', 5, 4, 5, { tags: ['sirene'], onPlay: [{ t: 'sleepEnemy' }, { t: 'hurtHeart', n: 1 }] },
    "Sirène des abysses : sirène aux yeux de lanterne qui émerge d'un tourbillon, un orc hypnotisé lui offre une couronne de coquillages, une pieuvre sur la tête.", ''),
  C('flibustier_roi', 'Roi des flibustiers', 'King of Buccaneers', 5, 5, 5, { tags: [P, 'flibustier'], kw: ['raid'] },
    "Roi des flibustiers : pirate à manteau de velours rouge et couronne bosselée, sabre dressé, qui rit d'un rire tonitruant sur un tas d'or.", ''),

  // ===== COÛT 5 : sorts =====
  S('canonnade', 'Canonnade', 'Cannonade', 5, 'none', [{ t: 'hitAllEnemies', n: 2 }],
    "dix canons alignés qui tirent en même temps, tous les orcs à terre dans la fumée, un perroquet cligne des yeux et tousse.", 'r'),
  S('pavillon_noir', 'Pavillon noir', 'Black Flag', 5, 'none', [{ t: 'buffAllies', atk: 2, hp: 1 }, sum('moussaillon')],
    "drapeau noir à tête de mort qu'un pirate hisse sur le mât, tous les marins autour se mettent à gronder et leurs yeux brillent en rouge.", 'r'),
  S('grand_pillage', 'Grand pillage', 'Grand Plunder', 5, 'none', [{ t: 'discardEnemy', n: 2 }, { t: 'draw', n: 2 }],
    "tout l'équipage qui traverse un camp ennemi avec des sacs de cartes à jouer sur le dos, les orcs en caleçon courent derrière sans les rattraper.", 'r'),
  S('tous_a_bord', 'Tous à bord !', 'All Aboard!', 5, 'none', [sum('moussaillon', 3), { t: 'buffAllies', atk: 1, hp: 1 }],
    "capitaine qui hurle sur la passerelle d'un navire, trois moussaillons qui sautent sur le pont depuis le quai, un orc ahuri les regarde passer.", ''),

  // ===== COÛT 6 : créatures =====
  C('amiral_flibustiers', 'Amiral des flibustiers', 'Admiral of Buccaneers', 6, 6, 7, { tags: [P, 'capitaine'], kw: ['raid'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] },
    "Amiral des flibustiers : amiral au grand manteau galonné qui pointe son épée sur une flotte de navires derrière lui, un perroquet sur chaque épaule.", 'r'),
  C('canonnier_roi', 'Roi des canonniers', 'King of Gunners', 6, 5, 6, { tags: [P, 'canonnier'], onPlay: [{ t: 'hitEnemy', n: 3 }, { t: 'hurtHeart', n: 1 }] },
    "Roi des canonniers : géant à couronne de boulets rouillés qui assoit son canon sur un trône de poudre, la mèche dans la bouche.", 'r'),
  C('sirene_royale', 'Sirène royale', 'Royal Mermaid', 6, 5, 6, { tags: ['sirene'], onPlay: [{ t: 'sleepAllEnemies' }, { t: 'draw', n: 1 }] },
    "Sirène royale : reine des mers en couronne de corail qui chante dans un coquillage géant, une rangée d'orcs ronfle au pied du rocher.", 'r'),
  C('equipage_complet_roi', 'Capitaine de légende', 'Legendary Captain', 6, 5, 5, { tags: [P, 'capitaine'], scaling: [atk(3, { c: 'full' }), hp(2, { c: 'full' })] },
    "Capitaine de légende : capitaine majestueux en grand manteau, tricorne en bataille, sur la proue d'un navire plein de pirates qui chantent.", 'r'),
  C('abordage_final', 'Abordeur du Cœur', 'Heart Raider', 6, 5, 5, { tags: [P], kw: ['raid'], onPlay: [{ t: 'hurtHeart', n: 1 }] },
    "Abordeur du Cœur : pirate qui fonce dans la salle du trône ennemie en coupant des rideaux, un couteau entre les dents, un roi en caleçon cache sa couronne.", 'r'),
  C('maitre_pillard', 'Grand pillard', 'Great Plunderer', 6, 5, 6, { tags: [P], onPlay: [{ t: 'discardEnemy', n: 2 }] },
    "Grand pillard : pirate à manteau de peaux qui porte un sac plus grand que lui, des cartes volées dépassent de tous ses vêtements.", 'r'),
  C('bosco_general', 'Bosco général', 'Bosun General', 6, 4, 6, { tags: [P], onPlay: [sum('moussaillon', 3)] },
    "Bosco général : maître d'équipage qui appelle la flotte entière en soufflant dans une corne de brume, six moussaillons sortent des cales.", ''),
  C('pirate_colosse', 'Colosse des mers', 'Colossus of the Seas', 6, 7, 6, { tags: [P, 'flibustier'] },
    "Colosse des mers : géant d'écume qui soulève un navire au-dessus de sa tête comme un jouet, des moussaillons s'accrochent au mât en hurlant.", ''),
  C('galion_maudit', 'Le Galion maudit', 'The Cursed Galleon', 6, 7, 8, { tags: ['navire', 'fantome'], sleeps: 'day' },
    "Le Galion maudit : navire fantôme géant surgissant des flots dans une brume verte, voiles en lambeaux, yeux rouges aux hublots.", ''),
  C('chasseur_tresors_roi', 'Roi des chasseurs de trésors', 'King of Treasure Hunters', 6, 5, 6, { tags: [P], onPlay: [{ t: 'draw', n: 2 }, { t: 'hitEnemy', n: 2 }] },
    "Roi des chasseurs de trésors : aventurier couvert de colliers qui sort d'un coffre débordant, une pièce d'or dans chaque œil.", ''),
  C('perroquet_geant', 'Perroquet géant', 'Giant Parrot', 6, 6, 6, { tags: ['bete', 'perroquet'], kw: ['raid'], onPlay: [sum('perroquet', 2)] },
    "Perroquet géant : perroquet gros comme un cheval qui bat des ailes sur le pont, deux petits perroquets s'accrochent à ses plumes.", ''),
  C('corsaire_maudit', 'Corsaire maudit', 'Cursed Privateer', 6, 6, 6, { tags: [P], scaling: [atk(1, { c: 'dead' })] },
    "Corsaire maudit : pirate au visage spectral qui sort d'une tombe de sable, une carte au trésor déchirée dans la main.", ''),

  // ===== COÛT 6 : sorts =====
  S('chant_sirenes', 'Chant des sirènes', 'Siren Song', 6, 'none', [{ t: 'sleepAllEnemies' }, { t: 'hurtHeart', n: 2 }],
    "trois sirènes qui chantent à l'unisson sur un rocher, tous les orcs sur la plage s'endorment un à un, un pirate sur la barque sourit en se bouchant les oreilles.", 'r'),
  S('abordage_general', 'Abordage général', 'General Boarding', 6, 'none', [sum('moussaillon', 3), { t: 'buffAllies', atk: 2, hp: 0 }],
    "des dizaines de pirates qui sautent de tous les côtés sur le pont d'un navire en hurlant, des moussaillons tombent même du ciel, un drapeau noir claque.", ''),
];

// ===== raretés =====
const LEGENDARY = ['spectre_hollandais', 'galion_fantome', 'maitre_canonnier', 'capitaine_corsaire', 'flibustier_roi', 'mousquetaire_legende',
  'pillard_maitre', 'sirene_mortelle', 'amiral_flibustiers', 'canonnier_roi', 'galion_maudit', 'equipage_complet_roi', 'sirene_royale',
  'abordage_final', 's_grand_pillage', 's_chant_sirenes', 'perroquet_geant', 'maitre_pillard', 'sirene_chanteuse', 'capitaine_flotte',
  'perroquet_vengeur', 'anne_rouge'];
for (const k of Object.keys(RARITY_PIRATES)) delete RARITY_PIRATES[k];
for (const id of LEGENDARY) RARITY_PIRATES[`pi_${id}`] = 'legendaire';
const RARE = ['pilleur_cales', 'singe_acrobate', 'chef_bordee', 'pirate_noctambule', 's_rapine', 's_abordage_s', 'mousquetaire_elite', 'sirene_envoutante',
  'contrebandier', 'freres_armes', 's_pillage', 'canonnier_cale', 'abordeur_chef', 'pilleur_royal', 'equipage_complet', 's_canonnade_lente',
  'canonnier_geant', 'sirene_reine', 's_canonnade', 's_pavillon_noir', 'bosco_chef', 'lieutenant', 'tresorier', 'mutins_masse',
  'maitre_abordage', 'pirate_royal', 'canonnier_fantome', 'flibustier_vet', 'sirene_mortelle_x', 'singe_maitre', 'boucanier_geant', 'charpentier',
  'vigie_vautour', 'mutin', 'corsaire', 'rhumier', 's_feu_volonte', 's_assaut', 's_tempete_s', 's_jugement_cap', 's_tir_canon', 's_grappin',
  's_planche', 's_mutinerie', 's_tous_a_bord', 'marin_pille', 'cuirassier_pont', 'maitre_cuistot', 'forban_masque', 'harponneur', 'vigie_hune',
  'singe_canonnier', 'perroquet_capitaine', 'ecumeur_noir', 'pirate_equipage', 'equipage_fantome', 'kraken_domestique', 'bosco_general'];
for (const id of RARE) if (`pi_${id}` in NAMES_EN_PIRATES && !RARITY_PIRATES[`pi_${id}`]) RARITY_PIRATES[`pi_${id}`] = 'rare';

// ===== pleine illustration (7) dont 3 cartes d'or =====
for (const k of [...FULL_ART_PIRATES]) FULL_ART_PIRATES.delete(k);
for (const id of ['amiral_flibustiers', 'sirene_royale', 'galion_maudit', 'canonnier_roi']) FULL_ART_PIRATES.add(`pi_${id}`);
for (const id of ['anne_rouge', 'flibustier_roi', 'capitaine_corsaire']) { FULL_ART_PIRATES.add(`pi_${id}`); FULL_GOLD_PIRATES.add(`pi_${id}`); }

const setArt = (id: string, text: string) => { const e = ART_PIRATES.find((a) => a[0] === `pi_${id}`)!; e[1] = text; };
setArt('amiral_flibustiers', "Amiral des flibustiers : amiral pirate au manteau galonné rouge et or, tricorne immense, dans la moitié haute de l'image, debout à la proue d'un grand galion dans une mer au crépuscule, sabre pointé vers l'horizon ; derrière lui une flotte de navires aux voiles noires, des moussaillons grimpent partout dans le gréement et un perroquet bleu et rouge crie sur son épaule.");
setArt('sirene_royale', "Sirène royale : reine des mers en couronne de corail, dans la moitié haute de l'image, assise sur un rocher au milieu des vagues, chantant les bras écartés avec une queue d'émeraude et d'or ; au pied du rocher, un navire pirate dont tout l'équipage a les oreilles bouchées avec des bouchons de liège, sauf un matelot qui rêve, les yeux en cœur ; ciel de crépuscule violet et orange.");
setArt('galion_maudit', "Le Galion maudit : immense galion fantôme aux voiles en lambeaux, dans la moitié haute de l'image, qui surgit d'une vague géante dans une brume verte sous une pleine lune ; des yeux rouges brillent aux hublots, une figure de proue en forme de tête de mort crache des algues ; en bas, un petit canot de pirates rame en sens inverse, le capitaine tout pâle.");
setArt('canonnier_roi', "Roi des canonniers : géant barbu à couronne de boulets rouillés, dans la moitié haute de l'image, juché sur un empilement de barils de poudre sur le pont d'un navire en pleine bataille, la mèche d'un énorme canon allumée entre les dents ; derrière lui, un ciel de crépuscule rempli de fumée et d'éclairs de bordées, des canonniers se bouchent les oreilles.");
setArt('capitaine_corsaire', "Capitaine corsaire : capitaine pirate en manteau rouge brodé d'or, tricorne à plume de paon, debout de face, une main sur la hanche et l'autre qui brandit un sabre doré vers le ciel, sourire de vainqueur, menton levé.");
setArt('flibustier_roi', "Roi des flibustiers : pirate à couronne d'or bosselée et grand manteau de velours, debout de face, les poings sur les hanches, un pied sur un coffre débordant de pièces, grande barbe tressée de rubans, rire tonitruant.");
setArt('anne_rouge', "Anne la Rouge : pirate rousse à tricorne rouge, debout de face, un sabre pointé vers le bas devant elle à deux mains, un sourire en coin, un petit perroquet perché sur son épaule.");

for (const id of ['cogneur_pont', 'pirate_colosse', 'duelliste_pont', 'boucanier']) BASIC_PIRATES.add(`pi_${id}`);

// ===== héros =====
export const HEROES_PIRATES: Hero[] = [
  { id: 'pi_barbe_grise', faction: 'pirates', name: L('Capitaine Barbe-Grise', 'Captain Graybeard'), title: L('Capitaine de la flotte', 'Fleet Captain'),
    power: { name: L('À l’abordage !', 'Board Them!'), text: L('Invoque un Moussaillon 1/1', 'Summon a 1/1 Cabin Boy'), cost: 2, target: 'none', effects: [sum('moussaillon')], fx: 'summon' } },
  { id: 'pi_anne', faction: 'pirates', name: L('Anne la Rouge', 'Red Anne'), title: L('Reine du pillage', 'Queen of Plunder'),
    power: { name: L('Pillage', 'Plunder'), text: L('L’adversaire défausse 1 carte', 'Your opponent discards 1 card'), cost: 4, target: 'none', effects: [{ t: 'discardEnemy', n: 1 }], fx: 'curse' } },
  { id: 'pi_borgne', faction: 'pirates', name: L('Le Borgne', 'One-Eye'), title: L('Maître canonnier', 'Master Gunner'),
    power: { name: L('Coup de canon', 'Cannon Shot'), text: L('1 dégât à une créature ennemie, pioche 1', '1 damage to an enemy creature, draw 1'), cost: 4, target: 'enemy', effects: [{ t: 'hitTarget', n: 1 }, { t: 'draw', n: 1 }], fx: 'shot' } },
];
