import Link from 'next/link';
import { type CatalogGame, gameRelease, gameTitle } from '../model/catalog.ts';
import { ScreenshotGallery } from './screenshot-gallery.tsx';
import { TitleScreen } from './title-screen.tsx';

const REGIONS = new Map([
  ['JP', '일본'],
  ['NA', '북미'],
  ['EU', '유럽'],
  ['UK', '영국'],
]);

export function ProjectDkkGamePage({
  game,
  screenshots,
}: {
  readonly game: CatalogGame;
  readonly screenshots: readonly string[];
}) {
  const release = gameRelease(game);
  const region = REGIONS.get(game.releaseRegion) ?? game.releaseRegion;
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
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-4 border-line border-y py-4 text-sm sm:text-base">
          <dt className="text-ink-sub">기종</dt>
          <dd className="font-num font-semibold">{game.platform}</dd>
          <dt className="text-ink-sub">시리즈</dt>
          <dd className="min-w-0 break-keep font-semibold wrap-anywhere">{game.series}</dd>
          <dt className="text-ink-sub">최초 출시일</dt>
          <dd className="min-w-0">
            <time className="font-num font-semibold" dateTime={release.iso}>
              {release.date}
            </time>
            <span className="ml-2 text-ink-sub">
              {region}
              {game.releasePlatform ? ` ${game.releasePlatform}판` : ''}
            </span>
            <a
              href={game.releaseSource}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block w-fit text-ink-sub text-sm underline underline-offset-4 hover:text-stamp"
            >
              출시일 출처 <span aria-hidden="true">↗</span>
            </a>
          </dd>
        </dl>
      </div>
    </article>
  );
}
