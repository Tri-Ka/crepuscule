// Clins d'œil pop culture sur des cartes Pirates existantes (Pirates des Caraïbes, Seigneur des Anneaux, Star Wars,
// Marvel, Game of Thrones). Objectif : au moins une soixantaine de cartes sur 300 par peuple, en comptant celles de
// l'extension Grand Horizon. Chaque entrée donne la nouvelle illustration et, parfois, un nouveau nom (FR et EN) ;
// les règles de la carte ne changent pas. Ce sont des clins d'œil transposés dans le style du jeu, jamais des
// personnages copiés avec costume ou logo officiels.
import type { Reference } from './references.ts';

export const REF_PIRATES: Record<string, Reference> = {
    // ----- Pirates des Caraïbes -----
    pi_mousse_boussole: {
        art: 'Mousse à la boussole : mousse qui suit sa boussole ouverte, l’aiguille pointe obstinément vers un biscuit posé sur une caisse, il salive.',
    },
    pi_spectre_hollandais: {
        fr: 'Spectre à barbe de tentacules',
        en: 'Tentacle-Bearded Specter',
        art: 'Spectre à barbe de tentacules : capitaine spectral dont la barbe est faite de tentacules qui bougent, il joue d’un orgue dans une cabine engloutie, air tragique.',
    },
    pi_corsaire_maudit: {
        art: 'Corsaire maudit : corsaire qui passe un bras sous un rayon de lune, le bras devient squelette dans la lumière, il le regarde avec un sourire amer.',
    },
    pi_equipage_fantome: {
        art: 'Équipage fantôme : navire aux voiles noires déchirées qui fend la brume, l’équipage de spectres verts hurle à l’abordage depuis le bastingage.',
    },
    pi_coffre_mort: {
        art: 'Coffre du mort : coffre de fer ouvert sur une plage, un cœur qui bat encore palpite à l’intérieur, deux pirates reculent, horrifiés.',
    },
    pi_singe_chapardeur: {
        art: 'Singe chapardeur : petit singe en gilet rouge qui file avec un médaillon d’or, ses os apparaissent sous le clair de lune, il ricane.',
    },
    pi_grand_mere_kraken: {
        art: 'Grand-Mère Kraken : kraken colossal en bonnet de dentelle dont les tentacules s’enroulent autour d’un trois-mâts, l’équipage ennemi saute à l’eau.',
    },
    pi_barbe_poudre: {
        art: 'Capitaine Barbe-de-Poudre : capitaine à barbe noire immense où brûlent des mèches allumées qui fument, regard terrible, sabre levé.',
    },
    pi_bartholome: {
        art: 'Bartholomé Grand-Chapeau, terreur des mers : vieux capitaine à chapeau immense et plume d’autruche, il croque une pomme verte, un singe sur l’épaule, sourire carnassier.',
    },
    pi_rhumier: {
        art: 'Rhumier fou : pirate désespéré qui secoue un tonneau de rhum vide au-dessus de sa bouche ouverte, d’autres tonneaux vides renversés autour de lui.',
    },
    pi_equipage_complet_roi: {
        art: 'Capitaine de légende : capitaine aux dreadlocks et au regard charbonneux qui arrive au port debout en haut du mât de sa barque en train de couler, dignement.',
    },
    pi_sirene_mortelle: {
        art: 'Sirène des abysses : sirène pâle aux longs cheveux noirs et à la queue gris argenté, qui ouvre grand la bouche sur des crocs acérés bien visibles, sous l’eau sombre, un marin ennemi se débat.',
    },
    pi_galion_maudit: {
        art: 'Le Galion maudit : galion couvert de coquillages et d’algues qui crève la surface de la mer et surgit à l’air libre sous un ciel d’orage, la proue dressée vers le ciel ; l’eau de mer ruisselle le long de sa coque, du pont jusqu’aux vagues, et retombe en écume autour de la quille ; ses voiles déchirées sont seulement trempées et gouttent un peu, aucune cascade ne sort des voiles ni des sabords. La ligne de flottaison est bien visible : le navire est hors de l’eau, pas dessous.',
    },
    pi_crabe_ponton: {
        art: 'Crabe du ponton : une armée de petits crabes blancs qui portent un navire entier sur leur dos à travers une dune de sable.',
    },
    pi_mama_rhum: {
        art: 'Mama Rhum, reine de Tortuga : sorcière des marais aux dents noircies dans une cabane pleine de bocaux et de crabes, elle jette des pinces de crabe pour lire l’avenir.',
    },
    pi_s_tempete_s: {
        art: 'Tempête de mer : deux navires qui se canonnent en tournant au bord d’un gigantesque tourbillon, sous la pluie et les éclairs.',
    },
    pi_tortue_ile: {
        art: 'Tortue-île : pirate qui s’échappe d’une île déserte en attachant deux tortues de mer ensemble avec une corde en cheveux, très fier de lui.',
    },

    // ----- Seigneur des Anneaux -----
    pi_leviathan_brumes: {
        art: 'Le Léviathan des brumes : des tentacules immenses surgissent d’un lac noir et brumeux devant une porte de pierre, et agrippent une chaloupe.',
    },
    pi_noye_gouffre: {
        art: 'Noyé du gouffre : marais sombre où des visages pâles de marins noyés regardent sous la surface, à la lueur de feux follets, un pirate fasciné se penche.',
    },
    pi_capitaine_fantome: {
        art: 'Le Capitaine fantôme : capitaine spectral couronné à la tête d’une armée de marins morts luminescents verts qui débarquent d’un navire au pied d’une cité.',
    },
    pi_perroquet_geant: {
        art: 'Perroquet géant : perroquets géants qui piquent du ciel et emportent dans leurs serres des pirates épuisés au-dessus d’un volcan en éruption.',
    },
    pi_vigie_hune: {
        art: 'Vigie de la hune : vigie aux longs cheveux blonds qui descend en glissant sur un bouclier le long des cordages, en tirant une flèche en même temps.',
    },
    pi_garde_tresor: {
        fr: 'Gardien du précieux',
        en: 'Keeper of the Precious',
        art: 'Gardien du précieux : pirate maigre et pâle aux grands yeux, accroupi sur un rocher dans une grotte, qui caresse un doublon d’or en le serrant contre lui.',
    },
    pi_freres_armes: {
        art: 'Frères d’armes : neuf pirates très différents (un géant, un petit, un vieux à bâton, une sirène sur un tonneau à roulettes) marchent en file sur une crête au soleil couchant.',
    },
    pi_s_abordage_general: {
        art: 'Abordage général : à l’aube, une ligne de pirates se balance aux cordes en hurlant tous ensemble, soleil levant derrière eux, ennemis éblouis.',
    },
    pi_mere_corail: {
        art: 'Mère Corail, Sirène des naufrages : sirène majestueuse baignée de lumière blanche qui tend une fiole de lumière à un petit mousse émerveillé.',
    },

    // ----- Star Wars -----
    pi_contrebandier: {
        art: 'Contrebandier : contrebandier en gilet, une main sur son pistolet, appuyé contre un comptoir, à côté d’un immense second de bord poilu comme un ours qui grogne.',
    },
    pi_galion_contrebande: {
        fr: 'Le Faucon de contrebande',
        en: 'The Smuggler’s Falcon',
        art: 'Le Faucon de contrebande : navire rond et rapiécé de partout, coque bricolée, voiles de toile rapiécées gonflées par le vent, sans aucune cheminée, qui file plus vite que tous les autres dans un champ de récifs.',
    },
    pi_taverne_flottante: {
        art: 'Taverne flottante : taverne de bois à plusieurs étages bâtie sur un ponton qui fend la mer, sabords ouverts et canons sortis ; sur le ponton, une bagarre générale féroce contre des marins ennemis en uniforme : l’homme-poisson bleu cogne avec une chope, le crabe géant serre un ennemi dans ses pinces, le pirate barbu fracasse son luth sur un casque ; tabourets et chopes qui volent ; dans un coin, un petit orchestre de sauriens continue de jouer imperturbable ; visages combatifs et rageurs ; chaque personnage a exactement deux bras ; aucune bouée.',
    },
    pi_tenancier: {
        art: 'Tenancier de Tortuga : tenancier énorme et visqueux affalé sur des coussins, qui fume un narguilé, entouré de ses gardes, regard gourmand.',
    },
    pi_pirate_manchot: {
        art: 'Pirate manchot : pirate qui serre et desserre une main mécanique en laiton à la place de la sienne, en la regardant pensivement.',
    },
    pi_forban_masque: {
        art: 'Forban masqué : forban dans une armure de fer noir et luisant, heaume fermé à grille, longue cape, il respire bruyamment, un poing levé.',
    },
    pi_flibustier_double_sabre: {
        art: 'Flibustier au double sabre : flibustier au visage tatoué de rouge et de noir qui fait tournoyer un bâton armé d’une lame à chaque bout.',
    },
    pi_fend_maree: {
        art: 'Le Fend-Marée : immense navire de guerre gris en forme de triangle qui glisse au-dessus de la tête du spectateur et remplit tout le ciel.',
    },

    // ----- Marvel -----
    pi_sirene_reine: {
        art: 'Sirène des tempêtes : sirène aux longs cheveux blancs et aux yeux tout blancs qui flotte au-dessus des vagues, les éclairs tournoient autour d’elle.',
    },
    pi_canonnier_geant: {
        art: 'Canonnier géant : canonnier énorme, la peau verte de rage, qui arrache un canon de son affût et le brandit en hurlant.',
    },
    pi_capitaine_lettre_marque: {
        art: 'Capitaine à lettre de marque : capitaine droit comme un i, un grand bouclier rond peint d’une étoile au bras, uniforme bleu, rouge et blanc.',
    },
    pi_pirate_colosse: {
        fr: 'Colosse de bois flotté',
        en: 'Driftwood Colossus',
        art: 'Colosse de bois flotté : géant fait de bois flotté et d’algues, avec un petit sourire timide, qui fait pousser des branches pour protéger un mousse.',
    },
    pi_cogneur_pont: {
        fr: 'Cogneur au marteau-tonnerre',
        en: 'Thunder-Hammer Brawler',
        art: 'Cogneur au marteau-tonnerre : UN SEUL marteau dans l’image. Sur le pont, trois matelots en sueur s’arc-boutent ensemble sur le manche d’un marteau court posé au sol, sans réussir à le décoller d’un pouce ; à côté, un grand pirate blond et barbu, sûr de lui, tend la main ouverte et le marteau, crépitant d’éclairs, commence à s’envoler vers sa paume.',
    },
    pi_canonnier_borgne: {
        art: 'Canonnier borgne : canonnier chauve au bandeau sur l’œil, long manteau de cuir noir, bras croisés devant ses canons, regard grave.',
    },
    pi_abordeur: {
        art: 'Abordeur : abordeur suspendu la tête en bas à une corde entre deux mâts, masque rouge sur les yeux, il tend la main vers un ennemi surpris.',
    },
    pi_s_appel_equipage: {
        art: 'Appel de l’équipage : capitaine qui hurle en levant son sabre ; derrière lui, une sirène, un singe, un géant, un perroquet et un canonnier se mettent en ligne, prêts au combat.',
    },
    pi_perroquet_vengeur: {
        art: 'Perroquet vengeur : perroquet au regard héroïque qui tient un minuscule bouclier rond étoilé dans une patte, plumes au vent.',
    },
    pi_navigateur: {
        art: 'Navigateur : navigateur en long manteau rouge qui danse seul sur le pont, deux coquillages sur les oreilles en guise de casque, la carte des étoiles sous le bras.',
    },

    // ----- Game of Thrones -----
    pi_fiere_lame: {
        art: 'Fine lame : petite pirate au regard décidé qui tient une épée très fine et légère, elle récite tout bas une liste de noms.',
    },
    pi_s_pavillon_sang: {
        art: 'Pavillon de sang : banquet de noces dans la cabine du capitaine, les musiciens laissent tomber leurs violons et sortent des arbalètes, le marié recule.',
    },
    pi_flibustier_roi: {
        fr: 'Roi du trône de sabres',
        en: 'King of the Sabre Throne',
        art: 'Roi du trône de sabres : roi des flibustiers assis sur un trône hérissé de centaines de sabres fondus, l’air las et méfiant.',
    },
    pi_maitre_artificier: {
        art: 'Maître artificier : artificier aux yeux brillants, tricorne nu sans lunettes, qui caresse une jarre d’où suinte un feu vert, des dizaines de jarres semblables empilées derrière lui.',
    },
    pi_barbe_tressee: {
        art: 'Pirate à barbe tressée : guerrier pirate à la peau cuivrée, une très longue tresse ornée de clochettes, torse peint, il chevauche une tortue de mer.',
    },
    pi_pirate_royal: {
        art: 'Pirate de sang royal : jeune pirate aux cheveux d’argent presque blancs, petite couronne posée de travers, trois bébés lézards à collerette sur les épaules.',
    },
};
