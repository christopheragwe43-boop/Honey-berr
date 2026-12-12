/**
 * Bear Money Centralized Reward & Financial Configuration (Single Source of Truth)
 * Defined per the Bear Money Deterministic Honey Coin Reward System Specification.
 */

export interface RewardAnchor {
  payout: number;
  coins: number;
}

export const COIN_USD_RATE = 1000;
export const MIN_WITHDRAWAL_COINS = 2000;
export const WITHDRAWAL_FEE_PERCENT = 2;
export const MAX_TASK_REWARD_COINS = 300;
export const MIN_TASK_PAYOUT_USD = 0.002;
export const REWARD_RULE_VERSION = 'v1';

export const WITHDRAWAL_DAYS = ['Sunday'] as const;
export type WithdrawalDay = (typeof WITHDRAWAL_DAYS)[number];

export const EARNING_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export type EarningDay = (typeof EARNING_DAYS)[number];

export const REWARD_ANCHORS: readonly RewardAnchor[] = [
  { payout: 0.002, coins: 1 },
  { payout: 0.005, coins: 3 },
  { payout: 0.010, coins: 5 },
  { payout: 0.020, coins: 10 },
  { payout: 0.030, coins: 15 },
  { payout: 0.050, coins: 25 },
  { payout: 0.100, coins: 40 },
  { payout: 0.120, coins: 50 },
  { payout: 0.150, coins: 55 },
  { payout: 0.200, coins: 70 },
  { payout: 0.300, coins: 90 },
  { payout: 0.400, coins: 120 },
  { payout: 0.500, coins: 150 },
  { payout: 0.700, coins: 200 },
  { payout: 0.900, coins: 250 },
  { payout: 1.000, coins: 300 },
] as const;

/**
 * Decimal-safe USD value from integer Honey Coins.
 * 1,000 Honey Coins = $1.00 USD
 */
export function getUsdValue(honeyCoins: number): number {
  if (!Number.isFinite(honeyCoins)) return 0;
  const safeCoins = Math.trunc(honeyCoins);
  return Number((safeCoins / COIN_USD_RATE).toFixed(3));
}

/**
 * Calculates Bear Money's 2% withdrawal fee rounded UP to the nearest integer Honey Coin.
 * Never creates fractional coins.
 */
export function calculateWithdrawalFee(grossWithdrawalCoins: number): number {
  if (!Number.isFinite(grossWithdrawalCoins) || grossWithdrawalCoins <= 0) {
    return 0;
  }
  const safeCoins = Math.trunc(grossWithdrawalCoins);
  return Math.ceil(safeCoins * (WITHDRAWAL_FEE_PERCENT / 100));
}

/**
 * Calculates net withdrawal coins and corresponding USD amounts.
 */
export function calculateNetWithdrawal(grossWithdrawalCoins: number): {
  grossCoins: number;
  feeCoins: number;
  netCoins: number;
  grossUsd: number;
  feeUsd: number;
  netUsd: number;
} {
  const safeGross = Math.max(0, Math.trunc(grossWithdrawalCoins));
  const feeCoins = calculateWithdrawalFee(safeGross);
  const netCoins = Math.max(0, safeGross - feeCoins);

  return {
    grossCoins: safeGross,
    feeCoins,
    netCoins,
    grossUsd: safeGross / COIN_USD_RATE,
    feeUsd: feeCoins / COIN_USD_RATE,
    netUsd: netCoins / COIN_USD_RATE,
  };
}

/**
 * Checks if a given date falls on Monday through Friday (active earning days).
 * Saturday is closed; Sunday is designated withdrawal day.
 */
export function isEarningDay(date: Date = new Date()): boolean {
  const dayIndex = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday
  return dayIndex >= 1 && dayIndex <= 5;
}

/**
 * Checks if a given date falls on Saturday (earnings closed for audit).
 */
export function isSaturdayClosed(date: Date = new Date()): boolean {
  return date.getDay() === 6;
}

/**
 * Checks if a given date falls on Sunday (designated withdrawal processing day).
 */
export function isWithdrawalDay(date: Date = new Date()): boolean {
  return date.getDay() === 0;
}

/**
 * Returns the next available withdrawal date and day name based on real calendar.
 */
export function getNextWithdrawalDate(currentDate: Date = new Date()): {
  date: Date;
  dayName: string;
  formatted: string;
} {
  const date = new Date(currentDate.getTime());
  // If today is Sunday, return today
  if (isWithdrawalDay(date)) {
    return {
      date,
      dayName: 'Sunday',
      formatted: 'Today (Sunday)',
    };
  }

  // Iterate days forward until Sunday
  for (let i = 1; i <= 7; i++) {
    const nextDate = new Date(date.getTime() + i * 24 * 60 * 60 * 1000);
    if (nextDate.getDay() === 0) {
      return {
        date: nextDate,
        dayName: 'Sunday',
        formatted: nextDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      };
    }
  }

  return {
    date,
    dayName: 'Sunday',
    formatted: 'Next Sunday',
  };
}
