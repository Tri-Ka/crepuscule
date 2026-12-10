// Mode Défi : 30 défis, 3 par peuple (normal, moyen, dur). Le joueur ET l'adversaire ont un deck imposé.
//   - deck du joueur : un thème de sa faction (cartes portant certains tags, + les sorts de la faction), fabriqué au
//     simulateur par src/challenge-build.ts → src/challenge-decks.ts (ne pas écrire les decks à la main) ;
//   - adversaire : un héros de la campagne avec SON deck (niveau 1 / 2 / 3 selon la difficulté) ;
//   - difficulté : Cœur de l'adversaire (et Lueur max +1 en dur), réglés par le script pour viser ≈ 65 / 45 / 30 % de
//     victoires (IA contre IA).
// Récompenses de la 1re victoire (src/game/challenges.ts) : normal → gemmes, moyen → un pack de la faction,
// dur → la carte exclusive du peuple (introuvable en pack) et un titre de profil.
// Ce fichier ne dépend que des données (utilisable par les scripts node comme par le jeu).

import { L } from './i18n.ts';
import type { Faction } from './types.ts';

export type Diff = 0 | 1 | 2;
/** Cœur minimum de l'adversaire par difficulté : un humain joue mieux que l'IA du simulateur, qui sinon descend parfois à 3-4. */
export const MIN_HEART = [6, 8, 12];
export const DIFF_NAME = [L('Normal', 'Normal'), L('Moyen', 'Medium'), L('Dur', 'Hard')];

export interface ChallengeDef {
    id: string;
    faction: Faction;
    diff: Diff;
    title: string;
    /** une phrase d'ambiance (le thème du deck) */
    desc: string;
    /** tags de créatures permis (les sorts de la faction sont toujours permis) */
    tags: string[];
    /** sans aucun sort */
    noSpells?: boolean;
    /** défi à gagner avant de pouvoir jouer celui-ci (réglable dans l'admin) ; absent : ouvert d'emblée */
    after?: string;
    /** héros adverse (campagne) : son deck de campagne est repris tel quel */
    foe: string;
}

const C = (
    faction: Faction,
    diff: Diff,
    title: string,
    desc: string,
    tags: string[],
    foe: string,
    extra: Partial<ChallengeDef> = {},
): ChallengeDef => ({ id: `${faction}_${diff}`, faction, diff, title, desc, tags, foe, ...extra });

