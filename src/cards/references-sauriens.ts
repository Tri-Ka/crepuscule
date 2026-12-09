// Clins d'œil pop culture sur 50 cartes Sauriens existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration et, rarement, nouveau nom. Transposés dans le monde du marais, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_SAURIENS: Record<string, Reference> = {
    // ----- Pirates des Caraïbes -----
    sa_caiman_passeur: {
        art: 'Caïman passeur : caïman qui fait traverser une barque de lanternes sur une eau noire et immobile, chargée d’âmes pâles de marins noyés, regard solennel.',
    },
    sa_leviathan_marees: {
        art: 'Le Léviathan : monstre marin écailleux dont les tentacules jaillissent de l’eau et s’enroulent autour d’un trois-mâts ennemi qui se brise en deux.',
    },
    sa_tortue_ilot: {
        art: 'Tortue-îlot : tortue gigantesque qui dort, des pirates ennemis ont amarré leur navire et allumé un feu de camp sur sa carapace, son œil s’ouvre.',
    },
    sa_cameleon_farceur: {
        art: 'Caméléon farceur : caméléon aux dreadlocks pleines de perles, tricorne de travers et yeux soulignés de noir, qui titube en levant un doigt pour parlementer.',
    },
    sa_s_ecailles_dorees: {
        art: 'Écailles dorées : coffre de pierre rempli de pièces d’or aztèques ; sous la lune, les mains des lézards qui les touchent deviennent squelettes.',
    },
    sa_coeur_tzalok: {
        art: 'Le Cœur de Tzalok : cœur de pierre verte qui bat encore dans un coffre gravé de glyphes, posé sur un autel, une lueur à chaque battement.',
    },
    sa_capitaine_marais: {
        art: 'Capitaine des marais : capitaine lézard au grand chapeau à plume sur un radeau de rondins, un singe sur l’épaule, il croque une pomme verte avec un sourire mauvais.',
    },
    sa_zazou: {
        art: 'Zazou, le Caméléon fantôme : caméléon à moitié transparent qui traverse un rayon de lune, sa moitié éclairée n’est plus qu’un squelette ricanant.',
    },
    sa_s_eau_cenote: {
        art: 'Eau sacrée du cénote : deux calices d’argent posés au bord d’une source sacrée dans une grotte, l’eau remonte d’elle-même vers l’un d’eux en brillant.',
    },

    // ----- Seigneur des Anneaux -----
    sa_sorcier_gris: {
        art: 'Sorcier gris : vieux lézard en longue robe grise et chapeau pointu, bâton noueux à la main, il souffle un rond de fumée de pipe en forme de petit navire.',
    },
    sa_ombok: {
        art: 'Ombok, le Dieu-Crocodile : dieu crocodile titanesque à crinière de flammes et fouet de feu qui surgit d’un abîme, face à un tout petit chaman qui lui barre un pont étroit.',
    },
    sa_sage_lezard_temple: {
        art: 'Sage lézard du temple : sage lézard en robe blanche au sommet d’une tour noire, penché sur une sphère de cristal où tourne une lueur rouge inquiétante.',
    },
    sa_s_oracle_etoiles: {
        art: 'Oracle des étoiles du marais : chamane qui verse de l’eau dans une vasque de pierre la nuit ; dans le reflet apparaissent des visions d’un marais en flammes.',
    },
    sa_pisteur: {
        art: 'Pisteur saurien : pisteur lézard au manteau de rôdeur usé, l’oreille collée au sol, il montre du doigt des traces de pas qui s’éloignent.',
    },
    sa_gromph: {
        art: 'Gromph, le Crapaud-Montagne : crapaud colossal surpris par le lever du soleil qui se change en pierre, trois petits lézards rusés éclatent de rire derrière un rocher.',
    },
    sa_nageur_silencieux: {
        art: 'Nageur silencieux : lézard maigre et pâle aux yeux énormes, accroupi sur un rocher au milieu d’un lac souterrain, qui croque un poisson cru en marmonnant.',
    },
    sa_chef_guerre: {
        art: 'Chef de guerre saurien : chef lézard monté sur un raptor, qui galope le long d’une ligne de guerriers à l’aube en frappant leurs lances de la sienne, ils hurlent.',
    },
    sa_tortue_monument: {
        art: 'Tortue-monument : deux statues de tortues géantes taillées dans la falaise, une patte levée, qui gardent l’entrée d’un fleuve ; une pirogue minuscule passe entre elles.',
    },
    sa_tzalmeq_glyphes: {
        art: 'Tzalmeq, Gardien des glyphes : gardien lézard devant une grande porte de pierre dont les glyphes s’allument au clair de lune, il se gratte la tête devant l’énigme gravée.',
    },
    sa_lezard_aube: {
        art: 'Lézard de l’aube : lézard tout de blanc vêtu, monté sur un raptor blanc cabré au sommet d’une crête, au premier rayon de l’aube, une armée derrière lui.',
    },
    sa_bouldo: {
        art: 'Bouldo, l’Ermite des tourbières : vieil ermite lézard au chapeau de paille, un nid d’oiseau dans les cheveux et une fiente sur la joue, sur un traîneau tiré par des grenouilles.',
    },
    sa_rodeur_nuit: {
        art: 'Rôdeur des brumes : silhouette encapuchonnée de noir montée sur un raptor sombre, qui renifle l’air dans la brume, aucun visage sous la capuche.',
    },

    // ----- Star Wars -----
    sa_sage_nenuphars: {
        art: 'Sage aux nénuphars : tout petit vieux lézard vert et ridé aux grandes oreilles, les yeux fermés, qui soulève par la pensée une pirogue engloutie hors du marais.',
    },
    sa_lezard_foudre: {
        art: 'Lézard foudroyant : vieux lézard ridé en robe noire à capuche qui projette des éclairs violets du bout de ses griffes, en ricanant.',
    },
    sa_cameleon_assassin: {
        art: 'Caméléon assassin : caméléon chasseur de primes dans une armure verte cabossée, casque à fente étroite en forme de T, une corde à grappin à la ceinture.',
    },
    sa_dresseur_crocos: {
        art: 'Dresseur de crocos : dresseur lézard massif et torse nu, en larmes, qui serre contre lui la tête de son énorme crocodile.',
    },
    sa_varan_dunes: {
        art: 'Varan des dunes : varan qui regarde l’horizon du haut d’une dune, deux soleils se couchent dans le désert, sa cape flotte au vent.',
    },
    sa_crocodile_eaux_noires: {
        art: 'Crocodile des eaux noires : dans une fosse d’ordures inondée, seul un œil sur une tige émerge, des lézards ennemis paniquent pendant que les murs se resserrent.',
    },
    sa_tisseuse_brume: {
        art: 'Tisseuse de brume : chamane encapuchonnée qui passe la main devant un garde ennemi, une brume dans les yeux du garde, il répète docilement ce qu’elle dit.',
    },
    sa_geant_lent: {
        art: 'Géant lent : immense lézard à quatre pattes raides qui avance lentement dans la neige, des soldats sauriens dans une nacelle sur son dos.',
    },
    sa_alligator_videur: {
        art: 'Alligator videur : alligator derrière le comptoir d’un bar étrange plein de créatures, qui pointe la porte à un client ennemi : « on ne sert pas ton espèce ici ».',
    },
    sa_crapaud_geant: {
        art: 'Crapaud géant : crapaud énorme affalé comme un parrain sur des coussins, un narguilé à la main, qui gonfle et gonfle, prêt à éclater de colère.',
    },

    // ----- Marvel -----
    sa_sorcier_marais: {
        art: 'Sorcier du marais : sorcier lézard à cape rouge et col haut, qui fait tourner devant lui des cercles magiques orange et lumineux.',
    },
    sa_basilic_vert: {
        art: 'Basilic vert : basilic vert gigantesque et musclé, fou de rage, qui écrase un rocher entre ses poings, des lambeaux de tunique violette autour de la taille.',
    },
    sa_cameleon_maitre: {
        art: 'Caméléon maître : caméléon bleu à moitié transformé en chevalier ennemi, la transformation remonte de ses pieds, un garde ennemi se frotte les yeux.',
    },
    sa_grenouille_tonnerre: {
        art: 'Grenouille-tonnerre : petite grenouille en cape rouge et casque ailé qui lève un minuscule marteau de pierre, un éclair tombe sur elle.',
    },
    sa_guerrier_ecailles: {
        art: 'Guerrier aux écailles : guerrier lézard en armure d’écailles noires, griffes d’argent, qui croise les bras sur la poitrine en salut.',
    },
    sa_iguane_crete_fer: {
        art: 'Iguane à crête de fer : iguane bourru aux favoris en broussaille, trois longues griffes de métal sorties de chaque poing, brin d’herbe au bec.',
    },
    sa_salamandre_royale: {
        art: 'Salamandre royale : salamandre qui s’embrase entièrement en flammes et s’envole en traînant une queue de feu, bras tendus en avant.',
    },
    sa_hydre_marais: {
        art: 'Hydre du marais : un guerrier ennemi vient de trancher une tête de l’hydre, deux nouvelles têtes poussent déjà à la place, elles ricanent.',
    },
    sa_lezard_cuirasse: {
        art: 'Lézard cuirassé : lézard dans une armure rivetée rouge et or, une rune bleue lumineuse sur la poitrine, les paumes levées qui brillent.',
    },
    sa_varan_lutteur: {
        art: 'Varan lutteur : varan énorme à la peau de rocher orange, en simple pagne bleu, qui fait craquer ses jointures en souriant avant la bagarre.',
    },

    // ----- Game of Thrones -----
    sa_ssyrak: {
        art: 'Ssyrak, Croc-de-Venin : saurien élancé aux écailles noires et vertes qui fait tournoyer une lance à la pointe empoisonnée, sourire de défi.',
    },
    sa_lezard_frileux: {
        art: 'Lézard frileux : lézard emmitouflé dans un manteau de fourrure qui grelotte, de la neige sur le museau, l’air grave : l’hiver arrive.',
    },
    sa_vigie_brume: {
        art: 'Vigie de la brume : lézard en cape noire qui monte la garde au sommet d’un immense mur de glace, une lanterne à la main, scrutant le blizzard.',
    },
    sa_dormeur_ancien: {
        art: 'Ancien endormi : vieux saurien couvert de givre qui se réveille dans une grotte gelée, ses yeux s’allument d’un bleu glacial.',
    },
    sa_roi_marecage: {
        art: 'Le Roi du Marécage : roi crocodile hissé sur les boucliers de ses guerriers qui l’acclament en criant son nom, épée levée.',
    },
    sa_mamie_croco: {
        art: 'Mamie croco : vieille dame crocodile en robe de dentelle qui sirote son thé dans un jardin de roses, sourire rusé, une fiole dans l’autre main.',
    },
    sa_chamane_soleil: {
        art: 'Kuxa, Chamane du Soleil : chamane en longue robe rouge, un rubis brillant au cou, qui fixe des visions dans les flammes d’un grand feu.',
    },
    sa_garde_marais: {
        fr: 'Garde de la porte',
        en: 'Door Holder',
        art: 'Garde de la porte : grand lézard doux et costaud qui retient de tout son dos une porte de bambou contre une horde de mains ennemies, en criant un seul mot.',
    },
};
