// Campagne « Le Dernier Œuf » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'dragons',
    version: 1,
    faction: 'dragons',
    title: {
        fr: 'Le Dernier Œuf',
        en: 'The Last Egg',
    },
    pitch: {
        fr: 'Les pirates ont volé le dernier œuf de dragon pour les nains, qui veulent en tirer un feu éternel. Les dragons partent le reprendre.',
        en: 'Pirates have stolen the last dragon egg for the dwarves, who seek an eternal fire within it. The dragons set out to reclaim it.',
    },
    map: 'carte_hist_dragons',
    titleReward: {
        fr: 'Gardien de la couvée',
        en: 'Keeper of the Brood',
    },
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Autrefois, les dragons emplissaient le ciel. Il n’en demeure qu’une poignée, anciens et épuisés, et un seul œuf : le dernier, que Cendrine, la dompteuse d’œufs, couve dans le nid de braises du mont Ardent. De cette éclosion dépend leur avenir.',
                en: 'Once, dragons filled the sky. Only a handful remain, ancient and weary, and a single egg: the last, tended by Cendrine the egg tamer in the ember nest of Mount Ardent. Their future hangs upon its hatching.',
            },
            img: 'hist_dragons_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Sous les montagnes, les nains meurent de froid. Leurs vieilles forges se sont éteintes une à une, emportant les armes, les outils et le pain. Brunnar, le maître de forge, a trouvé dans un grimoire de quoi sauver les siens : un œuf de dragon peut nourrir un feu sans fin. Il veut allumer une Forge éternelle.',
                en: 'Beneath the mountains, dwarves are dying of cold. Their old forges have gone out one by one, taking weapons, tools and bread with them. Brunnar, the forge master, found hope for his people in a grimoire: a dragon egg can feed an undying fire. He means to light an Eternal Forge.',
            },
            img: 'hist_dragons_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Brunnar paie Anne la Rouge pour voler l’œuf. Une nuit sans lune, les pirates escaladent le mont, endorment Gruk et ses kobolds avec un tonneau de rhum et emportent leur prise vers la mer. Au matin, Cendrine découvre le nid vide. Vorlag déploie ses ailes.',
                en: 'Brunnar pays Red Anne to steal the egg. On a moonless night, the pirates climb the mountain, put Gruk and his kobolds to sleep with a barrel of rum and carry their prize toward the sea. At dawn, Cendrine finds the nest empty. Vorlag spreads his wings.',
            },
            img: 'hist_dragons_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_dragons_1',
            title: {
                fr: 'La Côte noire',
                en: 'The Black Coast',
            },
            pitch: {
                fr: 'Rattrapez les voleurs sur la plage avant qu’ils ne prennent la mer.',
                en: 'Catch the thieves on the beach before they put to sea.',
            },
            tale: {
                fr: 'Les pirates ont deux heures d’avance. Sur la côte, Anne la Rouge fait charger l’œuf brûlant dans une chaloupe, enveloppé de couvertures mouillées pour qu’il n’y mette pas le feu. Quand l’ombre de Vorlag glisse sur le sable, ses hommes saisissent leurs harpons.',
                en: 'The pirates have a two-hour lead. On the coast, Red Anne has the burning hot egg loaded into a longboat, wrapped in wet blankets to keep it from setting the boat alight. When Vorlag’s shadow sweeps across the sand, her crew seize their harpoons.',
            },
            img: 'hist_dragons_ch1',
            foe: 'pi_anne',
            before: [
                {
                    who: 'pi_anne',
                    text: {
                        fr: 'Un dragon ! Tous aux harpons. Et que personne ne touche à la prise.',
                        en: 'A dragon! To the harpoons. And nobody touches the prize.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Ce n’est pas une prise. C’est le dernier espoir des miens.',
                        en: 'That is no prize. It is the last hope of my people.',
                    },
                },
                {
                    who: 'pi_anne',
                    text: {
                        fr: 'Je connais son prix. Mes hommes le défendront.',
                        en: 'I know its price. My crew will defend it.',
                    },
                },
            ],
            win: {
                who: 'pi_anne',
                text: {
                    fr: 'Gardez la plage. L’œuf est déjà au large, et Barbe-Grise ne s’arrête jamais en mer.',
                    en: 'Keep the beach. The egg is already at sea, and Graybeard never stops on open water.',
                },
            },
            lose: {
                who: 'pi_anne',
                text: {
                    fr: 'Abattez-les tous deux. Brunnar paiera cher pour leurs dépouilles.',
                    en: 'Bring them both down. Brunnar will pay dearly for their remains.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sur la plage, Gruk trouve une carte abandonnée par les pirates : la route du navire jusqu’au port des nains. Il la remet à Vorlag, qui mesure la distance et le temps perdu. Puis le dragon prend son vol vers le large.',
                        en: 'On the beach, Gruk finds a map abandoned by the pirates: the ship’s route to the dwarves’ port. He gives it to Vorlag, who measures the distance and the time lost. Then the dragon takes flight over the sea.',
                    },
                    img: 'hist_dragons_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_dragons_1',
            pos: {
                x: 0.15,
                y: 0.7,
            },
        },
        {
            id: 'hist_dragons_2',
            title: {
                fr: 'La Mer des brumes',
                en: 'The Sea of Mists',
            },
            pitch: {
                fr: 'Abordez le navire qui emporte l’œuf, au milieu du brouillard.',
                en: 'Board the ship carrying the egg, in the midst of the fog.',
            },
            tale: {
                fr: 'Le navire de Barbe-Grise fend le brouillard, l’œuf enchaîné au fond de la cale. Les voiles sont trempées contre le feu, les canons chargés de chaînes pour briser une aile. Barbe-Grise a chassé la baleine ; il sait ce que coûte la guerre contre les grandes bêtes.',
                en: 'Graybeard’s ship cuts through the fog, the egg chained deep in the hold. The sails are soaked against fire, the cannons loaded with chain to break a wing. Graybeard has hunted whales; he knows the cost of war against great beasts.',
            },
            img: 'hist_dragons_ch2',
            foe: 'pi_barbe_grise',
            before: [
                {
                    who: 'pi_barbe_grise',
                    text: {
                        fr: 'Approche, dragon. Mes chaînes te feront tomber dans la mer.',
                        en: 'Come closer, dragon. My chains will bring you down into the sea.',
                    },
                },
                {
                    who: 'dr_vorlag',
                    text: {
                        fr: 'J’ai brûlé des flottes entières avant même la naissance de ton grand-père.',
                        en: 'I burned entire fleets before your grandfather was even born.',
                    },
                },
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Retenez-les. Je descends dans la cale chercher notre œuf.',
                        en: 'Hold them back. I am going down to the hold to find our egg.',
                    },
                },
            ],
            win: {
                who: 'pi_barbe_grise',
                text: {
                    fr: 'Le navire est à vous, mais la cale est vide ! Le contrat disait de livrer l’œuf. Nous l’avons livré hier.',
                    en: 'The ship is yours, but the hold is empty! The contract was to deliver the egg. We delivered it yesterday.',
                },
            },
            lose: {
                who: 'pi_barbe_grise',
                text: {
                    fr: 'Visez l’aile gauche. Quand il tombera, la mer achèvera notre ouvrage.',
                    en: 'Aim for the left wing. The sea will finish him when he falls.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La cale est vide. L’œuf a été débarqué la veille dans un port de pierre taillé dans la falaise, où les nains l’attendaient. Pour la première fois depuis des siècles, Vorlag brûle un navire entier, de colère. Cendrine ne l’arrête pas.',
                        en: 'The hold is empty. The egg was landed the day before in a stone port carved into the cliff, where the dwarves awaited it. For the first time in centuries, Vorlag burns an entire ship in anger. Cendrine does not stop him.',
                    },
                    img: 'hist_dragons_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_dragons_2',
            pos: {
                x: 0.32,
                y: 0.42,
            },
        },
        {
            id: 'hist_dragons_3',
            title: {
                fr: 'Le Port de pierre',
                en: 'The Stone Port',
            },
            pitch: {
                fr: 'Forcez le port des nains, hérissé de canons.',
                en: 'Force your way into the dwarves’ port, bristling with cannons.',
            },
            tale: {
                fr: 'Le port des nains est une forteresse : quais de granit, chaîne tendue en travers de la passe et canons sur chaque rempart. Helgor le canonnier les commande. Ce matin, il a vu passer la caisse de l’œuf sous escorte, sur la route des montagnes.',
                en: 'The dwarves’ port is a fortress: granite quays, a chain across the channel and cannons on every rampart. Helgor the gunner commands them. This morning he watched the egg’s crate pass under escort, onto the mountain road.',
            },
            img: 'hist_dragons_ch3',
            foe: 'na_helga',
            before: [
                {
                    who: 'na_helga',
                    text: {
                        fr: 'Un battement d’ailes de plus et je fais feu ! Ces canons ont été coulés pour tuer des bêtes comme vous.',
                        en: 'One more wingbeat and I open fire! These cannons were cast to kill beasts like you.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Rendez-nous l’œuf, et nous repartirons sans brûler une seule pierre.',
                        en: 'Give us back the egg, and we will leave without burning a single stone.',
                    },
                },
                {
                    who: 'na_helga',
                    text: {
                        fr: 'Mon peuple a froid, dompteuse. Je défendrai son espoir.',
                        en: 'My people are cold, dragon tamer. I will defend their hope.',
                    },
                },
            ],
            win: {
                who: 'na_helga',
                text: {
                    fr: 'Allez donc chercher la caisse. Mais vous ne franchirez pas les portes de fer. Personne ne les a jamais forcées.',
                    en: 'Go and seek the crate. But you will not breach the iron gates. No one has ever forced them.',
                },
            },
            lose: {
                who: 'na_helga',
                text: {
                    fr: 'Rechargez ! Que leurs écailles servent de boucliers aux nôtres.',
                    en: 'Reload! Let their scales make shields for our own.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les canons se taisent. Dans les ruines du port, Cendrine trouve des enfants nains enveloppés de couvertures, près d’un brasero mourant. Ils la regardent sans fuir. Elle voit le froid qui les ronge et repart sans un mot.',
                        en: 'The cannons fall silent. In the ruins of the port, Cendrine finds dwarf children wrapped in blankets beside a dying brazier. They watch her without fleeing. She sees the cold consuming them and leaves without a word.',
                    },
                    img: 'hist_dragons_scene3',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_dragons_3',
            pos: {
                x: 0.49,
                y: 0.7,
            },
        },
        {
            id: 'hist_dragons_4',
            title: {
                fr: 'Les Portes de fer',
                en: 'The Iron Gates',
            },
            pitch: {
                fr: 'Ouvrez de force les portes du royaume nain.',
                en: 'Break open the gates of the dwarf kingdom.',
            },
            tale: {
                fr: 'La route des montagnes s’arrête devant les portes de fer du royaume nain, hautes comme dix dragons. Le Haut-roi Durgan les garde en personne. Il se défie de Brunnar et de son grimoire, mais ne livrera pas son peuple à ceux qui le haïssent.',
                en: 'The mountain road ends before the iron gates of the dwarf kingdom, as tall as ten dragons. High King Durgan guards them himself. He distrusts Brunnar and his grimoire, but will not surrender his people to those who hate them.',
            },
            img: 'hist_dragons_ch4',
            foe: 'na_durgan',
            before: [
                {
                    who: 'na_durgan',
                    text: {
                        fr: 'Vos ancêtres ont pillé les miens. Nos trésors dorment encore dans vos cavernes.',
                        en: 'Your ancestors plundered mine. Our treasures still sleep in your caves.',
                    },
                },
                {
                    who: 'dr_vorlag',
                    text: {
                        fr: 'Et vous prenez nos enfants en paiement ?',
                        en: 'And you take our children as payment?',
                    },
                },
                {
                    who: 'na_durgan',
                    text: {
                        fr: 'Je n’ai pas volé cet œuf. Mais aucun dragon n’entrera chez moi.',
                        en: 'I did not steal that egg. But no dragon shall enter my halls.',
                    },
                },
            ],
            win: {
                who: 'na_durgan',
                text: {
                    fr: 'Passez. Et quand vous trouverez Brunnar… souvenez-vous que mon peuple meurt de froid.',
                    en: 'Go through. And when you find Brunnar… remember that my people are dying of cold.',
                },
            },
            lose: {
                who: 'na_durgan',
                text: {
                    fr: 'Fermez les portes. Que leurs morts gèlent sur la montagne.',
                    en: 'Shut the gates. Let their dead freeze upon the mountain.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les portes s’ouvrent. Au fond du royaume, une lueur orange bat à travers la roche, comme un cœur. Gruk presse son oreille contre la pierre et pâlit : « Il est en train d’éclore. Dans la forge. »',
                        en: 'The gates open. Deep in the kingdom, an orange glow pulses through the rock, like a heart. Gruk presses his ear to the stone and turns pale: “It is hatching. In the forge.”',
                    },
                    img: 'hist_dragons_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_dragons_4',
            pos: {
                x: 0.71,
                y: 0.33,
            },
        },
        {
            id: 'hist_dragons_5',
            title: {
                fr: 'La Forge éternelle',
                en: 'The Eternal Forge',
            },
            pitch: {
                fr: 'Arrachez l’œuf à l’enclume avant le coup de marteau.',
                en: 'Snatch the egg from the anvil before the hammer falls.',
            },
            tale: {
                fr: 'La Forge éternelle est immense, et presque prête. Au centre, sur l’enclume, l’œuf rougeoie et se fend. Brunnar lève son marteau : un seul coup au bon moment, et le feu du dragonneau passera dans la forge à jamais. Tous les forgerons du royaume se tiennent à ses côtés.',
                en: 'The Eternal Forge is vast, and nearly ready. At its center, on the anvil, the egg glows red and cracks. Brunnar raises his hammer: one blow at the right moment, and the hatchling’s fire will pass into the forge forever. Every smith in the kingdom stands beside him.',
            },
            img: 'hist_dragons_ch5',
            foe: 'na_brunhilde',
            heart: 20,
            mana: 2,
            before: [
                {
                    who: 'na_brunhilde',
                    text: {
                        fr: 'Un dragon pour tout un peuple. Je porterai sa mort, si les miens peuvent vivre mille ans au chaud.',
                        en: 'One dragon for an entire people. I will bear his death if mine can live a thousand years in warmth.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Il est vivant, Brunnar. Tu l’entends ? Il gratte la coquille.',
                        en: 'He is alive, Brunnar. Do you hear him? He is scratching at the shell.',
                    },
                },
                {
                    who: 'na_brunhilde',
                    text: {
                        fr: 'Je l’entends. C’est pour cela que je dois frapper maintenant.',
                        en: 'I hear him. That is why I must strike now.',
                    },
                },
            ],
            win: {
                who: 'na_brunhilde',
                text: {
                    fr: 'Le marteau… Je n’ai pas pu frapper. Il m’a regardé, à travers la coquille.',
                    en: 'The hammer… I could not strike. He looked at me, through the shell.',
                },
            },
            lose: {
                who: 'na_brunhilde',
                text: {
                    fr: 'Le feu ne s’éteindra jamais. On l’appellera la Forge du Dernier Dragon.',
                    en: 'The fire will never go out. They will call it the Forge of the Last Dragon.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'dr_premiere_eclosion',
                title: true,
                heroes: ['dr_braise'],
            },
            trophy: 'tr_hist_dragons_5',
            pos: {
                x: 0.85,
                y: 0.66,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'La coquille éclate sur l’enclume. Un dragonneau rouge sort la tête, éternue une flamme et embrase tous les fourneaux de la forge. Les nains se taisent. Personne ne savait qu’un dragon pouvait leur donner ce feu et survivre.',
                en: 'The shell bursts on the anvil. A red hatchling raises his head, sneezes a flame and lights every furnace in the forge. The dwarves fall silent. No one knew a dragon could give them this fire and survive.',
            },
            img: 'hist_dragons_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Cendrine conclut un marché avec Durgan : chaque hiver, le petit reviendra allumer les forges. En échange, les nains rendront aux dragons ce qu’ils leur doivent et laisseront leurs œufs en paix. Brunnar signe le premier. Vorlag signe d’une griffe, sans oublier les morts.',
                en: 'Cendrine strikes a bargain with Durgan: each winter, the little one will return to light the forges. In return, the dwarves will repay their debt to the dragons and leave their eggs in peace. Brunnar signs first. Vorlag signs with a claw, remembering the dead.',
            },
            img: 'hist_dragons_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le dragonneau se nomme Braise. Il dort sur l’enclume et mange du charbon ; il a déjà mordu Gruk deux fois. Sur le mont Ardent, Cendrine laisse le nid vide tel quel, en mémoire de ceux qui sont morts pour cet œuf, des deux côtés.',
                en: 'The hatchling is named Ember. He sleeps on the anvil and eats coal; he has already bitten Gruk twice. On Mount Ardent, Cendrine leaves the empty nest untouched, in memory of those who died for this egg on both sides.',
            },
            img: 'hist_dragons_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
