import { runAllRewardEngineTests } from './rewardEngine.test';
import { runAllSubscriptionTests } from './subscriptionSystem.test';
import { runAllMicroworkersVcodeTests } from './microworkersVcode.test';
import { runAllCurrencyConversionTests } from './currencyConversion.test';

console.log('==================================================');
console.log('BEAR MONEY DETERMINISTIC REWARD ENGINE TESTS');
console.log('==================================================\n');

const suite1 = runAllRewardEngineTests();

suite1.results.forEach((r, idx) => {
  const status = r.passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${idx + 1}. [${status}] ${r.name}`);
  if (!r.passed && r.error) {
    console.error(`   ${r.error}`);
  }
});

console.log('\n--------------------------------------------------');
console.log(`REWARD ENGINE: ${suite1.total} | PASSED: ${suite1.passed} | FAILED: ${suite1.failed}`);
console.log('--------------------------------------------------\n');

console.log('==================================================');
console.log('BEAR MONEY SUBSCRIPTION & REGIONAL PRICING TESTS');
console.log('==================================================\n');

const suite2 = runAllSubscriptionTests();

suite2.results.forEach((r, idx) => {
  const status = r.passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${idx + 1}. [${status}] ${r.name}`);
  if (!r.passed && r.error) {
    console.error(`   ${r.error}`);
  }
});

console.log('\n--------------------------------------------------');
console.log(`SUBSCRIPTIONS: ${suite2.total} | PASSED: ${suite2.passed} | FAILED: ${suite2.failed}`);
console.log('--------------------------------------------------\n');

console.log('==================================================');
console.log('MICROWORKERS API & BASIC CAMPAIGN VCODE TESTS');
console.log('==================================================\n');

const suite3 = runAllMicroworkersVcodeTests();

suite3.results.forEach((r, idx) => {
  const status = r.passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${idx + 1}. [${status}] ${r.name}`);
  if (!r.passed && r.error) {
    console.error(`   ${r.error}`);
  }
});

console.log('\n--------------------------------------------------');
console.log(`MICROWORKERS VCODE: ${suite3.total} | PASSED: ${suite3.passed} | FAILED: ${suite3.failed}`);
console.log('--------------------------------------------------\n');

console.log('==================================================');
console.log('BEAR MONEY CURRENCY CONVERSION & COUNTRY ENGINE TESTS');
console.log('==================================================\n');

const suite4 = runAllCurrencyConversionTests();

suite4.results.forEach((r, idx) => {
  const status = r.passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${idx + 1}. [${status}] ${r.name}`);
  if (!r.passed && r.error) {
    console.error(`   ${r.error}`);
  }
});

console.log('\n--------------------------------------------------');
console.log(`CURRENCY CONVERSION: ${suite4.total} | PASSED: ${suite4.passed} | FAILED: ${suite4.failed}`);
console.log('--------------------------------------------------\n');

const totalFailed = suite1.failed + suite2.failed + suite3.failed + suite4.failed;
const totalPassed = suite1.passed + suite2.passed + suite3.passed + suite4.passed;
const grandTotal = suite1.total + suite2.total + suite3.total + suite4.total;

console.log(`GRAND TOTAL: ${grandTotal} | PASSED: ${totalPassed} | FAILED: ${totalFailed}`);

if (totalFailed > 0) {
  process.exit(1);
} else {
  console.log('ALL TESTS PASSED CLEANLY!\n');
  process.exit(0);
}

