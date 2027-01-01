// biome-ignore-all lint/correctness/noNodejsModules: 서버에서 로컬 미리보기 파일의 존재 여부를 확인한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import { DKK_MEDIA_ORIGIN } from '@/shared/config';
import type { CatalogGame, GameScreenshot } from './catalog.ts';
import publishedScreenshots from './published-screenshots.json' with { type: 'json' };

const pngSizeOffset = { chunkType: 12, width: 16, height: 20, end: 24 };
const published: Readonly<Record<string, readonly GameScreenshot[] | undefined>> =
  publishedScreenshots;

function mediaUrl(slug: string, path: string): string {
  return `${DKK_MEDIA_ORIGIN}/${slug}/${path}`;
}

function gameMediaUrl(slug: string, path: string): string {
  const local = `dkk-screens/${slug}/${path}`;
  return existsSync(join(cwd(), 'public', local)) ? `/${local}` : mediaUrl(slug, path);
}

function withTitleScreen(game: ProjectDkkGame): CatalogGame {
  const path = `dkk-screens/${game.slug}/title.png`;
  if (existsSync(join(cwd(), 'public', path))) {
    return { ...game, titleScreen: `/${path}` };
  }
  const title = published[game.slug]?.[0];
  return title ? { ...game, titleScreen: mediaUrl(game.slug, title.src) } : game;
}

function readScreenshot(folder: string, name: string): GameScreenshot[] {
  const file = join(cwd(), 'public', folder, name);
  if (!existsSync(file)) {
    return [];
  }

  // PNG의 첫 IHDR 청크에 가로·세로 픽셀 수가 big-endian 정수로 들어 있다.
  const png = readFileSync(file);
  if (
    png.length < pngSizeOffset.end ||
    png.toString('ascii', pngSizeOffset.chunkType, pngSizeOffset.width) !== 'IHDR'
  ) {
    return [];
  }
  const width = png.readUInt32BE(pngSizeOffset.width);
  const height = png.readUInt32BE(pngSizeOffset.height);
  return width > 0 && height > 0
    ? [{ src: `/${folder}/${encodeURIComponent(name)}`, width, height }]
    : [];
}

function localScreenshots(slug: string): GameScreenshot[] {
  const folder = `dkk-screens/${slug}`;
  const title = readScreenshot(folder, 'title.png');
  const path = `${folder}/screenshots`;
  const directory = join(cwd(), 'public', path);
  if (!existsSync(directory)) {
    return title;
  }

  const screenshots = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.png'))
    .map((entry) => entry.name)
    .sort()
    .flatMap((name) => readScreenshot(path, name));

  return [...title, ...screenshots];
}

function gameScreenshots(slug: string): GameScreenshot[] {
  const local = localScreenshots(slug);
  return local.length > 0
    ? local
    : (published[slug] ?? []).map((image) => ({ ...image, src: mediaUrl(slug, image.src) }));
}

export { gameMediaUrl, gameScreenshots, withTitleScreen };
