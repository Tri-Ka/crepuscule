// Clins d'œil pop culture sur 50 cartes Nains existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le monde des forges et des mines, jamais copiés trait pour trait.
// Rappel : aucun nain féminin (tous barbus).
import type { Reference } from './references.ts';

export const REF_NAINS: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    na_roi_montagne: {
        art: 'Le Roi sous la Montagne : roi nain à la barbe noire, debout sur un océan de pièces d’or dans une salle immense, qui serre une pierre blanche lumineuse, le regard fiévreux.',
    },
    na_gardien_porte: {
        art: 'Gardien de la porte : porte de pierre gravée de runes argentées qui brillent au clair de lune, au bord d’un lac noir ; un nain barbu cherche le mot de passe en se grattant la tête.',
    },
    na_s_mithril: {
        art: 'Cotte de mithril : vieux nain qui offre une petite cotte de mailles argentée et légère comme une plume à un tout petit voyageur ébahi.',
    },
    na_s_eboulement: {
        art: 'Éboulement : nain maladroit qui fait tomber un seau dans un puits, le bruit résonne dans toute la mine, des tambours répondent dans les profondeurs.',
    },
    na_tueur_trolls: {
        art: 'Tueur de trolls : nain qui fait durer la dispute avec trois trolls jusqu’au lever du soleil, les trolls se changent en pierre en pleine phrase.',
    },
    na_s_chant_forge: {
        art: 'Chant de la forge : nains barbus assis autour du feu dans une maison ronde, qui chantent d’une voix grave en fumant la pipe, l’air nostalgique.',
    },
    na_sanglier: {
        art: 'Sanglier cuirassé : roi nain roux à la tête dure chevauchant un énorme sanglier de guerre, qui donne des coups de tête aux ennemis.',
    },
    na_barde: {
        art: 'Barde nain : nains qui lancent des assiettes de main en main en chantant dans une petite cuisine, sans en casser une seule.',
    },
    na_tonnelier: {
        art: 'Tonnelier : nains barbus enfermés dans des tonneaux qui dévalent une rivière tumultueuse, seules leurs têtes dépassent.',
    },
    na_s_livre: {
        art: 'Le Livre des Rancunes : grimoire déchiré ouvert sur un tombeau dans une salle de mine, la dernière page dit « ils arrivent », des tambours au loin.',
    },
    na_ancetre_pierre: {
        art: 'Ancêtre de pierre : deux immenses statues de rois nains taillées dans la falaise, une main levée, de part et d’autre d’un fleuve où passe une petite barque.',
    },
    na_s_coffre: {
        art: 'Coffre du clan : coffre de fer qui s’ouvre sur une montagne d’or, un énorme œil de dragon s’ouvre au milieu des pièces.',
    },

    // ----- Game of Thrones -----
    na_banquier: {
        art: 'Banquier du clan : banquier nain en noir, sec et poli, derrière un bureau de fer massif, qui rappelle à un roi que la banque de fer aura son dû.',
    },
    na_baliste: {
        art: 'Baliste naine : immense baliste de fer en forme de scorpion sur un rempart, un nain vise un dragon dans le ciel.',
    },
    na_hargrim: {
        art: 'Hargrim, Gardien des Rancunes : vieux nain légendaire qui récite chaque soir, à genoux près de son lit, la liste des noms de ceux qui lui ont fait du tort.',
    },
    na_usurier: {
        art: 'Usurier sans cœur : nain maigre à la barbiche pointue qui sourit devant une grande échelle dans une salle du trône : le chaos est une échelle.',
    },
    na_s_vengeance: {
        art: 'Vengeance du clan : rangée de nains barbus furieux en fourrures, une bannière au loup blanc derrière eux : le Nord se souvient.',
    },
    na_garde_roi: {
        art: 'Garde du roi : nains en armure blanche et longue cape blanche, alignés devant un trône de pierre, bouclier au poing.',
    },
    na_brunwald: {
        art: 'Brunwald le Rancunier : guerrier nain massif à la moitié du visage brûlée, casque en forme de tête de chien, qui recule devant une torche en grognant.',
    },
    na_gardien_carre: {
        art: 'Gardien du dernier carré : nains en capes noires au sommet d’un immense mur de glace, qui guettent la forêt blanche en dessous.',
    },
    na_veteran_carre: {
        art: 'Vétéran du dernier carré : vieux nain borgne aux cheveux roux qui siffle et s’enfonce seul dans une nuée d’ennemis aux yeux bleus pour sauver les autres.',
    },

    // ----- Marvel -----
    na_ragnhild: {
        art: 'Ragnard Barbe-d’Or : guerrier nain blond en armure argentée et cape rouge qui fait tournoyer un marteau court, des éclairs tout autour.',
    },
    na_runiste_tonnerre: {
        art: 'Runiste du tonnerre : nain aux cheveux dressés d’électricité, debout sur un toit, qui appelle la foudre avec une hache de guerre à bec.',
    },
    na_scaphandre_guerre: {
        art: 'Scaphandre de guerre : nain dans une armure de métal rouge et or qui fait un bond prodigieux au-dessus d’un rempart, porté par des runes de lumière dorée gravées sous ses bottes (aucune tuyère, aucune flamme de réacteur), une rune lumineuse au milieu du plastron.',
    },
    na_colosse_vapeur: {
        art: 'Colosse à vapeur : armure de fer géante pilotée par un nain, qui retient à bras-le-corps un géant vert enragé au milieu d’une ville.',
    },
    na_inventeuse: {
        art: 'Inventeur farfelu : nain à la barbe brune courte, épaisse et bien taillée qui couvre tout le menton et les joues, lunettes de forge en cuivre, qui assemble une armure dans une grotte avec trois bouts de ferraille.',
    },
    na_grand_automate: {
        art: 'Grand automate : géant mécanique en bronze aux yeux rouges, qui se dresse devant une armée de petits automates identiques, l’air menaçant.',
    },
    na_vengeur: {
        art: 'Vengeur barbu : six nains héros très différents, tous des hommes à longue barbe fournie (aucune femme), en cercle, dos à dos, qui se mettent en garde ensemble face à une invasion.',
    },
    na_tueuse_geants: {
        art: 'Tueur de géants : nain à crête orange qui rétrécit jusqu’à la taille d’une fourmi, puis grandit d’un coup jusqu’à la taille d’un géant.',
    },
    na_horloger: {
        art: 'Horloger distrait : vieil horloger nain qui fait tourner une pierre verte dans un médaillon, la pomme dans sa main redevient fleur.',
    },
    na_golem_cuivre: {
        art: 'Golem de cuivre : golem de cuivre au visage rouge et lisse, une pierre jaune brillante sur le front, qui flotte et traverse un mur.',
    },

    // ----- Star Wars -----
    na_gyrocoptere: {
        art: 'Gyrocoptère : gyrocoptère nain rond et cabossé en forme de soucoupe, rafistolé de partout, deux nains en panne tapent dessus pour le faire repartir.',
    },
    na_s_escadrille: {
        art: 'Escadrille de gyros : petits gyrocoptères qui foncent en file dans une gorge de pierre étroite, des balistes tirent depuis les créneaux de chaque côté.',
    },
    na_aeronef: {
        art: 'L’Aéronef du clan : immense dirigeable nain triangulaire gris qui passe au-dessus de la tête, interminable, il cache tout le ciel.',
    },
    na_grand_canon: {
        art: 'Le Grand Canon : forteresse de pierre ronde comme une lune, d’où un canon géant crache un trait de feu vert magique.',
    },
    na_taupe: {
        art: 'Taupe mécanique : énorme chariot-forteresse de bois et de fer à grosses roues qui traverse le désert, de petits ferrailleurs encapuchonnés aux yeux brillants en sortent.',
    },
    na_pilote_essai: {
        art: 'Pilote d’essai : jeune nain casqué debout dans un char léger tiré par deux béliers lancés au galop, qui file dans un canyon en frôlant les rochers.',
    },
    na_dynamiteur: {
        art: 'Dynamiteur : nain masqué qui brandit une petite bombe ronde dont la mèche grésille, tous les clients d’une taverne de crapules lèvent les mains.',
    },
    na_forteresse: {
        art: 'La Forteresse ambulante : golem-forteresse de pierre sur quatre pattes immenses qui avance dans la neige, des nains l’entourent d’un câble.',
    },
    na_archiviste: {
        art: 'Archiviste des rancunes : nain à lunettes dans une bibliothèque infinie, qui affirme qu’une rancune absente du registre n’existe pas.',
    },
    na_garde_fer: {
        art: 'Garde de fer : rangée de gardes nains en armure blanche à casque arrondi, qui tirent tous ensemble à l’arbalète, aucun carreau ne touche.',
    },

    // ----- Pirates des Caraïbes -----
    na_goute_tonneau: {
        art: 'Goûte-tonneau : petit nain au nez tout rouge qui renverse un tonneau vide et demande d’un air outré pourquoi il n’y a plus de rhum.',
    },
    na_ermite: {
        art: 'Ermite des cimes : vieux nain hirsute échoué sur un îlot de sable avec un seul palmier, qui danse et chante autour d’un feu avec une bouteille.',
    },
    na_s_carte_tresor: {
        art: 'Carte au trésor : nain émerveillé qui déroule une carte où les dessins bougent, deux autres nains la tirent chacun de leur côté.',
    },
    na_collecteur: {
        art: 'Collecteur de dettes : nain maigre à barbe de poulpe qui joue de l’orgue au fond d’une épave et demande aux noyés s’ils craignent la mort.',
    },
    na_pinte: {
        art: 'Père Pinte, l’aubergiste : aubergiste nain dans une taverne de port bondée de pirates, en pleine bagarre générale, qui continue de servir.',
    },
    na_orpailleuse: {
        art: 'Orpailleur : nain coiffé d’un simple casque de fer à nasal (aucune lampe frontale, aucune lunette), une lanterne à bougie posée sur un rocher, qui ramasse une pièce d’or aztèque au bord d’un ruisseau, au clair de lune sa main devient squelette.',
    },
    na_s_futaille: {
        art: 'Futaille de réserve : nain qui sort une vieille futaille d’un trou caché sous le plancher d’une île déserte, avec un sourire immense.',
    },
    na_canon_double: {
        art: 'Double canon : vieux galion nain dont les sabords s’ouvrent tous à la fois, des dizaines de canons sortent, des nains les allument.',
    },
    na_s_wagonnet: {
        art: 'Wagonnet fou : nains qui dévalent une pente dans une roue de moulin géante en se battant à l’épée, la roue roule toute seule.',
    },
};
