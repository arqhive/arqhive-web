import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index.ts';
import { syncGuideIndex } from '../src/modules/agent/index.ts';
import { runDailyReport, runDkkDailyReport } from '../src/modules/daily-report/index.ts';
import { alertError, runNotificationCron } from '../src/modules/notifications/index.ts';
import type { ApiEnv } from '../src/platform/env.ts';
import { heartbeat } from '../src/platform/heartbeat.ts';

vi.mock('../src/app.ts', () => ({ app: { fetch: vi.fn() } }));
vi.mock('../src/modules/agent/index.ts', () => ({ syncGuideIndex: vi.fn() }));
vi.mock('../src/modules/daily-report/index.ts', () => ({
  runDailyReport: vi.fn(),
  runDkkDailyReport: vi.fn(),
}));
vi.mock('../src/modules/notifications/index.ts', () => ({
  alertError: vi.fn(),
  runNotificationCron: vi.fn(),
}));
vi.mock('../src/platform/heartbeat.ts', () => ({ heartbeat: vi.fn() }));

const env = {
  // biome-ignore lint/style/useNamingConvention: Worker 바인딩 이름
  HEALTHCHECK_DAILY_URL: 'https://example.com/daily',
  // biome-ignore lint/style/useNamingConvention: Worker 바인딩 이름
  HEALTHCHECK_HOURLY_URL: 'https://example.com/hourly',
} as ApiEnv;
const scheduledTime = Date.parse('2026-12-05T14:50:00Z');

async function invoke(cron: string): Promise<void> {
  const waitUntil = vi.fn<(task: Promise<unknown>) => void>();
  worker.scheduled({ cron, scheduledTime, noRetry: vi.fn() }, env, {
    waitUntil,
  } as unknown as ExecutionContext);
  await Promise.all(waitUntil.mock.calls.map(([task]) => task));
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('정기 작업 분리', () => {
  it.each([
    ['0 * * * *', runNotificationCron, env.HEALTHCHECK_HOURLY_URL, 'cron 알림 재전송'],
    ['50 14 * * *', runDailyReport, env.HEALTHCHECK_DAILY_URL, 'cron 일일 정산'],
    ['52 14 * * *', runDkkDailyReport, undefined, 'cron DKK 정산'],
    ['55 14 * * *', syncGuideIndex, undefined, 'cron 가이드 색인'],
  ] as const)('%s은 대응하는 작업만 실행한다', async (cron, job, checkUrl, label) => {
    await invoke(cron);

    for (const candidate of [
      runNotificationCron,
      runDailyReport,
      runDkkDailyReport,
      syncGuideIndex,
    ]) {
      expect(candidate).toHaveBeenCalledTimes(candidate === job ? 1 : 0);
    }
    if (job === runDailyReport || job === runDkkDailyReport) {
      expect(job).toHaveBeenCalledWith(env, scheduledTime);
    }
    expect(heartbeat).toHaveBeenCalledExactlyOnceWith(checkUrl, true, label);
    expect(alertError).not.toHaveBeenCalled();
  });

  it('가이드 조회 실패는 자체 오류로 알리고 일반 정산의 신호를 건드리지 않는다', async () => {
    const error = new Error('guide query failed');
    vi.mocked(syncGuideIndex).mockRejectedValueOnce(error);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await invoke('55 14 * * *');

    expect(alertError).toHaveBeenCalledExactlyOnceWith(env, 'cron 가이드 색인', error);
    expect(heartbeat).toHaveBeenCalledExactlyOnceWith(undefined, false, 'cron 가이드 색인');
    expect(runDailyReport).not.toHaveBeenCalled();
  });
});
