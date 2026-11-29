import { projectDkkGames } from '@arqhive/content/project-dkk';
import { unstable_cache } from 'next/cache';
import { GITHUB_API, GITHUB_CACHE_SECONDS, githubHeaders } from '@/shared/api';

const releaseUrl = `${GITHUB_API}/repos/arqhive/donkey-kong-korean-translation/releases/tags/patches`;
const requestTimeoutMs = 5000;
const versionOrder = new Intl.Collator('en', { numeric: true });
const versionedZip = /^(v\d+(?:\.\d+)+[a-z]?)\.zip$/u;

interface PatchRelease {
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly assets: readonly { readonly name: string; readonly state: string }[];
}

function newestVersion(assetNames: readonly string[], prefix: string) {
  const versions = assetNames.flatMap((name) => {
    const version = name.startsWith(prefix)
      ? versionedZip.exec(name.slice(prefix.length))?.[1]
      : undefined;
    return version === undefined ? [] : [version];
  });
  return versions.sort(versionOrder.compare).at(-1);
}

async function readAssetNames(url: string): Promise<readonly string[]> {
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
  return release.assets.filter((asset) => asset.state === 'uploaded').map((asset) => asset.name);
}

const cachedAssetNames = unstable_cache(readAssetNames, ['dkk-patch-assets'], {
  revalidate: GITHUB_CACHE_SECONDS,
});

export async function fetchDkkPatchVersions(): Promise<Record<string, string | undefined> | null> {
  const assetNames = await cachedAssetNames(releaseUrl).catch(() => null);
  if (assetNames === null) {
    return null;
  }

  return Object.fromEntries(
    projectDkkGames.flatMap(({ slug, patchAssetPrefix }) => {
      const version =
        patchAssetPrefix === undefined ? undefined : newestVersion(assetNames, patchAssetPrefix);
      return version === undefined ? [] : [[slug, version]];
    }),
  );
}
