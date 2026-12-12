/**
 * Bear Money — Advertiser Service Layer
 * 
 * Provides mock-backed persistent campaign and advertiser profile management.
 * Built to cleanly swap with real REST/GraphQL APIs when the Bear Money Admin
 * and backend infrastructure are attached.
 */

import {
  AdvertiserProfile,
  Campaign,
  CampaignCategory,
  TargetCountryOption,
} from '../types/advertiser';

const STORAGE_KEY_PROFILE = 'bear_advertiser_profile';
const STORAGE_KEY_CAMPAIGNS = 'bear_advertiser_campaigns';

export const CAMPAIGN_CATEGORIES: CampaignCategory[] = [
  { id: 'fintech', name: 'Finance & Fintech', description: 'Banking, payments, crypto, investment apps' },
  { id: 'ecommerce', name: 'E-Commerce & Retail', description: 'Online stores, fashion, consumer products' },
  { id: 'mobile_apps', name: 'Mobile Apps & Utilities', description: 'Productivity, tools, communication apps' },
  { id: 'education', name: 'Education & Career', description: 'Online courses, tutoring, skill-building' },
  { id: 'entertainment', name: 'Entertainment & Gaming', description: 'Streaming, mobile games, digital media' },
  { id: 'health', name: 'Health & Wellness', description: 'Fitness apps, organic lifestyle, wellbeing' },
  { id: 'saas_tech', name: 'SaaS & Web Services', description: 'Cloud software, b2b platforms, developer tools' },
];

export const TARGET_COUNTRIES: TargetCountryOption[] = [
  { code: 'CM', name: 'Cameroon', region: 'Central Africa' },
  { code: 'NG', name: 'Nigeria', region: 'West Africa' },
  { code: 'GH', name: 'Ghana', region: 'West Africa' },
  { code: 'SN', name: 'Senegal', region: 'West Africa' },
  { code: 'CI', name: "Côte d'Ivoire", region: 'West Africa' },
  { code: 'KE', name: 'Kenya', region: 'East Africa' },
  { code: 'ZA', name: 'South Africa', region: 'West Africa' },
  { code: 'US', name: 'United States', region: 'North America' },
  { code: 'CA', name: 'Canada', region: 'North America' },
  { code: 'GB', name: 'United Kingdom', region: 'Europe' },
  { code: 'FR', name: 'France', region: 'Europe' },
  { code: 'ALL', name: 'Global / All Regions', region: 'Global' },
];

const INITIAL_PROFILE: AdvertiserProfile = {
  id: '',
  companyName: '',
  website: '',
  contactName: '',
  contactEmail: '',
  country: 'Cameroon',
  accountStatus: 'active',
  createdAt: new Date().toISOString(),
};

const SEED_CAMPAIGNS: Campaign[] = [];

class AdvertiserService {
  private profile: AdvertiserProfile;
  private campaigns: Campaign[];

  constructor() {
    this.profile = this.loadProfile();
    this.campaigns = this.loadCampaigns();
  }

