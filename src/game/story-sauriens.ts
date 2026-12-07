import { L } from '../i18n.ts';
import { line, story } from './story-format.ts';

// Sauriens — « L'Éveil du Volcan » : les orcs de Zog creusent le volcan sacré Tzalok pour son obsidienne de feu, des pirates
// leur vendent poudre et chaînes. Ixa réveille le dieu pour chasser les envahisseurs ; il brûle tout, Sauriens compris, et il
// faut le rendormir. Ennemis : orcs (3), pirates (1), puis le dieu lui-même.
const IXA = 'sa_ixa';
const SSSAK = 'sa_sssak';
const ECAILLE = 'sa_vieille_ecaille';

export const WAKING_VOLCANO = story({
    faction: 'sauriens',
    title: L('L’Éveil de Tzalok', 'The Waking of Tzalok'),
    pitch: L(
        'Les orcs éventrent le volcan sacré pour sa pierre de feu. Ixa veut les chasser, au risque de réveiller le dieu enfoui sous la montagne.',
        'The orcs tear open the sacred volcano for its fire stone. Ixa will drive them out, even at the risk of waking the god buried beneath the mountain.',
    ),
    card: 'sa_coeur_tzalok',
    titleReward: L('Veilleur du volcan', 'Watcher of the Volcano'),
    intro: [
        L(
            'Sous la jungle des Sauriens dort Tzalok, le dieu-volcan. Ses flancs recèlent une obsidienne noire dont le feu ne meurt jamais. Les Sauriens la laissent dans la roche : arracher cette pierre, ce serait blesser leur dieu endormi.',
            'Beneath the Saurians’ jungle sleeps Tzalok, the volcano god. His flanks hold black obsidian whose fire never dies. The Saurians leave it in the rock: to tear out the stone would be to wound their sleeping god.',
        ),
        L(
            'Zog le Bricoleur convoite la pierre pour ses machines de guerre : un seul éclat nourrit une forge pendant un an. Pour armer sa horde, il a fait raser la moitié de la jungle en une saison ; dans ses galeries, des prisonniers sauriens peinent sous les chaînes.',
            'Zog the Tinkerer covets the stone for his war machines: a single shard feeds a forge for a year. To arm his horde, he has razed half the jungle in one season; Saurian captives toil in chains beneath the mountain.',
        ),
        L(
            'Au conseil des anciens, Vieille Écaille demande encore de la patience. Ixa, chamane de la mue, ne peut plus laisser mourir les siens. Elle veut réveiller Tzalok pour chasser les orcs. Vieille Écaille la met en garde : le dieu pourrait frapper son peuple comme ses ennemis.',
            'At the council of elders, Old Scale asks for patience still. Ixa, the molting shaman, can no longer let her people die. She will wake Tzalok to drive out the orcs. Old Scale warns her: the god may strike her people as well as their enemies.',
        ),
    ],
    chapters: [
        {
            title: L('Les Lames de Zog', 'Zog’s Blades'),
            foe: 'o_zog',
            pitch: L(
                'Brisez les machines qui ravagent la jungle et délivrez les captifs.',
                'Break the machines ravaging the jungle and free the captives.',
            ),
            tale: L(
                'À la lisière, les machines de Zog avancent sur leurs chenilles fumantes, abattant les arbres les uns après les autres. Derrière elles s’étendent un camp de toile et des chariots chargés d’obsidienne, tirés par des Sauriens enchaînés. Ixa et Sssak frappent au crépuscule.',
                'At the jungle’s edge, Zog’s machines advance on smoking treads, felling tree after tree. Behind them lie a tent camp and carts of obsidian hauled by chained Saurians. Ixa and Sssak strike at dusk.',
            ),
            before: [
                line(
                    'o_zog',
                    L(
                        'Des lézards ! Enchaînez-les. Il nous faut des bras pour les galeries.',
                        'Lizards! Chain them. The tunnels need more hands.',
                    ),
                ),
                line(
                    SSSAK,
                    L(
                        'Ces arbres ont abrité les miens avant ta naissance. Tu les paieras.',
                        'These trees sheltered my people before you were born. You will pay for them.',
                    ),
                ),
                line('o_zog', L('Mes scies les mettront à terre.', 'My blades will fell them.')),
            ],
            win: line(
                'o_zog',
                L(
                    'Ma scie est perdue, mais le chef en a commandé cinquante. Toutes marcheront à l’obsidienne de cette montagne.',
                    'My saw is lost, but the chief ordered fifty. All will run on this mountain’s obsidian.',
                ),
            ),
            lose: line(
                'o_zog',
                L(
                    'Attelez-les aux chariots. Ils tireront jusqu’à leur mort.',
                    'Hitch them to the carts. They will pull until they die.',
                ),
            ),
            aftermath: L(
                'Sssak brise les chaînes des captifs. L’un d’eux montre la montagne : les orcs ont atteint le cœur du volcan. Là-dessous, la roche brûle et palpite comme une bête. Ixa y voit une chance ; Vieille Écaille, une menace.',
                'Sssak breaks the captives’ chains. One points to the mountain: the orcs have reached the volcano’s heart. Below, the rock burns and pulses like a beast. Ixa sees a chance; Old Scale sees a threat.',
            ),
        },
        {
            title: L('Le Marché de la côte', 'The Bay Trade'),
            foe: 'pi_borgne',
            pitch: L(
                'Coupez la route des marchands de poudre et de chaînes au service des orcs.',
                'Cut off the traders who supply the orcs with powder and chains.',
            ),
            tale: L(
                'Dans une baie cachée, un navire pirate décharge poudre et chaînes pour les orcs. Le Borgne reçoit en échange l’or des temples sauriens, dont les statues ont été fondues en lingots. Il connaît le prix du sang versé pour ce butin.',
                'In a hidden bay, a pirate ship unloads powder and chains for the orcs. In return, One-Eye takes gold from the Saurian temples, their statues melted into ingots. He knows the price in blood paid for that plunder.',
            ),
            before: [
                line(
                    'pi_borgne',
                    L(
                        'Je vends des chaînes aux orcs, et leur or paie mon équipage. Vos morts ne me rapportent rien.',
                        'I sell chains to the orcs, and their gold pays my crew. Your dead earn me nothing.',
                    ),
                ),
                line(
                    IXA,
                    L('Il y a un mois, ces lingots étaient nos dieux.', 'A month ago, those ingots were our gods.'),
                ),
                line(
                    'pi_borgne',
                    L(
                        'Vos dieux ne vous ont pas sauvés. Cet or achètera de quoi garder mes hommes en vie.',
                        'Your gods did not save you. This gold will keep my men alive.',
                    ),
                ),
            ],
            win: line(
                'pi_borgne',
                L(
                    'Gardez la poudre. Je garde l’or ; mes hommes ont risqué leur vie pour ce voyage.',
                    'Keep the powder. I keep the gold; my men risked their lives on this voyage.',
                ),
            ),
            lose: line(
                'pi_borgne',
                L(
                    'Ajoutez-les à la cargaison. À Port-Franc, un saurien vivant vaut de l’or.',
                    'Add them to the cargo. A live Saurian fetches gold in Freeport.',
                ),
            ),
            aftermath: L(
                'Le navire gagne le large avec l’or, mais la poudre reste sur la plage. Ixa en remplit des jarres pour atteindre le dieu sous la montagne. Elle sait que le fracas nécessaire à son réveil peut condamner les siens.',
                'The ship reaches open water with the gold, but the powder remains on the beach. Ixa fills jars to reach the god beneath the mountain. She knows the blast needed to wake him may doom her people.',
            ),
        },
        {
            title: L('Les Tunnels', 'The Mines'),
            foe: 'o_vipere',
            pitch: L(
                'Descendez les galeries des orcs jusqu’au cœur de la montagne.',
                'Descend the orcs’ tunnels to the mountain’s heart.',
            ),
            tale: L(
                'Ixa descend les galeries orques vers le cœur du volcan, entre des parois brûlantes. Au fond, Mère Vipère, chamane de la horde, chante aux esprits du feu pour qu’ils tolèrent les mineurs. Elle sait ce qui dort sous la montagne et veut donner ce pouvoir à son peuple.',
                'Ixa descends the orc tunnels toward the volcano’s heart, between scorching walls. Deep below, Mother Viper, shaman of the horde, sings to the fire spirits so they will suffer the miners. She knows what sleeps beneath the mountain and wants that power for her people.',
            ),
            before: [
                line(
                    'o_vipere',
                    L(
                        'Tu entends son cœur, toi aussi ? Il sera mien, petite écaille. Ma horde a besoin de la force de ce dieu.',
                        'You hear his heart too? He will be mine, little scale. My horde needs this god’s strength.',
                    ),
                ),
                line(
                    IXA,
                    L(
                        'Vos pioches l’ont blessé. Je vais lui donner une voix.',
                        'Your picks wounded him. I will give him a voice.',
                    ),
                ),
                line(
                    ECAILLE,
                    L(
                        'Ixa, écoute-moi. Sa colère ne nous épargnera pas.',
                        'Ixa, listen to me. His wrath will not spare us.',
                    ),
                ),
            ],
            win: line(
                'o_vipere',
                L(
                    'Réveille-le donc. Je me tiendrai sur son chemin, et je conduirai sa fureur.',
                    'Wake him, then. I will stand in his path when he rises and command his fury.',
                ),
            ),
            lose: line(
                'o_vipere',
                L(
                    'Ta peau tendra mon tambour. Les esprits du feu aiment ce son-là.',
                    'Your skin will stretch across my drum. The fire spirits love that sound.',
                ),
            ),
            aftermath: L(
                'Au bout de la galerie, Ixa appuie ses jarres de poudre contre la paroi brûlante et entonne le chant de la mue. La montagne frémit. Dans toute la jungle, les oiseaux prennent leur envol.',
                'At the end of the tunnel, Ixa sets her powder jars against the burning wall and begins the molting song. The mountain shudders. Across the jungle, the birds take flight.',
            ),
        },
        {
            title: L('La Horde sur les flancs', 'The Horde on the Heights'),
            foe: 'o_grok',
            pitch: L(
                'Repoussez la horde de Grok qui vient prendre la montagne.',
                'Drive back Grok’s horde, come to claim the mountain.',
            ),
            tale: L(
                'Grok le Furieux marche avec sa horde pour s’emparer de la montagne. Le sol tremble, la fumée jaillit des galeries ; les orcs y lisent la promesse de la victoire. Sur les pentes, parmi les arbres brûlés, les Sauriens leur barrent la route.',
                'Grok the Furious marches with his horde to seize the mountain. The ground shakes and smoke pours from the tunnels; the orcs see a promise of victory. On the slopes, among burnt trees, the Saurians bar their way.',
            ),
            before: [
                line(
                    'o_grok',
                    L(
                        'La montagne gronde pour moi ! Prenez la pierre et la jungle. Ne leur laissez rien !',
                        'The mountain roars for me! Take the stone and the jungle. Leave them nothing!',
                    ),
                ),
                line(
                    SSSAK,
                    L(
                        'Elle ne gronde pour personne. Retire ta horde avant de périr sur ces pentes.',
                        'It roars for no one. Withdraw before these slopes kill you.',
                    ),
                ),
                line('o_grok', L('Ma horde vivra de ta jungle !', 'My horde will eat your jungle!')),
            ],
            win: line(
                'o_grok',
                L(
                    'Reculez tous ! La montagne brûle ; emportez ceux qui peuvent encore marcher.',
                    'Fall back, all of you! The mountain burns; bring those who can still walk.',
                ),
            ),
            lose: line(
                'o_grok',
                L(
                    'Enchaînez-les. Ils creuseront pour nous jusqu’à épuiser la montagne.',
                    'Chain them. They will dig for us until the mountain is spent.',
                ),
            ),
            aftermath: L(
                'Le sommet éclate. La lave submerge le camp des orcs, puis dévale vers les villages sauriens. Rien ne détourne sa course : Tzalok s’est éveillé, et sa colère frappe sans distinction. Vieille Écaille saisit sa lance. Il reste à sauver ceux que le feu n’a pas encore atteints.',
                'The summit bursts. Lava engulfs the orc camp, then pours toward the Saurian villages. Nothing turns its course: Tzalok has awakened, and his wrath strikes without distinction. Old Scale takes up her spear. Those beyond the fire can still be saved.',
            ),
        },
        {
            title: L('Le Cœur du volcan sacré', 'The Heart of the Volcano'),
            foe: 'sa_tzalok',
            heart: 16,
            mana: 1,
            pitch: L(
                'Tenez le bord du cratère pendant le chant qui doit rendormir le dieu.',
                'Hold the crater’s edge through the song that must put the god to sleep again.',
            ),
            tale: L(
                'Les orcs fuient vers la mer ; il n’y a plus de guerre à leur livrer. Au cratère demeurent Ixa, Sssak et Vieille Écaille, face à Tzalok, dieu de pierre et de lave haut comme la montagne. Pour le rendormir, Ixa doit chanter la mue à rebours jusqu’au dernier mot, au bord du gouffre.',
                'The orcs flee toward the sea; there is no war left to fight against them. At the crater Ixa, Sssak and Old Scale face Tzalok, a god of stone and lava as tall as the mountain. To put him to sleep, Ixa must sing the molting song backward to its last word, at the edge of the abyss.',
            ),
            before: [
                line('sa_tzalok', L('QUI TROUBLE MON SOMMEIL ?', 'WHO DISTURBS MY SLEEP?')),
                line(
                    IXA,
                    L(
                        'Moi. Je voulais chasser nos ennemis par ta force. Ils sont partis. Rendors-toi, je t’en prie.',
                        'I did. I sought your strength to drive out our enemies. They are gone. Sleep again, I beg you.',
                    ),
                ),
                line(
                    'sa_tzalok',
                    L(
                        'TU M’AS APPELÉ POUR LA GUERRE. MA FLAMME NE CHOISIT PAS SES MORTS.',
                        'YOU CALLED ME TO WAR. MY FIRE CHOOSES NO DEAD.',
                    ),
                ),
            ],
            win: line(
                'sa_tzalok',
                L(
                    '… TON CHANT ME LIE… JE DORMIRAI MILLE ANS… NE ROMPS PLUS MON REPOS…',
                    '… YOUR SONG BINDS ME… I WILL SLEEP A THOUSAND YEARS… BREAK MY REST NO MORE…',
                ),
            ),
            lose: line(
                'sa_tzalok',
                L('TOUT BRÛLERA. LA TERRE SEULE DEMEURERA.', 'ALL WILL BURN. ONLY THE EARTH WILL REMAIN.'),
            ),
        },
    ],
    epilogue: [
        L(
            'Le chant s’achève au lever du soleil. La lave se fige en vagues noires au bord des premiers villages. Tzalok dort de nouveau, plus profondément que jamais. Sur la côte, les derniers navires orques disparaissent à l’horizon.',
            'The song ends at sunrise. Lava hardens into black waves at the edge of the first villages. Tzalok sleeps again, deeper than ever. Along the coast, the last orc ships vanish beyond the horizon.',
        ),
        L(
            'La moitié de la jungle a brûlé avec les machines orques. Devant le conseil, Ixa reconnaît sa faute : si elle devait choisir encore, elle chercherait une autre voie. Vieille Écaille lui confie une place parmi les anciens, afin que le souvenir de ce prix guide leurs décisions.',
            'Half the jungle has burned with the orc machines. Before the council, Ixa admits her fault: if she had to choose again, she would seek another way. Old Scale gives her a seat among the elders, so that the memory of this price may guide their decisions.',
        ),
        L(
            'Dans la lave refroidie, les Sauriens découvrent un œuf noir, encore chaud. Il se fend, et un petit saurien rouge comme une braise en sort : Tlaxi. Il ouvre les yeux sur une terre meurtrie. Sssak veille sur lui parmi les cendres.',
            'In the cooled lava, the Saurians find a black egg, still warm. It cracks, and a young Saurian red as an ember emerges: Tlaxi. He opens his eyes upon a wounded land. Sssak watches over him among the ashes.',
        ),
    ],
});
