import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { getReadings, getUserId, saveReading } from './storage.ts';
import type { ReadingResult } from './types.ts';

const g = globalThis as Record<string, unknown>;

function useStorage(storage: unknown) {
  g.window = globalThis;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => storage });
}

// Chrome with cookies blocked throws on any localStorage access.
function useBlockedStorage() {
  g.window = globalThis;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: () => { throw new DOMException('The operation is insecure.', 'SecurityError'); },
  });
}

function memoryStorage(quotaChars = Infinity) {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > quotaChars) throw new DOMException('quota', 'QuotaExceededError');
      data.set(k, v);
    },
  };
}

function reading(id: string): ReadingResult {
  return {
    id, date: '2026-12-07T00:00:00.000Z', question: 'q', spreadType: 'single', deckStyle: 'classic',
    cards: [], overallEnergy: '', cardReadings: [], synthesis: 'x'.repeat(100), affirmation: '', notableTiming: '',
  };
}

afterEach(() => {
  delete g.window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe('reading storage', () => {
  it('a blocked localStorage still gives a stable user id, so a reading can start', () => {
    useBlockedStorage();
    const id = getUserId();
    assert.match(id, /^[0-9a-f-]{36}$/);
    assert.equal(getUserId(), id);
  });

  it('a blocked localStorage does not throw on save, so a finished reading still shows', () => {
    useBlockedStorage();
    assert.doesNotThrow(() => saveReading(reading('a')));
    assert.deepEqual(getReadings(), []);
  });

  it('a full localStorage drops the oldest readings to fit the new one', () => {
    const storage = memoryStorage(5_000);
    useStorage(storage);
    for (let i = 0; i < 40; i++) saveReading(reading(`r${i}`));
    const saved = getReadings();
    assert.equal(saved[0].id, 'r39');
    assert.ok(saved.length > 1 && saved.length < 40);
  });

  it('a stored value that is not a list reads as no readings', () => {
    const storage = memoryStorage();
    storage.data.set('tarot-ai:readings', 'null');
    useStorage(storage);
    assert.deepEqual(getReadings(), []);
    assert.doesNotThrow(() => saveReading(reading('a')));
    assert.equal(getReadings().length, 1);
  });
});
