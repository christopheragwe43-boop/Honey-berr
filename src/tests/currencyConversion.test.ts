import { geoService, PlatformCurrency } from '../services/geoService';
import { getAvailablePaymentMethods, PAYMENT_METHODS } from '../services/storageService';

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

export function runAllCurrencyConversionTests(): {
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
} {
  const results: TestResult[] = [];

  function test(name: string, fn: () => void) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err: any) {
      results.push({ name, passed: false, error: err.message });
    }
  }

  function assertEqual(actual: any, expected: any, msg: string) {
    if (actual !== expected) {
      throw new Error(`${msg}: expected [${expected}], got [${actual}]`);
    }
  }

  // 1. Cameroon & CFA Zone tests
  test('Cameroon (CM) currency is XAF with rate 600 per 1,000 coins', () => {
    geoService.setCountryCode('CM');
    const info = geoService.getGeoInfo();
    assertEqual(info.currency, 'XAF', 'CM currency');
    assertEqual(info.exchangeRatePer1000Coins, 600, 'CM exchange rate');
    assertEqual(info.isCfaZone, true, 'CM is CFA zone');
  });

  test('Cameroon 1,000 coins converts to 600 XAF', () => {
    geoService.setCountryCode('CM');
    const cash = geoService.convertCoinsToLocalCurrency(1000);
    assertEqual(cash, 600, '1,000 coins in XAF');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '600 XAF', 'Formatted 1,000 coins');
  });

  test('Cameroon 2,000 coins (minimum payout) converts to 1,200 XAF', () => {
    geoService.setCountryCode('CM');
    const cash = geoService.convertCoinsToLocalCurrency(2000);
    assertEqual(cash, 1200, '2,000 coins in XAF');
    assertEqual(geoService.formatCoinsAsLocalCash(2000), '1,200 XAF', 'Formatted 2,000 coins');
  });

  test('Cameroon USD conversion: $1.00 USD converts to 600 XAF', () => {
    geoService.setCountryCode('CM');
    const cash = geoService.convertUsdToLocalCurrency(1.0);
    assertEqual(cash, 600, '$1.00 USD in XAF');
    assertEqual(geoService.formatUsdAsLocalCash(1.0), '600 XAF', 'Formatted $1.00 USD');
  });

  test('Cameroon reverse conversion: 600 XAF converts to 1,000 coins', () => {
    geoService.setCountryCode('CM');
    const coins = geoService.convertLocalCurrencyToCoins(600);
    assertEqual(coins, 1000, '600 XAF to coins');
  });

  // 2. Nigeria tests
  test('Nigeria (NG) currency is NGN with rate 1,500 per 1,000 coins', () => {
    geoService.setCountryCode('NG');
    const info = geoService.getGeoInfo();
    assertEqual(info.currency, 'NGN', 'NG currency');
    assertEqual(info.exchangeRatePer1000Coins, 1500, 'NG exchange rate');
    assertEqual(info.currencySymbol, '₦', 'NG symbol');
  });

  test('Nigeria 1,000 coins converts to ₦1,500', () => {
    geoService.setCountryCode('NG');
    const cash = geoService.convertCoinsToLocalCurrency(1000);
    assertEqual(cash, 1500, '1,000 coins in NGN');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '₦1,500', 'Formatted 1,000 coins');
  });

  test('Nigeria 2,000 coins (minimum payout) converts to ₦3,000', () => {
    geoService.setCountryCode('NG');
    const cash = geoService.convertCoinsToLocalCurrency(2000);
    assertEqual(cash, 3000, '2,000 coins in NGN');
    assertEqual(geoService.formatCoinsAsLocalCash(2000), '₦3,000', 'Formatted 2,000 coins');
  });

  test('Nigeria $1.00 USD converts to ₦1,500', () => {
    geoService.setCountryCode('NG');
    const cash = geoService.convertUsdToLocalCurrency(1.0);
    assertEqual(cash, 1500, '$1.00 USD in NGN');
    assertEqual(geoService.formatUsdAsLocalCash(1.0), '₦1,500', 'Formatted $1.00 USD');
  });

  test('Nigeria reverse conversion: ₦1,500 converts to 1,000 coins', () => {
    geoService.setCountryCode('NG');
    const coins = geoService.convertLocalCurrencyToCoins(1500);
    assertEqual(coins, 1000, '₦1,500 to coins');
  });

  // 3. Ghana tests
  test('Ghana (GH) currency is GHS with rate 15 per 1,000 coins', () => {
    geoService.setCountryCode('GH');
    const info = geoService.getGeoInfo();
    assertEqual(info.currency, 'GHS', 'GH currency');
    assertEqual(info.exchangeRatePer1000Coins, 15, 'GH exchange rate');
    assertEqual(info.currencySymbol, 'GH₵', 'GH symbol');
  });

  test('Ghana 1,000 coins converts to GH₵15.00', () => {
    geoService.setCountryCode('GH');
    const cash = geoService.convertCoinsToLocalCurrency(1000);
    assertEqual(cash, 15, '1,000 coins in GHS');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), 'GH₵15.00', 'Formatted 1,000 coins');
  });

  test('Ghana 2,000 coins converts to GH₵30.00', () => {
    geoService.setCountryCode('GH');
    const cash = geoService.convertCoinsToLocalCurrency(2000);
    assertEqual(cash, 30, '2,000 coins in GHS');
    assertEqual(geoService.formatCoinsAsLocalCash(2000), 'GH₵30.00', 'Formatted 2,000 coins');
  });

  test('Ghana reverse conversion: GH₵15.00 converts to 1,000 coins', () => {
    geoService.setCountryCode('GH');
    const coins = geoService.convertLocalCurrencyToCoins(15);
    assertEqual(coins, 1000, 'GH₵15 to coins');
  });

  // 4. International / USD tests
  test('International (US) currency is USD with rate 1 per 1,000 coins', () => {
    geoService.setCountryCode('US');
    const info = geoService.getGeoInfo();
    assertEqual(info.currency, 'USD', 'US currency');
    assertEqual(info.exchangeRatePer1000Coins, 1, 'US exchange rate');
    assertEqual(info.currencySymbol, '$', 'US symbol');
  });

  test('International 1,000 coins converts to $1.00', () => {
    geoService.setCountryCode('US');
    const cash = geoService.convertCoinsToLocalCurrency(1000);
    assertEqual(cash, 1.0, '1,000 coins in USD');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '$1.00', 'Formatted 1,000 coins');
  });

  test('International 2,000 coins converts to $2.00', () => {
    geoService.setCountryCode('US');
    const cash = geoService.convertCoinsToLocalCurrency(2000);
    assertEqual(cash, 2.0, '2,000 coins in USD');
    assertEqual(geoService.formatCoinsAsLocalCash(2000), '$2.00', 'Formatted 2,000 coins');
  });

  test('International reverse conversion: $1.00 converts to 1,000 coins', () => {
    geoService.setCountryCode('US');
    const coins = geoService.convertLocalCurrencyToCoins(1.0);
    assertEqual(coins, 1000, '$1.00 to coins');
  });

  // 5. Zero and Boundary Safety
  test('0 coins converts safely to 0', () => {
    geoService.setCountryCode('CM');
    assertEqual(geoService.convertCoinsToLocalCurrency(0), 0, '0 coins in CM');
    assertEqual(geoService.formatCoinsAsLocalCash(0), '0 XAF', '0 coins formatted CM');

    geoService.setCountryCode('US');
    assertEqual(geoService.convertCoinsToLocalCurrency(0), 0, '0 coins in US');
    assertEqual(geoService.formatCoinsAsLocalCash(0), '$0.00', '0 coins formatted US');
  });

  test('Negative coin amounts clamp safely to 0', () => {
    geoService.setCountryCode('CM');
    assertEqual(geoService.convertCoinsToLocalCurrency(-500), 0, 'negative coins in CM');
  });

  test('NaN and non-finite coin amounts return 0', () => {
    geoService.setCountryCode('CM');
    assertEqual(geoService.convertCoinsToLocalCurrency(NaN), 0, 'NaN coins');
    assertEqual(geoService.convertCoinsToLocalCurrency(Infinity), 0, 'Infinity coins');
  });

  // 6. Direct currency setter tests
  test('Direct setCurrency works and propagates to all conversion calls', () => {
    geoService.setCurrency('NGN');
    assertEqual(geoService.getGeoInfo().currency, 'NGN', 'Currency after setCurrency NGN');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '₦1,500', 'Format after setCurrency NGN');

    geoService.setCurrency('XAF');
    assertEqual(geoService.getGeoInfo().currency, 'XAF', 'Currency after setCurrency XAF');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '600 XAF', 'Format after setCurrency XAF');

    geoService.setCurrency('GHS');
    assertEqual(geoService.getGeoInfo().currency, 'GHS', 'Currency after setCurrency GHS');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), 'GH₵15.00', 'Format after setCurrency GHS');

    geoService.setCurrency('USD');
    assertEqual(geoService.getGeoInfo().currency, 'USD', 'Currency after setCurrency USD');
    assertEqual(geoService.formatCoinsAsLocalCash(1000), '$1.00', 'Format after setCurrency USD');
  });

  // 7. Payment methods by region tests
  test('Cameroonians have all 3 withdrawal methods available (MTN MoMo, Orange Money, Airtm)', () => {
    const cmMethods = getAvailablePaymentMethods('CM');
    assertEqual(cmMethods.length, 3, 'Cameroon has 3 methods');
    const ids = cmMethods.map((m) => m.id);
    assertEqual(ids.includes('mtn_momo'), true, 'MTN MoMo included for Cameroon');
    assertEqual(ids.includes('orange_money'), true, 'Orange Money included for Cameroon');
    assertEqual(ids.includes('airtm'), true, 'Airtm included for Cameroon');
  });

  test('Rest of the world has strictly Airtm only', () => {
    const usMethods = getAvailablePaymentMethods('US');
    assertEqual(usMethods.length, 1, 'US has strictly 1 method');
    assertEqual(usMethods[0].id, 'airtm', 'US method is airtm');

    const ngMethods = getAvailablePaymentMethods('NG');
    assertEqual(ngMethods.length, 1, 'Nigeria has strictly 1 method');
    assertEqual(ngMethods[0].id, 'airtm', 'Nigeria method is airtm');

    const ghMethods = getAvailablePaymentMethods('GH');
    assertEqual(ghMethods.length, 1, 'Ghana has strictly 1 method');
    assertEqual(ghMethods[0].id, 'airtm', 'Ghana method is airtm');

    const ukMethods = getAvailablePaymentMethods('GB');
    assertEqual(ukMethods.length, 1, 'UK has strictly 1 method');
    assertEqual(ukMethods[0].id, 'airtm', 'UK method is airtm');
  });

  test('Airtm visit site URL is exactly https://app.airtm.com/ivt/chrisan5y0oyisy', () => {
    const airtm = PAYMENT_METHODS.find((m) => m.id === 'airtm');
    if (!airtm) throw new Error('Airtm method not found');
    assertEqual(airtm.webUrl, 'https://app.airtm.com/ivt/chrisan5y0oyisy', 'Airtm invite URL match');
  });

  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  return { total, passed, failed, results };
}
