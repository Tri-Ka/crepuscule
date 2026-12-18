// Campagne « Le Serment des tombes » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'squelettes',
    version: 1,
    faction: 'squelettes',
    title: {
        fr: 'Le Serment des tombes',
        en: 'The Oath of Graves',
    },
    pitch: {
        fr: 'Menez les morts contre les royaumes vivants et réclamez une dette oubliée.',
        en: 'Lead the dead against the living kingdoms and claim a forgotten debt.',
    },
    map: 'carte_hist_squelettes',
    titleReward: {
        fr: 'Gardien du Serment',
        en: 'Keeper of the Oath',
    },
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Il y a mille ans, le ciel s’est déchiré et une tempête de feu s’est abattue sur le monde. Une armée de héros a donné sa vie pour refermer la Déchirure et sauver tous les peuples vivants.',
                en: 'A thousand years ago, the sky tore open and a firestorm fell upon the world. An army of heroes gave their lives to close the Rift and save every living people.',
            },
            img: 'hist_squelettes_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Humains, nains, elfes et fées ont juré d’honorer leurs tombes pour toujours. Puis les siècles ont passé. Des cités, des mines, des jardins et des palais ont recouvert les sépultures, et plus personne ne se souvient de rien.',
                en: 'Humans, dwarves, elves and fairies swore to honor their graves forever. Then the centuries passed. Cities, mines, gardens and palaces covered the burial grounds, and nobody remembers anything anymore.',
            },
            img: 'hist_squelettes_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Quand un chantier éventre sa tombe, le général des héros se relève. Il appelle ses soldats, et des milliers de morts répondent. Ensemble, ils marchent sur les royaumes pour reprendre leurs tombes. Les vivants apprendront à craindre ceux qui les ont sauvés.',
                en: 'When a building site breaks open his grave, the general of the heroes rises. He calls his soldiers, and thousands of dead answer. Together they march on the kingdoms to take back their graves. The living will learn to fear those who saved them.',
            },
            img: 'hist_squelettes_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_squelettes_1',
            title: {
                fr: 'La cité sous la pierre',
                en: 'The City Under the Stone',
            },
            pitch: {
                fr: 'Marchez sur la cité humaine bâtie sur vos tombes.',
                en: 'March on the human city built over your graves.',
            },
            tale: {
                fr: 'La légion descend l’ancienne route de la guerre, envahie d’herbes. Au bord du chemin, le général reconnaît une borne qu’il a lui-même fait planter : elle marquait l’entrée du grand cimetière des héros. Aujourd’hui, une cité humaine s’étend dessus, et ses caves descendent jusqu’aux tombes.',
                en: 'The legion marches down the old war road, overgrown with grass. By the roadside, the general recognizes a marker he had planted himself: it marked the entrance to the great cemetery of heroes. Today a human city sprawls over it, and its cellars reach down into the graves.',
            },
            img: 'hist_squelettes_ch1',
            foe: 'h_aube',
            before: [
                {
                    who: 'h_aube',
                    text: {
                        fr: 'Vos légions encerclent notre cité. Des familles vivent ici !',
                        en: 'Your legions surround our city. Families live here!',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Sous leurs maisons sont enterrés ceux qui ont sauvé vos ancêtres.',
                        en: 'Under their houses lie buried those who saved your ancestors.',
                    },
                },
                {
                    who: 'h_aube',
                    text: {
                        fr: 'Personne ne nous l’a jamais dit. Laissez-nous le temps de comprendre.',
                        en: 'Nobody ever told us. Give us time to understand.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Vous avez eu mille ans. Partez, ou rejoignez nos rangs.',
                        en: 'You have had a thousand years. Leave, or join our ranks.',
                    },
                },
                {
                    who: 'h_aube',
                    text: {
                        fr: 'Je défendrai les vivants, même contre ceux qui les ont sauvés !',
                        en: 'I will defend the living, even against those who saved them!',
                    },
                },
            ],
            win: {
                who: 'h_aube',
                text: {
                    fr: 'Les portes tombent… Laissez au moins fuir les familles.',
                    en: 'The gates are falling… At least let the families flee.',
                },
            },
            lose: {
                who: 'h_aube',
                text: {
                    fr: 'La cité tient toujours. Retournez dans vos tombes.',
                    en: 'The city still stands. Go back to your graves.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La légion chasse les habitants et abat leurs maisons pour dégager les tombes. Dans les fondations, le général trouve un sceau magique gravé sur chaque cercueil. Les morts n’ont pas seulement été oubliés : quelqu’un les a enfermés.',
                        en: 'The legion drives out the inhabitants and tears down their houses to clear the graves. In the foundations, the general finds a magic seal carved on every coffin. The dead were not just forgotten: someone locked them in.',
                    },
                    img: 'hist_squelettes_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_squelettes_1',
            pos: {
                x: 0.18,
                y: 0.71,
            },
        },
        {
            id: 'hist_squelettes_2',
            title: {
                fr: 'Les profondeurs de la forge',
                en: 'The Depths of the Forge',
            },
            pitch: {
                fr: 'Descendez dans les mines naines où l’on broie les os de vos soldats.',
                en: 'Go down into the dwarven mines where your soldiers’ bones are ground up.',
            },
            tale: {
                fr: 'Le même sceau mène la légion jusqu’à une montagne naine. Dans les galeries, les mineurs creusent un filon blanc qui n’est pas de la pierre : ce sont des ossements. Les forgerons les broient pour graver leurs runes. Au fond, le maître de forge Brunnar fait barrer le passage.',
                en: 'The same seal leads the legion to a dwarven mountain. In the tunnels, miners dig a white vein that is not stone: it is bone. The smiths grind it up to carve their runes. Deep inside, the forge master Brunnar has the passage barred.',
            },
            img: 'hist_squelettes_ch2',
            foe: 'na_brunhilde',
            before: [
                {
                    who: 'na_brunhilde',
                    text: {
                        fr: 'Mes forges arment tout un royaume. Vous ne les éteindrez pas !',
                        en: 'My forges arm a whole kingdom. You will not put them out!',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Tes runes sont faites avec les os de mes soldats.',
                        en: 'Your runes are made from my soldiers’ bones.',
                    },
                },
                {
                    who: 'na_brunhilde',
                    text: {
                        fr: 'Nos rois le savaient peut-être. Mes mineurs, eux, n’en savaient rien.',
                        en: 'Our kings may have known. My miners knew nothing.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Qu’ils sortent de la mine. Vos rois paieront pour eux.',
                        en: 'Let them leave the mine. Your kings will pay for them.',
                    },
                },
                {
                    who: 'na_brunhilde',
                    text: {
                        fr: 'Je ne vous laisserai pas les poursuivre !',
                        en: 'I will not let you hunt them down!',
                    },
                },
            ],
            win: {
                who: 'na_brunhilde',
                text: {
                    fr: 'Prenez vos morts… Les miens fuient par les galeries.',
                    en: 'Take your dead… Mine are fleeing through the tunnels.',
                },
            },
            lose: {
                who: 'na_brunhilde',
                text: {
                    fr: 'La montagne ne cède pas aux morts.',
                    en: 'The mountain does not yield to the dead.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les forges s’effondrent et les royaumes nains perdent leurs armes. La légion relève les os de ses camarades, un à un. Sur chaque rune brisée, le général retrouve le même sceau, signé d’une main humaine.',
                        en: 'The forges collapse and the dwarven kingdoms lose their weapons. The legion raises its comrades’ bones, one by one. On every broken rune, the general finds the same seal, signed by a human hand.',
                    },
                    img: 'hist_squelettes_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_squelettes_2',
            pos: {
                x: 0.33,
                y: 0.36,
            },
        },
        {
            id: 'hist_squelettes_3',
            title: {
                fr: 'Les jardins silencieux',
                en: 'The Silent Gardens',
            },
            pitch: {
                fr: 'Traversez les jardins elfes qui ont poussé sur vos tombes.',
                en: 'Cross the elven gardens that grew over your graves.',
            },
            tale: {
                fr: 'Plus loin, les elfes ont planté des vergers sacrés sur un autre champ de tombes. La Veilleuse des tombes, gardienne des morts, s’agenouille devant une stèle presque recouverte par les racines. Les elfes ont gardé les archives de ces lieux : elles disent qui a posé le sceau. Le druide Faelar refuse de les donner.',
                en: 'Further on, the elves have planted sacred orchards on another field of graves. The Tomb Warden, guardian of the dead, kneels before a headstone almost covered by roots. The elves have kept the archives of this place: they say who laid the seal. The druid Faelar refuses to hand them over.',
            },
            img: 'hist_squelettes_ch3',
            foe: 'el_faelar',
            before: [
                {
                    who: 'el_faelar',
                    text: {
                        fr: 'Ces jardins nourrissent nos enfants. Pourquoi les détruire ?',
                        en: 'These gardens feed our children. Why destroy them?',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Les racines de vos arbres ont brisé les tombes de mes compagnons.',
                        en: 'The roots of your trees have broken my companions’ graves.',
                    },
                },
                {
                    who: 'el_faelar',
                    text: {
                        fr: 'Nous pensions protéger ces pierres, pas les profaner.',
                        en: 'We thought we were protecting these stones, not defiling them.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Alors donne-moi vos archives. Je veux le nom de celui qui nous a enfermés.',
                        en: 'Then give me your archives. I want the name of whoever locked us in.',
                    },
                },
                {
                    who: 'el_faelar',
                    text: {
                        fr: 'Ces écrits sont sacrés. Toute la forêt se battra contre vous !',
                        en: 'These writings are sacred. The whole forest will fight you!',
                    },
                },
            ],
            win: {
                who: 'el_faelar',
                text: {
                    fr: 'Prenez les archives… et laissez partir les enfants.',
                    en: 'Take the archives… and let the children go.',
                },
            },
            lose: {
                who: 'el_faelar',
                text: {
                    fr: 'Les racines défendront les vivants.',
                    en: 'The roots will defend the living.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La Veilleuse arrache les racines pendant que la légion brûle les vergers. Des familles elfes fuient. Dans les archives, un nom revient sur chaque page : Malrec, archimage humain, Maître des sceaux. Et une adresse : le palais des fées.',
                        en: 'The Warden tears out the roots while the legion burns the orchards. Elven families flee. In the archives, one name appears on every page: Malrec, human archmage, Master of Seals. And a place: the fairy palace.',
                    },
                    img: 'hist_squelettes_scene3',
                },
            ],
            reward: {
                gems: 100,
                card: 'sq_gardienne_tombes',
            },
            trophy: 'tr_hist_squelettes_3',
            pos: {
                x: 0.52,
                y: 0.65,
            },
        },
        {
            id: 'hist_squelettes_4',
            title: {
                fr: 'Le palais des brumes',
                en: 'The Palace of Mists',
            },
            pitch: {
                fr: 'Franchissez les brumes et prenez le palais des fées.',
                en: 'Cross the mists and take the fairy palace.',
            },
            tale: {
                fr: 'Le palais des fées est construit sur un lac couvert de brume. Les archives disent qu’il a été bâti sur le dernier tombeau, celui des chefs de l’armée. Sur l’autre rive, les lanternes s’éteignent une à une quand les morts approchent. La reine Titania attend sur la chaussée.',
                en: 'The fairy palace stands on a fog-covered lake. The archives say it was built on the last tomb, that of the army’s leaders. On the far shore, the lanterns go out one by one as the dead approach. Queen Titania waits on the causeway.',
            },
            img: 'hist_squelettes_ch4',
            foe: 'fe_titania',
            before: [
                {
                    who: 'fe_titania',
                    text: {
                        fr: 'Mon palais abrite des réfugiés. Vous ne toucherez pas à ses portes.',
                        en: 'My palace shelters refugees. You will not touch its gates.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Il a été bâti sur notre dernier tombeau. Rends-le.',
                        en: 'It was built on our last tomb. Give it back.',
                    },
                },
                {
                    who: 'fe_titania',
                    text: {
                        fr: 'L’archimage Malrec nous a juré que ces pierres étaient vides.',
                        en: 'The archmage Malrec swore to us that these stones were empty.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Il a menti à tout le monde. Ton palais va tomber.',
                        en: 'He lied to everyone. Your palace is going to fall.',
                    },
                },
                {
                    who: 'fe_titania',
                    text: {
                        fr: 'Alors je gagnerai le temps qu’il faut pour sauver les miens !',
                        en: 'Then I will buy the time I need to save my people!',
                    },
                },
            ],
            win: {
                who: 'fe_titania',
                text: {
                    fr: 'Le passage est ouvert… Fuyez, tous !',
                    en: 'The way is open… Everyone, flee!',
                },
            },
            lose: {
                who: 'fe_titania',
                text: {
                    fr: 'Mon peuple a eu le temps de fuir.',
                    en: 'My people had time to flee.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le palais s’écroule. Dans la crypte, le général lit la vérité : après la victoire, Malrec a scellé l’armée des héros pour qu’aucun d’eux ne lui dispute le pouvoir. Et son sort final est prêt : asservir tous les morts du monde.',
                        en: 'The palace collapses. In the crypt, the general reads the truth: after the victory, Malrec sealed away the army of heroes so none of them could challenge his power. And his final spell is ready: to enslave every dead soul in the world.',
                    },
                    img: 'hist_squelettes_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_squelettes_4',
            pos: {
                x: 0.68,
                y: 0.32,
            },
        },
        {
            id: 'hist_squelettes_5',
            title: {
                fr: 'La tour au crépuscule',
                en: 'The Tower at Dusk',
            },
            pitch: {
                fr: 'Montez jusqu’à la tour de l’archimage et brisez son sceau.',
                en: 'Climb to the archmage’s tower and break his seal.',
            },
            tale: {
                fr: 'La légion monte la route en lacets qui mène à la tour de Malrec. Des éclairs silencieux passent dans les fenêtres et une poussière bleue tombe sur les armures : le sort a déjà commencé. Le général sent que ses propres os lui obéissent mal. Il appelle ses soldats un par un, et chacun répond en frappant sur son bouclier.',
                en: 'The legion climbs the winding road to Malrec’s tower. Silent lightning flashes in the windows and blue dust settles on the armour: the spell has already begun. The general feels his own bones obeying him badly. He calls his soldiers one by one, and each answers by striking his shield.',
            },
            img: 'hist_squelettes_ch5',
            foe: 'h_archimage',
            heart: 14,
            mana: 1,
            before: [
                {
                    who: 'h_archimage',
                    text: {
                        fr: 'J’ai scellé vos tombes après votre victoire. Aujourd’hui, vous serez mon armée éternelle.',
                        en: 'I sealed your graves after your victory. Today you will become my eternal army.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Tu as laissé les royaumes piétiner nos tombes pendant que tu préparais ton sort.',
                        en: 'You let the kingdoms trample our graves while you prepared your spell.',
                    },
                },
                {
                    who: 'h_archimage',
                    text: {
                        fr: 'Et vous les avez affaiblis pour moi. Merci de vos services.',
                        en: 'And you weakened them for me. Thank you for your service.',
                    },
                },
                {
                    who: 'sq_general',
                    text: {
                        fr: 'Nous avons brisé leurs royaumes. Nous briserons aussi tes chaînes.',
                        en: 'We broke their kingdoms. We will break your chains too.',
                    },
                },
                {
                    who: 'h_archimage',
                    text: {
                        fr: 'Vos os m’appartiendront pour toujours !',
                        en: 'Your bones will belong to me forever!',
                    },
                },
            ],
            win: {
                who: 'h_archimage',
                text: {
                    fr: 'Le sceau se brise… Vous ne savez pas ce qu’il va vous coûter !',
                    en: 'The seal is breaking… You have no idea what it will cost you!',
                },
            },
            lose: {
                who: 'h_archimage',
                text: {
                    fr: 'À genoux, mes soldats éternels.',
                    en: 'Kneel, my eternal soldiers.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'sq_serment_general',
                title: true,
                heroes: ['sq_general'],
            },
            trophy: 'tr_hist_squelettes_5',
            pos: {
                x: 0.84,
                y: 0.57,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Malrec tombe. Mais briser son sceau a un prix : le général doit donner sa mémoire. Il ne reconnaîtra plus les compagnons qu’il a menés au combat, mais la légion est libre.',
                en: 'Malrec falls. But breaking his seal has a price: the general must give up his memory. He will no longer recognise the companions he led into battle, but the legion is free.',
            },
            img: 'hist_squelettes_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Les royaumes sont ravagés. Les survivants jurent de rendre les tombes aux morts et gravent un nouveau serment dans la pierre, sous la garde de la légion. Cette guerre a fait d’innombrables morts.',
                en: 'The kingdoms are ravaged. The survivors swear to give the graves back to the dead and carve a new oath in stone, guarded by the legion. This war has cost countless lives.',
            },
            img: 'hist_squelettes_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le général demande son nom à la Veilleuse. Elle le lui répète, sachant qu’il faudra bientôt le lui redire.',
                en: 'The general asks the Warden for his name. She tells him again, knowing she will soon have to repeat it.',
            },
            img: 'hist_squelettes_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
