// Clins d'œil pop culture sur 50 cartes Humains existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le royaume du jeu, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_HUMAINS: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    h_roi: {
        art: 'Le Roi : vieux roi rondouillard qui se redresse d’un coup sur son trône de bois, libéré d’un sort, les yeux qui s’éclaircissent, sa couronne retrouve son éclat.',
    },
    h_s_charge_lances: {
        art: 'Charge des lances : à l’aube, une ligne de cavaliers aux casques à crinière dévale une colline, lances baissées, le soleil se lève derrière eux.',
    },
    h_sonneur_cor: {
        art: 'Sonneur de cor : soldat blond et robuste qui souffle dans un grand cor fendu en deux au milieu d’une forêt, plusieurs flèches plantées dans son bouclier.',
    },
    h_archimage: {
        art: 'Archimage : vieux mage tout de blanc vêtu, barbe blanche, bâton levé d’où jaillit une lumière aveuglante qui fait reculer des ombres.',
    },
    h_s_herse: {
        art: 'Herse tombante : la herse d’une forteresse dans un gouffre de pierre s’abat sous la pluie, pendant qu’un énorme bélier ennemi frappe la porte.',
    },
    h_defenseur_hautemure: {
        art: 'Le Défenseur de Hautemure : vieux soldat et jeune garçon côte à côte sur une haute muraille sous la pluie battante, la nuit, face à une marée de torches ennemies.',
    },
    h_s_levee: {
        art: 'Levée en masse : on distribue des épées trop grandes et des casques trop larges à des garçons et des vieillards dans une forteresse de montagne.',
    },
    h_cartographe: {
        art: 'Cartographe : vieux cartographe en gilet qui écrit ses mémoires au coin du feu dans une maison ronde, une carte de ses voyages épinglée au mur.',
    },
    h_griffon_royal: {
        art: 'Le Griffon royal : des griffons géants surgissent des nuages au-dessus d’un champ de bataille désespéré, un soldat épuisé lève les yeux et sourit.',
    },
    h_s_banquet: {
        art: 'Banquet royal : grande fête sous une tente avec un gâteau immense ; le vieil hôte qui fait son discours disparaît dans un éclair, les invités restent bouche bée.',
    },
    h_guetteur_lanterne: {
        art: 'Guetteur à la lanterne : petit guetteur qui escalade un grand bûcher au sommet d’une montagne et l’allume, au loin les feux répondent de sommet en sommet.',
    },
    h_ecuyer: {
        art: 'Écuyer : tout petit écuyer au casque trop grand, caché sous la cape d’un grand cavalier, qui part en douce à la guerre avec lui.',
    },
    h_page: {
        art: 'Page du roi : jeune page en livrée noire et argent qui chante d’une voix triste pour un vieux seigneur qui dévore son repas sans le regarder.',
    },
    h_belier: {
        art: 'Équipe du bélier : soldats qui poussent un bélier gigantesque à tête de loup en fer noir, couvert de flammes, vers une grande porte blanche.',
    },
    h_s_conseil_guerre: {
        art: 'Conseil de guerre : conseil en plein air où un humain, un elfe, un nain et un petit homme se disputent autour d’un minuscule anneau posé sur un socle de pierre.',
    },

    // ----- Game of Thrones -----
    h_reine: {
        art: 'La Reine : reine blonde et glaciale qui fait tourner une coupe de vin entre ses doigts, sourire méprisant, un lion d’or brodé sur sa robe rouge.',
    },
    h_bourreau: {
        art: 'Bourreau du roi : seigneur austère en fourrure grise qui manie lui-même une immense épée sombre, parce que celui qui prononce la sentence doit frapper.',
    },
    h_connetable: {
        art: 'Le Connétable : vieux connétable fatigué qui épingle à son col une broche d’or en forme de main, une pile de doléances sur son bureau.',
    },
    h_chevalier_lion: {
        art: 'Chevalier du Lion : chevalier blond en armure d’or, très beau et arrogant, qui remplace sa main droite perdue par une main d’or.',
    },
    h_s_tocsin: {
        art: 'Tocsin : religieuse austère qui agite une cloche en criant « honte ! » devant une foule qui se moque d’une noble humiliée.',
    },
    h_garde_corps: {
        art: 'Garde du corps : garde balafré d’un côté du visage, au heaume en forme de tête de chien, qui protège une jeune fille en grognant.',
    },
    h_s_serment: {
        art: 'Serment de chevalerie : jeunes recrues en capes noires agenouillées dans la neige devant un arbre blanc aux feuilles rouges, prononçant leur serment.',
    },
    h_eveque: {
        art: 'Évêque bâtisseur : vieil homme pieds nus en robe de bure toute simple, sourire doux et inquiétant, entouré de fidèles armés de bâtons.',
    },
    h_roi_eudes: {
        art: 'Roi Eudes le Juste : gros roi barbu et jovial qui brandit un énorme marteau de guerre en racontant ses anciennes batailles, une coupe de vin dans l’autre main.',
    },
    h_iseult: {
        art: 'Dame Iseult, Gardienne des marches : toute petite fille noble, regard d’acier, qui sermonne une assemblée de grands seigneurs barbus silencieux.',
    },
    h_ours_danseur: {
        art: 'Ours danseur : gros ours brun qui danse dans une fosse avec une jeune dame en robe à la main, des soldats chantent une chanson à boire autour.',
    },

    // ----- Marvel -----
    h_champion: {
        art: 'Champion de l’aube : champion en armure bleue frappée d’une étoile blanche, qui lance un bouclier rond rouge et blanc qui ricoche sur trois ennemis.',
    },
    h_archere_creneaux: {
        art: 'Archère des créneaux : archère en violet qui décoche une flèche à pointe spéciale, la flèche se change en filet au-dessus des ennemis.',
    },
    h_mage_supreme: {
        art: 'Mage suprême : mage à cape rouge au col dressé qui flotte en tailleur, un œil doré au pendentif ouvert, des cercles de runes orange autour de ses mains.',
    },
    h_forgeron: {
        art: 'Forgeron : forgeron prisonnier dans une grotte qui assemble une armure de fer avec des morceaux de ferraille, un cercle lumineux sur sa poitrine.',
    },
    h_archange: {
        art: 'Archange : guerrier aux immenses ailes de métal bleu acier dont les plumes tranchantes partent en rafale comme des lames.',
    },
    h_valeria: {
        art: 'Valeria, Lame du soleil : guerrière aux poings qui brillent d’une énergie dorée, qui s’envole en traînée de lumière, cheveux en flammes.',
    },
    h_bateleur: {
        art: 'Bateleur de foire : bateleur en costume rouge et masque rouge à yeux blancs qui fait un clin d’œil directement au spectateur, deux sabres dans le dos.',
    },
    h_s_appel_aux_armes: {
        art: 'Appel aux armes : derrière un capitaine au bouclier rond, des cercles de lumière dorée s’ouvrent dans les airs et des héros de tout le royaume en sortent.',
    },
    h_abbesse: {
        art: 'L’Abbesse éternelle : abbesse au crâne rasé en robe jaune, sereine, qui ouvre d’un geste une porte vers des mondes étoilés devant un jeune moine ébahi.',
    },

    // ----- Star Wars -----
    h_moine: {
        art: 'Moine guerrier : moine en robe brune à capuche qui dévie une volée de flèches en faisant tourner son bâton, les yeux bandés.',
    },
    h_chasseuse_primes: {
        art: 'Chasseuse de primes : chasseuse dans une armure d’acier poli et un casque fermé à visière en T, un tout petit enfant vert aux grandes oreilles dans un berceau qui flotte à côté.',
    },
    h_bleu: {
        art: 'Bleu de la caserne : rangée de recrues en armure blanche et casque blanc qui tirent à l’arbalète, toutes leurs flèches ratent une cible pourtant immobile.',
    },
    h_fou_roi: {
        art: 'Le Fou du roi : bouffon dégingandé aux longues oreilles pendantes qui trébuche sur sa propre langue en renversant le plateau du roi.',
    },
    h_passeuse_nuit: {
        art: 'La Passeuse de nuit : petite image lumineuse et bleutée d’une princesse aux macarons de cheveux qui sort d’une pierre et répète un appel au secours.',
    },
    h_grand_prevot: {
        art: 'Le Grand Prévôt : prévôt maigre et sec en uniforme gris, au visage anguleux, qui ordonne froidement de détruire une ville rebelle depuis son balcon.',
    },
    h_s_pilori: {
        art: 'Le Pilori : un contrebandier pris dans un bloc de pierre sombre, les mains levées, l’air surpris, exposé sur la place comme une statue.',
    },
    h_s_retraite: {
        art: 'Sonnez la retraite ! : amiral à tête ronde et gros yeux qui lève la main dans la salle de commandement et crie « c’est un piège ! ».',
    },
    h_garde_royal: {
        art: 'Garde royal : gardes immobiles en longues robes rouges et casques rouges lisses, une pique à la main, de chaque côté d’un trône sombre.',
    },
    h_grand_maitre: {
        art: 'Grand Maître de l’Ordre : conseil de vieux maîtres en robes assis en cercle dans une salle ronde aux grandes fenêtres, ils écoutent un jeune apprenti.',
    },

    // ----- Pirates des Caraïbes -----
    h_s_echafaudages: {
        art: 'Échafaudages : un pirate sur le point d’être pendu sur une estrade de bois, un jeune forgeron lance une épée au bon moment, la foule hurle.',
    },
    h_coupe_bourse: {
        art: 'Coupe-bourse : deux voleurs maigres et maladroits, l’un avec un œil de bois qui tombe sans cesse, qui se disputent une bourse volée.',
    },
    h_garde_pont: {
        art: 'Garde du pont : deux gardes en uniforme rouge sur un ponton qui se disputent pour savoir si une hirondelle peut porter une noix de coco, pendant qu’un pirate passe derrière eux.',
    },
    h_diplomate: {
        art: 'Diplomate : gouverneur en perruque poudrée immense qui s’évente, très inquiet, en voyant arriver au port un navire aux voiles noires.',
    },
    h_bretteur: {
        art: 'Bretteur fanfaron : deux bretteurs qui se battent dans une forge, en équilibre sur une roue de charrette qui tourne, épée contre épée.',
    },
};
