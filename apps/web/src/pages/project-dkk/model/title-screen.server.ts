// biome-ignore-all lint/correctness/noNodejsModules: 서버에서 로컬 미리보기 파일의 존재 여부를 확인한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import type { CatalogGame, GameScreenshot } from './catalog.ts';

const pngSizeOffset = { chunkType: 12, width: 16, height: 20, end: 24 };

/** 로컬 미리보기 폴더에 타이틀 이미지가 있는 작품에만 이미지 주소를 붙인다. */
function withTitleScreen(game: ProjectDkkGame): CatalogGame {
  const path = `dkk-screens/${game.slug}/title.png`;
  return existsSync(join(cwd(), 'public', path)) ? { ...game, titleScreen: `/${path}` } : game;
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

function gameScreenshots(slug: string): GameScreenshot[] {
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

export { gameScreenshots, withTitleScreen };
