// biome-ignore-all lint/correctness/noNodejsModules: 서버에서 로컬 미리보기 파일의 존재 여부를 확인한다.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import type { ProjectDkkGame } from '@arqhive/content/project-dkk';
import type { CatalogGame } from './catalog.ts';

/** 로컬 미리보기 폴더에 타이틀 이미지가 있는 작품에만 이미지 주소를 붙인다. */
export function withTitleScreen(game: ProjectDkkGame): CatalogGame {
  const path = `dkk-screens/${game.slug}/title.png`;
  return existsSync(join(cwd(), 'public', path)) ? { ...game, titleScreen: `/${path}` } : game;
}

export function gameScreenshots(slug: string): string[] {
  const path = `dkk-screens/${slug}/screenshots`;
  const directory = join(cwd(), 'public', path);
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.png'))
    .map((entry) => entry.name)
    .sort()
    .map((name) => `/${path}/${encodeURIComponent(name)}`);
}
