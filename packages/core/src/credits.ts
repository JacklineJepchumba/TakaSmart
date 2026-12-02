/**
 * Credit model (docs section 5).
 * P = pool_pct% of net revenue; c_i = floor(P * w_i / sum(w)).
 * Money in KES cents, weight in grams. Remainder stays in the pool as carry-over.
 * Only verified, uncontaminated weight should be passed in as `grams`.
 */
export interface HouseholdWeight { householdId: string; grams: number }
export interface CreditResult {
  poolCents: number;
  totalGrams: number;
  credits: { householdId: string; amountCents: number }[];
  carryOverCents: number;
}

export function computeCredits(netRevenueCents: number, poolPct: number, households: HouseholdWeight[]): CreditResult {
  const poolCents = Math.floor((netRevenueCents * poolPct) / 100);
  const totalGrams = households.reduce((s, h) => s + h.grams, 0);
  if (netRevenueCents <= 0 || totalGrams <= 0 || poolCents <= 0) {
    return { poolCents: Math.max(poolCents, 0), totalGrams, credits: [], carryOverCents: Math.max(poolCents, 0) };
  }
  const credits = households
    .filter((h) => h.grams > 0)
    .map((h) => ({
      householdId: h.householdId,
      amountCents: Number((BigInt(poolCents) * BigInt(h.grams)) / BigInt(totalGrams)),
    }));
  const paid = credits.reduce((s, c) => s + c.amountCents, 0);
  return { poolCents, totalGrams, credits, carryOverCents: poolCents - paid };
}
