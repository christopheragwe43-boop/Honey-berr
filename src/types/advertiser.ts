/**
 * Bear Money — Advertiser Portal Data Models & Contracts
 * 
 * Clean separation of concern:
 * - INCENTIVIZED: Microtasks (DRAFT -> SUBMITTED -> IN_REVIEW -> WAITING_FOR_RESPONSE -> PUBLISHED / REJECTED)
 * - PROMOTIONAL: Special Offers & Video Ads (DRAFT -> SUBMITTED -> UNDER_REVIEW -> RESUBMIT / APPROVED / PUBLISHED / REJECTED)
 * 
 * Designed for future authoritative Bear Money Admin Dashboard integration.
 */

export type CampaignType = 'INCENTIVIZED' | 'PROMOTIONAL';

export type PromotionalSubType = 'SPECIAL_OFFER' | 'VIDEO_AD';

export type CampaignStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'          // Promotional
  | 'IN_REVIEW'             // Incentivized
  | 'WAITING_FOR_RESPONSE'   // Incentivized waiting for advertiser to accept admin reward proposal
  | 'RESUBMIT'              // Promotional admin requested fixes
  | 'APPROVED'              // Promotional approved
  | 'PUBLISHED'             // Active in feed
  | 'REJECTED'              // Rejected by admin with reason
  | 'PAUSED'
  | 'COMPLETED';

export interface AdvertiserProfile {
  id: string;
  companyName: string;
  website: string;
  contactName: string;
  contactEmail: string;
  country: string;
  accountStatus: 'active' | 'pending_verification' | 'suspended';
  createdAt: string;
}

export interface IncentivizedDetails {
  requiredAction: string;
  destinationUrl: string;
  targetQuantity?: number;
  durationDays: number;
  additionalInstructions?: string;
  supportingMaterialsUrl?: string;
  // Economics split:
  platformFeePercent?: number; // 20%
  platformFeeCoins?: number;
  completersPoolCoins?: number; // 80%
  // Proposal received from Bear Money Admin review (authoritative):
  proposedRewardCoins?: number;
  estimatedCompletions?: number;
  actualCompletions?: number;
  proposalNote?: string;
  proposalDate?: string;
}

export interface SpecialOfferDetails {
  offerTitle: string;
  appName: string;
  offerUrl: string;
  userBenefit: string; // Required (e.g. "50% off first month", "Free trial")
  offerDescription: string;
  promotionalImageUrl?: string;
  impressionsBooked?: number;
  cpmRateUsd?: number;
}

export interface VideoAdDetails {
  brandName: string;
  videoUrl: string;
  destinationUrl: string;
  videoDurationSeconds?: number;
  videoThumbnail?: string;
  impressionsBooked?: number;
  cpmRateUsd?: number;
}

export interface CampaignReview {
  reviewMessage?: string;
  rejectionReason?: string;
  requestedChanges?: string[];
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface CampaignPayment {
  id: string;
  campaignId: string;
  budgetAmount: number;
  currency: string;
  amountPaid: number;
  amountSpent: number;
  remainingBudget: number;
  paymentStatus: 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  paymentDate?: string;
  transactionId?: string;
}

export interface Campaign {
  id: string;
  advertiserId: string;
  advertiserName: string;
  type: CampaignType;
  subType?: PromotionalSubType;
  title: string;
  description: string;
  category: string;
  targetCountries: string[];
  budget: number;
  currency: string;
  durationDays: number;
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
  startDatePreference?: string;
  endDatePreference?: string;
  
  // Type-specific payloads:
  incentivizedDetails?: IncentivizedDetails;
  specialOfferDetails?: SpecialOfferDetails;
  videoAdDetails?: VideoAdDetails;

  // Admin audit / review details:
  review?: CampaignReview;
  payment?: CampaignPayment;
}

export interface CampaignCategory {
  id: string;
  name: string;
  description: string;
}

export interface TargetCountryOption {
  code: string;
  name: string;
  region: 'West Africa' | 'Central Africa' | 'East Africa' | 'North America' | 'Europe' | 'Global';
}
