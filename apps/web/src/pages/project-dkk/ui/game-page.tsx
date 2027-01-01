import { projectDkkFeatures, projectDkkStories } from '@arqhive/content/project-dkk';
import Link from 'next/link';
import { dkkCommentConfig } from '@/shared/config';
import { MarkdownBody } from '@/shared/markdown';
import { QueryProvider } from '@/shared/query';
import { dkkChangelogLinkBase, fetchDkkChangelog } from '../api/changelog.ts';
import type { DkkPatch } from '../api/patch-releases.ts';
import { type CatalogGame, type GameScreenshot, gameTitle } from '../model/catalog.ts';
import { gameMediaUrl } from '../model/title-screen.server.ts';
import { DkkComments } from './comments.tsx';
import { PatchFacts } from './patch-facts.tsx';
import { ScreenshotGallery } from './screenshot-gallery.tsx';
import { ScreenshotImage, TitleScreen } from './title-screen.tsx';
import './game-page.css';

const featureScreenshotPath = /^[\w-]+(?:\/[\w-]+)*\.png$/;

function PatchDownloadLink({
  href,
  className,
}: {
  readonly href: string;
  readonly className: string;
}) {
  return (
    <a
      href={href}
      className={`min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-stamp/60 bg-paper px-4 font-semibold text-ink text-sm transition-colors hover:border-stamp hover:bg-card focus-visible:outline-2 focus-visible:outline-stamp focus-visible:outline-offset-2 motion-reduce:transition-none ${className}`}
    >
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-md bg-stamp/10 text-base text-stamp leading-none"
      >
        ↓
      </span>
      패치 다운로드
    </a>
  );
}

function GameFeatures({
  slug,
  features,
}: {
  readonly slug: string;
  readonly features: (typeof projectDkkFeatures)[number];
}) {
  return (
    <section className="space-y-5 border-line border-t pt-6 sm:pt-8">
      <h2 className="font-bold font-title text-2xl sm:text-3xl">{features.title}</h2>
      <MarkdownBody
        markdown={features.markdown.join('\n')}
        variant="reading"
        image={({ src, alt }) =>
          typeof src === 'string' && featureScreenshotPath.test(src) ? (
            <span className="relative mt-2 mb-4 block aspect-[3/2] w-full max-w-60 overflow-hidden rounded-md border border-line">
              <ScreenshotImage src={gameMediaUrl(slug, src)} alt={alt ?? ''} />
            </span>
          ) : null
        }
      />
    </section>
  );
}

export async function ProjectDkkGamePage({
  game,
  screenshots,
  patch,
}: {
  readonly game: CatalogGame;
  readonly screenshots: readonly GameScreenshot[];
  readonly patch: DkkPatch | undefined;
}) {
  const features = projectDkkFeatures.find(({ slug }) => slug === game.slug);
  const story = projectDkkStories.find(({ slug }) => slug === game.slug);
  const comments = dkkCommentConfig();
  const changelog =
    patch && game.patchAssetPrefix ? await fetchDkkChangelog(game.patchAssetPrefix) : null;

  return (
    <article className="space-y-6">
      <Link
        href="/project-dkk"
        className="inline-block text-ink-sub text-sm underline underline-offset-4 hover:text-stamp"
      >
        <span aria-hidden="true">← </span>프로젝트 DKK 목록
      </Link>
      <header className="border-stamp border-t-4 pt-4 md:flex md:items-center md:justify-between md:gap-6">
        <div className="min-w-0 space-y-2">
          <h1 className="break-keep font-bold font-title text-3xl leading-tight wrap-anywhere sm:text-5xl">
            <span className="block">{gameTitle(game)}</span>
            {game.subtitle ? (
              <span className="mt-1 block font-semibold text-xl sm:text-3xl">{game.subtitle}</span>
            ) : null}
          </h1>
          <p className="break-keep text-ink-sub">({game.northAmericanName ?? '북미 미발매'})</p>
        </div>
        {patch ? (
          <PatchDownloadLink href={patch.downloadUrl} className="hidden md:inline-flex" />
        ) : null}
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-8">
        <div className="min-w-0">
          {screenshots.length > 0 ? (
            <ScreenshotGallery game={game} images={screenshots} />
          ) : (
            <TitleScreen game={game} />
          )}
          {story ? (
            <div className="mt-5 hidden space-y-2 md:block">
              <MarkdownBody markdown={story.paragraphs.join('\n\n')} variant="reading" />
              {story.source ? (
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-ink-sub text-xs">
                  <span className="font-semibold">출처</span>
                  <span>{story.source.title}</span>
                  <span className="inline-flex gap-x-1 whitespace-nowrap">
                    {story.source.links.map(({ label, href }, index) => (
                      <span key={href}>
                        {index > 0 ? <span aria-hidden="true">· </span> : null}
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="underline underline-offset-2 hover:text-stamp"
                        >
                          {label}
                        </a>
                      </span>
                    ))}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        <PatchFacts
          game={game}
          patchVersion={patch?.version}
          changelog={
            changelog ? <MarkdownBody markdown={changelog} linkBase={dkkChangelogLinkBase} /> : null
          }
        />
      </div>
      {features ? <GameFeatures slug={game.slug} features={features} /> : null}
      {comments ? (
        <QueryProvider>
          <DkkComments
            key={game.slug}
            apiUrl={comments.apiUrl}
            siteKey={comments.siteKey}
            slug={game.slug}
          />
        </QueryProvider>
      ) : null}
      {patch ? (
        <div className="dkk-download-bar sticky bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-20 -mx-4 bg-linear-to-t from-paper via-paper/90 to-paper/0 px-4 py-2 sm:-mx-6 sm:px-6 md:hidden">
          <PatchDownloadLink href={patch.downloadUrl} className="flex w-full shadow-md" />
        </div>
      ) : null}
    </article>
  );
}
