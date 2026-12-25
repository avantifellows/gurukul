import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('cookies-next', () => ({ getCookie: (key: string) => `${key}.jwt`, setCookie: vi.fn() }));

import { verifyToken } from './validation';

const reply = (status: number, body: unknown = {}) => ({
    ok: status < 400,
    status,
    statusText: String(status),
    json: async () => body,
});

async function verifyWith(...replies: Array<ReturnType<typeof reply> | Error>) {
    const fetchMock = vi.fn();
    replies.forEach(r => (r instanceof Error ? fetchMock.mockRejectedValueOnce(r) : fetchMock.mockResolvedValueOnce(r)));
    vi.stubGlobal('fetch', fetchMock);
    const result = verifyToken();
    await vi.runAllTimersAsync();
    return { result: await result, calls: fetchMock.mock.calls.length };
}

describe('verifyToken', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('keeps the student signed in through a slow or failing server', async () => {
        const { result, calls } = await verifyWith(new Error('timeout'), reply(503), reply(200, { id: '42' }));
        expect(result).toEqual({ isValid: true, data: { id: '42' } });
        expect(calls).toBe(3);
    });

    it('does not retry a rejected token', async () => {
        const { result, calls } = await verifyWith(reply(401, { detail: 'Invalid token' }));
        expect(result.isValid).toBe(false);
        expect(calls).toBe(1);
    });

    it('gives up after three tries', async () => {
        const { result, calls } = await verifyWith(reply(503), reply(503), reply(503));
        expect(result.isValid).toBe(false);
        expect(calls).toBe(3);
    });
});
