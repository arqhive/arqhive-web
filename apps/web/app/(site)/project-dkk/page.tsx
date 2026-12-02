import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { Metadata } from 'next';
import {
  fetchDkkPatches,
  ProjectDkkCatalog,
  ProjectDkkWorkMethod,
  withTitleScreen,
} from '@/pages/project-dkk';
import { pageMetadata } from '@/shared/lib';

// biome-ignore lint/security/noSecrets: 공개 페이지의 한국어 소개 문구다.
const description = '동키콩 시리즈의 한글 패치를 제작하는 프로젝트입니다.';

export const metadata: Metadata = pageMetadata({
  title: '프로젝트 DKK | 동키콩 시리즈 한글 패치',
  description,
  path: '/project-dkk',
});

// GitHub 릴리스 데이터의 캐시(GITHUB_CACHE_SECONDS)와 같은 주기로 목록을 갱신한다.
export const revalidate = 600;

export default async function ProjectDkkRoute() {
  const patches = await fetchDkkPatches();
  const games = projectDkkGames.flatMap((game) => {
    const patchVersion = patches?.[game.slug]?.version;
    return patchVersion === undefined ? [] : [{ ...withTitleScreen(game), patchVersion }];
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h1 className="break-keep font-bold font-title text-4xl leading-tight sm:text-5xl">
          프로젝트 DKK
        </h1>
        <p className="break-keep text-ink-sub text-sm sm:text-base">{description}</p>
        {patches === null ? null : (
          <p className="break-keep text-ink-sub text-sm sm:text-base">
            {projectDkkGames.length}개 중 <strong className="font-bold">{games.length}개</strong>의
            패치가 만들어졌습니다.
          </p>
        )}
        <ProjectDkkWorkMethod />
        <p className="break-keep font-semibold text-[color:light-dark(#785100,#ffde59)] text-sm sm:text-base">
          이 이상 동키콩의 패치가 나올 필요 없도록 최고의 퀄리티로 제작합니다.
        </p>
        <p className="break-keep font-semibold text-sm text-stamp sm:text-base">
          DKK의 한글 패치를 사용하여 다른 창작물을 만들어 공개적으로 배포하지 말아주세요.
        </p>
      </header>
      {games.length > 0 ? (
        <ProjectDkkCatalog games={games} />
      ) : (
        <p className="text-ink-sub text-sm sm:text-base">
          {patches === null
            ? '패치 출시 정보를 불러오지 못했습니다.'
            : '아직 공개된 패치가 없습니다.'}
        </p>
      )}
    </div>
  );
}
