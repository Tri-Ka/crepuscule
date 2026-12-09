// Extension « Seuils gravés » des Nains : 30 cartes. La pierre se prépare : runes de garde gravées dans les dalles,
// galeries piégées, forges qui arment la relève ; des golems et des canons pour tenir la ligne.
import { builder, hp, grow, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('nains');

Object.assign(NAMES_EN, {
    na_s_rune_garde: 'Ward Rune',
    na_s_eboulis_piege: 'Rigged Rockfall',
    na_s_forge_ardente: 'Blazing Forge',
    na_s_feu_roulant: 'Rolling Fire',
    na_s_bouclier_runique: 'Runic Shield',
    na_s_tonnelet: 'Keg of Ale',
    na_s_carapace_clan: 'Clan Shell',
    na_s_rune_tonnerre: 'Thunder Rune',
    na_apprenti_mineur: 'Apprentice Miner',
    na_porteur_enclume: 'Anvil Bearer',
    na_arbaletrier_barbu: 'Bearded Crossbowman',
    na_graveur_seuils: 'Threshold Carver',
    na_sentinelle_mine: 'Mine Sentry',
    na_mineur_dynamite: 'Dynamite Miner',
    na_forgeron_runes: 'Rune Smith',
    na_garde_plaques: 'Plated Guard',
    na_brasseur_clan: 'Clan Brewer',
    na_enclume_vivante: 'Living Anvil',
    na_canonnier_barbe_grise: 'Greybeard Cannoneer',
    na_golem_pierre_runique: 'Runestone Golem',
    na_brise_roc: 'Rockbreaker',
    na_golem_vapeur: 'Steam Golem',
    na_thane_clan: 'Clan Thane',
    na_runiste_ancien: 'Elder Runecaster',
    na_equipe_mortier: 'Mortar Crew',
    na_gardien_grand_portail: 'Great Gate Warden',
    na_thorgrim: 'Thorgrim Anvilheart',
    na_durnik: 'Durnik, Master of Sealed Runes',
    na_colosse_grimmhald: 'The Colossus of Grimmhald',
    na_baldrek: 'Baldrek the Cannoneer',
});

export const NAINS6: Card[] = [
    // --- sorts ---
    s('rune_garde', 'Rune de garde', 1, 'allySlot', [bless({ hp: 1, armor: true })]),
    s('eboulis_piege', 'Éboulis piégé', 3, 'enemySlot', [trap({ dmg: 3, sleep: true })]),
    s('forge_ardente', 'Forge ardente', 3, 'none', [blessAll({ atk: 1, armor: true })]),
    s('feu_roulant', 'Feu roulant', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),
    s('bouclier_runique', 'Bouclier runique', 1, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 0, hp: 3 }]),
    s('tonnelet', 'Tonnelet de bière', 1, 'ally', [{ t: 'healTarget', n: 3 }, { t: 'buffTarget', atk: 1, hp: 0 }]),
    s('carapace_clan', 'Carapace du clan', 2, 'none', [{ t: 'buffAllies', atk: 0, hp: 1 }]),
    s('rune_tonnerre', 'Rune de tonnerre', 3, 'enemy', [{ t: 'hitTarget', n: 4 }, { t: 'sleepTarget' }]),

    // --- créatures ---
    c('apprenti_mineur', 'Apprenti mineur', 1, 1, 2, { tags: ['nain', 'mineur'], onDeath: [blessOwn({ armor: true })] }),
    c('porteur_enclume', 'Porteur d’enclume', 2, 1, 4, { tags: ['nain', 'forgeron'], kw: ['rempart'] }),
    c('arbaletrier_barbu', 'Arbalétrier barbu', 2, 1, 2, {
        tags: ['nain', 'arbaletrier'],
        kw: ['perforant'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'back' } }],
    }),
    c('graveur_seuils', 'Graveur de seuils', 2, 1, 3, {
        tags: ['nain', 'runiste'],
        onPlay: [blessNear({ atk: 1, hp: 1 })],
    }),
    c('sentinelle_mine', 'Sentinelle de la mine', 2, 2, 4, { tags: ['nain'], sleeps: 'night' }),
    c('mineur_dynamite', 'Mineur à la dynamite', 3, 2, 3, { tags: ['nain', 'mineur'], onPlay: [trapAll({ dmg: 1 })] }),
    c('forgeron_runes', 'Forgeron de runes', 3, 2, 4, {
        tags: ['nain', 'forgeron'],
        onPlay: [blessNear({ atk: 1, armor: true })],
    }),
    c('garde_plaques', 'Garde aux plaques', 3, 2, 4, { tags: ['nain'], kw: ['armure'] }),
    c('brasseur_clan', 'Brasseur du clan', 3, 2, 4, { tags: ['nain'], onPlay: [{ t: 'healHeart', n: 3 }] }),
    c('enclume_vivante', 'Enclume vivante', 3, 2, 5, { tags: ['golem'], grow: [grow('atk', 1, 'day')] }),
    c('canonnier_barbe_grise', 'Canonnier à barbe grise', 4, 3, 4, {
        tags: ['nain', 'artilleur'],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    c('golem_pierre_runique', 'Golem de pierre runique', 4, 3, 7, { tags: ['golem'], kw: ['rempart'] }),
    c('brise_roc', 'Brise-roc', 4, 4, 5, { tags: ['nain', 'mineur'], kw: ['perforant'] }),
    c('golem_vapeur', 'Golem à vapeur', 5, 5, 7, { tags: ['golem'], kw: ['armure'] }),
    c('thane_clan', 'Thane du clan', 5, 4, 6, { tags: ['nain'], onPlay: [blessAll({ atk: 1, hp: 1 })] }),
    c('runiste_ancien', 'Runiste ancien', 5, 3, 6, { tags: ['nain', 'runiste'], onPlay: [blessAll({ armor: true })] }),
    c('equipe_mortier', 'Équipe de mortier', 5, 3, 5, {
        tags: ['nain', 'artilleur'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }, trapAll({ dmg: 1 })],
    }),
    c('gardien_grand_portail', 'Gardien du grand portail', 6, 5, 9, {
        tags: ['nain'],
        kw: ['rempart', 'armure'],
        scaling: [hp(1, { c: 'front' })],
    }),

    // --- légendaires ---
    c('thorgrim', 'Thorgrim Cœur-d’Enclume', 5, 5, 7, {
        tags: ['nain', 'forgeron'],
        kw: ['armure'],
        onPlay: [blessAll({ atk: 1, armor: true })],
    }),
    c('durnik', 'Durnik, Maître des runes scellées', 4, 3, 6, {
        tags: ['nain', 'runiste'],
        onPlay: [trapAll({ atk: -2 })],
    }),
    c('colosse_grimmhald', 'Le Colosse de Grimmhald', 6, 7, 10, { tags: ['golem'], kw: ['rempart', 'armure'] }),
    c('baldrek', 'Baldrek le Canonnier', 6, 5, 7, {
        tags: ['nain', 'artilleur'],
        onPlay: [{ t: 'hitEnemy', n: 4 }, { t: 'hitAllEnemies', n: 1 }],
    }),
];

