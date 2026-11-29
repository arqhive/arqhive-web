import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import type { CSSProperties } from 'react';
import { GameCard } from './game-card.tsx';
import './release-timeline.css';

const COLUMN_COUNTS = { phone: 2, tablet: 3, desktop: 4 } as const;

/** 카드의 DOM 순서를 출시일순으로 두고 화면의 짝수 줄만 거꾸로 배치한다. */
function timelinePlacement(index: number): CSSProperties {
  const positions = Object.values(COLUMN_COUNTS).flatMap((columns) => {
    const row = Math.floor(index / columns);
    const slot = index % columns;
    const forward = row % 2 === 0;
    const column = forward ? slot + 1 : columns - slot;
    const side = forward ? 'right' : 'left';
    const direction = slot === columns - 1 ? 'down' : side;

    return [
      [`--dkk-position-${columns}`, `${row + 1} / ${column}`],
      [`--dkk-link-${columns}`, `var(--dkk-line-${direction})`],
    ];
  });

  return Object.fromEntries(positions) as CSSProperties;
}

export function ReleaseTimeline({ games }: { readonly games: readonly ProjectDkkGame[] }) {
  return (
    <section aria-label="출시순 작품">
      <ol className="dkk-timeline">
        {games.map((game, index) => (
          <li key={game.slug} className="relative min-w-0" style={timelinePlacement(index)}>
            <GameCard game={game} grouped={false} />
          </li>
        ))}
      </ol>
    </section>
  );
}
