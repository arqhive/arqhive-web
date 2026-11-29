import Link from 'next/link';
import { type CatalogGame, gameTitle } from '../model/catalog.ts';
import { PatchFacts } from './patch-facts.tsx';
import { ScreenshotGallery } from './screenshot-gallery.tsx';
import { TitleScreen } from './title-screen.tsx';

export function ProjectDkkGamePage({
  game,
  screenshots,
  patchVersion,
}: {
  readonly game: CatalogGame;
  readonly screenshots: readonly string[];
  readonly patchVersion: string | undefined;
}) {
  const images = game.titleScreen ? [game.titleScreen, ...screenshots] : screenshots;

  return (
    <article className="space-y-6">
      <Link
        href="/project-dkk"
        className="inline-block text-ink-sub text-sm underline underline-offset-4 hover:text-stamp"
      >
        <span aria-hidden="true">← </span>프로젝트 DKK 목록
      </Link>
      <header className="space-y-2 border-stamp border-t-4 pt-4">
        <h1 className="break-keep font-bold font-title text-3xl leading-tight wrap-anywhere sm:text-5xl">
          <span className="block">{gameTitle(game)}</span>
          {game.subtitle ? (
            <span className="mt-1 block font-semibold text-xl sm:text-3xl">{game.subtitle}</span>
          ) : null}
        </h1>
        <p className="break-keep text-ink-sub">({game.northAmericanName ?? '북미 미발매'})</p>
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-8">
        {images.length > 0 ? (
          <ScreenshotGallery game={game} images={images} />
        ) : (
          <TitleScreen game={game} />
        )}
        <PatchFacts game={game} patchVersion={patchVersion} />
      </div>
    </article>
  );
}
