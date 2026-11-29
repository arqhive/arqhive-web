const ITEMS = {
  home: { label: '홈', href: '/' },
  patches: { label: '한글 패치', href: '/korean-translation' },
  project: { label: '프로젝트 DKK', href: '/project-dkk' },
  guide: { label: '가이드', href: '/guide' },
  report: { label: '제보', href: '/report' },
} as const;

/**
 * 지금 주소가 이 메뉴에 속하는지. 홈("/")은 정확히 같을 때만, 나머지는 그 아래 주소도 포함한다
 * (예: 나중의 /korean-translation/star-fox-zero도 "한글 패치" 메뉴).
 */
export function isCurrent(pathname: string | null, href: string): boolean {
  // usePathname()은 주소를 알 수 없는 드문 경우 null을 돌려준다. 그때는 어느 메뉴도 칠하지 않는다.
  if (pathname === null) {
    return false;
  }
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export const HEADER_NAV = [ITEMS.home, ITEMS.patches, ITEMS.project, ITEMS.guide, ITEMS.report];
export const BOTTOM_NAV = [ITEMS.home, ITEMS.project, ITEMS.patches, ITEMS.guide, ITEMS.report];