export const RARITY_NAINS6: Record<string, 'rare' | 'legendaire'> = {
    na_s_forge_ardente: 'rare',
    na_s_feu_roulant: 'rare',
    na_s_rune_tonnerre: 'rare',
    na_forgeron_runes: 'rare',
    na_enclume_vivante: 'rare',
    na_brise_roc: 'rare',
    na_golem_vapeur: 'rare',
    na_thane_clan: 'rare',
    na_runiste_ancien: 'rare',
    na_equipe_mortier: 'rare',
    na_thorgrim: 'legendaire',
    na_durnik: 'legendaire',
    na_colosse_grimmhald: 'legendaire',
    na_baldrek: 'legendaire',
};

/** Tous les nains sont des hommes barbus (jamais de naine). */
export const ART_NAINS6: [string, string][] = [
    ['na_s_rune_garde', 'Rune de garde : gros plan sur une dalle de pierre où une rune bleue gravée s’illumine, le marteau et le burin d’un nain barbu posés à côté.'],
    ['na_s_eboulis_piege', 'Éboulis piégé : des rochers dévalent une pente de montagne sur un groupe d’elfes ennemis qui lèvent les bras, un nain barbu en haut tire sur une corde.'],
    ['na_s_forge_ardente', 'Forge ardente : grande forge naine en pleine activité, des étincelles jaillissent de l’enclume, des haches et des boucliers rougeoyants alignés sur les murs.'],
    ['na_s_feu_roulant', 'Feu roulant : rangée de canons nains sur un rempart de pierre qui tirent tous en même temps, fumée blanche, nains barbus qui se bouchent les oreilles.'],
    ['na_s_bouclier_runique', 'Bouclier runique : un nain barbu lève un bouclier rond gravé de runes qui s’illuminent, une boule de feu ennemie s’écrase dessus et se disperse.'],
    ['na_s_tonnelet', 'Tonnelet de bière : nain barbu blessé, assis sur un rocher, qui boit à même un tonnelet, mousse dans la barbe, l’air soudain ragaillardi.'],
    ['na_s_carapace_clan', 'Carapace du clan : rangée de nains barbus épaule contre épaule, boucliers ronds superposés, seuls leurs casques et leurs barbes dépassent, regards têtus.'],
    ['na_s_rune_tonnerre', 'Rune de tonnerre : une rune dorée explose en éclair sous les pieds d’un troll ennemi, projeté en l’air, sonné, des étoiles autour de la tête.'],
    ['na_apprenti_mineur', 'Apprenti mineur : jeune nain à la barbe courte et rousse, casque à bougie trop grand, il porte une pioche sur l’épaule et sourit fièrement.'],
    ['na_porteur_enclume', 'Porteur d’enclume : nain trapu à barbe tressée qui porte une énorme enclume sur son dos, il avance plié en deux, déterminé, les joues rouges.'],
    ['na_arbaletrier_barbu', 'Arbalétrier barbu : nain à barbe noire qui vise avec une arbalète lourde posée sur un créneau, un œil fermé, la langue coincée au coin de la bouche.'],
    ['na_graveur_seuils', 'Graveur de seuils : vieux nain à barbe blanche agenouillé devant une porte de pierre, il grave une rune au burin avec délicatesse, lunettes sur le nez.'],
    ['na_sentinelle_mine', 'Sentinelle de la mine : nain barbu en armure assis sur un tabouret à l’entrée d’une mine, il somnole appuyé sur sa hache, une lanterne qui faiblit à côté.'],
    ['na_mineur_dynamite', 'Mineur à la dynamite : nain barbu qui allume une mèche de bâton de dynamite avec sa pipe, sourire jusqu’aux oreilles, sourcils déjà roussis.'],
    ['na_forgeron_runes', 'Forgeron de runes : forgeron nain musclé à barbe tressée qui frappe une lame sur l’enclume, chaque coup fait briller une rune bleue sur le métal.'],
    ['na_garde_plaques', 'Garde aux plaques : nain barbu entièrement couvert d’une armure de plaques épaisse, seuls ses yeux et le bout de sa barbe dépassent du heaume, immobile.'],
    ['na_brasseur_clan', 'Brasseur du clan : gros nain jovial à barbe rousse qui remue une cuve de bière avec une pagaie, il goûte la mousse, l’air satisfait.'],
    ['na_enclume_vivante', 'Enclume vivante : petite enclume de fer avec des jambes de pierre et deux yeux lumineux, elle trottine derrière un forgeron nain barbu qui sourit.'],
    ['na_canonnier_barbe_grise', 'Canonnier à barbe grise : vieux nain à longue barbe grise qui allume un canon avec une torche, il se penche en arrière en plissant les yeux.'],
    ['na_golem_pierre_runique', 'Golem de pierre runique : golem massif fait de blocs de granit gravés de runes bleues lumineuses, il plante ses poings dans le sol, immobile comme un rempart.'],
    ['na_brise_roc', 'Brise-roc : nain barbu musclé qui fend un rocher géant d’un coup de masse, des éclats volent, effort intense, veines saillantes.'],
    ['na_golem_vapeur', 'Golem à vapeur : golem de cuivre et de fer couvert de tuyaux qui crachent de la vapeur, une chaudière brille dans son torse, un nain barbu pilote sur son épaule.'],
    ['na_thane_clan', 'Thane du clan : seigneur nain à barbe tressée d’anneaux d’or, debout dans une grande salle, il lève sa chope pour porter un toast à ses guerriers.'],
    ['na_runiste_ancien', 'Runiste ancien : nain très âgé à barbe blanche qui touche le sol, des runes s’allument en cercle tout autour de lui, regard grave et concentré.'],
    ['na_equipe_mortier', 'Équipe de mortier : trois nains barbus autour d’un mortier trapu, l’un glisse un obus, un autre allume, le troisième regarde en l’air avec une longue-vue.'],
    ['na_gardien_grand_portail', 'Gardien du grand portail : nain colossal à barbe noire en armure complète devant une porte de forteresse gigantesque, hache et bouclier, regard inflexible.'],
    ['na_thorgrim', 'Thorgrim Cœur-d’Enclume : forgeron nain légendaire au torse nu couvert de cicatrices, barbe en feu de forge, il tient un marteau runique qui brille, regard ardent.'],
    ['na_durnik', 'Durnik, Maître des runes scellées : vieux nain à barbe blanche immense, il tient un livre de pierre ouvert, des chaînes de runes violettes s’enroulent autour de lui.'],
    ['na_colosse_grimmhald', 'Le Colosse de Grimmhald : golem de pierre gigantesque gardien d’une cité naine, il surplombe le pont d’entrée, des nains barbus minuscules passent entre ses pieds.'],
    ['na_baldrek', 'Baldrek le Canonnier : nain barbu borgne à bandeau, assis à califourchon sur un énorme canon de bronze, il allume la mèche avec un sourire féroce.'],
];
