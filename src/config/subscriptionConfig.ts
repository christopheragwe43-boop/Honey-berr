/**
 * Centralized Regional Subscription Configuration (Single Source of Truth)
 * Supports market-specific pricing (Cameroon XAF & International USD) without artificial currency conversion.
 */

import { SubscriptionPlan, SubscriptionEntitlements } from '../types/subscription';

export interface RegionalPricing {
  regionCode: string;
  regionName: string;
  currency: string;
  currencySymbol: string;
  isSymbolPrefix: boolean;
  plans: Record<SubscriptionPlan, number>;
}

export const SUBSCRIPTION_REGIONAL_PRICING: Record<string, RegionalPricing> = {
  CM: {
    regionCode: 'CM',
    regionName: 'Cameroon',
    currency: 'XAF',
    currencySymbol: 'XAF',
    isSymbolPrefix: false,
    plans: {
      FREE: 0,
      PLUS: 550,
      PREMIUM: 1000,
    },
  },
  CAMEROON: {
    regionCode: 'CM',
    regionName: 'Cameroon',
    currency: 'XAF',
    currencySymbol: 'XAF',
    isSymbolPrefix: false,
    plans: {
      FREE: 0,
      PLUS: 550,
      PREMIUM: 1000,
    },
  },
  INTERNATIONAL: {
    regionCode: 'INTERNATIONAL',
    regionName: 'International (USD)',
    currency: 'USD',
    currencySymbol: '$',
    isSymbolPrefix: true,
    plans: {
      FREE: 0,
      PLUS: 2.0,
      PREMIUM: 4.0,
    },
  },
  GLOBAL_USD: {
    regionCode: 'INTERNATIONAL',
    regionName: 'International (USD)',
    currency: 'USD',
    currencySymbol: '$',
    isSymbolPrefix: true,
    plans: {
      FREE: 0,
      PLUS: 2.0,
      PREMIUM: 4.0,
    },
  },
};

export const DEFAULT_BILLING_REGION = 'CM';

export const SUBSCRIPTION_DURATION_DAYS = 30;

export const SPECIAL_OFFERS_ACTIVE = false;

// Standard and upgraded task limits
export const STANDARD_FREE_DAILY_TASK_LIMIT = 10;
export const PLUS_DAILY_TASK_LIMIT = 30;
export const PREMIUM_DAILY_TASK_LIMIT = 100;

export const SUBSCRIPTION_ENTITLEMENTS: Record<SubscriptionPlan, SubscriptionEntitlements> = {
  FREE: {
    plan: 'FREE',
    dailyTaskLimit: STANDARD_FREE_DAILY_TASK_LIMIT,
    intrusiveAds: true,
    highValueTasks: false,
    specialOffers: false,
  },
  PLUS: {
    plan: 'PLUS',
    dailyTaskLimit: PLUS_DAILY_TASK_LIMIT,
    intrusiveAds: 'reduced',
    highValueTasks: true,
    specialOffers: true,
  },
  PREMIUM: {
    plan: 'PREMIUM',
    dailyTaskLimit: PREMIUM_DAILY_TASK_LIMIT,
    intrusiveAds: false,
    highValueTasks: true,
    specialOffers: true,
  },
};

export const SUBSCRIPTION_BENEFITS: Record<SubscriptionPlan, string[]> = {
  FREE: [
    'Standard Bear Money access',
    'Standard task access',
    'Standard advertising experience',
    `Up to ${STANDARD_FREE_DAILY_TASK_LIMIT} completed tasks per day`,
    'No subscription payment required',
  ],
  PLUS: [
    'Approximately 70–80% fewer intrusive advertisements',
    `Maximum ${PLUS_DAILY_TASK_LIMIT} completed tasks per day`,
    'Access to higher-value task opportunities when available',
    'Access to the Special Offers section',
    'All normal Bear Money earning functionality included',
  ],
  PREMIUM: [
    'Removes intrusive advertisements (light navigation only)',
    `Maximum ${PREMIUM_DAILY_TASK_LIMIT} completed tasks per day`,
    'Full task access, including priority high-value tasks',
    'Access to the Special Offers section',
    'All normal Bear Money earning functionality included',
  ],
};
