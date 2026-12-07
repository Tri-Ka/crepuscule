import type { Line } from './campaign.ts';
import type { FactionStory, StoryChapter } from './faction-stories.ts';

type Chapter = Omit<StoryChapter, 'id' | 'trophy' | 'scene' | 'reward'> & { aftermath?: string };
type Story = Omit<FactionStory, 'id' | 'intro' | 'epilogue' | 'chapters'> & {
    /** Identifiant de l'histoire (sinon celui de sa faction : la première histoire d'un peuple). */
    id?: string;
    intro: [string, string, string];
    epilogue: [string, string, string];
    chapters: [Chapter, Chapter, Chapter, Chapter, Chapter];
};

export const line = (who: string, text: string): Line => ({ who, text });
const narration = (img: string, text: string): Line => ({ who: 'narrateur', img, text });

export function story({ id: storyId, intro, epilogue, chapters, ...info }: Story): FactionStory {
    const id = storyId ?? info.faction;
    const prefix = `hist_${id}`;
    return {
        ...info,
        id,
        intro: intro.map((text, i) => narration(`${prefix}_intro${i + 1}`, text)),
        epilogue: epilogue.map((text) => narration(`${prefix}_epilogue`, text)),
        chapters: chapters.map(({ aftermath, ...chapter }, i) => {
            const chapterId = `${prefix}_${i + 1}`;
            return {
                ...chapter,
                id: chapterId,
                trophy: `tr_${chapterId}`,
                scene: aftermath ? narration(`${prefix}_scene${i + 1}`, aftermath) : undefined,
                reward: i === 4 ? { gems: 100, card: info.card, title: true } : i % 2 ? { pack: true } : { gems: 100 },
            };
        }),
    };
}
