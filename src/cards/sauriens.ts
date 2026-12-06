// SAURIENS — hommes-lézards du marais : venin partout, ils grandissent au soleil… et beaucoup dorment la nuit.
// Chaque carte est écrite en une ligne : id, nom FR, nom EN, coût, stats, drapeaux (B = base, R = rare, L = légendaire),
// options, description de l'illustration. Les wrappers remplissent NAMES_EN, RARITY, BASIC et ART.

import type { Card, Effect } from '../types.ts';
import type { Hero } from '../heroes.ts';
import { L } from '../i18n.ts';
import { atk, builder, grow, hp, type CreatureOpts } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

export const NAMES_EN_SAURIENS: Record<string, string> = { sa_x_garde: 'Saurian Guard' };
Object.assign(NAMES_EN, NAMES_EN_SAURIENS);

export const BASIC_SAURIENS = new Set<string>();
export const RARITY_SAURIENS: Record<string, 'rare' | 'legendaire'> = {};
export const FULL_ART_SAURIENS = new Set<string>(['sa_roi_marecage', 'sa_grande_tortue', 'sa_chamane_soleil', 'sa_basilic_dore', 'sa_caiman_ancestral', 'sa_hydre_brume', 'sa_reine_mue']);
export const FULL_GOLD_SAURIENS = new Set<string>(['sa_roi_marecage', 'sa_chamane_soleil', 'sa_basilic_dore']);
export const ART_SAURIENS: [string, string][] = [];

const B = builder('sauriens');
const reg = (full: string, fr: string, en: string, flags: string, art: string, spell = false) => {
  NAMES_EN_SAURIENS[full] = en; NAMES_EN[full] = en;
  if (flags.includes('B')) BASIC_SAURIENS.add(full);
  if (flags.includes('R')) RARITY_SAURIENS[full] = 'rare';
  if (flags.includes('L')) RARITY_SAURIENS[full] = 'legendaire';
  ART_SAURIENS.push([full, `${fr}${spell ? ' (sort)' : ''} : ${art}`]);
};
const c = (id: string, fr: string, en: string, cost: number, a: number, h: number, flags: string, o: CreatureOpts, art: string): Card => {
  reg(`sa_${id}`, fr, en, flags, art); return B.creature(id, fr, cost, a, h, o);
};
const s = (id: string, fr: string, en: string, cost: number, target: 'none' | 'enemy' | 'ally', fx: Effect[], flags: string, art: string): Card => {
  reg(`sa_s_${id}`, fr, en, flags, art, true); return B.spell(id, fr, cost, target, fx);
};
const x = (id: string, fr: string, en: string, a: number, h: number, o: CreatureOpts, art: string): Card => {
  reg(`sa_x_${id}`, fr, en, '', art); return B.summoned(id, fr, a, h, o);
};
const sid = B.sid;
const day = (n: number) => ({ c: 'day' as const, n });
void day;

// ----- jetons (hors deck), définis avant les cartes qui les invoquent -----
const TETARD = x('tetard', 'Têtard', 'Tadpole', 1, 1, { tags: ['saurien', 'grenouille'] }, "petit têtard à gros yeux qui gigote dans une flaque de marais, une bulle sur la tête.");
const GRENOUILLE = x('grenouille', 'Grenouille venimeuse', 'Poison Frog', 1, 1, { tags: ['saurien', 'grenouille'], kw: ['venin'] }, "minuscule grenouille bleu électrique aux pois jaunes, la langue dehors, qui fait des grimaces menaçantes.");
const OEUF = x('oeuf', 'Œuf de crocodile', 'Crocodile Egg', 0, 3, { tags: ['saurien', 'croco'], onDeath: [{ t: 'summon', id: 'sa_x_crocodileau', n: 1 }] }, "gros œuf craquelé dans un nid de roseaux, un petit museau dentu en sort et fait « coucou ».");
const CROCODILEAU = x('crocodileau', 'Crocodileau', 'Baby Crocodile', 2, 2, { tags: ['saurien', 'croco'] }, "bébé crocodile vert vif encore une coquille sur la tête, qui mordille un nénuphar.");
const SERPENT = x('serpent', 'Serpent des vases', 'Mud Snake', 2, 1, { tags: ['saurien', 'bete'], kw: ['venin'] }, "petit serpent boueux enroulé autour d'une lance en bois, les yeux louchant sur sa propre langue.");
void OEUF;

