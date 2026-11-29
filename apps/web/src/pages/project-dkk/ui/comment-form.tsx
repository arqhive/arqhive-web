'use client';

import {
  COMMENT_NICKNAME_MAX_LENGTH,
  COMMENT_NICKNAME_PATTERN,
  cleanCommentNickname,
} from '@arqhive/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type Ref, useRef, useState } from 'react';
import { commentsKey, postComment, type ReplyTarget } from '../api/comments.ts';
import { CommentChallenge } from './comment-challenge.tsx';

const fieldClass =
  'block min-h-9 w-full rounded-lg border border-line bg-paper px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-stamp sm:px-3';
const nextTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: 'numeric',
  minute: '2-digit',
});
const errors: Readonly<Record<string, string>> = {
  invalid: '닉네임과 내용을 확인해 주세요.',
  owner: '운영자 키가 올바르지 않습니다.',
  bot: '봇 확인을 다시 한 뒤 보내 주세요.',
};

function cleanNicknameInput(input: HTMLInputElement) {
  const cleaned = cleanCommentNickname(input.value);
  if (cleaned !== input.value) {
    const cursor = cleanCommentNickname(input.value.slice(0, input.selectionStart ?? undefined));
    input.value = cleaned;
    input.setSelectionRange(cursor.length, cursor.length);
  }
}

function resultMessage(result: Awaited<ReturnType<typeof postComment>>, reply: boolean) {
  if (result.ok) {
    return reply ? '답글을 등록했습니다.' : '댓글을 등록했습니다.';
  }
  if (result.code === 'rate') {
    return `같은 IP에서는 한 시간에 한 번 작성할 수 있습니다. ${nextTime.format(result.retryAt)} 이후 다시 작성해 주세요.`;
  }
  return errors[result.code] ?? '댓글을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

function useCommentSubmit(apiUrl: string, slug: string) {
  const queryClient = useQueryClient();
  const running = useRef(false);
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [isPending, setPending] = useState(false);

  async function submit(form: HTMLFormElement, parentId: string | undefined) {
    if (token === null || running.current) {
      return;
    }
    running.current = true;
    setPending(true);
    setMessage('');
    const data = new FormData(form);
    const key = String(data.get('ownerKey') ?? '').trim();
    data.delete('ownerKey');
    data.set('cf-turnstile-response', token);
    if (parentId !== undefined) {
      data.set('parent', parentId);
    }

    try {
      const result = await postComment(apiUrl, slug, data, key);
      setMessage(resultMessage(result, parentId !== undefined));
      if (result.ok) {
        const text = form.elements.namedItem('body');
        if (text instanceof HTMLTextAreaElement) {
          text.value = '';
        }
        queryClient.invalidateQueries({ queryKey: commentsKey(slug) });
      }
    } catch {
      setMessage('댓글을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setToken(null);
      setAttempt((value) => value + 1);
      running.current = false;
      setPending(false);
    }
  }

  return { token, setToken, attempt, message, isPending, submit };
}

export function CommentForm({
  apiUrl,
  siteKey,
  slug,
  target,
  bodyRef,
  cancelReply,
}: {
  readonly apiUrl: string;
  readonly siteKey: string;
  readonly slug: string;
  readonly target: ReplyTarget | null;
  readonly bodyRef: Ref<HTMLTextAreaElement>;
  readonly cancelReply: () => void;
}) {
  const { token, setToken, attempt, message, isPending, submit } = useCommentSubmit(apiUrl, slug);

  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        return submit(event.currentTarget, target?.id);
      }}
      className="space-y-2.5 rounded-xl border border-line bg-card/50 p-3 sm:p-4"
    >
      {target ? (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
          <span className="break-all font-semibold">{target.nickname}님에게 답글 쓰기</span>
          <button
            type="button"
            onClick={cancelReply}
            className="text-ink-sub underline underline-offset-2"
          >
            답글 취소
          </button>
        </div>
      ) : null}
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3">
        <label className="space-y-1 text-sm">
          <span>닉네임</span>
          <input
            name="nickname"
            autoComplete="nickname"
            placeholder="한글 10자"
            maxLength={COMMENT_NICKNAME_MAX_LENGTH}
            pattern={COMMENT_NICKNAME_PATTERN}
            onInput={({ currentTarget, nativeEvent }) => {
              if (!(nativeEvent instanceof InputEvent && nativeEvent.isComposing)) {
                cleanNicknameInput(currentTarget);
              }
            }}
            onCompositionEnd={({ currentTarget }) => cleanNicknameInput(currentTarget)}
            required={true}
            className={fieldClass}
          />
        </label>
        <label className="min-w-0 space-y-1 text-sm">
          <span>{target ? '답글' : '댓글'}</span>
          <textarea
            ref={bodyRef}
            name="body"
            rows={1}
            maxLength={1000}
            required={true}
            readOnly={isPending}
            className={`${fieldClass} resize-none`}
          />
        </label>
      </div>
      <div className="space-y-2 border-line border-t pt-2">
        <div className="flex items-start justify-between gap-3">
          <details className="min-w-0 flex-1 text-ink-sub text-xs">
            <summary className="w-fit cursor-pointer rounded-sm py-2.5 hover:text-ink focus-visible:outline-2 focus-visible:outline-stamp">
              운영자 작성
            </summary>
            <label className="block max-w-xs space-y-1">
              <span>운영자 키</span>
              <input
                name="ownerKey"
                type="password"
                autoComplete="off"
                maxLength={128}
                className={fieldClass}
              />
            </label>
          </details>
          <button
            type="submit"
            disabled={token === null || isPending}
            className="min-h-9 shrink-0 rounded-full bg-ink px-4 font-semibold text-paper text-sm hover:opacity-90 disabled:opacity-40"
          >
            {target ? '답글 등록' : '댓글 등록'}
          </button>
        </div>
        <CommentChallenge key={attempt} siteKey={siteKey} onToken={setToken} />
        <p role="status" className="text-ink-sub text-sm empty:sr-only">
          {message || (isPending ? '등록 중…' : '')}
        </p>
      </div>
    </form>
  );
}
