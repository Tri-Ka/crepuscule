// Extension « Grand Horizon » des Humains : 36 cartes, pour atteindre 300 (complétion des peuples).
// Le royaume comble ses manques : poisons de cour (coupes empoisonnées, dagues d'assassin, médecins de peste),
// pièges et chausse-trappes, sièges qui frappent le Cœur ennemi, martyrs et artificiers qui frappent encore en
// tombant, renforts de la capitale et miracles de la cathédrale. Peuple au milieu du classement : cartes calées au
// barème (outils/bareme.ts), de 0 à +0,3 Lueur.
import { builder, blessAll, trapAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('humains');

/** Invoque des Recrues (jeton défini dans humains.ts). */
const recrues = (n: number): Effect => ({ t: 'summon', id: 'h_x_recrue', n });

Object.assign(NAMES_EN, {
    h_s_pierre_trebuchet: 'Trebuchet Stone',
    h_s_carreau: 'Crossbow Bolt',
    h_s_coupe_empoisonnee: 'Poisoned Cup',
    h_s_puits_empoisonne: 'Poisoned Well',
    h_s_dague_assassin: 'Assassin’s Dagger',
    h_s_tisane_pavot: 'Poppy Tea',
    h_s_saisie_royale: 'Royal Seizure',
    h_s_chausse_trappes: 'Scattered Caltrops',
    h_s_renforts_capitale: 'Reinforcements from the Capital',
    h_s_deroute: 'Rout',
    h_s_miracle_cathedrale: 'Cathedral Miracle',
    h_s_bouclier_beni: 'Blessed Shield',
    h_archer_derniere_fleche: 'Last-Arrow Archer',
    h_artificier_roi: 'King’s Artificer',
    h_porteur_poudre: 'Powder Carrier',
    h_martyr_ordre: 'Martyr of the Order',
    h_medecin_peste: 'Plague Doctor',
    h_chantre: 'Cathedral Cantor',
    h_espionne_demasquee: 'Unmasked Spy',
    h_braconnier: 'Poacher',
    h_catapulteur: 'Catapult Master',
    h_chevalier_dore: 'Gilded-Armor Knight',
    h_duelliste_cour: 'Court Duelist',
    h_estafette: 'Dispatch Rider',
    h_garde_nuit_mur: 'Night Guard of the Wall',
    h_roi_revenu: 'The Returned King',
    h_archere_coeur_cible: 'Bullseye Archer',
    h_dame_tour_argent: 'Lady of the Silver Tower',
    h_apprenti_forgeron: 'Royal Forge Apprentice',
    h_guerisseuse_champs: 'Battlefield Healer',
    h_capitaine_flotte_royale: 'Royal Fleet Commodore',
    h_chasseur_vampires: 'Vampire Hunter',
    h_fossoyeur_royaume: 'Kingdom Gravedigger',
    h_soeur_tombes: 'Sister of the Tombs',
    h_grand_inquisiteur: 'Grand Inquisitor',
    h_escorte_prince: 'Prince’s Escort',
});

export const HUMAINS7: Card[] = [
    // ===== Sorts du royaume =====
    s('pierre_trebuchet', 'Pierre de trébuchet', 3, 'none', [{ t: 'hurtHeart', n: 3 }]),
    s('carreau', 'Carreau d’arbalète', 2, 'none', [{ t: 'hitEnemy', n: 3 }]),
    s('coupe_empoisonnee', 'Coupe empoisonnée', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }]),
    s('puits_empoisonne', 'Puits empoisonné', 3, 'none', [{ t: 'poisonAllEnemies' }]),
    s('dague_assassin', 'Dague de l’assassin', 1, 'enemy', [{ t: 'poisonTarget' }]),
    s('tisane_pavot', 'Tisane de pavot', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'healHeart', n: 1 }]),
    s('saisie_royale', 'Saisie royale', 3, 'none', [{ t: 'discardEnemy', n: 1 }, { t: 'draw', n: 1 }]),
    s('chausse_trappes', 'Semis de chausse-trappes', 3, 'none', [trapAll({ dmg: 2 })]),
    s('renforts_capitale', 'Renforts de la capitale', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('deroute', 'Déroute', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('miracle_cathedrale', 'Miracle de la cathédrale', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),
    s('bouclier_beni', 'Bouclier béni', 1, 'ally', [{ t: 'armorTarget' }]),

    // ===== Ils servent jusqu'au bout =====
    c('archer_derniere_fleche', 'Archer de la dernière flèche', 3, 3, 2, {
        tags: ['archer'],
        onDeath: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('artificier_roi', 'Artificier du roi', 2, 2, 1, {
        tags: ['soldat'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('porteur_poudre', 'Porteur de poudre', 3, 2, 3, {
        tags: ['soldat'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('martyr_ordre', 'Martyr de l’ordre', 4, 4, 5, {
        tags: ['clerc'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('medecin_peste', 'Médecin de peste', 3, 3, 4, {
        tags: ['clerc'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('chantre', 'Chantre de la cathédrale', 2, 2, 2, {
        tags: ['clerc'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('espionne_demasquee', 'Espionne démasquée', 3, 3, 4, {
        tags: ['espion'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('braconnier', 'Braconnier', 3, 2, 4, {
        tags: ['paysan'],
        onDeath: [trapAll({ dmg: 1 })],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Siège, armes et chevalerie =====
    c('catapulteur', 'Maître catapulteur', 4, 3, 4, {
        tags: ['soldat'],
        onPlay: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'objet' }],
    }),
    c('chevalier_dore', 'Chevalier à l’armure dorée', 5, 4, 7, {
        tags: ['chevalier'],
        kw: ['armure'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('duelliste_cour', 'Duelliste de la cour', 3, 3, 3, {
        tags: ['soldat'],
        kw: ['perforant'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('estafette', 'Estafette', 2, 3, 1, {
        tags: ['soldat'],
        kw: ['raid'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }, { kind: 'animal' }],
    }),
    c('garde_nuit_mur', 'Garde de nuit du mur', 2, 3, 4, {
        tags: ['soldat'],
        sleeps: 'day',
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('archere_coeur_cible', 'Archère au cœur de cible', 4, 4, 5, {
        tags: ['archer'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('apprenti_forgeron', 'Apprenti de la forge royale', 2, 2, 3, {
        tags: ['paysan'],
        grow: [grow('atk', 1, 'day')],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('chasseur_vampires', 'Chasseur de vampires', 4, 4, 4, {
        tags: ['soldat'],
        kw: ['venin'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('escorte_prince', 'Escorte du prince', 4, 2, 5, {
        tags: ['chevalier'],
        kw: ['rempart'],
        onPlay: [recrues(1)],
        weapon: 'lance',
        figures: [{ kind: 'homme' }, { kind: 'enfant' }],
    }),

    // ===== La cour, le temple et la flotte =====
    c('dame_tour_argent', 'Dame de la tour d’argent', 5, 3, 6, {
        tags: ['mage'],
        onPlay: [{ t: 'draw', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('guerisseuse_champs', 'Guérisseuse des champs de bataille', 4, 2, 5, {
        tags: ['clerc'],
        onPlay: [{ t: 'healHeart', n: 3 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }, { kind: 'homme' }],
    }),
    c('capitaine_flotte_royale', 'Commodore de la flotte royale', 5, 4, 5, {
        tags: ['soldat'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('fossoyeur_royaume', 'Fossoyeur du royaume', 3, 2, 3, {
        tags: ['paysan'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('soeur_tombes', 'Sœur des tombes', 5, 3, 6, {
        tags: ['clerc'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'femme' }],
    }),
    c('grand_inquisiteur', 'Grand inquisiteur', 6, 5, 6, {
        tags: ['clerc'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('roi_revenu', 'Le Roi revenu', 7, 6, 6, {
        tags: ['roi'],
        onPlay: [{ t: 'summonFromDeck', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }, { kind: 'mort', n: 4 }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_HUMAINS7: Record<string, 'rare' | 'legendaire'> = {
    h_s_pierre_trebuchet: 'rare',
    h_s_puits_empoisonne: 'rare',
    h_s_renforts_capitale: 'rare',
    h_s_deroute: 'rare',
    h_s_miracle_cathedrale: 'rare',
    h_martyr_ordre: 'rare',
    h_catapulteur: 'rare',
    h_chevalier_dore: 'rare',
    h_dame_tour_argent: 'rare',
    h_capitaine_flotte_royale: 'rare',
    h_soeur_tombes: 'rare',
    h_grand_inquisiteur: 'legendaire',
    h_roi_revenu: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Pierre de trébuchet, Estafette et
 * Le Roi revenu (Seigneur des Anneaux), Coupe empoisonnée et Garde de nuit du mur (Game of Thrones), Apprenti de la forge royale
 * et Commodore de la flotte royale (Pirates des Caraïbes), Chasseur de vampires et Espionne démasquée (Marvel), Grand
 * inquisiteur (Star Wars).
 */
export const ART_HUMAINS7: [string, string][] = [
    ['h_s_pierre_trebuchet', 'Pierre de trébuchet : une cité blanche à étages assiégée, ses trébuchets renvoient d’énormes blocs de pierre sur l’armée ennemie, un capitaine crie « tenez bon ! ».'],
    ['h_s_carreau', 'Carreau d’arbalète : arbalétrier humain qui tire depuis une meurtrière, le carreau file droit vers un chef ennemi.'],
    ['h_s_coupe_empoisonnee', 'Coupe empoisonnée : jeune roi arrogant qui s’étrangle en pleine fête de mariage, sa coupe de vin à la main, les invités se lèvent, horrifiés.'],
    ['h_s_puits_empoisonne', 'Puits empoisonné : silhouette encapuchonnée qui verse une fiole verte dans le puits d’un camp ennemi, la nuit, en regardant autour d’elle.'],
    ['h_s_dague_assassin', 'Dague de l’assassin : main gantée qui tient une dague fine dont la lame goutte d’un poison violet, dans l’ombre d’un rideau.'],
    ['h_s_tisane_pavot', 'Tisane de pavot : sœur hospitalière qui sert une tasse fumante à un guerrier ennemi blessé, il s’endort déjà, la tête sur la table.'],
    ['h_s_saisie_royale', 'Saisie royale : percepteur du roi qui confisque le sac d’un marchand ennemi en tendant un parchemin scellé, deux gardes derrière lui.'],
    ['h_s_chausse_trappes', 'Semis de chausse-trappes : des pointes de fer semées sur un chemin, un cavalier ennemi s’arrête net, son cheval lève les sabots.'],
    ['h_s_renforts_capitale', 'Renforts de la capitale : les grandes portes de la capitale s’ouvrent et une colonne de soldats en sort au pas, bannières au vent.'],
    ['h_s_deroute', 'Déroute : de petits soldats ennemis qui s’enfuient en tous sens devant une charge de chevaliers humains, casques qui volent.'],
    ['h_s_miracle_cathedrale', 'Miracle de la cathédrale : dans une cathédrale baignée de lumière dorée, deux chevaliers tombés se relèvent de leurs gisants de pierre.'],
    ['h_s_bouclier_beni', 'Bouclier béni : prêtre qui bénit un bouclier de chevalier, le bouclier s’illumine d’une lueur dorée.'],
    ['h_archer_derniere_fleche', 'Archer de la dernière flèche : archer blessé, à genoux, qui décoche sa dernière flèche vers les remparts ennemis au loin.'],
    ['h_artificier_roi', 'Artificier du roi : artificier aux sourcils brûlés, coiffé d’un bonnet de feutre roussi, qui allume une fusée de feu d’artifice, très fier, la fusée part de travers.'],
    ['h_porteur_poudre', 'Porteur de poudre : soldat qui court en portant un tonneau de poudre sur l’épaule, une étincelle tombe dessus, il ne l’a pas vue.'],
    ['h_martyr_ordre', 'Martyr de l’ordre : moine-chevalier qui tient la brèche d’un mur seul, bras écartés, une lumière dorée tombe du ciel sur lui.'],
    ['h_medecin_peste', 'Médecin de peste : médecin au masque à long bec et au chapeau noir, qui agite une fiole fumante, une lanterne à la main.'],
    ['h_chantre', 'Chantre de la cathédrale : jeune chantre qui chante si doucement sous les voûtes que les gardes s’endorment debout autour de lui.'],
    ['h_espionne_demasquee', 'Espionne démasquée : espionne aux cheveux roux en tenue noire, encerclée par des gardes, qui sourit froidement, une dague dans chaque main.'],
    ['h_braconnier', 'Braconnier : braconnier maigre qui pose des collets dans un bois royal, un lapin le regarde, méfiant.'],
    ['h_catapulteur', 'Maître catapulteur : ingénieur à lunettes qui règle une catapulte avec une règle et un compas, un boulet de pierre prêt à partir.'],
    ['h_chevalier_dore', 'Chevalier à l’armure dorée : chevalier dans une armure dorée qui brille si fort au soleil qu’un ennemi se protège les yeux.'],
    ['h_duelliste_cour', 'Duelliste de la cour : duelliste élégant à la moustache fine qui se fend, sa rapière traverse la cuirasse d’un adversaire.'],
    ['h_estafette', 'Estafette : messager au galop sur un cheval blanc qui porte une flèche rouge vers un roi barbu sur son trône de bois.'],
    ['h_garde_nuit_mur', 'Garde de nuit du mur : jeune garde en cape noire de fourrure au sommet d’un immense mur de glace, sous la neige, il scrute le nord.'],
    ['h_archere_coeur_cible', 'Archère au cœur de cible : archère qui fend en deux une flèche déjà plantée au centre d’une cible, sourire satisfait.'],
    ['h_apprenti_forgeron', 'Apprenti de la forge royale : jeune forgeron qui s’entraîne à l’épée seul dans sa forge, des dizaines d’épées accrochées au mur, son maître ronfle dans un coin.'],
    ['h_chasseur_vampires', 'Chasseur de vampires : chasseur en long manteau de cuir noir, capuche basse sur un regard sombre, qui dégaine une épée d’argent, un pieu à la ceinture.'],
    ['h_escorte_prince', 'Escorte du prince : chevalier massif au bouclier levé qui protège un petit prince couronné caché derrière ses jambes.'],
    ['h_dame_tour_argent', 'Dame de la tour d’argent : magicienne au sommet d’une tour argentée qui lit trois grimoires à la fois, ses mains font tourner les pages par magie.'],
    ['h_guerisseuse_champs', 'Guérisseuse des champs de bataille : guérisseuse agenouillée qui panse un soldat sous une tente, la lumière douce de ses mains le soigne.'],
    ['h_capitaine_flotte_royale', 'Commodore de la flotte royale : commodore guindé en perruque blanche poudrée et habit bleu galonné, longue-vue à la main, sur le pont d’un navire de guerre.'],
    ['h_fossoyeur_royaume', 'Fossoyeur du royaume : vieux fossoyeur appuyé sur sa pelle au cimetière, il tend un casque de chevalier retrouvé dans la terre.'],
    ['h_soeur_tombes', 'Sœur des tombes : religieuse en voile noir qui pose la main sur une tombe, un chevalier lumineux se relève de la terre.'],
    ['h_grand_inquisiteur', 'Grand inquisiteur : inquisiteur à la peau grise et aux yeux jaunes, armure noire, qui fait tournoyer une lame circulaire rouge, l’air glacial.'],
    ['h_roi_revenu', 'Le Roi revenu : roi aux cheveux longs et à la barbe courte, épée reforgée à la main, qui arrive par le fleuve à la tête d’une armée de spectres verts.'],
];
