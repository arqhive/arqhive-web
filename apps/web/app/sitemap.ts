import { patches } from '@arqhive/content';
import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { MetadataRoute } from 'next';
import { SITE } from '@/shared/config';

/**
 * /sitemap.xml: 검색엔진에 알려 줄 페이지 목록. Next.js가 이 파일을 읽어 빌드할 때 XML로 만든다.
 * 패치 페이지는 마지막 릴리즈 날짜를 lastModified로 적어, 검색엔진이 바뀐 페이지부터 다시 읽게 한다.
 * 서치 콘솔·네이버 서치어드바이저에 이 주소를 등록한다.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/korean-translation', '/project-dkk', '/guide', '/report'].map((path) => ({
    url: `${SITE.url}${path}`,
  }));
  const patchPages = patches.map((patch) => ({
    url: `${SITE.url}/korean-translation/${patch.slug}`,
    lastModified: patch.latestReleaseDate,
  }));
  // 공개 릴리스를 등록하면서 기록한 ZIP 접두사를 사용해 GitHub 응답과 관계없이 URL을 유지한다.
  const dkkPages = projectDkkGames
    .filter((game) => game.patchAssetPrefix !== undefined)
    .map(({ slug }) => ({ url: `${SITE.url}/project-dkk/${slug}` }));
  return [...pages, ...patchPages, ...dkkPages];
}
