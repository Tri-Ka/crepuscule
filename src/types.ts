// Types partagés du jeu. Aucune dépendance : Node 22 exécute le TypeScript directement.

export type Faction =
    'humains' | 'orcs' | 'squelettes' | 'elfes' | 'nains' | 'demons' | 'fees' | 'sauriens' | 'pirates' | 'dragons';
/** Les six peuples d'origine (campagne 1 « Crépuscule »). */
export const ORIGINAL_FACTIONS = ['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons'] as const;
/** Rareté : « commune » s'affiche « Classique ». */
export type Rarity = 'commune' | 'rare' | 'legendaire';
export type Keyword = 'raid' | 'venin' | 'perforant' | 'armure' | 'rempart';

/** Condition de bonus dynamique. "par" = le bonus se répète pour chaque occurrence. */
export type ScalingCond =
    | { c: 'adjAlly' } // par allié voisin (gauche / droite dans la rangée)
    | { c: 'adjTag'; tag: string } // par voisin portant le tag
    | { c: 'allyTag'; tag: string } // par AUTRE allié sur le plateau portant le tag
    | { c: 'allies' } // par AUTRE allié sur le plateau
    | { c: 'enemies' } // par créature ennemie sur le plateau
    | { c: 'dead' } // par créature alliée morte depuis que la carte est arrivée en main
    | { c: 'alone' } // fixe : aucun autre allié
    | { c: 'full' } // fixe : le plateau allié est plein
    | { c: 'day' } // fixe : pendant le Jour
    | { c: 'night' } // fixe : pendant la Nuit
    | { c: 'heartLE'; n: number } // fixe : Cœur allié <= n
    | { c: 'front' } // fixe : en 1re ligne
    | { c: 'back' }; // fixe : en 2e ligne

export interface Scaling {
    stat: 'atk' | 'hp';
    amount: number;
    when: ScalingCond;
}

export type Effect =
    | { t: 'healHeart'; n: number } // soigne son Cœur
    | { t: 'hurtHeart'; n: number } // blesse le Cœur ennemi
    | { t: 'hitEnemy'; n: number } // blesse la créature ennemie la plus forte (ATQ), la plus à gauche en cas d'égalité
    | { t: 'hitAllEnemies'; n: number } // blesse toutes les créatures ennemies
    | { t: 'buffAdjacent'; atk: number; hp: number }
    | { t: 'buffAllies'; atk: number; hp: number }
    | { t: 'buffSelf'; atk: number; hp: number }
    | { t: 'draw'; n: number }
    | { t: 'hitTarget'; n: number } // sort : blesse la créature ennemie ciblée
    | { t: 'killTargetIfHpLE'; n: number } // sort : détruit la cible ennemie si ses PV restants <= n
    | { t: 'buffTarget'; atk: number; hp: number } // sort : buff d'un allié ciblé
    | { t: 'healTarget'; n: number } // sort : soigne un allié ciblé
    | { t: 'armorTarget' }
    | { t: 'poisonTarget' }
    | { t: 'weakenTarget'; atk: number } // malédiction : −atk ATQ à une créature ennemie ciblée              // empoisonne une créature ennemie ciblée (sauf Armure)               // sort : donne Armure à un allié ciblé
    | { t: 'poisonEnemy' } // empoisonne la créature ennemie la plus forte (sauf Armure)
    | { t: 'poisonAllEnemies' } // empoisonne toutes les créatures ennemies (sauf Armure)
    | { t: 'sleepTarget' } // sort : endort une créature ennemie ciblée (elle n'attaque pas à son prochain tour)
    | { t: 'sleepEnemy' } // endort la créature ennemie la plus forte
    | { t: 'sleepAllEnemies' } // endort toutes les créatures ennemies
    | { t: 'returnFromGrave'; n: number } // remet en main les n dernières créatures alliées mortes (défausse)
    | { t: 'reviveFromGrave'; n: number } // fait revenir sur le plateau les n dernières créatures alliées mortes
    | { t: 'summon'; id: string; n: number } // invoque n exemplaires d'une carte prédéfinie (hors deck), à droite de la source
    | { t: 'summonFromDeck'; n: number } // pose les n premières créatures du deck, à droite de la source
    | { t: 'bounceTarget' } // sort : renvoie une créature ennemie ciblée dans la main de son propriétaire
    | { t: 'bounceEnemy' } // renvoie la créature ennemie la plus forte dans la main adverse
    | { t: 'bounceAllEnemies'; maxCost: number } // renvoie en main toutes les créatures ennemies de coût <= maxCost
    | { t: 'discardEnemy'; n: number } // l'adversaire défausse n cartes de son choix (au début de son prochain tour)
    // emplacements marqués (pièges, bénédictions) : la marque attend sur un emplacement VIDE et s'applique à la
    // prochaine créature qui s'y pose (pose, invocation, déplacement), puis disparaît. Une seule marque par emplacement.
    | { t: 'markEnemySlot'; mark: SlotMark } // sort : sur l'emplacement vide ennemi choisi (cible 'enemySlot')
    | { t: 'markAllySlot'; mark: SlotMark } // sort : sur son emplacement vide choisi (cible 'allySlot')
    | { t: 'markEnemySlots'; mark: SlotMark } // sur tous les emplacements vides ennemis
    | { t: 'markAllySlots'; mark: SlotMark } // sur tous ses emplacements vides
    | { t: 'markAdjacentSlots'; mark: SlotMark } // créature : sur les emplacements vides voisins (même ligne)
    | { t: 'markOwnSlot'; mark: SlotMark }; // À la mort : sur l'emplacement que la créature laisse vide

