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
        fr: 'Les morts ont enlevé la reine Titania pour l’enterrer vivante au septième coup de cloche. Seule Morgane, la fée qu’elle a bannie, part la sauver.',
        en: 'The dead have taken Queen Titania to bury her alive at the seventh toll of the bell. Only Morgan, the fairy she banished, sets out to save her.',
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
                fr: 'Au Bois-Lune, Titania règne depuis mille ans sans vieillir. Personne à la cour ne demande comment. Dans les villages des hommes, une fois par siècle, une jeune fille s’endort et ne se réveille jamais.',
                en: 'In Moonwood, Titania has reigned for a thousand years without growing old. No one at court asks how. In the villages of men, once a century, a young girl falls asleep and never wakes up.',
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
                fr: 'Seule Morgane part à sa poursuite. C’est la fée du mauvais œil, bannie de la cour par la reine il y a cent ans. Pic la suit, parce qu’il lui doit un service. À la lisière du bois, une jeune mortelle pieds nus les attend, une lanterne à la main. Elle s’appelle Brume, et elle devait mourir cette année.',
                en: 'Only Morgan goes after her. She is the evil-eye fairy, banished from court by the queen a hundred years ago. Pic follows her, because he owes her a favour. At the edge of the wood, a barefoot young mortal waits for them, a lantern in her hand. Her name is Mist, and she was meant to die this year.',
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
                fr: 'Le cortège avance entre les arbres : quatre cents morts portent la reine en silence sur un brancard de branches noires. Sire Osric marche derrière, l’épée à la main. Il y a cent ans, sa fille a été la dernière mortelle à mourir pour que Titania reste jeune.',
                en: 'The procession moves between the trees: four hundred dead carry the queen in silence on a stretcher of black branches. Sir Osric walks behind, sword in hand. A hundred years ago, his daughter was the last mortal to die so that Titania could stay young.',
            },
            img: 'hist_fees_ch1',
            foe: 'sq_osric',
            before: [
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Retournez dans votre bois, fées. Aucun vivant n’arrêtera ce cortège.',
                        en: 'Go back to your wood, fairies. No living being will stop this procession.',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'Tu emmènes une reine vivante à la tombe. Qu’a-t-elle fait pour mériter ça ?',
                        en: 'You are taking a living queen to the grave. What has she done to deserve that?',
                    },
                },
                {
                    who: 'sq_osric',
                    text: {
                        fr: 'Ma fille avait quinze ans. Elle est morte pour que ta reine reste jeune. Maintenant, c’est à elle de payer.',
                        en: 'My daughter was fifteen. She died so that your queen could stay young. Now it is her turn to pay.',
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
                    fr: 'Retourne dans ton bois. Les morts sont patients.',
                    en: 'Go back to your wood. The dead are patient.',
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
                fr: 'Le cortège traverse la rivière noire sur un pont fait d’ossements. Sur chaque planche est gravé le nom d’une mortelle morte pour la reine : il y en a dix. La onzième planche n’a pas encore de nom. Mortifer, le sorcier squelette, garde le pont.',
                en: 'The procession crosses the black river on a bridge made of bones. On each plank is carved the name of a mortal girl who died for the queen: there are ten. The eleventh plank has no name yet. Mortifer, the skeleton sorcerer, guards the bridge.',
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
                        fr: 'Oui. Elle est prête depuis ta naissance. Essaie donc de passer.',
                        en: 'Yes. It has been ready since you were born. Go on, try to cross.',
                    },
                },
            ],
            win: {
                who: 'sq_mortifer',
                text: {
                    fr: 'Passe. Mais lis leurs noms en traversant : en sauvant la reine, tu oublies ces mortes.',
                    en: 'Cross. But read their names as you go: by saving the queen, you forget these dead girls.',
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
                fr: 'De l’autre côté de la rivière, un champ entier est couvert de vieilles tombes. Dame Ombrelle, la nécromancienne, attend sous son ombrelle de dentelle noire. Quand elle voit Morgane, elle sourit et la salue comme une alliée.',
                en: 'Across the river, a whole field is covered with old graves. Lady Umbrella, the necromancer, waits under her black lace parasol. When she sees Morgan, she smiles and greets her like an ally.',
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
                    fr: 'Tu as aidé les morts, fée. Maintenant, tu ne peux plus les arrêter.',
                    en: 'You helped the dead, fairy. Now you cannot stop them.',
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
                fr: 'Devant les portes de la Nécropole, la légion se met en rangs : des milliers de squelettes armés de boucliers et de lances. Sur son cheval d’os, le Général des tombes les commande. Il ne déteste pas les fées. Il veut faire payer à Titania la mort des jeunes filles.',
                en: 'Before the gates of the Necropolis, the legion forms ranks: thousands of skeletons armed with shields and spears. On his bone horse, the Tomb General commands them. He does not hate the fairies. He wants Titania to pay for the deaths of the young girls.',
            },
            img: 'hist_fees_ch4',
            foe: 'sq_general',
            before: [
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Elle a vécu mille ans en prenant la vie de dix jeunes filles. Elle doit payer.',
                        en: 'She has lived a thousand years by taking the lives of ten young girls. She must pay.',
                    },
                },
                {
                    who: 'fe_morgane',
                    text: {
                        fr: 'Punis-la, mais ne l’enterre pas vivante. Ça ne ramènera aucune des mortes.',
                        en: 'Punish her, but don’t bury her alive. It won’t bring back any of the dead girls.',
                    },
                },
                {
                    who: 'fe_pic',
                    text: {
                        fr: 'Et combien de morts encore, pour que ça s’arrête ?',
                        en: 'And how many more deaths before it stops?',
                    },
                },
            ],
            win: {
                who: 'sq_general',
                text: {
                    fr: 'Allez-y. Le Fossoyeur vous attend au fond, et lui ne vous laissera pas passer.',
                    en: 'Go on. The Gravedigger is waiting for you at the bottom, and he will not let you through.',
                },
            },
            lose: {
                who: 'sq_general',
                text: {
                    fr: 'Gravez leurs noms sur le pont. Elles mourront avec leur reine.',
                    en: 'Carve their names on the bridge. They will die with their queen.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les portes s’ouvrent en grinçant. Au fond de la Nécropole, on entend une pelle creuser, et la sixième cloche sonne. Dans le noir, Titania crie un nom : pour la première fois depuis cent ans, celui de Morgane.',
                        en: 'The gates creak open. Deep in the Necropolis, a shovel can be heard digging, and the sixth bell tolls. In the dark, Titania cries out a name: for the first time in a hundred years, Morgan’s.',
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
                fr: 'Au centre de la Nécropole, il y a une fosse si profonde qu’on n’en voit pas le fond. Le Fossoyeur, un grand squelette courbé sur sa pelle, la creuse depuis le premier sacrifice, une pelletée chaque nuit. Titania attend au bord, enchaînée. La cloche va sonner le septième coup.',
                en: 'At the centre of the Necropolis is a pit so deep its bottom cannot be seen. The Gravedigger, a tall skeleton bent over his shovel, has been digging it since the first sacrifice, one shovelful each night. Titania waits at the edge, in chains. The bell is about to toll the seventh time.',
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
                        fr: 'Personne ne veut mourir. Mais ça ne donne pas le droit de faire mourir les autres à sa place. Pose ta pelle, Fossoyeur.',
                        en: 'No one wants to die. But that gives no one the right to make others die in their place. Put down your shovel, Gravedigger.',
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
                    fr: 'Le septième coup a sonné. Je l’enterre.',
                    en: 'The seventh toll has rung. I bury her.',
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
                fr: 'Le septième coup sonne au-dessus de la tombe vide. Devant tous les morts, Titania promet qu’aucune mortelle ne mourra plus pour elle. Les jeunes filles mortes ne reviendront pas, mais la légion baisse ses lances et retourne dans ses tombes.',
                en: 'The seventh toll rings over the empty grave. Before all the dead, Titania promises that no mortal girl will ever die for her again. The dead girls will not come back, but the legion lowers its spears and returns to its graves.',
            },
            img: 'hist_fees_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Au matin, la reine a une ride au coin de l’œil, la première depuis mille ans. Devant la cour, elle demande pardon à Morgane et lui rend sa place. Morgane accepte, à une condition : que Brume reste avec elle.',
                en: 'In the morning, the queen has a wrinkle at the corner of her eye, the first in a thousand years. Before the court, she asks Morgan’s forgiveness and gives her back her place. Morgan accepts, on one condition: that Mist stays with her.',
            },
            img: 'hist_fees_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Brume devait mourir avant l’été. La reine lui donne des ailes : elle devient une fée. Pic reste près d’elle. Et Titania, maintenant, vieillit comme tout le monde.',
                en: 'Mist was meant to die before summer. The queen gives her wings: she becomes a fairy. Pic stays close to her. And Titania now grows old like everyone else.',
            },
            img: 'hist_fees_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
