// Extension « Terres brûlées » des Orcs : 30 cartes. La horde frappe vite et piège tout ce qu'elle laisse derrière
// elle : fosses, mâchoires de fer, terre brûlée ; ses bénédictions sont des cris de rage.
import { builder, atk, grow, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('orcs');

Object.assign(NAMES_EN, {
    o_s_piege_machoires: 'Jaw Trap',
    o_s_clameur_horde: 'Horde Clamor',
    o_s_terre_brulee: 'Scorched Earth',
    o_s_sang_bouillant: 'Boiling Blood',
    o_s_ruee_sauvage: 'Wild Rush',
    o_s_hache_lancee: 'Thrown Axe',
    o_s_mise_a_sac: 'Sack',
    o_s_rage_aveugle: 'Blind Rage',
    o_gobelin_creuseur: 'Pit-Digging Goblin',
    o_gobelin_saboteur: 'Goblin Saboteur',
    o_loup_affame: 'Starving Wolf',
    o_grunt_cogneur: 'Basher Grunt',
    o_sanglier_charge: 'Charging Boar',
    o_chaman_colliers: 'Bone-Necklace Shaman',
    o_lanceur_haches: 'Axe Thrower',
    o_brute_marteleuse: 'Hammering Brute',
    o_chevaucheur_warg: 'Warg Rider',
    o_gobelin_petardier: 'Goblin Firecracker',
    o_chaman_tempete: 'Storm Shaman',
    o_brute_bouclier: 'Shield Brute',
    o_veteran_balafre: 'Scarred Veteran',
    o_ogre_massue: 'Club Ogre',
    o_troll_carrieres: 'Quarry Troll',
    o_chef_raid: 'Raid Chief',
    o_gobelin_poseur_mines: 'Mine-Laying Goblin',
    o_loup_meute_grise: 'Grey Pack Wolf',
    o_grande_defense: 'Great-Tusk, Ancestral Mammoth',
    o_grukmar: 'Grukmar Skull-Splitter',
    o_grishka: 'Grishka, Pit Shaman',
    o_snikkit: 'Snikkit, Trap King',
});

export const ORCS6: Card[] = [
    // --- sorts ---
    s('piege_machoires', 'Piège à mâchoires', 2, 'enemySlot', [trap({ dmg: 2, sleep: true })]),
    s('clameur_horde', 'Clameur de la horde', 2, 'none', [{ t: 'buffAllies', atk: 1, hp: 0 }]),
    s('terre_brulee', 'Terre brûlée', 3, 'none', [trapAll({ dmg: 2 })]),
    s('sang_bouillant', 'Sang bouillant', 1, 'allySlot', [bless({ atk: 2 })]),
    s('ruee_sauvage', 'Ruée sauvage', 3, 'allySlot', [bless({ atk: 2, hp: 1, raid: true })]),
    s('hache_lancee', 'Hache lancée', 2, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'hurtHeart', n: 1 }]),
    s('mise_a_sac', 'Mise à sac', 3, 'none', [{ t: 'draw', n: 2 }, { t: 'hurtHeart', n: 1 }]),
    s('rage_aveugle', 'Rage aveugle', 2, 'ally', [{ t: 'buffTarget', atk: 3, hp: 1 }]),

    // --- créatures ---
    c('gobelin_creuseur', 'Gobelin creuseur de fosses', 1, 1, 1, {
        tags: ['gobelin'],
        onDeath: [trapAll({ dmg: 1 })],
    }),
    c('gobelin_saboteur', 'Gobelin saboteur', 2, 2, 1, {
        tags: ['gobelin'],
        kw: ['raid'],
        onPlay: [trapAll({ atk: -1 })],
    }),
    c('loup_affame', 'Loup affamé', 2, 3, 2, { tags: ['bete'], kw: ['raid'] }),
    c('grunt_cogneur', 'Grunt cogneur', 2, 3, 2, { tags: ['grunt'], onDeath: [blessOwn({ atk: 1 })] }),
    c('sanglier_charge', 'Sanglier de charge', 3, 4, 2, { tags: ['bete'], kw: ['raid'] }),
    c('chaman_colliers', 'Chaman aux colliers d’os', 3, 2, 3, { tags: ['chaman'], onPlay: [blessNear({ atk: 1, hp: 1 })] }),
    c('lanceur_haches', 'Lanceur de haches', 3, 3, 2, { tags: ['lanceur'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('gobelin_petardier', 'Gobelin pétardier', 3, 2, 2, {
        tags: ['gobelin'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('veteran_balafre', 'Vétéran balafré', 3, 3, 4, { tags: ['grunt'], scaling: [atk(2, { c: 'heartLE', n: 7 })] }),
    c('loup_meute_grise', 'Loup de la meute grise', 3, 3, 3, {
        tags: ['bete'],
        scaling: [atk(1, { c: 'adjTag', tag: 'bete' })],
    }),
    c('brute_marteleuse', 'Brute marteleuse', 4, 5, 4, { tags: ['brute'], kw: ['perforant'] }),
    c('chevaucheur_warg', 'Chevaucheur de warg', 4, 4, 3, {
        tags: ['grunt'],
        kw: ['raid'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('chaman_tempete', 'Chaman de la tempête', 4, 3, 4, {
        tags: ['chaman'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('brute_bouclier', 'Brute porte-bouclier', 4, 3, 6, { tags: ['brute'], kw: ['rempart'] }),
    c('gobelin_poseur_mines', 'Gobelin poseur de mines', 4, 2, 4, {
        tags: ['gobelin'],
        onPlay: [trapAll({ dmg: 2 })],
    }),
    c('ogre_massue', 'Ogre à la massue', 5, 7, 5, { tags: ['brute'] }),
    c('troll_carrieres', 'Troll des carrières', 5, 5, 7, { tags: ['brute'], grow: [grow('hp', 1, 'night')] }),
    c('chef_raid', 'Chef de raid', 5, 4, 5, { tags: ['grunt'], kw: ['raid'], onPlay: [blessAll({ raid: true })] }),

    // --- légendaires ---
    c('grande_defense', 'Grande-Défense, mammouth ancestral', 6, 8, 8, { tags: ['bete'], kw: ['rempart', 'raid'] }),
    c('grukmar', 'Grukmar Fend-Crânes', 6, 8, 6, { tags: ['grunt'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('grishka', 'Grishka, Chamane des fosses', 4, 3, 5, {
        tags: ['chaman'],
        onPlay: [trapAll({ dmg: 2, poison: true })],
    }),
    c('snikkit', 'Snikkit, Roi des pièges', 3, 2, 3, {
        tags: ['gobelin'],
        onPlay: [trapAll({ dmg: 1, sleep: true })],
        onDeath: [trapAll({ dmg: 2 })],
    }),
];

export const RARITY_ORCS6: Record<string, 'rare' | 'legendaire'> = {
    o_s_terre_brulee: 'rare',
    o_s_ruee_sauvage: 'rare',
    o_s_mise_a_sac: 'rare',
    o_lanceur_haches: 'rare',
    o_gobelin_petardier: 'rare',
    o_chevaucheur_warg: 'rare',
    o_chaman_tempete: 'rare',
    o_gobelin_poseur_mines: 'rare',
    o_troll_carrieres: 'rare',
    o_chef_raid: 'rare',
    o_grande_defense: 'legendaire',
    o_grukmar: 'legendaire',
    o_grishka: 'legendaire',
    o_snikkit: 'legendaire',
};

export const ART_ORCS6: [string, string][] = [
    ['o_s_piege_machoires', 'Piège à mâchoires : gros plan sur un énorme piège à loup rouillé caché sous des feuilles, un gobelin accroupi à côté l’arme avec un sourire sournois.'],
    ['o_s_clameur_horde', 'Clameur de la horde : une foule d’orcs vue de face qui hurle vers le ciel, armes levées, bouches grandes ouvertes, de la buée sort de leurs gueules.'],
    ['o_s_terre_brulee', 'Terre brûlée : champ de blé qui brûle derrière une colonne d’orcs qui s’éloigne, un grunt jette encore une torche par-dessus son épaule sans se retourner.'],
    ['o_s_sang_bouillant', 'Sang bouillant : gros plan sur un poing d’orc vert serré dont les veines rougeoient, de la vapeur s’échappe de la peau, il tremble de rage.'],
    ['o_s_ruee_sauvage', 'Ruée sauvage : un orc juché sur un sanglier lancé au galop surgit d’un buisson, terre et feuilles volent, il hurle, vue au ras du sol.'],
    ['o_s_hache_lancee', 'Hache lancée : une hache tourne en l’air au premier plan, en arrière-plan l’orc qui vient de la lancer a encore le bras tendu, regard satisfait.'],
    ['o_s_mise_a_sac', 'Mise à sac : deux orcs sortent d’une ferme humaine les bras chargés de jambons, de poules et d’un tonneau, l’un d’eux ricane, l’autre surveille la route.'],
    ['o_s_rage_aveugle', 'Rage aveugle : orc aux yeux rouges et vides, bave aux lèvres, qui charge tête baissée en balançant deux haches, il ne regarde même pas où il va.'],
    ['o_gobelin_creuseur', 'Gobelin creuseur de fosses : gobelin maigre au fond d’un trou, pelle trop grande en main, seuls sa tête et ses oreilles pointues dépassent, l’air content de lui.'],
    ['o_gobelin_saboteur', 'Gobelin saboteur : gobelin en capuche qui scie en cachette le pied d’une tour de guet en bois, il regarde à gauche et à droite, nerveux.'],
    ['o_loup_affame', 'Loup affamé : loup gris efflanqué aux côtes saillantes, babines retroussées, il avance tête basse dans la neige, regard fixe et affamé.'],
    ['o_grunt_cogneur', 'Grunt cogneur : grunt trapu qui tape son gourdin dans sa paume en souriant de toutes ses dents cassées, appuyé contre une palissade.'],
    ['o_sanglier_charge', 'Sanglier de charge : énorme sanglier harnaché de plaques de fer qui fonce vers le spectateur, défenses en avant, poussière derrière lui.'],
    ['o_chaman_colliers', 'Chaman aux colliers d’os : vieil orc courbé couvert de colliers d’os, il secoue un hochet en crâne au-dessus d’un feu, yeux révulsés, en transe.'],
    ['o_lanceur_haches', 'Lanceur de haches : orc musclé qui tient une hache dans chaque main et une troisième entre les dents, il s’apprête à lancer, regard concentré.'],
    ['o_gobelin_petardier', 'Gobelin pétardier : gobelin qui allume une grappe de pétards avec une mèche, les yeux écarquillés de joie, un sourcil déjà roussi.'],
    ['o_veteran_balafre', 'Vétéran balafré : vieil orc couvert de cicatrices, un œil crevé, assis sur un tonneau, il aiguise sa hache en fixant le spectateur sans ciller.'],
    ['o_loup_meute_grise', 'Loup de la meute grise : loup gris à l’avant d’une meute dans une forêt brumeuse, oreilles dressées, il renifle l’air, d’autres yeux brillent derrière lui.'],
    ['o_brute_marteleuse', 'Brute marteleuse : brute orque énorme qui abat un marteau de guerre à deux mains sur un bouclier ennemi qui se fend, vue de trois quarts, effort intense.'],
    ['o_chevaucheur_warg', 'Chevaucheur de warg : orc en selle sur un warg noir qui saute par-dessus une palissade, lance pointée vers le bas, warg gueule ouverte.'],
    ['o_chaman_tempete', 'Chaman de la tempête : chamane orque debout sur un rocher sous un ciel noir, bras levés, des éclairs tombent autour d’elle, cheveux dressés.'],
    ['o_brute_bouclier', 'Brute porte-bouclier : brute qui tient une porte de grange arrachée en guise de bouclier, des flèches plantées dedans, il grogne derrière.'],
    ['o_gobelin_poseur_mines', 'Gobelin poseur de mines : gobelin qui enterre délicatement un pot de poudre avec une mèche, une langue tirée, une dizaine d’autres pots alignés derrière lui.'],
    ['o_ogre_massue', 'Ogre à la massue : ogre gigantesque et ventru qui traîne une massue faite d’un tronc d’arbre, il se gratte la tête, l’air un peu bête.'],
    ['o_troll_carrieres', 'Troll des carrières : troll gris à la peau de pierre qui soulève un bloc de roche au-dessus de sa tête dans une carrière, la lune derrière lui.'],
    ['o_chef_raid', 'Chef de raid : chef orc à la crinière tressée debout à la proue d’une charrette de guerre, il pointe sa hache vers un village au loin en rugissant.'],
    ['o_grande_defense', 'Grande-Défense, mammouth ancestral : mammouth colossal couvert de peintures de guerre, défenses géantes cerclées de fer, un fort de bois sur son dos, il barrit.'],
    ['o_grukmar', 'Grukmar Fend-Crânes : seigneur de guerre orc massif au casque à cornes, il brandit une hache double ensanglantée, un pied posé sur un rocher, rugissement terrible.'],
    ['o_grishka', 'Grishka, Chamane des fosses : vieille chamane orque à la peau verdâtre penchée au-dessus d’une fosse fumante, elle y verse une fiole de poison vert, sourire cruel.'],
    ['o_snikkit', 'Snikkit, Roi des pièges : gobelin minuscule assis sur un trône fait de pièges à loup et de cordes, couronne de travers, il se frotte les mains, ricanant.'],
];
