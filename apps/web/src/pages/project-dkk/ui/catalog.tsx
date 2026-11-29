'use client';

import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import { useState } from 'react';
import { groupCatalog, SORT_OPTIONS, type SortOrder } from '../model/catalog.ts';
import { GameCard } from './game-card.tsx';
import { ReleaseTimeline } from './release-timeline.tsx';

const sortOrders = Object.keys(SORT_OPTIONS) as SortOrder[];

function GameGroup({
  label,
  games,
}: {
  readonly label: string;
  readonly games: readonly ProjectDkkGame[];
}) {
  return (
    <section aria-label={label} className="space-y-3">
      <div className="flex items-baseline gap-3 border-ink border-b pb-2">
        <h2 className="break-keep font-bold font-title text-xl wrap-anywhere">{label}</h2>
        <span className="shrink-0 text-ink-sub text-xs">{games.length}개</span>
      </div>
      <ul className="grid gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {games.map((game) => (
          <li key={game.slug} className="min-w-0">
            <GameCard game={game} grouped={true} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProjectDkkCatalog({ games }: { readonly games: readonly ProjectDkkGame[] }) {
  const [order, setOrder] = useState<SortOrder>('release');
  const groups = groupCatalog(games, order);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-y py-3">
        <fieldset className="flex gap-1 sm:gap-2">
          <legend className="sr-only">작품 정렬</legend>
          {sortOrders.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={order === option}
              onClick={() => setOrder(option)}
              className="min-h-10 whitespace-nowrap border border-transparent px-3 py-1 text-ink-sub text-sm hover:border-line hover:text-ink focus-visible:outline-2 focus-visible:outline-stamp aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:font-bold aria-pressed:text-paper"
            >
              {SORT_OPTIONS[option]}
            </button>
          ))}
        </fieldset>
        <p className="text-ink-sub text-sm">
          <span className="font-num">{games.length}</span>개 작품
        </p>
      </div>

      {groups.map(([label, items]) =>
        label ? (
          <GameGroup key={label} label={label} games={items} />
        ) : (
          <ReleaseTimeline key={label} games={items} />
        ),
      )}
    </div>
  );
}
