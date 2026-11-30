import type { Db } from '@arqhive/db';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadGuideHashes } from '../src/modules/agent/store.ts';

function fakeDb(read: () => Promise<unknown>): Db {
  return { select: () => ({ from: read }) } as unknown as Db;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('loadGuideHashes', () => {
  it('Neon에서 503이 오면 읽기만 한 번 재시도한다', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const cause = new Error('Server error (HTTP status 503): confidential response body');
    const read = vi
      .fn()
      .mockRejectedValueOnce(new Error('Failed query', { cause }))
      .mockResolvedValueOnce([{ id: 'guide', hash: 'hash' }]);

    const result = loadGuideHashes(fakeDb(read));
    await vi.runAllTimersAsync();

    expect(await result).toEqual(new Map([['guide', 'hash']]));
    expect(read).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith(
      'guide index: hash query failed',
      expect.objectContaining({ attempt: 1, httpStatus: '503' }),
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain('confidential response body');
  });

  it('스키마 오류는 SQLSTATE만 기록하고 그대로 보고한다', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const cause = Object.assign(new Error('missing relation'), { code: '42P01' });
    const error = new Error('Failed query', { cause });
    const read = vi.fn().mockRejectedValue(error);

    await expect(loadGuideHashes(fakeDb(read))).rejects.toBe(error);

    expect(read).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'guide index: hash query failed',
      expect.objectContaining({ attempt: 1, sqlState: '42P01' }),
    );
  });
});
