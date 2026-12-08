// Extension « Pioche 2 » des Squelettes : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('squelettes');

Object.assign(NAMES_EN, {
    sq_crane_bavard: 'Chattering Skull',
    sq_fossoyeur_curieux: 'Curious Gravedigger',
    sq_eleve_necromant: 'Necromancer Pupil',
    sq_spectre_archives: 'Ghost of the Archives',
    sq_liche_bibliophile: 'Bibliophile Lich',
    sq_chevalier_sepulcre: 'Sepulchre Knight',
    sq_gardien_ossuaire: 'Keeper of the Great Ossuary',
    sq_rat_cimetiere: 'Graveyard Rat',
    sq_archer_os_creux: 'Hollow-Bone Archer',
    sq_gargouille_veilleuse: 'Watchful Gargoyle',
    sq_pleureuse_etang: 'Weeping Lady of the Pond',
    sq_colosse_ossements: 'Ossuary Colossus',
    sq_corbeau_funeraire: 'Funeral Raven',
    sq_pretre_cendres: 'Ash Priest',
    sq_morvane_mille_pages: 'Morvane, Lich of a Thousand Pages',
    sq_s_murmures_tombe: 'Whispers from the Tomb',
    sq_s_veillee_funebre: 'Funeral Wake',
    sq_s_pacte_cendres: 'Pact of Ashes',
    sq_s_main_tombe: 'Hand from the Grave',
    sq_s_reveil_tombes: 'Waking of the Graves',
});

