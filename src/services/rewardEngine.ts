/**
 * Bear Money Deterministic Honey Coin Reward Engine
 * Implements the official piecewise linear interpolation algorithm using integer-precision units.
 */

import {
  REWARD_ANCHORS,
  MAX_TASK_REWARD_COINS,
  MIN_TASK_PAYOUT_USD,
  REWARD_RULE_VERSION,
} from '../config/rewardConfig';

// Scale factor for decimal-safe USD conversion (1 USD = 1,000,000 micro-USD)
const USD_SCALE = 1_000_000;

interface SafeAnchor {
  payoutMicroUsd: number;
  coins: number;
}

// Pre-calculate safe integer anchors
const SAFE_ANCHORS: readonly SafeAnchor[] = REWARD_ANCHORS.map((anchor) => ({
  payoutMicroUsd: Math.round(anchor.payout * USD_SCALE),
  coins: anchor.coins,
}));

const MIN_PAYOUT_MICRO_USD = Math.round(MIN_TASK_PAYOUT_USD * USD_SCALE);
const MAX_PAYOUT_MICRO_USD = Math.round(1.0 * USD_SCALE);

/**
 * Calculates Honey Coins deterministically from a MicroWorkers USD payout.
 *
 * Rules:
 * 1. Validates payout (rejects negative, NaN, Infinity, non-numeric).
 * 2. Below minimum (< $0.002) returns 0 coins.
 * 3. At or above $1.00 returns 300 coins.
 * 4. Exact anchor match returns exact anchor coins.
 * 5. Between anchors: Piecewise linear interpolation rounded to nearest integer Honey Coin.
 * 6. Result is clamped between 1 and 300 coins for valid payouts.
 *
 * @param taskPayoutUsd USD payout amount (number or numeric string, e.g. 0.05 or "0.05")
 * @returns Integer Honey Coins awarded
 */
export function calculateHoneyCoins(taskPayoutUsd: number | string): number {
  const numericPayout = typeof taskPayoutUsd === 'string' ? Number(taskPayoutUsd.trim()) : taskPayoutUsd;

  if (
    typeof numericPayout !== 'number' ||
    !Number.isFinite(numericPayout) ||
    Number.isNaN(numericPayout) ||
    numericPayout < 0
  ) {
    throw new Error(`Invalid task payout: "${taskPayoutUsd}". Payout must be a non-negative finite number.`);
  }

  // Convert to precision-safe integer micro-USD
  const payoutMicroUsd = Math.round(numericPayout * USD_SCALE);

  // Section 5: Payouts below the lowest official anchor ($0.002)
  if (payoutMicroUsd < MIN_PAYOUT_MICRO_USD) {
    return 0;
  }

  // Section 6: Payouts at or above $1.00
  if (payoutMicroUsd >= MAX_PAYOUT_MICRO_USD) {
    return MAX_TASK_REWARD_COINS;
  }

  // Search through anchors
  for (let i = 0; i < SAFE_ANCHORS.length - 1; i++) {
    const lower = SAFE_ANCHORS[i];
    const upper = SAFE_ANCHORS[i + 1];

    // Exact anchor hit on lower
    if (payoutMicroUsd === lower.payoutMicroUsd) {
      return lower.coins;
    }

    // Exact anchor hit on upper
    if (payoutMicroUsd === upper.payoutMicroUsd) {
      return upper.coins;
    }

    // Check if falls strictly inside this interval
    if (payoutMicroUsd > lower.payoutMicroUsd && payoutMicroUsd < upper.payoutMicroUsd) {
      const deltaRange = upper.payoutMicroUsd - lower.payoutMicroUsd;
      const deltaPayout = payoutMicroUsd - lower.payoutMicroUsd;
      const percentage = deltaPayout / deltaRange;

      const coinRange = upper.coins - lower.coins;
      const interpolatedCoins = lower.coins + percentage * coinRange;

      // Section 4: Round to nearest whole Honey Coin, clamp between 1 and 300
      const finalCoins = Math.max(1, Math.min(MAX_TASK_REWARD_COINS, Math.round(interpolatedCoins)));
      return finalCoins;
    }
  }

  return 0;
}

export { REWARD_RULE_VERSION };
