import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.ts';
import { insertComment } from '../src/modules/dkk-comments/store.ts';

vi.mock('../src/modules/dkk-comments/store.ts', () => ({
  insertComment: vi.fn(),
  listComments: vi.fn(),
}));

const webhookUrl = 'https://discord.test/dkk';
const turnstileUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const gameSlug = 'donkey-kong-country-sfc';
const commentId = '1795976200000-58eb32ab-181a-4efc-ad96-663cf9255ab7';
const nickname = '동키콩';
const body = '가'.repeat(400);
const postedMessages: unknown[] = [];

async function post(parentId?: string) {
  const form = new FormData();
  form.set('nickname', nickname);
  form.set('body', body);
  form.set('cf-turnstile-response', 'test-token');
  if (parentId) {
    form.set('parent', parentId);
  }
  const tasks: Promise<unknown>[] = [];
  const response = await app.request(
    `/api/dkk-comments/${gameSlug}`,
    { method: 'POST', headers: { 'cf-connecting-ip': '192.0.2.2' }, body: form },
    {
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      ALLOWED_ORIGINS: 'http://127.0.0.1:3210',
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      DKK_COMMENTS: {},
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      DKK_COMMENT_IP_KEY: 'test-ip-key',
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      DISCORD_WEBHOOK_URL: webhookUrl,
    },
    {
      waitUntil: (task) => {
        tasks.push(task);
      },
      passThroughOnException: vi.fn(),
      props: {},
    },
  );
  await Promise.all(tasks);
  return response.status;
}

beforeEach(() => {
  postedMessages.length = 0;
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    if (url === turnstileUrl) {
      return Promise.resolve(Response.json({ success: true }));
    }
    if (url === webhookUrl) {
      postedMessages.push(JSON.parse(String(init.body)));
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
  vi.mocked(insertComment).mockResolvedValue({
    status: 'created',
    comment: {
      id: commentId,
      nickname,
      body,
      operator: false,
      createdAt: 1_795_976_200_000,
      replyCount: 0,
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('DKK 댓글 디스코드 알림', () => {
  it.each([
    { kind: '댓글', parentId: undefined },
    { kind: '답글', parentId: commentId },
  ])('등록된 $kind을 기존 웹훅에 보낸다', async ({ kind, parentId }) => {
    expect(await post(parentId)).toBe(201);
    expect(postedMessages).toHaveLength(1);
    expect(postedMessages[0]).toMatchObject({
      content: `DKK 새 ${kind} · 슈퍼 동키콩 (SFC)`,
      embeds: [
        {
          title: `${nickname}님의 ${kind}`,
          description: `${'가'.repeat(300)}…`,
          url: `https://arqhive.vercel.app/project-dkk/${gameSlug}#feedback`,
        },
      ],
    });
  });

  it('등록이 거절되면 알림을 보내지 않는다', async () => {
    vi.mocked(insertComment).mockResolvedValueOnce({ status: 'rate', until: Date.now() + 1000 });
    expect(await post()).toBe(429);
    vi.mocked(insertComment).mockResolvedValueOnce({ status: 'parent' });
    expect(await post(commentId)).toBe(400);
    expect(postedMessages).toHaveLength(0);
  });
});
