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
                fr: 'Autrefois, les dragons étaient nombreux. Il n’en reste que quelques-uns, très vieux, et un seul œuf : le dernier. Cendrine, la dompteuse d’œufs, le couve dans le nid de braises du mont Ardent. Si cet œuf n’éclot pas, les dragons disparaîtront.',
                en: 'Once, there were many dragons. Only a few are left, very old, and a single egg: the last one. Cendrine, the egg-tamer, is keeping it warm in the ember nest of Mount Ardent. If this egg does not hatch, the dragons will disappear.',
            },
            img: 'hist_dragons_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Sous les montagnes, les nains meurent de froid. Leurs vieilles forges se sont éteintes une à une : plus d’armes, plus d’outils, plus de pain. Brunnar, le maître de forge, a lu dans un grimoire qu’un œuf de dragon peut faire brûler un feu sans fin. Il veut construire une Forge éternelle.',
                en: 'Under the mountains, the dwarves are dying of cold. Their old forges have gone out one by one: no more weapons, no more tools, no more bread. Brunnar, the forge master, read in a grimoire that a dragon egg can keep a fire burning forever. He wants to build an Eternal Forge.',
            },
            img: 'hist_dragons_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Brunnar paie Anne la Rouge pour voler l’œuf. Une nuit sans lune, les pirates escaladent le mont, endorment Gruk et ses kobolds avec un tonneau de rhum et emportent l’œuf vers la mer. Au matin, Cendrine trouve le nid vide. Vorlag part à leur poursuite.',
                en: 'Brunnar pays Anne the Red to steal the egg. On a moonless night, the pirates climb the mountain, put Gruk and his kobolds to sleep with a barrel of rum and carry the egg off toward the sea. In the morning, Cendrine finds the nest empty. Vorlag sets off after them.',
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
                fr: 'Les pirates ont deux heures d’avance. Sur la côte, Anne la Rouge fait charger l’œuf brûlant dans une chaloupe, enveloppé de couvertures mouillées pour qu’il ne mette pas le feu. Quand Vorlag arrive au-dessus de la plage, ses hommes prennent leurs harpons.',
                en: 'The pirates have a two-hour head start. On the shore, Anne the Red has the burning egg loaded into a longboat, wrapped in wet blankets so it won’t set anything on fire. When Vorlag appears above the beach, her men grab their harpoons.',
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
                    fr: 'Abattez-les tous les deux. Brunnar paiera cher pour leurs écailles.',
                    en: 'Bring them both down. Brunnar will pay well for their scales.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sur la plage, Gruk trouve une carte oubliée par les pirates : la route du navire jusqu’au port des nains. Il la donne à Vorlag. Puis le dragon s’envole vers le large.',
                        en: 'On the beach, Gruk finds a map the pirates left behind: the ship’s route to the dwarven port. He gives it to Vorlag. Then the dragon flies off out to sea.',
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
                fr: 'Le navire de Barbe-Grise avance dans le brouillard, l’œuf enchaîné au fond de la cale. Les voiles ont été mouillées pour ne pas brûler, et les canons sont chargés de chaînes pour briser une aile. Barbe-Grise a déjà chassé la baleine : il sait combattre les grosses bêtes.',
                en: 'Greybeard’s ship moves through the fog, the egg chained at the bottom of the hold. The sails have been soaked so they won’t burn, and the cannons are loaded with chains to break a wing. Greybeard has hunted whales before: he knows how to fight big beasts.',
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
                    fr: 'Visez l’aile gauche. Quand il tombera, il se noiera.',
                    en: 'Aim for the left wing. When he falls, he’ll drown.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La cale est vide. L’œuf a été débarqué la veille dans un port taillé dans la falaise, où les nains l’attendaient. Pour la première fois depuis des siècles, Vorlag brûle un navire entier, de colère. Cendrine ne l’arrête pas.',
                        en: 'The hold is empty. The egg was unloaded the day before at a port cut into the cliff, where the dwarves were waiting for it. For the first time in centuries, Vorlag burns an entire ship, in anger. Cendrine does not stop him.',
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
                        fr: 'Mon peuple a froid, dompteuse. Cet œuf peut le sauver. Je ne vous le rendrai pas.',
                        en: 'My people are cold, tamer. This egg can save them. I will not give it back.',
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
                    fr: 'Rechargez ! On fera des boucliers avec leurs écailles.',
                    en: 'Reload! We’ll make shields from their scales.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les canons se taisent. Dans les ruines du port, Cendrine trouve des enfants nains enroulés dans des couvertures, près d’un petit feu presque éteint. Ils ne s’enfuient pas. Ils ont froid. Cendrine repart sans un mot.',
                        en: 'The cannons fall silent. In the ruins of the port, Cendrine finds dwarf children wrapped in blankets, beside a small fire that has almost gone out. They do not run away. They are cold. Cendrine leaves without a word.',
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
                fr: 'La route des montagnes s’arrête devant les portes de fer du royaume nain, hautes comme dix dragons. Le Haut-roi Durgan les garde lui-même. Il ne fait confiance ni à Brunnar ni à son grimoire. Mais il ne laissera pas entrer des dragons chez lui.',
                en: 'The mountain road ends at the iron gates of the dwarven kingdom, as tall as ten dragons. High King Durgan guards them himself. He trusts neither Brunnar nor his grimoire. But he will not let dragons into his home.',
            },
            img: 'hist_dragons_ch4',
            foe: 'na_durgan',
            before: [
                {
                    who: 'na_durgan',
                    text: {
                        fr: 'Vos ancêtres ont pillé les miens. Nos trésors sont encore dans vos cavernes.',
                        en: 'Your ancestors plundered mine. Our treasures are still in your caves.',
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
                    fr: 'Fermez les portes. Laissez-les mourir de froid dehors.',
                    en: 'Close the gates. Let them freeze to death outside.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les portes s’ouvrent. Au fond du royaume, une lumière orange clignote à travers la roche. Gruk colle son oreille contre la pierre et pâlit : « Il est en train d’éclore. Dans la forge. »',
                        en: 'The gates open. Deep in the kingdom, an orange light flickers through the rock. Gruk presses his ear to the stone and turns pale: “It’s hatching. In the forge.”',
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
                        fr: 'Un dragon contre tout un peuple. J’aurai sa mort sur la conscience, mais les miens auront chaud pendant mille ans.',
                        en: 'One dragon for a whole people. I will have his death on my conscience, but my people will be warm for a thousand years.',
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
                    fr: 'Je n’ai pas pu frapper… Il m’a regardé par la fente de la coquille.',
                    en: 'I couldn’t strike… He looked at me through the crack in the shell.',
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
                fr: 'La coquille éclate sur l’enclume. Un dragonneau rouge sort la tête, éternue une flamme et allume tous les fourneaux de la forge. Les nains se taisent. Personne ne savait qu’un dragon pouvait leur donner ce feu sans mourir.',
                en: 'The shell bursts on the anvil. A red dragonling pokes its head out, sneezes a flame and lights every furnace in the forge. The dwarves fall silent. No one knew a dragon could give them this fire without dying.',
            },
            img: 'hist_dragons_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Cendrine passe un marché avec Durgan : chaque hiver, le petit viendra allumer les forges. En échange, les nains rendront aux dragons leurs trésors volés et laisseront leurs œufs en paix. Brunnar signe le premier. Vorlag signe d’un coup de griffe. Il n’a pas oublié les morts.',
                en: 'Cendrine strikes a bargain with Durgan: every winter, the little one will come to light the forges. In return, the dwarves will give back the dragons’ stolen treasure and leave their eggs in peace. Brunnar signs first. Vorlag signs with a claw mark. He has not forgotten the dead.',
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
