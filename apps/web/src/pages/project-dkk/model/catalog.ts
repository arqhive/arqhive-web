import type { ProjectDkkGame } from '@arqhive/content/project-dkk';

const SORT_OPTIONS = {
  release: '출시순',
  platform: '기종별',
  series: '시리즈별',
} as const;

type SortOrder = keyof typeof SORT_OPTIONS;
type CatalogGame = ProjectDkkGame & {
  readonly titleScreen?: string;
};
type ReleasedGame = CatalogGame & { readonly patchVersion: string };
interface GameScreenshot {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

function groupCatalog(games: readonly ReleasedGame[], order: SortOrder) {
  const chronological = games.toSorted(
    (a, b) =>
      a.releaseYear - b.releaseYear ||
      a.releaseMonth - b.releaseMonth ||
      a.releaseDay - b.releaseDay,
  );

  if (order === 'release') {
    return [['', chronological] as const];
  }

  const groups = Map.groupBy(chronological, (game) => game[order]);
  if (order === 'series') {
    const marioSeries = '마리오 vs. 동키콩 시리즈';
    const marioGames = groups.get(marioSeries);
    if (marioGames) {
      groups.delete(marioSeries);
      groups.set(marioSeries, marioGames);
    }
  }

  return [...groups];
}

function gameRelease(game: ProjectDkkGame) {
  const month = String(game.releaseMonth).padStart(2, '0');
  const day = String(game.releaseDay).padStart(2, '0');
  const iso = `${game.releaseYear}-${month}-${day}`;

  return { iso, month: `${game.releaseYear}.${month}` };
}

function gameTitle(game: ProjectDkkGame): string {
  const suffix = game.subtitle ? ` ${game.subtitle}` : '';
  return suffix && game.name.endsWith(suffix) ? game.name.slice(0, -suffix.length) : game.name;
}

export type { CatalogGame, GameScreenshot, ReleasedGame, SortOrder };
export { gameRelease, gameTitle, groupCatalog, SORT_OPTIONS };
