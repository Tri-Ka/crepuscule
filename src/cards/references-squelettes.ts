// Clins d'œil pop culture sur 50 cartes Squelettes existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le monde des cimetières, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_SQUELETTES: Record<string, Reference> = {
    // ----- Pirates des Caraïbes -----
    sq_s_os_a_ronger: {
        art: 'Os à ronger : prisonniers squelettes derrière les barreaux qui sifflent et tendent un os vers un chien qui tient le trousseau de clés dans sa gueule.',
    },
    sq_operette: {
        art: 'Le Fantôme de l’Opérette : squelette masqué qui joue d’un grand orgue au fond d’une épave engloutie, les tuyaux crachent des bulles.',
    },
    sq_midas: {
        art: 'Midas, les Os d’or : roi squelette couvert de pièces d’or aztèques, au clair de lune, qui se plaint de ne plus pouvoir goûter une seule pomme.',
    },
    sq_s_ci_git: {
        art: 'Ci-gît : pierre tombale gravée d’une tête de mort et de deux sabres, avec l’épitaphe « les morts ne racontent pas d’histoires ».',
    },
    sq_guerrier: {
        art: 'Guerrier squelette : équipage de pirates squelettes qui se battent au sabre sur le pont sous la lune, une moitié encore en chair là où l’ombre tombe.',
    },
    sq_s_cercueil: {
        art: 'Cercueil piégé : un squelette pagaye en mer dans un cercueil retourné en guise de barque, avec une rame faite d’une jambe.',
    },
    sq_pissenlits: {
        art: 'Mange-pissenlits par la racine : squelette enterré jusqu’au cou dans le sable d’une plage, un crabe sur la tête, il fait la conversation au crabe.',
    },
    sq_s_faire_part: {
        art: 'Faire-part de décès : une main ennemie s’ouvre et découvre une tache noire qui vient d’apparaître au creux de sa paume, horreur.',
    },

    // ----- Seigneur des Anneaux -----
    sq_liche: {
        art: 'Mortifer, la Liche : liche couronnée de fer au visage invisible, masse levée, face à une guerrière casquée qui ôte son heaume en criant qu’elle n’est pas un homme.',
    },
    sq_s_armee: {
        art: 'Armée des morts : une marée verte de spectres qui déferle sur un champ de bataille et engloutit les rangs ennemis comme une vague.',
    },
    sq_araignee_crypte: {
        art: 'Araignée de crypte : araignée gigantesque dans un tunnel tapissé de toiles, face à un tout petit squelette qui brandit une fiole lumineuse.',
    },
    sq_chevalier_noir: {
        art: 'Chevalier noir : cavalier encapuchonné de noir sur un cheval noir, arrêté au bord d’une rivière, qui tend son épée ; l’eau se soulève en chevaux d’écume.',
    },
    sq_cavalerie: {
        art: 'Cavalerie des morts : neuf cavaliers en robes noires sur des chevaux noirs qui galopent en file sur une route de campagne, la nuit.',
    },
    sq_corbeau: {
        art: 'Corbeau du charnier : nuée de corbeaux décharnés qui passe en rase-mottes au-dessus de voyageurs cachés sous des buissons.',
    },
    sq_necromant: {
        art: 'Le Nécromant éternel : silhouette de feu et d’ombre en forme d’œil au sommet d’une forteresse en ruine, entourée de spectres agenouillés.',
    },
    sq_feu_fatuel: {
        art: 'Feu fatuel : petites flammes vertes au-dessus d’un marais noir, un squelette les suit comme hypnotisé, un autre le retient par la manche.',
    },
    sq_archiliche: {
        art: 'Archiliche : liche géante en armure noire hérissée, un anneau d’or brillant au doigt, qui balaie des rangs entiers de soldats d’un coup de masse.',
    },
    sq_gardien_portes: {
        art: 'Gardien des portes : colosse squelette qui pousse les battants d’une immense porte noire entre deux montagnes volcaniques.',
    },
    sq_oracle: {
        art: 'Oracle des ombres : squelette encapuchonné qui pose la main sur une pierre noire et ronde, un œil de feu apparaît à l’intérieur et le fixe.',
    },

    // ----- Game of Thrones -----
    sq_spectre_glace: {
        art: 'Spectre de glace : marcheur blanc élancé aux yeux bleus brillants et à l’armure de glace, une fine épée de cristal à la main, dans le blizzard.',
    },
    sq_chevalier_tombe: {
        art: 'Chevalier tombé : chevalier borgne mille fois ressuscité qui fait courir sa main sur sa lame, l’épée s’embrase d’un coup.',
    },
    sq_pretre_mort: {
        art: 'Prêtre des morts : prêtre ivre en robe rouge délavée qui murmure une prière au-dessus d’un mort, le mort ouvre les yeux.',
    },
    sq_loup_fantome: {
        art: 'Loup fantôme : immense loup tout blanc aux yeux rouges, silencieux, qui sort de la brume d’une forêt enneigée.',
    },
    sq_golem_chair: {
        art: 'Golem de chair : colosse ramené à la vie dans une armure blanche, au heaume fermé, qui ne dit jamais un mot, aux côtés d’une reine.',
    },
    sq_ogre_mort: {
        art: 'Ogre mort-vivant : géant mort aux yeux bleus brillants, qui arrache une porte de château à mains nues dans la neige.',
    },
    sq_dragon_os: {
        art: 'Dragon d’os : dragon mort aux yeux bleus qui crache un feu bleu sur un immense mur de glace, le mur s’effondre.',
    },
    sq_s_nuit_eternelle: {
        art: 'Nuit éternelle : une longue nuit tombe sur un château ; des rangs de défenseurs voient les torches s’éteindre une à une dans le noir.',
    },
    sq_faucheur: {
        art: 'Faucheur : faucheur sans visage dans une salle sombre aux murs couverts de visages, qui tend un visage neuf à une jeune apprentie.',
    },
    sq_meme: {
        art: 'Mémé fantôme : vieille nourrice fantôme qui tricote près du feu en racontant aux petits squelettes l’histoire des marcheurs blancs, ils tremblent.',
    },

    // ----- Marvel -----
    sq_ossiane: {
        art: 'Ossiane, Fossoyeuse : déesse de la mort en noir et vert, une immense couronne de bois de cerf sur la tête, qui fait jaillir des lames de ses mains.',
    },
    sq_cauchemare: {
        art: 'Cauchemare, jument de minuit : cavalier au crâne en flammes sur une jument squelette en feu, des chaînes autour des épaules, qui fonce sur une route.',
    },
    sq_abomination: {
        art: 'Abomination : mort-vivant gigantesque à la peau écailleuse vert-gris et aux oreilles pointues, muscles énormes, qui rugit dans les ruines d’une ville.',
    },
    sq_crane: {
        art: 'Crâne hurleur : énorme crâne rouge sang posé au sol, sur un petit drapeau noir, qui hurle des ordres d’une voix grinçante.',
    },
    sq_liche_mineure: {
        art: 'Liche mineure : liche au masque de fer riveté et à la cape verte, sur un trône de pierre, qui contemple son royaume d’un air méprisant.',
    },
    sq_morbius: {
        art: 'Morbius, marionnettiste des âmes : savant vampire pâle et maigre en robe noire d’alchimiste, qui manipule des âmes au bout de fils lumineux dans sa tour pleine de fioles.',
    },
    sq_liche_bibliophile: {
        art: 'Liche bibliophile : liche bibliothécaire sévère, chauve et sans humour, qui garde des grimoires enchaînés et toise un lecteur en retard.',
    },
    sq_banshee: {
        art: 'Banshee : fantôme aux cheveux blancs dont le cri fait onde de choc, des soldats ennemis sont projetés en arrière, casques arrachés.',
    },

    // ----- Star Wars -----
    sq_chevalier_mort: {
        art: 'Chevalier de la mort : squelette en armure noire, cape et casque lisse à masque, souffle rauque, qui tend la main vers un ennemi qui suffoque.',
    },
    sq_esprit_ancien: {
        art: 'Esprit des anciens rois : trois vieux spectres bleutés et paisibles qui apparaissent côte à côte au bord d’un feu de camp, et sourient.',
    },
    sq_liche_pantoufles: {
        art: 'Liche en pantoufles : très vieille liche toute petite en robe de chambre qui tape sur la tête d’un golem avec sa canne en ricanant.',
    },
    sq_kit: {
        art: 'Squelette en kit : squelette doré à moitié monté sur un établi, sa tête parle sans arrêt pendant qu’un enfant assemble les pièces.',
    },
    sq_chef_orchestre: {
        art: 'Chef d’orchestre macabre : petit orchestre de squelettes à grosses têtes qui joue un air entraînant dans une taverne enfumée pleine de créatures.',
    },
    sq_archer_bigleux: {
        art: 'Archer bigleux : rang d’archers squelettes en armure blanche qui tirent tous ensemble, aucune flèche ne touche la cible pourtant immobile.',
    },
    sq_chevaucheur: {
        art: 'Chevaucheur de chauve-souris : zombie casqué sur une chauve-souris géante qui file en rase-mottes entre des arbres géants, poursuivi par un autre.',
    },
    sq_acolyte: {
        art: 'Acolyte de l’ombre : squelette encapuchonné de noir qui allume une lame rouge et vibrante dans l’obscurité.',
    },
    sq_roi_squelette: {
        art: 'Le Roi squelette : roi squelette ventru affalé sur un trône d’os, qui rit lourdement, une petite créature ricanante à ses pieds.',
    },
    sq_ver_sepultures: {
        art: 'Ver des sépultures : ver géant dont la gueule ronde est en fait la grotte où trois squelettes se sont abrités ; ils comprennent trop tard.',
    },
    sq_apprenti: {
        art: 'Apprenti nécromant : jeune apprenti squelette à la petite tresse derrière l’oreille, plein de colère, que son maître regarde d’un air inquiet.',
    },
    sq_s_messe_noire: {
        art: 'Messe noire : vieux prêtre squelette encapuchonné sur un trône au sommet d’une tour, qui ricane en lançant des éclairs violets sur un jeune chevalier.',
    },
    sq_porte_banniere: {
        art: 'Porte-bannière mort : squelette qui brandit une bannière grise frappée d’un loup, dans la neige, devant les murs d’un château du nord.',
    },
};
