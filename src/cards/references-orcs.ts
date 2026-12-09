// Clins d'œil pop culture sur 50 cartes Orcs existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans le monde de la horde, jamais copiés trait pour trait.
import type { Reference } from './references.ts';

export const REF_ORCS: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    o_troll: {
        art: 'Troll des cavernes : troll gris énorme tenu par une chaîne au cou dans une salle de tombeaux, qui balance une massue, des orcs le poussent de leurs piques.',
    },
    o_necro: {
        art: 'Nécromancien orc : silhouette d’ombre et de fumée noire dans une forteresse en ruine, seuls brillent ses yeux, des orcs se prosternent.',
    },
    o_chef: {
        art: 'Chef de guerre : grand orc pâle et balafré, au bras gauche remplacé par une griffe de fer, monté sur un warg blanc, il désigne l’ennemi.',
    },
    o_alpha: {
        art: 'Alpha de la meute : meute de wargs aux yeux jaunes qui jaillit au sommet d’une colline, des orcs sur leur dos, sous un ciel orageux.',
    },
    o_s_horde: {
        art: 'Appel de la horde : du haut d’un balcon de tour noire, un chaman lève les bras devant une armée d’orcs qui frappe ses lances au sol, à perte de vue.',
    },
    o_roi_orc: {
        art: 'Gorr, roi des Orcs : roi orc difforme au visage boursouflé qui pointe son épée vers une cité blanche et crie « le temps des orcs est venu ».',
    },
    o_titan: {
        art: 'Titan de fer : géant en armure noire hérissée de pointes qui balaie des rangs de soldats d’un coup de masse gigantesque.',
    },
    o_s_par_dessus: {
        art: 'Par-dessus l’épaule : deux grands orcs qui courent dans une plaine en portant chacun un tout petit prisonnier sur l’épaule, ils ne s’arrêtent jamais.',
    },
    o_mineur: {
        art: 'Mineur gobelin : gobelins qui courent sur des passerelles de bois branlantes dans une immense caverne, en poussant des wagonnets.',
    },
    o_grishka: {
        art: 'Grishka, Chamane des fosses : vieille chamane penchée au bord de fosses fumantes où des orcs naissent de la boue, elle sourit, satisfaite.',
    },
    o_s_forge_guerre: {
        art: 'Forge de guerre : des orcs abattent une forêt entière pour nourrir les fourneaux d’une forge souterraine, des arbres crient au loin.',
    },
    o_troll_carrieres: {
        art: 'Troll des carrières : troll en armure qui lance un énorme bloc de pierre par-dessus une rivière vers une ville en ruine.',
    },
    o_chevaucheur_warg: {
        art: 'Chevaucheur de warg : orc qui bondit sur un warg noir par-dessus une crête, en plein milieu d’une colonne de réfugiés qui s’éparpille.',
    },
    o_s_cri_ralliement: {
        art: 'Cri de ralliement : un orc souffle dans une corne gigantesque au sommet d’une tour de gouffre, le son se répercute dans toute la vallée.',
    },
    o_bouldok: {
        art: 'Bouldok, le Colosse des cavernes : deux colosses de pierre qui se battent à coups de rochers au sommet d’une montagne sous l’orage, des orcs minuscules s’accrochent.',
    },
    o_larbin: {
        art: 'Larbin : gobelin pâle et visqueux en manteau noir qui murmure des conseils perfides à l’oreille d’un chef orc somnolent.',
    },
    o_s_feu_artifice: {
        art: 'Feu d’artifice gobelin : une fusée gobeline explose en dragon de feu au-dessus d’une fête, il fonce au ras des têtes, les invités plongent.',
    },

    // ----- Game of Thrones -----
    o_grande_defense: {
        art: 'Grande-Défense, mammouth ancestral : géant hirsute monté sur un mammouth colossal, qui avance dans la neige vers un mur de glace.',
    },
    o_krull: {
        art: 'Krull, Briseur de chaînes : orc gladiateur colossal qui brise ses chaînes, autour de lui des esclaves libérés lèvent les bras en l’acclamant.',
    },
    o_champion_fosse: {
        art: 'Champion de la fosse : champion orc dans une arène de briques ocre sous un soleil écrasant, il salue la loge des nobles avec ses deux haches.',
    },
    o_geant: {
        art: 'Géant des collines : géant hirsute qui retient à bout de bras une immense porte de château qu’on essaie de fermer, il grogne.',
    },
    o_vashka: {
        art: 'Vashka, reine des wargs : jeune orque aux yeux devenus tout blancs, en transe ; derrière elle, son loup géant voit et chasse à sa place.',
    },
    o_necromancienne: {
        art: 'Nécromancienne : orque pâle couronnée de glace qui lève lentement les bras, des centaines de morts se relèvent autour d’elle dans la neige.',
    },
    o_ogre_lutteur: {
        art: 'Ogre lutteur : ogre gigantesque en armure grise sans visage qui écrase un adversaire agile et moqueur au milieu d’une arène.',
    },
    o_mere_louve: {
        art: 'Mère louve : louve géante morte dans la neige, ses six louveteaux blottis contre elle, des orcs émus les découvrent.',
    },
    o_chef_clan: {
        art: 'Chef de clan : grand chef à la barbe rousse en bataille qui éclate de rire en brandissant une corne de bière, peau de bête sur les épaules.',
    },
    o_s_ragout: {
        art: 'Ragoût douteux : petit cuistot orc rondouillard qui offre fièrement un pain en forme de loup à un compagnon de route.',
    },
    o_zarakh: {
        art: 'Zarakh, chef de la Grande Horde : chef aux longues tresses ornées de clochettes, torse peint, à cheval devant des milliers de cavaliers hurlants.',
    },

    // ----- Marvel -----
    o_golem_ferraille: {
        art: 'Golem de ferraille : golem fait de plaques de ferraille rivetées, une rune bleue lumineuse dans la poitrine, qui fait jaillir des rayons de ses paumes.',
    },
    o_gazbag: {
        art: 'Gazbag, le Grand Bricoleur : vieux gobelin génial en tablier de cuir taché, au bouc soigné, qui fait tourner des schémas lumineux autour de lui dans son atelier.',
    },
    o_s_rage_aveugle: {
        art: 'Rage aveugle : orc dont la tunique se déchire pendant qu’il gonfle et devient deux fois plus grand et plus vert, les yeux qui virent au vert.',
    },
    o_ulgrom: {
        art: 'Ulgrom l’Invaincu : champion de l’arène en armure de gladiateur et casque à cornes, qui ôte son casque et sourit à un vieil ami dans la fosse.',
    },
    o_crieur_arene: {
        art: 'Crieur de l’arène : présentateur excentrique en robe dorée, ongles peints, qui hurle le nom de son champion dans un cornet, ravi.',
    },
    o_pavois: {
        art: 'Porte-pavois en os : orc qui lance un grand bouclier rond fait d’os peints en cercles, qui ricoche sur trois ennemis avant de revenir.',
    },
    o_zogga: {
        art: 'Zogga la Vipère : chamane orc aux longs cheveux verts et à la tenue verte, un sourire venimeux, des serpents enroulés autour de ses bras.',
    },
    o_gladiatrice: {
        art: 'Gladiatrice de la fosse : gladiatrice orque un peu éméchée qui descend d’une passerelle une bouteille à la main, et tombe sur le dos, très digne.',
    },

    // ----- Star Wars -----
    o_troll_fosse: {
        art: 'Troll de la fosse : énorme troll dans une fosse sous une trappe, qui tend la main vers un prisonnier qui vient d’y tomber, son gardien pleure à côté.',
    },
    o_chef_razzia: {
        art: 'Chef de razzia : orc enveloppé de bandelettes et de chiffons, visage caché par des chiffons noués, les yeux nus et sans lunettes, qui lève un bâton crochu en hurlant au sommet d’un rocher du désert.',
    },
    o_parieur: {
        art: 'Gobelin parieur : gobelin élégant à la cape doublée de bleu et à la moustache fine, qui mise son propre navire sur une partie de cartes.',
    },
    o_gobelin_saboteur: {
        art: 'Gobelin saboteur : petits gobelins poilus dans une forêt de géants qui lâchent des troncs d’arbres sur les jambes d’une machine de guerre ennemie.',
    },
    o_s_quitte_double: {
        art: 'Quitte ou double : gobelin tête nue, sans lunettes, aux commandes d’une barque volante enchantée qui fonce entre des rochers flottants en criant qu’il ne veut pas connaître ses chances.',
    },
    o_rouleau: {
        art: 'Rouleau compresseur gobelin : immense forteresse de bois et de fer rouillé sur d’énormes roues qui roule dans le désert, de petits gobelins encapuchonnés aux yeux lumineux en sortent.',
    },
    o_s_ruee_sauvage: {
        art: 'Ruée sauvage : orcs sur des sangliers qui filent à toute allure entre les troncs d’une forêt de séquoias géants, dans une course poursuite.',
    },
    o_ogre: {
        art: 'Ogre : garde ogre à tête de cochon, armure de cuir et hache, qui monte la garde en grognant devant une porte de palais.',
    },
    o_massacreur_crepuscule: {
        art: 'Massacreur du crépuscule : silhouette massive à contre-jour dans un couloir enfumé, une hache qui brille d’une lueur rouge, sa respiration est lourde.',
    },

    // ----- Pirates des Caraïbes -----
    o_s_pillage: {
        art: 'Pillage : orcs qui pillent une ville portuaire en chantant à tue-tête, bouteilles levées, un cochon sous le bras.',
    },
    o_egorgeur: {
        art: 'Égorgeur des marais : gobelin couvert de coquillages et de bernacles, une étoile de mer sur le visage, qui sort de l’eau en dégoulinant.',
    },
    o_snik: {
        art: 'Snik, roi des chapardeurs : gobelin aux dreadlocks et au bandana rouge, yeux soulignés de noir, qui fait une révérence titubante, une couronne volée à la main.',
    },
    o_s_butin: {
        art: 'Butin de guerre : orc ravi qui fouille un coffre de pièces d’or aztèques, sous la lune ses mains deviennent squelettes et il ne le voit pas.',
    },
    o_cochon_bat: {
        art: 'Cochon de bât : vieux grunt endormi au milieu des cochons dans la boue, quelqu’un lui jette un seau d’eau au visage pour le réveiller.',
    },
};