export const PIOCHE2_SQUELETTES = [
    c('crane_bavard', 'Crâne bavard', 1, 1, 1, { tags: ['squelette'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('fossoyeur_curieux', 'Fossoyeur curieux', 2, 1, 2, {
        tags: ['mortvivant'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('eleve_necromant', 'Élève nécromant', 3, 2, 2, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'summon', id: 'sq_x_os', n: 1 },
        ],
    }),
    c('spectre_archives', 'Spectre des archives', 3, 2, 3, { tags: ['esprit'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('liche_bibliophile', 'Liche bibliophile', 4, 2, 3, {
        tags: ['sorcier', 'mortvivant'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('chevalier_sepulcre', 'Chevalier du sépulcre', 5, 4, 4, {
        tags: ['mortvivant'],
        kw: ['rempart'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('gardien_ossuaire', 'Gardien du grand ossuaire', 6, 3, 4, {
        tags: ['squelette'],
        onPlay: [{ t: 'draw', n: 2 }],
        onDeath: [{ t: 'summon', id: 'sq_x_os', n: 1 }],
    }),
    c('rat_cimetiere', 'Rat du cimetière', 1, 2, 1, { tags: ['bete', 'mortvivant'] }),
    c('archer_os_creux', 'Archer aux os creux', 2, 2, 2, {
        tags: ['squelette', 'archer'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('gargouille_veilleuse', 'Gargouille veilleuse', 4, 3, 4, {
        tags: ['gargouille'],
        kw: ['rempart'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
    }),
    c('pleureuse_etang', 'Pleureuse de l’étang', 3, 3, 2, { tags: ['esprit'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('colosse_ossements', 'Colosse d’ossements', 5, 5, 5, {
        tags: ['squelette'],
        scaling: [{ stat: 'hp', amount: 1, when: { c: 'night' } }],
    }),
    c('corbeau_funeraire', 'Corbeau funéraire', 2, 1, 1, {
        tags: ['bete'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('pretre_cendres', 'Prêtre des cendres', 4, 2, 3, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'returnFromGrave', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('morvane_mille_pages', 'Morvane, la Liche aux mille pages', 6, 4, 5, {
        tags: ['sorcier', 'mortvivant'],
        onPlay: [{ t: 'draw', n: 2 }],
        onDeath: [{ t: 'draw', n: 2 }],
    }),
    s('murmures_tombe', 'Murmures de la tombe', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('veillee_funebre', 'Veillée funèbre', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'summon', id: 'sq_x_os', n: 1 },
    ]),
    s('pacte_cendres', 'Pacte de cendres', 4, 'none', [{ t: 'draw', n: 3 }]),
    s('main_tombe', 'Main sortie de la tombe', 2, 'enemy', [{ t: 'hitTarget', n: 2 }]),
    s('reveil_tombes', 'Réveil des tombes', 5, 'none', [
        { t: 'reviveFromGrave', n: 1 },
        { t: 'draw', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_SQUELETTES: Record<string, 'rare' | 'legendaire'> = {
    sq_liche_bibliophile: 'rare',
    sq_chevalier_sepulcre: 'rare',
    sq_gardien_ossuaire: 'rare',
    sq_s_pacte_cendres: 'rare',
    sq_s_reveil_tombes: 'rare',
    sq_morvane_mille_pages: 'legendaire',
};

export const ART_PIOCHE2_SQUELETTES: [string, string][] = [
    [
        'sq_crane_bavard',
        'Crâne bavard : crâne posé sur une pierre tombale, mâchoire grande ouverte qui jacasse, des bulles de notes s’envolent, très gros plan.',
    ],
    [
        'sq_fossoyeur_curieux',
        'Fossoyeur curieux : zombie maigre au fond d’un trou, ne laisse dépasser que les yeux et sa pelle, découvre un vieux livre, étonné.',
    ],
    [
        'sq_eleve_necromant',
        'Élève nécromant : jeune sorcier en robe trop grande qui lit un grimoire à l’envers, un petit squelette se relève derrière lui sans qu’il le voie.',
    ],
    [
        'sq_spectre_archives',
        'Spectre des archives : fantôme translucide qui flotte entre des étagères poussiéreuses, range un parchemin, regard triste.',
    ],
    [
        'sq_liche_bibliophile',
        'Liche bibliophile : liche assise dans un fauteuil, vue de trois quarts dos, lit à la lueur d’une bougie verte, des livres en pile jusqu’au plafond.',
    ],
    [
        'sq_chevalier_sepulcre',
        'Chevalier du sépulcre : chevalier mort-vivant agenouillé devant une crypte, épée plantée devant lui, tête baissée, solennel.',
    ],
    [
        'sq_gardien_ossuaire',
        'Gardien du grand ossuaire : squelette géant en plan large dans une galerie de crânes, porte une lanterne et un trousseau de clés, imposant.',
    ],
    [
        'sq_rat_cimetiere',
        'Rat du cimetière : rat squelettique qui sort d’un crâne par l’orbite, museau frétillant, vue au ras du sol.',
    ],
    [
        'sq_archer_os_creux',
        'Archer aux os creux : squelette archer en plein tir, vu de profil, une de ses côtes sert de carquois, mâchoire serrée.',
    ],
    [
        'sq_gargouille_veilleuse',
        'Gargouille veilleuse : gargouille de pierre accroupie au coin d’une cathédrale la nuit, une aile repliée sur la lune, yeux mi-clos.',
    ],
    [
        'sq_pleureuse_etang',
        'Pleureuse de l’étang : spectre féminin en robe blanche qui glisse au-dessus d’un étang brumeux, bras tendus, visage mélancolique.',
    ],
    [
        'sq_colosse_ossements',
        'Colosse d’ossements : géant fait de mille os qui se redresse dans un champ de bataille, vu en contre-plongée extrême, menaçant.',
    ],
    [
        'sq_corbeau_funeraire',
        'Corbeau funéraire : corbeau décharné posé sur une croix penchée, tient une lettre noire dans le bec, regard en coin.',
    ],
    [
        'sq_pretre_cendres',
        'Prêtre des cendres : prêtre masqué qui souffle sur une poignée de cendres, une silhouette fantomatique s’en échappe, mains en coupe.',
    ],
    [
        'sq_morvane_mille_pages',
        'Morvane, la Liche aux mille pages : liche couronnée au centre d’un tourbillon de pages arrachées, bras écartés, yeux verts flamboyants, majestueuse.',
    ],
    [
        'sq_s_murmures_tombe',
        'Murmures de la tombe : gros plan sur une dalle fissurée d’où montent des volutes vertes en forme de visages qui chuchotent.',
    ],
    [
        'sq_s_veillee_funebre',
        'Veillée funèbre : cercle de squelettes en capuche autour d’un cercueil ouvert, bougies, vue en plongée.',
    ],
    [
        'sq_s_pacte_cendres',
        'Pacte de cendres : deux mains, une squelettique et une vivante, se serrent au-dessus d’un brasier qui jette des étincelles.',
    ],
    [
        'sq_s_main_tombe',
        'Main sortie de la tombe : main osseuse qui jaillit de la terre et attrape la cheville d’un ennemi, plan rapproché.',
    ],
    [
        'sq_s_reveil_tombes',
        'Réveil des tombes : plaine de tombes la nuit, plusieurs squelettes sortent de terre en même temps sous un éclair vert, plan large.',
    ],
];
