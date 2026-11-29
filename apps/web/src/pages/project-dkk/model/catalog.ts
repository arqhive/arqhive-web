import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import { formatDate } from '@/shared/lib';

const SORT_OPTIONS = {
  release: '출시순',
  platform: '기종별',
  series: '시리즈별',
} as const;

type SortOrder = keyof typeof SORT_OPTIONS;

function groupCatalog(games: readonly ProjectDkkGame[], order: SortOrder) {
  const chronological = games.toSorted(
    (a, b) =>
      a.releaseYear - b.releaseYear ||
      a.releaseMonth - b.releaseMonth ||
      a.releaseDay - b.releaseDay,
  );

  return order === 'release'
    ? [['', chronological] as const]
    : [...Map.groupBy(chronological, (game) => game[order])];
}

function gameRelease(game: ProjectDkkGame) {
  const month = String(game.releaseMonth).padStart(2, '0');
  const day = String(game.releaseDay).padStart(2, '0');
  const iso = `${game.releaseYear}-${month}-${day}`;

  return { iso, month: `${game.releaseYear}.${month}`, date: formatDate(iso) };
}

function gameTitle(game: ProjectDkkGame): string {
  const suffix = game.subtitle ? ` ${game.subtitle}` : '';
  return suffix && game.name.endsWith(suffix) ? game.name.slice(0, -suffix.length) : game.name;
}

export type { SortOrder };
export { gameRelease, gameTitle, groupCatalog, SORT_OPTIONS };
