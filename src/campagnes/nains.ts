// Campagne « Les Profondeurs » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'nains',
    version: 1,
    faction: 'nains',
    title: {
        fr: 'Les Profondeurs',
        en: 'The Deeps',
    },
    pitch: {
        fr: 'Sauvez le clan et la montagne des flammes venues des profondeurs.',
        en: 'Save the clan and the mountain from flames rising out of the deep.',
    },
    map: 'carte_hist_nains',
    titleReward: {
        fr: 'Cœur de la montagne',
        en: 'Heart of the Mountain',
    },
    heroes: ['na_brunhilde', 'na_helga', 'na_runa'],
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Il n’y a presque plus de minerai sous la montagne, et les greniers du clan se vident. Les repas sont de plus en plus maigres, et même les forges s’arrêtent faute de métal.',
                en: 'There is almost no ore left under the mountain, and the clan’s granaries are emptying. Meals grow thinner and thinner, and even the forges are stopping for lack of metal.',
            },
            img: 'hist_nains_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le Haut-roi Durgan ordonne de creuser plus profond que jamais. Les mineurs espèrent trouver de quoi acheter du grain avant l’hiver.',
                en: 'High King Durgan orders his people to dig deeper than ever before. The miners hope to find enough to buy grain before winter.',
            },
            img: 'hist_nains_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Mais au fond des nouvelles galeries, la roche s’ouvre et des démons en sortent. Les flammes chassent aussi les Sauriens de leurs grottes, et ils accusent les Nains. Runar, graveur de runes, descend avec le maître de forge Bardin pour sauver les mineurs.',
                en: 'But at the bottom of the new tunnels, the rock splits open and demons pour out. The flames also drive the Saurians from their caves, and they blame the dwarves. Runar, a rune carver, goes down with the forge master Bardin to save the miners.',
            },
            img: 'hist_nains_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_nains_1',
            title: {
                fr: 'Les galeries nouvelles',
                en: 'The New Tunnels',
            },
            pitch: {
                fr: 'Repoussez les premiers démons et sauvez les mineurs pris au piège.',
                en: 'Drive back the first demons and save the trapped miners.',
            },
            tale: {
                fr: 'Runar et Bardin descendent les marches taillées par les dernières équipes de mineurs. Les lampes abandonnées fument encore et une odeur de soufre a remplacé celle du métal. Les mineurs sont coincés au fond de la galerie. Entre eux et les secours, la démoniste Malva et ses diablotins.',
                en: 'Runar and Bardin go down the steps cut by the last mining crews. Abandoned lamps are still smoking, and a smell of sulfur has replaced the smell of metal. The miners are trapped at the bottom of the tunnel. Between them and their rescuers stand the warlock Malva and her imps.',
            },
            img: 'hist_nains_ch1',
            foe: 'de_malva',
            before: [
                {
                    who: 'de_malva',
                    text: {
                        fr: 'Vos mineurs ont ouvert une porte. Mes diablotins vont s’y engouffrer.',
                        en: 'Your miners opened a door. My imps will pour through it.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Ils sont coincés derrière toi. Laisse-nous les sortir de là.',
                        en: 'They are trapped behind you. Let us get them out.',
                    },
                },
                {
                    who: 'de_malva',
                    text: {
                        fr: 'Et renoncer à cette galerie ? Elle mène tout droit à vos greniers.',
                        en: 'And give up this tunnel? It leads straight to your granaries.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Nos greniers sont vides. Notre peuple meurt déjà de faim.',
                        en: 'Our granaries are empty. Our people are already starving.',
                    },
                },
                {
                    who: 'de_malva',
                    text: {
                        fr: 'Alors mes diablotins dévoreront les vôtres !',
                        en: 'Then my imps will devour your people!',
                    },
                },
            ],
            win: {
                who: 'de_malva',
                text: {
                    fr: 'Prenez vos mineurs. Il y a bien d’autres passages.',
                    en: 'Take your miners. There are plenty of other ways in.',
                },
            },
            lose: {
                who: 'de_malva',
                text: {
                    fr: 'Une galerie de plus pour mes démons !',
                    en: 'One more tunnel for my demons!',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Runar et Bardin ramènent les mineurs à la surface. Sous les décombres, Runar, graveur de runes, remarque une pierre ancienne couverte de signes. Quelqu’un les a effacés à coups de marteau.',
                        en: 'Runar and Bardin bring the miners back up. Under the rubble, Runar, a rune carver, notices an ancient stone covered in signs. Someone has hammered them away.',
                    },
                    img: 'hist_nains_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_nains_1',
            pos: {
                x: 0.16,
                y: 0.7,
            },
        },
        {
            id: 'hist_nains_2',
            title: {
                fr: 'Les grottes chaudes',
                en: 'The Warm Caves',
            },
            pitch: {
                fr: 'Ouvrez une route aux familles naines à travers les grottes des Sauriens.',
                en: 'Open a road for the dwarven families through the Saurian caves.',
            },
            tale: {
                fr: 'Les démons montent dans la cité et les familles naines doivent fuir. La seule route passe par les grottes chaudes des Sauriens, qui ont eux aussi été chassés de chez eux par les flammes. Dans la vapeur, Sssak, chasseur de venin, barre le passage.',
                en: 'The demons are climbing into the city and the dwarven families must flee. The only road runs through the warm caves of the Saurians, who were also driven from their homes by the flames. In the steam, Sssak, the venom hunter, blocks the way.',
            },
            img: 'hist_nains_ch2',
            foe: 'sa_sssak',
            before: [
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Vos pioches ont réveillé ce feu et chassé les miens de leurs grottes. Vous ne passerez pas.',
                        en: 'Your picks woke this fire and drove my people from their caves. You will not pass.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Nos familles fuient les mêmes flammes que les vôtres. Laisse-les traverser.',
                        en: 'Our families are fleeing the same flames as yours. Let them through.',
                    },
                },
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Les miennes ont perdu leurs nids. Qui leur ouvrira un chemin, à elles ?',
                        en: 'Mine have lost their nests. Who will open a road for them?',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Nous partagerons la route. Mais nous ne pouvons pas rester ici.',
                        en: 'We will share the road. But we cannot stay here.',
                    },
                },
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Alors avance, et voyons si ton marteau résiste au venin.',
                        en: 'Then come forward, and let us see if your hammer can stand the venom.',
                    },
                },
            ],
            win: {
                who: 'sa_sssak',
                text: {
                    fr: 'Je laisse passer vos petits. Les miens viennent avec eux.',
                    en: 'I will let your little ones through. Mine are coming with them.',
                },
            },
            lose: {
                who: 'sa_sssak',
                text: {
                    fr: 'Les miens trouveront un refuge avant les vôtres.',
                    en: 'My people will find shelter before yours.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Nains et Sauriens s’enfuient ensemble par un étroit passage. Hrolf, le guerrier, couvre leur retraite. Derrière eux, la chaleur fend la roche et toute la cité tremble.',
                        en: 'Dwarves and Saurians escape together through a narrow passage. Hrolf, the warrior, covers their retreat. Behind them, the heat splits the rock and the whole city shakes.',
                    },
                    img: 'hist_nains_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_nains_2',
            pos: {
                x: 0.34,
                y: 0.38,
            },
        },
        {
            id: 'hist_nains_3',
            title: {
                fr: 'Le pont des forges',
                en: 'The Forge Bridge',
            },
            pitch: {
                fr: 'Défendez le pont des forges avant que la cité soit coupée en deux.',
                en: 'Defend the forge bridge before the city is cut in two.',
            },
            tale: {
                fr: 'Les forges du clan sont reliées au reste de la cité par un seul pont de pierre. Si les démons le prennent, la cité sera coupée en deux. Sur le pont, les forgerons empilent des lingots pour se faire un rempart. En face, le seigneur démon Azrak s’avance.',
                en: 'The clan’s forges are linked to the rest of the city by a single stone bridge. If the demons take it, the city will be cut in two. On the bridge, the smiths stack ingots to make a wall. Across from them, the demon lord Azrak steps forward.',
            },
            img: 'hist_nains_ch3',
            foe: 'de_azrak',
            before: [
                {
                    who: 'de_azrak',
                    text: {
                        fr: 'Vos forges sont belles. Je vais les prendre pour les miens.',
                        en: 'Your forges are beautiful. I am taking them for my people.',
                    },
                },
                {
                    who: 'na_durgan',
                    text: {
                        fr: 'Elles nourrissent le clan depuis des siècles. Tu n’en auras pas une enclume.',
                        en: 'They have fed the clan for centuries. You will not get a single anvil.',
                    },
                },
                {
                    who: 'de_azrak',
                    text: {
                        fr: 'La chose qui dort en bas s’éveille. Même mes flammes la craignent.',
                        en: 'The thing sleeping below is waking up. Even my flames fear it.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Alors aide-nous à refermer le passage.',
                        en: 'Then help us close the passage.',
                    },
                },
                {
                    who: 'de_azrak',
                    text: {
                        fr: 'Je préfère régner sur ce qui restera de vous.',
                        en: 'I would rather rule over whatever is left of you.',
                    },
                },
            ],
            win: {
                who: 'de_azrak',
                text: {
                    fr: 'Gardez vos forges. La chose d’en bas vous les prendra bientôt.',
                    en: 'Keep your forges. The thing below will take them from you soon.',
                },
            },
            lose: {
                who: 'de_azrak',
                text: {
                    fr: 'Ces enclumes sont à moi, maintenant.',
                    en: 'These anvils are mine now.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le pont tient, mais des forgerons restent en arrière pour ralentir les démons. Runar assemble les morceaux de la pierre effacée : c’était un sceau, posé par les ancêtres pour garder quelque chose enfermé. Pour comprendre, il lui faut le registre des premières mines.',
                        en: 'The bridge holds, but some smiths stay behind to slow the demons. Runar fits the pieces of the scratched-out stone together: it was a seal, laid by the ancestors to keep something locked away. To understand it, he needs the register of the first mines.',
                    },
                    img: 'hist_nains_scene3',
                },
            ],
            reward: {
                gems: 100,
                card: 'na_marteau_braise',
            },
            trophy: 'tr_hist_nains_3',
            pos: {
                x: 0.5,
                y: 0.64,
            },
        },
        {
            id: 'hist_nains_4',
            title: {
                fr: 'Les archives enfouies',
                en: 'The Buried Archives',
            },
            pitch: {
                fr: 'Retrouvez les archives des premières mines avant que les galeries s’effondrent.',
                en: 'Find the archives of the first mines before the tunnels collapse.',
            },
            tale: {
                fr: 'Runar emporte la pierre du sceau et prend la route des anciennes galeries avec Hrolf. Les archives des premières mines y sont enfouies, mais les Sauriens chassés de leurs grottes s’y sont réfugiés avec leurs œufs. Leur chamane, Ixa, refuse de laisser entrer d’autres Nains.',
                en: 'Runar takes the seal stone and heads for the old tunnels with Hrolf. The archives of the first mines are buried there, but the Saurians driven from their caves have taken refuge there with their eggs. Their shaman, Ixa, refuses to let any more dwarves in.',
            },
            img: 'hist_nains_ch4',
            foe: 'sa_ixa',
            before: [
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Vos galeries ont livré nos grottes au feu. Je ne vous laisserai pas nos derniers abris.',
                        en: 'Your tunnels delivered our caves to the fire. I will not give you our last shelters.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Les archives disent peut-être comment arrêter ces flammes.',
                        en: 'The archives may tell us how to stop these flames.',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Vos promesses n’ont pas protégé nos œufs.',
                        en: 'Your promises did not protect our eggs.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Ni nos enfants. Si nous échouons, le feu montera jusqu’au monde d’en haut.',
                        en: 'Nor our children. If we fail, the fire will climb to the world above.',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Alors montrez-moi que vous êtes capables de protéger quelqu’un.',
                        en: 'Then show me you are able to protect someone.',
                    },
                },
            ],
            win: {
                who: 'sa_ixa',
                text: {
                    fr: 'Je vous mène aux archives. Ensuite, vous écouterez ce que les miens ont perdu.',
                    en: 'I will take you to the archives. Then you will listen to what my people have lost.',
                },
            },
            lose: {
                who: 'sa_ixa',
                text: {
                    fr: 'Mes petits ne risqueront pas leur vie pour vos secrets.',
                    en: 'My little ones will not risk their lives for your secrets.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les registres disent la vérité : le Haut-roi Durgan a fait briser le sceau des ancêtres pour atteindre un filon d’or et acheter du grain au clan. Devant Bardin, il avoue tout. Runar sait regraver le sceau, mais quelqu’un devra retenir la Chose pendant qu’il travaille.',
                        en: 'The records tell the truth: High King Durgan had the ancestors’ seal broken to reach a vein of gold and buy grain for the clan. Before Bardin, he confesses everything. Runar knows how to carve the seal again, but someone will have to hold the Thing back while he works.',
                    },
                    img: 'hist_nains_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_nains_4',
            pos: {
                x: 0.68,
                y: 0.32,
            },
        },
        {
            id: 'hist_nains_5',
            title: {
                fr: 'Sous la montagne',
                en: 'Beneath the Mountain',
            },
            pitch: {
                fr: 'Descendez jusqu’au foyer des flammes et refermez la brèche.',
                en: 'Go down to the heart of the flames and close the breach.',
            },
            tale: {
                fr: 'Graveurs, guerriers et Sauriens descendent ensemble jusqu’à la brèche. Durgan marche parmi eux, en silence, la couronne sur la tête. Au fond, la roche s’ouvre sur un œil immense : Tharok, la Chose sous la montagne, qui remonte vers le monde.',
                en: 'Carvers, warriors and Saurians go down to the breach together. Durgan walks among them in silence, his crown on his head. At the bottom, the rock opens onto an enormous eye: Tharok, the Thing Beneath the Mountain, rising toward the world.',
            },
            img: 'hist_nains_ch5',
            foe: 'de_tharok',
            heart: 15,
            mana: 2,
            before: [
                {
                    who: 'de_tharok',
                    text: {
                        fr: 'La pierre s’est ouverte. Je monterai jusqu’à votre ciel.',
                        en: 'The stone has opened. I will climb all the way to your sky.',
                    },
                },
                {
                    who: 'na_durgan',
                    text: {
                        fr: 'J’ai brisé le sceau pour nourrir mon peuple. Je ne laisserai pas ma faute détruire le monde.',
                        en: 'I broke the seal to feed my people. I will not let my mistake destroy the world.',
                    },
                },
                {
                    who: 'de_tharok',
                    text: {
                        fr: 'Ton peuple avait faim, et il m’a réveillé. Maintenant, c’est moi qui ai faim.',
                        en: 'Your people were hungry, and they woke me. Now I am the one who is hungry.',
                    },
                },
                {
                    who: 'na_runa',
                    text: {
                        fr: 'Bardin, tiens la ligne. Ixa, protège les graveurs.',
                        en: 'Bardin, hold the line. Ixa, protect the carvers.',
                    },
                },
                {
                    who: 'de_tharok',
                    text: {
                        fr: 'Gravez donc. Je brûlerai vos mains avant la dernière rune.',
                        en: 'Carve away. I will burn your hands before the last rune.',
                    },
                },
            ],
            win: {
                who: 'de_tharok',
                text: {
                    fr: 'La pierre se referme… Mais un jour, je reviendrai.',
                    en: 'The stone is closing… But one day, I will return.',
                },
            },
            lose: {
                who: 'de_tharok',
                text: {
                    fr: 'La montagne sera mon premier repas.',
                    en: 'The mountain will be my first meal.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'na_rempart_profondeurs',
                title: true,
                heroes: ['na_runa'],
            },
            trophy: 'tr_hist_nains_5',
            pos: {
                x: 0.84,
                y: 0.6,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Durgan retient Tharok dans la brèche pendant que Runar regrave le sceau. Il reste de l’autre côté quand la pierre se referme : le roi donne sa vie pour réparer sa faute.',
                en: 'Durgan holds Tharok in the breach while Runar carves the seal again. He stays on the other side when the stone closes: the king gives his life to make up for his mistake.',
            },
            img: 'hist_nains_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Bardin fait graver la vérité sur la porte de la cité. Les Nains aident les Sauriens à reprendre leurs grottes et partagent avec eux leurs maigres réserves. Ce n’est pas de l’amitié : les Nains leur doivent bien ça. Les deux peuples rouvrent les routes vers la surface, mais chacun reste chez soi.',
                en: 'Bardin has the truth carved on the city gate. The Dwarves help the Saurians take back their caves and share their meagre stores with them. It is not friendship: the Dwarves owe them that much. The two peoples reopen the roads to the surface, but each stays in its own home.',
            },
            img: 'hist_nains_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Au premier repas commun, Hrolf réclame une plus grosse portion. Ixa lui tend une petite cuillère : les réserves devront durer.',
                en: 'At the first shared meal, Hrolf asks for a bigger helping. Ixa hands him a small spoon: their stores must last.',
            },
            img: 'hist_nains_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
