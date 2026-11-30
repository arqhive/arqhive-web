/**
 * 정기 작업 "다녀감" 신호(healthchecks.io). 작업이 끝나면 신호 주소를 부르고, 실패하면 주소 끝에 /fail을 붙여 부른다.
 * healthchecks는 정해진 시간 안에 신호가 안 오거나 /fail이 오면 운영자 디스코드로 알린다(모니터링 3겹 중 "Cron 감시").
 * 신호 주소(비밀값)가 없으면 아무것도 하지 않는다. 신호 실패는 작업 결과에 영향을 주지 않는다.
 */

const TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;
const HTTP_REQUEST_TIMEOUT = 408;
const HTTP_RATE_LIMIT = 429;
const HTTP_SERVER_ERROR = 500;

async function sendPing(url: string): Promise<number | 'timeout' | 'network' | undefined> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return response.ok ? undefined : response.status;
  } catch (error) {
    return error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)
      ? 'timeout'
      : 'network';
  }
}

export async function heartbeat(url: string | undefined, ok: boolean, job: string): Promise<void> {
  if (!url) {
    return;
  }
  const target = ok ? url : `${url}/fail`;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: 직전 전송이 실패했을 때만 다시 보낸다.
    const failure = await sendPing(target);
    if (failure === undefined) {
      return;
    }
    const transient =
      typeof failure !== 'number' ||
      failure === HTTP_REQUEST_TIMEOUT ||
      failure === HTTP_RATE_LIMIT ||
      failure >= HTTP_SERVER_ERROR;
    // biome-ignore lint/suspicious/noConsole: 신호 주소와 오류 원문을 빼고 실패 사유만 운영 로그에 남긴다.
    console.warn('healthchecks ping failed', { job, ok, attempt, failure });
    if (!transient || attempt === MAX_ATTEMPTS) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
  }
}
