'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

interface Turnstile {
  readonly remove: (id: string) => void;
  readonly render: (
    container: HTMLElement,
    options: {
      readonly sitekey: string;
      readonly callback: (token: string) => void;
      readonly 'expired-callback': () => void;
      readonly 'error-callback': () => void;
      readonly theme: 'auto';
      readonly appearance: 'interaction-only';
      readonly size: 'compact';
      readonly 'response-field': false;
    },
  ) => string;
}

type TurnstileGlobal = typeof globalThis & { readonly turnstile?: Turnstile };

export function CommentChallenge({
  siteKey,
  onToken,
}: {
  readonly siteKey: string;
  readonly onToken: (token: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const api = (globalThis as TurnstileGlobal).turnstile;
    const container = containerRef.current;
    if (!(ready && api && container)) {
      return;
    }
    const widget = api.render(container, {
      sitekey: siteKey,
      theme: 'auto',
      appearance: 'interaction-only',
      size: 'compact',
      'response-field': false,
      callback: (token) => {
        setFailed(false);
        onToken(token);
      },
      'expired-callback': () => onToken(null),
      'error-callback': () => {
        setFailed(true);
        onToken(null);
      },
    });
    return () => api.remove(widget);
  }, [onToken, ready, siteKey]);

  return (
    <div className="max-w-sm">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={containerRef} />
      {failed ? (
        <p role="status" className="mb-2 text-sm text-stamp">
          봇 확인을 불러오지 못했습니다.
        </p>
      ) : null}
    </div>
  );
}