  private loadProfile(): AdvertiserProfile {
    if (typeof window === 'undefined') return INITIAL_PROFILE;
    try {
      const data = localStorage.getItem(STORAGE_KEY_PROFILE);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.contactEmail === 'alex@timbercraft.io') {
          return INITIAL_PROFILE;
        }
        return parsed;
      }
      return INITIAL_PROFILE;
    } catch {
      return INITIAL_PROFILE;
    }
  }

  private saveProfile(profile: AdvertiserProfile) {
    this.profile = profile;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    } catch {
      // storage unavailable
    }
  }

  private loadCampaigns(): Campaign[] {
    if (typeof window === 'undefined') return SEED_CAMPAIGNS;
    try {
      const data = localStorage.getItem(STORAGE_KEY_CAMPAIGNS);
      if (data) {
        const list: Campaign[] = JSON.parse(data);
        // Filter out legacy mock campaigns if cached in user's browser
        return list.filter((c) => !c.id.startsWith('camp-10'));
      }
      return SEED_CAMPAIGNS;
    } catch {
      return SEED_CAMPAIGNS;
    }
  }

  private saveCampaigns(campaigns: Campaign[]) {
    this.campaigns = campaigns;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_CAMPAIGNS, JSON.stringify(campaigns));
    } catch {
      // storage unavailable
    }
  }

  public getProfile(): AdvertiserProfile {
    return { ...this.profile };
  }

  public updateProfile(updates: Partial<AdvertiserProfile>): AdvertiserProfile {
    const updated = {
      ...this.profile,
      ...updates,
    };
    this.saveProfile(updated);
    return { ...updated };
  }

  public getCampaigns(): Campaign[] {
    return [...this.campaigns];
  }

  public getCampaignById(id: string): Campaign | undefined {
    return this.campaigns.find((c) => c.id === id);
  }

  public getCategories(): CampaignCategory[] {
    return CAMPAIGN_CATEGORIES;
  }

  public getTargetCountries(): TargetCountryOption[] {
    return TARGET_COUNTRIES;
  }

  /**
   * Section 3-8: Create a campaign and submit for admin review.
   * Note: The initial status is SUBMITTED, awaiting backend/admin evaluation.
   */
  public createCampaign(data: {
    type: Campaign['type'];
    subType?: Campaign['subType'];
    title: string;
    description: string;
    category: string;
    targetCountries: string[];
    budget: number;
    currency: string;
    durationDays: number;
    startDatePreference?: string;
    endDatePreference?: string;
    incentivizedDetails?: Campaign['incentivizedDetails'];
    specialOfferDetails?: Campaign['specialOfferDetails'];
    videoAdDetails?: Campaign['videoAdDetails'];
  }): Campaign {
    const id = 'camp-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();

    // Incentivized starts in SUBMITTED (leads to IN_REVIEW)
    // Promotional starts in SUBMITTED (leads to UNDER_REVIEW)
    const newCampaign: Campaign = {
      id,
      advertiserId: this.profile.id,
      advertiserName: this.profile.companyName,
      type: data.type,
      subType: data.subType,
      title: data.title,
      description: data.description,
      category: data.category,
      targetCountries: data.targetCountries,
      budget: data.budget,
      currency: data.currency,
      durationDays: data.durationDays,
      status: 'SUBMITTED',
      createdAt: now,
      updatedAt: now,
      startDatePreference: data.startDatePreference,
      endDatePreference: data.endDatePreference,
      incentivizedDetails: data.incentivizedDetails,
      specialOfferDetails: data.specialOfferDetails,
      videoAdDetails: data.videoAdDetails,
      payment: {
        id: 'pay-' + id,
        campaignId: id,
        budgetAmount: data.budget,
        currency: data.currency,
        amountPaid: 0,
        amountSpent: 0,
        remainingBudget: data.budget,
        paymentStatus: 'PENDING',
      },
    };

    const updated = [newCampaign, ...this.campaigns];
    this.saveCampaigns(updated);
    return newCampaign;
  }

  /**
   * Section 14: Resubmit promotional campaign with revisions
   */
  public resubmitCampaign(id: string, updates: Partial<Campaign>): Campaign | null {
    const idx = this.campaigns.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const existing = this.campaigns[idx];
    const updated: Campaign = {
      ...existing,
      ...updates,
      status: 'SUBMITTED', // Return to SUBMITTED -> UNDER_REVIEW
      updatedAt: new Date().toISOString(),
    };

    const nextList = [...this.campaigns];
    nextList[idx] = updated;
    this.saveCampaigns(nextList);
    return updated;
  }

  /**
   * Section 11: Incentivized Proposal Approval
   * When advertiser accepts Bear Money proposal:
   * WAITING_FOR_RESPONSE -> PUBLISHED (or APPROVED for publication window)
   */
  public approveProposal(id: string): Campaign | null {
    const idx = this.campaigns.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const existing = this.campaigns[idx];
    if (existing.status !== 'WAITING_FOR_RESPONSE') return null;

    const updated: Campaign = {
      ...existing,
      status: 'PUBLISHED',
      updatedAt: new Date().toISOString(),
    };

    const nextList = [...this.campaigns];
    nextList[idx] = updated;
    this.saveCampaigns(nextList);
    return updated;
  }

  /**
   * Section 11: Incentivized Proposal Change Request
   * Keeps campaign in response workflow and logs communication for admin
   */
  public requestProposalChanges(id: string, advertiserNote: string): Campaign | null {
    const idx = this.campaigns.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const existing = this.campaigns[idx];
    const updated: Campaign = {
      ...existing,
      status: 'IN_REVIEW', // returned to admin for economic re-evaluation
      updatedAt: new Date().toISOString(),
      incentivizedDetails: existing.incentivizedDetails
        ? {
            ...existing.incentivizedDetails,
            proposalNote: `Advertiser Requested Changes: "${advertiserNote}"`,
          }
        : undefined,
    };

    const nextList = [...this.campaigns];
    nextList[idx] = updated;
    this.saveCampaigns(nextList);
    return updated;
  }

  public getDashboardMetrics() {
    const total = this.campaigns.length;
    const active = this.campaigns.filter((c) => c.status === 'PUBLISHED').length;
    const underReview = this.campaigns.filter((c) => c.status === 'UNDER_REVIEW' || c.status === 'IN_REVIEW' || c.status === 'SUBMITTED').length;
    const waitingResponse = this.campaigns.filter((c) => c.status === 'WAITING_FOR_RESPONSE').length;
    const resubmit = this.campaigns.filter((c) => c.status === 'RESUBMIT').length;
    const published = active;
    
    // Remaining budget across non-completed campaigns
    const remainingBudgetMap: Record<string, number> = {};
    this.campaigns.forEach((c) => {
      const rem = c.payment?.remainingBudget ?? c.budget;
      const curr = c.currency || 'USD';
      remainingBudgetMap[curr] = (remainingBudgetMap[curr] || 0) + rem;
    });

    return {
      total,
      active,
      underReview,
      waitingResponse,
      resubmit,
      published,
      remainingBudgetMap,
    };
  }

  public resetDemoData() {
    this.saveProfile(INITIAL_PROFILE);
    this.saveCampaigns(SEED_CAMPAIGNS);
  }
}

export const advertiserService = new AdvertiserService();
