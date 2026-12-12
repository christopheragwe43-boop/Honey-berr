/**
 * Bear Money Regional Subscription Pricing Service
 * Centralizes regional price resolution and formatting without artificial currency conversions.
 */

import { SubscriptionPlan } from '../types/subscription';
import {
  SUBSCRIPTION_REGIONAL_PRICING,
  DEFAULT_BILLING_REGION,
  RegionalPricing,
} from '../config/subscriptionConfig';

export class PricingService {
  private static regionalPricing: Record<string, RegionalPricing> = {
    ...SUBSCRIPTION_REGIONAL_PRICING,
  };

  /**
   * Retrieves configured regional pricing for a region code.
   * Defaults to 'INTERNATIONAL' if code is not found.
   */
  public static getRegionalPricing(regionCode: string = DEFAULT_BILLING_REGION): RegionalPricing {
    const normalized = regionCode.toUpperCase().trim();
    if (this.regionalPricing[normalized]) {
      return this.regionalPricing[normalized];
    }
    return this.regionalPricing['INTERNATIONAL'] || this.regionalPricing['CM'];
  }

  /**
   * Returns price amount for a given plan and region.
   */
  public static getPrice(plan: SubscriptionPlan, regionCode: string = DEFAULT_BILLING_REGION): number {
    const region = this.getRegionalPricing(regionCode);
    return region.plans[plan] ?? 0;
  }

  /**
   * Formats a plan's monthly price using its native regional currency.
   * Section 3: Never displays contradictory strings like "550 XAF ($2.00)".
   */
  public static formatSubscriptionPrice(
    plan: SubscriptionPlan,
    regionCode: string = DEFAULT_BILLING_REGION
  ): string {
    const region = this.getRegionalPricing(regionCode);
    const amount = region.plans[plan] ?? 0;

    if (region.isSymbolPrefix) {
      const formattedAmount = amount === 0 ? '0' : amount.toFixed(2);
      return `${region.currencySymbol}${formattedAmount}/month`;
    } else {
      const formattedAmount = amount.toLocaleString('en-US');
      return `${formattedAmount} ${region.currency}/month`;
    }
  }

  /**
   * Extensible: Registers or updates a region's pricing without altering the subscription engine.
   * Section 2 & 14: Extensible architecture for future international markets.
   */
  public static registerRegion(pricing: RegionalPricing): void {
    this.regionalPricing[pricing.regionCode.toUpperCase()] = pricing;
  }

  /**
   * Returns list of supported billing regions for user selection.
   */
  public static getSupportedRegions(): { code: string; name: string; currency: string }[] {
    return Object.values(this.regionalPricing).map((r) => ({
      code: r.regionCode,
      name: r.regionName,
      currency: r.currency,
    }));
  }
}
