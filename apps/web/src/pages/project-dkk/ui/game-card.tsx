import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import Link from 'next/link';
import { gameRelease, gameTitle } from '../model/catalog.ts';
import { TitleScreen } from './title-screen.tsx';

export function GameCard({
  game,
  grouped,
}: {
  readonly game: ProjectDkkGame;
  readonly grouped: boolean;
}) {
  const release = gameRelease(game);
  const Heading = grouped ? 'h3' : 'h2';

  return (
    <Link
      href={`/project-dkk/${game.slug}`}
      className="group flex h-full flex-col border border-line bg-card hover:border-ink-sub focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stamp"
    >
      <TitleScreen />
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <div className="flex flex-1 flex-col gap-0.5">
          <Heading className="break-keep font-bold font-title text-base leading-tight wrap-anywhere group-hover:text-stamp sm:text-lg">
            <span className="block">{gameTitle(game)}</span>
            {game.subtitle ? (
              <span className="mt-0.5 block font-semibold text-sm sm:text-base">
                {game.subtitle}
              </span>
            ) : null}
          </Heading>
          <p className="break-keep text-ink-sub text-xs leading-snug wrap-anywhere sm:text-sm">
            ({game.northAmericanName ?? '북미 미발매'})
          </p>
        </div>
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-line border-t pt-2 font-num text-ink-sub text-xs">
          <span className="font-semibold text-ink">{game.platform}</span>
          <time dateTime={release.iso}>{release.month}</time>
        </p>
      </div>
    </Link>
  );
}
