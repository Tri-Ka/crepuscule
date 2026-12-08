// Extension « Pioche 2 » des Humains : 20 cartes, dont la plupart font piocher.
// Chaque fichier *-pioche2.ts suit le même modèle : noms anglais, cartes, raretés, descriptions des illustrations.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('humains');

Object.assign(NAMES_EN, {
    h_messager_front: 'Frontline Messenger',
    h_scribe_caserne: 'Barracks Scribe',
    h_eclaireur_cartographe: 'Mapmaker Scout',
    h_sergent_enrolement: 'Enlistment Sergeant',
    h_aumonier_campagne: 'Field Chaplain',
    h_archiviste_royal: 'Royal Archivist',
    h_chevalier_sans_terre: 'Landless Knight',
    h_capitaine_garnison: 'Garrison Captain',
    h_grand_bibliothecaire: 'Grand Librarian',
    h_porte_etendard_gris: 'Grey Standard-Bearer',
    h_arbaletriere_remparts: 'Rampart Crossbowwoman',
    h_paladin_aube: 'Paladin of Dawn',
    h_fermiere_vaillante: 'Valiant Farmer',
    h_guetteur_lanterne: 'Lantern Watchman',
    h_ermengarde_archives: 'Ermengarde, Queen of the Archives',
    h_s_ordre_mission: 'Marching Orders',
    h_s_conseil_guerre: 'War Council',
    h_s_benediction_lettres: 'Blessing of Letters',
    h_s_appel_aux_armes: 'Call to Arms',
    h_s_charge_lances: 'Lance Charge',
});

