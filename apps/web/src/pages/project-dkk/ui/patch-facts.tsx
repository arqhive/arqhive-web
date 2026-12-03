import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import { DkkDialog } from './dkk-dialog.tsx';

interface FileHashes {
  readonly crc32: string;
  readonly sha1: string;
}

interface PatchUpdate {
  readonly version: string;
  readonly changes: readonly string[];
}

function HashValues({ hashes }: { readonly hashes: FileHashes }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-xs">
      <dt className="text-ink-sub">CRC32</dt>
      <dd>
        <code className="break-all font-num">{hashes.crc32}</code>
      </dd>
      <dt className="text-ink-sub">SHA-1</dt>
      <dd>
        <code className="break-all font-num">{hashes.sha1}</code>
      </dd>
    </dl>
  );
}

function PatchNoteList({ notes }: { readonly notes: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1.5 break-keep pl-4 wrap-anywhere marker:text-ink-sub">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

function PatchVersion({
  version,
  updates,
}: {
  readonly version: string | undefined;
  readonly updates: readonly PatchUpdate[];
}) {
  return (
    <>
      <dt className="self-center text-ink-sub">버전</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="font-num font-semibold">{version ?? '확인 못함'}</span>
        {updates.length > 0 ? (
          <DkkDialog
            title="업데이트 내역"
            triggerClassName="min-h-8 rounded-full border border-line bg-card px-3 py-1 font-semibold text-ink-sub text-xs hover:border-ink-sub focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stamp"
          >
            <div className="space-y-5 text-sm leading-relaxed sm:text-base">
              {updates.map((update) => (
                <section key={update.version} className="space-y-2">
                  <h3 className="font-bold font-num">{update.version}</h3>
                  <PatchNoteList notes={update.changes} />
                </section>
              ))}
            </div>
          </DkkDialog>
        ) : null}
      </dd>
    </>
  );
}

function HardwareStatus({ hardware }: { readonly hardware: string }) {
  return hardware === '확인 못함' ? (
    <span className="font-semibold text-stamp">제보를 기다립니다</span>
  ) : (
    hardware
  );
}

function OriginalEdition({
  edition,
  selection,
}: {
  readonly edition: string;
  readonly selection: string | undefined;
}) {
  if (!selection) {
    return <dd className="font-semibold">{edition}</dd>;
  }

  return (
    <dd className="min-w-0">
      <details className="group">
        <summary className="flex w-fit cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 rounded focus-visible:outline-2 focus-visible:outline-stamp [&::-webkit-details-marker]:hidden">
          <span className="font-semibold">{edition}</span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card px-2 py-0.5 font-semibold text-ink-sub text-xs group-hover:border-ink-sub">
            선정기준
            <span
              aria-hidden="true"
              className="size-1.5 rotate-45 border-current border-r border-b group-open:-rotate-135"
            />
          </span>
        </summary>
        <p className="mt-2 break-keep border-line border-l pl-3 text-ink-sub text-sm leading-relaxed wrap-anywhere">
          {selection}
        </p>
      </details>
    </dd>
  );
}

export function PatchFacts({
  game,
  patchVersion,
}: {
  readonly game: ProjectDkkGame;
  readonly patchVersion: string | undefined;
}) {
  const details = game.patchDetails;
  const hashes = details?.hashes;
  const reviewNotes = details?.reviewNotes ?? [];
  const unverifiedReviewNotes = details?.unverifiedReviewNotes ?? [];

  return (
    <div className="min-w-0 space-y-5 text-sm sm:text-base">
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 border-line border-y py-4">
        <dt className="text-ink-sub">기종</dt>
        <dd className="font-num font-semibold">{game.platform}</dd>
        {details || patchVersion ? (
          <PatchVersion version={patchVersion} updates={details?.updateHistory ?? []} />
        ) : null}
        {details ? (
          <>
            <dt className="text-ink-sub">원본</dt>
            <OriginalEdition
              edition={details.originalEdition}
              selection={details.editionSelection}
            />
          </>
        ) : null}
        {hashes && hashes.version === patchVersion ? (
          <>
            <dt className="whitespace-nowrap text-ink-sub">적용 전</dt>
            <dd className="min-w-0">
              <HashValues hashes={hashes.original} />
            </dd>
            <dt className="whitespace-nowrap text-ink-sub">적용 후</dt>
            <dd className="min-w-0">
              <HashValues hashes={hashes.patched} />
            </dd>
          </>
        ) : null}
      </dl>
      {details ? (
        <>
          <section className="space-y-2">
            <h2 className="font-bold font-title">구동 확인</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
              <dt className="text-ink-sub">에뮬레이터</dt>
              <dd className="min-w-0 break-keep wrap-anywhere">{details.emulators.join(', ')}</dd>
              <dt className="text-ink-sub">실기</dt>
              <dd>
                <HardwareStatus hardware={details.hardware} />
              </dd>
            </dl>
          </section>
          <section className="space-y-2 border-line border-t pt-4">
            <h2 className="font-bold font-title">번역 범위</h2>
            <div className="grid grid-cols-2 gap-x-5">
              {[0, 1].map((column) => {
                const items = details.translationScope.filter((_, index) => index % 2 === column);
                return items.length > 0 ? (
                  <ul
                    key={column}
                    className="list-disc space-y-1.5 break-keep pl-4 wrap-anywhere marker:text-ink-sub"
                  >
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null;
              })}
            </div>
            {details.noJapaneseTextRemaining ? (
              <p className="break-keep text-ink-sub">
                <em>일본어는 한 글자도 남지 않았습니다.</em>
              </p>
            ) : null}
          </section>
          <section className="space-y-2 border-line border-t pt-4">
            <h2 className="font-bold font-title">검수내역</h2>
            {reviewNotes.length === 0 ? (
              <p className="text-ink-sub">검수 내역을 정리 중입니다.</p>
            ) : (
              <PatchNoteList notes={reviewNotes} />
            )}
          </section>
          {unverifiedReviewNotes.length > 0 ? (
            <section className="space-y-2 border-line border-t pt-4">
              <h2 className="font-bold font-title">검수하지 않은 부분</h2>
              <PatchNoteList notes={unverifiedReviewNotes} />
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
