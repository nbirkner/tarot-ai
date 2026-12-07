import type { ReadingResult } from './types';

const KEYS = {
  userId: 'tarot-ai:user-id',
  readings: 'tarot-ai:readings',
} as const;

const MAX_READINGS = 200;

// localStorage throws when the browser blocks site data and when it is full.
// Neither should stop a reading, so every access goes through these two.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

let sessionUserId: string | null = null;

export function getUserId(): string {
  if (typeof window === 'undefined') return 'server';
  const stored = read(KEYS.userId);
  if (stored) return stored;
  sessionUserId ??= crypto.randomUUID();
  write(KEYS.userId, sessionUserId);
  return sessionUserId;
}

export function saveReading(reading: ReadingResult): void {
  if (typeof window === 'undefined') return;
  const readings = [reading, ...getReadings()].slice(0, MAX_READINGS);
  // When full, halve the history until the newest reading fits.
  for (let keep = readings.length; keep >= 1; keep = Math.floor(keep / 2)) {
    if (write(KEYS.readings, JSON.stringify(readings.slice(0, keep)))) return;
  }
}

export function getReadings(): ReadingResult[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(read(KEYS.readings) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
