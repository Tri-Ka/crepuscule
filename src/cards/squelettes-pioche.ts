// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('squelettes');
Object.assign(NAMES_EN, {
    sq_copiste_coccyx: 'Coccyx Copyist',
    sq_archiviste_femur: 'Femur Archivist',
    sq_s_registre_oublies: 'Register of the Forgotten',
    sq_s_pause_funebre: 'Funeral Break',
});
export const PIOCHE_SQUELETTES = [
    c('copiste_coccyx', 'Copiste du coccyx', 2, 1, 2, {
        tags: ['mortvivant'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    c('archiviste_femur', 'Archiviste du fémur', 4, 1, 3, {
        tags: ['mortvivant'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('registre_oublies', 'Registre des oubliés', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('pause_funebre', 'Pause funèbre', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
];
export const RARITY_PIOCHE_SQUELETTES: Record<string, 'rare'> = {
    sq_s_registre_oublies: 'rare',
};
export const ART_PIOCHE_SQUELETTES: [string, string][] = [
    ['sq_copiste_coccyx', 'Copiste du coccyx : squelette copiste cherche sa plume dans ses côtes.'],
    ['sq_archiviste_femur', 'Archiviste du fémur : squelette archiviste porte deux dossiers poussiéreux.'],
    ['sq_s_registre_oublies', 'Registre des oubliés : greffier squelette déroule un registre interminable.'],
    ['sq_s_pause_funebre', 'Pause funèbre : squelette sert une soupe violette à ses camarades.'],
];
