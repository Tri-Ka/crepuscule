// Extension « Pont piégé » des Pirates : 30 cartes. L'équipage prépare le pont adverse : barils de poudre, filets,
// planches savonnées, mines flottantes ; ses bénédictions sont des pavillons et des tournées de rhum.
// (L'Abordage, proposé dans propositions/dragons-pirates.md, attend l'accord : aucune de ces cartes ne l'utilise.)
import { builder, atk, trap, bless, trapAll, blessAll, blessNear } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('pirates');

Object.assign(NAMES_EN, {
    pi_s_tonneau_poudre: 'Powder Barrel',
    pi_s_filet_peche: 'Fishing Net',
    pi_s_pont_savonne: 'Soaped Deck',
    pi_s_salve_galion: 'Galleon Salvo',
    pi_s_rhum_capitaine: 'Captain’s Rum',
    pi_s_coffre_enterre: 'Buried Chest',
    pi_s_pavillon_sang: 'Blood Flag',
    pi_s_mines_flottantes: 'Floating Mines',
    pi_mousse_poudre: 'Powder Monkey',
    pi_perroquet_vigie: 'Lookout Parrot',
    pi_matelot_filet: 'Net-Thrower Sailor',
    pi_flibustier_sabre: 'Cutlass Buccaneer',
    pi_cuisinier_bord: 'Ship’s Cook',
    pi_pieuvre_cale: 'Bilge Octopus',
    pi_mousquetaire_hune: 'Crow’s Nest Musketeer',
    pi_canonnier_pont: 'Deck Gunner',
    pi_artificier_bord: 'Ship’s Pyrotechnist',
    pi_second_maitre: 'Boatswain',
    pi_noye_gouffre: 'Drowned One',
    pi_sirene_recifs: 'Reef Siren',
    pi_maitre_armes: 'Ship’s Master-at-Arms',
    pi_terreur_taverne: 'Tavern Terror',
    pi_requin_abysses: 'Abyss Shark',
    pi_capitaine_lettre_marque: 'Letter-of-Marque Captain',
    pi_jeune_kraken: 'Young Kraken',
    pi_canon_bronze: 'Bronze Cannon Crew',
    pi_barbe_poudre: 'Captain Powderbeard',
    pi_mere_corail: 'Mother Coral, Siren of Shipwrecks',
    pi_leviathan_brumes: 'The Leviathan of the Mists',
    pi_rosalba: 'Rosalba the Red, Corsair Queen',
});

