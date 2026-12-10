// Campagne « La Reine sous la terre » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'fees',
    version: 1,
    faction: 'fees',
    title: {
        fr: 'La Reine sous la terre',
        en: 'The Queen Beneath the Earth',
    },
    pitch: {
        fr: 'Les morts ont pris Titania pour l’ensevelir vivante au septième coup de cloche. Seule la fée qu’elle bannit ose les poursuivre.',
        en: 'The dead have taken Titania to bury her alive at the seventh bell. Only the fairy she banished dares pursue them.',
    },
    map: 'carte_hist_fees',
    titleReward: {
        fr: 'Gardienne des vivants',
        en: 'Guardian of the Living',
    },
    heroes: ['fe_morgane', 'fe_pic', 'fe_brume'],
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Au Bois-Lune, Titania règne depuis mille ans sans vieillir. Sa cour garde le silence sur ce prodige. Dans les villages des hommes, chaque siècle, une jeune fille s’endort et ne se réveille jamais.',
                en: 'In the Moonwood, Titania has reigned for a thousand years without aging. Her court keeps silent about this wonder. In the villages of men, each century, a young girl falls asleep and never wakes again.',
            },
            img: 'hist_fees_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Cette nuit, une cloche sonne au cœur de la forêt. La légion des morts pénètre au palais, lie la reine de racines noires et l’emporte vivante vers la Nécropole. Au septième coup, elle sera ensevelie. La cour s’est réfugiée sous les champignons.',
                en: 'Tonight, a bell tolls in the heart of the forest. The legion of the dead enters the palace, binds the queen in black roots and carries her alive toward the Necropolis. At the seventh stroke she will be buried. The court has taken refuge beneath the mushrooms.',
            },
            img: 'hist_fees_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Seule Morgane se lève : la fée du mauvais œil, bannie de la cour par la reine il y a cent ans. Pic la suit, tenu par une vieille dette. À l’orée du bois, une jeune mortelle pieds nus les attend, une lanterne à la main. Brume devait mourir cette année.',
                en: 'Only Morgane rises: the evil-eye fairy, banished from court by the queen a hundred years ago. Pic follows, bound by an old debt. At the forest edge, a barefoot young mortal awaits them, lantern in hand. Mist was meant to die this year.',
            },
            img: 'hist_fees_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_fees_1',
            title: {
                fr: 'Le Cortège',
                en: 'The Procession',
            },
            pitch: {
                fr: 'Rattrapez le cortège des morts avant sa sortie du Bois-Lune.',
                en: 'Catch the procession of the dead before it leaves the Moonwood.',
            },
            tale: {
                fr: 'Le cortège avance entre les arbres : quatre cents morts portent en silence la reine sur un brancard de branches noires. Sire Osric ferme la marche, l’épée nue. Il y a cent ans, ce chevalier a perdu sa fille, la dernière mortelle sacrifiée à la place de Titania, que Morgane avait refusé de désigner.',
                en: 'The procession moves through the trees: four hundred dead carry the queen in silence on a litter of black branches. Sir Osric brings up the rear, sword drawn. A hundred years ago, this knight lost his daughter, the last mortal sacrificed in Titania’s place, whom Morgan had refused to name.',
            },
            img: 'hist_fees_ch1',
            foe: 'sq_osric',
            before: [
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Retournez à votre bois, fées. Nul vivant ne détournera ce cortège de sa route.',
                        en: 'Go back to your woods, fairies. No living soul will turn this procession aside.',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'Tu conduis une reine vivante à la tombe. Quel crime justifie une telle sentence ?',
                        en: 'You carry a living queen to the grave. What crime could warrant such a sentence?',
                    },
                },
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Ma fille avait quinze ans. Elle est morte pour que ta reine vive ; la terre réclame enfin son dû.',
                        en: 'My daughter was fifteen. She died so your queen could live; the earth now claims its due.',
                    },
                },
            ],
            win: {
                who: 'sq_osric',
                text: {
                    fr: 'Remporte tous les combats que tu voudras, fée. La cloche sonnera quand même.',
                    en: 'Win every battle you wish, fairy. Still the bell will toll.',
                },
            },
            lose: {
                who: 'sq_osric',
                text: {
                    fr: 'Retourne dans ton bois. Les morts attendront le temps qu’il faudra pour elle.',
                    en: 'Go back to your woods. The dead will wait as long as they must for her.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Osric recule dans les fougères, mais le cortège poursuit sa marche. La première cloche sonne. Derrière Morgane, Brume demande pourquoi la reine l’a bannie. Morgane garde le silence et avance.',
                        en: 'Osric retreats into the ferns, but the procession marches on. The first bell tolls. Behind Morgane, Mist asks why the queen banished her. Morgane keeps silent and walks on.',
                    },
                    img: 'hist_fees_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_fees_1',
            pos: {
                x: 0.14,
                y: 0.73,
            },
        },
        {
            id: 'hist_fees_2',
            title: {
                fr: 'Le Pont des noms',
                en: 'The Bridge of Names',
            },
            pitch: {
                fr: 'Franchissez la rivière noire avant que Mortifer ne rompe le pont derrière le cortège.',
                en: 'Cross the black river before Mortifer breaks the bridge behind the procession.',
            },
            tale: {
                fr: 'Le cortège franchit la rivière noire sur un pont d’ossements. Chaque planche porte le nom d’une mortelle sacrifiée à la reine : il y en a dix. La onzième est vierge. Mortifer, le sorcier squelette, garde le pont et attend son inscription.',
                en: 'The procession crosses the black river on a bridge of bones. Each plank bears the name of a mortal sacrificed to the queen: there are ten. The eleventh is blank. Mortifer, the skeleton sorcerer, guards the bridge and waits for its inscription.',
            },
            img: 'hist_fees_ch2',
            foe: 'sq_mortifer',
            before: [
                {
                    who: 'sq_mortifer',
                    text: {
                        fr: 'Dix noms. Une fille de meunier, une bergère, une fille de forgeron… Ta reine ne les a jamais vues.',
                        en: 'Ten names. A miller’s daughter, a shepherdess, a blacksmith’s daughter… Your queen never saw them.',
                    },
                },
                {
                    who: 'fe_brume',
                    text: {
                        fr: 'Cette planche sans nom… elle est pour moi ?',
                        en: 'That nameless plank… is it meant for me?',
                    },
                },
                {
                    who: 'sq_mortifer',
                    text: {
                        fr: 'Elle t’attend depuis ta naissance. Essaie donc de passer ; les autres noms resteront ici.',
                        en: 'It has awaited you since birth. Try to cross; the other names will remain here.',
                    },
                },
            ],
            win: {
                who: 'sq_mortifer',
                text: {
                    fr: 'Passe. Lis leurs noms en traversant : tu trahis chacune de ces mortes.',
                    en: 'Cross. Read their names as you pass: you betray every one of these dead.',
                },
            },
            lose: {
                who: 'sq_mortifer',
                text: {
                    fr: 'Encore une planche à graver. Il y en aura toujours une autre.',
                    en: 'Another plank to carve. There will always be another.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Avec une pierre, Brume grave son nom sur la planche vide, en petites lettres. « Si je meurs, ce sera par mon choix. » Pic dépose une fleur sur le bois, parmi les noms des mortes. La deuxième, puis la troisième cloche sonnent.',
                        en: 'With a stone, Mist carves her name in small letters on the blank plank. “If I die, it will be my choice.” Pic lays a flower on the wood, among the names of the dead. The second bell tolls, then the third.',
                    },
                    img: 'hist_fees_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_fees_2',
            pos: {
                x: 0.28,
                y: 0.5,
            },
        },
        {
            id: 'hist_fees_3',
            title: {
                fr: 'La Veillée des stèles',
                en: 'The Vigil of Stones',
            },
            pitch: {
                fr: 'Traversez le champ des stèles, où Dame Ombrelle défend le passage.',
                en: 'Cross the field of gravestones, where Lady Umbra guards the way.',
            },
            tale: {
                fr: 'Au-delà de la rivière, des stèles penchées couvrent le champ à perte de vue. Dame Ombrelle, la nécromancienne, attend sous son ombrelle de dentelle noire. À la vue de Morgane, elle sourit et prononce son nom comme celui d’une complice.',
                en: 'Beyond the river, leaning gravestones cover the field as far as the eye can see. Lady Umbra, the necromancer, waits beneath her black lace parasol. At the sight of Morgane, she smiles and speaks her name as if greeting an accomplice.',
            },
            img: 'hist_fees_ch3',
            foe: 'sq_ombrelle',
            before: [
                {
                    who: 'sq_ombrelle',
                    text: {
                        fr: 'Morgane. Sans toi, nous n’aurions jamais trouvé la reine. Viens-tu réclamer ta part du prix ?',
                        en: 'Morgane. Without you we would never have found the queen. Have you come to claim your share?',
                    },
                },
                {
                    who: 'fe_brume',
                    text: {
                        fr: 'Que veut-elle dire, Morgane ?',
                        en: 'What does she mean, Morgane?',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'La vérité. Je leur ai révélé où elle dormait pour mettre fin au marché. Je ne savais pas qu’ils l’enterreraient vivante.',
                        en: 'The truth. I told them where she slept to end the bargain. I did not know they would bury her alive.',
                    },
                },
            ],
            win: {
                who: 'sq_ombrelle',
                text: {
                    fr: 'Tu as ouvert la porte aux morts, fée. Tu ne pourras pas la refermer à demi.',
                    en: 'You opened the door to the dead, fairy. You cannot close it halfway again.',
                },
            },
            lose: {
                who: 'sq_ombrelle',
                text: {
                    fr: 'Reste parmi nous. Tu as déjà choisi ton camp autrefois.',
                    en: 'Stay with us. You chose your side once before.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Brume s’arrête entre deux stèles. Morgane lui avoue tout : cent ans plus tôt, la reine lui avait ordonné de choisir la prochaine mortelle. Elle avait refusé ; on l’avait bannie. Brume ne répond pas, mais reprend la route à ses côtés. La quatrième cloche sonne.',
                        en: 'Mist stops between two gravestones. Morgane tells her everything: a hundred years ago, the queen ordered her to choose the next mortal. She refused and was banished. Mist says nothing, but walks on beside her. The fourth bell tolls.',
                    },
                    img: 'hist_fees_scene3',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_fees_3',
            pos: {
                x: 0.5,
                y: 0.74,
            },
        },
        {
            id: 'hist_fees_4',
            title: {
                fr: 'Les Portes de la Nécropole',
                en: 'The Gates of the Necropolis',
            },
            pitch: {
                fr: 'Brisez les rangs de la légion aux portes de la Nécropole.',
                en: 'Break the legion’s ranks at the gates of the Necropolis.',
            },
            tale: {
                fr: 'Devant les portes de la Nécropole, la légion serre les rangs : des milliers de boucliers, de lances et d’orbites vides. Sur son cheval d’os, le Général des tombes commande. Il ne hait pas les fées ; il veut faire payer à Titania sa dette de sang.',
                en: 'Before the gates of the Necropolis, the legion closes ranks: thousands of shields, spears and empty sockets. On his horse of bones, the General of Tombs commands. He does not hate fairies; he means to make Titania pay her blood debt.',
            },
            img: 'hist_fees_ch4',
            foe: 'sq_general',
            before: [
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Mille ans volés, dix vies que d’autres ont payées. Cette dette doit être soldée.',
                        en: 'A thousand stolen years, ten lives paid by others. This debt must be settled.',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'Réclame ta dette, mais ne l’enterre pas vivante. Une tombe ne rendra aucune des mortes.',
                        en: 'Claim your debt, but do not bury her alive. A grave will bring none of the dead back.',
                    },
                },
                {
                    who: 'fe_pic',
                    text: {
                        fr: 'Combien faudra-t-il de morts pour acquitter cette dette ?',
                        en: 'How many more must die to settle this debt at last?',
                    },
                },
            ],
            win: {
                who: 'sq_general',
                text: {
                    fr: 'Le Fossoyeur attend au fond. Il ne compte pas les morts : il les enterre.',
                    en: 'The Gravedigger waits below. He does not count the dead: he buries them.',
                },
            },
            lose: {
                who: 'sq_general',
                text: {
                    fr: 'Inscrivez leurs noms au registre. Leur dette commence ce soir.',
                    en: 'Enter their names in the ledger. Their debt begins tonight.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les portes s’ouvrent dans un long grincement. Au fond de la Nécropole, une pelle frappe la terre sans relâche, et la sixième cloche résonne. Dans le noir, Titania crie un nom : pour la première fois depuis cent ans, celui de Morgane.',
                        en: 'The gates open with a long creak. Deep in the Necropolis, a shovel strikes the earth without pause, and the sixth bell rings out. In the dark, Titania cries a name: for the first time in a hundred years, Morgane’s.',
                    },
                    img: 'hist_fees_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_fees_4',
            pos: {
                x: 0.63,
                y: 0.4,
            },
        },
        {
            id: 'hist_fees_5',
            title: {
                fr: 'Le Septième Coup',
                en: 'The Seventh Stroke',
            },
            pitch: {
                fr: 'Arrachez Titania au Fossoyeur avant le septième coup de cloche.',
                en: 'Tear Titania from the Gravedigger before the seventh bell tolls.',
            },
            tale: {
                fr: 'Au cœur de la Nécropole bée une fosse si profonde que son fond échappe au regard. Le Fossoyeur, grand squelette courbé sur sa pelle, la creuse depuis le premier marché, une pelletée chaque nuit. Titania attend au bord, enchaînée. Au-dessus, le battant se lève pour le septième coup.',
                en: 'At the heart of the Necropolis gapes a pit so deep its bottom is hidden from sight. The Gravedigger, a tall skeleton bent over his shovel, has dug it since the first bargain, one shovelful each night. Titania waits at the edge, in chains. Above, the clapper rises for the seventh stroke.',
            },
            img: 'hist_fees_ch5',
            foe: 'sq_fossoyeur',
            heart: 13,
            mana: 1,
            before: [
                {
                    who: 'sq_fossoyeur',
                    text: {
                        fr: 'Mille ans que je creuse, une pelletée chaque nuit. Ce soir, la tombe est prête pour elle.',
                        en: 'A thousand years I have dug, one shovelful each night. Tonight the grave is ready for her.',
                    },
                },
                {
                    who: 'fe_titania',
                    text: {
                        fr: 'Morgane… pardonne-moi. J’avais peur de mourir.',
                        en: 'Morgane… forgive me. I was afraid to die.',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'Personne ne veut mourir. Cela ne donne à personne le droit de sacrifier autrui. Pose ta pelle, Fossoyeur.',
                        en: 'No one wants to die. That gives no one the right to sacrifice another. Put down your shovel, Gravedigger.',
                    },
                },
            ],
            win: {
                who: 'sq_fossoyeur',
                text: {
                    fr: 'Une tombe vide, après mille ans… Je la garderai. Un jour, elle devra y descendre.',
                    en: 'An empty grave, after a thousand years… I will keep it. One day she must descend into it.',
                },
            },
            lose: {
                who: 'sq_fossoyeur',
                text: {
                    fr: 'Sept coups. La terre tombe. Puis le silence.',
                    en: 'Seven strokes. The earth falls. Then silence.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'fe_couronne_mortelle',
                title: true,
                heroes: ['fe_brume'],
            },
            trophy: 'tr_hist_fees_5',
            pos: {
                x: 0.84,
                y: 0.65,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Le septième coup sonne au-dessus de la tombe vide. Devant les morts rassemblés, Titania renonce au marché : aucune mortelle ne mourra plus à sa place. Les vies volées restent perdues, mais la légion baisse ses lances et regagne ses tombeaux.',
                en: 'The seventh stroke tolls over the empty grave. Before the gathered dead, Titania renounces the bargain: no mortal will die in her place again. The stolen lives remain lost, but the legion lowers its spears and returns to its tombs.',
            },
            img: 'hist_fees_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Au matin, une ride marque le coin de l’œil de la reine, la première depuis mille ans. Devant la cour, elle demande pardon à Morgane et lui rend sa place. Morgane accepte à une condition : que Brume demeure auprès d’elle, devant tous.',
                en: 'By morning, a wrinkle marks the corner of the queen’s eye, the first in a thousand years. Before the court, she asks Morgane’s forgiveness and restores her place. Morgane accepts on one condition: Mist must remain beside her, before them all.',
            },
            img: 'hist_fees_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Brume, qui ne devait pas voir l’été, reçoit des ailes de la reine. Elle en porte le poids en silence. Pic veille près d’elle ; Titania n’oublie pas le prix des années volées.',
                en: 'Mist, who was never meant to see summer, receives wings from the queen. She bears their weight in silence. Pic keeps watch beside her; Titania does not forget the price of the stolen years.',
            },
            img: 'hist_fees_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
