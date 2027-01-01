import { projectDkkGames } from '@arqhive/content/project-dkk';
import { DKK_PATCH_RELEASE_PATH, dkkPatchVersion } from '@arqhive/shared';
import type { ApiEnv } from '../../platform/env.ts';
import { githubReadHeaders } from '../../platform/github.ts';
import { kstDay } from './kst.ts';
import { recordDownloadSnapshots } from './snapshots.ts';

const releaseUrl = `https://api.github.com${DKK_PATCH_RELEASE_PATH}`;
const requestTimeoutMs = 5000;
const rateLimitHeaders = ['x-ratelimit-remaining', 'x-ratelimit-reset', 'retry-after'];
const unsignedIntegerHeader = /^\d{1,12}$/u;

interface DkkReleaseAsset {
  readonly id: number;
  readonly name: string;
  readonly state: string;
  // biome-ignore lint/style/useNamingConvention: GitHub API 응답의 필드 이름
  readonly download_count: number;
}

interface DkkRelease {
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly assets: readonly DkkReleaseAsset[];
}

interface DkkDownloadRow {
  readonly title: string;
  readonly platform: string;
  readonly total: number;
  readonly today: number | null;
}

async function readDkkReleaseAssets(
  token: string | undefined,
): Promise<readonly DkkReleaseAsset[]> {
  const headers = githubReadHeaders(token);
  const response = await fetch(releaseUrl, {
    headers,
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  if (!response.ok) {
    const rateLimit = rateLimitHeaders.flatMap((name) => {
      const value = response.headers.get(name);
      return value !== null && unsignedIntegerHeader.test(value) ? [`${name}=${value}`] : [];
    });
    const context = [`authenticated=${headers.has('authorization')}`, ...rateLimit];
    throw new Error(`DKK release request failed (${response.status}): ${context.join(', ')}`);
  }
  const release = (await response.json()) as DkkRelease;
  if (release.draft || release.prerelease || !Array.isArray(release.assets)) {
    throw new Error('Expected a published Project DKK patch release');
  }
  return release.assets.filter((asset) => asset.state === 'uploaded');
}

async function collectDkkDownloads(
  { DATABASE_URL: databaseUrl, GITHUB_ISSUES_TOKEN: token }: ApiEnv,
  now: number,
): Promise<readonly DkkDownloadRow[]> {
  const assets = await readDkkReleaseAssets(token);
  const measured = projectDkkGames.flatMap(({ slug, name, platform, patchAssetPrefix }) => {
    if (patchAssetPrefix === undefined) {
      return [];
    }
    const patches = assets
      .filter((asset) => dkkPatchVersion(asset.name, patchAssetPrefix) !== undefined)
      .map(({ id, download_count: total }) => {
        if (!(Number.isSafeInteger(id) && Number.isSafeInteger(total)) || total < 0) {
          throw new Error('Invalid DKK release asset');
        }
        return { slug: `dkk:asset:${id}`, total };
      });
    return patches.length === 0
      ? []
      : [
          {
            slug: `dkk:game:${slug}`,
            title: name,
            platform,
            total: patches.reduce((sum, patch) => sum + patch.total, 0),
            patches,
          },
        ];
  });
  if (!databaseUrl || measured.length === 0) {
    return measured.map(({ title, platform, total }) => ({ title, platform, total, today: null }));
  }

  // 파일 교체로 GitHub 카운터가 초기화될 수 있어 버전명 대신 파일 ID로 비교한다.
  const snapshots = measured.flatMap(({ slug, total, patches }) => [{ slug, total }, ...patches]);
  const previous = await recordDownloadSnapshots(databaseUrl, kstDay(now), snapshots, [
    kstDay(now, 1),
  ]);
  const priorTotals = new Map(previous.map(({ slug, total }) => [slug, total]));
  return measured.map(({ slug, title, platform, total, patches }) => ({
    title,
    platform,
    total,
    today: priorTotals.has(slug)
      ? patches.reduce(
          (sum, patch) => sum + Math.max(0, patch.total - (priorTotals.get(patch.slug) ?? 0)),
          0,
        )
      : null,
  }));
}

export type { DkkDownloadRow };
export { collectDkkDownloads };
