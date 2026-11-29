'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { commentsKey, type DkkComment, fetchComments, type ReplyTarget } from '../api/comments.ts';
import { CommentForm } from './comment-form.tsx';

const dateTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'medium',
  timeStyle: 'short',
});
const actionClass =
  'w-fit rounded-full border border-line px-3 py-1 font-semibold text-ink-sub text-xs hover:border-ink-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-stamp';

function CommentContent({ comment }: { readonly comment: DkkComment }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
        <strong className="min-w-0 break-all">{comment.nickname}</strong>
        {comment.operator ? <span className="font-semibold text-stamp text-xs">운영자</span> : null}
        <time dateTime={new Date(comment.createdAt).toISOString()} className="text-ink-sub text-xs">
          {dateTime.format(comment.createdAt)}
        </time>
      </div>
      <p className="whitespace-pre-wrap break-keep text-sm leading-relaxed wrap-anywhere">
        {comment.body}
      </p>
    </>
  );
}

function useComments(apiUrl: string, slug: string, parentId?: string) {
  return useInfiniteQuery({
    queryKey: commentsKey(slug, parentId ?? null),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      fetchComments(apiUrl, slug, { parentId, before: pageParam }, signal),
    getNextPageParam: (page) => page.next,
  });
}

function MoreComments({
  query,
  label,
}: {
  readonly query: ReturnType<typeof useComments>;
  readonly label: string;
}) {
  const buttonText = query.isFetchingNextPage ? '불러오는 중…' : label;
  return query.hasNextPage ? (
    <button
      type="button"
      disabled={query.isFetchingNextPage}
      onClick={() => query.fetchNextPage()}
      className={actionClass}
    >
      {buttonText}
    </button>
  ) : null;
}

function CommentLoadState({ query }: { readonly query: ReturnType<typeof useComments> }) {
  if (query.isPending) {
    return (
      <p role="status" className="text-ink-sub text-sm">
        댓글을 불러오는 중…
      </p>
    );
  }
  return (
    <p role="status" className="flex flex-wrap items-center gap-2 text-ink-sub text-sm">
      댓글을 불러오지 못했습니다.
      <button type="button" onClick={() => query.refetch()} className={actionClass}>
        다시 시도
      </button>
    </p>
  );
}

function Replies({
  apiUrl,
  slug,
  parentId,
}: {
  readonly apiUrl: string;
  readonly slug: string;
  readonly parentId: string;
}) {
  const query = useComments(apiUrl, slug, parentId);
  if (!query.data) {
    return <CommentLoadState query={query} />;
  }
  const replies = query.data.pages.flatMap((page) => page.comments);
  if (replies.length === 0) {
    return null;
  }
  return (
    <div className="space-y-2 border-line border-l pl-3 sm:pl-4">
      <ul className="space-y-3">
        {replies.map((reply) => (
          <li key={reply.id} className="space-y-2 rounded-xl bg-paper/60 p-3">
            <CommentContent comment={reply} />
          </li>
        ))}
      </ul>
      <MoreComments query={query} label="답글 더 보기" />
    </div>
  );
}

function CommentThread({
  apiUrl,
  slug,
  comment,
  onReply,
}: {
  readonly apiUrl: string;
  readonly slug: string;
  readonly comment: DkkComment;
  readonly onReply: (target: ReplyTarget) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <li className="space-y-3 border-line border-b py-4">
      <CommentContent comment={comment} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            onReply(comment);
          }}
          className={actionClass}
        >
          답글 쓰기
        </button>
        {comment.replyCount > 0 ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className={actionClass}
          >
            답글 {comment.replyCount}개
          </button>
        ) : null}
      </div>
      {expanded ? <Replies apiUrl={apiUrl} slug={slug} parentId={comment.id} /> : null}
    </li>
  );
}

function CommentList({
  apiUrl,
  slug,
  onReply,
}: {
  readonly apiUrl: string;
  readonly slug: string;
  readonly onReply: (target: ReplyTarget) => void;
}) {
  const query = useComments(apiUrl, slug);
  if (!query.data) {
    return <CommentLoadState query={query} />;
  }
  const comments = query.data.pages.flatMap((page) => page.comments);
  if (comments.length === 0) {
    return <p className="text-ink-sub text-sm">아직 댓글이 없습니다.</p>;
  }
  return (
    <div className="space-y-3">
      <ul>
        {comments.map((comment) => (
          <CommentThread
            key={comment.id}
            apiUrl={apiUrl}
            slug={slug}
            comment={comment}
            onReply={onReply}
          />
        ))}
      </ul>
      <MoreComments query={query} label="댓글 더 보기" />
    </div>
  );
}

export function DkkComments({
  apiUrl,
  siteKey,
  slug,
}: {
  readonly apiUrl: string;
  readonly siteKey: string;
  readonly slug: string;
}) {
  const [target, setTarget] = useState<ReplyTarget | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();

  return (
    // biome-ignore lint/correctness/useUniqueElementIds: 상세 페이지마다 한 번만 렌더링하며 운영자 알림에서 이 위치로 연결한다.
    <section
      id="feedback"
      aria-labelledby={titleId}
      className="scroll-mt-4 space-y-4 border-line border-t pt-6 sm:pt-8 md:scroll-mt-24"
    >
      <div className="space-y-1">
        <h2 id={titleId} className="font-bold font-title text-2xl">
          의견 및 제보
        </h2>
        <p className="text-ink-sub text-sm">
          로그인 없이 작성할 수 있습니다. 의견이나 제보 등 남기고 싶은 내용을 자유롭게 작성해
          주세요. DKK 전체에서 댓글과 답글을 합산해 IP당 한 시간에 한 번 작성할 수 있습니다.
        </p>
      </div>
      <CommentForm
        apiUrl={apiUrl}
        siteKey={siteKey}
        slug={slug}
        target={target}
        bodyRef={bodyRef}
        cancelReply={() => setTarget(null)}
      />
      <CommentList
        apiUrl={apiUrl}
        slug={slug}
        onReply={(reply) => {
          setTarget(reply);
          bodyRef.current?.focus();
        }}
      />
    </section>
  );
}
