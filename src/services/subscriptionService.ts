/**
 * Bear Money Core Subscription Service
 * Implements authoritative plan resolution, lifecycle state flow, ledger accounting, and daily task limits.
 */

import {
  SubscriptionPlan,
  SubscriptionStatus,
  UserSubscription,
  SubscriptionLedgerItem,
  SubscriptionEventType,
} from '../types/subscription';
import {
  DEFAULT_BILLING_REGION,
  SUBSCRIPTION_DURATION_DAYS,
} from '../config/subscriptionConfig';
import { PricingService } from './pricingService';
import { EntitlementService } from './entitlementService';
import { geoService } from './geoService';
import {
  activeSubscriptionPaymentProvider,
  SubscriptionPaymentProvider,
} from './subscriptionPaymentProvider';

const STORAGE_KEY_SUBSCRIPTION = 'bear_user_subscription';
const STORAGE_KEY_LEDGER = 'bear_subscription_ledger';
const STORAGE_KEY_REGION = 'bear_billing_region';
const STORAGE_KEY_COMPLETED_TODAY = 'bear_today_completed_tasks';

export class SubscriptionService {
  private subscription: UserSubscription | null = null;
  private ledger: SubscriptionLedgerItem[] = [];
  private billingRegion: string = DEFAULT_BILLING_REGION;
  private paymentProvider: SubscriptionPaymentProvider = activeSubscriptionPaymentProvider;

  constructor() {
    this.subscription = this.load<UserSubscription | null>(STORAGE_KEY_SUBSCRIPTION, null);
    this.ledger = this.load<SubscriptionLedgerItem[]>(STORAGE_KEY_LEDGER, []);
    
    // Check if manual override exists; if not, use IP detected region
    const savedRegion = this.load<string | null>(STORAGE_KEY_REGION, null);
    if (savedRegion) {
      this.billingRegion = savedRegion;
    } else {
      this.billingRegion = geoService.getGeoInfo().resolvedBillingRegion;
    }

    // Auto-detect country by IP in background if in browser
    if (typeof window !== 'undefined') {
      geoService.detectCountryFromIp().then((geo) => {
        if (!localStorage.getItem(STORAGE_KEY_REGION)) {
          this.billingRegion = geo.resolvedBillingRegion;
        }
      });
    }
  }

