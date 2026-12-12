/**
 * Bear Money IP-Based Geolocation & Localized Currency Engine
 * Automatically detects user country by IP address.
 * 
 * Authoritative Conversion Rules (Single Source of Truth):
 * - Base virtual coin peg: 1,000 Honey Coins = $1.00 USD (1 Coin = $0.001 USD)
 * - West Africa:
 *   - Cameroon & CFA zone (CM, CF, TD, CG, GQ, GA, SN, CI, BJ, TG, BF, ML, NE, GW)
 *     -> XAF: 1,000 coins = 600 XAF (1 Coin = 0.6 XAF, $1.00 USD = 600 XAF, whole numbers)
 *   - Nigeria (NG)
 *     -> NGN: 1,000 coins = ₦1,500 (1 Coin = 1.5 NGN, $1.00 USD = ₦1,500, whole numbers)
 *   - Ghana (GH)
 *     -> GHS: 1,000 coins = GH₵15.00 (1 Coin = 0.015 GHS, $1.00 USD = GH₵15.00, 2 decimals)
 * - Rest of the World:
 *   - USD $: 1,000 coins = $1.00 USD (1 Coin = $0.001 USD, 2 decimals)
 */

export type PlatformCurrency = 'XAF' | 'NGN' | 'GHS' | 'USD';

export interface GeoLocationInfo {
  ip?: string;
  countryCode: string;
  countryName: string;
  isWestAfrica: boolean;
  isCfaZone: boolean;
  resolvedBillingRegion: 'CM' | 'INTERNATIONAL';
  currency: PlatformCurrency;
  currencySymbol: string;
  exchangeRatePer1000Coins: number; // in local currency
  detectionMethod: 'ip_lookup' | 'timezone_fallback' | 'cached' | 'manual_override';
}

// Cameroon + Central/West African CFA Franc countries
export const CFA_ZONE_COUNTRY_CODES = new Set([
  'CM', // Cameroon
  'CF', // Central African Republic
  'TD', // Chad
  'CG', // Republic of the Congo
  'GQ', // Equatorial Guinea
  'GA', // Gabon
  'SN', // Senegal
  'CI', // Côte d'Ivoire
  'BJ', // Benin
  'TG', // Togo
  'BF', // Burkina Faso
  'ML', // Mali
  'NE', // Niger
  'GW', // Guinea-Bissau
]);

const CFA_TIMEZONES = new Set([
  'Africa/Douala',
  'Africa/Bangui',
  'Africa/Ndjamena',
  'Africa/Brazzaville',
  'Africa/Malabo',
  'Africa/Libreville',
  'Africa/Dakar',
  'Africa/Abidjan',
  'Africa/Porto-Novo',
  'Africa/Lome',
  'Africa/Ouagadougou',
  'Africa/Bamako',
  'Africa/Niamey',
  'Africa/Bissau',
]);

const STORAGE_KEY_GEO = 'bear_detected_geo';

class GeoService {
  private currentGeo: GeoLocationInfo | null = null;
  private isDetecting: boolean = false;
  private listeners: ((geo: GeoLocationInfo) => void)[] = [];

  constructor() {
    this.currentGeo = this.loadCached();
    if (!this.currentGeo) {
      this.currentGeo = this.detectFromTimezoneFallback();
    }
  }

