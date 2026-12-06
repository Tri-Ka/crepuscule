// Campagne : affronter les 18 héros (3 par faction), dans l'ordre au sein de chaque faction.
//   héros 1 : normal (Cœur 10, deck de classiques)
//   héros 2 : Cœur 15, deck avec des rares
//   héros 3 : Cœur 15, Lueur max 7 au lieu de 6, deck « vénère » (légendaires), adversaire plus prudent
//   boss final (L'Éclipse, après les 18) : Cœur 15, Lueur max 7, deck des six peuples
// Réglé au simulateur (decks d'élite, IA « tacticien » des deux côtés) : héros 3 ≈ 30 % de victoires, boss ≈ 12 %
// (+1 Lueur dès le départ rendait les héros 3 quasi imbattables : ≈ 5 %).
// Une victoire est notée sur la feuille de campagne ; la première rapporte une récompense unique (WIN_GEMS gemmes + des
// packs de la faction du héros battu) : héros 1 → 1 pack, héros 2 → 2 packs, héros 3 → 2 packs et une carte légendaire
// de sa faction ; boss → 1 pack mystère. On peut rejouer un héros battu, sans nouvelle récompense.
// Progression : localStorage « crepuscule.campagne » (synchronisée avec le compte comme le reste de la sauvegarde).
//
// Deux campagnes, indépendantes (le joueur peut jouer la 2e sans avoir fini la 1re) :
//   1. « Crépuscule » : 18 héros des six peuples d'origine, boss L'Éclipse ; sauvegarde « crepuscule.campagne » ;
//   2. « Les Éclats » : 12 héros des quatre peuples lointains (Fées, Sauriens, Pirates, Dragons), boss le Reflet de
//      l'Éclipse (même difficulté) ; sauvegarde « crepuscule.campagne2 ». Textes dans campaign2-data.ts.
// Les identifiants de héros sont distincts : les fonctions qui prennent un héros retrouvent seules sa campagne
// (campOf) ; celles qui n'en prennent pas (beatenCount, wasSeen, markSeen, insight…) prennent la campagne en option
// (1 par défaut).

import { ORIGINAL_FACTIONS, type Faction } from '../types.ts';
import { FACTION, FACTION_IDS } from '../factions.ts';
import { BOSS, BOSS2, HERO_BY_ID, HEROES_OF } from '../heroes.ts';
import { CAMPAIGN_DECKS } from '../campaign-decks.ts';
import { STORY_BOSS_DECKS } from '../story-boss-decks.ts';
import { BOSS_DECK } from '../campaign-boss.ts';
import { BOSS_DECK2 } from '../campaign-boss2.ts';
import { BOSS2_LEVEL_TEXT, CHAPTER2, EPILOGUE2, FACTIONS2, free2, INTRO2, KINGDOM2, LINES2, more2, REPLY_BOSS2, REPLY_SPELL2, REVEAL2, STORY2, wake2 } from './campaign2-data.ts';
import { L } from '../i18n.ts';
import { scheduleSync } from './account.ts';
import { MYSTERY, type PackKind } from './collection.ts';

export type CampId = 1 | 2;
/** Clé de sauvegarde de chaque campagne (toutes les clés « crepuscule.* » sont synchronisées avec le compte). */
export const CAMP_KEY: Record<CampId, string> = { 1: 'crepuscule.campagne', 2: 'crepuscule.campagne2' };

export interface Foe { hero: string; faction: Faction; level: 0 | 1 | 2 | 3 }
/** Difficulté par niveau : PV du Cœur adverse, Lueur maximum en plus ; récompense de la 1re victoire : packs, légendaire offerte. */
export const LEVELS = [
  { heart: 10, mana: 0, packs: 1, legendary: false },
  { heart: 15, mana: 0, packs: 2, legendary: false },
  { heart: 15, mana: 1, packs: 2, legendary: true },
  // boss final (niveau 3) : dur, mais pas impossible
  { heart: 15, mana: 1, packs: 1, legendary: false },
] as const;

export const FOES: Foe[] = ORIGINAL_FACTIONS.flatMap((f) => HEROES_OF(f).map((h, i) => ({ hero: h.id, faction: f, level: i as 0 | 1 | 2 })));
/** Le boss final, L'Éclipse : se dévoile une fois les 18 héros battus. */
export const BOSS_FOE: Foe = { hero: BOSS.id, faction: BOSS.faction, level: 3 };
/** Campagne 2 : les 12 héros des quatre peuples lointains, puis le Reflet de l'Éclipse. */
export const FOES2: Foe[] = FACTIONS2.flatMap((f) => HEROES_OF(f).map((h, i) => ({ hero: h.id, faction: f, level: i as 0 | 1 | 2 })));
export const BOSS_FOE2: Foe = { hero: BOSS2.id, faction: BOSS2.faction, level: 3 };
/** Les héros, les royaumes et le boss de chaque campagne. */
export const CAMPS: Record<CampId, { foes: Foe[]; factions: readonly Faction[]; boss: Foe }> = {
  1: { foes: FOES, factions: ORIGINAL_FACTIONS, boss: BOSS_FOE },
  2: { foes: FOES2, factions: FACTIONS2, boss: BOSS_FOE2 },
};
const ALL_FOES: Foe[] = [...FOES, ...FOES2];
export const foeOf = (hero: string) => (hero === BOSS.id ? BOSS_FOE : hero === BOSS2.id ? BOSS_FOE2 : ALL_FOES.find((x) => x.hero === hero) ?? null);
export const foeDeck = (hero: string) => STORY_BOSS_DECKS[hero] ?? (hero === BOSS.id ? BOSS_DECK : hero === BOSS2.id ? BOSS_DECK2 : CAMPAIGN_DECKS[hero] ?? []);
/** Campagne d'un héros (ou d'un boss) ; 1 si inconnu. */
export const campOf = (hero: string): CampId => (hero === BOSS2.id || FOES2.some((x) => x.hero === hero) ? 2 : 1);
/** Campagne d'un royaume. */
export const campOfFaction = (f: Faction): CampId => (FACTIONS2.includes(f) ? 2 : 1);
/** Le boss d'une campagne en tant que héros. */
export const bossOf = (c: CampId) => (c === 2 ? BOSS2 : BOSS);

interface Progress { beaten: Record<string, string>; rewarded: Record<string, boolean>; seen?: Record<string, boolean> }
function load(c: CampId = 1): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(CAMP_KEY[c]) ?? 'null') as Progress | null;
    if (p && p.beaten && p.rewarded) return p;
  } catch { /* ignoré */ }
  return { beaten: {}, rewarded: {} };
}
function save(p: Progress, c: CampId = 1) { try { localStorage.setItem(CAMP_KEY[c], JSON.stringify(p)); } catch { /* ignoré */ } scheduleSync(); }

export const isBeaten = (hero: string) => !!load(campOf(hero)).beaten[hero];
/** Date (ISO) de la première victoire contre ce héros, ou null. */
export const beatenAt = (hero: string): string | null => load(campOf(hero)).beaten[hero] ?? null;
/** Récompense de la 1re victoire déjà prise ? */
export const isRewarded = (hero: string) => !!load(campOf(hero)).rewarded[hero];
/** Héros 1 de chaque faction toujours ouvert ; les suivants une fois le précédent battu. */
export function isUnlocked(hero: string) {
  const f = foeOf(hero);
  if (!f) return false;
  if (f.level === 3) return beatenCount(campOf(hero)) >= CAMPS[campOf(hero)].foes.length;
  if (f.level === 0) return true;
  return isBeaten(HEROES_OF(f.faction)[f.level - 1].id);
}
export const beatenCount = (c: CampId = 1) => CAMPS[c].foes.filter((f) => isBeaten(f.hero)).length;
/** Scènes racontées une seule fois (« prologue », « reveal ») : vues ou pas, puis notées comme vues. */
export const wasSeen = (k: string, c: CampId = 1) => !!load(c).seen?.[k];
export function markSeen(k: string, c: CampId = 1) { const p = load(c); (p.seen ??= {})[k] = true; save(p, c); }

