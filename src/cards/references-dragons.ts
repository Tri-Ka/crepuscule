// Clins d'œil pop culture sur 50 cartes Dragons existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le monde des antres et des kobolds, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_DRAGONS: Record<string, Reference> = {
    // ----- Game of Thrones -----
    dr_mere_des_dragons: {
        art: 'Mère des dragons : jeune femme aux cheveux d’argent qui sort indemne d’un bûcher au lever du jour, trois dragonnets accrochés à ses épaules et à son bras.',
    },
    dr_reine_dragons: {
        art: 'Reine des dragons : reine aux cheveux d’argent debout devant une immense dragonne noire, elle lève une main et murmure un seul mot, la dragonne ouvre la gueule.',
    },
    dr_s_apocalypse: {
        art: 'Apocalypse de flammes : un dragon noir survole une cité aux toits rouges qui s’embrase rue après rue, alors que les cloches sonnent la reddition.',
    },
    dr_dragon_noir_ancestral: {
        art: 'Dragon noir ancestral : crâne de dragon noir gigantesque dans une cave poussiéreuse, un petit kobold assis entre ses dents, une bougie à la main.',
    },
    dr_kobold_porte_banniere: {
        art: 'Kobold porte-bannière : kobold fier qui brandit une bannière noire frappée d’un dragon rouge à trois têtes, bien trop grande pour lui.',
    },
    dr_tricephale: {
        art: 'Tricéphale, le Dragon aux trois souffles : dragon rouge et noir à trois têtes qui crachent chacune un feu différent, posé comme un blason vivant.',
    },
    dr_kobold_roi_mine: {
        art: 'Roi de la mine : tout petit kobold roi, l’air très malin, une coupe de vin à la main, assis sur un trône trop grand ; il boit et il sait des choses.',
    },
    dr_s_blizzard: {
        art: 'Blizzard draconique : un blizzard s’abat sur un mur de glace ; dans la tempête, des milliers d’yeux bleus brillent, une armée de morts approche.',
    },
    dr_dragon_glaciers: {
        art: 'Dragon des glaciers : dragon mort aux yeux bleu glacé et aux écailles fendues, monté par un roi pâle couronné de glace, qui plane au-dessus d’une plaine enneigée.',
    },
    dr_gardienne_antre: {
        art: 'Gardienne de l’antre : dragonnière très grande en armure bleue, épée levée devant elle, qui prête un serment solennel à genoux devant une petite dragonne.',
    },
    dr_dragon_couvant: {
        art: 'Dragon couvant : trois œufs de dragon écailleux posés dans un brasier, l’un commence à se fendre et à fumer, un dragon veille, l’œil mi-clos.',
    },
    dr_dragonnier_veteran: {
        art: 'Dragonnier vétéran : dragonnier massif au visage brûlé d’un côté, grognon, qui recule devant le moindre souffle de son propre dragon.',
    },

    // ----- Seigneur des Anneaux -----
    dr_kobold_mineur: {
        art: 'Kobold mineur : kobolds mineurs qui creusent trop profond sous la montagne, une lueur de feu énorme apparaît sous leurs pioches, ils se figent.',
    },
    dr_zigouille: {
        art: 'Zigouille, prince des cambrioleurs : petit cambrioleur kobold qui glisse un anneau d’or à son doigt et devient presque invisible, seules ses empreintes restent dans la poussière.',
    },
    dr_s_carte_antre: {
        art: 'Carte de l’antre oublié : une vieille carte tenue au clair de lune, des lettres lumineuses invisibles jusque-là apparaissent près d’une porte secrète.',
    },
    dr_oeuf_dore: {
        art: 'Œuf doré : œuf d’or tiré d’un feu de cheminée avec des pinces, des lettres de feu apparaissent tout autour de sa coquille, un kobold le fixe, fasciné.',
    },
    dr_dragon_volcan: {
        art: 'Dragon du volcan : dragon perché au sommet d’un volcan en éruption ; tout en bas, deux minuscules silhouettes épuisées gravissent la pente.',
    },
    dr_dragon_brumes: {
        art: 'Dragon des brumes : dragon qui survole des montagnes noyées dans la brume au clair de lune ; en bas, des kobolds chantent tristement autour d’un feu.',
    },
    dr_wyverne_guerre: {
        art: 'Wyverne de guerre : wyverne décharnée aux ailes de cuir déchirées, montée par un cavalier en robe noire et couronne de fer, qui hurle au-dessus d’une cité de pierre blanche.',
    },
    dr_kobold_chef_guerre: {
        art: 'Kobold chef de guerre : chef kobold balafré qui se lèche les babines en regardant ses prisonniers, ses kobolds ricanent derrière lui.',
    },
    dr_kobold_galerie: {
        art: 'Kobold de galerie : kobold qui frappe un tambour de guerre dans les profondeurs d’une mine ; le son résonne, des yeux s’allument dans le noir.',
    },
    dr_kobold_cuisinier: {
        art: 'Kobold cuisinier : kobold cuisinier qui écrase des patates dans une marmite sur un petit feu, très sérieux, en expliquant sa recette à un dragon affamé.',
    },
    dr_kobold_kamikaze: {
        art: 'Kobold dévoué : kobold qui court à toute vitesse vers une muraille sous la pluie, une torche allumée levée vers un tonneau de poudre, pendant une bataille de nuit.',
    },
    dr_ecuyer_dragon: {
        art: 'Écuyer de dragon : écuyer kobold épuisé qui porte son maître dragonnier sur son dos le long d’une pente rocheuse, l’air décidé.',
    },

    // ----- Star Wars -----
    dr_kobold_marchand: {
        art: 'Kobold marchand : kobold marchand ventru aux petites ailes qui bourdonnent, en vol stationnaire au-dessus d’un bric-à-brac, qui refuse la monnaie qu’on lui tend.',
    },
    dr_kobold_infiltre: {
        art: 'Kobold infiltré : kobold déguisé en garde dans une armure blanche beaucoup trop grande, le casque de travers, il salue maladroitement un officier.',
    },
    dr_kobold_dynamiteur: {
        art: 'Kobold dynamiteur : petit kobold masqué au milieu d’une salle de trône, qui brandit une bombe ronde dont la mèche grésille, tout le monde recule.',
    },
    dr_maitre_dragonniers: {
        art: 'Maître des dragonniers : vieux maître dragonnier debout sur une hauteur, au-dessus d’une rivière de lave, face à son ancien élève qui hésite à sauter.',
    },
    dr_apprenti_dragonnier: {
        art: 'Apprenti dragonnier : apprenti au casque baissé sur les yeux, épée de bois levée, qui pare les petites boules de feu d’un dragonnet qui volette autour de lui.',
    },
    dr_drake_cuivre: {
        art: 'Drake de cuivre : drake doré et anxieux qui lève les pattes au ciel en se lamentant, un petit kobold rond et bleu qui siffle et bipe à côté de lui.',
    },
    dr_cheffe_escadrille: {
        art: 'Cheffe d’escadrille : cheffe dragonnière en armure de cuir orange, à la tête d’une escadrille de wyvernes aux ailes déployées en X, qui foncent dans une tranchée.',
    },
    dr_s_pluie_meteores: {
        art: 'Pluie de météores : des kobolds regardent dans le ciel une immense sphère grise et creusée, l’un murmure que ce n’est pas une lune.',
    },
    dr_dragon_ombre: {
        art: 'Dragon d’ombre : dragon cuirassé de noir à la respiration lourde et rauque, cape noire sur les ailes, qui serre le poing et étrangle à distance un kobold ennemi.',
    },
    dr_dragon_bibliophile: {
        art: 'Dragon bibliophile : dragon archiviste dans une immense bibliothèque aux étagères lumineuses, il affirme à un jeune dragon que si un antre n’est pas dans ses archives, il n’existe pas.',
    },

    // ----- Marvel -----
    dr_dragon_aureole: {
        art: 'Dragon à l’auréole : dragonne entourée d’une immense aura de feu en forme d’oiseau, les yeux brûlants, qui s’élève au-dessus d’un lac.',
    },
    dr_kobold_alchimiste: {
        art: 'Kobold alchimiste : kobold casqué qui boit une potion fumante et rapetisse à la taille d’une fourmi, sur le dos de laquelle il saute.',
    },
    dr_dragon_collectionneur: {
        art: 'Dragon collectionneur : dragon excentrique au manteau de fourrure blanche, dans un musée plein de vitrines où sont enfermées des créatures étranges, il en admire une.',
    },
    dr_kobold_artificier: {
        art: 'Kobold artificier : kobold minuscule et sûr de lui qui porte sur l’épaule une énorme arbalète bricolée, un dragonnet en bois qui pousse à côté de lui dans un pot.',
    },
    dr_drake_lave: {
        art: 'Drake de lave : drake dont la tête n’est plus qu’un crâne enflammé, qui file sur une route de nuit en laissant une traînée de feu, chaînes autour du cou.',
    },
    dr_zyrathiel_ancestral: {
        art: 'Zyrathiel l’Ancestral : dragon violet à menton massif, une grande griffe couverte d’un gantelet d’or serti de six gemmes, qui claque des griffes, sourire tranquille.',
    },
    dr_kobold_ensorceleur: {
        art: 'Kobold ensorceleur : kobold en manteau rouge, des volutes de magie écarlate tourbillonnant autour de ses mains, les yeux brillants de rouge.',
    },
    dr_wyrm_origines: {
        art: 'Le Wyrm des origines : wyrm cosmique au casque violet, si grand qu’il enroule une petite lune de pierre grise entre ses anneaux et s’apprête à la croquer.',
    },
    dr_kobold_demolisseur: {
        art: 'Kobold démolisseur : kobold énorme au casque rond qui traverse un mur de pierre en courant, rien ne peut l’arrêter, les débris volent.',
    },
    dr_dragon_cristal: {
        art: 'Dragon de cristal : dragon argenté et lisse comme un miroir qui file à travers les étoiles, debout sur une grande planche de cristal.',
    },

    // ----- Pirates des Caraïbes -----
    dr_s_rancon: {
        art: 'Rançon : kobold prisonnier qui agite un mouchoir blanc devant un dragon furieux en réclamant des pourparlers, très sûr de son droit.',
    },
    dr_kobold_pilleur: {
        art: 'Kobold pilleur : kobold au bandeau sur l’œil et au tricorne, un dragonnet perché sur l’épaule comme un perroquet, un sac de butin à la main.',
    },
    dr_s_chasse_tresor: {
        art: 'Chasse au trésor : deux kobolds creusent sur une plage, l’un tient une carte marquée d’une croix rouge, l’autre brandit une clé rouillée, ils se disputent.',
    },
    dr_kobold_tire_laine: {
        art: 'Kobold tire-laine : kobold aux mains enchaînées qui s’échappe en se balançant à une corde au-dessus de gardes ébahis, avec une révérence.',
    },
    dr_dragon_avare: {
        art: 'Dragon avare : vieux dragon au grand chapeau à plume couché sur son or, qui croque une pomme verte, un singe kobold sur l’épaule.',
    },
    dr_s_vol_de_tresor: {
        art: 'Vol de trésor : deux kobolds marchent au fond de la mer, cachés sous une chaloupe retournée, en direction d’un trésor englouti.',
    },
};
