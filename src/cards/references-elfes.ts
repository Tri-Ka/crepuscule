// Clins d'œil pop culture sur 50 cartes Elfes existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le monde de la forêt, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_ELFES: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    el_ancien: {
        art: 'Ancien des forêts : assemblée d’arbres géants qui discutent en cercle dans une clairière, si lentement qu’un petit écureuil s’est endormi entre eux.',
    },
    el_reine_elfe: {
        art: 'Ilyra, reine des elfes : reine elfe aux longs cheveux noirs qui passe autour du cou d’un rôdeur un pendentif blanc lumineux comme une étoile du soir.',
    },
    el_saule: {
        art: 'Saule pleureur : vieux saule au visage ridé qui a refermé ses racines sur deux petits voyageurs endormis à son pied, il ricane doucement.',
    },
    el_roi_cerf: {
        art: 'Le Roi Cerf : roi elfe blond et hautain, couronne de baies et de feuilles, monté sur un élan géant aux bois immenses, en tête de son armée.',
    },
    el_tireuse_elite: {
        art: 'Œil-de-faucon : archère elfe qui compte ses cibles sur ses doigts pendant qu’un nain barbu, à côté, compte les siennes en grognant.',
    },
    el_arbre_monde: {
        art: 'L’Arbre-Monde : arbre blanc mort au milieu d’une cour de pierre blanche, qui refleurit d’un coup sous les yeux d’un roi émerveillé.',
    },
    el_s_veillee: {
        art: 'Veillée des aïeux : elfes en longues robes qui chantent une complainte la nuit dans une forêt dorée, des lumières flottent au-dessus d’eux.',
    },
    el_s_pluie_fleches: {
        art: 'Pluie de flèches : rangée d’archers elfes en capes rouges sur une muraille de pierre sous la pluie, qui tirent tous ensemble au signal de leur capitaine.',
    },
    el_archimage_elfe: {
        art: 'Archimage elfe : seigneur elfe qui lève une vieille carte vers la lune, des lettres argentées invisibles jusque-là apparaissent sur le parchemin.',
    },
    el_s_lucioles: {
        art: 'Nuée de lucioles : cité elfe dans des arbres géants aux troncs argentés, des centaines de lanternes pâles brillent dans les branches la nuit.',
    },
    el_sentinelle: {
        art: 'Sentinelle des cimes : archers elfes qui surgissent des fougères et encerclent des voyageurs, flèches pointées ; l’un se plaint que le nain respire trop fort.',
    },
    el_liriel: {
        art: 'Liriel, Harpiste d’or : harpiste elfe à la proue d’un navire blanc en forme de cygne qui quitte le port vers l’ouest, au soleil couchant.',
    },
    el_orme: {
        art: 'Vénérable Orme, l’Aïeul : une forêt entière d’arbres sombres apparue en une nuit au pied d’une forteresse, des orcs s’y enfoncent et n’en ressortent pas.',
    },
    el_griffon_elfe: {
        art: 'Griffon des cimes : griffon géant qui cueille un vieux magicien au sommet d’une tour noire, au-dessus d’une vallée en feu.',
    },
    el_eldrion: {
        art: 'Eldrion, Arc des étoiles : archer elfe au sommet d’une tour qui abat d’une seule flèche une bête ailée sombre et son cavalier, dans un ciel d’orage.',
    },
    el_ours_brun: {
        art: 'Ours brun : grand ours brun dressé sur ses pattes au milieu d’une bataille, qui se change à moitié en homme barbu et colossal.',
    },

    // ----- Game of Thrones -----
    el_s_communion: {
        art: 'Communion des aïeux : arbre blanc aux feuilles rouges dont le tronc porte un visage sculpté qui pleure de la sève rouge, des elfes agenouillés devant.',
    },
    el_louve: {
        art: 'Louve argentée : louve immense à la tête d’une meute de centaines de loups, qui retrouve dans la forêt une petite elfe qu’elle a connue.',
    },
    el_dryade: {
        art: 'Dryade : tout petit esprit de la forêt à la peau d’écorce, qui façonne une pointe de flèche en pierre noire et brillante, accroupi sous un arbre blanc.',
    },
    el_s_memoire_racines: {
        art: 'Mémoire des racines : druidesse qui pose la main sur un arbre blanc ; ses yeux deviennent blancs, elle voit une scène du passé.',
    },
    el_ysandre: {
        art: 'Ysandre, l’Œil-du-Crépuscule : archère aux cheveux roux dans la neige, qui sourit en coin à un jeune garde en cape noire et lui dit qu’il ne sait rien.',
    },
    el_hibou_neiges: {
        art: 'Hibou des neiges : grand hibou blanc des neiges aux yeux jaunes ronds (un hibou, pas un aigle ni un corbeau) qui se pose sur la fenêtre d’une tour, une lettre à la patte : l’hiver est arrivé.',
    },
    el_chasseresse: {
        art: 'Chasseresse : chasseresse en peau de bête au-delà d’un mur de glace, lance à la main, des cheveux tressés pleins de givre.',
    },
    el_cerf_ancestral: {
        art: 'Cerf ancestral : cerf noir couronné de bois dorés sur une bannière jaune, qui se dresse et devient réel au milieu d’un tournoi.',
    },
    el_meute: {
        art: 'Cheffe de meute : jeune elfe aux yeux blancs en transe, deux loups géants à ses côtés voient et chassent pour elle dans la neige.',
    },
    el_astromancienne: {
        art: 'Astromancienne : mestre elfe en longue robe grise, une lourde chaîne de maillons de métaux différents autour du cou, qui règle un astrolabe géant.',
    },
    el_s_grele_fleches: {
        art: 'Grêle de flèches : un chevalier seul au milieu d’un champ, son bouclier levé, sous une nuée de flèches qui obscurcit le ciel.',
    },
    el_loup_argent: {
        art: 'Loup d’argent : loup tout blanc aux yeux rouges, silencieux, assis aux côtés d’un jeune garde en cape noire dans la neige.',
    },

    // ----- Marvel -----
    el_pousse: {
        art: 'Pousse de sylvain : tout petit arbre-bébé dans un pot qui danse en cachette dès qu’on a le dos tourné.',
    },
    el_ecureuil: {
        art: 'Écureuil lance-glands : elfe à grande queue d’écureuil et oreilles rondes, entourée d’une armée d’écureuils qui bombardent un géant de glands.',
    },
    el_enchanteresse: {
        art: 'Enchanteresse : enchanteresse en robe verte et diadème doré, qui envoie un baiser d’où sort une volute verte, un ennemi la regarde en extase.',
    },
    el_lame_lune: {
        art: 'Lame de lune : guerrière elfe à la peau bleue et aux avant-bras couverts de longs brassards d’argent ciselé, crâne lisse, qui fait tournoyer deux lames, air rancunier.',
    },
    el_glouton: {
        art: 'Glouton enragé : glouton hirsute aux favoris en broussaille qui fonce en sortant trois longues griffes de métal de chaque patte.',
    },
    el_archere_jumelle: {
        art: 'Archère jumelle : DEUX elfes seulement, un archer grisonnant et une jeune archère en violet, dos à dos, chacun tire UNE flèche enchantée vers son côté : celle du vieil archer prend feu, celle de la jeune archère se change en filet de lianes. Chacun a exactement deux bras et un seul arc (deux arcs en tout sur l’image) ; aucune ventouse.',
    },
    el_sylvain: {
        art: 'Sylvain : grand arbre vivant au visage doux qui ne sait dire que son propre nom, et fait pousser ses branches en dôme pour protéger ses amis.',
    },
    el_lame_vent: {
        art: 'Lame du vent : elfe aux cheveux argentés qui court si vite qu’il laisse une traînée floue, il a déjà mangé la pomme d’un ennemi qui ne l’a pas vu passer.',
    },
    el_phenix: {
        art: 'Phénix sylvestre : druidesse rousse entourée d’une immense aura de feu en forme d’oiseau, les yeux brûlants, au-dessus d’un lac.',
    },
    el_danseuse: {
        art: 'Danseuse de lames : espionne elfe rousse en tenue noire qui se bat avec deux bâtons de combat crépitants de magie, en plein saut acrobatique.',
    },

    // ----- Star Wars -----
    el_s_collet: {
        art: 'Collet : filet de cordes elfique qui se referme et hisse dans un arbre une troupe de voyageurs empêtrés, un petit être poilu applaudit en bas.',
    },
    el_s_battue: {
        art: 'Grande battue : petits elfes poilus qui frappent sur des casques ennemis comme sur des tambours, en dansant de joie dans un village perché.',
    },
    el_s_fosse_feuillue: {
        art: 'Fosse sous les feuilles : des troncs suspendus se décrochent et balancent contre une grosse machine de guerre à deux pattes, qui bascule.',
    },
    el_cavaliere_aigle: {
        art: 'Cavalière à l’aigle : poursuite à toute vitesse sur des aigles entre les troncs de séquoias géants, la cavalière elfe frôle un arbre.',
    },
    el_maitre_archer: {
        art: 'Maître archer : vieil archer elfe en robe brune qui pose la main sur l’épaule de son élève et lui dit de faire confiance à son instinct, pas à ses yeux.',
    },
    el_novice_lune: {
        art: 'Novice de la lune : jeune elfe qui fait léviter des pierres par la pensée en se tenant sur une main, un tout petit maître ridé perché sur son pied.',
    },
    el_frondeuse: {
        art: 'Frondeuse elfe : petite elfe poilue à capuche qui atteint d’un caillou de fronde le casque blanc d’un soldat, le casque résonne, bonk.',
    },
    el_archer_perche: {
        art: 'Archer perché : archer elfe sur une liane qui se balance au-dessus d’un précipice en tenant une princesse, avant de sauter.',
    },
    el_chasseur_ombre: {
        art: 'Chasseur d’ombre : elfe en robe sombre qui bondit d’une branche, une lame qui brille d’une lueur verte à la main.',
    },
    el_elun: {
        art: 'Elun, la Rêveuse : druidesse elfe qui médite en lévitation, les yeux fermés, des pierres et un vaisseau englouti flottent autour d’elle.',
    },

    // ----- Pirates des Caraïbes -----
    el_goupil: {
        art: 'Goupil le malin : renard roux aux dreadlocks et au bandeau rouge, yeux soulignés de noir, qui s’éloigne en titubant avec un poulet volé.',
    },
    el_gardienne_sources: {
        art: 'Gardienne des sources : druidesse au bord d’une source sacrée dans une grotte, deux calices d’argent à la main, l’eau remonte vers l’un d’eux.',
    },
};
