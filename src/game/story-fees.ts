import { L } from '../i18n.ts';
import { line, story } from './story-format.ts';

// Fées — « La Reine sous la terre » : Titania vit depuis mille ans parce qu'à chaque siècle une mortelle meurt à sa place.
// Les morts viennent réclamer la dette et l'emportent vivante pour l'enterrer au septième coup de cloche. Morgane, la fée
// bannie, mène la poursuite ; c'est elle qui a livré la cachette de la reine (révélé au chapitre 3). Ennemis : les squelettes.
const MORGANE = 'fe_morgane';
const PIC = 'fe_pic';
const BRUME = 'fe_brume';
const TITANIA = 'fe_titania';

export const QUEEN_BENEATH = story({
    faction: 'fees',
    title: L('La Reine sous la terre', 'The Queen Beneath the Earth'),
    pitch: L(
        'Les morts ont pris Titania pour l’ensevelir vivante au septième coup de cloche. Seule la fée qu’elle bannit ose les poursuivre.',
        'The dead have taken Titania to bury her alive at the seventh bell. Only the fairy she banished dares pursue them.',
    ),
    card: 'fe_couronne_mortelle',
    titleReward: L('Gardienne des vivants', 'Guardian of the Living'),
    intro: [
        L(
            'Au Bois-Lune, Titania règne depuis mille ans sans vieillir. Sa cour garde le silence sur ce prodige. Dans les villages des hommes, chaque siècle, une jeune fille s’endort et ne se réveille jamais.',
            'In the Moonwood, Titania has reigned for a thousand years without aging. Her court keeps silent about this wonder. In the villages of men, each century, a young girl falls asleep and never wakes again.',
        ),
        L(
            'Cette nuit, une cloche sonne au cœur de la forêt. La légion des morts pénètre au palais, lie la reine de racines noires et l’emporte vivante vers la Nécropole. Au septième coup, elle sera ensevelie. La cour s’est réfugiée sous les champignons.',
            'Tonight, a bell tolls in the heart of the forest. The legion of the dead enters the palace, binds the queen in black roots and carries her alive toward the Necropolis. At the seventh stroke she will be buried. The court has taken refuge beneath the mushrooms.',
        ),
        L(
            'Seule Morgane se lève : la fée du mauvais œil, bannie de la cour par la reine il y a cent ans. Pic la suit, tenu par une vieille dette. À l’orée du bois, une jeune mortelle pieds nus les attend, une lanterne à la main. Brume devait mourir cette année.',
            'Only Morgane rises: the evil-eye fairy, banished from court by the queen a hundred years ago. Pic follows, bound by an old debt. At the forest edge, a barefoot young mortal awaits them, lantern in hand. Mist was meant to die this year.',
        ),
    ],
    chapters: [
        {
            title: L('Le Cortège', 'The Procession'),
            foe: 'sq_osric',
            pitch: L(
                'Rattrapez le cortège des morts avant sa sortie du Bois-Lune.',
                'Catch the procession of the dead before it leaves the Moonwood.',
            ),
            tale: L(
                'Le cortège avance entre les arbres : quatre cents morts portent en silence la reine sur un brancard de branches noires. Sire Osric ferme la marche, l’épée nue. Il y a cent ans, ce chevalier a perdu sa fille, la dernière mortelle sacrifiée à la place de Titania, que Morgane avait refusé de désigner.',
                'The procession moves through the trees: four hundred dead carry the queen in silence on a litter of black branches. Sir Osric brings up the rear, sword drawn. A hundred years ago, this knight lost his daughter, the last mortal sacrificed in Titania’s place, whom Morgan had refused to name.',
            ),
            before: [
                line(
                    'sq_osric',
                    L(
                        'Retournez à votre bois, fées. Nul vivant ne détournera ce cortège de sa route.',
                        'Go back to your woods, fairies. No living soul will turn this procession aside.',
                    ),
                ),
                line(
                    MORGANE,
                    L(
                        'Tu conduis une reine vivante à la tombe. Quel crime justifie une telle sentence ?',
                        'You carry a living queen to the grave. What crime could warrant such a sentence?',
                    ),
                ),
                line(
                    'sq_osric',
                    L(
                        'Ma fille avait quinze ans. Elle est morte pour que ta reine vive ; la terre réclame enfin son dû.',
                        'My daughter was fifteen. She died so your queen could live; the earth now claims its due.',
                    ),
                ),
            ],
            win: line(
                'sq_osric',
                L(
                    'Remporte tous les combats que tu voudras, fée. La cloche sonnera quand même.',
                    'Win every battle you wish, fairy. Still the bell will toll.',
                ),
            ),
            lose: line(
                'sq_osric',
                L(
                    'Retourne dans ton bois. Les morts attendront le temps qu’il faudra pour elle.',
                    'Go back to your woods. The dead will wait as long as they must for her.',
                ),
            ),
            aftermath: L(
                'Osric recule dans les fougères, mais le cortège poursuit sa marche. La première cloche sonne. Derrière Morgane, Brume demande pourquoi la reine l’a bannie. Morgane garde le silence et avance.',
                'Osric retreats into the ferns, but the procession marches on. The first bell tolls. Behind Morgane, Mist asks why the queen banished her. Morgane keeps silent and walks on.',
            ),
        },
        {
            title: L('Le Pont des noms', 'The Bridge of Names'),
            foe: 'sq_mortifer',
            pitch: L(
                'Franchissez la rivière noire avant que Mortifer ne rompe le pont derrière le cortège.',
                'Cross the black river before Mortifer breaks the bridge behind the procession.',
            ),
            tale: L(
                'Le cortège franchit la rivière noire sur un pont d’ossements. Chaque planche porte le nom d’une mortelle sacrifiée à la reine : il y en a dix. La onzième est vierge. Mortifer, le sorcier squelette, garde le pont et attend son inscription.',
                'The procession crosses the black river on a bridge of bones. Each plank bears the name of a mortal sacrificed to the queen: there are ten. The eleventh is blank. Mortifer, the skeleton sorcerer, guards the bridge and waits for its inscription.',
            ),
            before: [
                line(
                    'sq_mortifer',
                    L(
                        'Dix noms. Une fille de meunier, une bergère, une fille de forgeron… Ta reine ne les a jamais vues.',
                        'Ten names. A miller’s daughter, a shepherdess, a blacksmith’s daughter… Your queen never saw them.',
                    ),
                ),
                line(
                    BRUME,
                    L('Cette planche sans nom… elle est pour moi ?', 'That nameless plank… is it meant for me?'),
                ),
                line(
                    'sq_mortifer',
                    L(
                        'Elle t’attend depuis ta naissance. Essaie donc de passer ; les autres noms resteront ici.',
                        'It has awaited you since birth. Try to cross; the other names will remain here.',
                    ),
                ),
            ],
            win: line(
                'sq_mortifer',
                L(
                    'Passe. Lis leurs noms en traversant : tu trahis chacune de ces mortes.',
                    'Cross. Read their names as you pass: you betray every one of these dead.',
                ),
            ),
            lose: line(
                'sq_mortifer',
                L(
                    'Encore une planche à graver. Il y en aura toujours une autre.',
                    'Another plank to carve. There will always be another.',
                ),
            ),
            aftermath: L(
                'Avec une pierre, Brume grave son nom sur la planche vide, en petites lettres. « Si je meurs, ce sera par mon choix. » Pic dépose une fleur sur le bois, parmi les noms des mortes. La deuxième, puis la troisième cloche sonnent.',
                'With a stone, Mist carves her name in small letters on the blank plank. “If I die, it will be my choice.” Pic lays a flower on the wood, among the names of the dead. The second bell tolls, then the third.',
            ),
        },
        {
            title: L('La Veillée des stèles', 'The Vigil of Stones'),
            foe: 'sq_ombrelle',
            pitch: L(
                'Traversez le champ des stèles, où Dame Ombrelle défend le passage.',
                'Cross the field of gravestones, where Lady Umbra guards the way.',
            ),
            tale: L(
                'Au-delà de la rivière, des stèles penchées couvrent le champ à perte de vue. Dame Ombrelle, la nécromancienne, attend sous son ombrelle de dentelle noire. À la vue de Morgane, elle sourit et prononce son nom comme celui d’une complice.',
                'Beyond the river, leaning gravestones cover the field as far as the eye can see. Lady Umbra, the necromancer, waits beneath her black lace parasol. At the sight of Morgane, she smiles and speaks her name as if greeting an accomplice.',
            ),
            before: [
                line(
                    'sq_ombrelle',
                    L(
                        'Morgane. Sans toi, nous n’aurions jamais trouvé la reine. Viens-tu réclamer ta part du prix ?',
                        'Morgane. Without you we would never have found the queen. Have you come to claim your share?',
                    ),
                ),
                line(BRUME, L('Que veut-elle dire, Morgane ?', 'What does she mean, Morgane?')),
                line(
                    MORGANE,
                    L(
                        'La vérité. Je leur ai révélé où elle dormait pour mettre fin au marché. Je ne savais pas qu’ils l’enterreraient vivante.',
                        'The truth. I told them where she slept to end the bargain. I did not know they would bury her alive.',
                    ),
                ),
            ],
            win: line(
                'sq_ombrelle',
                L(
                    'Tu as ouvert la porte aux morts, fée. Tu ne pourras pas la refermer à demi.',
                    'You opened the door to the dead, fairy. You cannot close it halfway again.',
                ),
            ),
            lose: line(
                'sq_ombrelle',
                L(
                    'Reste parmi nous. Tu as déjà choisi ton camp autrefois.',
                    'Stay with us. You chose your side once before.',
                ),
            ),
            aftermath: L(
                'Brume s’arrête entre deux stèles. Morgane lui avoue tout : cent ans plus tôt, la reine lui avait ordonné de choisir la prochaine mortelle. Elle avait refusé ; on l’avait bannie. Brume ne répond pas, mais reprend la route à ses côtés. La quatrième cloche sonne.',
                'Mist stops between two gravestones. Morgane tells her everything: a hundred years ago, the queen ordered her to choose the next mortal. She refused and was banished. Mist says nothing, but walks on beside her. The fourth bell tolls.',
            ),
        },
        {
            title: L('Les Portes de la Nécropole', 'The Gates of the Necropolis'),
            foe: 'sq_general',
            pitch: L(
                'Brisez les rangs de la légion aux portes de la Nécropole.',
                'Break the legion’s ranks at the gates of the Necropolis.',
            ),
            tale: L(
                'Devant les portes de la Nécropole, la légion serre les rangs : des milliers de boucliers, de lances et d’orbites vides. Sur son cheval d’os, le Général des tombes commande. Il ne hait pas les fées ; il veut faire payer à Titania sa dette de sang.',
                'Before the gates of the Necropolis, the legion closes ranks: thousands of shields, spears and empty sockets. On his horse of bones, the General of Tombs commands. He does not hate fairies; he means to make Titania pay her blood debt.',
            ),
            before: [
                line(
                    'sq_general',
                    L(
                        'Mille ans volés, dix vies que d’autres ont payées. Cette dette doit être soldée.',
                        'A thousand stolen years, ten lives paid by others. This debt must be settled.',
                    ),
                ),
                line(
                    MORGANE,
                    L(
                        'Réclame ta dette, mais ne l’enterre pas vivante. Une tombe ne rendra aucune des mortes.',
                        'Claim your debt, but do not bury her alive. A grave will bring none of the dead back.',
                    ),
                ),
                line(
                    PIC,
                    L(
                        'Combien faudra-t-il de morts pour acquitter cette dette ?',
                        'How many more must die to settle this debt at last?',
                    ),
                ),
            ],
            win: line(
                'sq_general',
                L(
                    'Le Fossoyeur attend au fond. Il ne compte pas les morts : il les enterre.',
                    'The Gravedigger waits below. He does not count the dead: he buries them.',
                ),
            ),
            lose: line(
                'sq_general',
                L(
                    'Inscrivez leurs noms au registre. Leur dette commence ce soir.',
                    'Enter their names in the ledger. Their debt begins tonight.',
                ),
            ),
            aftermath: L(
                'Les portes s’ouvrent dans un long grincement. Au fond de la Nécropole, une pelle frappe la terre sans relâche, et la sixième cloche résonne. Dans le noir, Titania crie un nom : pour la première fois depuis cent ans, celui de Morgane.',
                'The gates open with a long creak. Deep in the Necropolis, a shovel strikes the earth without pause, and the sixth bell rings out. In the dark, Titania cries a name: for the first time in a hundred years, Morgane’s.',
            ),
        },
        {
            title: L('Le Septième Coup', 'The Seventh Stroke'),
            foe: 'sq_fossoyeur',
            heart: 13,
            mana: 1,
            pitch: L(
                'Arrachez Titania au Fossoyeur avant le septième coup de cloche.',
                'Tear Titania from the Gravedigger before the seventh bell tolls.',
            ),
            tale: L(
                'Au cœur de la Nécropole bée une fosse si profonde que son fond échappe au regard. Le Fossoyeur, grand squelette courbé sur sa pelle, la creuse depuis le premier marché, une pelletée chaque nuit. Titania attend au bord, enchaînée. Au-dessus, le battant se lève pour le septième coup.',
                'At the heart of the Necropolis gapes a pit so deep its bottom is hidden from sight. The Gravedigger, a tall skeleton bent over his shovel, has dug it since the first bargain, one shovelful each night. Titania waits at the edge, in chains. Above, the clapper rises for the seventh stroke.',
            ),
            before: [
                line(
                    'sq_fossoyeur',
                    L(
                        'Mille ans que je creuse, une pelletée chaque nuit. Ce soir, la tombe est prête pour elle.',
                        'A thousand years I have dug, one shovelful each night. Tonight the grave is ready for her.',
                    ),
                ),
                line(
                    TITANIA,
                    L('Morgane… pardonne-moi. J’avais peur de mourir.', 'Morgane… forgive me. I was afraid to die.'),
                ),
                line(
                    MORGANE,
                    L(
                        'Personne ne veut mourir. Cela ne donne à personne le droit de sacrifier autrui. Pose ta pelle, Fossoyeur.',
                        'No one wants to die. That gives no one the right to sacrifice another. Put down your shovel, Gravedigger.',
                    ),
                ),
            ],
            win: line(
                'sq_fossoyeur',
                L(
                    'Une tombe vide, après mille ans… Je la garderai. Un jour, elle devra y descendre.',
                    'An empty grave, after a thousand years… I will keep it. One day she must descend into it.',
                ),
            ),
            lose: line(
                'sq_fossoyeur',
                L('Sept coups. La terre tombe. Puis le silence.', 'Seven strokes. The earth falls. Then silence.'),
            ),
        },
    ],
    epilogue: [
        L(
            'Le septième coup sonne au-dessus de la tombe vide. Devant les morts rassemblés, Titania renonce au marché : aucune mortelle ne mourra plus à sa place. Les vies volées restent perdues, mais la légion baisse ses lances et regagne ses tombeaux.',
            'The seventh stroke tolls over the empty grave. Before the gathered dead, Titania renounces the bargain: no mortal will die in her place again. The stolen lives remain lost, but the legion lowers its spears and returns to its tombs.',
        ),
        L(
            'Au matin, une ride marque le coin de l’œil de la reine, la première depuis mille ans. Devant la cour, elle demande pardon à Morgane et lui rend sa place. Morgane accepte à une condition : que Brume demeure auprès d’elle, devant tous.',
            'By morning, a wrinkle marks the corner of the queen’s eye, the first in a thousand years. Before the court, she asks Morgane’s forgiveness and restores her place. Morgane accepts on one condition: Mist must remain beside her, before them all.',
        ),
        L(
            'Brume, qui ne devait pas voir l’été, reçoit des ailes de la reine. Elle en porte le poids en silence. Pic veille près d’elle ; Titania n’oublie pas le prix des années volées.',
            'Mist, who was never meant to see summer, receives wings from the queen. She bears their weight in silence. Pic keeps watch beside her; Titania does not forget the price of the stolen years.',
        ),
    ],
});
