import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib';

export const metadata: Metadata = pageMetadata({
  title: '프로젝트 DKK',
  description: '프로젝트 DKK 소개를 준비 중입니다.',
  path: '/project-dkk',
});

export default function ProjectDkkRoute() {
  return (
    <div className="max-w-[42rem] space-y-3 py-10">
      <h1 className="font-bold font-title text-3xl">프로젝트 DKK</h1>
      <p className="break-keep text-ink-sub">소개를 준비 중입니다.</p>
    </div>
  );
}
