// Clins d'œil pop culture sur 50 cartes Fées existantes (voir references.ts). Règles inchangées ; nouvelle
// illustration seulement. Transposés dans la clairière, en heroic fantasy médiéval (aucun anachronisme), jamais copiés
// trait pour trait. Ces rhabillages remplacent aussi quelques tenues modernes d'origine (casquette, canotier, collants).
import type { Reference } from './references.ts';

export const REF_FEES: Record<string, Reference> = {
    // ----- Seigneur des Anneaux -----
    fe_lutin_jardinier: {
        art: 'Lutin jardinier : lutin rondouillard aux pieds poilus qui porte sur son dos des casseroles, une corde et une boîte de sel, l’air dévoué.',
    },
    fe_lutin_aubergiste: {
        art: 'Lutin aubergiste : lutin aubergiste à moustache, débordé dans une auberge bondée, qui se gratte la tête car il a oublié de poster une lettre.',
    },
    fe_lutin_fetard: {
        art: 'Lutin fêtard : grande fête sous un arbre, un feu d’artifice en forme de dragon fonce au-dessus des tables, des lutins plongent sous les nappes.',
    },
    fe_vieux_lutin_sage: {
        art: 'Vieux lutin sage : très vieux lutin aux pieds poilus qui écrit le dernier chapitre de son livre de souvenirs près de la cheminée.',
    },
    fe_lutin_chapardeur: {
        art: 'Lutin pickpocket : deux lutins qui fuient un champ de légumes les bras chargés de carottes et de choux, un fermier furieux et ses chiens derrière.',
    },
    fe_champignon_dodu: {
        art: 'Champignon dodu : quatre lutins qui tombent d’un talus sur un champignon géant, et s’écrient en chœur qu’ils connaissent un raccourci vers les champignons.',
    },
    fe_chenille: {
        art: 'Chenille goulue : chenille dodue en tablier qui se fait servir un deuxième petit-déjeuner, puis demande l’heure du goûter.',
    },
    fe_fee_cristal: {
        art: 'Fée de cristal : fée lumineuse qui verse l’eau d’une aiguière d’argent dans une vasque de pierre, une petite fée y voit l’avenir et frissonne.',
    },
    fe_grand_hibou: {
        art: 'Grand-duc des brumes : immenses hiboux qui fondent sur un champ de bataille en criant, une petite fée épuisée s’écrie que les hiboux arrivent.',
    },
    fe_colporteur: {
        art: 'Lutin colporteur : vieux magicien en chapeau gris pointu qui arrive sur une charrette pleine de feux d’artifice, des lutins enfants courent derrière.',
    },

    // ----- Game of Thrones -----
    fe_dragon_lucioles: {
        art: 'Dragon des lucioles : fée aux longs cheveux argentés qui sort indemne d’un brasier, trois petits dragons de lumière à peine éclos sur les épaules.',
    },
    fe_korrigan_landes: {
        art: 'Korrigan des landes : petit korrigan malin à la cape rouge, une coupe de vin à la main, qui dit qu’il boit et qu’il sait des choses.',
    },
    fe_chef_bande: {
        art: 'Chef de bande : farfadet mercenaire narquois en cuir usé, une épée sur l’épaule, qui compte des pièces d’or avant de choisir son camp.',
    },
    fe_geant_collines: {
        art: 'Géant des collines : géant poilu et doux qui défonce une herse de château à mains nues, de petites fées l’acclament depuis ses épaules.',
    },
    fe_fee_tisseuse: {
        art: 'Fée tisseuse : jeune fée rousse qui brode un loup gris sur une robe de deuil, le regard dur, dans une salle de château glaciale.',
    },
    fe_fee_cauchemar: {
        art: 'Fée des cauchemars : une ombre noire en forme de fée sort de la robe rouge d’une prêtresse dans une grotte, sous les yeux d’un chevalier horrifié.',
    },
    fe_roi_voleurs: {
        art: 'Roi des chapardeurs : roi farfadet bedonnant et barbu, une coupe de vin à la main, qui raconte ses exploits de jeunesse à une table de banquet.',
    },
    fe_fee_givre: {
        art: 'Fée du givre : fée en cape de fourrure grise sur un rempart de château enneigé, qui annonce gravement que l’hiver arrive.',
    },
    fe_chevaucheur_cerf: {
        art: 'Chevaucheur de cerf : lutin casqué sur un grand cerf noir, une bannière jaune au cerf couronné flottant derrière lui, une masse de guerre à la main.',
    },
    fe_reine_abeilles: {
        art: 'La Reine des abeilles : reine abeille blonde et hautaine en robe rouge et or, sur un trône, une coupe de vin à la main, un sourire glacial.',
    },

    // ----- Marvel -----
    fe_fourmi: {
        art: 'Fourmi sentinelle : armée de fourmis rousses qui portent un lutin minuscule casqué sur leur dos et soulèvent ensemble une pierre énorme.',
    },
    fe_fee_orages: {
        art: 'Fée des orages : fée à la peau sombre et aux longs cheveux blancs, les yeux tout blancs, qui flotte dans les airs et commande la foudre et le vent.',
    },
    fe_mante: {
        art: 'Mante religieuse : mante à antennes lumineuses et grands yeux naïfs, qui pose deux doigts sur le front d’un orc et l’endort net.',
    },
    fe_lucane: {
        art: 'Lucane cornu : lucane massif à la carapace grise comme une armure, une seule énorme corne en avant, qui charge et renverse un chariot.',
    },
    fe_prestidigitateur: {
        art: 'Le Prestidigitateur : lutin magicien aux tempes grises et à la cape rouge vivante qui bouge toute seule, des cercles d’étincelles autour des mains.',
    },
    fe_farfadet_acrobate: {
        art: 'Farfadet acrobate : farfadet en tunique rouge et bleue tissée de toiles d’araignée, qui se balance de branche en branche au bout de fils de soie.',
    },
    fe_sylphe_orages: {
        art: 'Sylphe des orages : sylphe blond à la cape rouge qui fait tournoyer un petit marteau de pierre au manche court, des éclairs jaillissent du ciel.',
    },
    fe_libellule_geante: {
        art: 'Libellule géante : fée guerrier à ailes de libellule mécaniques en bois et en cuivre, qui plonge en piqué à côté d’un compagnon au bouclier rond.',
    },
    fe_frelonne: {
        art: 'Dame Frelonne, capitaine de l’essaim : frelonne guerrière qui lance un bouclier rond peint d’une étoile, il ricoche sur trois ennemis et revient.',
    },
    fe_escarbot: {
        art: 'Escarbot-forteresse : scarabée vert colossal et enragé qui écrase tout sur son passage en rugissant, une petite fée à lunettes perchée sur son dos le calme.',
    },

    // ----- Star Wars -----
    fe_princesse_grenouille: {
        art: 'Princesse grenouille : grenouille princesse en robe blanche, coiffée de deux macarons de cheveux sur les côtés de la tête, qui tient tête à un garde.',
    },
    fe_lutin_passe_passe: {
        art: 'Lutin passe-passe : vieux lutin en robe de bure qui agite la main devant des gardes et leur assure que ce ne sont pas les lutins qu’ils cherchent.',
    },
    fe_korrigan_ancien: {
        art: 'Korrigan ancien : tout petit korrigan très vieux et ridé aux grandes oreilles qui touille une soupe dans une hutte de racines au fond du marais.',
    },
    fe_grillon_crieur: {
        art: 'Grillon crieur de foire : grillon doré et maniéré qui lève les pattes au ciel en gémissant qu’ils sont perdus, à côté d’un petit scarabée qui siffle.',
    },
    fe_lutin_marchand: {
        art: 'Marchand de rêves : petits lutins encapuchonnés aux yeux brillants dans l’ombre de leur capuche, qui revendent des babioles volées en criant.',
    },
    fe_grigou: {
        art: 'Grigou, roi du marché noir : vieux lutin ventru qui volette sur de toutes petites ailes de mouche au-dessus de son étal de bric-à-brac, et marchande avec mauvaise foi.',
    },
    fe_fee_pioche: {
        art: 'Fée des cartes : fée élégante en grande cape doublée de soie qui joue aux cartes contre un contrebandier dans une taverne, sourire charmeur.',
    },
    fe_coccinelle_geante: {
        art: 'Coccinelle géante : coccinelle ronde et cabossée (ses lutins passagers sont tête nue ou en bonnet de feutre, sans aucune lunette), rafistolée de partout, qui file entre des rochers volants avec deux lutins aux commandes.',
    },
    fe_luciole_ancienne: {
        art: 'Luciole ancienne : vieille luciole ermite en robe de bure brune, au fond d’une hutte du désert, qui tend une vieille épée à un jeune lutin.',
    },
    fe_mouche_lumineuse: {
        art: 'Mouche lumineuse : deux mouches qui s’affrontent en duel avec des dards lumineux, l’un rouge et l’autre bleu, au-dessus d’une mare de lave.',
    },

    // ----- Pirates des Caraïbes -----
    fe_chapelier_fou: {
        art: 'Chapelier fou : lutin pirate titubant au tricorne de cuir, aux dreadlocks garnies de perles et au bandeau rouge, qui débarque fièrement d’une barque en train de couler.',
    },
    fe_korrigan_troqueur: {
        art: 'Korrigan troqueur : korrigan pirate qui serre contre lui un bocal de terre et refuse de le lâcher, un monstre marin furieux derrière lui.',
    },
    fe_selena: {
        art: 'Séléna, la fée des marées de lune : déesse fée des mers qui grandit jusqu’au ciel et se dissout en une nuée de petits crabes.',
    },
    fe_fee_mares: {
        art: 'Fée des mares : sirène des mares aux yeux de nacre, qui chante sur un rocher la nuit, de petits marins lutins se penchent dangereusement par-dessus bord.',
    },
    fe_lutin_voleur: {
        art: 'Lutin chapardeur : lutin qui s’enfuit en serrant une bouteille où un navire aux voiles noires est enfermé, poursuivi par un capitaine furieux.',
    },
    fe_fee_allumeuse: {
        art: 'Fée allumeuse : fée au tricorne qui allume la grande lanterne de proue d’un navire pirate dans la brume, au crépuscule.',
    },
    fe_marchand_tapis: {
        art: 'Lutin marchand de tapis : lutin marchand en turban sur le quai d’un port de pirates, qui déroule un tapis en vantant un trésor maudit.',
    },
    fe_vieux_farfadet: {
        art: 'Vieux farfadet : vieux farfadet marin aux favoris blancs, une gourde à la main, qui raconte des légendes de navires fantômes à des lutins fascinés.',
    },
    fe_lutin_facteur: {
        art: 'Lutin facteur : lutin messager en bonnet de marin à cheval sur une tortue de mer, qui apporte une bouteille contenant un message.',
    },
    fe_s_marche_minuit: {
        art: 'Marché de minuit : marché nocturne dans un port de pirates, en pleine bagarre générale ; un cochon dort au milieu de la rue, imperturbable.',
    },
};
