// Héros : 3 par faction. Chacun a un pouvoir utilisable une fois par tour contre de la Lueur.
// L'image du héros est `heros_<id>` (art/heros/, planche art/planches/heros-01.png).

import type { Effect, Faction } from './types.ts';
import { L } from './i18n.ts';

export interface HeroPower {
  name: string;
  text: string;
  cost: number;
  /** Cible du pouvoir : un allié, une créature ennemie, ou aucune. */
  target: 'ally' | 'enemy' | 'none';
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
}

export const HEROES: Hero[] = [
  { id: 'h_aube', faction: 'humains', name: L('Dame Aube', 'Lady Dawn'), title: L('Prêtresse de guerre', 'War Priestess'),
    power: { name: L('Bénédiction', 'Blessing'), text: L('+1/+1 à un allié', '+1/+1 to an ally'), cost: 2, target: 'ally', effects: [{ t: 'buffTarget', atk: 1, hp: 1 }], fx: 'bless' } },
  { id: 'h_brandon', faction: 'humains', name: L('Sire Brandon', 'Sir Brandon'), title: L('Capitaine', 'Captain'),
    power: { name: L('Appel aux armes', 'Call to Arms'), text: L('Invoque une Recrue 1/1', 'Summon a 1/1 Recruit'), cost: 2, target: 'none', effects: [{ t: 'summon', id: 'h_x_recrue', n: 1 }], fx: 'summon' } },
  { id: 'h_fleche', faction: 'humains', name: L('Maître Flèche', 'Master Arrow'), title: L('Arbalétrier vétéran', 'Veteran Crossbowman'),
    power: { name: L('Carreau', 'Bolt'), text: L('1 dégât à une créature ennemie', '1 damage to an enemy creature'), cost: 3, target: 'enemy', effects: [{ t: 'hitTarget', n: 1 }], fx: 'shot' } },
  { id: 'o_grok', faction: 'orcs', name: L('Grok le Furieux', 'Grok the Furious'), title: L('Chef de guerre', 'Warchief'),
    power: { name: L('Rage', 'Rage'), text: L('+2/+1 à un allié', '+2/+1 to an ally'), cost: 2, target: 'ally', effects: [{ t: 'buffTarget', atk: 2, hp: 1 }], fx: 'rage' } },
  { id: 'o_zog', faction: 'orcs', name: L('Zog le Bricoleur', 'Zog the Tinkerer'), title: L('Gobelin de génie', 'Goblin Genius'),
    power: { name: L('Renfort gobelin', 'Goblin Backup'), text: L('Invoque un Gobelin 1/1', 'Summon a 1/1 Goblin'), cost: 2, target: 'none', effects: [{ t: 'summon', id: 'o_x_gobelin', n: 1 }], fx: 'summon' } },
  { id: 'o_vipere', faction: 'orcs', name: L('Mère Vipère', 'Mother Viper'), title: L('Chamane', 'Shaman'),
    power: { name: L('Venin rampant', 'Creeping Venom'), text: L('1 dégât et empoisonne une créature ennemie (−1 PV par tour, 3 tours)', '1 damage and poison an enemy creature (−1 HP per turn, 3 turns)'), cost: 3, target: 'enemy', effects: [{ t: 'hitTarget', n: 1 }, { t: 'poisonTarget' }], fx: 'curse' } },
  { id: 'sq_mortifer', faction: 'squelettes', name: L('Mortifer', 'Mortifer'), title: L('Sorcier squelette', 'Skeleton Sorcerer'),
    power: { name: L('Relever', 'Raise'), text: L('Invoque un Golem d’os 2/3 (Rempart)', 'Summon a 2/3 Bone Golem (Bulwark)'), cost: 3, target: 'none', effects: [{ t: 'summon', id: 'sq_x_golem', n: 1 }], fx: 'summon' } },
  { id: 'sq_ombrelle', faction: 'squelettes', name: L('Dame Ombrelle', 'Lady Umbra'), title: L('Nécromancienne', 'Necromancer'),
    power: { name: L('Malédiction', 'Curse'), text: L('−2 ATQ à une créature ennemie', '−2 ATK to an enemy creature'), cost: 2, target: 'enemy', effects: [{ t: 'weakenTarget', atk: 2 }], fx: 'curse' } },
  { id: 'sq_osric', faction: 'squelettes', name: L('Sire Osric', 'Sir Osric'), title: L('Chevalier mort', 'Dead Knight'),
    power: { name: L('Fauchage', 'Reaping'), text: L('Détruit une créature ennemie à 1 PV ou moins', 'Destroy an enemy creature with 1 HP or less'), cost: 2, target: 'enemy', effects: [{ t: 'killTargetIfHpLE', n: 1 }], fx: 'shot' } },
  { id: 'el_sylwen', faction: 'elfes', name: L('Sylwen', 'Sylwen'), title: L('Archère des cimes', 'Treetop Archer'),
    power: { name: L('Tir lunaire', 'Moonshot'), text: L('2 dégâts à une créature ennemie', '2 damage to an enemy creature'), cost: 6, target: 'enemy', effects: [{ t: 'hitTarget', n: 2 }], fx: 'shot' } },
  { id: 'el_faelar', faction: 'elfes', name: L('Faelar', 'Faelar'), title: L('Druide', 'Druid'),
    power: { name: L('Sève', 'Sap'), text: L('Soigne 2 PV à un allié', 'Heal an ally for 2 HP'), cost: 4, target: 'ally', effects: [{ t: 'healTarget', n: 2 }], fx: 'bless' } },
  { id: 'el_ilyra', faction: 'elfes', name: L('Ilyra', 'Ilyra'), title: L('Reine des elfes', 'Elf Queen'),
    power: { name: L('Sagesse', 'Wisdom'), text: L('Pioche une carte, +2 PV au Cœur', 'Draw a card, +2 HP to your Heart'), cost: 2, target: 'none', effects: [{ t: 'draw', n: 1 }, { t: 'healHeart', n: 2 }], fx: 'summon' } },
  { id: 'na_durgan', faction: 'nains', name: L('Durgan', 'Durgan'), title: L('Haut-roi', 'High King'),
    power: { name: L('Appel du clan', 'Clan Call'), text: L('Invoque un Apprenti nain 1/2', 'Summon a 1/2 Dwarf Apprentice'), cost: 2, target: 'none', effects: [{ t: 'summon', id: 'na_x_apprenti', n: 1 }], fx: 'summon' } },
  { id: 'na_brunhilde', faction: 'nains', name: L('Brunhilde', 'Brunhilde'), title: L('Maîtresse de forge', 'Forge Mistress'),
    power: { name: L('Trempe', 'Tempering'), text: L('Donne Armure à un allié', 'Give an ally Armor'), cost: 3, target: 'ally', effects: [{ t: 'armorTarget' }], fx: 'bless' } },
  { id: 'na_helga', faction: 'nains', name: L('Helga', 'Helga'), title: L('Canonnière', 'Cannoneer'),
    power: { name: L('Tir de mortier', 'Mortar Shot'), text: L('1 dégât à une créature ennemie', '1 damage to an enemy creature'), cost: 3, target: 'enemy', effects: [{ t: 'hitTarget', n: 1 }], fx: 'shot' } },
  { id: 'de_malva', faction: 'demons', name: L('Malva', 'Malva'), title: L('Démoniste', 'Warlock'),
    power: { name: L('Invocation', 'Summoning'), text: L('Invoque un Diablotin 1/1 (1 dégât à sa mort)', 'Summon a 1/1 Imp (1 damage on death)'), cost: 3, target: 'none', effects: [{ t: 'summon', id: 'de_x_diablotin', n: 1 }], fx: 'summon' } },
  { id: 'de_azrak', faction: 'demons', name: L('Azrak', 'Azrak'), title: L('Seigneur des abîmes', 'Lord of the Abyss'),
    power: { name: L('Fureur infernale', 'Infernal Fury'), text: L('+2/+1 à un allié', '+2/+1 to an ally'), cost: 2, target: 'ally', effects: [{ t: 'buffTarget', atk: 2, hp: 1 }], fx: 'rage' } },
  { id: 'de_vesper', faction: 'demons', name: L('Vesper', 'Vesper'), title: L('Reine des succubes', 'Succubus Queen'),
    power: { name: L('Vague de feu', 'Wave of Fire'), text: L('1 dégât à toutes les créatures ennemies', '1 damage to all enemy creatures'), cost: 5, target: 'none', effects: [{ t: 'hitAllEnemies', n: 1 }], fx: 'summon' } },
];

export const HERO_BY_ID: Record<string, Hero> = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const HEROES_OF = (f: Faction) => HEROES.filter((h) => h.faction === f);
