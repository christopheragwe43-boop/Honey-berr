/**
 * Automated Test Suite for Bear Money Deterministic Honey Coin Reward Engine
 * Tests all required test cases from Section 24 of the specification.
 */

import { calculateHoneyCoins } from '../services/rewardEngine';
import {
  calculateWithdrawalFee,
  calculateNetWithdrawal,
  MIN_WITHDRAWAL_COINS,
  WITHDRAWAL_FEE_PERCENT,
  COIN_USD_RATE,
} from '../config/rewardConfig';

export interface TestResult {
  name: string;
  passed: boolean;
  actual: unknown;
  expected: unknown;
  error?: string;
}

export function runAllRewardEngineTests(): {
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
} {
  const results: TestResult[] = [];

  function assertEqual(name: string, actual: unknown, expected: unknown) {
    const passed = actual === expected;
    results.push({
      name,
      passed,
      actual,
      expected,
      error: passed ? undefined : `Expected ${JSON.stringify(expected)} but received ${JSON.stringify(actual)}`,
    });
  }

  // 1. Mandatory Anchor Test Cases from Section 24
  const anchorTests: [number, number][] = [
    [0.001, 0],
    [0.002, 1],
    [0.005, 3],
    [0.01, 5],
    [0.02, 10],
    [0.03, 15],
    [0.05, 25],
    [0.1, 40],
    [0.12, 50],
    [0.15, 55],
    [0.2, 70],
    [0.3, 90],
    [0.4, 120],
    [0.5, 150],
    [0.7, 200],
    [0.9, 250],
    [1.0, 300],
    [1.5, 300],
  ];

  anchorTests.forEach(([payout, expectedCoins]) => {
    try {
      const actual = calculateHoneyCoins(payout);
      assertEqual(`Anchor test $${payout.toFixed(3)} -> ${expectedCoins} coins`, actual, expectedCoins);
    } catch (e: any) {
      results.push({
        name: `Anchor test $${payout.toFixed(3)} -> ${expectedCoins} coins`,
        passed: false,
        actual: 'Error thrown',
        expected: expectedCoins,
        error: e.message,
      });
    }
  });

  // 2. Interpolation Values between Anchors from Section 24
  // Calculation details:
  // $0.075: between $0.050 (25) and $0.100 (40). pct = (0.075-0.050)/0.050 = 0.5. coins = 25 + 0.5*(15) = 32.5 -> 33
  // $0.080: between $0.050 (25) and $0.100 (40). pct = 0.6. coins = 25 + 0.6*(15) = 34 -> 34
  // $0.110: between $0.100 (40) and $0.120 (50). pct = 0.5. coins = 40 + 0.5*(10) = 45 -> 45
  // $0.175: between $0.150 (55) and $0.200 (70). pct = 0.5. coins = 55 + 0.5*(15) = 62.5 -> 63
  // $0.250: between $0.200 (70) and $0.300 (90). pct = 0.5. coins = 70 + 0.5*(20) = 80 -> 80
  // $0.350: between $0.300 (90) and $0.400 (120). pct = 0.5. coins = 90 + 0.5*(30) = 105 -> 105
  // $0.600: between $0.500 (150) and $0.700 (200). pct = 0.5. coins = 150 + 0.5*(50) = 175 -> 175
  // $0.800: between $0.700 (200) and $0.900 (250). pct = 0.5. coins = 200 + 0.5*(50) = 225 -> 225
  const interpolationTests: [number, number][] = [
    [0.075, 33],
    [0.08, 34],
    [0.11, 45],
    [0.175, 63],
    [0.25, 80],
    [0.35, 105],
    [0.6, 175],
    [0.8, 225],
  ];

  interpolationTests.forEach(([payout, expectedCoins]) => {
    try {
      const actual = calculateHoneyCoins(payout);
      assertEqual(`Interpolation test $${payout.toFixed(3)} -> ${expectedCoins} coins`, actual, expectedCoins);
    } catch (e: any) {
      results.push({
        name: `Interpolation test $${payout.toFixed(3)} -> ${expectedCoins} coins`,
        passed: false,
        actual: 'Error thrown',
        expected: expectedCoins,
        error: e.message,
      });
    }
  });

  // 3. Validation & Edge Cases
  try {
    let threw = false;
    try {
      calculateHoneyCoins(-0.05);
    } catch {
      threw = true;
    }
    assertEqual('Reject negative payout values', threw, true);

    let threwNan = false;
    try {
      calculateHoneyCoins(NaN);
    } catch {
      threwNan = true;
    }
    assertEqual('Reject NaN payout values', threwNan, true);

    let threwInf = false;
    try {
      calculateHoneyCoins(Infinity);
    } catch {
      threwInf = true;
    }
    assertEqual('Reject Infinity payout values', threwInf, true);
  } catch (e: any) {
    results.push({
      name: 'Validation test error',
      passed: false,
      actual: 'Error',
      expected: 'Handled',
      error: e.message,
    });
  }

  // 4. Test 2% Withdrawal Fee
  // 2,000 coins * 2% = 40 coins
  const fee2000 = calculateWithdrawalFee(2000);
  assertEqual('2% fee on 2,000 coins = 40 coins', fee2000, 40);

  // 5,000 coins * 2% = 100 coins
  const fee5000 = calculateWithdrawalFee(5000);
  assertEqual('2% fee on 5,000 coins = 100 coins', fee5000, 100);

  // Ceil check on uneven amount (e.g. 2,025 * 0.02 = 40.5 -> 41)
  const fee2025 = calculateWithdrawalFee(2025);
  assertEqual('2% fee rounds upward to whole coin (2025 -> 41)', fee2025, 41);

  // 5. Test Net Withdrawal Breakdown
  const net2000 = calculateNetWithdrawal(2000);
  assertEqual('Net coins for 2,000 withdrawal', net2000.netCoins, 1960);
  assertEqual('Net USD for 2,000 withdrawal', net2000.netUsd, 1.96);
  assertEqual('Fee USD for 2,000 withdrawal', net2000.feeUsd, 0.04);
  assertEqual('Gross USD for 2,000 withdrawal', net2000.grossUsd, 2.0);

  // 6. Test Minimum Withdrawal Rule
  assertEqual('Minimum withdrawal constant is 2000 coins', MIN_WITHDRAWAL_COINS, 2000);
  assertEqual('Minimum withdrawal USD value is $2.00', MIN_WITHDRAWAL_COINS / COIN_USD_RATE, 2.0);

  const passedCount = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed: passedCount,
    failed: results.length - passedCount,
    results,
  };
}
