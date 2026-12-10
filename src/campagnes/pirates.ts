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
        fr: 'Le Léviathan remonte une fois par siècle : quatre flottes le chassent, et Barbe-Grise veut arracher la mer à leurs maîtres.',
        en: 'The Leviathan rises once a century: four fleets hunt it, and Graybeard means to wrest the sea from its masters.',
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
                fr: 'Le Fend-Marée quitte Port-Franc de nuit, sans payer la taverne. Quatre flottes suivent la même route : Sauriens, morts, fées et démons. Barbe-Grise sait qu’il ne sera pas le plus rapide ; il compte laisser ses rivaux derrière lui, brisés.',
                en: 'The Tidecutter leaves Freeport by night, without paying the tavern. Four fleets follow the same course: Saurians, the dead, fairies and demons. Graybeard knows he will not be the fastest; he means to leave his rivals broken behind him.',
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
                        fr: 'Le Grand Serpent est notre ancêtre. Nul ne lui enfoncera du fer dans le dos.',
                        en: 'The Great Serpent is our ancestor. None shall drive iron into its back.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Je prendrai ses mers, même au prix de son sang.',
                        en: 'I will take its seas, at its own cost.',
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
                    fr: 'Tes planches atteindront la Fosse, pas toi.',
                    en: 'Your planks will reach the Deep, not you.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Pour retarder leurs poursuivants, Barbe-Grise laisse aux Sauriens deux caisses de vivres et un tonneau de rhum coupé à l’eau de mer. Quand ils découvrent la tromperie, le Fend-Marée a une journée d’avance ; la haine, elle, demeure.',
                        en: 'To delay pursuit, Graybeard leaves the Saurians two crates of food and a barrel of rum cut with seawater. By the time they discover the deceit, the Tidecutter is a day ahead; their hatred will endure.',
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
                fr: 'Au deuxième jour, un galion couvert d’algues double le Fend-Marée en silence, voiles déchirées, sans un souffle de vent. Sire Osric s’est noyé ici avec son équipage, il y a cent ans, en chassant le Léviathan. Il veut achever cette chasse. Malo convoite son livre de bord : tous les courants de l’archipel y figurent.',
                en: 'On the second day, a weed-covered galleon silently overtakes the Tidecutter, its sails torn, without a breath of wind. Sir Osric drowned here with his crew a hundred years ago, hunting the Leviathan. He means to finish the hunt. Malo covets his logbook: it records every current in the archipelago.',
            },
            img: 'hist_pirates_ch2',
            foe: 'sq_osric',
            before: [
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Il y a cent ans, le Léviathan nous a tous envoyés par le fond. Je lui dois cette mort.',
                        en: 'A hundred years ago, the Leviathan sent us all to the bottom. I owe it that death.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Tes morts ne retrouveront pas le repos en nous entraînant avec eux, Osric.',
                        en: 'Your dead will find no rest by dragging us down with them, Osric.',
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
                    fr: 'Prends mon livre. Mais tu ne prendras pas le repos que la mer nous doit.',
                    en: 'Take my book. The sea still owes us rest.',
                },
            },
            lose: {
                who: 'sq_osric',
                text: {
                    fr: 'Votre équipage ramera avec les miens, jusqu’à la fin des mers.',
                    en: 'Your crew will row with mine, forever.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Malo grimpe le long de la coque et redescend avec le livre de bord d’Osric. Les courants y sont tracés à l’encre bleue, heure par heure. Privé de ses routes, le galion erre dans la brume, et ses morts restent prisonniers de leur chasse.',
                        en: 'Malo climbs the hull and returns with Osric’s logbook. The currents are drawn in blue ink, hour by hour. Robbed of its routes, the galleon wanders in the fog, its dead still captive to their hunt.',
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
                fr: 'Les fées ne veulent pas du Léviathan : elles refusent qu’un peuple puisse asservir les mers. Pic, un lutin illusionniste, allume de faux feux pour jeter les navires sur les récifs. Deux coques y ont déjà péri. Barbe-Grise fait éteindre les lanternes et navigue au livre d’Osric.',
                en: 'The fairies do not want the Leviathan: they refuse to let any people enslave the seas. Pic, an illusionist imp, lights false fires to drive ships onto the reefs. Two hulls have already perished there. Graybeard puts out the lanterns and steers by Osric’s logbook.',
            },
            img: 'hist_pirates_ch3',
            foe: 'fe_pic',
            before: [
                {
                    who: 'fe_pic',
                    text: {
                        fr: 'Ce serpent dort depuis cent ans. Qui le soumettra fera de nos côtes un royaume de chaînes.',
                        en: 'That serpent has slept a hundred years. Whoever masters it will bind our coasts in chains.',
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
                    fr: 'Prenez cette lumière. Elle vous mènera aux balises, et loin des miens.',
                    en: 'Take this light. It will lead you to the beacons, and away from my kin.',
                },
            },
            lose: {
                who: 'fe_pic',
                text: {
                    fr: 'Suivez mes feux jusqu’aux récifs. La mer gardera vos os et votre ambition.',
                    en: 'Follow my lights to the reefs. The sea will keep your bones and your ambition.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Barbe-Grise enferme une des lumières de Pic dans une lanterne. Elle ne révèle que les vraies balises ; le reste demeure dans l’ombre. Devant le Fend-Marée, les faux feux s’éteignent un à un.',
                        en: 'Graybeard shuts one of Pic’s lights in a lantern. It reveals only the true beacons; all else remains in shadow. Ahead of the Tidecutter, the false fires go out one by one.',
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
                fr: 'Il ne reste qu’un rival : le navire de feu de Vesper, une coque de fer chauffée au rouge qui ne connaît ni le vent ni la fatigue. Il attend au pied de la forteresse démone que la Fosse s’ouvre. Barbe-Grise et Malo s’y rendent à la rame, de nuit, avec un tonneau de poudre et leur vie pour seul enjeu.',
                en: 'Only one rival remains: Vesper’s fire ship, a red-hot iron hull that knows neither wind nor fatigue. It waits beneath the demon fortress for the Deep to open. Graybeard and Malo row there by night, with a barrel of powder and their lives at stake.',
            },
            img: 'hist_pirates_ch4',
            foe: 'de_vesper',
            before: [
                {
                    who: 'de_vesper',
                    text: {
                        fr: 'Des pirates dans ma forteresse ? Vos morts serviront à chauffer mes chaudières.',
                        en: 'Pirates in my fortress? Your dead will feed the fires beneath my boilers.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Ton navire ne prendra pas la mer. Ce tonneau nous en répondra.',
                        en: 'Your ship will never put to sea. This barrel will see to that.',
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
                    fr: 'Mon navire sombre, mais le Léviathan ne cédera pas devant votre poudre.',
                    en: 'My ship sinks, but the Leviathan will not yield to your powder.',
                },
            },
            lose: {
                who: 'de_vesper',
                text: {
                    fr: 'Jetez-les aux chaudières. Que leur chair alimente notre marche.',
                    en: 'Throw them in the boilers. Let their flesh fuel our voyage.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La chaloupe gagne le large tandis que le navire de feu s’enfonce dans sa propre vapeur. Derrière eux, la forteresse sonne l’alarme. Devant, la mer est vide jusqu’à la Fosse aux Cloches, où quelque chose d’immense remonte.',
                        en: 'The boat reaches open water as the fire ship sinks into its own steam. Behind them, the fortress sounds the alarm. Ahead, the sea is empty to the Bell Deep, where something immense is rising.',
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
                        fr: 'Cent ans de sommeil, et vous venez encore porter la guerre jusque dans ma chair.',
                        en: 'A hundred years of sleep, and you come again to bring war into my flesh.',
                    },
                },
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Je suis capitaine. Je viens prendre ce que la mer refuse aux miens.',
                        en: 'Captain. I came for what the sea denies my people.',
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
                    fr: 'Ton harpon tient. Tiens bon, capitaine : tu voulais toutes les mers ? Tu verras ce qu’elles ont englouti.',
                    en: 'Your harpoon holds. Hold fast, captain: you wanted every sea? You shall see what they have swallowed.',
                },
            },
            lose: {
                who: 'sa_leviathan',
                text: {
                    fr: 'Retourne compter tes morts. La mer se souviendra de ton fer.',
                    en: 'Go back and count your dead. The sea will remember your iron.',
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
                fr: 'Le harpon tient. Le Léviathan plonge et traverse les mers en traînant le Fend-Marée. Trois jours durant, l’équipage lutte pour survivre et longe des côtes qu’aucune carte ne connaît.',
                en: 'The harpoon holds. The Leviathan dives and crosses the seas, towing the Tidecutter. For three days the crew fights to survive, passing coasts no chart has ever shown.',
            },
            img: 'hist_pirates_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le monstre s’arrête enfin devant sa tanière : une grotte pleine d’or et d’épaves d’un siècle. La légende disait vrai, à sa façon : commander les mers, c’est savoir où dort celui qui les fait couler. Les pirates repartent les cales pleines ; le Léviathan blessé replonge pour un siècle.',
                en: 'At last the monster stops at its lair: a cave filled with gold and a century of wrecks. The legend was true, in its way: ruling the seas means knowing where the one who sinks them sleeps. The pirates leave with full holds; the wounded Leviathan dives for another century.',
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
