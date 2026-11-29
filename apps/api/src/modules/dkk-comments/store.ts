const pageSize = 20;
const hourMs = 3_600_000;

interface CommentRow {
  readonly id: string;
  readonly nickname: string;
  readonly body: string;
  readonly operator: number;
  readonly createdAt: number;
  readonly replyCount: number;
}

interface NewComment {
  readonly slug: string;
  readonly parentId: string | null;
  readonly nickname: string;
  readonly body: string;
  /** 운영자는 IP 쿨다운을 만들지 않는다. */
  readonly ipKey: string | null;
}

function publicComment(row: CommentRow) {
  return { ...row, operator: row.operator === 1 };
}

export async function listComments(
  db: D1Database,
  slug: string,
  parentId: string | null,
  before: string | null,
) {
  const { results } = await db
    .prepare(`
      SELECT c.id, c.nickname, c.body, c.operator, c.created_at AS createdAt,
        CASE WHEN c.parent_id IS NULL THEN (
          SELECT COUNT(*) FROM dkk_comments r WHERE r.game_slug = c.game_slug AND r.parent_id = c.id
        ) ELSE 0 END AS replyCount
      FROM dkk_comments c
      WHERE c.game_slug = ? AND c.parent_id IS ? AND c.id < COALESCE(?, '~')
      ORDER BY c.id DESC LIMIT ?
    `)
    .bind(slug, parentId, before, pageSize + 1)
    .all<CommentRow>();
  const comments = results.slice(0, pageSize).map(publicComment);
  return { comments, next: results.length > pageSize ? (comments.at(-1)?.id ?? null) : null };
}

export async function insertComment(db: D1Database, input: NewComment, now: number) {
  const { slug, parentId, nickname, body, ipKey } = input;
  const id = `${now}-${crypto.randomUUID()}`;
  const insert = db
    .prepare(`
      INSERT INTO dkk_comments (id, game_slug, parent_id, nickname, body, operator, created_at)
      SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
      WHERE (?3 IS NULL OR EXISTS (
        SELECT 1 FROM dkk_comments WHERE id = ?3 AND game_slug = ?2 AND parent_id IS NULL
      )) AND NOT EXISTS (
        SELECT 1 FROM dkk_comment_cooldowns WHERE ip_key = ?8 AND next_allowed_at > ?7
      )
      RETURNING id, nickname, body, operator, created_at AS createdAt, 0 AS replyCount
    `)
    .bind(id, slug, parentId, nickname, body, Number(ipKey === null), now, ipKey);

  if (ipKey === null) {
    const row = await insert.first<CommentRow>();
    return row === null
      ? { status: 'parent' as const }
      : { status: 'created' as const, comment: publicComment(row) };
  }

  // 첫 문장의 INSERT가 성공했을 때만 같은 트랜잭션에서 다음 작성 시각을 갱신한다.
  const [created] = await db.batch<CommentRow>([
    insert,
    db
      .prepare(`
      INSERT INTO dkk_comment_cooldowns (ip_key, next_allowed_at)
      SELECT ?, ? FROM dkk_comments WHERE id = ?
      ON CONFLICT (ip_key) DO UPDATE SET next_allowed_at = excluded.next_allowed_at
    `)
      .bind(ipKey, now + hourMs, id),
    db
      .prepare(`
      DELETE FROM dkk_comment_cooldowns WHERE ip_key IN (
        SELECT ip_key FROM dkk_comment_cooldowns WHERE next_allowed_at <= ? LIMIT 100
      )
    `)
      .bind(now),
  ]);
  const row = created?.results[0];
  if (row) {
    return { status: 'created' as const, comment: publicComment(row) };
  }
  const until = await db
    .prepare(
      'SELECT next_allowed_at FROM dkk_comment_cooldowns WHERE ip_key = ? AND next_allowed_at > ?',
    )
    .bind(ipKey, now)
    .first<number>('next_allowed_at');
  return until === null ? { status: 'parent' as const } : { status: 'rate' as const, until };
}