export const CHALLENGES: ChallengeDef[] = [
    C(
        'humains',
        0,
        L('La milice du village', 'The Village Militia'),
        L(
            'Fourches, piques et courage : les paysans et les soldats défendent la ferme.',
            'Pitchforks, pikes and courage: farmers and soldiers defend the farm.',
        ),
        ['paysan', 'soldat'],
        'o_grok',
    ),
    C(
        'humains',
        1,
        L('Chevalerie', 'Chivalry'),
        L(
            'Rien que des chevaliers en armure, et la foi des clercs.',
            'Nothing but armoured knights, and the clerics’ faith.',
        ),
        ['chevalier', 'clerc'],
        'sq_ombrelle',
    ),
    C(
        'humains',
        2,
        L('Pluie de flèches', 'Rain of Arrows'),
        L(
            'Les archers du roi tiennent la colline. Personne ne doit passer.',
            'The king’s archers hold the hill. No one gets through.',
        ),
        ['archer'],
        'de_vesper',
    ),
    C(
        'orcs',
        0,
        L('Ruée gobeline', 'Goblin Rush'),
        L('Petits, verts et très nombreux.', 'Small, green and very many.'),
        ['gobelin'],
        'h_aube',
    ),
    C(
        'orcs',
        1,
        L('Les dompteurs', 'The Tamers'),
        L(
            'Loups, sangliers et rats géants : la ménagerie de guerre.',
            'Wolves, boars and giant rats: the war menagerie.',
        ),
        ['bete', 'chaman'],
        'na_brunhilde',
    ),
    C(
        'orcs',
        2,
        L('Gros bras', 'Big Arms'),
        L('Grunts et brutes : on cogne d’abord, on réfléchit jamais.', 'Grunts and brutes: hit first, never think.'),
        ['grunt', 'brute'],
        'el_ilyra',
    ),
    C(
        'squelettes',
        0,
        L('Os à moelle', 'Bone Marrow'),
        L('Une armée de squelettes qui ne reste jamais couchée.', 'An army of skeletons that never stays down.'),
        ['squelette'],
        'el_sylwen',
    ),
    C(
        'squelettes',
        1,
        L('La nuit des esprits', 'Night of the Spirits'),
        L('Fantômes et revenants hantent le champ de bataille.', 'Ghosts and revenants haunt the battlefield.'),
        ['esprit', 'mortvivant'],
        'h_brandon',
    ),
    C(
        'squelettes',
        2,
        L('Le cercle des sorciers', 'The Sorcerers’ Circle'),
        L(
            'Seuls les nécromanciens ; à eux de relever les morts.',
            'Only necromancers; raising the dead is up to them.',
        ),
        ['sorcier'],
        'fe_pic',
    ),
    C(
        'elfes',
        0,
        L('Archers des cimes', 'Treetop Archers'),
        L('Depuis les branches, chaque flèche trouve sa cible.', 'From the branches, every arrow finds its mark.'),
        ['archer', 'rodeur'],
        'de_malva',
    ),
    C(
        'elfes',
        1,
        L('Les bêtes de la forêt', 'Beasts of the Forest'),
        L(
            'Cerfs, ours et loups répondent à l’appel des bois.',
            'Stags, bears and wolves answer the call of the woods.',
        ),
        ['bete', 'sylvain'],
        'sa_vieille_ecaille',
    ),
    C(
        'elfes',
        2,
        L('Le conseil des druides', 'The Druids’ Council'),
        L('Rien que des druides. La forêt elle-même se bat.', 'Nothing but druids. The forest itself fights.'),
        ['druide'],
        'sq_osric',
    ),
    C(
        'nains',
        0,
        L('Barbes de fer', 'Iron Beards'),
        L('Des nains, des haches et une bonne chope.', 'Dwarves, axes and a good tankard.'),
        ['nain', 'mineur'],
        'sa_sssak',
    ),
    C(
        'nains',
        1,
        L('Poudre et carreaux', 'Powder and Bolts'),
        L(
            'Canons et arbalètes : on tire de loin, bien à l’abri.',
            'Cannons and crossbows: shoot from afar, safe and sound.',
        ),
        ['artilleur', 'arbaletrier'],
        'pi_anne',
    ),
    C(
        'nains',
        2,
        L('Runes et golems', 'Runes and Golems'),
        L('Les forgerons réveillent les colosses de pierre.', 'The smiths wake the stone giants.'),
        ['golem', 'runiste', 'forgeron'],
        'dr_vorlag',
    ),
    C(
        'demons',
        0,
        L('Pluie de diablotins', 'Imp Shower'),
        L('Ils explosent, ils ricanent, ils reviennent.', 'They explode, they cackle, they come back.'),
        ['diablotin', 'demoniste'],
        'fe_morgane',
    ),
    C(
        'demons',
        1,
        L('Molosses de l’abîme', 'Hounds of the Abyss'),
        L('Les bêtes de l’enfer sont lâchées.', 'The hounds of hell are loose.'),
        ['bete'],
        'el_faelar',
    ),
    C(
        'demons',
        2,
        L('Seigneurs des abîmes', 'Lords of the Abyss'),
        L(
            'Pas un seul sort : rien que des démons, les plus grands.',
            'Not a single spell: only demons, the greatest ones.',
        ),
        ['demon'],
        'na_helga',
        { noSpells: true },
    ),
    C(
        'fees',
        0,
        L('Lutins farceurs', 'Prankster Sprites'),
        L('Des farces, des grimaces et beaucoup de bruit.', 'Pranks, faces and a lot of noise.'),
        ['lutin', 'farfadet'],
        'sq_mortifer',
    ),
    C(
        'fees',
        1,
        L('Le petit peuple', 'The Little Folk'),
        L(
            'Champignons, papillons et insectes : toute la prairie se lève.',
            'Mushrooms, butterflies and bugs: the whole meadow rises.',
        ),
        ['champignon', 'papillon', 'insecte', 'korrigan'],
        'o_zog',
    ),
    C(
        'fees',
        2,
        L('La cour des fées', 'The Fairy Court'),
        L('La reine ne reçoit que des fées. Et sans sortilèges.', 'The queen only receives fairies. And no spells.'),
        ['fee'],
        'h_fleche',
        { noSpells: true },
    ),
    C(
        'sauriens',
        0,
        L('La mare', 'The Pond'),
        L('Grenouilles et tortues : lents, gluants, tenaces.', 'Frogs and turtles: slow, slimy, stubborn.'),
        ['grenouille', 'tortue', 'bete'],
        'pi_barbe_grise',
    ),
    C(
        'sauriens',
        1,
        L('Crachats et sortilèges', 'Spit and Spells'),
        L('Les cracheurs et les chamans du marais.', 'The spitters and the shamans of the swamp.'),
        ['cracheur', 'chaman', 'sorcier'],
        'h_brandon',
    ),
    C(
        'sauriens',
        2,
        L('Les dents de la vase', 'Jaws of the Mud'),
        L('Rien que des crocodiles. Bon courage.', 'Nothing but crocodiles. Good luck.'),
        ['croco'],
        'el_ilyra',
    ),
    C(
        'pirates',
        0,
        L('Équipage de fortune', 'Makeshift Crew'),
        L(
            'Mousses, cuistots et perroquets : tout le monde sur le pont !',
            'Cabin boys, cooks and parrots: all hands on deck!',
        ),
        ['moussaillon', 'perroquet', 'cuisinier', 'vigie', 'flibustier'],
        'na_durgan',
    ),
    C(
        'pirates',
        1,
        L('Feu à volonté', 'Fire at Will'),
        L('Canonniers et mousquetaires : la poudre parle.', 'Gunners and musketeers: the powder speaks.'),
        ['canonnier', 'mousquetaire', 'capitaine'],
        'dr_gruk',
    ),
    C(
        'pirates',
        2,
        L('Le vaisseau fantôme', 'The Ghost Ship'),
        L('Sirènes et fantômes d’un navire englouti.', 'Sirens and ghosts of a sunken ship.'),
        ['fantome', 'sirene', 'bete'],
        'o_vipere',
    ),
    C(
        'dragons',
        0,
        L('La horde kobolde', 'The Kobold Horde'),
        L(
            'Les petits kobolds gardent le trésor… à leur manière.',
            'The little kobolds guard the hoard… in their own way.',
        ),
        ['kobold'],
        'sa_sssak',
    ),
    C(
        'dragons',
        1,
        L('Les chevaucheurs', 'The Riders'),
        L('Dragonniers et wyvernes, maîtres du ciel.', 'Dragon riders and wyverns, masters of the sky.'),
        ['dragonnier', 'wyverne'],
        'fe_titania',
    ),
    C(
        'dragons',
        2,
        L('Rien que des dragons', 'Only Dragons'),
        L('Pas un sort, pas un kobold : des dragons, des vrais.', 'No spells, no kobolds: dragons, real ones.'),
        ['dragon', 'oeuf'],
        'sq_osric',
        { noSpells: true },
    ),
];
export const CHALLENGE_BY_ID: Record<string, ChallengeDef> = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
