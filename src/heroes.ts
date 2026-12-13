// Héros : 3 par faction. Chacun a un pouvoir utilisable une fois par tour contre de la Lueur.
// L'image du héros est `heros_<id>` (art/heros/, planche art/planches/heros-01.png).

import type { Effect, Faction } from './types.ts';
import { L } from './i18n.ts';
import { HEROES_FEES } from './cards/fees.ts';
import { HEROES_SAURIENS } from './cards/sauriens.ts';
import { HEROES_PIRATES } from './cards/pirates.ts';
import { HEROES_DRAGONS } from './cards/dragons.ts';

export interface HeroPower {
    name: string;
    text: string;
    cost: number;
    /**
     * Cible du pouvoir : un allié, une créature ennemie, aucune, ou `each` : une cible choisie pour chaque effet
     * « … visée » (dans l'ordre des effets ; chacun vise un allié ou un ennemi selon son type).
     */
    target: 'ally' | 'enemy' | 'none' | 'each';
    effects: Effect[];
    /** Effet visuel joué par l'interface. */
    fx: 'bless' | 'rage' | 'summon' | 'shot' | 'curse';
}

export interface Hero {
    id: string;
    faction: Faction;
    name: string;
    title: string;
    power: HeroPower;
    hidden?: boolean;
}

