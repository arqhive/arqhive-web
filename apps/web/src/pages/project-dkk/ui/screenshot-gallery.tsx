'use client';

import { useEffect, useRef, useState } from 'react';
import type { CatalogGame, GameScreenshot } from '../model/catalog.ts';
import { ScreenshotImage } from './title-screen.tsx';
import './screenshot-gallery.css';

const rotationMs = 3000;
type Direction = 'previous' | 'next';

interface Slide {
  readonly index: number;
  readonly previous: number | null;
  readonly direction: Direction;
}

function advance(slide: Slide, direction: Direction, count: number): Slide {
  const step = direction === 'next' ? 1 : -1;
  return { index: (slide.index + step + count) % count, previous: slide.index, direction };
}

function slideState(slide: Slide, index: number) {
  if (index === slide.index) {
    return slide.previous === null ? 'initial' : 'enter';
  }
  return index === slide.previous ? 'exit' : 'inactive';
}

function GalleryArrow({
  direction,
  onClick,
}: {
  readonly direction: Direction;
  readonly onClick: () => void;
}) {
  const next = direction === 'next';
  return (
    <button
      type="button"
      aria-label={next ? '다음 스크린샷' : '이전 스크린샷'}
      onClick={onClick}
      className={`absolute inset-y-0 z-10 flex w-1/2 items-center px-3 focus-visible:outline-2 focus-visible:outline-stamp focus-visible:-outline-offset-2 sm:px-4 ${next ? 'right-0 justify-end' : 'left-0 justify-start'}`}
    >
      <span
        aria-hidden="true"
        className="dkk-gallery-chevron grid size-9 place-items-center rounded-full bg-black/65 text-white opacity-0 motion-safe:transition-opacity group-hover/gallery:opacity-100 group-focus-within/gallery:opacity-100"
      >
        <span
          className={`size-2.5 border-current border-r-2 border-b-2 ${next ? '-rotate-45' : 'rotate-135'}`}
        />
      </span>
    </button>
  );
}

export function ScreenshotGallery({
  game,
  images,
}: {
  readonly game: CatalogGame;
  readonly images: readonly GameScreenshot[];
}) {
  const [slide, setSlide] = useState<Slide>({ index: 0, previous: null, direction: 'next' });
  const [playing, setPlaying] = useState(true);
  const rotationTimer = useRef<ReturnType<typeof globalThis.setTimeout> | undefined>(undefined);
  const count = images.length;
  const canRotate = count > 1;
  const activeImage = images[slide.index];

  useEffect(() => {
    if (!(playing && canRotate)) {
      return;
    }
    const timer = globalThis.setTimeout(() => setSlide(advance(slide, 'next', count)), rotationMs);
    rotationTimer.current = timer;
    return () => globalThis.clearTimeout(timer);
  }, [canRotate, count, playing, slide]);

  function move(direction: Direction) {
    globalThis.clearTimeout(rotationTimer.current);
    setSlide((current) => advance(current, direction, count));
  }

  return (
    <section
      aria-label={`${game.name} 스크린샷`}
      data-direction={slide.direction}
      className="dkk-screenshot-gallery group/gallery relative isolate w-full overflow-hidden bg-neutral-950"
      style={{ aspectRatio: activeImage && `${activeImage.width} / ${activeImage.height}` }}
    >
      {images.map(({ src }, index) => (
        <div
          key={src}
          data-slide={slideState(slide, index)}
          hidden={index !== slide.index && index !== slide.previous}
          aria-hidden={index !== slide.index}
          className="pointer-events-none absolute inset-0"
        >
          <ScreenshotImage
            src={src}
            alt={
              src === game.titleScreen
                ? `${game.name} 타이틀 화면`
                : `${game.name} 스크린샷 ${index + 1}`
            }
            loading="eager"
          />
        </div>
      ))}
      {canRotate ? (
        <>
          <GalleryArrow direction="previous" onClick={() => move('previous')} />
          <GalleryArrow direction="next" onClick={() => move('next')} />
          <button
            type="button"
            aria-label={playing ? '자동 재생 일시 정지' : '자동 재생 시작'}
            onClick={() => setPlaying((current) => !current)}
            className="absolute right-3 bottom-3 z-20 grid size-8 place-items-center rounded-full bg-black/65 text-sm text-white focus-visible:outline-2 focus-visible:outline-stamp"
          >
            <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
          </button>
        </>
      ) : null}
    </section>
  );
}
