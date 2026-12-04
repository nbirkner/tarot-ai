import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { NextRequest } from 'next/server';
import { POST as generateCard } from '../app/api/generate-card/route.ts';
import { POST as generateFollowUps } from '../app/api/generate-follow-ups/route.ts';
import { setReadingQuotaForTests } from './rate-limit.ts';
import { createMemoryQuota } from './rate-limit-shared.ts';
import { SETTLE_SCRIPT, setSpendRedisForTests } from './spend.ts';
import { setTogetherBudgetForTests } from './together-deadline.ts';

const originalFetch = globalThis.fetch;
const previousKey = process.env.TOGETHER_API_KEY;

function request(readingId: string, body: unknown) {
  return new NextRequest('http://localhost/api/paid', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.90',
      'x-reading-id': readingId,
    },
    body: JSON.stringify(body),
  });
}

/** A Together call that never answers unless it is aborted. */
function stalledTogether(): typeof fetch {
  return (_input, init) =>
    new Promise((_, reject) => {
      const signal = init?.signal;
      if (!signal) return;
      if (signal.aborted) reject(signal.reason);
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
}

/** Counts reservations and the settled amount of each, so a leak shows up as a mismatch. */
function recordingSpend() {
  const spend = { reserved: 0, settledTo: [] as number[] };
  setSpendRedisForTests(async (script, _keys, args) => {
    if (script === SETTLE_SCRIPT) {
      spend.settledTo.push(Number(args[1]));
      return 0;
    }
    spend.reserved += 1;
    return [1, 0];
  });
  return spend;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  setReadingQuotaForTests(null);
  setSpendRedisForTests(null);
  setTogetherBudgetForTests(null);
  if (previousKey === undefined) delete process.env.TOGETHER_API_KEY;
  else process.env.TOGETHER_API_KEY = previousKey;
});

describe('stalled Together calls', () => {
  // Without a deadline Vercel kills the function first and the reservation stays counted all day.
  it('card art gives up, answers 504 and settles every reservation to zero', { timeout: 5000 }, async () => {
    setReadingQuotaForTests(createMemoryQuota({ perIpPerHour: 10, perIpPerDay: 10, globalPerDay: 20 }));
    const spend = recordingSpend();
    setTogetherBudgetForTests(50);
    process.env.TOGETHER_API_KEY = 'test-key';
    globalThis.fetch = stalledTogether();

    const response = await generateCard(
      request('reading-stall-card', { cardName: 'The Fool', deckStyle: 'classic' }),
    );
    assert.equal(response.status, 504);
    assert.ok(spend.reserved > 0);
    assert.deepEqual(spend.settledTo, Array(spend.reserved).fill(0));
  });

  it('the photo path stops at the same deadline instead of chaining more calls', { timeout: 5000 }, async () => {
    setReadingQuotaForTests(createMemoryQuota({ perIpPerHour: 10, perIpPerDay: 10, globalPerDay: 20 }));
    const spend = recordingSpend();
    setTogetherBudgetForTests(50);
    process.env.TOGETHER_API_KEY = 'test-key';
    globalThis.fetch = stalledTogether();

    const started = Date.now();
    const response = await generateCard(
      request('reading-stall-photo', {
        cardName: 'The Fool',
        deckStyle: 'classic',
        userPhotoBase64: 'data:image/jpeg;base64,AAAA',
      }),
    );
    assert.equal(response.status, 504);
    assert.ok(Date.now() - started < 1000);
    assert.deepEqual(spend.settledTo, Array(spend.reserved).fill(0));
  });

  it('follow-up questions come back empty instead of spinning', { timeout: 5000 }, async () => {
    setReadingQuotaForTests(createMemoryQuota({ perIpPerHour: 10, perIpPerDay: 10, globalPerDay: 20 }));
    const spend = recordingSpend();
    setTogetherBudgetForTests(50);
    process.env.TOGETHER_API_KEY = 'test-key';
    globalThis.fetch = stalledTogether();

    const response = await generateFollowUps(request('reading-stall-follow-ups', { question: 'What now?' }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { questions: [] });
    assert.deepEqual(spend.settledTo, [0]);
  });
});