export const PIOCHE2_HUMAINS = [
    c('messager_front', 'Messager du front', 1, 1, 1, { tags: ['soldat'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('scribe_caserne', 'Scribe de la caserne', 2, 1, 2, { tags: ['clerc'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('eclaireur_cartographe', 'Éclaireur cartographe', 2, 1, 1, {
        tags: ['archer'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('sergent_enrolement', 'Sergent d’enrôlement', 3, 2, 2, {
        tags: ['soldat'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'summon', id: 'h_x_recrue', n: 1 },
        ],
    }),
    c('aumonier_campagne', 'Aumônier de campagne', 3, 1, 2, {
        tags: ['clerc'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('archiviste_royal', 'Archiviste royal', 4, 2, 3, { tags: ['mage'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('chevalier_sans_terre', 'Chevalier sans terre', 4, 3, 3, {
        tags: ['chevalier'],
        kw: ['rempart'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('capitaine_garnison', 'Capitaine de garnison', 5, 3, 4, {
        tags: ['soldat'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'buffAllies', atk: 0, hp: 1 },
        ],
    }),
    c('grand_bibliothecaire', 'Grand bibliothécaire', 6, 2, 5, { tags: ['mage'], onPlay: [{ t: 'draw', n: 3 }] }),
    c('porte_etendard_gris', 'Porte-étendard gris', 2, 2, 2, { tags: ['soldat'], kw: ['rempart'] }),
    c('arbaletriere_remparts', 'Arbalétrière des remparts', 3, 3, 3, {
        tags: ['archer'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('paladin_aube', 'Paladin de l’aube', 5, 4, 5, {
        tags: ['chevalier'],
        kw: ['armure'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'day' } }],
    }),
    c('fermiere_vaillante', 'Fermière vaillante', 1, 2, 1, { tags: ['paysan'] }),
    c('guetteur_lanterne', 'Guetteur à la lanterne', 2, 2, 3, {
        tags: ['soldat'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
    }),
    c('ermengarde_archives', 'Ermengarde, Reine des archives', 6, 5, 6, {
        tags: ['roi'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 2 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    s('ordre_mission', 'Ordre de mission', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('conseil_guerre', 'Conseil de guerre', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('benediction_lettres', 'Bénédiction des lettres', 2, 'ally', [
        { t: 'buffTarget', atk: 1, hp: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('appel_aux_armes', 'Appel aux armes', 4, 'none', [
        { t: 'summon', id: 'h_x_recrue', n: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('charge_lances', 'Charge des lances', 3, 'enemy', [{ t: 'hitTarget', n: 3 }]),
];

export const RARITY_PIOCHE2_HUMAINS: Record<string, 'rare' | 'legendaire'> = {
    h_archiviste_royal: 'rare',
    h_grand_bibliothecaire: 'rare',
    h_paladin_aube: 'rare',
    h_s_conseil_guerre: 'rare',
    h_s_appel_aux_armes: 'rare',
    h_ermengarde_archives: 'legendaire',
};

/** Une scène par carte : pose, cadrage et expression tous différents (voir art/prompts/cartes-pioche2.mjs). */
export const ART_PIOCHE2_HUMAINS: [string, string][] = [
    [
        'h_messager_front',
        'Messager du front : jeune soldat essoufflé qui court de profil sous une pluie de flèches, une lettre scellée serrée contre la poitrine, regard inquiet.',
    ],
    [
        'h_scribe_caserne',
        'Scribe de la caserne : clerc assis en tailleur sur une caisse de munitions, la plume derrière l’oreille, recopie des ordres à la chandelle, air concentré.',
    ],
    [
        'h_eclaireur_cartographe',
        'Éclaireur cartographe : archer accroupi sur un rocher, vu de dos, déplie une carte plus grande que lui que le vent emporte, surprise.',
    ],
    [
        'h_sergent_enrolement',
        'Sergent d’enrôlement : sergent moustachu en plongée qui tend un casque trop grand à un paysan effaré, doigt pointé, sourcils froncés.',
    ],
    [
        'h_aumonier_campagne',
        'Aumônier de campagne : vieux clerc agenouillé près d’un blessé dans la boue, une main lumineuse posée sur son épaule, visage grave et doux.',
    ],
    [
        'h_archiviste_royal',
        'Archiviste royal : mage maigre perché en haut d’une échelle de bibliothèque, trois livres sous le bras, en équilibre précaire, l’air sérieux.',
    ],
    [
        'h_chevalier_sans_terre',
        'Chevalier sans terre : chevalier fatigué en armure cabossée, plan large, marche seul sur une route au crépuscule, bouclier dans le dos, mélancolique.',
    ],
    [
        'h_capitaine_garnison',
        'Capitaine de garnison : capitaine en contre-plongée sur un rempart, étend le bras vers les troupes, cape au vent, déterminé.',
    ],
    [
        'h_grand_bibliothecaire',
        'Grand bibliothécaire : vieux mage à barbe immense enfoui dans une tour de livres qui flottent autour de lui, lunettes sur le nez, absorbé.',
    ],
    [
        'h_porte_etendard_gris',
        'Porte-étendard gris : soldat planté dans le sol face au vent, gros plan, les deux mains crispées sur un étendard déchiré, mâchoire serrée.',
    ],
    [
        'h_arbaletriere_remparts',
        'Arbalétrière des remparts : femme soldat allongée à plat ventre derrière un créneau, vise à l’arbalète, un œil fermé, calme et précise.',
    ],
    [
        'h_paladin_aube',
        'Paladin de l’aube : paladin en armure dorée qui lève son épée vers le soleil levant, vu de trois quarts dos, lumière éclatante, serein.',
    ],
    [
        'h_fermiere_vaillante',
        'Fermière vaillante : paysanne trapue qui brandit une fourche au-dessus d’une barrière, en pleine course, tablier volant, l’air résolu.',
    ],
    [
        'h_guetteur_lanterne',
        'Guetteur à la lanterne : soldat endormi debout contre une tour la nuit, appuyé sur sa lance, lanterne à la main, un hibou sur le casque.',
    ],
    [
        'h_ermengarde_archives',
        'Ermengarde, Reine des archives : reine couronnée assise sur un trône de livres empilés, un grimoire ouvert sur les genoux, regard sévère et sage.',
    ],
    [
        'h_s_ordre_mission',
        'Ordre de mission : gros plan sur une main gantée qui appose un sceau de cire rouge sur un parchemin, à la lueur d’une bougie.',
    ],
    [
        'h_s_conseil_guerre',
        'Conseil de guerre : vue de dessus d’une table ronde couverte de cartes et de figurines, des mains de chevaliers pointent des directions opposées.',
    ],
    [
        'h_s_benediction_lettres',
        'Bénédiction des lettres : clerc qui fait léviter un livre lumineux au-dessus de la tête d’un soldat agenouillé, rayons dorés.',
    ],
    [
        'h_s_appel_aux_armes',
        'Appel aux armes : cloche de village qui sonne dans un clocher, des paysans accourent en bas avec fourches et casseroles, plan large.',
    ],
    [
        'h_s_charge_lances',
        'Charge des lances : trois cavaliers vus de face, lances baissées vers le spectateur, chevaux au galop, poussière, perspective dramatique.',
    ],
];
