// Factions : tout ce qui leur est propre (nom, préfixe des identifiants, couleurs, description) au même endroit.
// Ajouter une faction : une entrée ici, son fichier de cartes (src/cards/), ses héros (src/heroes.ts), ses images.

import type { Faction } from './types.ts';
import { L } from './i18n.ts';

export interface FactionInfo {
    id: Faction;
    name: string;
    /** Préfixe des identifiants de cartes et des cadres (`h_milicien`, `cadre_h_creature`). */
    prefix: string;
    desc: string;
    /** Couleur du nom (texte) et teinte des halos. */
    color: string;
    glow: number;
    /** Police du nom de la faction et des noms de ses cartes (art/fonts, déclarée dans build-web.mjs). */
    font: string;
    /** Accroche courte (choix de faction). */
    tagline: string;
}

export const FACTIONS: FactionInfo[] = [
    {
        id: 'humains',
        name: L('Humains', 'Humans'),
        prefix: 'h',
        desc: L(
            'Voisinage, Rempart, Armure, soins, renforts invoqués.',
            'Neighbors, Bulwark, Armor, healing, summoned reinforcements.',
        ),
        color: '#9cc3ff',
        glow: 0xffd070,
        font: 'Cinzel',
        tagline: L('Boucliers serrés, renforts sans fin.', 'Shields locked, reinforcements galore.'),
    },
    {
        id: 'orcs',
        name: L('Orcs', 'Orcs'),
        prefix: 'o',
        desc: L(
            'Raid, Venin, Perforant, dégâts au Cœur, force qui croît avec les morts.',
            'Charge, Venom, Piercing, Heart damage, strength that grows with every death.',
        ),
        color: '#9fe08a',
        glow: 0xff5030,
        font: 'Jolly Lodger',
        tagline: L('Frapper fort, frapper vite.', 'Hit hard, hit fast.'),
    },
    {
        id: 'squelettes',
        name: L('Squelettes', 'Skeletons'),
        prefix: 'sq',
        desc: L(
            'Sorciers et morts relevés : chaque mort en ramène d’autres, malédictions.',
            'Sorcerers and risen dead: every death brings back more, plus curses.',
        ),
        color: '#c9b8ff',
        glow: 0x9a7bff,
        font: 'Metal Mania',
        tagline: L('Chaque mort en relève dix.', 'Every death raises ten more.'),
    },
    {
        id: 'elfes',
        name: L('Elfes', 'Elves'),
        prefix: 'el',
        desc: L(
            'Archers, druides et sylvains : tirs précis, soins, force sous la lune.',
            'Archers, druids and sylvans: precise shots, healing, strength under the moon.',
        ),
        color: '#8ff0c8',
        glow: 0x6cffb0,
        font: 'Uncial Antiqua',
        tagline: L('Des flèches venues de nulle part.', 'Arrows out of nowhere.'),
    },
    {
        id: 'nains',
        name: L('Nains', 'Dwarves'),
        prefix: 'na',
        desc: L(
            'Armure, Rempart, forgerons et artilleurs : lents, mais presque impossibles à abattre.',
            'Armor, Bulwark, smiths and gunners: slow, but nearly impossible to bring down.',
        ),
        color: '#ffc27a',
        glow: 0xff9a3c,
        font: 'Germania One',
        tagline: L('On ne recule pas. Jamais.', 'We never back down. Ever.'),
    },
    {
        id: 'demons',
        name: L('Démons', 'Demons'),
        prefix: 'de',
        desc: L(
            'Diablotins qui explosent, feu sur tout le plateau, démons plus forts quand ton Cœur faiblit.',
            'Exploding imps, fire across the whole board, demons that grow stronger as your Heart weakens.',
        ),
        color: '#ff8a8a',
        glow: 0xff2a60,
        font: 'Creepster',
        tagline: L('Tout brûle, même toi.', 'Everything burns. Even you.'),
    },
    {
        id: 'fees',
        name: L('Fées', 'Fairies'),
        prefix: 'fe',
        desc: L(
            'Lutins et farfadets : sommeil, malédictions, créatures renvoyées dans la main.',
            'Sprites and pixies: sleep, curses, creatures sent back to hand.',
        ),
        color: '#ffa8f0',
        glow: 0xff7ae6,
        font: 'Mystery Quest',
        tagline: L('Dors… et oublie tout.', 'Sleep… and forget everything.'),
    },
    {
        id: 'sauriens',
        name: L('Sauriens', 'Saurians'),
        prefix: 'sa',
        desc: L(
            'Lézards du marais : venin partout, ils grandissent au soleil… et dorment la nuit.',
            'Swamp lizards: venom everywhere, they grow in the sun… and sleep at night.',
        ),
        color: '#c8e86a',
        glow: 0x9ad83a,
        font: 'Kavoon',
        tagline: L('Le soleil réchauffe, le venin achève.', 'The sun warms, the venom finishes.'),
    },
    {
        id: 'pirates',
        name: L('Pirates', 'Pirates'),
        prefix: 'pi',
        desc: L(
            'Abordage, pillage des cartes adverses, canons au Cœur : redoutables quand l’équipage est au complet.',
            'Boarding, plundering enemy cards, cannons at the Heart: fearsome with a full crew.',
        ),
        color: '#7fd6ff',
        glow: 0x3ab0ff,
        font: 'Pirata One',
        tagline: L('À l’abordage !', 'Board them!'),
    },
    {
        id: 'dragons',
        name: L('Dragons', 'Dragons'),
        prefix: 'dr',
        desc: L(
            'Peu de créatures, mais énormes : un dragon seul est plus fort que toute une armée.',
            'Few creatures, but huge: a lone dragon is stronger than a whole army.',
        ),
        color: '#ffb347',
        glow: 0xff7a1a,
        font: 'Grenze Gotisch',
        tagline: L('Un seul suffit.', 'One is enough.'),
    },
];

export const FACTION: Record<Faction, FactionInfo> = Object.fromEntries(FACTIONS.map((f) => [f.id, f])) as Record<
    Faction,
    FactionInfo
>;
export const FACTION_IDS = FACTIONS.map((f) => f.id);
