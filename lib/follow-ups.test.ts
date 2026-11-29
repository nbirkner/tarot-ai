import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { FOLLOW_UPS_UNAVAILABLE_MESSAGE, readFollowUps } from './follow-ups.ts';
import { RATE_LIMIT_MESSAGE } from './rate-limit-shared.ts';

describe('readFollowUps', () => {
  it('returns the questions when there are some', () => {
    assert.deepEqual(readFollowUps(true, { questions: ['What is at stake?', ''] }), {
      questions: ['What is at stake?'],
      message: null,
    });
  });

  it('passes on the limit message from a 429', () => {
    const result = readFollowUps(false, { error: 'rate_limited', message: RATE_LIMIT_MESSAGE });
    assert.deepEqual(result, { questions: [], message: RATE_LIMIT_MESSAGE });
  });

  // the route hides model failures behind a 200 with an empty list
  it('treats an empty 200 as a failure', () => {
    assert.equal(readFollowUps(true, { questions: [] }).message, FOLLOW_UPS_UNAVAILABLE_MESSAGE);
  });

  it('falls back when the body is not JSON or has no message', () => {
    assert.equal(readFollowUps(false, null).message, FOLLOW_UPS_UNAVAILABLE_MESSAGE);
    assert.equal(readFollowUps(false, { error: 'upstream' }).message, FOLLOW_UPS_UNAVAILABLE_MESSAGE);
  });
});

describe('ContextInput', () => {
  it('announces a failed follow-up request', () => {
    const source = fs.readFileSync(new URL('../components/ContextInput.tsx', import.meta.url), 'utf8');
    assert.match(source, /readFollowUps\(/);
    assert.match(source, /role="status"[\s\S]{0,80}followUpMessage/);
  });
});
