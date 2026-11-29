import { projectDkkGames } from '@arqhive/content/project-dkk';
import { COMMENT_NICKNAME_PATTERN } from '@arqhive/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import type { ApiEnv } from '../../platform/env.ts';
import { sign, verify } from '../../platform/signing.ts';
import { verifyTurnstile } from '../../platform/turnstile.ts';
import { dkkCommentNotice, notify } from '../notifications/index.ts';
import { insertComment, listComments } from './store.ts';

const gamesBySlug = new Map(projectDkkGames.map((game) => [game.slug, game] as const));
const commentId = /^\d{13}-[0-9a-f-]{36}$/u;
const validNickname = new RegExp(`^${COMMENT_NICKNAME_PATTERN}$`, 'u');
const bodyTextLimit = 1000;
const requestBytes = 16_384;
const ownerKeyMinLength = 32;
const ownerKeyMaxLength = 128;
const secondsToMs = 1000;
const codes = {
  invalid: 400,
  notFound: 404,
  bot: 403,
  owner: 403,
  unavailable: 503,
  rate: 429,
  created: 201,
} as const;

function formText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

async function operatorAuthorized(secret: string | undefined, authorization: string) {
  const prefix = 'Bearer ';
  const key = authorization.slice(prefix.length);
  if (
    !(
      secret &&
      secret.length >= ownerKeyMinLength &&
      authorization.startsWith(prefix) &&
      key.length >= ownerKeyMinLength &&
      key.length <= ownerKeyMaxLength
    )
  ) {
    return false;
  }
  const challenge = 'dkk-comments:operator';
  return verify(secret, challenge, await sign(key, challenge));
}

// biome-ignore lint/style/useNamingConvention: Hono가 정한 환경 타입 키다.
export const dkkCommentsRoute = new Hono<{ Bindings: ApiEnv }>()
  .use(
    '*',
    cors({
      origin: (origin, c) => (c.env.ALLOWED_ORIGINS.split(',').includes(origin) ? origin : null),
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
      exposeHeaders: ['Retry-After'],
    }),
  )
  .get('/:slug', async (c) => {
    const slug = c.req.param('slug');
    const db = c.env.DKK_COMMENTS;
    const parent = c.req.query('parent') ?? null;
    const before = c.req.query('before') ?? null;
    if (!gamesBySlug.has(slug)) {
      return c.json({ ok: false, code: 'notFound' } as const, codes.notFound);
    }
    if (
      (parent !== null && !commentId.test(parent)) ||
      (before !== null && !commentId.test(before))
    ) {
      return c.json({ ok: false, code: 'invalid' } as const, codes.invalid);
    }
    if (!db) {
      return c.json({ ok: false, code: 'unavailable' } as const, codes.unavailable);
    }
    c.header('Cache-Control', 'no-store');
    return c.json({ ok: true, ...(await listComments(db, slug, parent, before)) } as const);
  })
  .post('/:slug', bodyLimit({ maxSize: requestBytes }), async (c) => {
    const slug = c.req.param('slug');
    const game = gamesBySlug.get(slug);
    if (!game) {
      return c.json({ ok: false, code: 'notFound' } as const, codes.notFound);
    }
    const {
      DKK_COMMENTS: db,
      DKK_COMMENT_IP_KEY: ipSecret,
      TURNSTILE_SECRET_KEY: turnstileSecret,
    } = c.env;
    const ip = c.req.header('cf-connecting-ip');
    if (!(db && ipSecret && ip && turnstileSecret)) {
      return c.json({ ok: false, code: 'unavailable' } as const, codes.unavailable);
    }

    const form = await c.req.raw.formData().catch(() => null);
    if (!form) {
      return c.json({ ok: false, code: 'invalid' } as const, codes.invalid);
    }
    const nickname = formText(form, 'nickname').normalize('NFC');
    const body = formText(form, 'body').trim();
    const parentId = formText(form, 'parent').trim() || null;
    if (
      !(validNickname.test(nickname) && body) ||
      body.length > bodyTextLimit ||
      (parentId !== null && !commentId.test(parentId))
    ) {
      return c.json({ ok: false, code: 'invalid' } as const, codes.invalid);
    }

    const check = await verifyTurnstile(
      turnstileSecret,
      formText(form, 'cf-turnstile-response').trim(),
      ip,
    );
    if (!check.ok) {
      return c.json({ ok: false, code: 'bot' } as const, codes.bot);
    }
    const authorization = c.req.header('authorization');
    const operator = authorization !== undefined;
    if (operator && !(await operatorAuthorized(c.env.DKK_COMMENT_OWNER_KEY, authorization))) {
      return c.json({ ok: false, code: 'owner' } as const, codes.owner);
    }

    const ipKey = operator ? null : await sign(ipSecret, ip);
    const now = Date.now();
    const result = await insertComment(db, { slug, parentId, nickname, body, ipKey }, now);
    if (result.status === 'rate') {
      c.header('Retry-After', String(Math.ceil((result.until - now) / secondsToMs)));
      return c.json({ ok: false, code: 'rate', retryAt: result.until } as const, codes.rate);
    }
    if (result.status === 'parent') {
      return c.json({ ok: false, code: 'invalid' } as const, codes.invalid);
    }
    c.executionCtx.waitUntil(
      notify(c.env, dkkCommentNotice(game, result.comment, parentId !== null)),
    );
    return c.json({ ok: true, comment: result.comment } as const, codes.created);
  });
