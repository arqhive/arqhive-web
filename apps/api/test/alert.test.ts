import { afterEach, describe, expect, it, vi } from 'vitest';
import { alertError } from '../src/modules/notifications/index.ts';
import type { ApiEnv } from '../src/platform/env.ts';
import { heartbeat } from '../src/platform/heartbeat.ts';

/** 시험용 가짜 KV: get·put·delete만 Map으로 흉내 낸다 */
function fakeKv(): KVNamespace {
  const store = new Map<string, string>();
  return {
    get: (key: string) => Promise.resolve(store.get(key) ?? null),
    put: (key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    },
    delete: (key: string) => {
      store.delete(key);
      return Promise.resolve();
    },
  } as unknown as KVNamespace;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('alertError', () => {
  it('같은 곳·같은 오류는 한 번만 보내고, 다른 오류는 따로 보낸다', async () => {
    const sent: string[] = [];
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
      sent.push(String(init.body));
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    const env = {
      // biome-ignore lint/style/useNamingConvention: Workers 바인딩·비밀값 이름
      RATE_LIMIT: fakeKv(),
      // biome-ignore lint/style/useNamingConvention: Workers 비밀값 이름
      DISCORD_WEBHOOK_URL: 'https://discord.test/hook',
    } as unknown as ApiEnv;
    await alertError(env, 'POST /api/reports', new Error('GitHub 503'));
    await alertError(env, 'POST /api/reports', new Error('GitHub 503'));
    await alertError(env, 'cron 일일 정산', new Error('Neon 시간 초과'));
    expect(sent).toHaveLength(2);
    expect(sent[0]).toContain('GitHub 503');
  });
});

describe('heartbeat', () => {
  it('성공은 주소 그대로, 실패는 /fail을 붙여 부른다. 주소가 없으면 부르지 않는다', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', (url: string) => {
      urls.push(url);
      return Promise.resolve(new Response('OK'));
    });
    await heartbeat('https://hc.test/abc', true, '재전송');
    await heartbeat('https://hc.test/abc', false, '정산');
    await heartbeat(undefined, true, '재전송');
    expect(urls).toStrictEqual(['https://hc.test/abc', 'https://hc.test/abc/fail']);
  });

  it('타임아웃과 서버 오류 뒤에는 같은 신호만 다시 보낸다', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('https://hc.test/private', 'TimeoutError'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response('OK'));
    vi.stubGlobal('fetch', fetchMock);

    const pending = heartbeat('https://hc.test/private', false, '정산');
    await vi.runAllTimersAsync();
    await pending;

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://hc.test/private/fail',
      'https://hc.test/private/fail',
      'https://hc.test/private/fail',
    ]);
    expect(warn.mock.calls.map(([, detail]) => detail.failure)).toEqual(['timeout', 503]);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('https://');
  });

  it('설정 오류를 나타내는 404는 상태만 기록하고 다시 보내지 않는다', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    await heartbeat('https://hc.test/private', true, '재전송');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('healthchecks ping failed', {
      job: '재전송',
      ok: true,
      attempt: 1,
      failure: 404,
    });
  });
});