export const SAURIENS: Card[] = [
  TETARD, GRENOUILLE, OEUF, CROCODILEAU, SERPENT,

  // ===== COÛT 1 =====
  c('tetard_fanfaron', 'Têtard fanfaron', 'Cocky Tadpole', 1, 1, 1, 'B', { tags: ['saurien', 'grenouille'], grow: [grow('atk', 1, 'day')] }, "têtard qui bombe son petit torse devant un nénuphar, une plume de héron plantée sur la tête."),
  c('gecko', 'Gecko des roseaux', 'Reed Gecko', 1, 1, 2, '', { tags: ['saurien'] }, "petit gecko vert collé tête en bas à un roseau, une libellule posée sur son nez."),
  c('grenouillette', 'Grenouillette venimeuse', 'Poison Froglet', 1, 1, 1, 'B', { tags: ['saurien', 'grenouille'], kw: ['venin'] }, "grenouille turquoise à pois jaunes qui tire la langue, une goutte de venin au bout d'un petit dard."),
  c('salamandreau', 'Salamandreau', 'Newtling', 1, 1, 2, '', { tags: ['saurien'], grow: [grow('hp', 1, 'day')] }, "bébé salamandre jaune et noir qui bronze sur une pierre plate, lunettes de soleil en feuille de nénuphar."),
  c('crapaud_pustuleux', 'Crapaud pustuleux', 'Warty Toad', 1, 1, 1, 'R', { tags: ['saurien', 'grenouille'], kw: ['armure'] }, "crapaud couvert de verrues géantes et de petits coquillages en armure, l'air très fier."),
  c('iguanon', 'Iguanon somnolent', 'Drowsy Iguanling', 1, 3, 5, '', { tags: ['saurien'], sleeps: 'night' }, "jeune iguane trapu qui ronfle au soleil, une bulle de morve au nez, crête rouge de travers."),
  c('petit_cracheur', 'Petit cracheur', 'Little Spitter', 1, 2, 1, 'B', { tags: ['saurien', 'cracheur'] }, "petit lézard qui crache un jet de salive verte par-dessus un roseau, les joues gonflées comme des ballons."),
  c('cameleon_timide', 'Caméléon timide', 'Shy Chameleon', 1, 1, 1, 'R', { tags: ['saurien'], scaling: [atk(1, { c: 'back' })] }, "caméléon qui se camoufle en feuille de nénuphar, seuls deux yeux globuleux dépassent de l'eau."),
  c('ponte', 'Ponte du marais', 'Swamp Clutch', 1, 0, 2, 'R', { tags: ['saurien'], onDeath: [{ t: 'summon', id: sid('tetard'), n: 1 }] }, "grosse grappe d'œufs de grenouille translucide dans un nid de boue, un têtard plisse déjà les yeux dedans."),
  c('guetteur_nenuphar', 'Guetteur de nénuphar', 'Lily Pad Lookout', 1, 1, 1, '', { tags: ['saurien'], onPlay: [{ t: 'healHeart', n: 1 }] }, "petit lézard debout sur un nénuphar qui scrute l'horizon à la jumelle en roseau."),
  c('tortue_poche', 'Tortue de poche', 'Pocket Turtle', 1, 0, 3, 'R', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "mini-tortue qui rentre la tête dans sa carapace, tout ce qu'on voit c'est deux yeux furieux."),
  c('libellule', 'Libellule apprivoisée', 'Tamed Dragonfly', 1, 1, 1, 'R', { tags: ['bete'], kw: ['raid'] }, "énorme libellule bleue chevauchée par un minuscule lézard qui tient ses rênes en brin d'herbe."),
  c('apprenti_chaman', 'Apprenti chaman', 'Apprentice Shaman', 1, 1, 1, 'R', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }, "jeune lézard coiffé d'un crâne de poisson trop grand qui agite un hochet de coquillages."),
  c('lezard_frileux', 'Lézard frileux', 'Chilly Lizard', 1, 4, 4, '', { tags: ['saurien'], sleeps: 'night' }, "lézard engoncé dans une écharpe de mousse, frissonnant sous la lune, les dents qui claquent."),
  c('chasseur_mouches', 'Chasseur de mouches', 'Fly Hunter', 1, 1, 1, '', { tags: ['saurien'], scaling: [atk(1, { c: 'day' })] }, "lézard qui projette sa langue démesurée pour attraper une mouche, qui se tient très bien en équilibre."),
  c('triton_luisant', 'Triton luisant', 'Glowing Newt', 1, 1, 2, 'R', { tags: ['saurien'] }, "triton aux taches phosphorescentes qui brille dans la brume du marais comme une petite lanterne."),
  c('larve_vase', 'Larve de vase', 'Mud Grub', 1, 1, 1, '', { tags: ['bete'], onDeath: [{ t: 'healHeart', n: 1 }] }, "grosse larve de boue grasse qui fait un grand sourire malgré les bottes d'un soldat posées dessus."),
  s('piqure', 'Piqûre', 'Sting', 1, 'enemy', [{ t: 'poisonTarget' }], 'B', "dard de grenouille planté dans la fesse d'un guerrier qui bondit en criant, un petit lézard qui s'enfuit en riant."),
  s('bain_soleil', 'Bain de soleil', 'Sunbath', 1, 'ally', [{ t: 'buffTarget', atk: 0, hp: 2 }], '', "lézard allongé sur une pierre chaude avec un parasol en feuille, il rosit d'aise, un cocktail de nénuphar à la main."),
  s('ecaille_secours', 'Écaille de secours', 'Spare Scale', 1, 'ally', [{ t: 'armorTarget' }], 'R', "lézard qui colle une grosse écaille brillante sur le torse d'un camarade avec de la glu de marais."),
  s('crachat', 'Crachat', 'Spit', 1, 'enemy', [{ t: 'hitTarget', n: 2 }], '', "énorme crachat vert qui s'écrase sur le heaume d'un ennemi, un lézard fier de son tir se frotte la gorge."),

  // ===== COÛT 2 =====
  c('lancier_lezard', 'Lancier lézard', 'Lizard Spearman', 2, 2, 4, 'B', { tags: ['saurien'] }, "lézard bipède trapu à lance en bois ornée de plumes, langue qui dépasse, au garde-à-vous dans les roseaux."),
  c('iguane_bagarreur', 'Iguane bagarreur', 'Brawling Iguana', 2, 3, 3, 'R', { tags: ['saurien'] }, "iguane aux poings serrés et à la crête dressée, un œil au beurre noir, qui provoque tout le monde."),
  c('cracheur_vert', 'Cracheur vert', 'Green Spitter', 2, 2, 3, 'B', { tags: ['saurien', 'cracheur'] }, "lézard à la gorge énorme qui crache un jet d'eau verdâtre depuis la 2e ligne, ses yeux se croisent de concentration."),
  c('grenouille_dards', 'Grenouille à dards', 'Dart Frog', 2, 1, 4, 'R', { tags: ['saurien', 'grenouille'], kw: ['venin'] }, "grenouille bleu cobalt au regard assassin qui frotte ses dards sur une pierre comme un couteau."),
  c('tortue_cuirassee', 'Tortue cuirassée', 'Armored Turtle', 2, 1, 5, 'B', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "tortue-guerrière à casque de coquillage qui barre le passage derrière un bouclier de carapace."),
  c('dormeur_marais', 'Dormeur du marais', 'Swamp Sleeper', 2, 5, 6, '', { tags: ['saurien'], sleeps: 'night' }, "gros lézard couché dans la vase, hamac de lianes, un seul œil entrouvert qui fixe un moustique."),
  c('cameleon_embusque', 'Caméléon embusqué', 'Ambush Chameleon', 2, 3, 3, 'R', { tags: ['saurien'], kw: ['raid'] }, "caméléon dont le corps est mi-feuille mi-lézard, jaillissant d'un buisson, langue en avant."),
  c('salamandre_doree', 'Salamandre dorée', 'Golden Salamander', 2, 2, 3, 'R', { tags: ['saurien'], grow: [grow('hp', 1, 'day')] }, "salamandre jaune d'or aux taches noires qui se prélasse sous un rayon de soleil, des étincelles sur le dos."),
  c('chaman_boue', 'Chaman de la boue', 'Mud Shaman', 2, 1, 3, '', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'healHeart', n: 2 }] }, "chaman couvert de boue séchée et de plumes de héron qui malaxe une pâte verte dans un crâne."),
  c('nageur_silencieux', 'Nageur silencieux', 'Silent Swimmer', 2, 2, 3, '', { tags: ['saurien', 'croco'], scaling: [atk(1, { c: 'back' })] }, "lézard à snorkel en roseau qui nage sous l'eau, seule sa crête verte dépasse en fendant la surface."),
  c('gardien_nenuphar', 'Gardien du nénuphar', 'Lily Pad Guardian', 2, 1, 5, 'R', { tags: ['saurien'], scaling: [hp(1, { c: 'day' })] }, "gros lézard debout sur un nénuphar géant qui protège un œuf, bras croisés, l'air très sérieux."),
  c('sentinelle_ecaillee', 'Sentinelle écaillée', 'Scaled Sentinel', 2, 2, 3, '', { tags: ['saurien'], kw: ['armure'] }, "garde lézard couvert d'écailles brillantes comme des tuiles, qui se regarde dans le reflet de sa propre armure."),
  c('pondeuse', 'Pondeuse du marais', 'Swamp Layer', 2, 1, 4, 'R', { tags: ['saurien'], onPlay: [{ t: 'summon', id: sid('tetard'), n: 1 }] }, "grosse lézarde fatiguée qui s'essuie le front pendant qu'un têtard s'échappe de son nid."),
  c('apothicaire_vases', 'Apothicaire des vases', 'Mud Apothecary', 2, 2, 3, 'R', { tags: ['saurien'], onPlay: [{ t: 'poisonEnemy' }] }, "apothicaire lézard en tablier taché qui verse une fiole de liquide fluo sur la gamelle d'un ennemi."),
  c('marcheur_roseaux', 'Marcheur des roseaux', 'Reed Walker', 2, 2, 1, '', { tags: ['saurien', 'cracheur'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "lézard sur de hautes échasses en roseau qui crache une fléchette, un équilibre précaire."),
  c('lezard_sieste', 'Lézard de sieste', 'Napping Lizard', 2, 5, 7, 'R', { tags: ['saurien'], sleeps: 'night' }, "énorme lézard étendu sur un rocher qui ronfle, bouche ouverte, un oiseau a fait son nid dans sa gueule."),
  c('pisteur', 'Pisteur saurien', 'Saurian Tracker', 2, 2, 3, '', { tags: ['saurien'], scaling: [atk(1, { c: 'day' })] }, "lézard à plume dans la crête qui renifle des empreintes dans la vase, le nez collé à terre."),
  c('serpent_roseau', 'Serpent des roseaux', 'Reed Serpent', 2, 2, 2, '', { tags: ['saurien', 'bete'], kw: ['venin'] }, "serpent vert à crocs luisants qui sort d'un roseau, l'air d'un chef de bande, un petit chapeau sur la tête."),
  c('tisseur_lianes', 'Tisseur de lianes', 'Vine Weaver', 2, 1, 4, 'R', { tags: ['saurien'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }, "lézard à six doigts qui tresse des lianes vertes autour de ses voisins comme un tricot géant."),
  c('ancien_ecailleux', 'Vieil écailleux', 'Old Scaleback', 2, 4, 7, 'R', { tags: ['saurien'], sleeps: 'night' }, "très vieux lézard à barbe de mousse et canne de roseau qui dort en tenant son dentier dans la main."),
  c('triton_piquants', 'Triton à piquants', 'Spiny Newt', 2, 1, 3, '', { tags: ['saurien'], onDeath: [{ t: 'poisonEnemy' }] }, "triton hérissé de piquants verts, boudeur, qui plante un piquant dans le doigt d'un ennemi tout en s'évanouissant."),
  c('batracien_tambour', 'Batracien-tambour', 'Drum Toad', 2, 1, 4, 'R', { tags: ['saurien', 'grenouille'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }, "crapaud assis sur un tambour en tronc creux qui bat le rythme avec ses langues, les lézards dansent."),
  c('croco_somnolent', 'Croco somnolent', 'Drowsy Croc', 2, 6, 5, 'R', { tags: ['saurien', 'croco'], sleeps: 'night' }, "crocodile en peignoir de mousse et pantoufles de joncs qui bâille, une boule de bave en suspens."),
  c('chasseur_matin', 'Chasseur du matin', 'Morning Hunter', 2, 1, 3, '', { tags: ['saurien'], scaling: [atk(2, { c: 'day' })] }, "lézard à la lance qui s'étire au lever du soleil, plein d'énergie, le dos craquant."),
  c('oeuf_sacre', 'Œuf sacré', 'Sacred Egg', 2, 0, 5, 'R', { tags: ['saurien', 'croco'], onDeath: [{ t: 'summon', id: sid('crocodileau'), n: 1 }] }, "énorme œuf orné de plumes et de peinture de guerre posé sur un autel, un lézard dévot lui chante une berceuse."),
  c('vigie_brume', 'Vigie de la brume', 'Mist Watcher', 2, 1, 4, 'R', { tags: ['saurien', 'cracheur'] }, "lézard dans la brume qui ne voit rien et crache au hasard, un oiseau énervé le regarde."),
  c('batelier', 'Batelier du marais', 'Swamp Ferryman', 2, 1, 3, 'R', { tags: ['saurien'], onPlay: [{ t: 'draw', n: 1 }] }, "batelier lézard sur une pirogue minuscule qui perche à la gaffe, des paquets mystérieux sous le banc."),
  c('sorcier_gris', 'Sorcier gris', 'Gray Sorcerer', 2, 1, 3, '', { tags: ['saurien', 'sorcier'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "petit sorcier lézard en robe grise qui jette une étincelle de son bâton tordu, le chapeau en feu."),
  s('cataplasme', 'Cataplasme de vase', 'Mud Poultice', 2, 'ally', [{ t: 'healTarget', n: 3 }], 'B', "lézard qui plaque une grosse galette de boue verte sur la blessure d'un copain qui grimace."),
  s('venin_lent', 'Venin lent', 'Slow Venom', 2, 'enemy', [{ t: 'poisonTarget' }, { t: 'weakenTarget', atk: 1 }], '', "fléchette empoisonnée dans la botte d'un orc qui devient vert et chancelle."),
  s('carapace', 'Carapace', 'Shell', 2, 'ally', [{ t: 'armorTarget' }, { t: 'healTarget', n: 1 }, { t: 'buffTarget', atk: 0, hp: 1 }], 'R', "grosse tortue qui prête sa carapace à un lézard rempli de gratitude qui la porte comme un casque."),
  s('morsure_serpent', 'Morsure de serpent', 'Snakebite', 2, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'poisonTarget' }], 'R', "serpent bondissant d'un roseau pour mordre le mollet d'un chevalier, qui saute à pieds joints."),
  s('soleil_matin', 'Soleil du matin', 'Morning Sun', 2, 'ally', [{ t: 'buffTarget', atk: 1, hp: 2 }], '', "rayon de soleil qui perce la brume sur un lézard étiré, ses écailles étincellent comme des pièces."),

  // ===== COÛT 3 =====
  c('croco_junior', 'Crocodile junior', 'Junior Croc', 3, 4, 4, 'B', { tags: ['saurien', 'croco'] }, "jeune crocodile bipède à casquette trop grande, gueule pleine de dents, qui se croit déjà redoutable."),
  c('grenouille_toxique', 'Grenouille toxique', 'Toxic Frog', 3, 2, 4, 'B', { tags: ['saurien', 'grenouille'], kw: ['venin'] }, "grosse grenouille orange à bulles de poison qui regarde de haut le spectateur, un petit panneau « Ne pas toucher »."),
  c('chaman_soleil_jeune', 'Chaman du couchant', 'Dusk Shaman', 3, 2, 4, 'B', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'healHeart', n: 2 }] }, "chaman lézard aux plumes de héron qui lève un bâton de crâne vers un soleil orange, des étincelles soignent un camarade."),
  c('lezard_cuirasse', 'Lézard cuirassé', 'Armored Lizard', 3, 2, 5, '', { tags: ['saurien'], kw: ['armure'] }, "lézard bardé d'écailles brillantes et de coquilles de moule en épaulières, fier comme un paon."),
  c('cracheur_acide', "Cracheur d'acide", 'Acid Spitter', 3, 3, 4, 'B', { tags: ['saurien', 'cracheur'] }, "lézard qui crache un jet vert fumant qui troue un bouclier, une odeur de roussi, il se bouche le nez."),
  c('dormeur_geant', 'Dormeur géant', 'Giant Sleeper', 3, 7, 8, 'L', { tags: ['saurien'], sleeps: 'night' }, "colosse lézard qui ronfle contre un arbre, des oiseaux perchés sur son ventre, une grenouille sur son nez."),
  c('cameleon_assassin', 'Caméléon assassin', 'Chameleon Assassin', 3, 3, 3, 'R', { tags: ['saurien'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "caméléon noir à capuche, poignard en dent de croco, un œil qui regarde à gauche pendant que l'autre vise."),
  c('tortue_ancienne', 'Tortue ancienne', 'Ancient Turtle', 3, 1, 7, 'L', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "tortue couverte de mousse et de petits champignons qui avance lentement, un lézard perché sur sa carapace lui fait la lecture."),
  c('salamandre_tachetee', 'Salamandre tachetée', 'Spotted Salamander', 3, 2, 4, '', { tags: ['saurien'], grow: [grow('atk', 1, 'day')] }, "salamandre aux taches jaunes lumineuses qui grimpe sur un tronc, une trace brillante derrière elle."),
  c('sorcier_marais', 'Sorcier du marais', 'Swamp Sorcerer', 3, 2, 3, 'L', { tags: ['saurien', 'sorcier'], onPlay: [{ t: 'poisonEnemy' }] }, "sorcier lézard coiffé d'un crâne de cygne qui touille une marmite verte, une main de fumée sort du chaudron."),
  c('chasseur_meute', 'Chasseur en meute', 'Pack Hunter', 3, 2, 4, 'R', { tags: ['saurien'], scaling: [atk(1, { c: 'adjAlly' })] }, "lézard qui court en groupe avec ses voisins, lances brandies, tous en rang très serrés."),
  c('mere_pondeuse', 'Mère pondeuse', 'Brood Mother', 3, 1, 5, 'L', { tags: ['saurien'], onPlay: [{ t: 'summon', id: sid('tetard'), n: 2 }] }, "énorme lézarde en tablier entourée de têtards qui lui tirent sur la queue, l'air épuisé mais heureux."),
  c('chef_clan', 'Chef de clan', 'Clan Chief', 3, 2, 4, 'R', { tags: ['saurien'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }, "lézard à grande coiffe de plumes colorées qui lève un bras pour ordonner la charge, la queue en l'air."),
  c('iguane_rocher', 'Iguane des rochers', 'Rock Iguana', 3, 6, 7, '', { tags: ['saurien'], sleeps: 'night' }, "iguane gris posé sur un rocher, tellement immobile qu'un oiseau a posé une casserole sur sa tête."),
  c('grenouille_chanteuse', 'Grenouille chanteuse', 'Singing Frog', 3, 2, 4, 'R', { tags: ['saurien', 'grenouille'], scaling: [atk(1, { c: 'night' })] }, "grenouille qui chante la nuit à pleine gorge sous la lune, gorge gonflée comme un ballon, un moustique se bouche les oreilles."),
  c('vipere_eau', "Vipère d'eau", 'Water Viper', 3, 2, 3, 'L', { tags: ['saurien', 'bete'], kw: ['venin', 'raid'] }, "vipère qui jaillit hors de l'eau comme une flèche, des gouttes qui volent, ses yeux jaunes brillent."),
  c('gardien_marecage', 'Gardien du marécage', 'Marsh Guardian', 3, 2, 5, '', { tags: ['saurien'], kw: ['rempart'] }, "lézard à bouclier de tronc et casque en crâne d'oiseau planté dans la vase comme un menhir."),
  c('pisteuse_brume', 'Pisteuse de brume', 'Mist Tracker', 3, 3, 3, 'R', { tags: ['saurien', 'cracheur'], scaling: [atk(1, { c: 'back' })] }, "lézarde à sarbacane dans la brume qui tire sur un ennemi lointain, le nez froncé."),
  c('apothicaire_ecailleux', 'Apothicaire écailleux', 'Scaly Apothecary', 3, 2, 4, '', { tags: ['saurien'], onPlay: [{ t: 'healHeart', n: 3 }] }, "apothicaire lézard avec des fioles accrochées partout qui tend une tisane fumante à un blessé."),
  c('rodeur_vase', 'Rôdeur de vase', 'Mud Prowler', 3, 7, 6, '', { tags: ['saurien'], sleeps: 'night' }, "lézard couvert de boue séchée qui dort debout, une mouche tourne autour de sa tête, il tape le vide en rêvant."),
  c('couveur', "Couveur d'œufs", 'Egg Warmer', 3, 1, 5, 'R', { tags: ['saurien', 'croco'], onPlay: [{ t: 'summon', id: sid('oeuf'), n: 1 }] }, "gros croco assis sur un nid, l'air concentré, une coquille posée sur sa tête comme un chapeau."),
  c('tisseuse_brume', 'Tisseuse de brume', 'Mist Weaver', 3, 2, 4, '', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] }, "chamane qui file des écharpes de brume autour de ses voisins, ses doigts brillent."),
  c('guerrier_totem', 'Guerrier au totem', 'Totem Warrior', 3, 3, 4, 'R', { tags: ['saurien'], scaling: [hp(1, { c: 'front' })] }, "guerrier lézard porteur d'un petit totem en bois à tête de grenouille, il lui parle comme à un ami."),
  c('crapaud_geant', 'Crapaud géant', 'Giant Toad', 3, 2, 5, '', { tags: ['saurien', 'grenouille'], onDeath: [{ t: 'poisonEnemy' }] }, "crapaud énorme qui éclate comme un ballon de peinture verte en regardant son adversaire avec reproche."),
  c('chaman_pluie', 'Chaman de la pluie', 'Rain Shaman', 3, 1, 5, 'R', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'healHeart', n: 1 }, { t: 'buffAllies', atk: 0, hp: 1 }] }, "chaman qui danse sous la pluie qu'il a invoquée, gouttes sur toutes les crêtes, des grenouilles ravies."),
  c('garde_marais', 'Garde du marais', 'Marsh Guard', 3, 3, 5, '', { tags: ['saurien'] }, "lézard en cuirasse de bambou qui monte la garde sur un pont de lianes, la lance dans une main, la tasse de thé dans l'autre."),
  c('batracien_bondissant', 'Batracien bondissant', 'Leaping Toad', 3, 3, 4, '', { tags: ['saurien', 'grenouille'], kw: ['raid'] }, "énorme grenouille en pleine détente par-dessus un bouclier, une langue dehors jusqu'au sol."),
  c('lezard_soleil', 'Lézard du soleil', 'Sun Lizard', 3, 2, 3, 'R', { tags: ['saurien'], grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }, "lézard qui absorbe le soleil en écartant les bras, ses écailles passent du vert au doré."),
  c('dresseur', 'Dresseur de grenouilles', 'Frog Trainer', 3, 2, 4, '', { tags: ['saurien'], onPlay: [{ t: 'summon', id: sid('grenouille'), n: 1 }] }, "dresseur lézard en tenue de cirque qui fait sauter une grenouille bleue à travers un cerceau de joncs."),
  s('crachat_acide', 'Crachat acide', 'Acid Spit', 3, 'enemy', [{ t: 'hitTarget', n: 3 }], 'B', "jet de bave verte qui fond le casque d'un ennemi, un lézard hilare tape sa lance sur le sol."),
  s('bain_boue', 'Bain de boue', 'Mud Bath', 3, 'ally', [{ t: 'armorTarget' }, { t: 'healTarget', n: 3 }], '', "lézard de plain-pied dans un grand bain de boue fumant, cinq concombres sur les yeux, tout détendu."),
  s('chaleur', 'Vague de chaleur', 'Heat Wave', 3, 'none', [{ t: 'buffAllies', atk: 1, hp: 0 }], '', "soleil de plomb sur le marais, tous les lézards se redressent en grognant, la sueur qui coule sur leurs crêtes."),
  s('piege_vase', 'Piège de vase', 'Mud Trap', 3, 'enemy', [{ t: 'weakenTarget', atk: 2 }, { t: 'poisonTarget' }], 'R', "ennemi enfoncé jusqu'au cou dans la vase qui lève les yeux vers un lézard qui lui fait au revoir de la main."),
  s('soleil_zenith', 'Soleil au zénith', 'Midday Sun', 3, 'none', [{ t: 'buffAllies', atk: 0, hp: 2 }], 'R', "grand soleil rond au sourire malicieux qui éclaire tout un clan de lézards en train de se dorer."),
  s('mue', 'Mue', 'Shedding', 3, 'ally', [{ t: 'healTarget', n: 5 }], '', "lézard qui sort de sa propre peau comme d'un manteau trop serré, tout neuf et brillant, la vieille peau reste debout."),

  // ===== COÛT 4 =====
  c('croco_chasseur', 'Crocodile chasseur', 'Hunter Croc', 4, 5, 5, 'B', { tags: ['saurien', 'croco'] }, "crocodile bipède à gilet de peaux qui sort d'un étang, un poisson encore coincé entre ses dents."),
  c('gardien_carapace', 'Gardien de la carapace', 'Shell Guardian', 4, 3, 7, 'B', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "tortue-guerrière massive à carapace ornée de peintures de guerre, qui arrête tout seul une charge en croisant les bras."),
  c('cracheur_venin', 'Cracheur de venin', 'Venom Spitter', 4, 3, 5, 'B', { tags: ['saurien', 'cracheur'], kw: ['venin'] }, "lézard au gosier gonflé qui crache un jet de venin jaune sur un orc qui fait la grimace."),
  c('chaman_marais', 'Chaman du marais', 'Swamp Shaman', 4, 3, 5, 'L', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'poisonAllEnemies' }] }, "chaman qui secoue un bâton sur lequel pendent des crânes de poisson, de la fumée verte se répand dans le camp ennemi."),
  c('basilic', 'Basilic des roseaux', 'Reed Basilisk', 4, 4, 5, 'L', { tags: ['saurien'], kw: ['venin'] }, "lézard à crête de coq qui regarde fixement un adversaire, ses yeux jaunes brillent."),
  c('dormeur_colosse', 'Colosse assoupi', 'Dozing Colossus', 4, 9, 9, 'R', { tags: ['saurien'], sleeps: 'night' }, "géant écailleux affalé sur un tas de feuilles, trois oiseaux sur son crâne, il rêve de mouches géantes."),
  c('serpent_geant', 'Serpent géant', 'Giant Snake', 4, 4, 6, '', { tags: ['saurien', 'bete'], kw: ['venin'] }, "énorme serpent qui sort d'une mare, un lézard petit en équilibre sur sa tête qui lui indique la direction."),
  c('cameleon_maitre', 'Caméléon maître', 'Master Chameleon', 4, 4, 5, 'L', { tags: ['saurien'], kw: ['raid'], scaling: [atk(1, { c: 'back' })] }, "caméléon dans des couleurs impossibles qui disparaît dans le décor, seule sa langue est visible, l'air sûr de lui."),
  c('lezard_bouclier', 'Lézard au grand bouclier', 'Big Shield Lizard', 4, 2, 7, 'R', { tags: ['saurien', 'tortue'], kw: ['rempart', 'armure'] }, "lézard qui se cache derrière un énorme bouclier en carapace, on ne voit que ses yeux et sa langue."),
  c('salamandre_royale', 'Salamandre royale', 'Royal Salamander', 4, 3, 5, 'L', { tags: ['saurien'], grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }, "salamandre à couronne de fleurs et cape en pétales qui se pavane au soleil, les yeux mi-clos."),
  c('mere_croco', 'Mère croco', 'Croc Mother', 4, 3, 6, '', { tags: ['saurien', 'croco'], onPlay: [{ t: 'summon', id: sid('crocodileau'), n: 1 }] }, "grosse crocodile avec bébé sur le dos qui mord déjà son oreille, elle soupire."),
  c('rodeur_nuit', 'Rôdeur des brumes', 'Mist Prowler', 4, 4, 4, '', { tags: ['saurien'], scaling: [atk(2, { c: 'night' })] }, "lézard à cape noire qui se glisse dans la brume lunaire, deux yeux jaunes qui flottent."),
  c('apothicaire_maitre', 'Apothicaire en chef', 'Chief Apothecary', 4, 3, 5, 'R', { tags: ['saurien'], onPlay: [{ t: 'healHeart', n: 4 }, { t: 'poisonEnemy' }] }, "grand lézard à lunettes cerclées qui fait boire une fiole à un blessé et lance l'autre à l'ennemi."),
  c('chef_guerre', 'Chef de guerre saurien', 'Saurian Warchief', 4, 4, 5, '', { tags: ['saurien'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }, "chef lézard à coiffe d'os et peintures rouges, qui rugit la langue pendante, les troupes derrière lui."),
  c('geant_lent', 'Géant lent', 'Slow Giant', 4, 8, 9, 'R', { tags: ['saurien'], sleeps: 'night' }, "énorme lézard qui s'étire, bâille, tombe de sommeil au milieu de la phrase."),
  c('lance_poisons', 'Lance-poisons', 'Poison Thrower', 4, 3, 4, '', { tags: ['saurien', 'cracheur'], onPlay: [{ t: 'poisonEnemy' }] }, "lézard qui lance des fioles de venin avec un bras énorme, les lèvres serrées par l'effort."),
  c('grenouille_reine', 'Grenouille reine', 'Frog Queen', 4, 3, 5, 'R', { tags: ['saurien', 'grenouille'], onPlay: [{ t: 'summon', id: sid('grenouille'), n: 2 }] }, "grosse grenouille couronnée assise sur un trône de nénuphars, ses petits sautent autour d'elle."),
  c('lezard_tempete', 'Lézard de la tempête', 'Storm Lizard', 4, 4, 4, '', { tags: ['saurien'], kw: ['raid'], scaling: [atk(1, { c: 'day' })] }, "lézard qui charge sous l'orage une lance au bout enflammé, ses cheveux se dressent sur sa crête."),
  c('vieux_sage', 'Vieux sage saurien', 'Old Saurian Sage', 4, 2, 6, '', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }, { t: 'healHeart', n: 2 }] }, "vieux lézard à longue barbe verte et bâton de pluie, qui dort à moitié en donnant des conseils."),
  c('trappeur', 'Trappeur du marais', 'Swamp Trapper', 4, 3, 5, 'R', { tags: ['saurien'], onPlay: [{ t: 'hitEnemy', n: 2 }] }, "lézard qui tend des collets dans la vase, un orc coincé par la jambe dans un filet qui lui tire la langue."),
  c('nuee_moustiques', 'Roi des moustiques', 'Mosquito King', 4, 2, 5, '', { tags: ['bete'], onPlay: [{ t: 'poisonAllEnemies' }] }, "lézard coiffé d'un nuage de moustiques qui piquent toute l'armée ennemie, qui se gratte furieusement."),
  s('marais_toxique', 'Marais toxique', 'Toxic Marsh', 4, 'none', [{ t: 'poisonAllEnemies' }], 'R', "marais qui bouillonne de bulles vertes sous le camp ennemi, des grenouilles font la ola."),
  s('crocs_vengeurs', 'Crocs vengeurs', 'Avenging Fangs', 4, 'enemy', [{ t: 'hitTarget', n: 4 }, { t: 'poisonTarget' }], '', "crocodile qui surgit de la vase pour mordre de tout son poids, une dent s'enfonce dans un bouclier."),
  s('guerison_soleil', 'Guérison solaire', 'Sun Healing', 4, 'none', [{ t: 'buffAllies', atk: 0, hp: 2 }, { t: 'healHeart', n: 3 }], '', "chaman qui lève les bras sous un rayon doré, toute la troupe des lézards est soignée, un têtard applaudit."),
  s('mue_royale', 'Mue royale', 'Royal Shedding', 4, 'ally', [{ t: 'healTarget', n: 4 }, { t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 0 }], 'R', "lézard qui abandonne sa vieille peau terne pour une écaille dorée de roi, qui scintille."),
  s('brume_epaisse', 'Brume épaisse', 'Thick Mist', 4, 'enemy', [{ t: 'sleepTarget' }], 'R', "brume tiède qui enveloppe un chevalier qui bâille, un lézard coiffé de pyjama chante une berceuse."),

  // ===== COÛT 5 =====
  c('croco_geant', 'Crocodile géant', 'Giant Crocodile', 5, 6, 6, 'B', { tags: ['saurien', 'croco'] }, "crocodile géant bipède à lance de bois et collier de crânes de poisson, la gueule fendue en un sourire énorme."),
  c('tortue_guerriere', 'Tortue guerrière', 'Turtle Warrior', 5, 3, 9, 'B', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "tortue en armure de rondins qui cogne du pied pour faire trembler le sol, un lézard cavalier sur sa carapace."),
  c('cracheur_royal', 'Cracheur royal', 'Royal Spitter', 5, 4, 6, 'R', { tags: ['saurien', 'cracheur'], kw: ['venin'] }, "lézard à plumes et collier d'or qui crache avec élégance un jet de venin sur un orc, un petit doigt en l'air."),
  c('grand_chaman', 'Grand chaman', 'Great Shaman', 5, 4, 6, 'L', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'poisonAllEnemies' }, { t: 'healHeart', n: 2 }] }, "chaman coiffé d'un masque de grenouille dorée qui lève les bras au ciel, des spirales vertes tournent autour de lui."),
  c('hydre_marais', 'Hydre du marais', 'Marsh Hydra', 5, 5, 7, 'L', { tags: ['saurien', 'bete'], kw: ['venin'], scaling: [atk(1, { c: 'enemies' })] }, "hydre à trois têtes qui se disputent un poisson, une quatrième regarde le spectateur."),
  c('gardien_nid', 'Gardien du nid', 'Nest Guardian', 5, 4, 8, 'L', { tags: ['saurien', 'croco'], kw: ['rempart'], onPlay: [{ t: 'summon', id: sid('oeuf'), n: 1 }] }, "croco en armure de plumes qui couve trois œufs sans quitter l'ennemi des yeux, une mine féroce."),
  c('basilic_vert', 'Basilic vert', 'Green Basilisk', 5, 5, 6, '', { tags: ['saurien'], kw: ['venin'], grow: [grow('atk', 1, 'day')] }, "basilic émeraude à crête dentelée qui fixe un chevalier pétrifié sur place, un peu embarrassé."),
  c('geant_marecage', 'Géant du marécage', 'Marsh Giant', 5, 11, 10, 'R', { tags: ['saurien'], sleeps: 'night' }, "lézard grand comme une maison, enfoncé dans la vase jusqu'aux genoux, qui ronfle des bulles."),
  c('lezard_aube', "Lézard de l'aube", 'Dawn Lizard', 5, 4, 6, '', { tags: ['saurien'], scaling: [atk(2, { c: 'day' }), hp(1, { c: 'day' })] }, "lézard aux écailles dorées qui lève sa lance au premier rayon, la peau qui scintille."),
  c('serpent_cracheur', 'Serpent cracheur', 'Spitting Snake', 5, 4, 5, '', { tags: ['saurien', 'bete', 'cracheur'], kw: ['venin'], onPlay: [{ t: 'hitEnemy', n: 2 }] }, "serpent à capuchon qui crache un jet de venin et se met à loucher de plaisir."),
  c('croco_ancien', 'Croco ancien', 'Elder Croc', 5, 5, 7, 'R', { tags: ['saurien', 'croco'], grow: [grow('hp', 1, 'day')] }, "vieux croco à barbe d'algues et cannes de roseaux, couvert de mousse, un crapaud perché sur son museau."),
  c('maitre_poisons', 'Maître des poisons', 'Poison Master', 5, 3, 6, '', { tags: ['saurien'], onPlay: [{ t: 'poisonAllEnemies' }], kw: ['armure'] }, "alchimiste lézard au tablier plein de taches, qui mélange cinq fioles fumantes en tirant la langue."),
  c('capitaine_marais', 'Capitaine des marais', 'Marsh Captain', 5, 4, 6, 'R', { tags: ['saurien'], kw: ['raid'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }, "lézard à plume de paon dans la crête qui charge sur un crocodile en brandissant un fanion de joncs."),
  c('sentinelle_nenuphar', 'Sentinelle du lac', 'Lake Sentinel', 5, 3, 8, '', { tags: ['saurien'], kw: ['armure'], scaling: [hp(2, { c: 'day' })] }, "grand lézard planté sur un nénuphar géant, armure d'écailles, qui scrute l'eau, une libellule sur sa lance."),
  c('mamie_croco', 'Mamie croco', 'Granny Croc', 5, 4, 7, 'R', { tags: ['saurien', 'croco'], onPlay: [{ t: 'healHeart', n: 3 }, { t: 'summon', id: sid('crocodileau'), n: 1 }] }, "vieille croco en châle et lunettes qui tricote une écharpe à son petit-fils et qui crie sur tous les autres."),
  c('lezard_foudre', 'Lézard foudroyant', 'Thunder Lizard', 5, 6, 5, '', { tags: ['saurien'], kw: ['raid'] }, "lézard qui charge sous l'orage, une crête dressée d'éclairs, un oiseau tout cuit sur la tête."),
  c('dormeur_ancien', 'Ancien endormi', 'Slumbering Elder', 5, 12, 10, 'R', { tags: ['saurien'], sleeps: 'night' }, "énorme lézard moussu à bonnet de nuit en feuilles, un ronflement fait trembler tous les roseaux."),
  s('tempete_poison', 'Tempête de poison', 'Poison Storm', 5, 'none', [{ t: 'poisonAllEnemies' }, { t: 'hitAllEnemies', n: 1 }], 'R', "nuage vert sorti d'une marmite géante qui s'abat sur l'armée ennemie, tous éternuent."),
  s('rugissement', 'Rugissement du marais', 'Marsh Roar', 5, 'none', [{ t: 'buffAllies', atk: 2, hp: 1 }], 'R', "lézard qui pousse un cri qui fait trembler les nénuphars, ses camarades se gonflent de fierté."),
  s('grand_soleil', 'Grand soleil', 'Great Sun', 5, 'none', [{ t: 'buffAllies', atk: 1, hp: 2 }, { t: 'healHeart', n: 2 }], '', "soleil de plomb sur le marais, tous les lézards lèvent la tête, ravis, la langue à moitié dehors."),
  s('morsure_geante', 'Morsure géante', 'Giant Bite', 5, 'enemy', [{ t: 'hitTarget', n: 6 }], 'R', "gueule de crocodile qui ferme son piège sur un chevalier qui semble étonné, son heaume dans les dents."),

  // ===== COÛT 6 =====
  c('croco_roi', 'Crocodile-roi', 'King Croc', 6, 7, 7, 'B', { tags: ['saurien', 'croco'], kw: ['venin'] }, "crocodile en couronne de plumes qui rugit depuis un trône d'os, un petit serviteur lézard lui évente les écailles."),
  c('tortue_monument', 'Tortue-monument', 'Monument Turtle', 6, 4, 11, 'B', { tags: ['saurien', 'tortue'], kw: ['rempart'] }, "énorme tortue plantée de roseaux et de pierres levées qui avance dans la brume, des lézards pique-niquent dessus."),
  c('chamane_ancien', 'Chamane ancestral', 'Ancestral Shaman', 6, 5, 7, 'L', { tags: ['saurien', 'chaman'], onPlay: [{ t: 'poisonAllEnemies' }, { t: 'buffAllies', atk: 0, hp: 1 }] }, "vieux chaman à barbe de mousse porté sur un trône de racines qui lève les yeux au ciel."),
  c('dormeur_titan', 'Titan endormi', 'Sleeping Titan', 6, 13, 12, 'R', { tags: ['saurien'], sleeps: 'night' }, "gigantesque lézard étendu dans le marais, des villages de grenouilles sur son dos, un nuage de mouches autour."),
  c('hydre_venimeuse', 'Hydre venimeuse', 'Venomous Hydra', 6, 6, 8, 'L', { tags: ['saurien', 'bete'], kw: ['venin'], onPlay: [{ t: 'poisonEnemy' }] }, "hydre à cinq têtes dont une porte un petit chapeau, qui se partage un énorme poisson."),
  c('roi_marecage', 'Le Roi du Marécage', 'The Swamp King', 6, 6, 8, 'L', { tags: ['saurien', 'croco'], kw: ['venin'], grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }, "roi crocodile debout de face, couronne d'os et de plumes, grand manteau de nénuphars, lance dorée plantée devant lui, regard fier, langue qui dépasse un peu."),
  c('grande_tortue', 'Anaya, la Grande Tortue', 'Anaya, the Great Turtle', 6, 4, 10, 'L', { tags: ['saurien', 'tortue'], kw: ['rempart', 'armure'], onPlay: [{ t: 'healHeart', n: 3 }] }, "tortue gigantesque dans la moitié haute de l'image, une montagne de carapace couverte de forêts, de villages de lézards et de cascades, qui se lève lentement de la brume, des lézards ravis agitent des drapeaux, ciel doré au loin."),
  c('chamane_soleil', 'Kuxa, Chamane du Soleil', 'Kuxa, Sun Shaman', 6, 5, 7, 'L', { tags: ['saurien', 'chaman'], grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')], onPlay: [{ t: 'healHeart', n: 2 }, { t: 'buffAllies', atk: 1, hp: 1 }] }, "chamane lézard debout de face, masque de soleil doré, bâton orné de plumes tenu à deux mains, regard calme, un halo doré derrière la tête."),
  c('basilic_dore', 'Le Basilic doré', 'The Golden Basilisk', 6, 6, 7, 'L', { tags: ['saurien'], kw: ['venin', 'armure'], onPlay: [{ t: 'poisonAllEnemies' }] }, "basilic aux écailles d'or debout de face, crête enflammée de reflets, regard hypnotique, queue enroulée devant, expression majestueuse."),
  c('caiman_ancestral', 'Le Caïman ancestral', 'The Ancestral Caiman', 6, 9, 10, 'L', { tags: ['saurien', 'croco'], sleeps: 'night', grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }, "caïman colossal dans la moitié haute de l'image, émergeant d'un marais brumeux, la gueule ouverte sur des rangées de dents, sur son dos poussent des arbres et des nénuphars géants ; en bas des lézards minuscules lui font des offrandes de poissons."),
  c('hydre_brume', "L'Hydre de brume", 'The Mist Hydra', 6, 6, 9, 'L', { tags: ['saurien', 'bete'], kw: ['venin'], onPlay: [{ t: 'poisonAllEnemies' }, { t: 'hitAllEnemies', n: 1 }] }, "hydre géante dans la moitié haute, sept têtes crachant des jets de brume verte sur une armée ennemie qui détale, trois têtes qui se disputent un poisson ; en bas un lézard petit mange une glace."),
  c('reine_mue', 'Ixara, Reine de la Mue', 'Ixara, Queen of the Molt', 6, 5, 8, 'L', { tags: ['saurien'], kw: ['armure'], onPlay: [{ t: 'healHeart', n: 3 }, { t: 'buffAllies', atk: 1, hp: 1 }] }, "reine lézard dans la moitié haute de l'image, qui sort majestueusement de sa vieille peau terne, nouvelle peau d'or étincelante, couronne de fleurs ; autour d'elle des lézards à genoux qui l'applaudissent, des pétales qui volent."),
  s('eveil_marais', 'Éveil du marais', 'Marsh Awakening', 6, 'none', [{ t: 'buffAllies', atk: 2, hp: 2 }, { t: 'healHeart', n: 3 }], 'L', "tout le marais qui s'éveille d'un coup, lézards, tortues et crocodiles bondissent ensemble en poussant le même cri, la brume se dissipe."),
  s('fleau_venin', 'Fléau du venin', 'Venom Scourge', 6, 'none', [{ t: 'poisonAllEnemies' }, { t: 'hitAllEnemies', n: 2 }], 'R', "énorme grenouille toxique qui gonfle ses joues et recrache un brouillard vert sur l'armée ennemie entière."),
];

export const HEROES_SAURIENS: Hero[] = [
  { id: 'sa_sssak', faction: 'sauriens', name: L('Sssak', 'Sssak'), title: L('Chasseur de venin', 'Venom Hunter'),
    power: { name: L('Morsure', 'Bite'), text: L('Empoisonne une créature ennemie (−1 PV par tour, 3 tours)', 'Poison an enemy creature (−1 HP per turn, 3 turns)'), cost: 3, target: 'enemy', effects: [{ t: 'poisonTarget' }], fx: 'curse' } },
  { id: 'sa_vieille_ecaille', faction: 'sauriens', name: L('Vieille Écaille', 'Old Scale'), title: L('Gardienne du marais', 'Warden of the Marsh'),
    power: { name: L('Bain de soleil', 'Sunbath'), text: L('+0/+2 à un allié', '+0/+2 to an ally'), cost: 2, target: 'ally', effects: [{ t: 'buffTarget', atk: 0, hp: 2 }], fx: 'bless' } },
  { id: 'sa_ixa', faction: 'sauriens', name: L('Ixa', 'Ixa'), title: L('Chamane de la mue', 'Molt Shaman'),
    power: { name: L('Mue', 'Molt'), text: L('Soigne 3 PV à un allié et lui donne Armure', 'Heal an ally for 3 HP and give it Armor'), cost: 4, target: 'ally', effects: [{ t: 'healTarget', n: 3 }, { t: 'armorTarget' }], fx: 'bless' } },
];
void sid;
