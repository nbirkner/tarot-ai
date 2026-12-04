/**
 * How long one request may wait on Together, in total. Each budget sits under
 * the route's maxDuration, so a stalled call still ends in the route's own
 * catch (spend reservation settled, card lock released) instead of the
 * function being killed with the reservation still counted against the day.
 */
export const TOGETHER_BUDGET_MS = {
  card: 50_000,
  followUps: 20_000,
} as const;

let budgetOverrideMs: number | null = null;

export function togetherDeadline(route: keyof typeof TOGETHER_BUDGET_MS): AbortSignal {
  return AbortSignal.timeout(budgetOverrideMs ?? TOGETHER_BUDGET_MS[route]);
}

export function setTogetherBudgetForTests(ms: number | null) {
  budgetOverrideMs = ms;
}
