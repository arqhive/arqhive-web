'use client';

import { type ReactNode, useId, useRef } from 'react';

export function DkkDialog({
  title,
  triggerClassName,
  children,
}: {
  readonly title: string;
  readonly triggerClassName: string;
  readonly children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={triggerClassName}
      >
        {title}
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: 키보드에서는 dialog의 Escape 동작으로 닫는다. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        onClose={() => buttonRef.current?.focus({ preventScroll: true })}
        className="m-auto w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-black/55"
      >
        <div className="flex max-h-[min(86dvh,42rem)] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 border-line border-b px-4 py-3 sm:px-6">
            <h2 id={titleId} className="font-bold font-title text-xl sm:text-2xl">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 shrink-0 rounded-full border border-line px-3 text-sm hover:bg-card focus-visible:outline-2 focus-visible:outline-stamp"
            >
              닫기
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain break-keep px-4 py-5 wrap-anywhere sm:px-6">
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