export const PIRATES3: Card[] = [
    // --- sorts ---
    s('tonneau_poudre', 'Tonneau de poudre', 2, 'enemySlot', [trap({ dmg: 3 })]),
    s('filet_peche', 'Filet de pêche', 1, 'enemySlot', [trap({ atk: -1, sleep: true })]),
    s('pont_savonne', 'Pont savonné', 2, 'none', [trapAll({ atk: -1 })]),
    s('salve_galion', 'Salve du galion', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),
    s('rhum_capitaine', 'Rhum du capitaine', 2, 'none', [{ t: 'buffAllies', atk: 1, hp: 0 }]),
    s('coffre_enterre', 'Coffre enterré', 2, 'none', [{ t: 'draw', n: 2 }]),
    s('pavillon_sang', 'Pavillon de sang', 3, 'none', [blessAll({ atk: 1, raid: true })]),
    s('mines_flottantes', 'Mines flottantes', 4, 'none', [trapAll({ dmg: 2 })]),

    // --- créatures ---
    c('mousse_poudre', 'Mousse à la poudre', 1, 1, 1, { tags: ['pirate'], onDeath: [trapAll({ dmg: 1 })] }),
    c('perroquet_vigie', 'Perroquet de vigie', 1, 1, 1, { tags: ['perroquet', 'bete'], kw: ['raid'] }),
    c('matelot_filet', 'Matelot au filet', 2, 2, 2, { tags: ['pirate'], onDeath: [trapAll({ sleep: true })] }),
    c('flibustier_sabre', 'Flibustier au sabre', 2, 2, 2, { tags: ['pirate', 'flibustier'], kw: ['raid'] }),
    c('cuisinier_bord', 'Cuisinier de bord', 2, 1, 3, { tags: ['pirate', 'cuisinier'], onPlay: [blessNear({ hp: 2 })] }),
    c('pieuvre_cale', 'Pieuvre de cale', 2, 2, 3, { tags: ['bete'], kw: ['rempart'] }),
    c('mousquetaire_hune', 'Mousquetaire de la hune', 3, 3, 2, {
        tags: ['pirate', 'mousquetaire'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('canonnier_pont', 'Canonnier du pont', 3, 2, 3, {
        tags: ['pirate', 'canonnier'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('artificier_bord', 'Artificier du bord', 3, 2, 3, {
        tags: ['pirate', 'canonnier'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('second_maitre', 'Second maître', 3, 3, 3, { tags: ['pirate'], onPlay: [blessNear({ atk: 1, raid: true })] }),
    c('noye_gouffre', 'Noyé du gouffre', 3, 5, 3, { tags: ['fantome'], sleeps: 'day' }),
    c('sirene_recifs', 'Sirène des récifs', 4, 3, 4, { tags: ['sirene'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('maitre_armes', 'Maître d’armes du bord', 4, 3, 5, { tags: ['pirate'], onPlay: [blessAll({ atk: 1 })] }),
    c('terreur_taverne', 'Terreur de la taverne', 4, 5, 6, { tags: ['pirate'] }),
    c('requin_abysses', 'Requin des abysses', 4, 5, 3, { tags: ['bete'], kw: ['raid'] }),
    c('capitaine_lettre_marque', 'Capitaine à lettre de marque', 5, 5, 6, {
        tags: ['pirate', 'capitaine'],
        onPlay: [blessAll({ atk: 1, hp: 1 })],
    }),
    c('jeune_kraken', 'Jeune kraken', 5, 5, 7, { tags: ['bete'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('canon_bronze', 'Servants du canon de bronze', 5, 3, 5, {
        tags: ['pirate', 'canonnier'],
        onPlay: [{ t: 'hitEnemy', n: 4 }],
    }),

    // --- légendaires ---
    c('barbe_poudre', 'Capitaine Barbe-de-Poudre', 5, 5, 5, {
        tags: ['pirate', 'capitaine'],
        kw: ['raid'],
        onPlay: [trapAll({ dmg: 2 })],
    }),
    c('mere_corail', 'Mère Corail, Sirène des naufrages', 4, 3, 5, {
        tags: ['sirene'],
        onPlay: [trapAll({ sleep: true })],
    }),
    c('leviathan_brumes', 'Le Léviathan des brumes', 6, 8, 9, {
        tags: ['bete'],
        kw: ['rempart'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('rosalba', 'Rosalba la Rouge, Reine des corsaires', 6, 6, 7, {
        tags: ['pirate', 'capitaine'],
        kw: ['raid'],
        onPlay: [blessAll({ atk: 2, raid: true })],
    }),
];

export const RARITY_PIRATES3: Record<string, 'rare' | 'legendaire'> = {
    pi_s_salve_galion: 'rare',
    pi_s_pavillon_sang: 'rare',
    pi_s_mines_flottantes: 'rare',
    pi_matelot_filet: 'rare',
    pi_second_maitre: 'rare',
    pi_sirene_recifs: 'rare',
    pi_maitre_armes: 'rare',
    pi_capitaine_lettre_marque: 'rare',
    pi_jeune_kraken: 'rare',
    pi_canon_bronze: 'rare',
    pi_barbe_poudre: 'legendaire',
    pi_mere_corail: 'legendaire',
    pi_leviathan_brumes: 'legendaire',
    pi_rosalba: 'legendaire',
};

export const ART_PIRATES3: [string, string][] = [
    ['pi_s_tonneau_poudre', 'Tonneau de poudre : baril marqué d’une tête de mort roulé sur le pont d’un navire ennemi, mèche qui grésille, un marin ennemi le regarde, horrifié.'],
    ['pi_s_filet_peche', 'Filet de pêche : un grand filet tombe du gréement sur un soldat ennemi qui se débat, emmêlé, un poisson coincé sur la tête.'],
    ['pi_s_pont_savonne', 'Pont savonné : un pirate hilare frotte le pont avec un savon, derrière lui un ennemi glisse, jambes en l’air, son épée qui vole.'],
    ['pi_s_salve_galion', 'Salve du galion : flanc d’un galion pirate qui tire tous ses canons à la fois, nuages de fumée, boulets qui filent au-dessus des vagues.'],
    ['pi_s_rhum_capitaine', 'Rhum du capitaine : pirates qui trinquent bruyamment autour d’un tonneau sur le pont, chopes levées, mousse qui gicle, rires.'],
    ['pi_s_coffre_enterre', 'Coffre enterré : deux pirates déterrent un coffre sur une plage au clair de lune, l’un soulève le couvercle, une lumière dorée éclaire leurs visages ébahis.'],
    ['pi_s_pavillon_sang', 'Pavillon de sang : un pavillon rouge à tête de mort hissé en haut du mât claque au vent, l’équipage en dessous lève les sabres en hurlant.'],
    ['pi_s_mines_flottantes', 'Mines flottantes : des sphères de fer à pointes flottent entre les vagues devant un navire ennemi, la vigie ennemie lâche sa longue-vue de peur.'],
    ['pi_mousse_poudre', 'Mousse à la poudre : jeune mousse en bandana qui court sur le pont en serrant une gargousse de poudre contre lui, regard affolé mais décidé.'],
    ['pi_perroquet_vigie', 'Perroquet de vigie : perroquet vert et rouge perché sur une vergue, il tient une petite longue-vue dans ses pattes, un œil collé dessus.'],
    ['pi_matelot_filet', 'Matelot au filet : matelot costaud qui fait tourner un filet lesté au-dessus de sa tête, prêt à le lancer, sourire édenté.'],
    ['pi_flibustier_sabre', 'Flibustier au sabre : flibustier moustachu qui saute du bastingage, sabre en avant, une corde dans l’autre main, il crie.'],
    ['pi_cuisinier_bord', 'Cuisinier de bord : cuisinier ventru à jambe de bois qui sert une louche de ragoût fumant, un rat goûte en douce dans la marmite.'],
    ['pi_pieuvre_cale', 'Pieuvre de cale : pieuvre violette qui sort d’un tonneau dans la cale, elle enroule ses tentacules autour des caisses, regard méfiant.'],
    ['pi_mousquetaire_hune', 'Mousquetaire de la hune : pirate perché dans le nid-de-pie, il vise avec un long mousquet, chapeau à plume qui vole au vent.'],
    ['pi_canonnier_pont', 'Canonnier du pont : canonnier aux bras tatoués qui allume un canon avec une mèche, il se bouche une oreille, grimace attendant le coup.'],
    ['pi_artificier_bord', 'Artificier du bord : pirate aux sourcils brûlés qui jongle avec trois grenades fumantes, l’air beaucoup trop détendu.'],
    ['pi_second_maitre', 'Second maître : second maître barbu qui souffle dans un sifflet de bosco, l’équipage se précipite derrière lui, il pointe l’ennemi.'],
    ['pi_noye_gouffre', 'Noyé du gouffre : marin fantôme ruisselant d’eau, couvert d’algues et de coquillages, il remonte d’un gouffre marin, regard vide.'],
    ['pi_sirene_recifs', 'Sirène des récifs : sirène assise sur un rocher dans l’écume, elle chante les yeux mi-clos, un marin ennemi s’endort la tête sur le bastingage.'],
    ['pi_maitre_armes', 'Maître d’armes du bord : pirate sévère à lunettes qui distribue les armes à l’équipage aligné, registre sous le bras, il compte chaque sabre.'],
    ['pi_terreur_taverne', 'Terreur de la taverne : pirate colossal torse nu aux poings bandés, il fait craquer ses doigts au milieu du pont, regard provocateur.'],
    ['pi_requin_abysses', 'Requin des abysses : requin énorme aux dents en scie qui jaillit de l’eau à côté d’une chaloupe, gueule ouverte, éclaboussures.'],
    ['pi_capitaine_lettre_marque', 'Capitaine à lettre de marque : capitaine en redingote bleue et tricorne qui tient la barre d’une main et pointe son épée de l’autre, regard fier.'],
    ['pi_jeune_kraken', 'Jeune kraken : jeune kraken rose et violet qui enroule un tentacule autour du mât d’un navire ennemi, il cligne de ses grands yeux curieux.'],
    ['pi_canon_bronze', 'Servants du canon de bronze : trois pirates qui poussent un énorme canon de bronze en position, l’un tient le boulet, l’autre la mèche, effort intense.'],
    ['pi_barbe_poudre', 'Capitaine Barbe-de-Poudre : capitaine pirate dont la barbe noire tressée est piquée de mèches allumées, il tient un pistolet dans chaque main, rire tonitruant.'],
    ['pi_mere_corail', 'Mère Corail, Sirène des naufrages : sirène majestueuse aux cheveux de corail, couronnée de coquillages, assise sur une épave, elle chante, des navires sombrent autour.'],
    ['pi_leviathan_brumes', 'Le Léviathan des brumes : serpent de mer colossal qui émerge du brouillard, ses anneaux dépassent des vagues, un petit navire minuscule à côté, terrifiant.'],
    ['pi_rosalba', 'Rosalba la Rouge, Reine des corsaires : capitaine pirate aux cheveux roux flamboyants, manteau rouge, debout sur la proue, sabre levé vers une flotte ennemie.'],
];
