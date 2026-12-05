import { app } from './app.ts';
import { syncGuideIndex } from './modules/agent/index.ts';
import { runDailyReport, runDkkDailyReport } from './modules/daily-report/index.ts';
import { alertError, runNotificationCron } from './modules/notifications/index.ts';
import type { ApiEnv } from './platform/env.ts';
import { heartbeat } from './platform/heartbeat.ts';

/** wrangler.jsonc와 같은 UTC 일정. 외부 요청 한도를 공유하지 않도록 각각 실행한다. */
const HOURLY_NOTIFICATION_CRON = '0 * * * *';
const DAILY_REPORT_CRON = '50 14 * * *';
const DKK_REPORT_CRON = '52 14 * * *';
const GUIDE_INDEX_CRON = '55 14 * * *';

/**
 * 정기 작업 하나 실행: 끝나면 healthchecks에 "다녀감" 신호, 실패하면 /fail 신호 + 디스코드 오류 알림.
 * (신호가 아예 안 오면 healthchecks가 알린다 — Worker가 통째로 멈춘 경우까지 잡는다.)
 */
async function runJob(
  env: ApiEnv,
  where: string,
  heartbeatUrl: string | undefined,
  job: () => Promise<unknown>,
): Promise<void> {
  try {
    await job();
    await heartbeat(heartbeatUrl, true, where);
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: 정기 작업 실패를 운영 로그로 남긴다
    console.error(where, error);
    await Promise.all([heartbeat(heartbeatUrl, false, where), alertError(env, where, error)]);
  }
}

function runScheduledJob(controller: ScheduledController, env: ApiEnv): Promise<void> {
  switch (controller.cron) {
    case HOURLY_NOTIFICATION_CRON:
      return runJob(env, 'cron 알림 재전송', env.HEALTHCHECK_HOURLY_URL, () =>
        runNotificationCron(env),
      );
    case DAILY_REPORT_CRON:
      return runJob(env, 'cron 일일 정산', env.HEALTHCHECK_DAILY_URL, () =>
        runDailyReport(env, controller.scheduledTime),
      );
    case DKK_REPORT_CRON:
      return runJob(env, 'cron DKK 정산', undefined, () =>
        runDkkDailyReport(env, controller.scheduledTime),
      );
    case GUIDE_INDEX_CRON:
      return runJob(env, 'cron 가이드 색인', undefined, () => syncGuideIndex(env));
    default:
      return Promise.resolve();
  }
}

/**
 * Workers 진입점. Cloudflare는 이 파일의 기본 내보내기에서 이벤트별 처리 함수를 찾는다.
 *
 * - `fetch`: HTTP 요청이 들어올 때
 * - `scheduled`: Cron 시각이 됐을 때(wrangler.jsonc의 triggers). 매시 정각은 못 보낸 운영자 알림 재전송,
 *   한국 시간 23시 50분은 일반 정산, 23시 52분은 DKK 정산, 23시 55분은 가이드 색인
 * - `queue`: 큐에 메시지가 쌓였을 때 (아직 안 씀)
 *
 * 한 Worker가 세 가지를 모두 맡고, 각각 해당 모듈로 나눠 보내기만 한다.
 * `satisfies ExportedHandler<Env>`는 모양이 Workers 규격에 맞는지 검사한다(오타나 잘못된 인자를 잡아 준다).
 */
export default {
  fetch: app.fetch,
  // waitUntil: 응답(여기서는 없음)과 상관없이 이 작업이 끝날 때까지 Worker를 살려 둔다
  scheduled: (controller, env, ctx) => {
    ctx.waitUntil(runScheduledJob(controller, env as ApiEnv));
  },
} satisfies ExportedHandler<Env>;
