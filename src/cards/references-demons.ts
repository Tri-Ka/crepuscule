// Clins d'œil pop culture sur 50 cartes Démons existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans les abîmes, en heroic fantasy médiéval (aucun anachronisme), jamais copiés
// trait pour trait. Ces rhabillages remplacent aussi quelques tenues modernes d'origine (tee-shirt, costume, lunettes).
import type { Reference } from './references.ts';

export const REF_DEMONS: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    de_seigneur_abimes: {
        art: 'Le Seigneur des abîmes : seigneur démon en armure noire hérissée de pointes, une grande masse à la main, qui balaie d’un seul coup une rangée de soldats.',
    },
    de_s_portail: {
        art: 'Portail infernal : immense porte noire entre deux montagnes volcaniques, qui s’ouvre lentement en grinçant sur une armée de démons.',
    },
    de_chevaucheur_cauchemar: {
        art: 'Chevaucheur de cauchemar : cavalier encapuchonné de noir monté sur une bête ailée décharnée au long cou, qui hurle au-dessus d’une cité de pierre blanche.',
    },
    de_harpie: {
        art: 'Harpie : nuée de harpies noires qui passe en rase-mottes au-dessus d’une colline, des voyageurs se cachent sous les rochers.',
    },
    de_gargouille: {
        art: 'Gargouille : trois statues de gargouilles assises à l’entrée d’une tour, aux yeux qui s’allument d’un coup quand un petit voyageur veut passer.',
    },
    de_forgeron: {
        art: 'Forgeron des enfers : démon forgeron au cœur d’un volcan, qui martèle un petit anneau d’or sur une enclume, des lettres de feu apparaissent sur l’anneau.',
    },
    de_bete_gouffre: {
        art: 'Bête du gouffre : longs tentacules qui sortent d’un lac noir devant une porte de pierre et attrapent un voyageur par la cheville.',
    },
    de_s_eruption: {
        art: 'Éruption : volcan qui explose, une tour noire s’effondre au loin, un œil de feu s’éteint dans un dernier cri.',
    },
    de_portier: {
        art: 'Portier des enfers : héraut démon en armure noire dont le casque ne laisse voir qu’une immense bouche aux dents pourries, qui ricane devant la porte ; s’il tient une bannière, elle est noire et rouge, frappée d’une tête cornue (jamais de fleur de lys, emblème des Humains ennemis).',
    },
    de_sorcier_abysses: {
        art: 'Sorcier des abysses : sorcier démon à longue barbe blanche et robe blanche au sommet d’une tour noire, penché sur une pierre ronde où brille un œil de feu.',
    },

    // ----- Game of Thrones -----
    de_dragon_infernal: {
        art: 'Dragon infernal : dragon noir et rouge qui crache le feu sur une salle du trône, le trône de fer fond sous les flammes.',
    },
    de_juge: {
        art: 'Juge des enfers : démon juge en robe noire, sur une haute estrade, qui regarde deux champions s’affronter dans un procès par combat.',
    },
    de_bourreau: {
        art: 'Bourreau : démon bourreau muet, maigre et chauve, qui tient une très longue épée sur l’épaule, sans un mot, l’air sinistre.',
    },
    de_geolier: {
        art: 'Démon geôlier : geôlier démon devant une cellule taillée à flanc de falaise, sans mur du côté du vide ; le prisonnier se colle à la paroi.',
    },
    de_chasseur_ames: {
        art: 'Chasseur d’âmes : démon sans visage dans une salle sombre aux murs couverts de visages, qui en essaie un nouveau comme un masque.',
    },
    de_s_bannissement: {
        art: 'Portail de bannissement : une trappe ronde s’ouvre dans le sol d’une salle du trône, sur le ciel ; un ennemi glisse dans le vide.',
    },
    de_s_pluie_feu: {
        art: 'Pluie de feu : dragon qui fond sur un convoi de chariots chargés d’or, des soldats en cape rouge courent dans tous les sens.',
    },
    de_malva: {
        art: 'Malva, grande sorcière : vieille sorcière aux yeux jaunes dans une hutte enfumée, qui lit l’avenir dans une goutte de sang devant une jeune noble terrifiée.',
    },
    de_zagzag: {
        art: 'Zagzag, roi des diablotins : petit roi diablotin blond et capricieux sur un trône trop grand, qui reçoit une gifle retentissante de son oncle.',
    },
    de_forcene: {
        art: 'Forcené des abîmes : démon colossal en armure de plaques, au heaume carré, qui soulève un chevalier ennemi d’une seule main.',
    },

    // ----- Marvel -----
    de_farceur: {
        art: 'Diablotin farceur : diablotin au casque à longues cornes dorées et cape verte, qui se dédouble en illusions pour se moquer d’un guerrier perdu.',
    },
    de_baal: {
        art: 'Baal, dévoreur de mondes : titan démon à la peau violette et au menton strié, un gantelet d’or serti de six pierres de couleur, qui claque des doigts.',
    },
    de_hydre: {
        art: 'Hydre de magma : hydre de lave à qui un chevalier coupe une tête, deux têtes repoussent aussitôt à sa place, elles lèvent toutes les bras.',
    },
    de_pestilentiel: {
        art: 'Démon pestilentiel : démon de goudron noir et visqueux au sourire immense plein de crocs et à la langue interminable, qui enveloppe un chevalier.',
    },
    de_prince_brasier: {
        art: 'Prince du brasier : démon fait de feu pur qui s’envole en criant, son corps s’embrase d’un coup et laisse une traînée de flammes dans le ciel.',
    },
    de_colosse_lave: {
        art: 'Colosse de lave : géant tout en blocs de roche orange, très costaud et bougon, qui fait craquer ses jointures avant la bagarre.',
    },
    de_eventreur: {
        art: 'Éventreur : démon bavard en tenue rouge et noire, masque à grands yeux blancs, deux épées dans le dos, qui fait un clin d’œil au lecteur.',
    },
    de_sorciere_chaos: {
        art: 'Sorcière du chaos : sorcière démoniaque en robe rouge et diadème pointu, des volutes de magie rouge autour des mains, qui réécrit la réalité.',
    },
    de_cavaliere: {
        art: 'Cavalière de braise : guerrière démoniaque en armure noire et cape bleue, sur un cheval ailé de braise, qui charge en brandissant une épée longue.',
    },
    de_satanas: {
        art: 'Satanas, le Grand Seigneur : grand démon rouge en armure ornée et longue cape, une barbiche pointue, qui tend un parchemin à signer d’un air mielleux.',
    },

    // ----- Star Wars -----
    de_garde_infernal: {
        art: 'Garde infernal : gardes démons en longue robe rouge et heaume lisse rouge, pique à la main, alignés en silence de chaque côté d’un trône noir.',
    },
    de_gueule: {
        art: 'Gueule de l’enfer : immense bouche dentue au fond d’un trou dans le sable du désert, un tentacule en sort, au bord du trou, sur le sable, des démons poussent un prisonnier ligoté du bout de leurs piques (aucun ballon, aucune nacelle ni engin volant).',
    },
    de_brute: {
        art: 'Brute infernale : garde démon à tête de cochon, bedonnant, hache de guerre à la main, qui monte la garde en grognant devant une porte.',
    },
    de_belphegor: {
        art: 'Belphégor le Paresseux : énorme démon-limace affalé sur une estrade, qui ricane en fumant une longue pipe, un petit démon ricaneur à ses pieds.',
    },
    de_chauffard: {
        art: 'Diablotin chauffard : diablotin debout dans un petit char tiré par deux chevaux de feu, qui file à toute allure dans un canyon en frôlant les rochers.',
    },
    de_demon_fosses: {
        art: 'Démon des fosses : bête énorme aux crocs immenses dans une fosse sous une salle du trône, une herse se lève, un guerrier recule en brandissant un os.',
    },
    de_faucheur: {
        art: 'Faucheur infernal : démon masqué en robe noire qui allume une épée de feu rouge instable, avec deux petites gardes de flammes sur les côtés.',
    },
    de_archidemoniste: {
        art: 'Archidémoniste : démoniste masqué en armure noire sur une passerelle au-dessus du vide, qui tend la main à un jeune guerrier en lui révélant qu’il est son père.',
    },
    de_croupier: {
        art: 'Croupier infernal : petit orchestre de démons aux têtes rondes qui joue un air entraînant dans une taverne enfumée pleine de créatures louches.',
    },
    de_videur: {
        art: 'Videur infernal : démon baraqué en tablier de cuir au comptoir d’une taverne louche, qui grogne qu’ici on ne sert pas les petits automates.',
    },

    // ----- Pirates des Caraïbes -----
    de_tortue: {
        art: 'Tortue de magma : deux tortues de magma attachées ensemble par une corde de cheveux, un démon pirate debout dessus quitte un îlot de sable.',
    },
    de_leviathan: {
        art: 'Le Léviathan de lave : kraken de lave aux tentacules immenses qui enserre un galion et le brise en deux, des démons sautent à la mer.',
    },
    de_collecteur: {
        art: 'Collecteur d’âmes : capitaine démon à la barbe de tentacules qui joue de l’orgue, et demande à chaque marin noyé s’il craint la mort.',
    },
    de_gardienne: {
        art: 'Gardienne du seuil : sorcière démoniaque aux dents noires dans une hutte au fond du marais, remplie de bocaux, qui lance des pinces de crabe pour lire l’avenir.',
    },
    de_marchand_ames: {
        art: 'Marchand d’âmes : démon au tentacule de barbe sur le pont d’un navire fantôme, qui réclame cent âmes à un pirate qui marchande.',
    },
    de_tentatrice: {
        art: 'Tentatrice : sirène démoniaque aux yeux rouges qui chante sur un rocher la nuit, des marins penchés par-dessus bord tombent à l’eau.',
    },
    de_s_marche: {
        art: 'Marché conclu : poignée de main entre un pirate et un démon sous drapeau blanc, chacun cache un sabre dans son dos.',
    },
    de_damne: {
        art: 'Petit damné : petit démon gris à moitié fondu dans la coque d’un navire fantôme, couvert de coquillages et d’étoiles de mer.',
    },
    de_cuistot: {
        art: 'Cuistot des enfers : démon cuistot sur un vieux navire qui goûte sa soupe et ne sent plus aucun goût, il ajoute des piments, rien à faire.',
    },
    de_chapardeur: {
        art: 'Diablotin chapardeur : petit diablotin singe vêtu d’un gilet qui file en volant un médaillon d’or à tête de mort, poursuivi par des pirates.',
    },
};