  private load<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }

  private save<T>(key: string, val: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Storage quota
    }
  }

  /**
   * Section 5: Authoritative Effective Plan Resolution
   * Checks expiration and status transitions before returning plan.
   */
  public getUserSubscriptionPlan(userId?: string): SubscriptionPlan {
    if (!this.subscription) {
      return 'FREE';
    }

    const now = Date.now();

    // Expired check (Section 11)
    if (now >= this.subscription.expiresAt) {
      if (this.subscription.status === 'ACTIVE' || this.subscription.status === 'CANCELLED') {
        this.subscription.status = 'EXPIRED';
        this.subscription.updatedAt = now;
        this.save(STORAGE_KEY_SUBSCRIPTION, this.subscription);

        this.recordLedgerEvent({
          userId: this.subscription.userId,
          plan: this.subscription.plan,
          amount: 0,
          currency: this.subscription.currency,
          billingRegion: this.subscription.billingRegion,
          eventType: 'SUBSCRIPTION_EXPIRATION',
          provider: this.subscription.provider,
          note: `Plan ${this.subscription.plan} reached expiration date and downgraded to FREE.`,
        });
      }
      return 'FREE';
    }

    // Active or Cancelled (remains active until expiresAt per Section 11)
    if (this.subscription.status === 'ACTIVE' || this.subscription.status === 'CANCELLED') {
      return this.subscription.plan;
    }

    return 'FREE';
  }

  public getUserSubscription(): UserSubscription | null {
    // Refresh expiration state
    this.getUserSubscriptionPlan();
    return this.subscription ? { ...this.subscription } : null;
  }

  public getSubscriptionLedger(): SubscriptionLedgerItem[] {
    return [...this.ledger];
  }

  public getBillingRegion(): string {
    return this.billingRegion;
  }

  public setBillingRegion(regionCode: string): void {
    this.billingRegion = regionCode.toUpperCase().trim();
    this.save(STORAGE_KEY_REGION, this.billingRegion);
  }

  /**
   * Section 12: Maintain an immutable subscription ledger.
   */
  private recordLedgerEvent(item: Omit<SubscriptionLedgerItem, 'id' | 'createdAt'>): SubscriptionLedgerItem {
    const entry: SubscriptionLedgerItem = {
      id: `sub_evt_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: Date.now(),
      ...item,
    };
    this.ledger.unshift(entry);
    this.save(STORAGE_KEY_LEDGER, this.ledger);
    return entry;
  }

  /**
   * Section 10 & 11: Backend-verified subscription purchase flow.
   * Does NOT activate Plus/Premium until payment verification succeeds.
   */
  public async subscribeToPlan(
    plan: SubscriptionPlan,
    userId: string = 'usr_bear_9824',
    customRegion?: string
  ): Promise<{
    success: boolean;
    subscription?: UserSubscription;
    error?: string;
  }> {
    const region = customRegion || this.billingRegion;
    const pricing = PricingService.getRegionalPricing(region);
    const priceAmount = pricing.plans[plan];

    if (plan === 'FREE') {
      // Downgrade to FREE
      if (this.subscription && this.subscription.status === 'ACTIVE') {
        this.cancelSubscription('User selected Free plan');
      }
      return { success: true };
    }

    // Step 1: Initiate payment with payment provider
    const initRes = await this.paymentProvider.initiateSubscription({
      userId,
      plan,
      amount: priceAmount,
      currency: pricing.currency,
      billingRegion: region,
    });

    if (!initRes.success) {
      this.recordLedgerEvent({
        userId,
        plan,
        amount: priceAmount,
        currency: pricing.currency,
        billingRegion: region,
        eventType: 'SUBSCRIPTION_PAYMENT_FAILED',
        provider: this.paymentProvider.name,
        providerTransactionId: initRes.providerTransactionId,
        note: `Payment initiation failed: ${initRes.message}`,
      });
      return { success: false, error: initRes.message || 'Payment initiation failed' };
    }

    // Step 2: Backend verifies payment confirmation from provider
    const verifyRes = await this.paymentProvider.verifyPayment(initRes.providerSubscriptionId);

    if (!verifyRes.verified || verifyRes.status !== 'ACTIVE') {
      this.recordLedgerEvent({
        userId,
        plan,
        amount: priceAmount,
        currency: pricing.currency,
        billingRegion: region,
        eventType: 'SUBSCRIPTION_PAYMENT_FAILED',
        provider: this.paymentProvider.name,
        providerTransactionId: initRes.providerTransactionId,
        note: `Payment verification failed: ${verifyRes.failureReason || 'Not verified'}`,
      });
      return { success: false, error: 'Payment could not be verified by provider.' };
    }

    // Step 3: Verified - Activate Subscription
    const now = Date.now();
    const expiresAt = now + SUBSCRIPTION_DURATION_DAYS * 24 * 60 * 60 * 1000;

    const newSub: UserSubscription = {
      id: `sub_${now}_${Math.floor(1000 + Math.random() * 9000)}`,
      userId,
      plan,
      status: 'ACTIVE',
      currency: pricing.currency,
      price: priceAmount,
      billingRegion: region,
      startedAt: now,
      expiresAt,
      provider: this.paymentProvider.name,
      providerSubscriptionId: initRes.providerSubscriptionId,
      createdAt: now,
      updatedAt: now,
    };

    this.subscription = newSub;
    this.save(STORAGE_KEY_SUBSCRIPTION, this.subscription);

    // Record purchase in ledger
    this.recordLedgerEvent({
      userId,
      plan,
      amount: priceAmount,
      currency: pricing.currency,
      billingRegion: region,
      eventType: 'SUBSCRIPTION_PURCHASE',
      provider: this.paymentProvider.name,
      providerTransactionId: initRes.providerTransactionId,
      note: `Subscribed to ${plan} (${PricingService.formatSubscriptionPrice(plan, region)})`,
    });

    return { success: true, subscription: { ...this.subscription } };
  }

  /**
   * Section 11: Cancellation flow.
   * Plan remains active until expiresAt, then downgrades to FREE.
   */
  public cancelSubscription(reason?: string): { success: boolean; subscription?: UserSubscription } {
    if (!this.subscription || this.subscription.status !== 'ACTIVE') {
      return { success: false };
    }

    const now = Date.now();
    this.subscription.status = 'CANCELLED';
    this.subscription.cancelledAt = now;
    this.subscription.updatedAt = now;

    this.save(STORAGE_KEY_SUBSCRIPTION, this.subscription);

    this.recordLedgerEvent({
      userId: this.subscription.userId,
      plan: this.subscription.plan,
      amount: 0,
      currency: this.subscription.currency,
      billingRegion: this.subscription.billingRegion,
      eventType: 'SUBSCRIPTION_CANCELLATION',
      provider: this.subscription.provider,
      providerTransactionId: this.subscription.providerSubscriptionId,
      note: reason || 'User requested subscription cancellation. Active until end of billing cycle.',
    });

    return { success: true, subscription: { ...this.subscription } };
  }

  /**
   * Section 6: Evaluates completed task counts today from verified storage/history.
   */
  public getTodayCompletedTaskCount(userId?: string): number {
    const todayStr = new Date().toISOString().slice(0, 10);
    const records = this.load<{ date: string; count: number }>(STORAGE_KEY_COMPLETED_TODAY, {
      date: todayStr,
      count: 0,
    });

    if (records.date !== todayStr) {
      return 0;
    }
    return records.count;
  }

  public incrementTodayCompletedTaskCount(): void {
    const todayStr = new Date().toISOString().slice(0, 10);
    const records = this.load<{ date: string; count: number }>(STORAGE_KEY_COMPLETED_TODAY, {
      date: todayStr,
      count: 0,
    });

    const newCount = records.date === todayStr ? records.count + 1 : 1;
    this.save(STORAGE_KEY_COMPLETED_TODAY, { date: todayStr, count: newCount });
  }

  /**
   * Validates if user is allowed to complete another task today.
   */
  public canUserCompleteTask(userId?: string): {
    allowed: boolean;
    plan: SubscriptionPlan;
    limit: number;
    completed: number;
    remaining: number;
    reason?: string;
  } {
    const plan = this.getUserSubscriptionPlan(userId);
    const completedToday = this.getTodayCompletedTaskCount(userId);
    const check = EntitlementService.canCompleteTask(plan, completedToday);

    return {
      ...check,
      plan,
    };
  }

  /**
   * Direct payment provider injection for testing
   */
  public setPaymentProvider(provider: SubscriptionPaymentProvider): void {
    this.paymentProvider = provider;
  }
}

export const subscriptionService = new SubscriptionService();
