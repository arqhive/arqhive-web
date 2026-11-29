import Image from 'next/image';
import type { CatalogGame } from '../model/catalog.ts';
import './title-screen.css';

export function ScreenshotImage({
  src,
  alt,
  loading,
}: {
  readonly src: string;
  readonly alt: string;
  readonly loading?: 'eager';
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill={true}
      unoptimized={true}
      loading={loading}
      className="bg-neutral-950 object-contain [image-rendering:pixelated]"
    />
  );
}

export function TitleScreen({
  game,
  patchVersion,
}: {
  readonly game: CatalogGame;
  readonly patchVersion?: string;
}) {
  return (
    <div className="dkk-title-screen relative grid aspect-[4/3] w-full place-items-center text-xs">
      {patchVersion ? (
        <span className="absolute top-2 right-2 z-10 whitespace-nowrap rounded-full border border-white/20 bg-black/55 px-2 py-1 font-num font-semibold text-[0.625rem] text-white shadow-sm backdrop-blur-sm sm:top-3 sm:right-3 sm:text-xs">
          {patchVersion}
        </span>
      ) : null}
      {game.titleScreen ? (
        <ScreenshotImage src={game.titleScreen} alt={`${game.name} 타이틀 화면`} />
      ) : (
        <span className="flex flex-col items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center border opacity-60"
          >
            <span className="size-2 border" />
          </span>
          타이틀 화면 준비 중
        </span>
      )}
    </div>
  );
}