export const HEROES: Hero[] = [
    {
        id: 'h_aube',
        faction: 'humains',
        name: L('Dame Aube', 'Lady Dawn'),
        title: L('Prêtresse de guerre', 'War Priestess'),
        power: {
            name: L('Bénédiction', 'Blessing'),
            text: L('+1/+1 à un allié', '+1/+1 to an ally'),
            cost: 2,
            target: 'ally',
            effects: [{ t: 'buffTarget', atk: 1, hp: 1 }],
            fx: 'bless',
        },
    },
    {
        id: 'h_brandon',
        faction: 'humains',
        name: L('Sire Brandon', 'Sir Brandon'),
        title: L('Capitaine', 'Captain'),
        power: {
            name: L('Appel aux armes', 'Call to Arms'),
            text: L('Invoque une Recrue 1/1', 'Summon a 1/1 Recruit'),
            cost: 2,
            target: 'none',
            effects: [{ t: 'summon', id: 'h_x_recrue', n: 1 }],
            fx: 'summon',
        },
    },
    {
        id: 'h_fleche',
        faction: 'humains',
        name: L('Maître Flèche', 'Master Arrow'),
        title: L('Arbalétrier vétéran', 'Veteran Crossbowman'),
        power: {
            name: L('Carreau', 'Bolt'),
            text: L('1 dégât à une créature ennemie', '1 damage to an enemy creature'),
            cost: 3,
            target: 'enemy',
            effects: [{ t: 'hitTarget', n: 1 }],
            fx: 'shot',
        },
    },
    {
        id: 'o_grok',
        faction: 'orcs',
        name: L('Grok le Furieux', 'Grok the Furious'),
        title: L('Chef de guerre', 'Warchief'),
        power: {
            name: L('Rage', 'Rage'),
            text: L('+2 ATQ à un allié', '+2 ATK to an ally'),
            cost: 2,
            target: 'ally',
            effects: [{ t: 'buffTarget', atk: 2, hp: 0 }],
            fx: 'rage',
        },
    },
    {
        id: 'o_zog',
        faction: 'orcs',
        name: L('Zog le Bricoleur', 'Zog the Tinkerer'),
        title: L('Gobelin de génie', 'Goblin Genius'),
        power: {
            name: L('Renfort gobelin', 'Goblin Backup'),
            text: L('Invoque un Gobelin 1/1', 'Summon a 1/1 Goblin'),
            cost: 3,
            target: 'none',
            effects: [{ t: 'summon', id: 'o_x_gobelin', n: 1 }],
            fx: 'summon',
        },
    },
    {
        id: 'o_vipere',
        faction: 'orcs',
        name: L('Mère Vipère', 'Mother Viper'),
        title: L('Chamane', 'Shaman'),
        power: {
            name: L('Venin rampant', 'Creeping Venom'),
            text: L(
                'Empoisonne une créature ennemie (−1 PV par tour, 3 tours)',
                'Poison an enemy creature (−1 HP per turn, 3 turns)',
            ),
            cost: 3,
            target: 'enemy',
            effects: [{ t: 'poisonTarget' }],
            fx: 'curse',
        },
    },
    {
        id: 'sq_mortifer',
        faction: 'squelettes',
        name: L('Mortifer', 'Mortifer'),
        title: L('Sorcier squelette', 'Skeleton Sorcerer'),
        power: {
            name: L('Relever', 'Raise'),
            text: L('Invoque un Golem d’os 2/3 (Rempart)', 'Summon a 2/3 Bone Golem (Bulwark)'),
            cost: 2,
            target: 'none',
            effects: [{ t: 'summon', id: 'sq_x_golem', n: 1 }],
            fx: 'summon',
        },
    },
    {
        id: 'sq_ombrelle',
        faction: 'squelettes',
        name: L('Dame Ombrelle', 'Lady Umbra'),
        title: L('Nécromancienne', 'Necromancer'),
        power: {
            name: L('Malédiction', 'Curse'),
            text: L('−2 ATQ à une créature ennemie', '−2 ATK to an enemy creature'),
            cost: 2,
            target: 'enemy',
            effects: [{ t: 'weakenTarget', atk: 2 }],
            fx: 'curse',
        },
    },
    {
        id: 'sq_osric',
        faction: 'squelettes',
        name: L('Sire Osric', 'Sir Osric'),
        title: L('Chevalier mort', 'Dead Knight'),
        power: {
            name: L('Fauchage', 'Reaping'),
            text: L('Détruit une créature ennemie à 2 PV ou moins', 'Destroy an enemy creature with 2 HP or less'),
            cost: 2,
            target: 'enemy',
            effects: [{ t: 'killTargetIfHpLE', n: 2 }],
            fx: 'shot',
        },
    },
    {
        id: 'el_sylwen',
        faction: 'elfes',
        name: L('Sylwen', 'Sylwen'),
        title: L('Archère des cimes', 'Treetop Archer'),
        power: {
            name: L('Tir lunaire', 'Moonshot'),
            text: L('2 dégâts à une créature ennemie', '2 damage to an enemy creature'),
            cost: 4,
            target: 'enemy',
            effects: [{ t: 'hitTarget', n: 2 }],
            fx: 'shot',
        },
    },
    {
        id: 'el_faelar',
        faction: 'elfes',
        name: L('Faelar', 'Faelar'),
        title: L('Druide', 'Druid'),
        power: {
            name: L('Sève', 'Sap'),
            text: L('Soigne 2 PV à un allié', 'Heal an ally for 2 HP'),
            cost: 4,
            target: 'ally',
            effects: [{ t: 'healTarget', n: 2 }],
            fx: 'bless',
        },
    },
    {
        id: 'el_ilyra',
        faction: 'elfes',
        name: L('Ilyra', 'Ilyra'),
        title: L('Reine des elfes', 'Elf Queen'),
        power: {
            name: L('Sagesse', 'Wisdom'),
            text: L('Pioche une carte, +1 PV au Cœur', 'Draw a card, +1 HP to your Heart'),
            cost: 2,
            target: 'none',
            effects: [
                { t: 'draw', n: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'summon',
        },
    },
    {
        id: 'na_durgan',
        faction: 'nains',
        name: L('Durgan', 'Durgan'),
        title: L('Haut-roi', 'High King'),
        power: {
            name: L('Appel du clan', 'Clan Call'),
            text: L('Invoque un Apprenti nain 1/2', 'Summon a 1/2 Dwarf Apprentice'),
            cost: 2,
            target: 'none',
            effects: [{ t: 'summon', id: 'na_x_apprenti', n: 1 }],
            fx: 'summon',
        },
    },
    {
        id: 'na_brunhilde',
        faction: 'nains',
        name: L('Brunnar', 'Brunnar'),
        title: L('Maître de forge', 'Forge Master'),
        power: {
            name: L('Trempe', 'Tempering'),
            text: L('Donne Armure et +1 ATQ à un allié', 'Give an ally Armor and +1 ATK'),
            cost: 2,
            target: 'ally',
            effects: [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 0 }],
            fx: 'bless',
        },
    },
    {
        id: 'na_helga',
        faction: 'nains',
        name: L('Helgor', 'Helgor'),
        title: L('Canonnier', 'Cannoneer'),
        power: {
            name: L('Tir de mortier', 'Mortar Shot'),
            text: L('1 dégât à une créature ennemie', '1 damage to an enemy creature'),
            cost: 2,
            target: 'enemy',
            effects: [{ t: 'hitTarget', n: 1 }],
            fx: 'shot',
        },
    },
    {
        id: 'de_malva',
        faction: 'demons',
        name: L('Malva', 'Malva'),
        title: L('Démoniste', 'Warlock'),
        power: {
            name: L('Invocation', 'Summoning'),
            text: L('Invoque un Diablotin 1/1 (1 dégât à sa mort)', 'Summon a 1/1 Imp (1 damage on death)'),
            cost: 3,
            target: 'none',
            effects: [{ t: 'summon', id: 'de_x_diablotin', n: 1 }],
            fx: 'summon',
        },
    },
    {
        id: 'de_azrak',
        faction: 'demons',
        name: L('Azrak', 'Azrak'),
        title: L('Seigneur des abîmes', 'Lord of the Abyss'),
        power: {
            name: L('Fureur infernale', 'Infernal Fury'),
            text: L('+2/+1 à un allié', '+2/+1 to an ally'),
            cost: 2,
            target: 'ally',
            effects: [{ t: 'buffTarget', atk: 2, hp: 1 }],
            fx: 'rage',
        },
    },
    {
        id: 'de_vesper',
        faction: 'demons',
        name: L('Vesper', 'Vesper'),
        title: L('Reine des succubes', 'Succubus Queen'),
        power: {
            name: L('Vague de feu', 'Wave of Fire'),
            text: L('1 dégât à toutes les créatures ennemies', '1 damage to all enemy creatures'),
            cost: 5,
            target: 'none',
            effects: [{ t: 'hitAllEnemies', n: 1 }],
            fx: 'summon',
        },
    },
    // nouvelles factions : héros déclarés dans leur fichier de cartes
    ...HEROES_FEES,
    ...HEROES_SAURIENS,
    ...HEROES_PIRATES,
    ...HEROES_DRAGONS,
];

export const HIDDEN_HEROES: Hero[] = [
    {
        id: 'h_varn_repenti',
        faction: 'humains',
        hidden: true,
        name: L('Varn repenti', 'Varn the Redeemed'),
        title: L('Général en quête de rédemption', 'General seeking redemption'),
        power: {
            name: L('Ombre disciplinée', 'Disciplined Shadow'),
            text: L('−1 ATQ à une créature ennemie et pioche une carte', '−1 ATK to an enemy creature and draw a card'),
            cost: 3,
            target: 'enemy',
            effects: [
                { t: 'weakenTarget', atk: 1 },
                { t: 'draw', n: 1 },
            ],
            fx: 'curse',
        },
    },
    {
        id: 'o_chamane_cendres',
        faction: 'orcs',
        hidden: true,
        name: L('Chamane des cendres', 'Ash Shaman'),
        title: L('Voix des esprits libérés', 'Voice of the Freed Spirits'),
        power: {
            name: L('Braise vivante', 'Living Ember'),
            text: L('+1/+1 à un allié et +1 PV au Cœur', '+1/+1 to an ally and +1 HP to your Heart'),
            cost: 3,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 1, hp: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'bless',
        },
    },
    {
        id: 'sq_general',
        faction: 'squelettes',
        hidden: true,
        name: L('Général des tombes', 'General of Graves'),
        title: L('Chef de la légion', 'Commander of the Legion'),
        power: {
            name: L('Ordre funèbre', 'Grave Command'),
            text: L(
                '−1 ATQ à une créature ennemie et +1 PV au Cœur',
                '−1 ATK to an enemy creature and +1 HP to your Heart',
            ),
            cost: 2,
            target: 'enemy',
            effects: [
                { t: 'weakenTarget', atk: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'curse',
        },
    },
    {
        id: 'na_runa',
        faction: 'nains',
        hidden: true,
        name: L('Runar', 'Runar'),
        title: L('Graveur de runes', 'Rune Carver'),
        power: {
            name: L('Rune de résistance', 'Rune of Endurance'),
            text: L('+2 PV à un allié et +1 PV au Cœur', '+2 HP to an ally and +1 HP to your Heart'),
            cost: 3,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 0, hp: 2 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'bless',
        },
    },
    {
        id: 'el_aelune',
        faction: 'elfes',
        hidden: true,
        name: L('Aélune', 'Aelune'),
        title: L('Messagère des dragons', 'Dragon Emissary'),
        power: {
            name: L('Souffle partagé', 'Shared Breath'),
            text: L('+1 PV à un allié et +1 PV au Cœur', '+1 HP to an ally and +1 HP to your Heart'),
            cost: 2,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 0, hp: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'bless',
        },
    },
    {
        id: 'de_sorya',
        faction: 'demons',
        hidden: true,
        name: L('Soran', 'Soran'),
        title: L('La Bête des fosses', 'The Beast of the Pits'),
        power: {
            name: L('Ration de guerre', 'War Ration'),
            text: L('+1 ATQ à un allié, puis pioche une carte', '+1 ATK to an ally, then draw a card'),
            cost: 3,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 1, hp: 0 },
                { t: 'draw', n: 1 },
            ],
            fx: 'rage',
        },
    },
    {
        id: 'fe_brume',
        faction: 'fees',
        hidden: true,
        name: L('Brume', 'Mist'),
        title: L('Mortelle devenue fée', 'Mortal Turned Fairy'),
        power: {
            name: L('Voile de brume', 'Veil of Mist'),
            text: L(
                '−1 ATQ à une créature ennemie et +1 PV au Cœur',
                '−1 ATK to an enemy creature and +1 HP to your Heart',
            ),
            cost: 2,
            target: 'enemy',
            effects: [
                { t: 'weakenTarget', atk: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'curse',
        },
    },
    {
        id: 'sa_tlaxi',
        faction: 'sauriens',
        hidden: true,
        name: L('Tlaxi', 'Tlaxi'),
        title: L('Enfant de braise', 'Child of Embers'),
        power: {
            name: L('Chaleur nouvelle', 'New Warmth'),
            text: L('+1/+1 à un allié et +1 PV au Cœur', '+1/+1 to an ally and +1 HP to your Heart'),
            cost: 3,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 1, hp: 1 },
                { t: 'healHeart', n: 1 },
            ],
            fx: 'bless',
        },
    },
    {
        id: 'dr_braise',
        faction: 'dragons',
        hidden: true,
        name: L('Braise', 'Ember'),
        title: L('Dernier dragonneau', 'Last Hatchling'),
        power: {
            name: L('Première flamme', 'First Flame'),
            text: L('+1 ATQ à un allié, puis pioche une carte', '+1 ATK to an ally, then draw a card'),
            cost: 3,
            target: 'ally',
            effects: [
                { t: 'buffTarget', atk: 1, hp: 0 },
                { t: 'draw', n: 1 },
            ],
            fx: 'rage',
        },
    },
    {
        id: 'pi_malo',
        faction: 'pirates',
        hidden: true,
        name: L('Malo l’Étale', 'Malo Slackwater'),
        title: L('Navigateur de Port-Franc', 'Navigator of Freeport'),
        power: {
            name: L('Passage en force', 'Forced Passage'),
            text: L(
                'Pioche une carte et inflige 1 dégât au Cœur ennemi',
                'Draw a card and deal 1 damage to the enemy Heart',
            ),
            cost: 3,
            target: 'none',
            effects: [
                { t: 'draw', n: 1 },
                { t: 'hurtHeart', n: 1 },
            ],
            fx: 'shot',
        },
    },
];

/** Boss final secret de la campagne (après les 18 héros) : deck mêlant les six peuples. Hors des listes de choix
 *  (HEROES, HEROES_OF) ; sa « faction » (démons) sert au moteur pour ses Gardes et au décor. */
export const BOSS: Hero = {
    id: 'x_eclipse',
    faction: 'demons',
    name: L('L’Éclipse', 'The Eclipse'),
    title: L('Maîtresse du Crépuscule', 'Mistress of the Twilight'),
    power: {
        name: L('Éclipse', 'Eclipse'),
        text: L('2 dégâts à une créature ennemie, pioche une carte', '2 damage to an enemy creature, draw a card'),
        cost: 4,
        target: 'enemy',
        effects: [
            { t: 'hitTarget', n: 2 },
            { t: 'draw', n: 1 },
        ],
        fx: 'curse',
    },
};

/** Boss final de la campagne 2 « Les Éclats » (après les 12 héros des quatre peuples lointains) : le reflet laissé par
 *  l'Éclipse brisée. Hors des listes de choix ; sa « faction » (fées) sert au moteur pour ses Gardes et au décor. */
export const BOSS2: Hero = {
    id: 'x_reflet',
    faction: 'fees',
    name: L('Le Reflet de l’Éclipse', 'The Eclipse’s Reflection'),
    title: L('Silhouette de miroir brisé', 'Silhouette of Broken Mirror'),
    power: {
        name: L('Reflet', 'Reflection'),
        text: L(
            'Renvoie une créature ennemie dans la main adverse, pioche une carte',
            'Return an enemy creature to its owner’s hand, draw a card',
        ),
        cost: 4,
        target: 'enemy',
        effects: [{ t: 'bounceTarget' }, { t: 'draw', n: 1 }],
        fx: 'curse',
    },
};

export const VARN: Hero = {
    id: 'h_varn',
    faction: 'humains',
    name: L('Général Varn', 'General Varn'),
    title: L('Traître de Hautemure', 'Traitor of Hautemure'),
    power: HEROES[1].power,
};

export const PALADIN: Hero = {
    id: 'h_paladin',
    faction: 'humains',
    name: L('Haut-Paladin Solmar', 'High Paladin Solmar'),
    title: L('Chef de la croisade', 'Leader of the Crusade'),
    power: HEROES[0].power,
};

export const ARCHIMAGE: Hero = {
    id: 'h_archimage',
    faction: 'humains',
    name: L('Archimage Malrec', 'Archmage Malrec'),
    title: L('Maître des sceaux', 'Master of Seals'),
    power: {
        name: L('Sceau arcanique', 'Arcane Seal'),
        text: L('2 dégâts à une créature ennemie', '2 damage to an enemy creature'),
        cost: 4,
        target: 'enemy',
        effects: [{ t: 'hitTarget', n: 2 }],
        fx: 'curse',
    },
};

export const ZYRATHIEL: Hero = {
    id: 'dr_zyrathiel',
    faction: 'dragons',
    name: L('Zyrathiel', 'Zyrathiel'),
    title: L('Dragon ancestral', 'Ancestral Dragon'),
    power: {
        name: L('Feu ancien', 'Ancient Fire'),
        text: L('2 dégâts à une créature ennemie', '2 damage to an enemy creature'),
        cost: 4,
        target: 'enemy',
        effects: [{ t: 'hitTarget', n: 2 }],
        fx: 'shot',
    },
};

export const THAROK: Hero = {
    id: 'de_tharok',
    faction: 'demons',
    name: L('Tharok', 'Tharok'),
    title: L('La Chose sous la montagne', 'The Thing Beneath the Mountain'),
    power: {
        name: L('Faim des profondeurs', 'Hunger of the Deep'),
        text: L('2 dégâts à une créature ennemie', '2 damage to an enemy creature'),
        cost: 4,
        target: 'enemy',
        effects: [{ t: 'hitTarget', n: 2 }],
        fx: 'curse',
    },
};

export const ORREN: Hero = {
    id: 'h_marechal_cendre',
    faction: 'humains',
    name: L('Maréchal Orren', 'Marshal Orren'),
    title: L('Maréchal de la Citadelle du jour', 'Marshal of the Daylight Citadel'),
    power: {
        name: L('Serrez les rangs', 'Close Ranks'),
        text: L('+1/+1 à toutes les créatures alliées', '+1/+1 to all allied creatures'),
        cost: 5,
        target: 'none',
        effects: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        fx: 'bless',
    },
};

export const LEVIATHAN: Hero = {
    id: 'sa_leviathan',
    faction: 'sauriens',
    name: L('Le Léviathan', 'The Leviathan'),
    title: L('Serpent des marées', 'Serpent of the Tides'),
    power: {
        name: L('Remous venimeux', 'Venomous Undertow'),
        text: L('1 dégât et Venin à une créature ennemie', 'Deal 1 damage to an enemy creature and poison it'),
        cost: 4,
        target: 'enemy',
        effects: [{ t: 'hitTarget', n: 1 }, { t: 'poisonTarget' }],
        fx: 'curse',
    },
};

export const FOSSOYEUR: Hero = {
    id: 'sq_fossoyeur',
    faction: 'squelettes',
    name: L('Le Fossoyeur', 'The Gravedigger'),
    title: L('Creuseur de la tombe royale', 'Digger of the Royal Grave'),
    power: {
        name: L('Dernière pelletée', 'Final Shovelful'),
        text: L('−2 ATQ à une créature ennemie', '−2 ATK to an enemy creature'),
        cost: 2,
        target: 'enemy',
        effects: [{ t: 'weakenTarget', atk: 2 }],
        fx: 'curse',
    },
};
export const TZALOK: Hero = {
    id: 'sa_tzalok',
    faction: 'sauriens',
    name: L('Tzalok', 'Tzalok'),
    title: L('Le dieu-volcan', 'The Volcano God'),
    power: {
        name: L('Pluie de braises', 'Rain of Embers'),
        text: L('1 dégât à toutes les créatures ennemies', '1 damage to all enemy creatures'),
        cost: 5,
        target: 'none',
        effects: [{ t: 'hitAllEnemies', n: 1 }],
        fx: 'summon',
    },
};

export const HERO_BY_ID: Record<string, Hero> = Object.fromEntries(
    [
        ...HEROES,
        ...HIDDEN_HEROES,
        BOSS,
        BOSS2,
        VARN,
        PALADIN,
        ARCHIMAGE,
        ZYRATHIEL,
        THAROK,
        ORREN,
        LEVIATHAN,
        FOSSOYEUR,
        TZALOK,
    ].map((h) => [h.id, h]),
);
/**
 * Images d'origine qui ne suivent pas la règle heros_<id> / avatar_<id> (art/web/<fichier>.webp).
 * SEULE table des images de héros : le chargement (Boot, Campaign), l'avatar rond (game/avatar.ts) et le choix de
 * l'adversaire (opponent.ts) la lisent ; ne jamais coder un cas particulier ailleurs.
 */
const HERO_ART_FILES: Record<string, string> = { h_varn_repenti: 'heros_h_varn' };
/** Héros sans avatar rond dessiné : leur avatar est leur portrait carré (découpé en cercle à l'affichage). */
const AVATAR_FILES: Record<string, string> = {
    na_runa: 'heros_na_runa',
    de_sorya: 'heros_de_sorya',
    de_tharok: 'heros_de_tharok',
    dr_zyrathiel: 'heros_dr_zyrathiel',
    el_aelune: 'heros_el_aelune',
    h_archimage: 'heros_h_archimage',
    h_paladin: 'heros_h_paladin',
    h_varn: 'heros_h_varn',
    sq_general: 'heros_sq_general',
    h_varn_repenti: 'heros_h_varn',
    o_chamane_cendres: 'heros_o_chamane_cendres',
};

/** Fichier d'origine (sans extension) du portrait ou de l'avatar d'un héros. */
export const heroArtFile = (id: string, kind: 'heros' | 'avatar'): string =>
    (kind === 'heros' ? HERO_ART_FILES[id] : AVATAR_FILES[id]) ?? `${kind}_${id}`;

/** Le héros a-t-il un avatar rond dessiné ? Sinon son avatar est le portrait carré, à découper en cercle (règle
 *  commune : src/game/avatar.ts en jeu, classe CSS `.avatar-carre` dans les fenêtres HTML). */
export const hasRoundAvatar = (id: string): boolean => !AVATAR_FILES[id];

/** Textures d'un héros à charger : [clé, fichier d'origine sans extension], portrait puis avatar. */
export const heroArtKeys = (id: string): [string, string][] => [
    [`heros_${id}`, heroArtFile(id, 'heros')],
    [`avatar_${id}`, heroArtFile(id, 'avatar')],
];

export const HEROES_OF = (f: Faction) => HEROES.filter((h) => h.faction === f);

/** Héros proposés au joueur, y compris les silhouettes encore verrouillées. */
export const PLAYABLE_HEROES_OF = (f: Faction) => [...HEROES_OF(f), ...HIDDEN_HEROES.filter((h) => h.faction === f)];