/** Ce que fait une marque d'emplacement à la créature qui s'y pose. */
export interface SlotMark {
    /** Bonus (ou malus si négatif) permanent d'ATQ / de PV. */
    atk?: number;
    hp?: number;
    /** Dégâts à l'arrivée (l'Armure les absorbe). */
    dmg?: number;
    armor?: boolean;
    /** Empoisonnée à l'arrivée (sauf Armure). */
    poison?: boolean;
    /** S'endort à l'arrivée (n'attaque pas à son prochain tour). */
    sleep?: boolean;
    /** Peut attaquer dès son arrivée (comme Raid). */
    raid?: boolean;
}

/** Marque posée sur un emplacement d'un joueur. */
export interface PlacedMark extends SlotMark {
    row: 0 | 1;
    slot: number;
    /** Camp qui l'a posée (0 / 1) : piège adverse ou bénédiction alliée. */
    by: 0 | 1;
    /** Carte qui l'a posée (nom et illustration dans l'interface). */
    src: string;
}

/** Croissance : à chaque Jour (ou Nuit) passé sur le plateau, la créature gagne la stat pour de bon. */
export interface Grow {
    stat: 'atk' | 'hp';
    amount: number;
    when: 'day' | 'night';
}

/** Cible d'un sort : aucune, une créature ennemie / alliée, ou un emplacement vide ennemi / allié (marques). */
export type SpellTarget = 'none' | 'enemy' | 'ally' | 'enemySlot' | 'allySlot';

/** Arme de mêlée tenue sur l'illustration : lame (épée, dague, faux…), hache, lance (pique, trident…), contondant
 *  (masse, marteau, gourdin, bâton, grimoire, poêle…), mains nues, crocs, griffes. */
export type Weapon = 'lame' | 'hache' | 'lance' | 'contondant' | 'mains' | 'crocs' | 'griffes';

/** Ce qui figure sur l'illustration : genre ou espèce de chaque personnage (les cris, les voix et les effets peuvent en dépendre). */
export type FigureKind =
    | 'homme'
    | 'femme'
    | 'enfant'
    | 'animal'
    | 'oiseau'
    | 'insecte'
    | 'reptile'
    | 'poisson'
    | 'plante'
    | 'monstre'
    | 'mort' // squelette, fantôme, mort-vivant
    | 'golem' // pierre, métal, élémentaire
    | 'objet'; // machine, navire, objet animé

