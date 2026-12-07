import { L } from '../i18n.ts';
import { line, story } from './story-format.ts';

// Histoire des Démons : « La Moisson des âmes » (choisie le 2026-12-06, remplace « Le Trône vide »).
// Ton d'horreur (consigne 2026-12-06) : les démons sont des forces du CHAOS, des créatures terrifiantes, pas des marchands.
// Le héros Soran (id de_sorya) est une horreur sortie des fosses qui moissonne un royaume humain pour prendre le trône.
const SORYA = 'de_sorya';
const MARSHAL = 'h_marechal_cendre';
export const EMPTY_THRONE = story({
    faction: 'demons',
    title: L('La Moisson des âmes', 'The Soul Harvest'),
    pitch: L(
        'Ravagez un royaume humain, arrachez ses âmes et conquérez le trône des Enfers.',
        'Ravage a human kingdom, tear away its souls and claim the throne of the Hells.',
    ),
    card: 'de_porte_couronne',
    titleReward: L('Moissonneur d’âmes', 'Soul Reaper'),
    intro: [
        L(
            'Le maître des Enfers a disparu. La loi infernale promet son trône à qui lui offrira le plus d’âmes avant la prochaine éclipse. Dans les fosses, les créatures enchaînées s’éveillent.',
            'The master of the Hells has vanished. Infernal law promises his throne to whoever offers the most souls before the next eclipse. In the pits, chained creatures awaken.',
        ),
        L(
            'Soran n’est pas un prince. Plus ancien que les princes, il dévorait tout sur son passage ; ils l’ont donc enchaîné au fond de la fosse la plus profonde. Cette nuit, ses chaînes cèdent. Il a faim et connaît sa proie : Valdor, un riche royaume humain voué aux dieux.',
            'Soran is no prince. Older than the princes, he devoured all in his path; so they chained him at the bottom of the deepest pit. Tonight, his chains give way. He is hungry and knows his prey: Valdor, a wealthy human kingdom devoted to the gods.',
        ),
        L(
            'Une nuit de fête, la terre se déchire sous les vignes de Valdor. Une lueur rouge jaillit de la faille, portée par des cris inhumains. Des milliers de griffes raclent la roche. Dans quarante jours viendra l’éclipse.',
            'On a festival night, the earth tears open beneath the vineyards of Valdor. A red glow rises from the rift, borne on inhuman screams. Thousands of claws scrape the rock. In forty days the eclipse will come.',
        ),
    ],
    chapters: [
        {
            title: L('La Fête des vendanges', 'The Harvest Festival'),
            foe: 'h_brandon',
            pitch: L(
                'Ouvrez la faille sous la fête et livrez Valdor à la horde.',
                'Open the rift beneath the festival and deliver Valdor to the horde.',
            ),
            tale: L(
                'C’est la nuit des vendanges. Les villageois dansent autour des cuves lorsque la grand-place s’effondre. De la faille surgit la horde de Soran : bêtes aux mâchoires démesurées, créatures ailées, hurleurs aux yeux blancs. Les lanternes s’éteignent une à une. Seuls Sire Brandon et sa garde tiennent encore devant le gouffre.',
                'It is harvest night. The villagers dance around the vats when the main square collapses. From the rift surges Soran’s horde: beasts with monstrous jaws, winged creatures, white-eyed howlers. The lanterns go out one by one. Only Sir Brandon and his guard still hold the ground before the chasm.',
            ),
            before: [
                line(
                    'h_brandon',
                    L('Tenez la ligne ! Mettez les enfants à l’abri !', 'Hold the line! Get the children to safety!'),
                ),
                line(
                    SORYA,
                    L(
                        'Nul ne sera épargné cette nuit. La moisson commence.',
                        'No one will be spared tonight. The harvest begins.',
                    ),
                ),
                line('h_brandon', L('Quelle créature es-tu ?', 'What are you?')),
                line(
                    SORYA,
                    L(
                        'La faim qui dormait sous vos vignes. Me voici.',
                        'The hunger that slept beneath your vines. Here I am.',
                    ),
                ),
            ],
            win: line(
                'h_brandon',
                L('Fuyez… Fuyez tous ! Détournez les yeux !', 'Run… Everyone run! Turn your eyes away!'),
            ),
            lose: line(
                'h_brandon',
                L('Fermez la faille ! De nos corps, s’il le faut !', 'Close the rift! With our bodies, if we must!'),
            ),
            aftermath: L(
                'À l’aube, le village est désert. Les âmes crient dans les jarres de Soran. Dans la chapelle, le père Anselme tient son fils mourant. Une ombre se penche vers lui : la vie de l’enfant contre la clé de la cathédrale. Le prêtre pleure, puis livre la clé.',
                'At dawn, the village is deserted. Souls cry out in Soran’s jars. In the chapel, Father Anselme holds his dying son. A shadow leans close: the child’s life for the key to the cathedral. The priest weeps, then surrenders the key.',
            ),
        },
        {
            title: L('La Nuit des hurlements', 'The Night of Howls'),
            foe: 'h_fleche',
            pitch: L(
                'Prenez les murailles de la capitale avant le lever du jour.',
                'Take the walls of the capital before the break of day.',
            ),
            tale: L(
                'La horde a grossi dans chaque village ravagé. Cette nuit, elle assiège la capitale. Les démons gravissent les murailles à coups de griffes ; des créatures ailées fondent sur les toits. Les cloches donnent l’alarme. Sur le rempart, Maître Flèche et le guet tirent sans relâche dans la masse hurlante.',
                'The horde has grown in every village it ravaged. Tonight it besieges the capital. Demons claw their way up the walls; winged creatures swoop down on the roofs. Bells sound the alarm. On the rampart, Master Arrow and the watch fire without pause into the howling mass.',
            ),
            before: [
                line(
                    'h_fleche',
                    L(
                        'Tenez le mur ! Leur sang coule : ils peuvent mourir !',
                        'Hold the wall! They bleed: they can be killed!',
                    ),
                ),
                line(
                    SORYA,
                    L(
                        'Tire encore, homme. Chaque carreau me livre un mort de plus.',
                        'Shoot again, man. Every bolt delivers one more dead to me.',
                    ),
                ),
                line(
                    'h_fleche',
                    L('Ils reviennent sans fin… D’où viennent-ils ?', 'They keep coming… Where do they come from?'),
                ),
                line(
                    SORYA,
                    L(
                        'De vos propres morts. Regarde leurs visages, si tu l’oses.',
                        'From your own dead. Look at their faces, if you dare.',
                    ),
                ),
            ],
            win: line(
                'h_fleche',
                L('Le mur a cédé… Que les dieux nous gardent…', 'The wall has fallen… Gods preserve us…'),
            ),
            lose: line(
                'h_fleche',
                L('Le jour vient. Retourne sous terre, démon.', 'Day is coming. Go back beneath the earth, demon.'),
            ),
            aftermath: L(
                'Au matin, la capitale brûle. Les chaînes traînent dans les rues parmi les cris. Maître Flèche est conduit à la faille ; son âme est arrachée devant ses hommes. Une seule défense protège encore Valdor de la horde : la cathédrale. Et le père Anselme en détient la clé.',
                'By morning, the capital burns. Chains drag through the streets amid the screams. Master Arrow is taken to the rift; his soul is torn out before his men. Only one defense still shields Valdor from the horde: the cathedral. And Father Anselme holds its key.',
            ),
        },
        {
            title: L('La Cathédrale', 'The Cathedral'),
            foe: 'h_aube',
            pitch: L(
                'Brisez la cathédrale qui garde les âmes de Valdor.',
                'Break the cathedral that guards the souls of Valdor.',
            ),
            tale: L(
                'La cathédrale abrite le Cœur du soleil, relique gardienne des âmes du royaume. Tant qu’elle brille, nul démon ne peut les emporter hors de Valdor. À minuit, le père Anselme ouvre la petite porte, sans oser voir ce qui rampe derrière lui. Dans la nef, Dame Aube veille sur la relique.',
                'The cathedral shelters the Heart of the Sun, the relic that guards the kingdom’s souls. While it shines, no demon can carry them out of Valdor. At midnight, Father Anselme opens the side door, not daring to see what crawls behind him. In the nave, Dame Aube watches over the relic.',
            ),
            before: [
                line('h_aube', L('Recule, créature ! Ce lieu est consacré !', 'Back, creature! This ground is holy!')),
                line(
                    SORYA,
                    L(
                        'Ton prêtre m’a ouvert. Il voulait sauver son fils.',
                        'Your priest let me in. He wanted to save his son.',
                    ),
                ),
                line('h_aube', L('Anselme… Que lui as-tu fait ?', 'Anselme… What have you done to him?')),
                line(
                    SORYA,
                    L(
                        'Rien encore. Il verra ce que son choix a coûté.',
                        'Nothing yet. He will see what his choice has cost.',
                    ),
                ),
            ],
            win: line(
                'h_aube',
                L('La lumière meurt… Que le ciel nous pardonne…', 'The light is dying… May heaven forgive us…'),
            ),
            lose: line(
                'h_aube',
                L(
                    'Le Cœur du soleil brûle encore. Recule, démon.',
                    'The Heart of the Sun still burns. Stand back, demon.',
                ),
            ),
            aftermath: L(
                'Soran referme la main sur le Cœur du soleil. La relique noircit, se fend et meurt. Les cloches se taisent soudain. Dans tout Valdor, les âmes se détachent des corps ; la horde se rue sur elles, et leurs cris emplissent le royaume.',
                'Soran closes his hand around the Heart of the Sun. The relic blackens, cracks and dies. The bells fall silent at once. Across Valdor, souls tear free of bodies; the horde rushes upon them, and their screams fill the kingdom.',
            ),
        },
        {
            title: L('Le Prince voleur', 'The Thieving Prince'),
            foe: 'de_azrak',
            pitch: L(
                'Un prince des Enfers veut saisir votre moisson. Dévorez-le.',
                'A prince of the Hells seeks your harvest. Devour him.',
            ),
            tale: L(
                'La plus grande moisson des Enfers attise les convoitises. Le prince Azrak surgit à Valdor avec sa légion : il veut prendre les jarres de Soran et remettre la bête aux chaînes dans sa fosse. Les hordes se font face parmi les ruines fumantes, les âmes captives hurlant entre elles.',
                'The greatest harvest in the Hells stirs fierce desire. Prince Azrak comes to Valdor with his legion: he means to seize Soran’s jars and chain the beast in its pit again. The hordes face each other among the smoking ruins, captive souls screaming between them.',
            ),
            before: [
                line(
                    'de_azrak',
                    L(
                        'À ta fosse, créature. Ces âmes me reviennent.',
                        'Back to your pit, creature. These souls are mine.',
                    ),
                ),
                line(
                    SORYA,
                    L(
                        'Tu m’as tenu mille ans enchaîné, prince. J’en ai compté les jours.',
                        'You held me chained a thousand years, prince. I counted every day.',
                    ),
                ),
                line(
                    'de_azrak',
                    L('Je t’y tiendrai mille ans de plus !', 'I will hold you there a thousand years more!'),
                ),
                line(SORYA, L('Non. Cette fois, je dévorerai ton âme.', 'No. This time, I will devour your soul.')),
            ],
            win: line('de_azrak', L('Non… Je suis prince des Enfers…', 'No… I am a prince of the Hells…')),
            lose: line('de_azrak', L('Les chaînes ! Avant qu’il ne se relève !', 'The chains! Before it rises again!')),
            aftermath: L(
                'Soran dévore l’âme d’Azrak et toutes celles que le prince avait volées. Aux Enfers, les autres princes entendent ses hurlements et reculent devant leurs trônes. Une seule âme manque encore à la moisson : la plus pure de Valdor.',
                'Soran devours Azrak’s soul and all those the prince had stolen. In the Hells, the other princes hear his screams and shrink back before their thrones. One soul is still missing from the harvest: the purest in Valdor.',
            ),
        },
        {
            title: L('La Citadelle du jour', 'The Daylight Citadel'),
            foe: MARSHAL,
            heart: 17,
            mana: 1,
            pitch: L(
                'Prenez l’âme du dernier champion de Valdor avant l’éclipse.',
                'Claim the soul of Valdor’s last champion before the eclipse.',
            ),
            tale: L(
                'Le roi et les derniers survivants se sont retranchés dans la Citadelle du jour. Le maréchal Orren les défend : aucun démon n’a jamais pu corrompre cet homme intègre. Son âme vaut mille âmes ordinaires. La horde entière cerne les remparts. Au-dessus, la lune commence à dévorer le soleil.',
                'The king and the last survivors have taken refuge in the Daylight Citadel. Marshal Orren defends them: no demon has ever corrupted this steadfast man. His soul is worth a thousand ordinary ones. The whole horde surrounds the walls. Above, the moon begins to devour the sun.',
            ),
            before: [
                line(
                    MARSHAL,
                    L(
                        'Tu ne prendras plus une âme, démon. Pas tant que je vivrai.',
                        'You will take no more souls, demon. Not while I live.',
                    ),
                ),
                line(
                    SORYA,
                    L(
                        'Je veux la tienne, maréchal. Les autres sont déjà miennes.',
                        'I want yours, marshal. The others are already mine.',
                    ),
                ),
                line(MARSHAL, L('Alors viens la prendre, si tu l’oses.', 'Then come and take it, if you dare.')),
                line(SORYA, L('Lève les yeux. Ton soleil est en train de mourir.', 'Look up. Your sun is dying.')),
            ],
            win: line(MARSHAL, L('Le soleil… se meurt…', 'The sun… is dying…')),
            lose: line(
                MARSHAL,
                L('Retourne sous terre. Valdor vivra encore.', 'Go back underground. Valdor will live on.'),
            ),
        },
    ],
    epilogue: [
        L(
            'À l’éclipse, Soran déverse sa moisson au pied du Trône vide : un torrent d’âmes hurlantes, la plus vaste offrande jamais faite. Les princes s’agenouillent et tremblent devant la bête qu’ils avaient enchaînée.',
            'At the eclipse, Soran pours his harvest at the foot of the Empty Throne: a torrent of screaming souls, the greatest offering ever made. The princes kneel and tremble before the beast they had chained.',
        ),
        L(
            'Valdor devient une province des Enfers. Ses vignes brûlent sans se consumer, ses cloches sonnent pour les morts et les survivants plient sous le fouet. Le père Anselme a retrouvé son fils vivant. Il porte des cornes, et ses yeux sont rouges.',
            'Valdor becomes a province of the Hells. Its vineyards burn without being consumed, its bells toll for the dead and the survivors bend beneath the whip. Father Anselme has his son back alive. He bears horns, and his eyes are red.',
        ),
        L(
            'Sur le trône, Soran contemple le monde des vivants à travers la faille. Valdor n’était que sa première moisson. Sa faim demeure.',
            'On the throne, Soran surveys the world of the living through the rift. Valdor was only his first harvest. His hunger remains.',
        ),
    ],
});
