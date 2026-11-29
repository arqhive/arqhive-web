import { projectDkkGames } from '@arqhive/content/project-dkk';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  fetchDkkPatchVersions,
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
  return pageMetadata({
    title: `${game.name} (${game.platform})`,
    description: `프로젝트 DKK에서 다루는 ${game.name} ${game.platform}판입니다.`,
    path: `/project-dkk/${game.slug}`,
  });
}

export default async function ProjectDkkGameRoute(props: Props) {
  const game = withTitleScreen(await getGame(props));
  const patchVersions = game.patchAssetPrefix === undefined ? null : await fetchDkkPatchVersions();
  return (
    <ProjectDkkGamePage
      game={game}
      screenshots={gameScreenshots(game.slug)}
      patchVersion={patchVersions?.[game.slug]}
    />
  );
}