/** Un groupe de personnages identiques sur l'illustration : « 3 femmes », « 1 homme ». */
export interface Figure {
    kind: FigureKind;
    /** combien (1 par défaut) */ n?: number;
}

export interface Card {
    id: string;
    name: string;
    faction: Faction;
    kind: 'creature' | 'spell';
    /** false pour les cartes invoquées : elles n'entrent dans aucun deck. */
    collectible: boolean;
    /** Coût en mana. */
    cost: number;
    /** Rareté (packs) et carte de base (débloquée d'office) : voir src/cards/rarity.ts. */
    rarity?: Rarity;
    basic?: boolean;
    atk: number;
    hp: number;
    tags: string[];
    keywords: Keyword[];
    scaling: Scaling[];
    onPlay: Effect[];
    onDeath: Effect[];
    /** Croissance à chaque Jour / Nuit (voir Grow). */
    grow: Grow[];
    /** Créature diurne / nocturne : dort (n'attaque pas) pendant le Jour ('day') ou la Nuit ('night'). */
    sleeps?: 'day' | 'night';
    /** Ce que la créature tient sur son illustration pour frapper au corps à corps : choisit l'image et le son du coup
     *  (contondant et mains nues sonnent comme un coup de poing). Sans lui, deviné d'après le nom et les tags. */
    weapon?: Weapon;
    /** Personnages de l'illustration, du principal au secondaire (ex. [{ kind: 'femme' }, { kind: 'homme', n: 2 }]). */
    figures?: Figure[];
    /** Pour les sorts : type de cible attendu (une créature, ou un emplacement vide pour les marques). */
    target: SpellTarget;
    text: string;
    /** Texte de règle écrit à la main dans l'espace admin : remplace les lignes calculées d'après les effets. */
    customText?: string;
    /** Désactivée dans l'espace admin : hors des decks, des packs et de la collection, comme si elle n'existait pas. */
    disabled?: boolean;
    /** Exclusive : jamais en pack ni en légendaire offerte ; se gagne seulement en récompense (campagne, défi). */
    exclusive?: boolean;
}

export interface Creature {
    uid: number;
    cardId: string;
    damage: number;
    buffAtk: number;
    buffHp: number;
    armor: boolean;
    /** Numéro du tour où la créature est arrivée (elle n'attaque pas ce tour-là, sauf Raid). */
    summonedTurn: number;
    /** A déjà attaqué ce tour-ci (ou s'est déplacée : elle n'attaque plus ce tour-ci). */
    attacked: boolean;
    /** Ligne : 0 = 1re ligne (devant, protège la 2e et le Cœur), 1 = 2e ligne (derrière). */
    row: 0 | 1;
    /** Emplacement dans la ligne, 0 à ROW_SIZE-1. Les voisins sont les emplacements adjacents de la même ligne. */
    slot: number;
    /** Tour du dernier déplacement (une fois par tour). */
    movedTurn: number;
    /** Empoisonnée (Venin) : tours restants ; perd POISON_DMG PV au début de chacun des tours de son camp. */
    poison?: number;
    /** Endormie : n'attaque pas tant que le tour global est ≤ cette valeur (sommeil infligé par un effet). */
    sleepUntil?: number;
    /** Réveillée par une attaque : la créature diurne / nocturne ne dort plus pendant cette phase (floor(tour / 2)). */
    wokePhase?: number;
    /** PV « prêtés » par le cycle Jour / Nuit pour ne pas mourir au changement : repris au changement suivant. */
    cycleDebt?: number;
    /** Peut attaquer dès son arrivée (marque d'emplacement « Raid »). */
    rush?: boolean;
    /** Valeur de `dead` quand elle est arrivée en main : seuls les alliés morts depuis comptent pour son bonus. */
    deadBase?: number;
}

