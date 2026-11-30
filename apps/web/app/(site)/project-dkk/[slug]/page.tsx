import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  fetchDkkPatches,
  gameScreenshots,
  ProjectDkkGamePage,
  withTitleScreen,
} from '@/pages/project-dkk';
import { pageMetadata } from '@/shared/lib';

type Props = PageProps<'/project-dkk/[slug]'>;

async function getGame({ params }: Props) {
  const { slug } = await params;
  const game = projectDkkGames.find((item) => item.slug === slug);
  if (game === undefined) {
    notFound();
  }
  return game;
}

export const dynamicParams = false;
export const revalidate = 600;

export function generateStaticParams() {
  return projectDkkGames.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const game = await getGame(props);
  const released = game.patchAssetPrefix !== undefined;
  return {
    ...pageMetadata({
      title: released ? `${game.name} 한글 패치` : game.name,
      description: released
        ? `${game.name}(${game.platform}) 한글 패치를 내려받고 적용 대상, 번역 범위와 스크린샷을 확인하세요.`
        : `프로젝트 DKK에서 다루는 ${game.name}(${game.platform})입니다.`,
      path: `/project-dkk/${game.slug}`,
    }),
    ...(released ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function ProjectDkkGameRoute(props: Props) {
  const game = withTitleScreen(await getGame(props));
  const patches = game.patchAssetPrefix === undefined ? null : await fetchDkkPatches();
  return (
    <ProjectDkkGamePage
      game={game}
      screenshots={gameScreenshots(game.slug)}
      patch={patches?.[game.slug]}
    />
  );
}
