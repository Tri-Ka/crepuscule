// Campagne « La Course au Léviathan » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'pirates',
    version: 1,
    faction: 'pirates',
    title: {
        fr: 'La Course au Léviathan',
        en: 'The Race for the Leviathan',
    },
    pitch: {
        fr: 'Le Léviathan remonte une fois par siècle. Quatre flottes le chassent. Barbe-Grise veut le harponner le premier.',
        en: 'The Leviathan surfaces once a century. Four fleets are hunting it. Greybeard wants to harpoon it first.',
    },
    map: 'carte_hist_pirates',
    titleReward: {
        fr: 'Pilleur des marées',
        en: 'Raider of the Tides',
    },
    heroes: ['pi_barbe_grise', 'pi_malo'],
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Une fois par siècle, le Léviathan remonte des abysses. Selon la légende, qui le harponne commande les mers. À Port-Franc, chaque peuple arme ses navires pour la guerre.',
                en: 'Once a century, the Leviathan rises from the abyss. Legend holds that whoever harpoons it commands the seas. In Freeport, every people arms its ships for war.',
            },
            img: 'hist_pirates_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Malo l’Étale a passé dix ans à relever les remous, les bancs de poissons en fuite et les routes des baleines. Sur sa carte, une seule croix : la Fosse aux Cloches, où le monstre remontera dans cinq jours. Barbe-Grise l’écoute, puis vole le navire le plus rapide du port, le Fend-Marée.',
                en: 'Malo Slackwater spent ten years charting eddies, fleeing shoals and the paths of whales. His chart bears a single cross: the Bell Deep, where the monster will rise in five days. Graybeard listens, then steals the fastest ship in port, the Tidecutter.',
            },
            img: 'hist_pirates_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le Fend-Marée quitte Port-Franc de nuit, sans payer la taverne. Quatre flottes suivent la même route : Sauriens, morts, fées et démons. Barbe-Grise sait qu’il ne sera pas le plus rapide. Il compte donc couler ses rivaux en route.',
                en: 'The Tidecleaver leaves Freeport by night, without paying the tavern. Four fleets follow the same route: Saurians, dead, fairies and demons. Greybeard knows he won’t be the fastest. So he plans to sink his rivals on the way.',
            },
            img: 'hist_pirates_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_pirates_1',
            title: {
                fr: 'La Passe des mangroves',
                en: 'The Mangrove Pass',
            },
            pitch: {
                fr: 'Forcez la passe avant que les pirogues des Sauriens ne la ferment.',
                en: 'Force the pass before the Saurian canoes close it.',
            },
            tale: {
                fr: 'Le chemin le plus court vers la Fosse traverse les mangroves des Sauriens. Le Léviathan est leur ancêtre sacré ; ils mourront pour empêcher qu’on le harponne. Leurs pirogues-tortues barrent déjà le chenal, et la marée baisse : dans une heure, aucune coque ne pourra passer.',
                en: 'The shortest route to the Deep crosses the Saurians’ mangroves. The Leviathan is their sacred ancestor; they will die to keep it from the harpoon. Their turtle canoes already block the channel, and the tide is falling: in an hour, no hull will pass.',
            },
            img: 'hist_pirates_ch1',
            foe: 'sa_sssak',
            before: [
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Le Grand Serpent est notre ancêtre. Personne ne le harponnera.',
                        en: 'The Great Serpent is our ancestor. No one will harpoon him.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Je vais le harponner, que ça te plaise ou non.',
                        en: 'I’m going to harpoon him, whether you like it or not.',
                    },
                },
                {
                    who: 'pi_malo',
                    text: {
                        fr: 'La marée descend. Si nous ne passons pas maintenant, le détour nous coûte deux jours.',
                        en: 'The tide is falling. If we do not pass now, the detour will cost us two days.',
                    },
                },
            ],
            win: {
                who: 'sa_sssak',
                text: {
                    fr: 'Passe. L’Ancêtre se défendra seul, comme il l’a toujours fait.',
                    en: 'Pass, then. The Ancestor will defend itself, as it always has.',
                },
            },
            lose: {
                who: 'sa_sssak',
                text: {
                    fr: 'Ton navire va couler ici.',
                    en: 'Your ship will sink here.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Pour ralentir les Sauriens, Barbe-Grise leur laisse deux caisses de vivres et un tonneau de rhum coupé à l’eau de mer. Quand ils découvrent la tromperie, le Fend-Marée a une journée d’avance. Mais les Sauriens ne lui pardonneront jamais.',
                        en: 'To slow the Saurians down, Greybeard leaves them two crates of supplies and a barrel of rum cut with seawater. By the time they discover the trick, the Tidecleaver is a day ahead. But the Saurians will never forgive him.',
                    },
                    img: 'hist_pirates_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_pirates_1',
            pos: {
                x: 0.15,
                y: 0.61,
            },
        },
        {
            id: 'hist_pirates_2',
            title: {
                fr: 'Le Galion des noyés',
                en: 'The Drowned Galleon',
            },
            pitch: {
                fr: 'Rattrapez le galion des morts, qui file sans vent, et volez son livre de bord.',
                en: 'Catch the dead men’s galleon, which sails without wind, and steal its logbook.',
            },
            tale: {
                fr: 'Le deuxième jour, un galion couvert d’algues double le Fend-Marée en silence, les voiles déchirées, alors qu’il n’y a pas un souffle de vent. Sire Osric s’est noyé ici avec son équipage il y a cent ans, en chassant le Léviathan. Il veut finir cette chasse. Malo veut son livre de bord : tous les courants de l’archipel y sont notés.',
                en: 'On the second day, a seaweed-covered galleon silently overtakes the Tidecleaver, its sails torn, though there is not a breath of wind. Sir Osric drowned here with his crew a hundred years ago, hunting the Leviathan. He wants to finish that hunt. Malo wants his logbook: every current in the archipelago is written in it.',
            },
            img: 'hist_pirates_ch2',
            foe: 'sq_osric',
            before: [
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Il y a cent ans, le Léviathan nous a tous noyés. Je veux ma revanche.',
                        en: 'A hundred years ago, the Leviathan drowned us all. I want my revenge.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Nous tuer ne rendra pas la paix à tes hommes, Osric.',
                        en: 'Killing us won’t give your men peace, Osric.',
                    },
                },
                {
                    who: 'pi_malo',
                    text: {
                        fr: 'Son livre de bord. Il nous faut ces courants pour atteindre la Fosse.',
                        en: 'His logbook. We need those currents to reach the Deep.',
                    },
                },
            ],
            win: {
                who: 'sq_osric',
                text: {
                    fr: 'Prends mon livre. Mais nous, nous resterons en mer pour toujours.',
                    en: 'Take my book. But we will stay at sea forever.',
                },
            },
            lose: {
                who: 'sq_osric',
                text: {
                    fr: 'Votre équipage ramera avec le mien, pour toujours.',
                    en: 'Your crew will row with mine, forever.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Malo grimpe le long de la coque et redescend avec le livre de bord d’Osric. Les courants y sont tracés à l’encre bleue, heure par heure. Sans son livre, le galion se perd dans la brume, avec ses morts à bord.',
                        en: 'Malo climbs up the hull and comes back down with Osric’s logbook. The currents are drawn in blue ink, hour by hour. Without its book, the galleon loses its way in the fog, with its dead aboard.',
                    },
                    img: 'hist_pirates_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_pirates_2',
            pos: {
                x: 0.32,
                y: 0.38,
            },
        },
        {
            id: 'hist_pirates_3',
            title: {
                fr: 'Les Feux follets',
                en: 'The Will-o’-the-Wisps',
            },
            pitch: {
                fr: 'Déjouez les fées, qui allument de faux feux pour envoyer les navires sur les récifs.',
                en: 'Outwit the fairies, who light false fires to lure ships onto the reefs.',
            },
            tale: {
                fr: 'Les fées ne veulent pas qu’un seul peuple commande la mer. Pic, un lutin magicien, allume de fausses lumières pour envoyer les navires sur les récifs. Deux navires y ont déjà coulé. Barbe-Grise fait éteindre les lanternes et suit les courants du livre d’Osric.',
                en: 'The fairies do not want any one people to rule the sea. Pic, a sprite magician, lights false lights to send ships onto the reefs. Two ships have already sunk there. Greybeard has the lanterns put out and follows the currents in Osric’s book.',
            },
            img: 'hist_pirates_ch3',
            foe: 'fe_pic',
            before: [
                {
                    who: 'fe_pic',
                    text: {
                        fr: 'Celui qui harponnera ce serpent fera de nous tous ses esclaves.',
                        en: 'Whoever harpoons that serpent will make slaves of us all.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Si je renonce, un autre le prendra. Écarte-toi.',
                        en: 'If I yield, another will take it. Stand aside.',
                    },
                },
                {
                    who: 'pi_malo',
                    text: {
                        fr: 'Ses lumières dérivent avec nous. Les vraies balises restent immobiles.',
                        en: 'His lights drift with us. The true beacons remain still.',
                    },
                },
            ],
            win: {
                who: 'fe_pic',
                text: {
                    fr: 'Prenez cette lumière. Elle vous montrera les vraies balises. Et partez loin de chez nous.',
                    en: 'Take this light. It will show you the real beacons. And go far away from our home.',
                },
            },
            lose: {
                who: 'fe_pic',
                text: {
                    fr: 'Suivez mes lumières jusqu’aux récifs, et coulez.',
                    en: 'Follow my lights to the reefs, and sink.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Barbe-Grise enferme une des lumières de Pic dans une lanterne. Avec elle, on ne voit plus que les vraies balises. Devant le Fend-Marée, les fausses lumières s’éteignent une à une.',
                        en: 'Greybeard shuts one of Pic’s lights inside a lantern. With it, only the real beacons can be seen. Ahead of the Tidecleaver, the false lights go out one by one.',
                    },
                    img: 'hist_pirates_scene3',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_pirates_3',
            pos: {
                x: 0.5,
                y: 0.61,
            },
        },
        {
            id: 'hist_pirates_4',
            title: {
                fr: 'Le Navire de feu',
                en: 'The Fire Ship',
            },
            pitch: {
                fr: 'Sabotez le navire des démons, le plus rapide de la course, avant qu’il prenne la mer.',
                en: 'Sabotage the demons’ ship, the fastest in the race, before it puts to sea.',
            },
            tale: {
                fr: 'Il ne reste qu’un rival : le navire de feu de Vesper, une coque de fer chauffée au rouge qui avance sans voiles ni rameurs. Il attend au pied de la forteresse des démons. Barbe-Grise et Malo y vont en chaloupe, de nuit, avec un tonneau de poudre pour le faire sauter.',
                en: 'Only one rival remains: Vesper’s fire ship, a red-hot iron hull that moves without sails or oars. It waits at the foot of the demon fortress. Greybeard and Malo row there by night, with a barrel of powder to blow it up.',
            },
            img: 'hist_pirates_ch4',
            foe: 'de_vesper',
            before: [
                {
                    who: 'de_vesper',
                    text: {
                        fr: 'Des pirates dans ma forteresse ? Vos corps finiront dans mes chaudières.',
                        en: 'Pirates in my fortress? Your bodies will end up in my boilers.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Ton navire ne prendra pas la mer. Ce tonneau de poudre va le faire sauter.',
                        en: 'Your ship won’t sail. This barrel of powder will blow it up.',
                    },
                },
                {
                    who: 'pi_malo',
                    text: {
                        fr: 'La mèche est courte. Rejoins la chaloupe.',
                        en: 'The fuse is short. We must reach the boat now.',
                    },
                },
            ],
            win: {
                who: 'de_vesper',
                text: {
                    fr: 'Mon navire coule. Mais le Léviathan, lui, vous tuera.',
                    en: 'My ship is sinking. But the Leviathan will kill you.',
                },
            },
            lose: {
                who: 'de_vesper',
                text: {
                    fr: 'Jetez-les dans les chaudières.',
                    en: 'Throw them into the boilers.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La chaloupe s’éloigne pendant que le navire de feu coule dans un nuage de vapeur. Derrière eux, la forteresse sonne l’alarme. Devant eux, plus personne jusqu’à la Fosse aux Cloches, où quelque chose d’immense remonte.',
                        en: 'The longboat pulls away as the fire ship sinks in a cloud of steam. Behind them, the fortress sounds the alarm. Ahead, no one is left between them and the Bell Trench, where something huge is rising.',
                    },
                    img: 'hist_pirates_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_pirates_4',
            pos: {
                x: 0.68,
                y: 0.3,
            },
        },
        {
            id: 'hist_pirates_5',
            title: {
                fr: 'La Fosse aux Cloches',
                en: 'The Bell Deep',
            },
            pitch: {
                fr: 'Harponnez le Léviathan pendant qu’il est à la surface. Il ne remonte qu’une fois par siècle.',
                en: 'Harpoon the Leviathan while it is on the surface. It only rises once a century.',
            },
            tale: {
                fr: 'Au cinquième jour, la mer bouillonne au-dessus de la Fosse et les cloches des épaves sonnent seules, dans les profondeurs. Le Léviathan surgit, plus long que l’archipel n’est large. Barbe-Grise monte à la proue du Fend-Marée, harpon en main. Il n’aura qu’un essai.',
                en: 'On the fifth day, the sea boils above the Deep and the bells of the wrecks ring unaided in the depths. The Leviathan rises, longer than the archipelago is wide. Graybeard climbs to the Tidecutter’s bow, harpoon in hand. He will get one try.',
            },
            img: 'hist_pirates_ch5',
            foe: 'sa_leviathan',
            heart: 18,
            mana: 1,
            before: [
                {
                    who: 'sa_leviathan',
                    text: {
                        fr: 'Cent ans de sommeil, et vous venez encore me harponner.',
                        en: 'A hundred years of sleep, and you come to harpoon me again.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Je suis capitaine. Je veux commander la mer.',
                        en: 'I’m a captain. I want to rule the sea.',
                    },
                },
                {
                    who: 'pi_malo',
                    text: {
                        fr: 'Vise derrière la tête : les écailles y sont plus fines.',
                        en: 'Aim behind the head: the scales are thinner in that place.',
                    },
                },
            ],
            win: {
                who: 'sa_leviathan',
                text: {
                    fr: 'Ton harpon tient… Accroche-toi, capitaine. Je vais te montrer ce que cache la mer.',
                    en: 'Your harpoon holds… Hang on, captain. I will show you what the sea hides.',
                },
            },
            lose: {
                who: 'sa_leviathan',
                text: {
                    fr: 'Rentre chez toi compter tes morts.',
                    en: 'Go home and count your dead.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'pi_fend_maree',
                title: true,
                heroes: ['pi_malo'],
            },
            trophy: 'tr_hist_pirates_5',
            pos: {
                x: 0.84,
                y: 0.55,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Le harpon tient. Le Léviathan plonge et traverse les mers en tirant le Fend-Marée derrière lui. Pendant trois jours, l’équipage s’accroche pour survivre, le long de côtes qui ne sont sur aucune carte.',
                en: 'The harpoon holds. The Leviathan dives and crosses the seas, dragging the Tidecleaver behind it. For three days, the crew hangs on to survive, along coasts that are on no map.',
            },
            img: 'hist_pirates_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le monstre s’arrête enfin devant sa grotte, pleine d’or et d’épaves. La légende avait raison, en un sens : Barbe-Grise sait maintenant où se trouve le trésor de toutes les mers. Les pirates repartent les cales pleines, et le Léviathan blessé replonge pour cent ans.',
                en: 'The monster finally stops in front of its cave, full of gold and wrecks. The legend was right, in a way: Greybeard now knows where the treasure of all the seas lies. The pirates leave with full holds, and the wounded Leviathan dives back down for a hundred years.',
            },
            img: 'hist_pirates_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'À Port-Franc, Barbe-Grise paie la taverne et rend le Fend-Marée à son propriétaire. Il le lui vole de nouveau le lendemain.',
                en: 'In Freeport, Graybeard pays the tavern and returns the Tidecutter to its owner. He steals it from him again the next day.',
            },
            img: 'hist_pirates_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