/** Victoire contre un héros de la campagne : notée ; rend la récompense si c'est la première fois (sinon null). */
export interface CampReward { packs: PackKind[]; legendary: boolean; faction: Faction }
export function winAgainst(hero: string): CampReward | null {
  const f = foeOf(hero);
  if (!f) return null;
  const c = campOf(hero), p = load(c);
  p.beaten[hero] ??= new Date().toISOString();
  let reward: CampReward | null = null;
  if (!p.rewarded[hero]) {
    p.rewarded[hero] = true;
    const lv = LEVELS[f.level], kind: PackKind = f.level === 3 ? MYSTERY : f.faction;
    reward = { packs: Array.from({ length: lv.packs }, () => kind), legendary: lv.legendary, faction: f.faction };
  }
  save(p, c);
  return reward;
}

/** Une réplique : un héros (portrait et nom) ou le chroniqueur (NARRATOR), et son texte. */
export interface Line { who: string; text: string; me?: boolean; /** héros encore envoûté : halo et fil violets sur son portrait */ spell?: boolean; /** campagne 2 : l'envoûtement est un éclat de miroir (halo argenté, pas de fil) */ shard?: boolean; /** illustration au-dessus de la bulle */ img?: string }
export const NARRATOR = 'narrateur';
export const BOSS_ID = BOSS.id;
/** L'un des deux boss finals. */
export const isBossId = (id: string) => id === BOSS.id || id === BOSS2.id;

