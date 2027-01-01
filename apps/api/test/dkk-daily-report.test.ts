import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectDkkDownloads } from '../src/modules/daily-report/dkk-downloads.ts';
import { runDailyReport, runDkkDailyReport } from '../src/modules/daily-report/run.ts';
import { recordDownloadSnapshots } from '../src/modules/daily-report/snapshots.ts';
import { notify } from '../src/modules/notifications/index.ts';
import type { ApiEnv } from '../src/platform/env.ts';

vi.mock('../src/modules/daily-report/downloads.ts', () => ({
  collectDownloads: vi.fn().mockResolvedValue([]),
}));
vi.mock('../src/modules/daily-report/snapshots.ts', () => ({
  recordDownloadSnapshots: vi.fn(),
}));
vi.mock('../src/modules/notifications/index.ts', () => ({ notify: vi.fn() }));

const now = Date.parse('2026-12-03T14:50:00Z');
const gameKey = 'dkk:game:donkey-kong-country-sfc';
const firstGame = { title: '슈퍼 동키콩', platform: 'SFC', total: 1053 };
const prefix = 'SFC-Super.Donkey.Kong.KRPatch.';
const env = {} as ApiEnv;
const databaseEnv = {
  ...env,
  // biome-ignore lint/style/useNamingConvention: Worker 환경변수 이름
  DATABASE_URL: 'test-db',
};
const authenticatedEnv = {
  ...env,
  // biome-ignore lint/style/useNamingConvention: Worker 환경변수 이름
  GITHUB_ISSUES_TOKEN: 'test-token',
};

function asset(
  id: number,
  suffix: string,
  downloads: number,
  options?: { namePrefix?: string; state?: string },
) {
  const { namePrefix = prefix, state = 'uploaded' } = options ?? {};
  // biome-ignore lint/style/useNamingConvention: GitHub API 응답의 필드 이름
  return { id, name: `${namePrefix}${suffix}`, state, download_count: downloads };
}

function mockRelease(extraAssets: readonly ReturnType<typeof asset>[] = []) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        draft: false,
        prerelease: false,
        assets: [
          asset(101, 'v1.0.zip', 1049),
          asset(103, 'v1.0.1.zip', 4),
          asset(104, 'v1.0.1.zip.sha256', 850),
          asset(105, 'v1.0.2.zip', 980, { state: 'open' }),
          ...extraAssets,
        ],
      }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('DKK 일일 정산', () => {
  it('공개 버전별 ZIP을 합산하고 파일 교체 시에도 오늘 증가분을 계산한다', async () => {
    mockRelease();
    vi.mocked(recordDownloadSnapshots).mockResolvedValueOnce([
      { slug: gameKey, total: 1310, day: '2026-12-02' },
      { slug: 'dkk:asset:101', total: 1046, day: '2026-12-02' },
    ]);

    await expect(collectDkkDownloads(databaseEnv, now)).resolves.toEqual([
      { ...firstGame, today: 7 },
    ]);
    expect(recordDownloadSnapshots).toHaveBeenCalledWith(
      'test-db',
      '2026-12-03',
      [
        { slug: gameKey, total: 1053 },
        { slug: 'dkk:asset:101', total: 1049 },
        { slug: 'dkk:asset:103', total: 4 },
      ],
      ['2026-12-02'],
    );
  });

  it('어제 스냅샷이 없는 게임은 오늘 증가분 없이 누적을 돌려준다', async () => {
    mockRelease();
    vi.mocked(recordDownloadSnapshots).mockResolvedValueOnce([]);
    await expect(collectDkkDownloads(databaseEnv, now)).resolves.toEqual([
      { ...firstGame, today: null },
    ]);
  });

  it('DKK 정산은 기존 GitHub 토큰으로 조회하고 비교 기록이 없으면 오늘 합계를 비워 둔다', async () => {
    mockRelease();
    await runDkkDailyReport(authenticatedEnv, now);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      'https://api.github.com/repos/arqhive/donkey-kong-korean-translation/releases/tags/patches',
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
    const request = vi.mocked(fetch).mock.calls[0]?.[1];
    expect(new Headers(request?.headers).get('authorization')).toBe('Bearer test-token');
    expect(notify).toHaveBeenCalledExactlyOnceWith(
      authenticatedEnv,
      expect.objectContaining({
        title: '프로젝트 DKK 다운로드 · 12/3(목)',
        description:
          '**오늘 전체 합계 —**\n\n**SFC · 오늘 합계 —**\n슈퍼 동키콩 · 오늘 — · 누적 1,053',
      }),
    );
  });
});

