import { createDb, downloadSnapshots } from '@arqhive/db';
import { and, inArray, sql } from 'drizzle-orm';

/** 같은 날 다시 실행하면 누적값을 갱신하고 비교할 날짜의 기록을 읽는다. */
export async function recordDownloadSnapshots(
  databaseUrl: string,
  day: string,
  measured: readonly { slug: string; total: number }[],
  comparisonDays: readonly string[],
) {
  const db = createDb(databaseUrl);
  await db
    .insert(downloadSnapshots)
    .values(measured.map(({ slug, total }) => ({ slug, day, total })))
    .onConflictDoUpdate({
      target: [downloadSnapshots.slug, downloadSnapshots.day],
      set: { total: sql`excluded.total` },
    });
  return db
    .select()
    .from(downloadSnapshots)
    .where(
      and(
        inArray(downloadSnapshots.day, comparisonDays),
        inArray(
          downloadSnapshots.slug,
          measured.map((row) => row.slug),
        ),
      ),
    );
}