export interface Player {
    heart: number;
    deck: string[]; // le haut du deck est la fin du tableau
    hand: string[];
    board: Creature[]; // triées par ligne puis emplacement ; les index des actions désignent cet ordre
    /** Cartes rappelées ce tour-ci : elles ne peuvent pas être rejouées avant le tour suivant. */
    recalled: string[];
    /** Blessures des créatures rappelées en main (PV perdus, poison) : elles les gardent quand on les rejoue. */
    wounds?: { id: string; damage: number; poison?: number }[];
    /** Marques posées sur ses emplacements vides (pièges adverses, bénédictions alliées). */
    marks?: PlacedMark[];
    /** Cartes à défausser (au choix) avant de jouer quoi que ce soit : imposé par un effet adverse (discardEnemy). */
    discardDue?: number;
    /** Carte adverse qui a imposé la dernière défausse (id) : l'interface la montre pendant le choix. */
    discardFrom?: string;
    /** Ravitaillement déjà utilisé ce tour-ci. */
    supplied: boolean;
    /** Faction du joueur (déduite du deck). */
    faction: Faction;
    /** Héros du joueur (voir src/heroes.ts) : donne son pouvoir. */
    hero: string;
    /** Pouvoir du héros déjà utilisé ce tour-ci. */
    powered: boolean;
    mana: number;
    maxMana: number;
    /** Campagne : PV max du Cœur et Lueur max de ce joueur, s'ils diffèrent des réglages (CONFIG.HEART, CONFIG.MAX_MANA). */
    maxHeart?: number;
    manaCap?: number;
    dead: number;
    /** Cartes en main dont le bonus compte les alliés morts : valeur de `dead` à l'arrivée de chaque exemplaire en main. */
    deadMarks?: Record<string, number[]>;
    played: number;
    /** Défausse : cartes mortes (créatures du deck) et sorts joués, dans l'ordre (la dernière à la fin). */
    grave: string[];
}

export interface GameState {
    players: [Player, Player];
    active: 0 | 1;
    turn: number; // compteur global de tours (0-based)
    /** Un seul temps par tour : poser, déplacer, rappeler, piocher et attaquer dans l'ordre voulu. */
    phase: 'main';
    /** Ordre des événements de bataille (tiré au début de la partie). */
    events: string[];
    nextUid: number;
    winner: null | 0 | 1 | 'draw';
    endReason: string;
    /** Créatures renvoyées en main pendant la dernière action (uid) : l'interface les fait voler vers la main. */
    bounced?: number[];
    /** Emplacements dont les marques viennent de se déclencher (dernière action) : l'interface les fait éclater. */
    triggered?: { side: 0 | 1; row: 0 | 1; slot: number; trap: boolean }[];
}

export type Action =
    | {
          type: 'play';
          handIdx: number;
          row?: 0 | 1;
          slot?: number;
          push?: -1 | 1 | 'v';
          target?: { idx: number; idx2?: number };
      } // créature : emplacement libre choisi ; sort à deux effets ciblés : idx2 = cible du 2e
    | { type: 'move'; idx: number; row: 0 | 1; slot: number } // déplacer une créature vers un emplacement libre (gratuit, 1×/tour)
    | { type: 'recall'; idx: number } // rappeler une créature en main (1 Lueur)
    | { type: 'supply' }
    | { type: 'power'; idx?: number; aims?: number[]; row?: 0 | 1; slot?: number } // pouvoir du héros (1×/tour) ; idx : allié ou ennemi ciblé ; aims : une cible par effet visé (pouvoir `each`, -1 si son camp est vide)                                                     // Ravitaillement : payer de la Lueur pour piocher 1 (1×/tour)
    | { type: 'attack'; attacker: number; target: number | 'heart' }
    | { type: 'discard'; handIdx: number } // défausse imposée : la carte choisie
    | { type: 'endTurn' };
