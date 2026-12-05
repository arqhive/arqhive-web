import { expect, it, vi } from 'vitest';
import { collectDownloads } from '../src/modules/daily-report/downloads.ts';
import type { ApiEnv } from '../src/platform/env.ts';
import { fetchDownloadReleases } from '../src/platform/github.ts';

vi.mock('../src/modules/reports/index.ts', () => ({
  // biome-ignore lint/style/useNamingConvention: 실제 모듈의 공개 이름과 일치
  RELEASED_REPOS: new Map([
    ['two-thrones', { owner: 'arqhive', name: 'prince', title: '두 개의 왕좌', countCode: 'GT2E' }],
    ['rival-swords', { owner: 'arqhive', name: 'prince', title: '라이벌 소드', countCode: 'RPPE' }],
  ]),
}));
vi.mock('../src/platform/github.ts', () => ({ fetchDownloadReleases: vi.fn() }));

it('같은 저장소는 한 번 읽고 패치별 파일 코드로 다운로드를 합산한다', async () => {
  vi.mocked(fetchDownloadReleases).mockResolvedValueOnce([
    {
      assets: [
        // biome-ignore lint/style/useNamingConvention: GitHub API 응답 필드
        { name: 'GT2E_KPatch_v1.0.zip', download_count: 3 },
        // biome-ignore lint/style/useNamingConvention: GitHub API 응답 필드
        { name: 'RPPE_KPatch_v1.0.zip', download_count: 8 },
      ],
    },
  ]);

  await expect(collectDownloads({} as ApiEnv, Date.parse('2026-12-05T14:50:00Z'))).resolves.toEqual(
    [
      { slug: 'two-thrones', title: '두 개의 왕좌', total: 3, today: null, week: null },
      { slug: 'rival-swords', title: '라이벌 소드', total: 8, today: null, week: null },
    ],
  );
  expect(fetchDownloadReleases).toHaveBeenCalledTimes(1);
});
