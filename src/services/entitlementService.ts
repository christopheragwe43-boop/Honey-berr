/**
 * Bear Money Subscription Entitlement Service
 * Centralizes access control, task capacity limits, and advertising experience rules.
 */

import { SubscriptionPlan, SubscriptionEntitlements } from '../types/subscription';
import { SUBSCRIPTION_ENTITLEMENTS } from '../config/subscriptionConfig';

export class EntitlementService {
  /**
   * Retrieves the full entitlement profile for a subscription plan.
   */
  public static getSubscriptionEntitlements(plan: SubscriptionPlan): SubscriptionEntitlements {
    return SUBSCRIPTION_ENTITLEMENTS[plan] || SUBSCRIPTION_ENTITLEMENTS.FREE;
  }

  /**
   * Section 6: Validates if user has remaining daily task capacity.
   * Based on verified completed tasks today, NOT mere views or client counters.
   */
  public static canCompleteTask(
    plan: SubscriptionPlan,
    completedTasksToday: number
  ): {
    allowed: boolean;
    limit: number;
    completed: number;
    remaining: number;
    reason?: string;
  } {
    const entitlements = this.getSubscriptionEntitlements(plan);
    const limit = entitlements.dailyTaskLimit;
    const remaining = Math.max(0, limit - completedTasksToday);

    if (completedTasksToday >= limit) {
      return {
        allowed: false,
        limit,
        completed: completedTasksToday,
        remaining: 0,
        reason: `Daily task limit reached (${completedTasksToday}/${limit} tasks completed today for ${plan} plan). Limit resets at midnight.`,
      };
    }

    return {
      allowed: true,
      limit,
      completed: completedTasksToday,
      remaining,
    };
  }

  /**
   * Checks whether plan entitles access to higher-value opportunities.
   */
  public static hasHighValueTaskAccess(plan: SubscriptionPlan): boolean {
    return this.getSubscriptionEntitlements(plan).highValueTasks;
  }

  /**
   * Checks whether plan entitles access to Special Offers.
   */
  public static hasSpecialOffersAccess(plan: SubscriptionPlan): boolean {
    return this.getSubscriptionEntitlements(plan).specialOffers;
  }

  /**
   * Section 8: Advertising experience level.
   */
  public static getAdExperience(plan: SubscriptionPlan): {
    intrusiveAds: boolean | 'reduced';
    description: string;
  } {
    switch (plan) {
      case 'PREMIUM':
        return {
          intrusiveAds: false,
          description: 'No intrusive ads. Light navigation & sponsor banners only.',
        };
      case 'PLUS':
        return {
          intrusiveAds: 'reduced',
          description: 'Approximately 70–80% fewer intrusive ads.',
        };
      case 'FREE':
      default:
        return {
          intrusiveAds: true,
          description: 'Standard advertising experience.',
        };
    }
  }
}
