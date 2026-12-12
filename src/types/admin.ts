/**
 * Bear Money — Admin Panel Data Types & Contracts
 * Role-Based Access Control, Auditing, Financial Ledger & Campaign Review
 */

import { Campaign, CampaignType, PromotionalSubType, CampaignStatus } from './advertiser';
import { UserProfile, PaymentMethodType, WithdrawalState } from './index';

export type UserRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN' | 'SUPPORT' | 'FINANCE';

export type UserAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: UserAccountStatus;
  country: string;
  coinsBalance: number;
  lifetimeCoinsEarned: number;
  weeklyCoinsEarned?: number;
  monthlyCoinsEarned?: number;
  yearlyCoinsEarned?: number;
  lifetimeCashWithdrawn: number;
  completedTasksCount: number;
  joinedAt: number;
  lastActiveAt: number;
  trustScore: number;
  xp?: number;
  raffleTickets?: number;
  suspendReason?: string;
}

export type AdminTabId =
  | 'dashboard'
  | 'users'
  | 'campaigns'
  | 'tasks'
  | 'watch_ads'
  | 'special_offers'
  | 'withdrawals'
  | 'ledger'
  | 'finances'
  | 'reports'
  | 'settings'
  | 'audit_log';

export interface CampaignEconomicsProposalInput {
  campaignId: string;
  proposedRewardCoins: number;
  estimatedCompletions: number;
  durationDays: number;
  eligibilityRestrictions?: string;
  adminReviewNotes: string;
}

export interface CampaignActivityItem {
  id: string;
  campaignId: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  message?: string;
}

export interface AdminAuditLogEntry {
  id: string;
  timestamp: number;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: 'USER' | 'CAMPAIGN' | 'WITHDRAWAL' | 'SETTINGS' | 'FINANCE' | 'TASK';
  targetId: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
}

export interface AdminSettings {
  coinUsdRate: number;
  rewardRuleVersion: string;
  minTaskPayoutUsd: number;
  maxTaskRewardCoins: number;
  minWithdrawalCoins: number;
  withdrawalFeePercent: number;
  withdrawalDays: string[];
  supportedPaymentProviders: string[];
  supportedCountries: string[];
  dailyTaskLimitFree: number;
  dailyTaskLimitPlus: number;
  dailyTaskLimitPremium: number;
  maintenanceMode: boolean;
  minCampaignBudgetUsd: number;
  maxCampaignBudgetUsd: number;
  minCampaignDurationDays: number;
  maxCampaignDurationDays: number;
}

export interface FinancialMetrics {
  campaignRevenueUsd: number;
  promotionalRevenueUsd: number;
  platformFeesUsd: number;
  grossRevenueUsd: number;

  outstandingUserCoins: number;
  outstandingUserLiabilitiesUsd: number;
  pendingWithdrawalsCoins: number;
  pendingWithdrawalsUsd: number;

  userRewardsCostUsd: number;
  paymentProcessingCostsUsd: number;
  adNetworkCostsUsd: number;
  refundsUsd: number;
  totalCostsUsd: number;

  netPlatformMarginUsd: number;
  netMarginPercentage: number;
}

export interface SpecialOfferItem {
  id: string;
  offerName: string;
  partnerName: string;
  description: string;
  userBenefit: string;
  destinationUrl: string;
  imageUrl?: string;
  targetCountries: string[];
  status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'EXPIRED' | 'REJECTED';
  startDate: string;
  endDate: string;
  clicksCount: number;
  createdAt: string;
}

export interface AdNetworkItem {
  id: string;
  name: string;
  providerType: 'HILTOPADS' | 'OTHER_NETWORK' | 'DIRECT_ADVERTISER';
  status: 'ACTIVE' | 'PAUSED' | 'MAINTENANCE';
  targetCountries: string[];
  totalImpressions: number;
  completedViews: number;
  clicks: number;
  rewardEventsCount: number;
  cpmRateUsd: number;
  notes?: string;
}

export interface ReportSummaryItem {
  period: string;
  newUsersCount: number;
  tasksCompletedCount: number;
  honeyCoinsIssued: number;
  withdrawalsVolumeUsd: number;
  campaignRevenueUsd: number;
  netMarginUsd: number;
}
