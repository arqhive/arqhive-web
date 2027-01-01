import { projectDkkGames } from '@arqhive/content/project-dkk';
import { DKK_PATCH_RELEASE_PATH, dkkPatchVersion, type ReleaseAsset } from '@arqhive/shared';
import { unstable_cache } from 'next/cache';
import { connection } from 'next/server';
import { GITHUB_API, GITHUB_CACHE_SECONDS, githubHeaders } from '@/shared/api';

const releaseUrl = `${GITHUB_API}${DKK_PATCH_RELEASE_PATH}`;
const requestTimeoutMs = 5000;
const versionOrder = new Intl.Collator('en', { numeric: true });

interface PatchReleaseAsset extends Pick<ReleaseAsset, 'name' | 'browser_download_url'> {
  readonly state: string;
  // biome-ignore lint/style/useNamingConvention: GitHub API 응답의 필드 이름을 그대로 쓴다.
  readonly created_at?: string;
}

interface PatchRelease {
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly assets: readonly PatchReleaseAsset[];
}

interface DkkPatch {
  readonly version: string;
  readonly downloadUrl: string;
  readonly releasedAt: string | undefined;
}

function newestPatch(assets: readonly PatchReleaseAsset[], prefix: string): DkkPatch | undefined {
  const patches = assets.flatMap(({ name, browser_download_url: downloadUrl, created_at }) => {
    const version = dkkPatchVersion(name, prefix);
    return version === undefined ? [] : [{ version, downloadUrl, releasedAt: created_at }];
  });
  return patches.sort((a, b) => versionOrder.compare(a.version, b.version)).at(-1);
}

async function readReleaseAssets(url: string): Promise<readonly PatchReleaseAsset[]> {
  const response = await fetch(url, {
    headers: githubHeaders(),
    cache: 'no-store',
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  if (!response.ok) {
    throw new Error(`GitHub release request failed (${response.status})`);
  }

  const release = (await response.json()) as PatchRelease;
  if (release.draft || release.prerelease || !Array.isArray(release.assets)) {
    throw new Error('Expected a published Project DKK patch release');
  }
  return release.assets.filter((asset) => asset.state === 'uploaded');
}

const cachedReleaseAssets = unstable_cache(readReleaseAssets, ['dkk-patch-release-assets'], {
  revalidate: GITHUB_CACHE_SECONDS,
});

export async function fetchDkkPatches(): Promise<Record<string, DkkPatch | undefined> | null> {
  // 목록과 상세를 요청 시 렌더링하고 공통 GitHub 릴리스 데이터만 캐시한다.
  await connection();
  const assets = await cachedReleaseAssets(releaseUrl).catch(() => null);
  if (assets === null) {
    return null;
  }

  return Object.fromEntries(
    projectDkkGames.flatMap(({ slug, patchAssetPrefix }) => {
      const patch =
        patchAssetPrefix === undefined ? undefined : newestPatch(assets, patchAssetPrefix);
      return patch === undefined ? [] : [[slug, patch]];
    }),
  );
}

export type { DkkPatch };
