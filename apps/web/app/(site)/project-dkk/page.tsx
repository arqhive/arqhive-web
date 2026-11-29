import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { Metadata } from 'next';
import { ProjectDkkCatalog } from '@/pages/project-dkk';
import { pageMetadata } from '@/shared/lib';

export const metadata: Metadata = pageMetadata({
  title: '프로젝트 DKK',
  description: '동키콩 시리즈의 작품을 출시순, 기종별, 시리즈별로 찾아봅니다.',
  path: '/project-dkk',
});

export default function ProjectDkkRoute() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="space-y-2 border-stamp border-t-4 pt-4 sm:pt-6">
        <h1 className="break-keep font-bold font-title text-4xl leading-tight sm:text-5xl">
          프로젝트 DKK
        </h1>
        <p className="break-keep text-ink-sub text-sm sm:text-base">동키콩 시리즈 출시 기록</p>
      </header>
      <ProjectDkkCatalog games={projectDkkGames} />
    </div>
  );
}
