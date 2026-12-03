import { GITHUB_API, GITHUB_CACHE_SECONDS, githubHeaders } from '@/shared/api';

/**
 * 저장소의 업데이트 문서 원문(기본 CHANGELOG.md). 서버에서만 부르고 결과는 10분 캐시한다.
 * 파일이 없거나 실패하면 null — 화면은 "업데이트 내역 보기" 단추만 숨긴다.
 */
export async function fetchChangelog(
  repo: { readonly owner: string; readonly name: string },
  path = 'CHANGELOG.md',
  ref?: string,
): Promise<string | null> {
  try {
    const file = path.split('/').map(encodeURIComponent).join('/');
    const url = new URL(`${GITHUB_API}/repos/${repo.owner}/${repo.name}/contents/${file}`);
    if (ref !== undefined) {
      url.searchParams.set('ref', ref);
    }
    const response = await fetch(url, {
      headers: githubHeaders('application/vnd.github.raw'),
      next: { revalidate: GITHUB_CACHE_SECONDS },
    });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}
