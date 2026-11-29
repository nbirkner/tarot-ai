export const FOLLOW_UPS_UNAVAILABLE_MESSAGE =
  'The oracle has no questions right now. You can still draw your reading.';

export interface FollowUpResult {
  questions: string[];
  message: string | null;
}

// The route answers 200 with no questions when the model fails, and 429 or 503
// with a `message` when a limit is hit, so an empty list is always a failure.
export function readFollowUps(ok: boolean, body: unknown): FollowUpResult {
  const data = (body ?? {}) as { questions?: unknown; message?: unknown };
  const questions = Array.isArray(data.questions)
    ? data.questions.filter((q): q is string => typeof q === 'string' && q.trim() !== '')
    : [];
  if (ok && questions.length) return { questions, message: null };
  const message =
    !ok && typeof data.message === 'string' && data.message.trim()
      ? data.message
      : FOLLOW_UPS_UNAVAILABLE_MESSAGE;
  return { questions: [], message };
}
