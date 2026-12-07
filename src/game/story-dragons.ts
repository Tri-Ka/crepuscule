import { L } from '../i18n.ts';
import { line, story } from './story-format.ts';

// Dragons — « Le Dernier Œuf » : les nains, qui ont froid depuis que leurs forges s'éteignent, paient les pirates d'Anne la Rouge
// pour voler le dernier œuf de dragon et allumer avec lui une Forge éternelle. Cendrine et Vorlag le traquent de la côte jusqu'à
// la forge. Ennemis : pirates (2), puis nains (3), boss Brunnar.
const CENDRINE = 'dr_cendrine';
const VORLAG = 'dr_vorlag';
const GRUK = 'dr_gruk';

export const LAST_EGG = story({
    faction: 'dragons',
    title: L('Le Dernier Œuf', 'The Last Egg'),
    pitch: L(
        'Les pirates ont volé le dernier œuf de dragon pour les nains, qui veulent en tirer un feu éternel. Les dragons partent le reprendre.',
        'Pirates have stolen the last dragon egg for the dwarves, who seek an eternal fire within it. The dragons set out to reclaim it.',
    ),
    card: 'dr_premiere_eclosion',
    titleReward: L('Gardien de la couvée', 'Keeper of the Brood'),
    intro: [
        L(
            'Autrefois, les dragons emplissaient le ciel. Il n’en demeure qu’une poignée, anciens et épuisés, et un seul œuf : le dernier, que Cendrine, la dompteuse d’œufs, couve dans le nid de braises du mont Ardent. De cette éclosion dépend leur avenir.',
            'Once, dragons filled the sky. Only a handful remain, ancient and weary, and a single egg: the last, tended by Cendrine the egg tamer in the ember nest of Mount Ardent. Their future hangs upon its hatching.',
        ),
        L(
            'Sous les montagnes, les nains meurent de froid. Leurs vieilles forges se sont éteintes une à une, emportant les armes, les outils et le pain. Brunnar, le maître de forge, a trouvé dans un grimoire de quoi sauver les siens : un œuf de dragon peut nourrir un feu sans fin. Il veut allumer une Forge éternelle.',
            'Beneath the mountains, dwarves are dying of cold. Their old forges have gone out one by one, taking weapons, tools and bread with them. Brunnar, the forge master, found hope for his people in a grimoire: a dragon egg can feed an undying fire. He means to light an Eternal Forge.',
        ),
        L(
            'Brunnar paie Anne la Rouge pour voler l’œuf. Une nuit sans lune, les pirates escaladent le mont, endorment Gruk et ses kobolds avec un tonneau de rhum et emportent leur prise vers la mer. Au matin, Cendrine découvre le nid vide. Vorlag déploie ses ailes.',
            'Brunnar pays Red Anne to steal the egg. On a moonless night, the pirates climb the mountain, put Gruk and his kobolds to sleep with a barrel of rum and carry their prize toward the sea. At dawn, Cendrine finds the nest empty. Vorlag spreads his wings.',
        ),
    ],
    chapters: [
        {
            title: L('La Côte noire', 'The Black Coast'),
            foe: 'pi_anne',
            pitch: L(
                'Rattrapez les voleurs sur la plage avant qu’ils ne prennent la mer.',
                'Catch the thieves on the beach before they put to sea.',
            ),
            tale: L(
                'Les pirates ont deux heures d’avance. Sur la côte, Anne la Rouge fait charger l’œuf brûlant dans une chaloupe, enveloppé de couvertures mouillées pour qu’il n’y mette pas le feu. Quand l’ombre de Vorlag glisse sur le sable, ses hommes saisissent leurs harpons.',
                'The pirates have a two-hour lead. On the coast, Red Anne has the burning hot egg loaded into a longboat, wrapped in wet blankets to keep it from setting the boat alight. When Vorlag’s shadow sweeps across the sand, her crew seize their harpoons.',
            ),
            before: [
                line(
                    'pi_anne',
                    L(
                        'Un dragon ! Tous aux harpons. Et que personne ne touche à la prise.',
                        'A dragon! To the harpoons. And nobody touches the prize.',
                    ),
                ),
                line(
                    CENDRINE,
                    L(
                        'Ce n’est pas une prise. C’est le dernier espoir des miens.',
                        'That is no prize. It is the last hope of my people.',
                    ),
                ),
                line(
                    'pi_anne',
                    L('Je connais son prix. Mes hommes le défendront.', 'I know its price. My crew will defend it.'),
                ),
            ],
            win: line(
                'pi_anne',
                L(
                    'Gardez la plage. L’œuf est déjà au large, et Barbe-Grise ne s’arrête jamais en mer.',
                    'Keep the beach. The egg is already at sea, and Graybeard never stops on open water.',
                ),
            ),
            lose: line(
                'pi_anne',
                L(
                    'Abattez-les tous deux. Brunnar paiera cher pour leurs dépouilles.',
                    'Bring them both down. Brunnar will pay dearly for their remains.',
                ),
            ),
            aftermath: L(
                'Sur la plage, Gruk trouve une carte abandonnée par les pirates : la route du navire jusqu’au port des nains. Il la remet à Vorlag, qui mesure la distance et le temps perdu. Puis le dragon prend son vol vers le large.',
                'On the beach, Gruk finds a map abandoned by the pirates: the ship’s route to the dwarves’ port. He gives it to Vorlag, who measures the distance and the time lost. Then the dragon takes flight over the sea.',
            ),
        },
        {
            title: L('La Mer des brumes', 'The Sea of Mists'),
            foe: 'pi_barbe_grise',
            pitch: L(
                'Abordez le navire qui emporte l’œuf, au milieu du brouillard.',
                'Board the ship carrying the egg, in the midst of the fog.',
            ),
            tale: L(
                'Le navire de Barbe-Grise fend le brouillard, l’œuf enchaîné au fond de la cale. Les voiles sont trempées contre le feu, les canons chargés de chaînes pour briser une aile. Barbe-Grise a chassé la baleine ; il sait ce que coûte la guerre contre les grandes bêtes.',
                'Graybeard’s ship cuts through the fog, the egg chained deep in the hold. The sails are soaked against fire, the cannons loaded with chain to break a wing. Graybeard has hunted whales; he knows the cost of war against great beasts.',
            ),
            before: [
                line(
                    'pi_barbe_grise',
                    L(
                        'Approche, dragon. Mes chaînes te feront tomber dans la mer.',
                        'Come closer, dragon. My chains will bring you down into the sea.',
                    ),
                ),
                line(
                    VORLAG,
                    L(
                        'J’ai brûlé des flottes entières avant même la naissance de ton grand-père.',
                        'I burned entire fleets before your grandfather was even born.',
                    ),
                ),
                line(
                    GRUK,
                    L(
                        'Retenez-les. Je descends dans la cale chercher notre œuf.',
                        'Hold them back. I am going down to the hold to find our egg.',
                    ),
                ),
            ],
            win: line(
                'pi_barbe_grise',
                L(
                    'Le navire est à vous, mais la cale est vide ! Le contrat disait de livrer l’œuf. Nous l’avons livré hier.',
                    'The ship is yours, but the hold is empty! The contract was to deliver the egg. We delivered it yesterday.',
                ),
            ),
            lose: line(
                'pi_barbe_grise',
                L(
                    'Visez l’aile gauche. Quand il tombera, la mer achèvera notre ouvrage.',
                    'Aim for the left wing. The sea will finish him when he falls.',
                ),
            ),
            aftermath: L(
                'La cale est vide. L’œuf a été débarqué la veille dans un port de pierre taillé dans la falaise, où les nains l’attendaient. Pour la première fois depuis des siècles, Vorlag brûle un navire entier, de colère. Cendrine ne l’arrête pas.',
                'The hold is empty. The egg was landed the day before in a stone port carved into the cliff, where the dwarves awaited it. For the first time in centuries, Vorlag burns an entire ship in anger. Cendrine does not stop him.',
            ),
        },
        {
            title: L('Le Port de pierre', 'The Stone Port'),
            foe: 'na_helga',
            pitch: L(
                'Forcez le port des nains, hérissé de canons.',
                'Force your way into the dwarves’ port, bristling with cannons.',
            ),
            tale: L(
                'Le port des nains est une forteresse : quais de granit, chaîne tendue en travers de la passe et canons sur chaque rempart. Helgor le canonnier les commande. Ce matin, il a vu passer la caisse de l’œuf sous escorte, sur la route des montagnes.',
                'The dwarves’ port is a fortress: granite quays, a chain across the channel and cannons on every rampart. Helgor the gunner commands them. This morning he watched the egg’s crate pass under escort, onto the mountain road.',
            ),
            before: [
                line(
                    'na_helga',
                    L(
                        'Un battement d’ailes de plus et je fais feu ! Ces canons ont été coulés pour tuer des bêtes comme vous.',
                        'One more wingbeat and I open fire! These cannons were cast to kill beasts like you.',
                    ),
                ),
                line(
                    CENDRINE,
                    L(
                        'Rendez-nous l’œuf, et nous repartirons sans brûler une seule pierre.',
                        'Give us back the egg, and we will leave without burning a single stone.',
                    ),
                ),
                line(
                    'na_helga',
                    L(
                        'Mon peuple a froid, dompteuse. Je défendrai son espoir.',
                        'My people are cold, dragon tamer. I will defend their hope.',
                    ),
                ),
            ],
            win: line(
                'na_helga',
                L(
                    'Allez donc chercher la caisse. Mais vous ne franchirez pas les portes de fer. Personne ne les a jamais forcées.',
                    'Go and seek the crate. But you will not breach the iron gates. No one has ever forced them.',
                ),
            ),
            lose: line(
                'na_helga',
                L(
                    'Rechargez ! Que leurs écailles servent de boucliers aux nôtres.',
                    'Reload! Let their scales make shields for our own.',
                ),
            ),
            aftermath: L(
                'Les canons se taisent. Dans les ruines du port, Cendrine trouve des enfants nains enveloppés de couvertures, près d’un brasero mourant. Ils la regardent sans fuir. Elle voit le froid qui les ronge et repart sans un mot.',
                'The cannons fall silent. In the ruins of the port, Cendrine finds dwarf children wrapped in blankets beside a dying brazier. They watch her without fleeing. She sees the cold consuming them and leaves without a word.',
            ),
        },
        {
            title: L('Les Portes de fer', 'The Iron Gates'),
            foe: 'na_durgan',
            pitch: L('Ouvrez de force les portes du royaume nain.', 'Break open the gates of the dwarf kingdom.'),
            tale: L(
                'La route des montagnes s’arrête devant les portes de fer du royaume nain, hautes comme dix dragons. Le Haut-roi Durgan les garde en personne. Il se défie de Brunnar et de son grimoire, mais ne livrera pas son peuple à ceux qui le haïssent.',
                'The mountain road ends before the iron gates of the dwarf kingdom, as tall as ten dragons. High King Durgan guards them himself. He distrusts Brunnar and his grimoire, but will not surrender his people to those who hate them.',
            ),
            before: [
                line(
                    'na_durgan',
                    L(
                        'Vos ancêtres ont pillé les miens. Nos trésors dorment encore dans vos cavernes.',
                        'Your ancestors plundered mine. Our treasures still sleep in your caves.',
                    ),
                ),
                line(VORLAG, L('Et vous prenez nos enfants en paiement ?', 'And you take our children as payment?')),
                line(
                    'na_durgan',
                    L(
                        'Je n’ai pas volé cet œuf. Mais aucun dragon n’entrera chez moi.',
                        'I did not steal that egg. But no dragon shall enter my halls.',
                    ),
                ),
            ],
            win: line(
                'na_durgan',
                L(
                    'Passez. Et quand vous trouverez Brunnar… souvenez-vous que mon peuple meurt de froid.',
                    'Go through. And when you find Brunnar… remember that my people are dying of cold.',
                ),
            ),
            lose: line(
                'na_durgan',
                L(
                    'Fermez les portes. Que leurs morts gèlent sur la montagne.',
                    'Shut the gates. Let their dead freeze upon the mountain.',
                ),
            ),
            aftermath: L(
                'Les portes s’ouvrent. Au fond du royaume, une lueur orange bat à travers la roche, comme un cœur. Gruk presse son oreille contre la pierre et pâlit : « Il est en train d’éclore. Dans la forge. »',
                'The gates open. Deep in the kingdom, an orange glow pulses through the rock, like a heart. Gruk presses his ear to the stone and turns pale: “It is hatching. In the forge.”',
            ),
        },
        {
            title: L('La Forge éternelle', 'The Eternal Forge'),
            foe: 'na_brunhilde',
            heart: 20,
            mana: 2,
            pitch: L(
                'Arrachez l’œuf à l’enclume avant le coup de marteau.',
                'Snatch the egg from the anvil before the hammer falls.',
            ),
            tale: L(
                'La Forge éternelle est immense, et presque prête. Au centre, sur l’enclume, l’œuf rougeoie et se fend. Brunnar lève son marteau : un seul coup au bon moment, et le feu du dragonneau passera dans la forge à jamais. Tous les forgerons du royaume se tiennent à ses côtés.',
                'The Eternal Forge is vast, and nearly ready. At its center, on the anvil, the egg glows red and cracks. Brunnar raises his hammer: one blow at the right moment, and the hatchling’s fire will pass into the forge forever. Every smith in the kingdom stands beside him.',
            ),
            before: [
                line(
                    'na_brunhilde',
                    L(
                        'Un dragon pour tout un peuple. Je porterai sa mort, si les miens peuvent vivre mille ans au chaud.',
                        'One dragon for an entire people. I will bear his death if mine can live a thousand years in warmth.',
                    ),
                ),
                line(
                    CENDRINE,
                    L(
                        'Il est vivant, Brunnar. Tu l’entends ? Il gratte la coquille.',
                        'He is alive, Brunnar. Do you hear him? He is scratching at the shell.',
                    ),
                ),
                line(
                    'na_brunhilde',
                    L(
                        'Je l’entends. C’est pour cela que je dois frapper maintenant.',
                        'I hear him. That is why I must strike now.',
                    ),
                ),
            ],
            win: line(
                'na_brunhilde',
                L(
                    'Le marteau… Je n’ai pas pu frapper. Il m’a regardé, à travers la coquille.',
                    'The hammer… I could not strike. He looked at me, through the shell.',
                ),
            ),
            lose: line(
                'na_brunhilde',
                L(
                    'Le feu ne s’éteindra jamais. On l’appellera la Forge du Dernier Dragon.',
                    'The fire will never go out. They will call it the Forge of the Last Dragon.',
                ),
            ),
        },
    ],
    epilogue: [
        L(
            'La coquille éclate sur l’enclume. Un dragonneau rouge sort la tête, éternue une flamme et embrase tous les fourneaux de la forge. Les nains se taisent. Personne ne savait qu’un dragon pouvait leur donner ce feu et survivre.',
            'The shell bursts on the anvil. A red hatchling raises his head, sneezes a flame and lights every furnace in the forge. The dwarves fall silent. No one knew a dragon could give them this fire and survive.',
        ),
        L(
            'Cendrine conclut un marché avec Durgan : chaque hiver, le petit reviendra allumer les forges. En échange, les nains rendront aux dragons ce qu’ils leur doivent et laisseront leurs œufs en paix. Brunnar signe le premier. Vorlag signe d’une griffe, sans oublier les morts.',
            'Cendrine strikes a bargain with Durgan: each winter, the little one will return to light the forges. In return, the dwarves will repay their debt to the dragons and leave their eggs in peace. Brunnar signs first. Vorlag signs with a claw, remembering the dead.',
        ),
        L(
            'Le dragonneau se nomme Braise. Il dort sur l’enclume et mange du charbon ; il a déjà mordu Gruk deux fois. Sur le mont Ardent, Cendrine laisse le nid vide tel quel, en mémoire de ceux qui sont morts pour cet œuf, des deux côtés.',
            'The hatchling is named Ember. He sleeps on the anvil and eats coal; he has already bitten Gruk twice. On Mount Ardent, Cendrine leaves the empty nest untouched, in memory of those who died for this egg on both sides.',
        ),
    ],
});