describe('정산 메시지', () => {
  it('오늘 다운로드를 기종별로 합산하고 집계 가능한 작품의 전체 합계를 표시한다', async () => {
    mockRelease([
      asset(201, 'v1.0.zip', 15, { namePrefix: 'GB-Super.Donkey.Kong.GB.KRPatch.' }),
      asset(202, 'v1.0.zip', 100, { namePrefix: 'GBA-Super.Donkey.Kong.KRPatch.' }),
      asset(203, 'v1.0.zip', 26, { namePrefix: 'GBA-Mario.vs.Donkey.Kong.KRPatch.' }),
      asset(204, 'v1.0.zip', 16, { namePrefix: 'GBA-Super.Donkey.Kong.2.KRPatch.' }),
    ]);
    const yesterday = '2026-12-02';
    vi.mocked(recordDownloadSnapshots).mockResolvedValueOnce([
      { slug: gameKey, total: 1046, day: yesterday },
      { slug: 'dkk:asset:101', total: 1046, day: yesterday },
      { slug: 'dkk:game:donkey-kong-country-gba', total: 93, day: yesterday },
      { slug: 'dkk:asset:202', total: 93, day: yesterday },
      { slug: 'dkk:game:mario-vs-donkey-kong', total: 26, day: yesterday },
      { slug: 'dkk:asset:203', total: 26, day: yesterday },
    ]);

    await runDkkDailyReport(databaseEnv, now);

    expect(notify).toHaveBeenCalledExactlyOnceWith(
      databaseEnv,
      expect.objectContaining({
        description: [
          '**오늘 전체 합계 14회 (일부 미집계)**',
          '',
          '**SFC · 오늘 합계 7회**',
          '슈퍼 동키콩 · 오늘 7 · 누적 1,053',
          '',
          '**GB · 오늘 합계 —**',
          '슈퍼 동키콩 GB · 오늘 — · 누적 15',
          '',
          '**GBA · 오늘 합계 7회 (일부 미집계)**',
          '슈퍼 동키콩 · 오늘 7 · 누적 100',
          '마리오 vs. 동키콩 · 오늘 0 · 누적 26',
          '슈퍼 동키콩 2 · 오늘 — · 누적 16',
        ].join('\n'),
      }),
    );
  });

  it('일반 정산에서는 DKK 릴리스를 조회하지 않는다', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await runDailyReport(env, now);
    expect(fetch).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledExactlyOnceWith(
      env,
      expect.objectContaining({ title: '일일 정산 · 12/3(목)' }),
    );
  });
});

describe('DKK GitHub 조회 실패', () => {
  it('403 응답은 한도 헤더만 알린다', async () => {
    const resetAt = '1796664420';
    const response = new Response('sensitive error body', {
      status: 403,
      headers: {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': resetAt,
        'retry-after': '60',
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    const details = [
      'authenticated=true',
      'x-ratelimit-remaining=0',
      `x-ratelimit-reset=${resetAt}`,
      'retry-after=60',
    ];
    await expect(runDkkDailyReport({ ...databaseEnv, ...authenticatedEnv }, now)).rejects.toThrow(
      new Error(`DKK release request failed (403): ${details.join(', ')}`),
    );
    expect(recordDownloadSnapshots).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });
});
