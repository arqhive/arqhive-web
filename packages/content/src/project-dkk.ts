import games from '../../../content/project-dkk/games.json' with { type: 'json' };

export type ProjectDkkGame = (typeof games)[number];
export const projectDkkGames: readonly ProjectDkkGame[] = games;
