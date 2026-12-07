import { L } from '../i18n.ts';
import { line, story } from './story-format.ts';

// Pirates — « La Course au Léviathan » : une fois par siècle, le Léviathan remonte ; qui le harponne commande les mers.
// Quatre flottes rivales (Sauriens, morts, fées, démons) ; les pirates ne sont pas les plus rapides, ils sabotent tout le monde.
// Les textes collent aux illustrations existantes (port, carte de Malo, départ, échange de vivres, galion des noyés,
// lanterne-fée, chaloupe devant la forteresse démone, fête dans l'or).
const CAPTAIN = 'pi_barbe_grise';
const MALO = 'pi_malo';
const LEVIATHAN = 'sa_leviathan';

export const LEVIATHAN_TREASURE = story({
    faction: 'pirates',
    title: L('La Course au Léviathan', 'The Race for the Leviathan'),
    pitch: L(
        'Le Léviathan remonte une fois par siècle : quatre flottes le chassent, et Barbe-Grise veut arracher la mer à leurs maîtres.',
        'The Leviathan rises once a century: four fleets hunt it, and Graybeard means to wrest the sea from its masters.',
    ),
    card: 'pi_fend_maree',
    titleReward: L('Pilleur des marées', 'Raider of the Tides'),
    intro: [
        L(
            'Une fois par siècle, le Léviathan remonte des abysses. Selon la légende, qui le harponne commande les mers. À Port-Franc, chaque peuple arme ses navires pour la guerre.',
            'Once a century, the Leviathan rises from the abyss. Legend holds that whoever harpoons it commands the seas. In Freeport, every people arms its ships for war.',
        ),
        L(
            'Malo l’Étale a passé dix ans à relever les remous, les bancs de poissons en fuite et les routes des baleines. Sur sa carte, une seule croix : la Fosse aux Cloches, où le monstre remontera dans cinq jours. Barbe-Grise l’écoute, puis vole le navire le plus rapide du port, le Fend-Marée.',
            'Malo Slackwater spent ten years charting eddies, fleeing shoals and the paths of whales. His chart bears a single cross: the Bell Deep, where the monster will rise in five days. Graybeard listens, then steals the fastest ship in port, the Tidecutter.',
        ),
        L(
            'Le Fend-Marée quitte Port-Franc de nuit, sans payer la taverne. Quatre flottes suivent la même route : Sauriens, morts, fées et démons. Barbe-Grise sait qu’il ne sera pas le plus rapide ; il compte laisser ses rivaux derrière lui, brisés.',
            'The Tidecutter leaves Freeport by night, without paying the tavern. Four fleets follow the same course: Saurians, the dead, fairies and demons. Graybeard knows he will not be the fastest; he means to leave his rivals broken behind him.',
        ),
    ],
    chapters: [
        {
            title: L('La Passe des mangroves', 'The Mangrove Pass'),
            foe: 'sa_sssak',
            pitch: L(
                'Forcez la passe avant que les pirogues des Sauriens ne la ferment.',
                'Force the pass before the Saurian canoes close it.',
            ),
            tale: L(
                'Le chemin le plus court vers la Fosse traverse les mangroves des Sauriens. Le Léviathan est leur ancêtre sacré ; ils mourront pour empêcher qu’on le harponne. Leurs pirogues-tortues barrent déjà le chenal, et la marée baisse : dans une heure, aucune coque ne pourra passer.',
                'The shortest route to the Deep crosses the Saurians’ mangroves. The Leviathan is their sacred ancestor; they will die to keep it from the harpoon. Their turtle canoes already block the channel, and the tide is falling: in an hour, no hull will pass.',
            ),
            before: [
                line(
                    'sa_sssak',
                    L(
                        'Le Grand Serpent est notre ancêtre. Nul ne lui enfoncera du fer dans le dos.',
                        'The Great Serpent is our ancestor. None shall drive iron into its back.',
                    ),
                ),
                line(
                    CAPTAIN,
                    L('Je prendrai ses mers, même au prix de son sang.', 'I will take its seas, at its own cost.'),
                ),
                line(
                    MALO,
                    L(
                        'La marée descend. Si nous ne passons pas maintenant, le détour nous coûte deux jours.',
                        'The tide is falling. If we do not pass now, the detour will cost us two days.',
                    ),
                ),
            ],
            win: line(
                'sa_sssak',
                L(
                    'Passe. L’Ancêtre se défendra seul, comme il l’a toujours fait.',
                    'Pass, then. The Ancestor will defend itself, as it always has.',
                ),
            ),
            lose: line(
                'sa_sssak',
                L('Tes planches atteindront la Fosse, pas toi.', 'Your planks will reach the Deep, not you.'),
            ),
            aftermath: L(
                'Pour retarder leurs poursuivants, Barbe-Grise laisse aux Sauriens deux caisses de vivres et un tonneau de rhum coupé à l’eau de mer. Quand ils découvrent la tromperie, le Fend-Marée a une journée d’avance ; la haine, elle, demeure.',
                'To delay pursuit, Graybeard leaves the Saurians two crates of food and a barrel of rum cut with seawater. By the time they discover the deceit, the Tidecutter is a day ahead; their hatred will endure.',
            ),
        },
        {
            title: L('Le Galion des noyés', 'The Drowned Galleon'),
            foe: 'sq_osric',
            pitch: L(
                'Rattrapez le galion des morts, qui file sans vent, et volez son livre de bord.',
                'Catch the dead men’s galleon, which sails without wind, and steal its logbook.',
            ),
            tale: L(
                'Au deuxième jour, un galion couvert d’algues double le Fend-Marée en silence, voiles déchirées, sans un souffle de vent. Sire Osric s’est noyé ici avec son équipage, il y a cent ans, en chassant le Léviathan. Il veut achever cette chasse. Malo convoite son livre de bord : tous les courants de l’archipel y figurent.',
                'On the second day, a weed-covered galleon silently overtakes the Tidecutter, its sails torn, without a breath of wind. Sir Osric drowned here with his crew a hundred years ago, hunting the Leviathan. He means to finish the hunt. Malo covets his logbook: it records every current in the archipelago.',
            ),
            before: [
                line(
                    'sq_osric',
                    L(
                        'Il y a cent ans, le Léviathan nous a tous envoyés par le fond. Je lui dois cette mort.',
                        'A hundred years ago, the Leviathan sent us all to the bottom. I owe it that death.',
                    ),
                ),
                line(
                    CAPTAIN,
                    L(
                        'Tes morts ne retrouveront pas le repos en nous entraînant avec eux, Osric.',
                        'Your dead will find no rest by dragging us down with them, Osric.',
                    ),
                ),
                line(
                    MALO,
                    L(
                        'Son livre de bord. Il nous faut ces courants pour atteindre la Fosse.',
                        'His logbook. We need those currents to reach the Deep.',
                    ),
                ),
            ],
            win: line(
                'sq_osric',
                L(
                    'Prends mon livre. Mais tu ne prendras pas le repos que la mer nous doit.',
                    'Take my book. The sea still owes us rest.',
                ),
            ),
            lose: line(
                'sq_osric',
                L(
                    'Votre équipage ramera avec les miens, jusqu’à la fin des mers.',
                    'Your crew will row with mine, forever.',
                ),
            ),
            aftermath: L(
                'Malo grimpe le long de la coque et redescend avec le livre de bord d’Osric. Les courants y sont tracés à l’encre bleue, heure par heure. Privé de ses routes, le galion erre dans la brume, et ses morts restent prisonniers de leur chasse.',
                'Malo climbs the hull and returns with Osric’s logbook. The currents are drawn in blue ink, hour by hour. Robbed of its routes, the galleon wanders in the fog, its dead still captive to their hunt.',
            ),
        },
        {
            title: L('Les Feux follets', 'The Will-o’-the-Wisps'),
            foe: 'fe_pic',
            pitch: L(
                'Déjouez les fées, qui allument de faux feux pour envoyer les navires sur les récifs.',
                'Outwit the fairies, who light false fires to lure ships onto the reefs.',
            ),
            tale: L(
                'Les fées ne veulent pas du Léviathan : elles refusent qu’un peuple puisse asservir les mers. Pic, un lutin illusionniste, allume de faux feux pour jeter les navires sur les récifs. Deux coques y ont déjà péri. Barbe-Grise fait éteindre les lanternes et navigue au livre d’Osric.',
                'The fairies do not want the Leviathan: they refuse to let any people enslave the seas. Pic, an illusionist imp, lights false fires to drive ships onto the reefs. Two hulls have already perished there. Graybeard puts out the lanterns and steers by Osric’s logbook.',
            ),
            before: [
                line(
                    'fe_pic',
                    L(
                        'Ce serpent dort depuis cent ans. Qui le soumettra fera de nos côtes un royaume de chaînes.',
                        'That serpent has slept a hundred years. Whoever masters it will bind our coasts in chains.',
                    ),
                ),
                line(
                    CAPTAIN,
                    L(
                        'Si je renonce, un autre le prendra. Écarte-toi.',
                        'If I yield, another will take it. Stand aside.',
                    ),
                ),
                line(
                    MALO,
                    L(
                        'Ses lumières dérivent avec nous. Les vraies balises restent immobiles.',
                        'His lights drift with us. The true beacons remain still.',
                    ),
                ),
            ],
            win: line(
                'fe_pic',
                L(
                    'Prenez cette lumière. Elle vous mènera aux balises, et loin des miens.',
                    'Take this light. It will lead you to the beacons, and away from my kin.',
                ),
            ),
            lose: line(
                'fe_pic',
                L(
                    'Suivez mes feux jusqu’aux récifs. La mer gardera vos os et votre ambition.',
                    'Follow my lights to the reefs. The sea will keep your bones and your ambition.',
                ),
            ),
            aftermath: L(
                'Barbe-Grise enferme une des lumières de Pic dans une lanterne. Elle ne révèle que les vraies balises ; le reste demeure dans l’ombre. Devant le Fend-Marée, les faux feux s’éteignent un à un.',
                'Graybeard shuts one of Pic’s lights in a lantern. It reveals only the true beacons; all else remains in shadow. Ahead of the Tidecutter, the false fires go out one by one.',
            ),
        },
        {
            title: L('Le Navire de feu', 'The Fire Ship'),
            foe: 'de_vesper',
            pitch: L(
                'Sabotez le navire des démons, le plus rapide de la course, avant qu’il prenne la mer.',
                'Sabotage the demons’ ship, the fastest in the race, before it puts to sea.',
            ),
            tale: L(
                'Il ne reste qu’un rival : le navire de feu de Vesper, une coque de fer chauffée au rouge qui ne connaît ni le vent ni la fatigue. Il attend au pied de la forteresse démone que la Fosse s’ouvre. Barbe-Grise et Malo s’y rendent à la rame, de nuit, avec un tonneau de poudre et leur vie pour seul enjeu.',
                'Only one rival remains: Vesper’s fire ship, a red-hot iron hull that knows neither wind nor fatigue. It waits beneath the demon fortress for the Deep to open. Graybeard and Malo row there by night, with a barrel of powder and their lives at stake.',
            ),
            before: [
                line(
                    'de_vesper',
                    L(
                        'Des pirates dans ma forteresse ? Vos morts serviront à chauffer mes chaudières.',
                        'Pirates in my fortress? Your dead will feed the fires beneath my boilers.',
                    ),
                ),
                line(
                    CAPTAIN,
                    L(
                        'Ton navire ne prendra pas la mer. Ce tonneau nous en répondra.',
                        'Your ship will never put to sea. This barrel will see to that.',
                    ),
                ),
                line(
                    MALO,
                    L('La mèche est courte. Rejoins la chaloupe.', 'The fuse is short. We must reach the boat now.'),
                ),
            ],
            win: line(
                'de_vesper',
                L(
                    'Mon navire sombre, mais le Léviathan ne cédera pas devant votre poudre.',
                    'My ship sinks, but the Leviathan will not yield to your powder.',
                ),
            ),
            lose: line(
                'de_vesper',
                L(
                    'Jetez-les aux chaudières. Que leur chair alimente notre marche.',
                    'Throw them in the boilers. Let their flesh fuel our voyage.',
                ),
            ),
            aftermath: L(
                'La chaloupe gagne le large tandis que le navire de feu s’enfonce dans sa propre vapeur. Derrière eux, la forteresse sonne l’alarme. Devant, la mer est vide jusqu’à la Fosse aux Cloches, où quelque chose d’immense remonte.',
                'The boat reaches open water as the fire ship sinks into its own steam. Behind them, the fortress sounds the alarm. Ahead, the sea is empty to the Bell Deep, where something immense is rising.',
            ),
        },
        {
            title: L('La Fosse aux Cloches', 'The Bell Deep'),
            foe: LEVIATHAN,
            heart: 18,
            mana: 1,
            pitch: L(
                'Harponnez le Léviathan pendant qu’il est à la surface. Il ne remonte qu’une fois par siècle.',
                'Harpoon the Leviathan while it is on the surface. It only rises once a century.',
            ),
            tale: L(
                'Au cinquième jour, la mer bouillonne au-dessus de la Fosse et les cloches des épaves sonnent seules, dans les profondeurs. Le Léviathan surgit, plus long que l’archipel n’est large. Barbe-Grise monte à la proue du Fend-Marée, harpon en main. Il n’aura qu’un essai.',
                'On the fifth day, the sea boils above the Deep and the bells of the wrecks ring unaided in the depths. The Leviathan rises, longer than the archipelago is wide. Graybeard climbs to the Tidecutter’s bow, harpoon in hand. He will get one try.',
            ),
            before: [
                line(
                    LEVIATHAN,
                    L(
                        'Cent ans de sommeil, et vous venez encore porter la guerre jusque dans ma chair.',
                        'A hundred years of sleep, and you come again to bring war into my flesh.',
                    ),
                ),
                line(
                    CAPTAIN,
                    L(
                        'Je suis capitaine. Je viens prendre ce que la mer refuse aux miens.',
                        'Captain. I came for what the sea denies my people.',
                    ),
                ),
                line(
                    MALO,
                    L(
                        'Vise derrière la tête : les écailles y sont plus fines.',
                        'Aim behind the head: the scales are thinner in that place.',
                    ),
                ),
            ],
            win: line(
                LEVIATHAN,
                L(
                    'Ton harpon tient. Tiens bon, capitaine : tu voulais toutes les mers ? Tu verras ce qu’elles ont englouti.',
                    'Your harpoon holds. Hold fast, captain: you wanted every sea? You shall see what they have swallowed.',
                ),
            ),
            lose: line(
                LEVIATHAN,
                L(
                    'Retourne compter tes morts. La mer se souviendra de ton fer.',
                    'Go back and count your dead. The sea will remember your iron.',
                ),
            ),
        },
    ],
    epilogue: [
        L(
            'Le harpon tient. Le Léviathan plonge et traverse les mers en traînant le Fend-Marée. Trois jours durant, l’équipage lutte pour survivre et longe des côtes qu’aucune carte ne connaît.',
            'The harpoon holds. The Leviathan dives and crosses the seas, towing the Tidecutter. For three days the crew fights to survive, passing coasts no chart has ever shown.',
        ),
        L(
            'Le monstre s’arrête enfin devant sa tanière : une grotte pleine d’or et d’épaves d’un siècle. La légende disait vrai, à sa façon : commander les mers, c’est savoir où dort celui qui les fait couler. Les pirates repartent les cales pleines ; le Léviathan blessé replonge pour un siècle.',
            'At last the monster stops at its lair: a cave filled with gold and a century of wrecks. The legend was true, in its way: ruling the seas means knowing where the one who sinks them sleeps. The pirates leave with full holds; the wounded Leviathan dives for another century.',
        ),
        L(
            'À Port-Franc, Barbe-Grise paie la taverne et rend le Fend-Marée à son propriétaire. Il le lui vole de nouveau le lendemain.',
            'In Freeport, Graybeard pays the tavern and returns the Tidecutter to its owner. He steals it from him again the next day.',
        ),
    ],
});
