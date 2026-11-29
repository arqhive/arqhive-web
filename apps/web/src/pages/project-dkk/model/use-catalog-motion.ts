import { useLayoutEffect, useRef } from 'react';
import type { SortOrder } from './catalog.ts';

const moveDuration = 360;
const enterDuration = 240;
const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
const reducedMotion = '(prefers-reduced-motion: reduce)';

function visibleCards(content: HTMLDivElement) {
  const viewportHeight = document.documentElement.clientHeight;
  return Array.from(content.querySelectorAll<HTMLElement>('[data-dkk-card]')).flatMap((card) => {
    const slug = card.getAttribute('data-dkk-card');
    const rect = card.getBoundingClientRect();
    return slug && rect.bottom > 0 && rect.top < viewportHeight ? [{ card, slug, rect }] : [];
  });
}

function animateCard(card: HTMLElement, current: DOMRect, previous: DOMRect | undefined) {
  if (!previous) {
    return card.animate(
      [
        { opacity: 0, translate: '0 8px' },
        { opacity: 1, translate: 'none' },
      ],
      { duration: enterDuration, easing },
    );
  }

  const x = previous.left - current.left;
  const y = previous.top - current.top;
  if (
    x === 0 &&
    y === 0 &&
    previous.width === current.width &&
    previous.height === current.height
  ) {
    return;
  }

  return card.animate(
    [
      {
        transform: `translate(${x}px, ${y}px) scale(${previous.width / current.width}, ${previous.height / current.height})`,
        transformOrigin: 'top left',
        zIndex: 1,
      },
      { transform: 'none', transformOrigin: 'top left', zIndex: 1 },
    ],
    { duration: moveDuration, easing },
  );
}

export function useCatalogMotion(order: SortOrder) {
  const contentRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ order: SortOrder; rects: Map<string, DOMRect> } | null>(null);

  function capture(nextOrder: SortOrder) {
    const content = contentRef.current;
    if (content && !globalThis.matchMedia(reducedMotion).matches) {
      pending.current = {
        order: nextOrder,
        rects: new Map(visibleCards(content).map(({ slug, rect }) => [slug, rect])),
      };
    }
  }

  useLayoutEffect(() => {
    const content = contentRef.current;
    const before = pending.current;
    pending.current = null;
    if (!(content && before?.order === order) || globalThis.matchMedia(reducedMotion).matches) {
      return;
    }

    const animations = visibleCards(content)
      .map(({ card, slug, rect }) => animateCard(card, rect, before.rects.get(slug)))
      .filter((animation) => animation !== undefined);
    if (animations.length === 0) {
      return;
    }

    content.setAttribute('data-dkk-reordering', '');
    let disposed = false;
    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!disposed) {
        content.removeAttribute('data-dkk-reordering');
      }
    });

    return () => {
      disposed = true;
      content.removeAttribute('data-dkk-reordering');
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [order]);

  return { contentRef, capture };
}