// Pour chaque héros : sa pique d'ouverture, sa riposte après la réponse du joueur, et ses mots de fin (vaincu / vainqueur).
// Fil rouge : à mesure que la campagne avance, les héros vaincus laissent échapper qu'« elle » les a poussés à la guerre…
const LINES1: Record<string, { open: string; back: string; lose: string; win: string }> = {
  h_aube: {
    open: L('Que la lumière guide ta main… et qu’elle te pardonne ta défaite.', 'May the light guide your hand… and forgive your defeat.'),
    back: L('Courageux. Les courageux font les plus beaux vitraux.', 'Brave. The brave make the finest stained glass.'),
    lose: L('Ce vitrail… ce n’était pas la lumière qui me parlait. Mais alors, qui ?', 'That window… it wasn’t the light speaking to me. Then who was it?'),
    win: L('Relève-toi et prie. Tu en auras besoin pour la suite.', 'Get up and pray. You’ll need it for what comes next.') },
  h_brandon: {
    open: L('Garde à vous ! Mes recrues ont besoin d’une cible pour s’entraîner.', 'Attention! My recruits need a target to practise on.'),
    back: L('Recrues, en ligne ! Et cette fois, la pointe vers l’ennemi.', 'Recruits, fall in! And this time, pointy end towards the enemy.'),
    lose: L('Repli ! …Attendez. Pourquoi on se battait, déjà ? J’ai la tête comme dans du brouillard.', 'Retreat! …Wait. Why were we fighting again? My head feels full of fog.'),
    win: L('Excellent exercice. On recommence demain à l’aube.', 'Excellent drill. We go again tomorrow at dawn.') },
  h_fleche: {
    open: L('Je ne rate jamais deux fois. Et je ne rate jamais la première.', 'I never miss twice. And I never miss the first time.'),
    back: L('Bouge si tu veux. Mes carreaux adorent courir.', 'Move if you like. My bolts love a chase.'),
    lose: L('Raté… Une voix m’avait juré que tu serais une cible facile.', 'Missed… A voice swore to me you’d be an easy target.'),
    win: L('En plein dans le Cœur. Comme toujours.', 'Right in the Heart. As always.') },
  o_grok: {
    open: L('GROK ÉCRASER ! Toi, petit. Grok, GRAND. Fin de l’histoire.', 'GROK SMASH! You, small. Grok, BIG. End of story.'),
    back: L('Toi parler beaucoup. Grok, taper beaucoup.', 'You talk lots. Grok hit lots.'),
    lose: L('Grok… réveillé ? Grok avait brouillard violet dans la tête. Pas aimer ça.', 'Grok… awake? Grok had violet fog in head. Not like it.'),
    win: L('HA ! Grok le plus fort ! Grok le savait !', 'HA! Grok strongest! Grok knew it!') },
  o_zog: {
    open: L('J’ai inventé une machine à gagner. Bon, elle explose un peu, mais elle gagne.', 'I invented a winning machine. Well, it explodes a bit, but it wins.'),
    back: L('Attends, je règle la bougie… voilà. Ne bouge pas. Ne respire pas.', 'Hold on, adjusting the fuse… there. Don’t move. Don’t breathe.'),
    lose: L('BOUM. …Tiens, j’y vois plus clair. Qui m’a fait construire ce truc, au juste ?', 'BOOM. …Huh, I can think straight. Who made me build this thing, anyway?'),
    win: L('Ça marche ! Ça MARCHE ! Vite, un brevet !', 'It works! It WORKS! Quick, a patent!') },
  o_vipere: {
    open: L('Approche, mon petit… mon venin a faim, et il n’est pas pressé.', 'Come closer, little one… my venom is hungry, and in no hurry.'),
    back: L('Tu sens ce picotement ? C’est le début.', 'Feel that tingle? That’s the beginning.'),
    lose: L('Ssss… Elle avait dit que les autres peuples nous voulaient du mal. Elle a menti ?', 'Ssss… She said the other peoples wished us harm. Did she lie?'),
    win: L('Dors bien. Très, très longtemps.', 'Sleep well. For a very, very long time.') },
  sq_mortifer: {
    open: L('Tes soldats tomberont. Puis ils se relèveront… pour moi.', 'Your soldiers will fall. Then they will rise… for me.'),
    back: L('Tu entends ce cliquetis ? C’est mon armée qui applaudit.', 'Hear that rattling? That’s my army applauding.'),
    lose: L('Tiens… mes os ne me tirent plus. Quelqu’un d’autre les faisait danser ?', 'Huh… my bones stopped tugging. Was someone else making them dance?'),
    win: L('Un de plus pour ma collection d’os. Merci du don.', 'One more for my bone collection. Thanks for the donation.') },
  sq_ombrelle: {
    open: L('Quelle belle âme tu as. Elle ira très bien avec ma collection.', 'What a lovely soul you have. It will go nicely with my collection.'),
    back: L('Ne fais pas cette tête. La malédiction, ça se porte très bien.', 'Don’t make that face. Curses are very fashionable.'),
    lose: L('Tu m’as eue… Mais l’ombre qui nous guide, elle, ne perd jamais.', 'You got me… But the shadow guiding us never loses.'),
    win: L('Ton âme ira sur l’étagère du haut. Celle des invités.', 'Your soul goes on the top shelf. The guests’ shelf.') },
  sq_osric: {
    open: L('J’ai juré de garder ce champ, il y a trois siècles. Je ne fatigue pas.', 'I swore to guard this field three centuries ago. I do not tire.'),
    back: L('Ton courage est grand. Ta tombe le sera aussi.', 'Your courage is great. So will your grave be.'),
    lose: L('Mon serment… c’est elle qui me l’a fait prêter. Pour la première fois, je doute.', 'My oath… she was the one who made me swear it. For the first time, I doubt.'),
    win: L('Repose en paix. Ce champ reste gardé.', 'Rest in peace. This field stays guarded.') },
  el_sylwen: {
    open: L('Du haut de mon arbre, je t’ai vu venir depuis le matin.', 'From my treetop, I’ve watched you coming since morning.'),
    back: L('Tu marches bruyamment. Les oiseaux se plaignent.', 'You walk loudly. The birds are complaining.'),
    lose: L('Mes yeux… j’y vois clair, d’un coup. Je descends de mon arbre, pour te serrer la main.', 'My eyes… I can see clearly, all of a sudden. I’m climbing down from my tree, to shake your hand.'),
    win: L('La forêt a parlé. Elle dit : « reviens quand tu seras plus discret ».', 'The forest has spoken. It says: “come back when you’re quieter”.') },
  el_faelar: {
    open: L('La forêt soigne ses enfants. Les tiens, je n’en suis pas sûr.', 'The forest heals its children. Yours, I’m not so sure.'),
    back: L('Chaque blessure que tu fais, je la referme. Combien de temps tiendras-tu ?', 'Every wound you make, I close. How long can you last?'),
    lose: L('Le voile se lève… Je te prenais pour un ennemi. Pardonne-moi, voyageur.', 'The veil lifts… I took you for an enemy. Forgive me, traveller.'),
    win: L('Je soignerai tes bleus. Gratuitement, en plus.', 'I’ll tend your bruises. Free of charge, too.') },
  el_ilyra: {
    open: L('Tu entres dans mon royaume. Mesure tes pas, et tes paroles.', 'You enter my kingdom. Mind your steps, and your words.'),
    back: L('Une reine ne se bat pas. Elle laisse ses ennemis se perdre.', 'A queen does not fight. She lets her enemies lose themselves.'),
    lose: L('Une éclipse m’a promis l’éternité si je gardais la forêt fermée… J’aurais dû me méfier.', 'An eclipse promised me eternity if I kept the forest closed… I should have been wary.'),
    win: L('Le royaume reste fermé. Repars par où tu es venu.', 'The kingdom stays closed. Leave the way you came.') },
  na_durgan: {
    open: L('Par ma barbe ! Encore un qui veut tester la solidité du clan.', 'By my beard! Another one testing the strength of the clan.'),
    back: L('Le clan a creusé la montagne. Tu crois qu’on a peur d’un caillou comme toi ?', 'The clan dug through the mountain. You think we fear a pebble like you?'),
    lose: L('Hmpf… J’ai la tête qui bourdonne, comme après un charme. Belle bagarre. La taverne, c’est toi qui paies.', 'Hmph… My head’s buzzing, like after a spell. Fine brawl. Tavern’s your treat.'),
    win: L('Solide comme le roc. Comme je le disais.', 'Solid as rock. Just like I said.') },
  na_brunhilde: {
    open: L('Mon armure a été forgée trois jours sans dormir. Vas-y, frappe.', 'My armour was forged three days without sleep. Go on, strike.'),
    back: L('Tu entends ce « tong » ? C’est le bruit de l’échec.', 'Hear that “clang”? That’s the sound of failure.'),
    lose: L('Une fissure… et comme un charme qui se rompt. Pour qui je forgeais, moi ? Je n’en sais plus rien.', 'A crack… and something like a spell breaking. Who was I forging for? I have no idea any more.'),
    win: L('Pas une égratignure. Je vais quand même la polir.', 'Not a scratch. I’ll polish it anyway.') },
  na_helga: {
    open: L('Bouchez-vous les oreilles : Helga allume la mèche !', 'Cover your ears: Helga is lighting the fuse!'),
    back: L('Encore un peu de poudre… encore un peu… parfait.', 'A bit more powder… a bit more… perfect.'),
    lose: L('Ces canons, c’est elle qui nous les a fait forger. « Pour la guerre qui vient », qu’elle disait…', 'She had us forge these cannons. “For the war to come”, she said…'),
    win: L('BOUM ! Ah, ça fait du bien.', 'BOOM! Ah, that feels good.') },
  de_malva: {
    open: L('Mes diablotins adorent les nouveaux jouets. Tu en es un.', 'My imps love new toys. You are one.'),
    back: L('Allez, mes petits, jouez gentiment. Enfin… jouez.', 'Go on, my little ones, play nicely. Well… play.'),
    lose: L('Mes diablotins ont lâché leur jouet… et moi, je me réveille. Je ne voulais pas me battre, je crois.', 'My imps dropped their toy… and I’m waking up. I don’t think I wanted to fight.'),
    win: L('Les petits ont fini de jouer. Range ce qui reste de toi.', 'The little ones are done playing. Tidy up what’s left of you.') },
  de_azrak: {
    open: L('Les abîmes grondent. Ils réclament ton Cœur.', 'The abyss rumbles. It demands your Heart.'),
    back: L('Tu brûles déjà. Tu ne le sens pas encore.', 'You’re already burning. You just can’t feel it yet.'),
    lose: L('Les abîmes se taisent… et la voix qui me poussait aussi. Pour la première fois depuis mille ans.', 'The abyss falls silent… and so does the voice that drove me. For the first time in a thousand years.'),
    win: L('Les abîmes ont mangé. Ils sont contents.', 'The abyss has eaten. It is pleased.') },
  de_vesper: {
    open: L('Tu es venu jusqu’à moi ? Comme c’est touchant. Comme c’est inutile.', 'You came all the way to me? How touching. How pointless.'),
    back: L('Regarde-moi dans les yeux… et oublie pourquoi tu te bats.', 'Look into my eyes… and forget why you fight.'),
    lose: L('Même moi, je n’étais qu’un pion. Elle arrive. L’Éclipse…', 'Even I was just a pawn. She is coming. The Eclipse…'),
    win: L('Charmant. Tu reviendras, ils reviennent tous.', 'Charming. You’ll come back, they all do.') },
  x_eclipse: {
    open: L('Six peuples, six guerres, un seul fil… et c’est moi qui le tenais.', 'Six peoples, six wars, one single thread… and I was holding it.'),
    back: L('Tu as abattu mes pions un par un. Voyons si tu tiens face à leur reine.', 'You toppled my pawns one by one. Let’s see if you can face their queen.'),
    lose: L('Impossible… Le soleil et la lune… se lèvent ensemble ? Alors c’est la fin du Crépuscule…', 'Impossible… Sun and moon… rising together? Then this is the end of the Twilight…'),
    win: L('Le Crépuscule est éternel. Reviens quand tu auras compris pourquoi.', 'The Twilight is eternal. Come back when you understand why.') },
};
const LINES: Record<string, { open: string; back: string; lose: string; win: string }> = { ...LINES1, ...LINES2 };
/** Réponse du joueur, selon sa faction. */
const REPLY: Record<Faction, string> = {
  humains: L('Pour le royaume ! Mes lames sont prêtes.', 'For the kingdom! My blades are ready.'),
  orcs: L('Assez parlé. La horde a soif de bagarre !', 'Enough talk. The horde is thirsty for a brawl!'),
  squelettes: L('…Clac. Clac-clac. (Les os s’impatientent.)', '…Clack. Clack-clack. (The bones grow impatient.)'),
  elfes: L('Nos flèches parleront pour nous.', 'Our arrows will speak for us.'),
  nains: L('On a vu plus solide dans nos mines. À l’attaque !', 'We’ve seen tougher in our mines. Charge!'),
  demons: L('Ton Cœur brûlera comme les autres.', 'Your Heart will burn like all the others.'),
  fees: L('Hi hi ! Tu vas faire de beaux rêves… pendant qu’on te bat.', 'Tee-hee! Sweet dreams… while we beat you.'),
  sauriens: L('Sssi tu veux te battre, attends au moins qu’il fasse jour.', 'Ssso you want to fight? At least wait for daylight.'),
  pirates: L('Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !', 'Raise the flag, lads! We’ll plunder this one down to the boots!'),
  dragons: L('Un seul de mes dragons suffira. Je n’amènerai pas les autres.', 'One of my dragons will be enough. I won’t bring the others.'),
};
/** Réponse du joueur une fois l'envoûtement compris (à partir de 3 héros libérés). */
const REPLY_SPELL: Record<Faction, string> = {
  humains: L('Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.', 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.'),
  orcs: L('Toi avoir fil violet au bras. Moi taper fort, fil tomber. Toi remercier après !', 'You got violet thread on arm. Me hit hard, thread fall. You say thanks after!'),
  squelettes: L('…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)', '…Clack. Clack-clack. (The bones point at the thread on your wrist.)'),
  elfes: L('Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.', 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.'),
  nains: L('T’as un fil violet au poignet, l’ami. On va te le décrocher à coups de marteau !', 'You’ve got a violet thread on your wrist, friend. We’ll knock it loose with a hammer!'),
  demons: L('Quelqu’un tire sur ton fil comme sur une laisse. Je vais le brûler… et toi avec, un peu.', 'Someone’s pulling your thread like a leash. I’ll burn it… and you a little, too.'),
  fees: L('Un fil violet ? Ce n’est pas de la magie de fée, ça. On va le couper avec nos petites dents !', 'A violet thread? That’s no fairy magic. We’ll nibble it off with our little teeth!'),
  sauriens: L('Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.', 'Your violet thread ssstinks of bad magic. My venom will eat through it.'),
  pirates: L('Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !', 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!'),
  dragons: L('Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.', 'That violet thread on you… my dragon will burn it in a single breath.'),
};
/** Réponse du joueur face au boss final. */
const REPLY_BOSS = L('Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.', 'So it was you, all along. Tonight, the Twilight ends.');

/** Quelques mots du héros adverse selon la difficulté (affichés sur la feuille de campagne). */
export const LEVEL_NAME = [L('Normal', 'Normal'), L('Coriace', 'Tough'), L('Redoutable', 'Fearsome'), L('Légendaire', 'Legendary')];
export const levelText = (lvl: number, camp: CampId = 1) => [
  L('Cœur 10', 'Heart 10'),
  L('Cœur 15', 'Heart 15'),
  L('Cœur 15 · Lueur max 7 · deck d’élite', 'Heart 15 · max Glimmer 7 · elite deck'),
  camp === 2 ? BOSS2_LEVEL_TEXT : L('Cœur 15 · Lueur max 7 · cartes des six peuples', 'Heart 15 · max Glimmer 7 · cards of all six peoples'),
][lvl];

/** Ce que le joueur a compris de l'histoire : 0 rien (les héros semblent hostiles), 1 une lueur violette étrange
 *  (1 ou 2 héros libérés), 2 l'envoûtement par les fils (à partir de 3). */
export const insight = (n = beatenCount()) => (n >= 3 ? 2 : n >= 1 ? 1 : 0);
/** Idem pour une campagne donnée. */
const insightOf = (c: CampId) => insight(beatenCount(c));

/** Dialogue du début de combat : pique du héros adverse, réponse du joueur, riposte. */
export function introLines(foe: string, myHero: string): Line[] {
  const me = HERO_BY_ID[myHero], l = LINES[foe];
  if (!l) return [{ who: foe, text: L('En garde !', 'En garde!') }];
  const c = campOf(foe), knows = insightOf(c) === 2, spell = knows && !isBossId(foe) && !isBeaten(foe), shard = spell && c === 2 ? true : undefined;
  const mine = isBossId(foe) ? (c === 2 ? REPLY_BOSS2 : REPLY_BOSS) : (knows ? (c === 2 ? REPLY_SPELL2 : REPLY_SPELL) : REPLY)[me?.faction ?? 'humains'];
  return [{ who: foe, spell, shard, text: l.open }, { who: myHero, me: true, text: mine }, { who: foe, spell, shard, text: l.back }];
}
/** Mot de fin du héros adverse : vaincu (le joueur gagne) ou vainqueur. */
export function endLine(foe: string, playerWon: boolean): Line | null {
  const l = LINES[foe];
  const c = campOf(foe), spell = !playerWon && insightOf(c) === 2 && !isBossId(foe) && !isBeaten(foe);
  return l ? { who: foe, text: playerWon ? l.lose : l.win, spell, shard: spell && c === 2 ? true : undefined } : null;
}

/** Fenêtre d'introduction (1re ouverture de la campagne, puis bouton « Histoire ») : pages illustrées. L'ennemi caché n'y
 *  est jamais nommé : une lettre, un sceau de cire noire au soleil éteint, des fils violets. */
export interface Page { img: string; title: string; text: string }
export const INTRO: Page[] = [
  { img: 'histoire_ciel', title: L('Le soleil qui ne se couche plus', 'The sun that never sets'),
    text: L('Il y a sept lunes, le soleil s’est arrêté au ras de l’horizon. Depuis, ni jour ni nuit : un crépuscule sans fin. Dans les sabliers, le sable refuse de tomber.', 'Seven moons ago, the sun stopped just above the horizon. Since then, neither day nor night: an endless twilight. In the hourglasses, the sand refuses to fall.') },
  { img: 'histoire_lettres', title: L('Six lettres', 'Six letters'),
    text: L('La même nuit, six souverains reçurent une lettre sans signature. Toutes disaient la même chose : « Tes voisins préparent ta perte. Frappe le premier. » Le sceau était de cire noire, frappé d’un soleil éteint.', 'That same night, six rulers received an unsigned letter. They all said the same thing: “Your neighbours are plotting your downfall. Strike first.” The seal was black wax, stamped with a dead sun.') },
  { img: 'histoire_guerre', title: L('La guerre', 'The war'),
    text: L('À l’aube qui ne vint jamais, six peuples marchaient les uns contre les autres. Chacun se croyait trahi. Aucun ne se demanda qui avait écrit.', 'At the dawn that never came, six peoples marched against one another. Each believed itself betrayed. None wondered who had written.') },
  { img: 'indice_lettre', title: L('Les regards', 'The eyes'),
    text: L('Puis les héros changèrent. Les plus sages devinrent soupçonneux, les plus doux devinrent cruels. Et dans leurs yeux passait, par instants, une lueur violette. Tu crus l’avoir rêvée.', 'Then the heroes changed. The wisest grew suspicious, the gentlest grew cruel. And now and then, a violet glimmer passed through their eyes. You thought you had dreamt it.') },
  { img: 'indice_fil', title: L('Ta quête', 'Your quest'),
    text: L('Partout où tu passes, on te prend pour l’ennemi annoncé par les lettres. Les dix-huit héros des six royaumes se dressent contre toi, même ceux de ton peuple. Pour arrêter cette guerre, il faudra les affronter un à un… et découvrir qui a écrit ces lettres.', 'Wherever you go, you are taken for the enemy the letters warned of. The eighteen heroes of the six kingdoms rise against you, even those of your own people. To end this war, you will have to face them one by one… and find out who wrote those letters.') },
];

/** Pages d'introduction de chaque campagne. */
export const introOf = (c: CampId): Page[] => (c === 2 ? INTRO2 : INTRO);

/** À la 1re visite de la carte d'un royaume : ce qui s'y passe. */
const K = (fr: string[], en: string[]): Line[] => fr.map((t, i) => ({ who: NARRATOR, text: L(t, en[i]) }));
/** Une illustration par réplique : royaume_<f>, royaume_<f>_2, royaume_<f>_3. */
const withImg = (img: string, ls: Line[]) => ls.map((l, i) => ({ ...l, img: i ? `${img}_${i + 1}` : img }));
const KINGDOM1: Record<string, Line[]> = {
  humains: withImg('royaume_humains', K(['Le royaume des Humains vit dans la peur. Les cloches sonnent pour une guerre que personne n’a déclarée.',
    'Dame Aube prie devant un vitrail apparu en une nuit, Sire Brandon entraîne des recrues trop jeunes, et Maître Flèche ne dort plus : il guette quelque chose dans le ciel.',
    'Tous parlent d’un « ennemi de l’Est ». Aucun ne l’a jamais vu. Et aucun ne remarque la lueur violette qui passe, parfois, dans ses yeux.'],
  ['The kingdom of Humans lives in fear. The bells ring for a war no one declared.',
    'Lady Dawn prays before a stained-glass window that appeared overnight, Sir Brandon drills recruits far too young, and Master Arrow no longer sleeps: he watches something in the sky.',
    'Everyone speaks of an “enemy from the East”. No one has ever seen it. And no one notices the violet glimmer that sometimes crosses their eyes.'])),
  orcs: withImg('royaume_orcs', K(['Chez les Orcs, on ne pose pas de questions : on tape. Mais cette fois, même les tambours se taisent.',
    'Le tambour sacré de la horde a disparu. Grok accuse les humains, Zog construit des machines qu’il ne comprend pas, et Mère Vipère écoute une voix dans sa fumée.',
    'Quelqu’un veut que la horde se mette en marche. Et la horde marche, les yeux étrangement vides.'],
  ['Orcs don’t ask questions: they hit. But this time, even the drums are silent.',
    'The horde’s sacred drum has vanished. Grok blames the humans, Zog builds machines he doesn’t understand, and Mother Viper listens to a voice in her smoke.',
    'Someone wants the horde on the march. And the horde marches, its eyes strangely empty.'])),
  squelettes: withImg('royaume_squelettes', K(['Les Squelettes dormaient depuis des siècles. Quelque chose les a réveillés.',
    'Mortifer jure que ce n’est pas sa magie. Dame Ombrelle garde une âme qu’elle n’arrive pas à ouvrir. Sire Osric défend un champ au nom d’une reine dont il a oublié le visage.',
    'Les morts dansent. Mais qui joue la musique ?'],
  ['The Skeletons had slept for centuries. Something woke them.',
    'Mortifer swears it isn’t his magic. Lady Umbra keeps a soul she cannot open. Sir Osric guards a field in the name of a queen whose face he has forgotten.',
    'The dead are dancing. But who is playing the music?'])),
  elfes: withImg('royaume_elfes', K(['La forêt des Elfes a fermé ses portes. En une seule nuit, les racines ont avalé les chemins.',
    'Sylwen a vu des lueurs descendre sur les arbres. Faelar soigne des blessures qui ne guérissent pas. Et la reine Ilyra dort, et dans son sommeil, quelqu’un lui parle.',
    'Les elfes croient se protéger. Ils se laissent enfermer.'],
  ['The Elves’ forest has closed its gates. In a single night, the roots swallowed the paths.',
    'Sylwen saw glimmers coming down on the trees. Faelar tends wounds that won’t heal. And Queen Ilyra sleeps, and in her sleep, someone speaks to her.',
    'The elves think they are protecting themselves. They are letting themselves be locked in.'])),
  nains: withImg('royaume_nains', K(['Sous la montagne, les forges des Nains n’ont jamais tourné aussi fort.',
    'Durgan est payé en or noir par un client sans visage. Brunhilde forge une armure pour un corps qu’elle n’a jamais mesuré. Helga pointe ses canons vers tous les royaumes à la fois.',
    'Les nains vendent des armes à la guerre. Et la guerre n’a qu’un seul client.'],
  ['Under the mountain, the Dwarves’ forges have never roared so hard.',
    'Durgan is paid in black gold by a faceless client. Brunhilde forges armour for a body she has never measured. Helga aims her cannons at every kingdom at once.',
    'The dwarves sell weapons to the war. And the war has only one client.'])),
  demons: withImg('royaume_demons', K(['Même les Démons ont peur, ces temps-ci. Et un démon qui a peur, ça n’arrive jamais.',
    'Les diablotins de Malva jouent avec un fil qui monte jusqu’au ciel. L’abîme d’Azrak se penche vers un soleil noir. Seule Vesper sourit : elle croit savoir qui tire les ficelles.',
    'Elle se croit son alliée. Elle n’est que sa dernière marionnette.'],
  ['Even the Demons are afraid these days. And a frightened demon is unheard of.',
    'Malva’s imps play with a thread that rises up to the sky. Azrak’s abyss leans towards a black sun. Only Vesper smiles: she thinks she knows who pulls the strings.',
    'She thinks she is her ally. She is only her latest puppet.'])),
};

/** Les deux campagnes : un royaume → ses répliques d'arrivée. */
export const KINGDOM: Record<string, Line[]> = { ...KINGDOM1, ...Object.fromEntries(Object.entries(KINGDOM2).map(([f, ts]) => [f, withImg(`royaume_${f}`, ts.map((text) => ({ who: NARRATOR, text })))])) };

/** Avant le 1er combat contre un héros : son histoire (illustrée). Après la 1re victoire : l'indice qu'il laisse. */
const STORY1: Record<string, { ctx: string; clue: string; img?: string }> = {
  h_aube: { ctx: L('Un matin, un vitrail inconnu est apparu dans la chapelle de Dame Aube : un soleil noir. Depuis, elle croit que la lumière lui ordonne de te combattre.', 'One morning, an unknown stained-glass window appeared in Lady Dawn’s chapel: a black sun. Since then, she believes the light commands her to fight you.'),
    clue: L('Les bougies se redressent enfin. Sous le vitrail, tu ramasses un éclat de cire noire, encore tiède.', 'The candles finally stand straight. Under the window, you pick up a shard of black wax, still warm.') },
  h_brandon: { ctx: L('Sur la carte de Sire Brandon, une lettre clouée d’une dague désigne « l’Est ». Il y envoie des recrues qui n’ont jamais tenu une épée.', 'On Sir Brandon’s map, a letter pinned with a dagger points to “the East”. He sends recruits there who have never held a sword.'),
    clue: L('Tu décloues la lettre. Pas de signature : juste un sceau de cire noire frappé d’un soleil éteint. Le premier vrai indice.', 'You unpin the letter. No signature: just a seal of black wax stamped with a dead sun. The first real clue.'), img: 'indice_lettre' },
  h_fleche: { ctx: L('Chaque nuit, Maître Flèche tire sur une lueur violette dans le ciel. Ses carreaux passent au travers. Il commence à croire que cette lueur, c’est toi.', 'Every night, Master Arrow shoots at a violet glimmer in the sky. His bolts pass right through. He is starting to think that glimmer is you.'),
    clue: L('Maître Flèche te tend une bobine de fil violet, trouvée au pied de sa tour : « Elle est tombée du ciel la nuit où le soleil s’est arrêté. »', 'Master Arrow hands you a spool of violet thread, found at the foot of his tower: “It fell from the sky the night the sun stopped.”'), img: 'indice_fil' },
  o_grok: { ctx: L('Le tambour sacré de la horde a disparu. Seules traces : des empreintes d’ombre. Grok a décidé que c’était toi. Grok décide vite.', 'The horde’s sacred drum is gone. The only traces: footprints made of shadow. Grok decided it was you. Grok decides fast.'),
    clue: L('Les empreintes d’ombre ne mènent pas chez les humains. Elles montent vers le ciel… et s’arrêtent net.', 'The shadow footprints don’t lead to the humans. They climb towards the sky… and stop dead.') },
  o_zog: { ctx: L('Zog a reçu des plans magnifiques, sous un sceau de cire noire. Il ne sait pas ce que fait la machine. Il sait seulement qu’elle doit marcher vers toi.', 'Zog received magnificent blueprints under a black wax seal. He doesn’t know what the machine does. He only knows it must march towards you.'),
    clue: L('Au dos des plans, une note : « Pour la guerre qui vient. » La même écriture que la lettre de Brandon.', 'On the back of the blueprints, a note: “For the war to come.” The same handwriting as Brandon’s letter.') },
  o_vipere: { ctx: L('La fumée du chaudron de Mère Vipère lui parle. Elle dit que les autres peuples empoisonnent les puits. Mère Vipère adore les poisons… mais pas ceux des autres.', 'The smoke of Mother Viper’s cauldron speaks to her. It says the other peoples are poisoning the wells. Mother Viper loves poisons… just not other people’s.'),
    clue: L('La fumée se tait quand tu t’approches. Avant de disparaître, elle souffle un seul mot : « Bientôt. »', 'The smoke falls silent as you approach. Before vanishing, it breathes a single word: “Soon.”') },
  sq_mortifer: { ctx: L('Toutes les nuits, les squelettes de Mortifer dansent, comme tirés par des cordes invisibles. Ce n’est pas sa magie. Ça le vexe énormément.', 'Every night, Mortifer’s skeletons dance, as if pulled by invisible strings. It isn’t his magic. That annoys him enormously.'),
    clue: L('Des lueurs violettes se détachent de ses os et remontent vers le ciel. Mortifer, outré : « Quelqu’un joue avec MES morts ! »', 'Violet glimmers come loose from his bones and rise back to the sky. Mortifer, outraged: “Someone is playing with MY dead!”') },
  sq_ombrelle: { ctx: L('Dame Ombrelle a reçu en cadeau une âme dans un bocal noir. Elle n’arrive pas à l’ouvrir. Et l’âme… la regarde.', 'Lady Umbra received a soul in a black jar as a gift. She cannot open it. And the soul… is watching her.'),
    clue: L('Le bocal noir ne contient pas d’âme. Juste une lueur en forme de soleil éteint, qui bat comme un cœur.', 'The black jar holds no soul. Just a glow shaped like a dead sun, beating like a heart.'), img: 'indice_bocal' },
  sq_osric: { ctx: L('Il y a trois siècles, Sire Osric a juré de garder ce champ pour une reine voilée. Il a oublié son visage. Pas sa couronne : un soleil noir.', 'Three centuries ago, Sir Osric swore to guard this field for a veiled queen. He has forgotten her face. Not her crown: a black sun.'),
    clue: L('Délivré de son serment, Osric murmure : « Elle n’était pas reine. Elle était gardienne… la gardienne du jour et de la nuit. »', 'Freed from his oath, Osric whispers: “She was no queen. She was a keeper… the keeper of day and night.”') },
  el_sylwen: { ctx: L('Du haut de sa vigie, Sylwen compte des lueurs violettes qui descendent du ciel. Elle en a compté dix-huit. Elle ne sait pas pourquoi ce nombre l’inquiète.', 'From her lookout, Sylwen counts violet glimmers coming down from the sky. She has counted eighteen. She doesn’t know why that number worries her.'),
    clue: L('« Ils montent tous vers le même point du ciel, dit Sylwen. Là où le soleil s’est arrêté. »', '“They all rise to the same point in the sky,” says Sylwen. “Where the sun stopped.”') },
  el_faelar: { ctx: L('Les blessés affluent à la source de Faelar. Leurs plaies brillent de violet et refusent de guérir. Il est sûr que c’est ta faute.', 'The wounded flock to Faelar’s spring. Their wounds glow violet and refuse to heal. He is sure it’s your fault.'),
    clue: L('Faelar comprend enfin : ces plaies ne viennent pas des armes. Elles viennent de cette lueur violette, qui boit la force de ceux qu’elle tient.', 'Faelar finally understands: these wounds don’t come from weapons. They come from that violet glimmer, which drinks the strength of those it holds.') },
  el_ilyra: { ctx: L('La reine Ilyra a fermé la forêt après un rêve. Une voix lui promettait l’éternité. Depuis, elle ne se réveille presque plus.', 'Queen Ilyra closed the forest after a dream. A voice promised her eternity. Since then, she barely wakes.'),
    clue: L('Ilyra s’éveille, tremblante : « La voix disait que le Crépuscule durerait toujours… si nous nous battions assez. »', 'Ilyra wakes, trembling: “The voice said the Twilight would last forever… if we fought enough.”') },
  na_durgan: { ctx: L('Un messager sans visage paie Durgan en or noir pour des armes. Beaucoup d’armes. Pour tout le monde.', 'A faceless courier pays Durgan in black gold for weapons. Lots of weapons. For everyone.'),
    clue: L('L’or noir fond entre tes doigts comme de la cire. Sur chaque pièce : un soleil éteint.', 'The black gold melts between your fingers like wax. On every coin: a dead sun.') },
  na_brunhilde: { ctx: L('Brunhilde forge une armure immense pour un client qu’elle n’a jamais vu. Les mesures sont arrivées par lettre, sous un sceau noir.', 'Brunhilde is forging huge armour for a client she has never seen. The measurements came by letter, under a black seal.'),
    clue: L('L’armure n’est pas faite pour un guerrier. Elle est faite pour une silhouette fine, encapuchonnée, avec au dos la place d’un soleil.', 'The armour isn’t made for a warrior. It’s made for a slender, hooded figure, with room on the back for a sun.') },
  na_helga: { ctx: L('Les canons de Helga visent les six royaumes à la fois. Sur chacun, un petit soleil noir gravé. « C’est joli », dit-elle.', 'Helga’s cannons aim at all six kingdoms at once. On each one, a small engraved black sun. “It’s pretty,” she says.'),
    clue: L('Dans son registre de commandes, un seul client depuis le début. Une seule initiale : « É. »', 'In her order book, a single client from the start. A single initial: “E.”') },
  de_malva: { ctx: L('Les diablotins de Malva ont un nouveau jouet : une lueur violette qui monte jusqu’au ciel. Ils tirent dessus, et quelque part, une guerre se rallume.', 'Malva’s imps have a new toy: a violet glimmer rising up to the sky. They tug on it, and somewhere, a war flares up again.'),
    clue: L('Les diablotins lâchent leur jouet en couinant : c’était un fil. Malva, très pâle : « Ce n’est pas un jouet. C’est une laisse. »', 'The imps drop their toy, squealing: it was a thread. Malva, very pale: “It’s not a toy. It’s a leash.”') },
  de_azrak: { ctx: L('Pour la première fois en mille ans, l’abîme d’Azrak a peur. Ses flammes se penchent toutes vers le soleil noir, comme des fleurs vers la lumière.', 'For the first time in a thousand years, Azrak’s abyss is afraid. Its flames all lean towards the black sun, like flowers towards the light.'),
    clue: L('Azrak, à voix basse : « Je connais cette faim. Quelque chose se nourrit de nos guerres. Plus nous nous battons, plus le soleil s’éteint. »', 'Azrak, quietly: “I know that hunger. Something feeds on our wars. The more we fight, the darker the sun grows.”') },
  de_vesper: { ctx: L('Vesper sourit devant son miroir. Elle sait qui tire les fils, et croit qu’on lui a promis une place à ses côtés.', 'Vesper smiles before her mirror. She knows who pulls the threads, and believes she was promised a place at her side.'),
    clue: L('Dans le miroir brisé, la silhouette ne sourit plus. Vesper : « Elle ne m’a jamais promis une place. Elle m’a promis une ficelle. »', 'In the shattered mirror, the figure no longer smiles. Vesper: “She never promised me a place. She promised me a string.”') },
};
const STORY: Record<string, { ctx: string; clue: string; img?: string }> = { ...STORY1, ...STORY2 };
/** Narration avant le 1er combat contre ce héros (avec sa scène illustrée). */
export const contextLines = (hero: string): Line[] => {
  const h = HERO_BY_ID[hero];
  if (!STORY[hero] || !h) return [];
  const c = campOf(hero), k = insightOf(c);
  // la lueur / le fil ne sont signalés qu'au moment où on les découvre (1er, 2e et 3e héros libérés), pas à chaque fois
  const nb = beatenCount(c);
  const more = c === 2 ? more2(h.name, k) : nb === 1 ? L(` Quand ${h.name} lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.`, ` When ${h.name} looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.`)
    : nb === 2 ? L(` Toi, maintenant, tu guettes cette lueur. Et chez ${h.name} aussi, elle est là.`, ` You watch for that glimmer now. And in ${h.name}, too, it is there.`)
    : nb === 3 ? L(` Au poignet de ${h.name} luit un fil violet : l’envoûtement. Seule une défaite en duel peut rompre le charme.`, ` On ${h.name}’s wrist glows a violet thread: the spell. Only a defeat in a duel can break the charm.`) : '';
  return [{ who: NARRATOR, text: STORY[hero].ctx + more, img: `scene_${hero}` }];
};
/** Indice laissé par ce héros à sa 1re défaite. */
export const clueLines = (hero: string): Line[] => {
  const h = HERO_BY_ID[hero];
  if (!STORY[hero] || !h) return [];
  const n = freedRank(hero); // 1 = premier héros libéré
  if (campOf(hero) === 2) {
    const w = wake2(h.name, n);
    return [{ who: NARRATOR, img: `eveil_${hero}`, text: w.text }, ...(w.extra ? [{ who: NARRATOR, ...w.extra }] : []), { who: NARRATOR, text: STORY[hero].clue, img: `indice_${hero}` }];
  }
  const wake: Line[] = n < 3
    ? [{ who: NARRATOR, img: `eveil_${hero}`, text: n === 1
      ? L(`Le Cœur de ${h.name} est tombé. Une lueur violette glisse de son poignet et s’évanouit. ${h.name} cligne des yeux, comme au sortir d’un long rêve.`, `${h.name}’s Heart has fallen. A violet glimmer slips from their wrist and fades. ${h.name} blinks, as if waking from a long dream.`)
      : L(`${h.name} vacille, puis se frotte le front, l’air perdu : « Qu’est-ce que je faisais, déjà ? »`, `${h.name} collapses, then sits up rubbing their forehead, looking lost. “What was I doing again?”`) }]
    : n === 3
      ? [{ who: NARRATOR, img: `eveil_${hero}`, text: L(`Le Cœur de ${h.name} est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.`, `${h.name}’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.`) },
        { who: NARRATOR, img: 'histoire_fils', text: L('Les héros ne sont pas tes ennemis. Ils sont envoûtés, tenus par ces fils. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.', 'The heroes are not your enemies. They are bewitched, held by these threads. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.') }]
      : [{ who: NARRATOR, img: `eveil_${hero}`, text: [
        L(`Le Cœur de ${h.name} est tombé : le fil violet se relâche, et tu le tranches. ${h.name} est libre.`, `${h.name}’s Heart has fallen: the violet thread goes slack, and you cut it. ${h.name} is free.`),
        L(`${h.name} pose un genou à terre. Le fil cède avec un petit « ting ». « Merci… je crois ? »`, `${h.name} drops to one knee. The thread snaps with a little “ting”. “Thank you… I think?”`),
        L(`Un fil de moins. ${h.name} regarde ses mains, l’air de les découvrir.`, `One thread fewer. ${h.name} stares at their hands as if seeing them for the first time.`),
        L(`${h.name} éclate de rire : « J’avais l’impression d’être une marionnette. » Tu ne dis pas le contraire.`, `${h.name} bursts out laughing, relieved: “I felt like a puppet.” You don’t argue.`),
        L(`Le fil se rompt. Tout là-haut, dans le ciel violet, quelque chose tressaille.`, `The thread breaks. High above, in the violet sky, something flinches.`),
      ][n % 5] }];
  return [...wake, { who: NARRATOR, text: STORY[hero].clue, img: STORY[hero].img ?? `indice_${hero}` }];
};

/** De retour sur la carte après la 1re victoire contre un héros : ce qui change dans son royaume (illustré). */
const CHAPTER1: Record<string, [string[], string[]]> = {
  h_aube: [['Dans la chapelle, le vitrail au soleil noir se fissure. Pour la première fois depuis sept lunes, les cloches se taisent une heure entière.', 'Dame Aube prie de nouveau, pour la paix cette fois. Elle te confie une bougie : « Pour y voir clair, là où tu vas. »'],
    ['In the chapel, the black-sun window cracks. For the first time in seven moons, the bells fall silent for a whole hour.', 'Lady Dawn prays again, for peace this time. She hands you a candle: “To see clearly, where you’re going.”']],
  h_brandon: [['Au camp, les recrues rentrent chez leurs mères. Brandon brûle sa carte de « l’Est » : il n’y avait rien, à l’Est.', 'Mais la lettre au sceau noir, elle, ne brûle pas. Au milieu des flammes, la cire reste froide.'],
    ['At the camp, the recruits go home to their mothers. Brandon burns his map of “the East”: there was nothing in the East.', 'But the black-sealed letter does not burn. In the middle of the flames, the wax stays cold.']],
  h_fleche: [['Les villageois sortent sur la place et regardent enfin le ciel sans trembler. Un chat s’endort au pied du clocher.', 'Maître Flèche pointe l’horizon : « Là-bas aussi, des fils brillent. Ils remontent tous au même endroit. Va. »'],
    ['The villagers come out onto the square and finally look at the sky without trembling. A cat falls asleep at the foot of the bell tower.', 'Master Arrow points to the horizon: “Over there, threads are shining too. They all rise to the same place. Go.”']],
  o_grok: [['Grok rassemble la horde et annonce : « Grok s’est trompé. » Silence total. Personne n’avait jamais entendu ça.', 'La horde suit les empreintes d’ombre jusqu’au bord d’une falaise. Elles s’arrêtent net, au-dessus du vide.'],
    ['Grok gathers the horde and announces: “Grok was wrong.” Total silence. Nobody had ever heard that before.', 'The horde follows the shadow footprints to the edge of a cliff. They stop dead, above the void.']],
  o_zog: [['Zog démonte sa machine pièce par pièce. Au cœur, à la place du moteur : le tambour sacré de la horde, qui bat tout seul.', 'Chaque battement résonne vers le ciel violet, comme un signal. Quelqu’un, là-haut, écoutait.'],
    ['Zog takes his machine apart piece by piece. At its core, where the engine should be: the horde’s sacred drum, beating on its own.', 'Each beat echoes towards the violet sky, like a signal. Someone, up there, was listening.']],
  o_vipere: [['Le tambour sacré retrouve sa place, et la horde danse autour jusqu’à l’aube… qui ne vient toujours pas.', 'Mère Vipère verse ses fioles dans le feu. Dans la fumée, une silhouette encapuchonnée apparaît une seconde, puis se dissipe.'],
    ['The sacred drum is back in its place, and the horde dances around it until dawn… which still doesn’t come.', 'Mother Viper pours her vials into the fire. In the smoke, a hooded figure appears for a second, then fades.']],
  sq_mortifer: [['Les squelettes retournent dans leurs tombes en bâillant. Certains remettent leur pierre tombale à l’envers.', 'Mortifer, vexé, mène l’enquête : la magie qui les faisait danser ne vient pas de la terre. Elle vient d’en haut.'],
    ['The skeletons go back to their graves, yawning. Some put their headstones back upside down.', 'Mortifer, offended, investigates: the magic that made them dance doesn’t come from the earth. It comes from above.']],
  sq_ombrelle: [['Dame Ombrelle libère les âmes de sa collection, une à une. Elles s’envolent en la remerciant poliment.', 'Seul le bocal noir refuse de s’ouvrir. Dedans, la lueur en forme de soleil éteint bat de plus en plus vite.'],
    ['Lady Umbra frees the souls in her collection, one by one. They fly off, thanking her politely.', 'Only the black jar refuses to open. Inside, the dead-sun glow beats faster and faster.']],
  sq_osric: [['Le cimetière s’endort enfin. Osric plante son épée dans le champ qu’il gardait depuis trois siècles, et s’assoit.', '« La reine voilée reviendra, dit-il. Elle revient toujours quand le soleil s’arrête. »'],
    ['The graveyard finally falls asleep. Osric plants his sword in the field he guarded for three centuries, and sits down.', '“The veiled queen will return,” he says. “She always returns when the sun stops.”']],
  el_sylwen: [['Sylwen descend de sa vigie et refait ses comptes : dix-huit lueurs, une par héros. Et une dix-neuvième, plus grande, tout en haut.', 'Les racines qui bloquaient les chemins frémissent, comme si la forêt hésitait à se rouvrir.'],
    ['Sylwen climbs down from her lookout and counts again: eighteen glimmers, one per hero. And a nineteenth, bigger, at the very top.', 'The roots blocking the paths quiver, as if the forest were wondering whether to open again.']],
  el_faelar: [['À la source, les plaies violettes se referment enfin. Les blessés se relèvent, étonnés d’avoir eu si mal.', 'Faelar garde une goutte de lumière violette dans une fiole. « Il faut savoir ce qui nous a bus », dit-il.'],
    ['At the spring, the violet wounds finally close. The wounded get up, surprised to have hurt so much.', 'Faelar keeps a drop of violet light in a vial. “We must know what drank from us,” he says.']],
  el_ilyra: [['Les racines se retirent et les portes de la forêt se rouvrent. Les elfes sortent en plissant les yeux, comme après un très long sommeil.', 'Ilyra se souvient de la voix de son rêve. Elle ne promettait pas l’éternité aux elfes. Elle se la promettait à elle-même.'],
    ['The roots draw back and the forest gates open again. The elves come out squinting, as if after a very long sleep.', 'Ilyra remembers the voice from her dream. It wasn’t promising eternity to the elves. It was promising it to itself.']],
  na_durgan: [['Durgan ferme sa caisse d’or noir à double tour. Dans la nuit, l’or fond et coule sous la porte, vers le ciel.', 'Les forges ralentissent. Pour la première fois, les nains se demandent pour qui ils forgent.'],
    ['Durgan double-locks his chest of black gold. In the night, the gold melts and flows under the door, towards the sky.', 'The forges slow down. For the first time, the dwarves wonder who they are forging for.']],
  na_brunhilde: [['Brunhilde démonte l’armure immense. Gravés à l’intérieur du casque : un soleil éteint, et une couronne d’étoiles.', '« Cette armure n’est pas faite pour se battre, dit-elle. Elle est faite pour régner. »'],
    ['Brunhilde takes the huge armour apart. Engraved inside the helmet: a dead sun, and a crown of stars.', '“This armour isn’t made for fighting,” she says. “It’s made for ruling.”']],
  na_helga: [['Helga tourne ses canons vers le ciel. « Comme ça, au moins, ils ne visent plus personne. »', 'Sous la montagne, les forges se taisent. Dans le registre, l’initiale « É » est entourée de rouge.'],
    ['Helga turns her cannons towards the sky. “That way, at least, they’re not aimed at anyone.”', 'Under the mountain, the forges fall silent. In the order book, the initial “E” is circled in red.']],
  de_malva: [['Les diablotins de Malva enterrent leur jouet sous un tas de cendres, et s’assoient dessus, au cas où.', 'Mais la cendre bouge. Dessous, quelque chose cherche encore à remonter vers le soleil noir.'],
    ['Malva’s imps bury their toy under a pile of ash, and sit on it, just in case.', 'But the ash moves. Underneath, something is still trying to rise towards the black sun.']],
  de_azrak: [['L’abîme d’Azrak se calme. Ses flammes se redressent et, pour la première fois, se détournent du soleil noir.', 'Azrak te montre une faille dans la roche : tout au fond, l’ombre d’une tour que personne n’a jamais vue.'],
    ['Azrak’s abyss calms down. Its flames straighten and, for the first time, turn away from the black sun.', 'Azrak shows you a crack in the rock: deep down, the shadow of a tower no one has ever seen.']],
  de_vesper: [['Vesper brise ses derniers miroirs. Dans chaque éclat, la même silhouette lui tourne le dos.', '« Elle se croit à l’abri dans sa tour, dit Vesper. Libère les autres, et elle devra descendre. »'],
    ['Vesper smashes her last mirrors. In every shard, the same figure turns its back on her.', '“She thinks she’s safe in her tower,” says Vesper. “Free the others, and she’ll have to come down.”']],
};
const CHAPTER: Record<string, [string[], string[]]> = { ...CHAPTER1, ...CHAPTER2 };
/** Rang de libération d'un héros (1 = le premier battu), d'après les dates de victoire. */
function freedRank(hero: string) {
  const c = campOf(hero), b = load(c).beaten;
  const order = Object.keys(b).filter((h) => CAMPS[c].foes.some((f) => f.hero === h)).sort((x, y) => b[x].localeCompare(b[y]));
  const i = order.indexOf(hero);
  return i < 0 ? order.length + 1 : i + 1;
}
/** Chapitres pas encore racontés d'un royaume : ses héros battus, dans l'ordre de leur libération. */
export const pendingChapters = (f: Faction) => CAMPS[campOfFaction(f)].foes.filter((o) => o.faction === f && isBeaten(o.hero) && !wasSeen(`chap_${o.hero}`, campOfFaction(f)))
  .map((o) => o.hero).sort((x, y) => freedRank(x) - freedRank(y));
/** Le chapitre d'un héros libéré : son réveil et son indice (sauf déjà vus en fin de combat), puis la suite dans son royaume. */
export function chapterLines(hero: string, withClue = true): Line[] {
  const c = CHAPTER[hero], f = foeOf(hero);
  if (!c || !f) return [];
  const out: Line[] = withClue ? clueLines(hero) : [];
  out.push(...c[0].map((t, i) => ({ who: NARRATOR, img: `chap_${hero}_${i + 1}`, text: L(t, c[1][i]) })));
  const cp = campOf(hero), foes = CAMPS[cp].foes, free = foes.filter((o) => o.faction === f.faction && isBeaten(o.hero)).length;
  if (free === 3) {
    const fa = FACTION[f.faction], left = foes.length - beatenCount(cp);
    if (cp === 2) out.push({ who: NARRATOR, img: `libre_${f.faction}`, text: free2(fa.name, left) });
    else out.push({ who: NARRATOR, img: `libre_${f.faction}`, text: left > 0
      ? L(`Les trois héros du royaume des ${fa.name} sont libres. Mais au loin, au-dessus des autres royaumes, ${left} fils violets brillent encore.`, `The three heroes of the ${fa.name} kingdom are free. But far away, above the other kingdoms, ${left} violet threads still shine.`)
      : L(`Les trois héros du royaume des ${fa.name} sont libres. Dans tout le pays, plus un seul fil ne brille… sauf un, tout en haut du ciel.`, `The three heroes of the ${fa.name} kingdom are free. Across the land, not a single thread shines any more… except one, high up in the sky.`) });
  }
  return out;
}

/** Rebondissement : les 18 héros vaincus, l'Éclipse se dévoile. */
export const REVEAL: Line[] = [
  { who: NARRATOR, img: 'histoire_ombre', text: L('Le dernier fil tranché vibre, puis remonte vers le ciel. Le soleil, d’un coup, devient noir. Au sommet d’une tour que personne n’avait jamais vue, une silhouette lève les mains.', 'The last cut thread quivers, then rises to the sky. All at once, the sun turns black. Atop a tower no one had ever seen, a figure raises her hands.') },
  { who: BOSS_ID, text: L('Bravo. Vraiment. Dix-huit héros, dix-huit fils… Tu as fait exactement ce que j’attendais de toi.', 'Bravo. Truly. Eighteen heroes, eighteen threads… You did exactly what I expected of you.') },
  { who: BOSS_ID, text: L('J’étais la gardienne du jour et de la nuit. J’ai arrêté le soleil, et vos guerres m’ont nourrie. Il ne me manquait qu’une chose : que quelqu’un abatte tous ceux qui auraient pu m’arrêter.', 'I was the keeper of day and night. I stopped the sun, and your wars fed me. I lacked only one thing: someone to strike down everyone who could have stopped me.') },
  { who: NARRATOR, img: 'histoire_tour', text: L('L’Éclipse t’attend. Elle mêle les cartes des six peuples… et elle ne fait pas de cadeau.', 'The Eclipse awaits. She mixes the cards of all six peoples… and she gives no quarter.') },
];
/** Après la victoire contre l'Éclipse. */
export const EPILOGUE: Line[] = [
  { who: NARRATOR, img: 'histoire_aube', text: L('L’Éclipse se brise comme un miroir. Les fils tombent du ciel en étincelles, et pour la première fois depuis sept lunes, le soleil se lève. Vraiment.', 'The Eclipse shatters like a mirror. The threads fall from the sky in sparks, and for the first time in seven moons, the sun rises. Truly.') },
  { who: NARRATOR, img: 'histoire_fete', text: L('Les dix-huit héros se relèvent, un peu honteux, et se serrent la main. Grok propose une fête. Zog propose des feux d’artifice. Personne n’est rassuré.', 'The eighteen heroes get back up, a little ashamed, and shake hands. Grok suggests a party. Zog suggests fireworks. Nobody feels reassured.') },
  { who: NARRATOR, img: 'histoire_champion', text: L('Le Crépuscule est terminé. Ton nom, lui, restera dans toutes les chroniques. Bravo, champion !', 'The Twilight is over. Your name will live on in every chronicle. Well done, champion!') },
];

/** Rebondissement et épilogue de la campagne 2 (mêmes répliques que celles de la campagne 1 : narrateur ou boss). */
const bossLines = (ls: { img: string; text: string; boss?: boolean }[]): Line[] => ls.map((l) => ({ who: l.boss ? BOSS2.id : NARRATOR, text: l.text, ...(l.img ? { img: l.img } : {}) }));
export const REVEAL_2: Line[] = bossLines(REVEAL2);
export const EPILOGUE_2: Line[] = bossLines(EPILOGUE2);
/** Rebondissement / épilogue de la campagne `c`. */
export const revealOf = (c: CampId) => (c === 2 ? REVEAL_2 : REVEAL);
export const epilogueOf = (c: CampId) => (c === 2 ? EPILOGUE_2 : EPILOGUE);
