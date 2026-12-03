import { fetchChangelog } from '@/entities/patch';
import { GITHUB_API, GITHUB_CACHE_SECONDS, githubHeaders } from '@/shared/api';
import { DKK_PATCH_REPO } from './patch-releases.ts';

const repository = `${DKK_PATCH_REPO.owner}/${DKK_PATCH_REPO.name}`;
const branch = 'main';
const directory = 'changelog';
const markdownExtension = '.md';
const patchSuffix = /\.KRPatch\.$/u;
const requestTimeoutMs = 5000;
const dkkChangelogLinkBase = `https://github.com/${repository}/blob/${branch}/${directory}/`;

interface ChangelogEntry {
  readonly type: string;
  readonly name: string;
}

// ZIP 접두사의 마침표와 문서 파일명의 공백·앰퍼샌드를 무시해 게임을 식별한다.
function gameKey(name: string): string {
  return name.replace(/[^a-z0-9]/giu, '').toLowerCase();
}

export async function fetchDkkChangelog(patchAssetPrefix: string): Promise<string | null> {
  try {
    const response = await fetch(
      `${GITHUB_API}/repos/${repository}/contents/${directory}?ref=${branch}`,
      {
        headers: githubHeaders(),
        next: { revalidate: GITHUB_CACHE_SECONDS },
        signal: AbortSignal.timeout(requestTimeoutMs),
      },
    );
    if (!response.ok) {
      return null;
    }

    const entries = (await response.json()) as readonly ChangelogEntry[];
    const key = gameKey(patchAssetPrefix.replace(patchSuffix, ''));
    const entry = entries.find(
      ({ type, name }) =>
        type === 'file' &&
        name.endsWith(markdownExtension) &&
        gameKey(name.slice(0, -markdownExtension.length)) === key,
    );
    if (entry === undefined) {
      return null;
    }

    const markdown = await fetchChangelog(DKK_PATCH_REPO, `${directory}/${entry.name}`, branch);
    return markdown?.trim() || null;
  } catch {
    return null;
  }
}

export { dkkChangelogLinkBase };
