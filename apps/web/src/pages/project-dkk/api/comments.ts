import type { InferResponseType } from 'hono/client';
import { apiClient } from '@/shared/api';

type CommentEndpoint = ReturnType<typeof apiClient>['api']['dkk-comments'][':slug'];
type CommentPage = Extract<InferResponseType<CommentEndpoint['$get']>, { readonly ok: true }>;
type DkkComment = CommentPage['comments'][number];
type ReplyTarget = Pick<DkkComment, 'id' | 'nickname'>;

export function commentsKey(slug: string, parentId?: string | null) {
  return parentId === undefined
    ? (['dkk-comments', slug] as const)
    : (['dkk-comments', slug, parentId] as const);
}

export async function fetchComments(
  apiUrl: string,
  slug: string,
  { parentId, before }: { readonly parentId: string | undefined; readonly before: string | null },
  signal: AbortSignal,
): Promise<CommentPage> {
  const endpoint = apiClient(apiUrl).api['dkk-comments'][':slug'];
  const url = endpoint.$url({ param: { slug } });
  if (parentId !== undefined) {
    url.searchParams.set('parent', parentId);
  }
  if (before !== null) {
    url.searchParams.set('before', before);
  }
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error('댓글 목록 조회 실패');
  }
  return response.json() as Promise<CommentPage>;
}

export async function postComment(apiUrl: string, slug: string, data: FormData, ownerKey: string) {
  const response = await apiClient(apiUrl).api['dkk-comments'][':slug'].$post(
    { param: { slug } },
    { init: { body: data, headers: ownerKey ? { authorization: `Bearer ${ownerKey}` } : {} } },
  );
  return response.json();
}

export type { DkkComment, ReplyTarget };
