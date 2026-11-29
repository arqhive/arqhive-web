import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { Metadata } from 'next';
import { ProjectDkkCatalog, withTitleScreen } from '@/pages/project-dkk';
import { pageMetadata } from '@/shared/lib';

// biome-ignore lint/security/noSecrets: 공개 페이지의 한국어 소개 문구다.
const description = '동키콩 시리즈의 한글 패치를 제작하는 프로젝트입니다.';

export const metadata: Metadata = pageMetadata({
  title: '프로젝트 DKK',
  description,
  path: '/project-dkk',
});

export default function ProjectDkkRoute() {
  const completedPatches = projectDkkGames.filter((game) => game.patchCompleted === true).length;

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h1 className="break-keep font-bold font-title text-4xl leading-tight sm:text-5xl">
          프로젝트 DKK
        </h1>
        <p className="break-keep text-ink-sub text-sm sm:text-base">{description}</p>
        <p className="break-keep text-ink-sub text-sm sm:text-base">
          {projectDkkGames.length}개 중 {completedPatches}개의 패치가 만들어졌습니다.
        </p>
      </header>
      <ProjectDkkCatalog games={projectDkkGames.map(withTitleScreen)} />
    </div>
  );
}
