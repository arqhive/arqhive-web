import features from '../../../content/project-dkk/features.json' with { type: 'json' };
import games from '../../../content/project-dkk/games.json' with { type: 'json' };
import stories from '../../../content/project-dkk/stories.json' with { type: 'json' };

export type ProjectDkkGame = (typeof games)[number];
export const projectDkkFeatures = features;
export const projectDkkGames: readonly ProjectDkkGame[] = games;
export const projectDkkStories = stories;