  private loadCached(): GeoLocationInfo | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(STORAGE_KEY_GEO);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private save(geo: GeoLocationInfo) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_GEO, JSON.stringify(geo));
    } catch {
      // Storage unavailable
    }
  }

  public resolveCountryConfig(code: string, ip?: string, customName?: string): GeoLocationInfo {
    const upperCode = (code || '').toUpperCase().trim();
    
    // 1. Nigeria (NGN)
    if (upperCode === 'NG') {
      return {
        ip,
        countryCode: 'NG',
        countryName: customName || 'Nigeria',
        isWestAfrica: true,
        isCfaZone: false,
        resolvedBillingRegion: 'INTERNATIONAL',
        currency: 'NGN',
        currencySymbol: '₦',
        exchangeRatePer1000Coins: 1500, // 1000 coins = 1,500 Naira
        detectionMethod: 'ip_lookup',
      };
    }

    // 2. Ghana (GHS)
    if (upperCode === 'GH') {
      return {
        ip,
        countryCode: 'GH',
        countryName: customName || 'Ghana',
        isWestAfrica: true,
        isCfaZone: false,
        resolvedBillingRegion: 'INTERNATIONAL',
        currency: 'GHS',
        currencySymbol: 'GH₵',
        exchangeRatePer1000Coins: 15, // 1000 coins = 15 GHS
        detectionMethod: 'ip_lookup',
      };
    }

    // 3. Cameroon (CM)
    if (upperCode === 'CM') {
      return {
        ip,
        countryCode: 'CM',
        countryName: customName || 'Cameroon',
        isWestAfrica: true,
        isCfaZone: true,
        resolvedBillingRegion: 'CM',
        currency: 'XAF',
        currencySymbol: 'XAF',
        exchangeRatePer1000Coins: 600, // 1000 coins = 600 XAF
        detectionMethod: 'ip_lookup',
      };
    }

    // 4. Other CFA Franc zone countries (XAF currency, pricing page in USD for rest of world)
    if (CFA_ZONE_COUNTRY_CODES.has(upperCode)) {
      return {
        ip,
        countryCode: upperCode,
        countryName: customName || `West Africa (${upperCode})`,
        isWestAfrica: true,
        isCfaZone: true,
        resolvedBillingRegion: 'INTERNATIONAL',
        currency: 'XAF',
        currencySymbol: 'XAF',
        exchangeRatePer1000Coins: 600, // 1000 coins = 600 XAF
        detectionMethod: 'ip_lookup',
      };
    }

    // 5. Rest of the world (USD)
    return {
      ip,
      countryCode: upperCode || 'US',
      countryName: customName || (upperCode && upperCode !== 'US' ? upperCode : 'United States'),
      isWestAfrica: false,
      isCfaZone: false,
      resolvedBillingRegion: 'INTERNATIONAL',
      currency: 'USD',
      currencySymbol: '$',
      exchangeRatePer1000Coins: 1, // 1000 coins = $1.00 USD
      detectionMethod: 'ip_lookup',
    };
  }

  private detectFromTimezoneFallback(): GeoLocationInfo {
    let countryCode = 'US';
    let countryName = 'United States';

    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Lagos')) {
        return this.resolveCountryConfig('NG', undefined, 'Nigeria');
      }
      if (tz.includes('Accra')) {
        return this.resolveCountryConfig('GH', undefined, 'Ghana');
      }
      if (CFA_TIMEZONES.has(tz) || tz.includes('Douala') || tz.includes('Dakar') || tz.includes('Abidjan')) {
        return this.resolveCountryConfig('CM', undefined, 'Cameroon');
      }
    } catch {
      // Fallback
    }

    return this.resolveCountryConfig(countryCode, undefined, countryName);
  }

  public getGeoInfo(): GeoLocationInfo {
    if (!this.currentGeo) {
      this.currentGeo = this.detectFromTimezoneFallback();
    }
    return this.currentGeo;
  }

  /**
   * Allows manual switching of country/currency with instant persistence and subscriber updates.
   */
  public setCountryCode(code: string): GeoLocationInfo {
    const geo = this.resolveCountryConfig(code);
    geo.detectionMethod = 'manual_override';
    this.currentGeo = geo;
    this.save(geo);
    this.notifyListeners(geo);
    return geo;
  }

  public setCurrency(currency: PlatformCurrency): GeoLocationInfo {
    let targetCode = 'US';
    if (currency === 'XAF') targetCode = 'CM';
    else if (currency === 'NGN') targetCode = 'NG';
    else if (currency === 'GHS') targetCode = 'GH';
    return this.setCountryCode(targetCode);
  }

  public getSupportedCurrencies(): { currency: PlatformCurrency; label: string; symbol: string; ratePer1000Coins: number }[] {
    return [
      { currency: 'XAF', label: 'Cameroon & CFA (XAF)', symbol: 'XAF', ratePer1000Coins: 600 },
      { currency: 'NGN', label: 'Nigeria (NGN)', symbol: '₦', ratePer1000Coins: 1500 },
      { currency: 'GHS', label: 'Ghana (GHS)', symbol: 'GH₵', ratePer1000Coins: 15 },
      { currency: 'USD', label: 'International (USD)', symbol: '$', ratePer1000Coins: 1 },
    ];
  }

  /**
   * Section: Detect IP address and assign regional currency
   */
  public async detectCountryFromIp(): Promise<GeoLocationInfo> {
    if (this.isDetecting) {
      return this.getGeoInfo();
    }

    // If already manually set, preserve user's choice
    if (this.currentGeo && this.currentGeo.detectionMethod === 'manual_override') {
      return this.currentGeo;
    }

    this.isDetecting = true;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const res = await fetch('https://api.country.is/', {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const code = (data.country || '').toUpperCase();
        const ip = data.ip;

        const geo = this.resolveCountryConfig(code, ip);
        this.currentGeo = geo;
        this.save(geo);
        this.notifyListeners(geo);
        this.isDetecting = false;
        return geo;
      }
    } catch {
      try {
        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 3000);
        const res2 = await fetch('https://ipwho.is/?fields=country_code,country,ip', {
          signal: controller2.signal,
        });
        clearTimeout(timeoutId2);

        if (res2.ok) {
          const data2 = await res2.json();
          const code2 = (data2.country_code || '').toUpperCase();
          const geo2 = this.resolveCountryConfig(code2, data2.ip, data2.country);

          this.currentGeo = geo2;
          this.save(geo2);
          this.notifyListeners(geo2);
          this.isDetecting = false;
          return geo2;
        }
      } catch {
        // Fallback to timezone
      }
    }

    this.isDetecting = false;
    const fallback = this.detectFromTimezoneFallback();
    this.currentGeo = fallback;
    return fallback;
  }

  /**
   * Convert Honey Coins directly to localized cash numerical value.
   * Decimal-safe, clamped, and formatted according to regional currency rules.
   */
  public convertCoinsToLocalCurrency(coins: number): number {
    if (!Number.isFinite(coins) || coins <= 0) return 0;
    const geo = this.getGeoInfo();
    const safeCoins = Math.trunc(coins);
    const rate = geo.exchangeRatePer1000Coins;
    const value = (safeCoins / 1000) * rate;
    
    // NGN and XAF are whole integer denominations
    if (geo.currency === 'XAF' || geo.currency === 'NGN') {
      return Math.round(value);
    }
    // GHS and USD use 2 decimals
    return Number(value.toFixed(2));
  }

  /**
   * Convert USD cash directly to localized cash numerical value.
   * E.g. $1.00 USD -> 600 XAF in Cameroon, 1,500 NGN in Nigeria, 15.00 GHS in Ghana, $1.00 in US.
   */
  public convertUsdToLocalCurrency(usd: number): number {
    if (!Number.isFinite(usd) || usd <= 0) return 0;
    const geo = this.getGeoInfo();
    // 1 USD = 1,000 Honey Coins
    const coins = Math.round(usd * 1000);
    return this.convertCoinsToLocalCurrency(coins);
  }

  /**
   * Convert localized cash numerical value back to integer Honey Coins.
   */
  public convertLocalCurrencyToCoins(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const geo = this.getGeoInfo();
    const rate = geo.exchangeRatePer1000Coins;
    if (rate <= 0) return 0;
    return Math.round((amount / rate) * 1000);
  }

  /**
   * Convert integer Honey Coins to USD cash numerical value.
   */
  public convertCoinsToUsd(coins: number): number {
    if (!Number.isFinite(coins) || coins <= 0) return 0;
    return Number((Math.trunc(coins) / 1000).toFixed(3));
  }

  /**
   * Convert USD cash numerical value to integer Honey Coins.
   */
  public convertUsdToCoins(usd: number): number {
    if (!Number.isFinite(usd) || usd <= 0) return 0;
    return Math.round(usd * 1000);
  }

  /**
   * Formats an amount that is ALREADY expressed in the user's localized currency.
   */
  public formatLocalCash(amount: number): string {
    const geo = this.getGeoInfo();
    const safeAmount = Number.isFinite(amount) ? amount : 0;

    switch (geo.currency) {
      case 'XAF':
        return `${Math.round(safeAmount).toLocaleString('en-US')} XAF`;
      case 'NGN':
        return `₦${Math.round(safeAmount).toLocaleString('en-US')}`;
      case 'GHS':
        return `GH₵${safeAmount.toFixed(2)}`;
      case 'USD':
      default:
        return `$${safeAmount.toFixed(2)}`;
    }
  }

  /**
   * Bulletproof helper: takes integer Honey Coins and returns formatted localized cash string.
   * Leaves NO room for mistakes!
   * E.g. 1,000 coins -> "600 XAF" (CM) / "₦1,500" (NG) / "GH₵15.00" (GH) / "$1.00" (US).
   */
  public formatCoinsAsLocalCash(coins: number): string {
    const localAmount = this.convertCoinsToLocalCurrency(coins);
    return this.formatLocalCash(localAmount);
  }

  /**
   * Bulletproof helper: takes a USD value and returns formatted localized cash string.
   * Leaves NO room for mistakes!
   * E.g. $2.00 USD -> "1,200 XAF" (CM) / "₦3,000" (NG) / "GH₵30.00" (GH) / "$2.00" (US).
   */
  public formatUsdAsLocalCash(usd: number): string {
    const localAmount = this.convertUsdToLocalCurrency(usd);
    return this.formatLocalCash(localAmount);
  }

  public subscribe(listener: (geo: GeoLocationInfo) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(geo: GeoLocationInfo) {
    this.listeners.forEach((l) => l(geo));
  }
}

export const geoService = new GeoService();
