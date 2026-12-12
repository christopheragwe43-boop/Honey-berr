/**
 * Bear Money Subscription Data Model & Types
 * Defined per the Bear Money Subscription System Implementation Specification.
 */

export type SubscriptionPlan = 'FREE' | 'PLUS' | 'PREMIUM';

export type SubscriptionStatus =
  | 'ACTIVE'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'PENDING'
  | 'PAYMENT_FAILED';

export interface UserSubscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currency: string;
  price: number;
  billingRegion: string;
  startedAt: number;
  expiresAt: number;
  cancelledAt?: number;
  provider: string;
  providerSubscriptionId?: string;
  createdAt: number;
  updatedAt: number;
}

export type SubscriptionEventType =
  | 'SUBSCRIPTION_PURCHASE'
  | 'SUBSCRIPTION_RENEWAL'
  | 'SUBSCRIPTION_EXPIRATION'
  | 'SUBSCRIPTION_CANCELLATION'
  | 'SUBSCRIPTION_PAYMENT_FAILED'
  | 'SUBSCRIPTION_REFUND';

export interface SubscriptionLedgerItem {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  amount: number;
  currency: string;
  billingRegion: string;
  eventType: SubscriptionEventType;
  provider: string;
  providerTransactionId?: string;
  createdAt: number;
  note?: string;
}

export interface SubscriptionEntitlements {
  plan: SubscriptionPlan;
  dailyTaskLimit: number; // 10 for FREE, 30 for PLUS, 100 for PREMIUM
  intrusiveAds: boolean | 'reduced'; // true for FREE, 'reduced' for PLUS, false for PREMIUM
  highValueTasks: boolean; // standard for FREE, true for PLUS & PREMIUM
  specialOffers: boolean; // standard for FREE, true for PLUS & PREMIUM
}
