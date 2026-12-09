// Extension « Grand Horizon » des Orcs : 40 cartes, pour atteindre 300 (complétion des peuples).
// La horde gagne ce qui lui manquait : chamans qui soignent et ramènent les blessés, gobelins pustuleux ou vide-poches
// qui gênent encore en tombant, chefs dont la mort enrage la horde, trolls qui dorment la nuit, peintures de guerre et
// marques des ancêtres sur le champ de bataille. Peuple au milieu du classement : cartes calées au barème
// (outils/bareme.ts), de 0 à +0,3 Lueur.
import { builder, blessAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('orcs');

/**
 * Invoque des jetons de la horde (définis dans orcs.ts : gobelin 1/1, louveteau 2/1 Raid).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: `o_x_${jeton}`, n });

Object.assign(NAMES_EN, {
    o_s_marques_guerre: 'War Marks',
    o_s_champignon_veneneux: 'Poison Mushroom',
    o_s_coup_massue: 'Club to the Head',
    o_s_ranconnage: 'Shakedown',
    o_s_horde_deferle: 'The Horde Pours In',
    o_s_hurlement_terreur: 'Howl of Terror',
    o_s_recuperation_blesses: 'Dragging Back the Wounded',
    o_s_coup_hachoir: 'Cleaver Chop',
    o_s_saignee: 'Bloodletting',
    o_s_peinture_guerre: 'War Paint',
    o_vieux_guerrier_tombe: 'Fallen Old Warrior',
    o_gobelin_pustuleux: 'Pustulent Goblin',
    o_gobelin_spores: 'Spore-Sack Goblin',
    o_gobelin_vide_poches: 'Pocket-Picking Goblin',
    o_chef_tombe: 'Fallen Warchief',
    o_porteur_corps: 'Body Carrier',
    o_chaman_mourant: 'Dying Shaman',
    o_rebouteuse: 'Horde Bonesetter',
    o_gobelin_leve_tot: 'Early-Riser Goblin',
    o_troll_pierre: 'Sun-Slumbering Stone Troll',
    o_uruk_forges: 'Forge-Born Uruk',
    o_berserker_arbalete: 'Crossbow Berserker',
    o_warg_chasse: 'Hunting Warg',
    o_hache_double: 'Double-Axe Orc',
    o_ogre_pont: 'Bridge-Keeper Ogre',
    o_gobelin_rameuteur: 'Rallying Goblin',
    o_mere_gobelins: 'Mother of Goblins',
    o_chaman_esprits: 'Spirit Shaman',
    o_briseur_cranes: 'Skull Breaker',
    o_ogre_tonneaux: 'Barrel-Throwing Ogre',
    o_pisteur_flair: 'Keen-Nosed Tracker',
    o_chamane_lune_rouge: 'Red Moon Shamaness',
    o_jeune_orc: 'Young Orc',
    o_troll_regenerant: 'Regenerating Troll',
    o_seigneur_wargs: 'Lord of the Wargs',
    o_grand_gobelin: 'The Great Goblin',
    o_chevaucheuse_rhino: 'Rhino Rider',
    o_pillard_tombes: 'Tomb Raider Orc',
    o_mastodonte: 'War Mastodon',
    o_tatoueur: 'Orc Tattooist',
});

export const ORCS7: Card[] = [
    // ===== Sorts de la horde =====
    s('marques_guerre', 'Marques de guerre', 2, 'none', [blessAll({ atk: 1, hp: 1 })]),
    s('champignon_veneneux', 'Champignon vénéneux', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'healHeart', n: 1 }]),
    s('coup_massue', 'Coup de massue', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }]),
    s('ranconnage', 'Rançonnage', 2, 'none', [{ t: 'discardEnemy', n: 1 }, { t: 'healHeart', n: 1 }]),
    s('horde_deferle', 'La horde déferle', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('hurlement_terreur', 'Hurlement de terreur', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('recuperation_blesses', 'Récupération des blessés', 2, 'none', [{ t: 'returnFromGrave', n: 2 }]),
    s('coup_hachoir', 'Coup de hachoir', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
    s('saignee', 'Saignée', 2, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'healHeart', n: 1 }]),
    s('peinture_guerre', 'Peinture de guerre', 1, 'ally', [{ t: 'buffTarget', atk: 2, hp: 0 }]),

    // ===== Ils gênent encore en tombant =====
    c('vieux_guerrier_tombe', 'Vieux guerrier tombé', 4, 4, 5, {
        tags: ['grunt'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('gobelin_pustuleux', 'Gobelin pustuleux', 2, 1, 3, {
        tags: ['gobelin'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }],
    }),
    c('gobelin_spores', 'Gobelin au sac de spores', 2, 2, 2, {
        tags: ['gobelin'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }],
    }),
    c('gobelin_vide_poches', 'Gobelin vide-poches', 2, 2, 2, {
        tags: ['gobelin'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'monstre' }, { kind: 'animal' }],
    }),
    c('chef_tombe', 'Chef tombé au combat', 5, 5, 6, {
        tags: ['brute'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('porteur_corps', 'Porteur de corps', 3, 2, 4, {
        tags: ['grunt'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'homme' }],
    }),
    c('chaman_mourant', 'Vieux chaman mourant', 3, 2, 3, {
        tags: ['chaman'],
        onDeath: [{ t: 'healHeart', n: 3 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Chamans, trolls et gobelins =====
    c('rebouteuse', 'Rebouteuse de la horde', 3, 2, 4, {
        tags: ['chaman'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }, { kind: 'homme' }],
    }),
    c('gobelin_leve_tot', 'Gobelin lève-tôt', 1, 2, 2, {
        tags: ['gobelin'],
        sleeps: 'night',
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }],
    }),
    c('troll_pierre', 'Troll de pierre ensoleillé', 5, 8, 7, {
        tags: ['brute'],
        sleeps: 'night',
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }],
    }),
    c('uruk_forges', 'Uruk des forges', 4, 4, 5, {
        tags: ['grunt'],
        kw: ['armure'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('berserker_arbalete', 'Berserker à l’arbalète', 3, 3, 3, {
        tags: ['grunt', 'lanceur'],
        kw: ['perforant'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('warg_chasse', 'Warg de chasse', 3, 3, 3, {
        tags: ['bete'],
        kw: ['raid'],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }, { kind: 'homme' }],
    }),
    c('hache_double', 'Orc à la hache double', 5, 6, 4, {
        tags: ['brute'],
        kw: ['perforant'],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('ogre_pont', 'Ogre gardien de pont', 5, 4, 7, {
        tags: ['brute'],
        kw: ['rempart'],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }],
    }),
    c('gobelin_rameuteur', 'Gobelin rameuteur', 2, 1, 2, {
        tags: ['gobelin'],
        onPlay: [invoque('gobelin')],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }, { kind: 'monstre' }],
    }),
    c('mere_gobelins', 'Mère des gobelins', 5, 3, 5, {
        tags: ['gobelin'],
        onPlay: [invoque('gobelin', 3)],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }, { kind: 'monstre', n: 3 }],
    }),
    c('chaman_esprits', 'Chaman des esprits', 4, 3, 4, {
        tags: ['chaman'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'mort' }],
    }),
    c('briseur_cranes', 'Briseur de crânes', 4, 3, 5, {
        tags: ['brute'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('ogre_tonneaux', 'Ogre lanceur de tonneaux', 6, 6, 6, {
        tags: ['brute', 'lanceur'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }],
    }),
    c('pisteur_flair', 'Pisteur au flair', 2, 2, 2, {
        tags: ['grunt'],
        onPlay: [{ t: 'draw', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('chamane_lune_rouge', 'Chamane de la lune rouge', 5, 5, 6, {
        tags: ['chaman'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'contondant',
        figures: [{ kind: 'femme' }],
    }),
    c('jeune_orc', 'Jeune orc', 2, 2, 2, {
        tags: ['grunt'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'hache',
        figures: [{ kind: 'enfant' }],
    }),
    c('troll_regenerant', 'Troll régénérant', 6, 6, 7, {
        tags: ['brute'],
        grow: [grow('hp', 1, 'day'), grow('hp', 1, 'night')],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }],
    }),
    c('chevaucheuse_rhino', 'Chevaucheuse de rhino', 4, 5, 3, {
        tags: ['bete'],
        kw: ['raid'],
        weapon: 'lance',
        figures: [{ kind: 'femme' }, { kind: 'animal' }],
    }),
    c('pillard_tombes', 'Pillard des tombes', 4, 3, 4, {
        tags: ['grunt'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('tatoueur', 'Tatoueur de la horde', 2, 2, 2, {
        tags: ['chaman'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'homme' }],
    }),

    // ===== Les grands de la horde =====
    c('grand_gobelin', 'Le Grand Gobelin', 6, 5, 7, {
        tags: ['gobelin'],
        onPlay: [invoque('gobelin', 2)],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }, { kind: 'monstre', n: 4 }],
    }),
    c('seigneur_wargs', 'Seigneur des wargs', 7, 6, 6, {
        tags: ['bete'],
        kw: ['raid'],
        onPlay: [invoque('louveteau', 2)],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }, { kind: 'animal', n: 2 }],
    }),
    c('mastodonte', 'Mastodonte de guerre', 7, 7, 8, {
        tags: ['bete'],
        kw: ['rempart'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'animal' }, { kind: 'homme', n: 3 }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_ORCS7: Record<string, 'rare' | 'legendaire'> = {
    o_s_horde_deferle: 'rare',
    o_s_hurlement_terreur: 'rare',
    o_s_coup_hachoir: 'rare',
    o_vieux_guerrier_tombe: 'rare',
    o_chef_tombe: 'rare',
    o_troll_pierre: 'rare',
    o_uruk_forges: 'rare',
    o_hache_double: 'rare',
    o_mere_gobelins: 'rare',
    o_chaman_esprits: 'rare',
    o_ogre_tonneaux: 'rare',
    o_troll_regenerant: 'rare',
    o_mastodonte: 'rare',
    o_grand_gobelin: 'legendaire',
    o_seigneur_wargs: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Uruk des forges, Le Grand Gobelin,
 * Troll de pierre ensoleillé, Mastodonte de guerre et Warg de chasse (Seigneur des Anneaux), Chef tombé au combat
 * (Star Wars), Seigneur des wargs et Hurlement de terreur (Game of Thrones), Coup de massue (Marvel), Gobelin
 * vide-poches (Pirates des Caraïbes).
 */
export const ART_ORCS7: [string, string][] = [
    ['o_s_marques_guerre', 'Marques de guerre : chaman orc qui trace à la peinture rouge des symboles de guerre sur des rochers du champ de bataille, ils brillent.'],
    ['o_s_champignon_veneneux', 'Champignon vénéneux : gobelin rusé qui glisse un gros champignon tacheté dans la gamelle d’un soldat ennemi, en se retenant de rire.'],
    ['o_s_coup_massue', 'Coup de massue : énorme brute orc verte qui attrape un petit dieu ennemi arrogant par la cheville et le fracasse de gauche à droite sur le sol.'],
    ['o_s_ranconnage', 'Rançonnage : deux brutes orcs qui retournent un marchand ennemi la tête en bas et le secouent, les pièces tombent de ses poches.'],
    ['o_s_horde_deferle', 'La horde déferle : une marée d’orcs, de loups et de gobelins dévale une colline en hurlant, poussière et bannières.'],
    ['o_s_hurlement_terreur', 'Hurlement de terreur : des milliers de cavaliers orcs qui chargent dans la nuit en hurlant, sabres recourbés levés, l’ennemi recule en tremblant.'],
    ['o_s_recuperation_blesses', 'Récupération des blessés : deux grunts qui traînent des camarades blessés par les pieds hors du champ de bataille, en râlant.'],
    ['o_s_coup_hachoir', 'Coup de hachoir : brute orc qui abat un gros hachoir de boucher sur un ennemi déjà blessé, gros plan sur la lame.'],
    ['o_s_saignee', 'Saignée : chaman orc qui pique un ennemi d’une épine d’os, une goutte de sang perle.'],
    ['o_s_peinture_guerre', 'Peinture de guerre : orc qui se peint deux grandes bandes rouges sur le visage devant une flaque d’eau, regard féroce.'],
    ['o_vieux_guerrier_tombe', 'Vieux guerrier tombé : vieux guerrier orc à genoux, sa hache plantée en terre, il pose la main sur le sol et des marques rouges s’allument autour de lui.'],
    ['o_gobelin_pustuleux', 'Gobelin pustuleux : gobelin couvert de pustules vertes qui éternue sur un chevalier ennemi dégoûté.'],
    ['o_gobelin_spores', 'Gobelin au sac de spores : gobelin qui serre contre lui un sac de champignons percé, un nuage de spores jaunes s’en échappe, il bâille.'],
    ['o_gobelin_vide_poches', 'Gobelin vide-poches : gobelin au foulard rouge, un petit singe sur l’épaule, qui file avec la bourse d’un ennemi en lui faisant une révérence.'],
    ['o_chef_tombe', 'Chef tombé au combat : vieux chef orc en robe sombre qui baisse son arme et sourit sereinement face à son ennemi, ses guerriers hurlent derrière lui.'],
    ['o_porteur_corps', 'Porteur de corps : grand orc qui porte sur ses épaules, bien visible, un camarade orc inconscient aux bras ballants, à travers la fumée de la bataille.'],
    ['o_chaman_mourant', 'Vieux chaman mourant : vieux chaman orc allongé sous un arbre, qui souffle son dernier souffle, une fumée verte apaisante en sort.'],
    ['o_rebouteuse', 'Rebouteuse de la horde : orc matrone aux gros bras qui remet en place l’épaule d’un guerrier hurlant, d’un coup sec.'],
    ['o_gobelin_leve_tot', 'Gobelin lève-tôt : gobelin qui s’étire au lever du soleil en tapant sur une casserole pour réveiller tout le camp.'],
    ['o_troll_pierre', 'Troll de pierre ensoleillé : trois trolls gris autour d’un feu de camp qui se changent en pierre au premier rayon du soleil, en pleine dispute.'],
    ['o_uruk_forges', 'Uruk des forges : orc massif à la peau sombre qui s’extirpe d’une fosse de boue au pied d’une tour noire, une main blanche peinte sur le visage.'],
    ['o_berserker_arbalete', 'Berserker à l’arbalète : orc torse nu qui tire à l’arbalète en hurlant, le carreau transperce un bouclier.'],
    ['o_warg_chasse', 'Warg de chasse : orc chevauchant un énorme warg gris qui bondit au-dessus d’un rocher dans une plaine, crocs en avant.'],
    ['o_hache_double', 'Orc à la hache double : grand orc qui fait tournoyer une hache à double lame au-dessus de sa tête.'],
    ['o_ogre_pont', 'Ogre gardien de pont : ogre énorme assis en travers d’un pont de bois, il tend la main pour réclamer un péage.'],
    ['o_gobelin_rameuteur', 'Gobelin rameuteur : gobelin qui siffle entre deux doigts, un autre gobelin sort la tête d’un trou à ses pieds.'],
    ['o_mere_gobelins', 'Mère des gobelins : grosse gobeline en tablier qui crie, trois petits gobelins sortent en courant de sous ses jupes.'],
    ['o_chaman_esprits', 'Chaman des esprits : chaman orc qui frappe un tambour, l’esprit vert d’un guerrier mort se relève devant lui.'],
    ['o_briseur_cranes', 'Briseur de crânes : brute orc qui fracasse un casque ennemi avec un gourdin clouté, le casque vole en morceaux.'],
    ['o_ogre_tonneaux', 'Ogre lanceur de tonneaux : ogre qui lance des tonneaux à bras le corps, ils roulent sur une ligne d’ennemis comme des quilles.'],
    ['o_pisteur_flair', 'Pisteur au flair : orc pisteur qui renifle bruyamment le sol, le nez dans l’herbe, une trace de pas devant lui.'],
    ['o_chamane_lune_rouge', 'Chamane de la lune rouge : chamane orc qui danse sous une lune rouge immense, ses yeux brillent de plus en plus fort.'],
    ['o_jeune_orc', 'Jeune orc : jeune orc maigrichon qui s’entraîne la nuit à frapper un mannequin de paille avec une hache trop lourde.'],
    ['o_troll_regenerant', 'Troll régénérant : troll couvert de pansements qui recrache une flèche, ses blessures se referment à vue d’œil.'],
    ['o_chevaucheuse_rhino', 'Chevaucheuse de rhino : orc guerrière qui charge sur un rhinocéros cuirassé, lance pointée en avant.'],
    ['o_pillard_tombes', 'Pillard des tombes : orc qui fouille un vieux tombeau avec une torche, il en sort un casque couvert de toiles d’araignée.'],
    ['o_tatoueur', 'Tatoueur de la horde : vieux tatoueur orc qui tatoue l’épaule d’un guerrier avec une aiguille d’os, le guerrier serre les dents.'],
    ['o_grand_gobelin', 'Le Grand Gobelin : gobelin énorme et ventru au goitre pendant, assis sur un trône de bric et de broc dans une caverne, minuscule couronne sur la tête.'],
    ['o_seigneur_wargs', 'Seigneur des wargs : loup géant gris aux yeux jaunes qui hurle sur un promontoire enneigé, deux louveteaux à ses pieds.'],
    ['o_mastodonte', 'Mastodonte de guerre : éléphant colossal à quatre défenses portant une tour de guerre sur le dos, des orcs tirent depuis la tour.'],
];
