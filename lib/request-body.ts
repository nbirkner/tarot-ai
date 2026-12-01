import { NextResponse } from 'next/server';

/**
 * Largest JSON body a text route accepts. A Celtic Cross synthesis, the
 * biggest real request, is about 10 KB; the spend reservation scales with
 * prompt length, so an oversized body would eat into the shared daily cap.
 */
export const MAX_TEXT_BODY_BYTES = 32_000;

export const BODY_TOO_LARGE_MESSAGE =
  'That question or context is too long. Shorten it and try again.';

/** Read a JSON body before any quota or spend is taken. */
export async function readTextBody(
  req: Request,
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  const tooLarge = () => ({
    ok: false as const,
    response: NextResponse.json(
      { error: 'too_large', message: BODY_TOO_LARGE_MESSAGE },
      { status: 413 },
    ),
  });
  if (Number(req.headers.get('content-length') ?? 0) > MAX_TEXT_BODY_BYTES) return tooLarge();
  const text = await req.text();
  if (new TextEncoder().encode(text).length > MAX_TEXT_BODY_BYTES) return tooLarge();
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'bad_request' }, { status: 400 }),
    };
  }
}
