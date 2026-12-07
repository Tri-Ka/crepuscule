// Tous les réglages d'équilibrage au même endroit.
// Surchargeables en ligne de commande pour tester : HEART=25 BOARD=3 node src/simulate.ts

const env = (name: string, def: number) => {
  // `process` n'existe pas dans le navigateur : on garde alors les valeurs par défaut.
  const v = typeof process !== 'undefined' ? process.env[name] : undefined;
  return v !== undefined && v !== '' ? Number(v) : def;
};

export const CONFIG = {
  HEART: env('HEART', 10),                       // PV du Cœur : chaque coup qui l'atteint en retire 1, quelle que soit l'attaque
  MAX_MANA: env('MAX_MANA', 6),                  // Lueur maximum, +1 par tour (nommée « mana » dans le code)
  ROW_SIZE: env('ROW', 3),                       // emplacements par ligne (2 lignes : 1re ligne devant, 2e derrière)
  get BOARD_SIZE() { return 2 * this.ROW_SIZE; }, // créatures maximum par joueur (invocations comprises)
  RECALL_COST: env('RECALL', 1),                 // Lueur pour rappeler une créature en main
  SUPPLY_COST: env('SUPPLY', 2),                 // Lueur pour piocher 1 carte (Ravitaillement, autant de fois qu'on peut payer)
  RANGED_SAFE: env('RANGED_SAFE', 1),            // 1 : les attaques à distance ne subissent pas de riposte
  GUARDS: env('GUARDS', 1),                      // 1 : chaque joueur commence avec une rangée de Gardes 1/1 en 1re ligne
  HEART_SHIELD: env('HEART_SHIELD', 1),          // 1 : le héros est attaquable par une brèche (colonne vide sur les 2 lignes)
  RANGED_REACH: env('RANGED_REACH', 1),          // 1 : les tireurs visent les deux lignes (en respectant les Remparts)
  EVENT_EVERY: env('EVENTS', 3),                 // un événement toutes les N manches (0 = aucun)
  DECK_SIZE: env('DECK', 30),                    // cartes par deck (classiques sans limite, rares 2, légendaires 1)
  HAND_START: env('HAND_START', 3),
  SECOND_PLAYER_BONUS: env('SECOND_BONUS', 0),   // cartes de main supplémentaires pour le 2e joueur
  SECOND_PLAYER_MANA: env('SECOND_MANA', 0),
  SECOND_TURNS: env('SECOND_TURNS', 2),          // nombre de premiers tours du 2e joueur qui reçoivent ce bonus
  SECOND_FIRST_TURN: env('SECOND_FIRST', 1),     // Lueur en plus pour le 2e joueur, à son 1er tour seulement
  MAX_TURNS_EACH: env('MAX_TURNS', 0),           // durée max d'une partie par joueur (0 = aucune limite)
  FIRST_DRAW: env('FIRST_DRAW', 1),              // 1 : le 1er joueur pioche dès son 1er tour (comme Hearthstone)
  POISON_TURNS: env('POISON_TURNS', 3),          // Venin : durée de l'empoisonnement (tours du camp touché)
  POISON_DMG: env('POISON_DMG', 1),              // PV perdus par tour d'empoisonnement
  FATIGUE: env('FATIGUE', 1),                    // PV de Cœur perdus à chaque début de tour sans carte à piocher
};
