// "/" 주소의 페이지. (site)처럼 괄호로 감싼 폴더는 "라우트 그룹"이라 주소에 나타나지 않는다.
// 공개 페이지끼리 레이아웃을 묶을 때 쓴다(나중에 (site)/layout.tsx에 헤더·푸터를 둔다).
//
// 화면의 실제 내용은 src/pages/home에 있다(사이트 소개).
import type { Metadata } from 'next';
import { HomePage } from '@/pages/home';
import { fetchDkkPatches } from '@/pages/project-dkk';

/** 홈은 제목·설명을 루트 레이아웃 기본값 그대로 쓰고, 대표 주소만 정한다 */
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomeRoute() {
  const dkkPatches = await fetchDkkPatches();
  const dkkReleasedCount =
    dkkPatches === null ? null : Object.values(dkkPatches).filter(Boolean).length;

  return <HomePage dkkReleasedCount={dkkReleasedCount} />;
}
