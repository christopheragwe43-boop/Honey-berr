/**
 * Bear Money — Authoritative Admin Service Layer
 * Server-authoritative logic for administrative data, RBAC authorization,
 * immutable audit logging, financial ledger integrity, campaign economics review,
 * and payout management.
 */

import {
  UserRole,
  UserAccountStatus,
  AdminUserRecord,
  CampaignEconomicsProposalInput,
  CampaignActivityItem,
  AdminAuditLogEntry,
  AdminSettings,
  FinancialMetrics,
  SpecialOfferItem,
  AdNetworkItem,
  ReportSummaryItem,
} from '../types/admin';
import { Campaign, CampaignStatus, CampaignType } from '../types/advertiser';
import { PayoutTransaction, ActivityLedgerItem, Task } from '../types/index';
import { storageService, COIN_USD_RATE, REWARD_RULE_VERSION } from './storageService';
import { advertiserService } from './advertiserService';
import { calculateHoneyCoins } from './rewardEngine';
import { auth, syncUserToFirestore, syncAuditLogToFirestore, syncWithdrawalToFirestore, syncLedgerToFirestore } from './firebase';

export const PRIMARY_ADMIN_EMAIL = 'matutechrisan@gmail.com';

const STORAGE_KEY_ADMIN_USERS = 'bear_admin_users_db';
const STORAGE_KEY_AUDIT_LOG = 'bear_admin_audit_log';
const STORAGE_KEY_ADMIN_SETTINGS = 'bear_admin_settings';
const STORAGE_KEY_SPECIAL_OFFERS = 'bear_admin_special_offers';
const STORAGE_KEY_AD_NETWORKS = 'bear_admin_ad_networks';
const STORAGE_KEY_CAMPAIGN_ACTIVITIES = 'bear_admin_campaign_activities';

// Initial database users with realistic user records and segregated earnings
const SEED_ADMIN_USERS: AdminUserRecord[] = [
  {
    id: 'usr_admin_primary',
    name: 'Administrator',
    email: PRIMARY_ADMIN_EMAIL,
    role: 'ADMIN',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 0,
    lifetimeCoinsEarned: 0,
    weeklyCoinsEarned: 0,
    monthlyCoinsEarned: 0,
    yearlyCoinsEarned: 0,
    lifetimeCashWithdrawn: 0,
    completedTasksCount: 0,
    joinedAt: Date.now() - 86400000 * 60,
    lastActiveAt: Date.now(),
    trustScore: 100,
  },
  {
    id: 'usr_cm_brenda',
    name: 'Brenda Ngum',
    email: 'brenda.ngum@gmail.com',
    phone: '+237677894512',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 22500, // Current unspent balance: 13,500 XAF
    lifetimeCoinsEarned: 120000, // Total lifetime earned: 72,000 XAF
    weeklyCoinsEarned: 14500, // Weekly earnings (Protagonist): 8,700 XAF
    monthlyCoinsEarned: 48000, // Monthly earnings: 28,800 XAF
    yearlyCoinsEarned: 120000, // Yearly earnings: 72,000 XAF
    lifetimeCashWithdrawn: 97500, // Cash withdrawn over time
    completedTasksCount: 142,
    joinedAt: Date.now() - 86400000 * 45,
    lastActiveAt: Date.now() - 3600000 * 2,
    trustScore: 98,
    xp: 2400,
  },
  {
    id: 'usr_cm_emmanuel',
    name: 'Emmanuel Tabi',
    email: 'emmanuel.tabi@yahoo.com',
    phone: '+237699120485',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 14200, // Current unspent balance: 8,520 XAF
    lifetimeCoinsEarned: 85000, // Total lifetime earned: 51,000 XAF
    weeklyCoinsEarned: 9800, // Weekly earnings (Protagonist): 5,880 XAF
    monthlyCoinsEarned: 32500, // Monthly earnings: 19,500 XAF
    yearlyCoinsEarned: 85000, // Yearly earnings: 51,000 XAF
    lifetimeCashWithdrawn: 70800,
    completedTasksCount: 96,
    joinedAt: Date.now() - 86400000 * 38,
    lastActiveAt: Date.now() - 3600000 * 5,
    trustScore: 95,
    xp: 1800,
  },
  {
    id: 'usr_cm_christelle',
    name: 'Christelle Fotso',
    email: 'christelle.fotso@outlook.com',
    phone: '+237651039824',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 18200, // Current unspent balance: 10,920 XAF
    lifetimeCoinsEarned: 142000, // Total lifetime earned: 85,200 XAF
    weeklyCoinsEarned: 18200, // Weekly earnings (Protagonist): 10,920 XAF (Highest this week!)
    monthlyCoinsEarned: 56000, // Monthly earnings: 33,600 XAF
    yearlyCoinsEarned: 142000, // Yearly earnings: 85,200 XAF
    lifetimeCashWithdrawn: 123800,
    completedTasksCount: 168,
    joinedAt: Date.now() - 86400000 * 52,
    lastActiveAt: Date.now() - 1800000,
    trustScore: 99,
    xp: 3100,
  },
  {
    id: 'usr_cm_kevin',
    name: 'Kevin Ashu',
    email: 'kevin.ashu@gmail.com',
    phone: '+237670119283',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 7400, // Current unspent balance: 4,440 XAF
    lifetimeCoinsEarned: 68000, // Total lifetime earned: 40,800 XAF
    weeklyCoinsEarned: 7400, // Weekly earnings (Protagonist): 4,440 XAF
    monthlyCoinsEarned: 24000, // Monthly earnings: 14,400 XAF
    yearlyCoinsEarned: 68000, // Yearly earnings: 40,800 XAF
    lifetimeCashWithdrawn: 60600,
    completedTasksCount: 82,
    joinedAt: Date.now() - 86400000 * 25,
    lastActiveAt: Date.now() - 3600000 * 12,
    trustScore: 92,
    xp: 1250,
  },
  {
    id: 'usr_cm_arlette',
    name: 'Arlette Mbarga',
    email: 'arlette.mbarga@gmail.com',
    phone: '+237691882341',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 16800, // Current unspent balance: 10,080 XAF
    lifetimeCoinsEarned: 94000, // Total lifetime earned: 56,400 XAF
    weeklyCoinsEarned: 11300, // Weekly earnings (Protagonist): 6,780 XAF
    monthlyCoinsEarned: 39000, // Monthly earnings: 23,400 XAF
    yearlyCoinsEarned: 94000, // Yearly earnings: 56,400 XAF
    lifetimeCashWithdrawn: 77200,
    completedTasksCount: 114,
    joinedAt: Date.now() - 86400000 * 40,
    lastActiveAt: Date.now() - 3600000 * 4,
    trustScore: 97,
    xp: 1950,
  },
  {
    id: 'usr_cm_samuel',
    name: 'Samuel Nfor',
    email: 'samuel.nfor@gmail.com',
    phone: '+237678330192',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 21000, // Current unspent balance: 12,600 XAF
    lifetimeCoinsEarned: 110000, // Total lifetime earned: 66,000 XAF
    weeklyCoinsEarned: 15600, // Weekly earnings (Protagonist): 9,360 XAF
    monthlyCoinsEarned: 52000, // Monthly earnings: 31,200 XAF
    yearlyCoinsEarned: 110000, // Yearly earnings: 66,000 XAF
    lifetimeCashWithdrawn: 89000,
    completedTasksCount: 135,
    joinedAt: Date.now() - 86400000 * 35,
    lastActiveAt: Date.now() - 3600000 * 1,
    trustScore: 96,
    xp: 2200,
  },
  {
    id: 'usr_cm_amina',
    name: 'Amina Bello',
    email: 'amina.bello@gmail.com',
    phone: '+237698004123',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Cameroon',
    coinsBalance: 6200, // Current unspent balance: 3,720 XAF
    lifetimeCoinsEarned: 44000, // Total lifetime earned: 26,400 XAF
    weeklyCoinsEarned: 6200, // Weekly earnings (Protagonist): 3,720 XAF
    monthlyCoinsEarned: 19500, // Monthly earnings: 11,700 XAF
    yearlyCoinsEarned: 44000, // Yearly earnings: 26,400 XAF
    lifetimeCashWithdrawn: 37800,
    completedTasksCount: 58,
    joinedAt: Date.now() - 86400000 * 20,
    lastActiveAt: Date.now() - 3600000 * 8,
    trustScore: 94,
    xp: 980,
  },
  {
    id: 'usr_ng_david',
    name: 'David Oladipo',
    email: 'david.oladipo@gmail.com',
    phone: '+2348039281726',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Nigeria',
    coinsBalance: 19500, // Current unspent balance: 11,700 XAF eq
    lifetimeCoinsEarned: 96000, // Total lifetime earned: 57,600 XAF eq
    weeklyCoinsEarned: 12000, // Weekly earnings (Protagonist): 7,200 XAF eq
    monthlyCoinsEarned: 41000, // Monthly earnings: 24,600 XAF eq
    yearlyCoinsEarned: 96000, // Yearly earnings: 57,600 XAF eq
    lifetimeCashWithdrawn: 76500,
    completedTasksCount: 119,
    joinedAt: Date.now() - 86400000 * 30,
    lastActiveAt: Date.now() - 3600000 * 3,
    trustScore: 95,
    xp: 1850,
  },
  {
    id: 'usr_gh_kofi',
    name: 'Kofi Mensah',
    email: 'kofi.mensah@gmail.com',
    phone: '+233244890123',
    role: 'USER',
    status: 'ACTIVE',
    country: 'Ghana',
    coinsBalance: 11400, // Current unspent balance: 6,840 XAF eq
    lifetimeCoinsEarned: 72000, // Total lifetime earned: 43,200 XAF eq
    weeklyCoinsEarned: 8900, // Weekly earnings (Protagonist): 5,340 XAF eq
    monthlyCoinsEarned: 28000, // Monthly earnings: 16,800 XAF eq
    yearlyCoinsEarned: 72000, // Yearly earnings: 43,200 XAF eq
    lifetimeCashWithdrawn: 60600,
    completedTasksCount: 88,
    joinedAt: Date.now() - 86400000 * 28,
    lastActiveAt: Date.now() - 3600000 * 6,
    trustScore: 93,
    xp: 1350,
  },
];

const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  coinUsdRate: COIN_USD_RATE, // 1000 coins = $1.00
  rewardRuleVersion: REWARD_RULE_VERSION,
  minTaskPayoutUsd: 0.002,
  maxTaskRewardCoins: 300,
  minWithdrawalCoins: 2000,
  withdrawalFeePercent: 2,
  withdrawalDays: ['Wednesday', 'Saturday'],
  supportedPaymentProviders: ['MTN Mobile Money', 'Orange Money', 'Airtm', 'PayPal', 'Crypto (Solana/TRON)'],
  supportedCountries: ['Cameroon', 'Nigeria', 'Ghana', 'Senegal', "Côte d'Ivoire", 'Kenya', 'Global'],
  dailyTaskLimitFree: 10,
  dailyTaskLimitPlus: 30,
  dailyTaskLimitPremium: 100,
  maintenanceMode: false,
  minCampaignBudgetUsd: 25,
  maxCampaignBudgetUsd: 50000,
  minCampaignDurationDays: 3,
  maxCampaignDurationDays: 90,
};

const SEED_SPECIAL_OFFERS: SpecialOfferItem[] = [
  {
    id: 'offer-1',
    offerName: 'NomadVault Cloud Storage 100GB Free Trial',
    partnerName: 'NomadVault Systems',
    description: 'Zero-knowledge encrypted cloud storage for remote developers and creators.',
    userBenefit: 'Free 30-Day Pro Trial + 100GB Storage without credit card requirement.',
    destinationUrl: 'https://nomadvault.cloud/bearmoney-trial',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80',
    targetCountries: ['CM', 'NG', 'GH', 'ALL'],
    status: 'PUBLISHED',
    startDate: '2026-10-01',
    endDate: '2026-11-01',
    clicksCount: 342,
    createdAt: '2026-10-01T08:00:00Z',
  },
  {
    id: 'offer-2',
    offerName: 'SendWave Zero-Fee Cross-Border Transfers',
    partnerName: 'SendWave Africa',
    description: 'Instant zero-fee remittance from diaspora into MTN & Orange Money wallets.',
    userBenefit: 'Zero transaction fees on first 3 remittances with promo code BEARMONEY.',
    destinationUrl: 'https://sendwave.com/promo/bearmoney',
    imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&q=80',
    targetCountries: ['CM', 'SN', 'CI'],
    status: 'PUBLISHED',
    startDate: '2026-09-15',
    endDate: '2026-10-31',
    clicksCount: 519,
    createdAt: '2026-09-15T12:00:00Z',
  },
  {
    id: 'offer-3',
    offerName: 'CodeCraft Frontend Bootcamp 40% Off',
    partnerName: 'CodeCraft Academy',
    description: 'Full-stack React & TypeScript career transition course with 1-on-1 mentorship.',
    userBenefit: '40% discount scholarship on enrollment for African developers.',
    destinationUrl: 'https://codecraft.academy/scholarships',
    targetCountries: ['NG', 'GH', 'KE', 'ZA'],
    status: 'PENDING_REVIEW',
    startDate: '2026-10-10',
    endDate: '2026-12-10',
    clicksCount: 0,
    createdAt: '2026-10-05T14:30:00Z',
  },
];

const SEED_AD_NETWORKS: AdNetworkItem[] = [
  {
    id: 'net-hilltop',
    name: 'HilltopAds Network (Integrated)',
    providerType: 'HILTOPADS',
    status: 'ACTIVE',
    targetCountries: ['CM', 'NG', 'GH', 'SN', 'CI', 'ALL'],
    totalImpressions: 48920,
    completedViews: 14210,
    clicks: 1840,
    rewardEventsCount: 13950,
    cpmRateUsd: 1.85,
    notes: 'Primary intrusive and rewarded ad delivery partner. Meta tag referrer active.',
  },
  {
    id: 'net-direct',
    name: 'Bear Money Direct Advertisers',
    providerType: 'DIRECT_ADVERTISER',
    status: 'ACTIVE',
    targetCountries: ['CM', 'NG', 'GH'],
    totalImpressions: 12500,
    completedViews: 8120,
    clicks: 940,
    rewardEventsCount: 7890,
    cpmRateUsd: 3.20,
    notes: 'Direct video and banner campaigns approved via Bear Money Admin review.',
  },
  {
    id: 'net-other',
    name: 'Secondary Fallback Exchange',
    providerType: 'OTHER_NETWORK',
    status: 'PAUSED',
    targetCountries: ['ALL'],
    totalImpressions: 0,
    completedViews: 0,
    clicks: 0,
    rewardEventsCount: 0,
    cpmRateUsd: 1.10,
    notes: 'Standby connector for overflow and high-demand fill rate.',
  },
];

class AdminService {
  private users: AdminUserRecord[];
  private auditLog: AdminAuditLogEntry[];
  private settings: AdminSettings;
  private specialOffers: SpecialOfferItem[];
  private adNetworks: AdNetworkItem[];
  private campaignActivities: Record<string, CampaignActivityItem[]>;
  private activeAdminEmail?: string;

  constructor() {
    this.users = this.load(STORAGE_KEY_ADMIN_USERS, SEED_ADMIN_USERS).filter(
      (u) =>
        !u.id.includes('admin_01') &&
        !u.id.includes('3012') &&
        !u.id.includes('4091') &&
        !u.id.includes('5119') &&
        !u.id.includes('6220')
    );
    this.auditLog = this.load<AdminAuditLogEntry[]>(STORAGE_KEY_AUDIT_LOG, []).filter(
      (a) => !a.id.startsWith('aud-seed-')
    );
    this.settings = this.load(STORAGE_KEY_ADMIN_SETTINGS, DEFAULT_ADMIN_SETTINGS);
    this.specialOffers = this.load(STORAGE_KEY_SPECIAL_OFFERS, SEED_SPECIAL_OFFERS);
    this.adNetworks = this.load(STORAGE_KEY_AD_NETWORKS, SEED_AD_NETWORKS);
    this.campaignActivities = this.load(STORAGE_KEY_CAMPAIGN_ACTIVITIES, {});

    // Sync current profile into users db if not present
    this.syncCurrentProfile();

    // Check if session or profile is authenticated admin
    const profile = storageService.getProfile();
    const isAuth = typeof window !== 'undefined' && localStorage.getItem('bear_user_auth_status') === 'authenticated';
    if (isAuth && profile && (profile.role === 'ADMIN' || profile.role === 'SUPER_ADMIN' || profile.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase())) {
      this.activeAdminEmail = (profile.email || PRIMARY_ADMIN_EMAIL).toLowerCase();
    }
  }

  public clearActiveAdmin() {
    this.activeAdminEmail = undefined;
  }

  public setActiveAdminEmail(email?: string) {
    if (email) {
      const lower = email.trim().toLowerCase();
      if (lower === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
        this.activeAdminEmail = lower;
      } else {
        const u = this.users.find((user) => user.email.toLowerCase() === lower);
        if (u && (u.role === 'ADMIN' || u.role === 'SUPER_ADMIN') && u.status === 'ACTIVE') {
          this.activeAdminEmail = lower;
        } else {
          this.activeAdminEmail = undefined;
        }
      }
    } else {
      this.activeAdminEmail = undefined;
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

  private save<T>(key: string, val: T) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore quota
    }
  }

  private syncCurrentProfile() {
    const profile = storageService.getProfile();
    const ledger = storageService.getLedger();

    // Calculate calendar week (starts Monday 00:00:00), month, and year boundaries
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
    const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
    const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();

    let weeklyCoins = 0;
    let monthlyCoins = 0;
    let yearlyCoins = 0;

    ledger.forEach((item) => {
      // Only count positive earning actions (exclude cash deposits and balance transfers)
      if (item.coinsDelta > 0 && item.type !== 'DEPOSIT') {
        if (item.timestamp >= weekStart) weeklyCoins += item.coinsDelta;
        if (item.timestamp >= monthStart) monthlyCoins += item.coinsDelta;
        if (item.timestamp >= yearStart) yearlyCoins += item.coinsDelta;
      }
    });

    // If profile has lifetime earnings but ledger items were trimmed, ensure minimums
    if (profile.lifetimeCoinsEarned > 0) {
      if (yearlyCoins === 0) yearlyCoins = profile.lifetimeCoinsEarned;
      if (monthlyCoins === 0) monthlyCoins = Math.min(yearlyCoins, Math.round(profile.lifetimeCoinsEarned * 0.4));
      if (weeklyCoins === 0) weeklyCoins = Math.min(monthlyCoins, Math.round(profile.lifetimeCoinsEarned * 0.15));
    }

    const idx = this.users.findIndex((u) => u.id === profile.id || u.email === profile.email);
    if (idx >= 0) {
      this.users[idx] = {
        ...this.users[idx],
        coinsBalance: profile.coinsBalance, // CURRENT UNSPENT BALANCE (SEPARATE)
        lifetimeCoinsEarned: profile.lifetimeCoinsEarned, // TOTAL LIFETIME EARNED (SEPARATE)
        weeklyCoinsEarned: weeklyCoins, // MAIN PROTAGONIST
        monthlyCoinsEarned: monthlyCoins,
        yearlyCoinsEarned: yearlyCoins,
        lifetimeCashWithdrawn: profile.lifetimeCashWithdrawn,
        country: profile.country || this.users[idx].country,
        xp: profile.xp,
        raffleTickets: profile.raffleTickets,
        role: this.users[idx].role || (profile.role as UserRole) || 'USER',
        completedTasksCount: Math.max(this.users[idx].completedTasksCount || 0, profile.completedTaskIds?.length || 0),
      };
      this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    } else if (profile.email && profile.email !== PRIMARY_ADMIN_EMAIL) {
      // Add current active user to admin database
      const newUserRecord: AdminUserRecord = {
        id: profile.id,
        name: profile.name || 'Active User',
        email: profile.email,
        phone: profile.phone,
        role: (profile.role as UserRole) || 'USER',
        status: 'ACTIVE',
        country: profile.country || 'Cameroon',
        coinsBalance: profile.coinsBalance,
        lifetimeCoinsEarned: profile.lifetimeCoinsEarned,
        weeklyCoinsEarned: weeklyCoins,
        monthlyCoinsEarned: monthlyCoins,
        yearlyCoinsEarned: yearlyCoins,
        lifetimeCashWithdrawn: profile.lifetimeCashWithdrawn || 0,
        completedTasksCount: profile.completedTaskIds?.length || 0,
        joinedAt: Date.now() - 86400000 * 7,
        lastActiveAt: Date.now(),
        trustScore: 100,
        xp: profile.xp,
        raffleTickets: profile.raffleTickets,
      };
      this.users.unshift(newUserRecord);
      this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    }
  }

  // ==========================================
  // AUTHORIZATION & VERIFICATION
  // ==========================================

  public authenticateUser(
    identifier: string,
    password?: string,
    name?: string,
    country?: string,
    isGoogleAuth?: boolean,
    phoneInput?: string,
    emailInput?: string
  ): { success: boolean; user?: AdminUserRecord; error?: string } {
    this.syncCurrentProfile();
    const cleanIdentifier = identifier.trim();
    const isEmail = cleanIdentifier.includes('@');
    const trimmedEmail = isEmail ? cleanIdentifier.toLowerCase() : (emailInput?.trim().toLowerCase() || '');
    const cleanPhone = !isEmail ? cleanIdentifier.replace(/[^0-9+]/g, '') : (phoneInput?.trim().replace(/[^0-9+]/g, '') || '');

    // Strict Admin authorization check:
    // matutechrisan@gmail.com is the primary admin account unless admin adds others
    if (trimmedEmail && trimmedEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      let adminRecord = this.users.find(
        (u) => u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
      );
      if (adminRecord) {
        adminRecord.role = 'ADMIN';
        adminRecord.status = 'ACTIVE';
        adminRecord.lastActiveAt = Date.now();
        if (cleanPhone && !adminRecord.phone) adminRecord.phone = cleanPhone;
        if (name && name.trim()) adminRecord.name = name.trim();
      } else {
        adminRecord = {
          id: 'usr_admin_primary',
          name: name?.trim() || 'Administrator',
          email: PRIMARY_ADMIN_EMAIL,
          phone: cleanPhone || undefined,
          role: 'ADMIN',
          status: 'ACTIVE',
          country: country || 'Cameroon',
          coinsBalance: 0,
          lifetimeCoinsEarned: 0,
          lifetimeCashWithdrawn: 0,
          completedTasksCount: 0,
          joinedAt: Date.now(),
          lastActiveAt: Date.now(),
          trustScore: 100,
        };
        this.users = [adminRecord, ...this.users];
      }
      this.save(STORAGE_KEY_ADMIN_USERS, this.users);
      syncUserToFirestore(adminRecord);
      this.activeAdminEmail = PRIMARY_ADMIN_EMAIL.toLowerCase();
      return { success: true, user: adminRecord };
    }

    // Standard user login / registration: match by email OR phone
    const existing = this.users.find((u) => {
      if (trimmedEmail && u.email && u.email.toLowerCase() === trimmedEmail) return true;
      if (cleanPhone && u.phone && (u.phone === cleanPhone || u.phone.endsWith(cleanPhone) || cleanPhone.endsWith(u.phone))) return true;
      return false;
    });

    if (existing) {
      existing.lastActiveAt = Date.now();
      if (name && name.trim()) existing.name = name.trim();
      if (trimmedEmail && !existing.email) existing.email = trimmedEmail;
      if (cleanPhone && !existing.phone) existing.phone = cleanPhone;
      this.save(STORAGE_KEY_ADMIN_USERS, this.users);
      syncUserToFirestore(existing);
      if (existing.role === 'ADMIN' || existing.role === 'SUPER_ADMIN') {
        this.activeAdminEmail = existing.email.toLowerCase();
      } else {
        this.activeAdminEmail = undefined;
      }
      return { success: true, user: existing };
    }

    // New user registration defaults strictly to USER role
    this.activeAdminEmail = undefined;
    const generatedEmail = trimmedEmail || (cleanPhone ? `phone_${cleanPhone.replace(/[^0-9]/g, '')}@bearmoney.app` : `user_${Date.now()}@bearmoney.app`);
    const newUser: AdminUserRecord = {
      id: 'usr_' + Date.now().toString(36),
      name: name?.trim() || (trimmedEmail ? trimmedEmail.split('@')[0] : cleanPhone || 'Bear Member'),
      email: generatedEmail,
      phone: cleanPhone || undefined,
      role: 'USER', // Standard user only
      status: 'ACTIVE',
      country: country || 'Global',
      coinsBalance: 0,
      lifetimeCoinsEarned: 0,
      lifetimeCashWithdrawn: 0,
      completedTasksCount: 0,
      joinedAt: Date.now(),
      lastActiveAt: Date.now(),
      trustScore: 95,
    };
    this.users = [newUser, ...this.users];
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    syncUserToFirestore(newUser);
    return { success: true, user: newUser };
  }

  public verifyAdminAccess(userIdOrEmail?: string): {
    authorized: boolean;
    role: UserRole;
    user?: AdminUserRecord;
    error?: string;
  } {
    let candidate = userIdOrEmail?.trim();

    if (!candidate) {
      const isAuth = typeof window !== 'undefined' && localStorage.getItem('bear_user_auth_status') === 'authenticated';
      if (!isAuth) {
        return {
          authorized: false,
          role: 'USER',
          error: 'Forbidden: Unauthenticated visitor.',
        };
      }
      const currentProfile = storageService.getProfile();
      candidate = currentProfile.email || currentProfile.id || this.activeAdminEmail || undefined;
    }

    if (!candidate) {
      return {
        authorized: false,
        role: 'USER',
        error: 'Forbidden: No authenticated user identity provided.',
      };
    }

    const lookupKey = candidate.trim().toLowerCase();

    // Primary hardcoded admin check
    if (lookupKey === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      let adminRecord = this.users.find(
        (u) => u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
      );
      if (!adminRecord) {
        adminRecord = {
          id: 'usr_admin_primary',
          name: 'Administrator',
          email: PRIMARY_ADMIN_EMAIL,
          role: 'ADMIN',
          status: 'ACTIVE',
          country: 'Cameroon',
          coinsBalance: 0,
          lifetimeCoinsEarned: 0,
          lifetimeCashWithdrawn: 0,
          completedTasksCount: 0,
          joinedAt: Date.now(),
          lastActiveAt: Date.now(),
          trustScore: 100,
        };
        this.users = [adminRecord, ...this.users];
        this.save(STORAGE_KEY_ADMIN_USERS, this.users);
      }
      this.activeAdminEmail = PRIMARY_ADMIN_EMAIL.toLowerCase();
      return {
        authorized: true,
        role: 'ADMIN',
        user: adminRecord,
      };
    }

    const matched = this.users.find(
      (u) => u.email.toLowerCase() === lookupKey || u.id.toLowerCase() === lookupKey
    );

    if (!matched) {
      return {
        authorized: false,
        role: 'USER',
        error: 'Forbidden: User record not found in authorization database.',
      };
    }

    const isAuthorizedRole =
      (matched.role === 'ADMIN' || matched.role === 'SUPER_ADMIN') &&
      matched.status === 'ACTIVE';

    if (!isAuthorizedRole) {
      return {
        authorized: false,
        role: matched.role || 'USER',
        user: matched,
        error: 'Forbidden: Account does not possess administrative clearance. Normal users cannot access the Admin Panel.',
      };
    }

    this.activeAdminEmail = matched.email.toLowerCase();
    return {
      authorized: true,
      role: matched.role,
      user: matched,
    };
  }

  public updateUserRole(
    userId: string,
    newRole: UserRole,
    reason: string,
    adminId: string
  ): AdminUserRecord {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) throw new Error('Reason is required to update a user role.');

    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');

    const prevRole = this.users[idx].role;
    this.users[idx].role = newRole;
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    syncUserToFirestore(this.users[idx]);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'USER_ROLE_UPDATED',
      targetType: 'USER',
      targetId: userId,
      previousValue: prevRole,
      newValue: newRole,
      reason: reason.trim(),
    });

    return this.users[idx];
  }

  public addAdminUser(
    userData: { name: string; email: string; role: UserRole; country?: string },
    adminId: string
  ): AdminUserRecord {
    const admin = this.assertAdmin(adminId);
    const existing = this.users.find(
      (u) => u.email.toLowerCase() === userData.email.trim().toLowerCase()
    );
    if (existing) {
      existing.role = userData.role;
      if (userData.name) existing.name = userData.name;
      this.save(STORAGE_KEY_ADMIN_USERS, this.users);
      syncUserToFirestore(existing);
      return existing;
    }

    const newUser: AdminUserRecord = {
      id: 'usr_' + Date.now().toString(36),
      name: userData.name.trim(),
      email: userData.email.trim(),
      role: userData.role,
      status: 'ACTIVE',
      country: userData.country || 'Global',
      coinsBalance: 0,
      lifetimeCoinsEarned: 0,
      lifetimeCashWithdrawn: 0,
      completedTasksCount: 0,
      joinedAt: Date.now(),
      lastActiveAt: Date.now(),
      trustScore: 95,
    };

    this.users = [newUser, ...this.users];
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    syncUserToFirestore(newUser);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'ADMIN_USER_ADDED',
      targetType: 'USER',
      targetId: newUser.id,
      newValue: newUser.role,
      reason: `User added to system with role ${userData.role} by ${admin.email}`,
    });

    return newUser;
  }

  private assertAdmin(adminId?: string): AdminUserRecord {
    const effectiveAdminId = adminId && adminId !== 'admin' ? adminId : undefined;
    const currentProfile = storageService.getProfile();
    const isAuth = typeof window !== 'undefined' && localStorage.getItem('bear_user_auth_status') === 'authenticated';
    const fbEmail = auth?.currentUser?.email ?? undefined;

    const candidate =
      effectiveAdminId ||
      this.activeAdminEmail ||
      (isAuth ? (currentProfile.email || currentProfile.id) : undefined) ||
      fbEmail ||
      (adminId === 'admin' ? PRIMARY_ADMIN_EMAIL : undefined) ||
      PRIMARY_ADMIN_EMAIL;

    const check = this.verifyAdminAccess(candidate);
    if (!check.authorized) {
      throw new Error(check.error || 'Unauthorized: Action requires active Admin role.');
    }
    return (
      check.user || {
        id: 'usr_admin_primary',
        name: 'Administrator',
        email: PRIMARY_ADMIN_EMAIL,
        role: 'ADMIN',
        status: 'ACTIVE',
        country: 'Cameroon',
        coinsBalance: 0,
        lifetimeCoinsEarned: 0,
        lifetimeCashWithdrawn: 0,
        completedTasksCount: 0,
        joinedAt: Date.now(),
        lastActiveAt: Date.now(),
        trustScore: 100,
      }
    );
  }

  // ==========================================
  // IMMUTABLE AUDIT LOGGING
  // ==========================================

  public logAuditEvent(entry: {
    adminId: string;
    adminEmail?: string;
    action: string;
    targetType: AdminAuditLogEntry['targetType'];
    targetId: string;
    previousValue?: string;
    newValue?: string;
    reason?: string;
  }) {
    const newEntry: AdminAuditLogEntry = {
      id: 'aud-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
      adminId: entry.adminId,
      adminEmail: entry.adminEmail || 'admin@bearmoney.internal',
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      previousValue: entry.previousValue,
      newValue: entry.newValue,
      reason: entry.reason,
    };

    this.auditLog = [newEntry, ...this.auditLog];
    this.save(STORAGE_KEY_AUDIT_LOG, this.auditLog);
  }

  public getAuditLogs(filter?: {
    action?: string;
    targetType?: string;
    search?: string;
  }): AdminAuditLogEntry[] {
    this.assertAdmin();
    let list = [...this.auditLog];
    if (filter?.action) {
      list = list.filter((l) => l.action.toLowerCase().includes(filter.action!.toLowerCase()));
    }
    if (filter?.targetType) {
      list = list.filter((l) => l.targetType === filter.targetType);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.targetId.toLowerCase().includes(q) ||
          (l.reason && l.reason.toLowerCase().includes(q)) ||
          l.adminEmail.toLowerCase().includes(q)
      );
    }
    return list;
  }

  // ==========================================
  // DASHBOARD & OPERATIONAL METRICS
  // ==========================================

  public getDashboardStats() {
    this.assertAdmin();
    const campaigns = advertiserService.getCampaigns();
    const payouts = storageService.getPayouts();
    const tasks = storageService.getTasks();

    // User metrics
    const totalUsers = this.users.length;
    const activeUsers = this.users.filter((u) => u.status === 'ACTIVE').length;
    const suspendedUsers = this.users.filter((u) => u.status === 'SUSPENDED').length;
    const newUsers = this.users.filter((u) => Date.now() - u.joinedAt < 86400000 * 7).length;

    // Campaign metrics
    const pendingReviewCampaigns = campaigns.filter(
      (c) => c.status === 'SUBMITTED' || c.status === 'IN_REVIEW' || c.status === 'UNDER_REVIEW'
    ).length;
    const waitingResponseCampaigns = campaigns.filter((c) => c.status === 'WAITING_FOR_RESPONSE').length;
    const publishedCampaigns = campaigns.filter((c) => c.status === 'PUBLISHED').length;
    const pausedCampaigns = campaigns.filter((c) => c.status === 'PAUSED').length;
    const completedCampaigns = campaigns.filter((c) => c.status === 'COMPLETED').length;
    const resubmitCampaigns = campaigns.filter((c) => c.status === 'RESUBMIT').length;

    // Task metrics
    const activeTasks = tasks.length;
    const ledger = storageService.getLedger();
    const completedToday = ledger.filter(
      (l) => (l.type === 'TASK_REWARD' || l.type === 'task_completed') && Date.now() - l.timestamp < 86400000
    ).length;
    const pendingTasks = 0;
    const taskSpendUsd = ledger
      .filter((l) => l.type === 'TASK_REWARD' || l.type === 'task_completed')
      .reduce((acc, l) => acc + (l.coinsDelta / this.settings.coinUsdRate), 0);

    // Withdrawal metrics
    const pendingWithdrawals = payouts.filter(
      (p) => p.status === 'pending' || p.withdrawalState === 'WITHDRAWAL_REQUESTED'
    ).length;
    const processingWithdrawals = payouts.filter(
      (p) => p.status === 'processing' || p.withdrawalState === 'PROCESSING'
    ).length;
    const paidTodayWithdrawals = payouts.filter(
      (p) => p.status === 'completed' || p.withdrawalState === 'PAID'
    ).length;
    const failedWithdrawals = payouts.filter(
      (p) => p.status === 'failed' || p.withdrawalState === 'FAILED'
    ).length;

    // Financial overview
    let campaignRevenueUsd = 0;
    campaigns.forEach((c) => {
      // approximate USD equivalent
      if (c.currency === 'XAF') {
        campaignRevenueUsd += (c.payment?.amountPaid || 0) / 600;
      } else {
        campaignRevenueUsd += c.payment?.amountPaid || 0;
      }
    });

    const pendingWithdrawalCoins = payouts
      .filter((p) => p.withdrawalState === 'WITHDRAWAL_REQUESTED' || p.withdrawalState === 'PROCESSING')
      .reduce((acc, p) => acc + (p.grossCoins || 0), 0);
    const pendingWithdrawalUsd = pendingWithdrawalCoins / this.settings.coinUsdRate;

    const platformFeesUsd = payouts
      .filter((p) => p.withdrawalState === 'PAID')
      .reduce((acc, p) => acc + (p.feeUsd || 0), 0);

    const paymentCostsUsd = paidTodayWithdrawals * 0.15;
    const userRewardsCostUsd = taskSpendUsd;
    const netPlatformMarginUsd = Math.max(0, campaignRevenueUsd + platformFeesUsd - userRewardsCostUsd - paymentCostsUsd);

    // Requires Attention items
    const attentionItems = [];
    if (pendingReviewCampaigns > 0) {
      attentionItems.push({
        id: 'att-camp-review',
        type: 'CAMPAIGN_REVIEW',
        title: `${pendingReviewCampaigns} campaign${pendingReviewCampaigns > 1 ? 's' : ''} awaiting review`,
        description: 'New microtasks and promotional offers require economics calibration & compliance approval.',
        severity: 'high' as const,
        count: pendingReviewCampaigns,
        actionTab: 'campaigns' as const,
        targetFilter: 'pending_review',
      });
    }
    if (pendingWithdrawals > 0) {
      attentionItems.push({
        id: 'att-with-pending',
        type: 'WITHDRAWAL_PROCESSING',
        title: `${pendingWithdrawals} withdrawal${pendingWithdrawals > 1 ? 's' : ''} awaiting disbursement`,
        description: 'Batch disbursements scheduled for Wednesday & Saturday delivery.',
        severity: 'medium' as const,
        count: pendingWithdrawals,
        actionTab: 'withdrawals' as const,
        targetFilter: 'pending',
      });
    }
    if (waitingResponseCampaigns > 0) {
      attentionItems.push({
        id: 'att-camp-response',
        type: 'WAITING_RESPONSE',
        title: `${waitingResponseCampaigns} campaign${waitingResponseCampaigns > 1 ? 's' : ''} waiting for advertiser response`,
        description: 'Advertisers must accept or negotiate your calibrated Honey Coin reward proposal.',
        severity: 'low' as const,
        count: waitingResponseCampaigns,
        actionTab: 'campaigns' as const,
        targetFilter: 'waiting_response',
      });
    }
    if (failedWithdrawals > 0) {
      attentionItems.push({
        id: 'att-with-failed',
        type: 'WITHDRAWAL_FAILED',
        title: `${failedWithdrawals} failed withdrawal transaction${failedWithdrawals > 1 ? 's' : ''}`,
        description: 'Payouts rejected by mobile money or crypto network require review or coin refund.',
        severity: 'high' as const,
        count: failedWithdrawals,
        actionTab: 'withdrawals' as const,
        targetFilter: 'failed',
      });
    }

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        suspended: suspendedUsers,
        newCount: newUsers,
      },
      campaigns: {
        pendingReview: pendingReviewCampaigns,
        waitingResponse: waitingResponseCampaigns,
        published: publishedCampaigns,
        paused: pausedCampaigns,
        completed: completedCampaigns,
        resubmit: resubmitCampaigns,
      },
      tasks: {
        active: activeTasks,
        completedToday,
        pending: pendingTasks,
        spendUsd: taskSpendUsd,
      },
      withdrawals: {
        pending: pendingWithdrawals,
        processing: processingWithdrawals,
        paidToday: paidTodayWithdrawals,
        failed: failedWithdrawals,
      },
      finances: {
        campaignRevenueUsd: Math.round(campaignRevenueUsd * 100) / 100,
        userRewardsCostUsd,
        pendingWithdrawalsUsd: Math.round(pendingWithdrawalUsd * 100) / 100,
        platformFeesUsd: Math.round(platformFeesUsd * 100) / 100,
        paymentCostsUsd: Math.round(paymentCostsUsd * 100) / 100,
        netPlatformMarginUsd: Math.round(netPlatformMarginUsd * 100) / 100,
      },
      // User earnings aggregations with Weekly as Main Protagonist & Separate Current Balances
      userEarnings: {
        // MAIN PROTAGONIST: Weekly User Earnings
        weekly: {
          coins: this.users.reduce((acc, u) => acc + (u.weeklyCoinsEarned || 0), 0),
          xaf: Math.round((this.users.reduce((acc, u) => acc + (u.weeklyCoinsEarned || 0), 0) / 1000) * 600),
          usd: Math.round((this.users.reduce((acc, u) => acc + (u.weeklyCoinsEarned || 0), 0) / 1000) * 100) / 100,
          activeEarnersCount: this.users.filter((u) => (u.weeklyCoinsEarned || 0) > 0).length,
        },
        monthly: {
          coins: this.users.reduce((acc, u) => acc + (u.monthlyCoinsEarned || 0), 0),
          xaf: Math.round((this.users.reduce((acc, u) => acc + (u.monthlyCoinsEarned || 0), 0) / 1000) * 600),
          usd: Math.round((this.users.reduce((acc, u) => acc + (u.monthlyCoinsEarned || 0), 0) / 1000) * 100) / 100,
        },
        yearly: {
          coins: this.users.reduce((acc, u) => acc + (u.yearlyCoinsEarned || 0), 0),
          xaf: Math.round((this.users.reduce((acc, u) => acc + (u.yearlyCoinsEarned || 0), 0) / 1000) * 600),
          usd: Math.round((this.users.reduce((acc, u) => acc + (u.yearlyCoinsEarned || 0), 0) / 1000) * 100) / 100,
        },
        // TOTAL AMOUNT EARNED BY USERS (LIFETIME ACCRUED REWARDS)
        lifetimeTotalEarned: {
          coins: this.users.reduce((acc, u) => acc + (u.lifetimeCoinsEarned || 0), 0),
          xaf: Math.round((this.users.reduce((acc, u) => acc + (u.lifetimeCoinsEarned || 0), 0) / 1000) * 600),
          usd: Math.round((this.users.reduce((acc, u) => acc + (u.lifetimeCoinsEarned || 0), 0) / 1000) * 100) / 100,
        },
        // TOTAL USERS CURRENT WALLET BALANCE (RECORDED SEPARATELY)
        currentBalance: {
          coins: this.users.reduce((acc, u) => acc + (u.coinsBalance || 0), 0),
          xaf: Math.round((this.users.reduce((acc, u) => acc + (u.coinsBalance || 0), 0) / 1000) * 600),
          usd: Math.round((this.users.reduce((acc, u) => acc + (u.coinsBalance || 0), 0) / 1000) * 100) / 100,
        },
      },
      attentionItems,
    };
  }

  // ==========================================
  // USERS MANAGEMENT
  // ==========================================

  public getUsers(filter?: {
    search?: string;
    status?: UserAccountStatus;
    role?: UserRole;
    country?: string;
  }): AdminUserRecord[] {
    this.assertAdmin();
    this.syncCurrentProfile();
    let list = [...this.users];

    if (filter?.status) {
      list = list.filter((u) => u.status === filter.status);
    }
    if (filter?.role) {
      list = list.filter((u) => u.role === filter.role);
    }
    if (filter?.country) {
      list = list.filter((u) => u.country.toLowerCase() === filter.country!.toLowerCase());
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
      );
    }
    return list;
  }

  public getUserDetails(userId: string) {
    this.assertAdmin();
    this.syncCurrentProfile();
    const user = this.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found in database.');

    const payouts = storageService.getPayouts().filter((p) => p.userName === user.name || p.id.includes(user.id));
    const ledger = storageService.getLedger();
    const campaigns = advertiserService.getCampaigns().filter((c) => c.advertiserId === user.id);

    return {
      user,
      payouts,
      ledger: ledger.slice(0, 10),
      campaigns,
    };
  }

  public suspendUser(userId: string, reason: string, adminId: string) {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) throw new Error('Reason is required to suspend a user.');

    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');

    const prevStatus = this.users[idx].status;
    this.users[idx].status = 'SUSPENDED';
    this.users[idx].suspendReason = reason.trim();
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'USER_SUSPENDED',
      targetType: 'USER',
      targetId: userId,
      previousValue: prevStatus,
      newValue: 'SUSPENDED',
      reason: reason.trim(),
    });

    return this.users[idx];
  }

  public unsuspendUser(userId: string, adminId: string) {
    const admin = this.assertAdmin(adminId);
    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');

    const prevStatus = this.users[idx].status;
    this.users[idx].status = 'ACTIVE';
    this.users[idx].suspendReason = undefined;
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'USER_UNSUSPENDED',
      targetType: 'USER',
      targetId: userId,
      previousValue: prevStatus,
      newValue: 'ACTIVE',
      reason: 'Administrative reinstatement approved.',
    });

    return this.users[idx];
  }

  public adjustUserBalance(userId: string, coinDelta: number, reason: string, adminId: string) {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) {
      throw new Error('Mandatory reason required for administrative financial adjustment.');
    }
    if (coinDelta === 0) {
      throw new Error('Adjustment delta must be non-zero.');
    }

    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');

    const prevCoins = this.users[idx].coinsBalance;
    const newCoins = Math.max(0, prevCoins + coinDelta);
    this.users[idx].coinsBalance = newCoins;
    if (coinDelta > 0) {
      this.users[idx].lifetimeCoinsEarned += coinDelta;
    }
    this.save(STORAGE_KEY_ADMIN_USERS, this.users);
    syncUserToFirestore(this.users[idx]);

    // If target is current active profile, sync storageService
    const currentProfile = storageService.getProfile();
    if (currentProfile.id === userId) {
      currentProfile.coinsBalance = newCoins;
      if (coinDelta > 0) {
        currentProfile.lifetimeCoinsEarned += coinDelta;
      }
      try {
        localStorage.setItem('bear_profile', JSON.stringify(currentProfile));
      } catch {}
    }

    // Append authoritative ADMIN_ADJUSTMENT ledger entry
    const ledgerItem: ActivityLedgerItem = {
      id: 'ledg-adj-' + Date.now().toString(36),
      timestamp: Date.now(),
      type: 'ADMIN_ADJUSTMENT',
      title: `Admin Adjustment (${admin.email}): ${reason.trim()}`,
      coinsDelta: coinDelta,
      cashDelta: coinDelta / this.settings.coinUsdRate,
      referenceId: `admin-${admin.id}`,
      status: 'confirmed',
      rewardRuleVersion: this.settings.rewardRuleVersion,
    };
    const currentLedger = storageService.getLedger();
    try {
      localStorage.setItem('bear_ledger', JSON.stringify([ledgerItem, ...currentLedger]));
    } catch {}

    syncLedgerToFirestore({
      ...ledgerItem,
      userId,
    });

    // Record immutable audit log
    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'USER_BALANCE_ADJUSTED',
      targetType: 'USER',
      targetId: userId,
      previousValue: `${prevCoins} Coins`,
      newValue: `${newCoins} Coins (${coinDelta > 0 ? '+' : ''}${coinDelta})`,
      reason: reason.trim(),
    });

    return this.users[idx];
  }

  // ==========================================
  // CAMPAIGNS & ECONOMICS REVIEW
  // ==========================================

  public getCampaigns(filters?: {
    type?: CampaignType;
    status?: CampaignStatus;
    search?: string;
  }): Campaign[] {
    this.assertAdmin();
    let list = advertiserService.getCampaigns();

    if (filters?.type) {
      list = list.filter((c) => c.type === filters.type);
    }
    if (filters?.status) {
      list = list.filter((c) => c.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.advertiserName.toLowerCase().includes(q) ||
          (c.incentivizedDetails?.destinationUrl &&
            c.incentivizedDetails.destinationUrl.toLowerCase().includes(q))
      );
    }
    return list;
  }

  public getCampaign(id: string): Campaign {
    this.assertAdmin();
    const camp = advertiserService.getCampaignById(id);
    if (!camp) throw new Error('Campaign not found.');
    return camp;
  }

  public getCampaignActivity(campaignId: string): CampaignActivityItem[] {
    this.assertAdmin();
    return this.campaignActivities[campaignId] || [];
  }

  private appendCampaignActivity(
    campaignId: string,
    item: Omit<CampaignActivityItem, 'id' | 'timestamp' | 'campaignId'>
  ) {
    const newAct: CampaignActivityItem = {
      ...item,
      id: 'act-' + Date.now().toString(36),
      campaignId,
      timestamp: new Date().toISOString(),
    };
    const existing = this.campaignActivities[campaignId] || [];
    this.campaignActivities[campaignId] = [...existing, newAct];
    this.save(STORAGE_KEY_CAMPAIGN_ACTIVITIES, this.campaignActivities);
  }

  /**
   * Section 11: INCENTIVIZED CAMPAIGN REVIEW — BEAR MONEY ECONOMICS PROPOSAL
   * Sends calibrated Honey Coin reward and estimated completions to advertiser.
   * Status transitions: IN_REVIEW / SUBMITTED -> WAITING_FOR_RESPONSE.
   */
  public sendIncentivizedProposal(
    proposal: CampaignEconomicsProposalInput,
    adminId: string
  ): Campaign {
    const admin = this.assertAdmin(adminId);
    const campaign = advertiserService.getCampaignById(proposal.campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    if (proposal.proposedRewardCoins <= 0) {
      throw new Error('Reward coins must be greater than zero.');
    }
    if (proposal.estimatedCompletions <= 0) {
      throw new Error('Estimated completions must be greater than zero.');
    }

    const updated = advertiserService.resubmitCampaign(proposal.campaignId, {
      status: 'WAITING_FOR_RESPONSE',
      incentivizedDetails: {
        ...campaign.incentivizedDetails!,
        proposedRewardCoins: proposal.proposedRewardCoins,
        estimatedCompletions: proposal.estimatedCompletions,
        durationDays: proposal.durationDays,
        proposalNote: proposal.adminReviewNotes.trim(),
        proposalDate: new Date().toISOString(),
      },
    });

    if (!updated) throw new Error('Failed to update campaign state.');

    this.appendCampaignActivity(proposal.campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'PROPOSAL_SENT',
      message: `Economics proposal: ${proposal.proposedRewardCoins} Honey Coins/completion for ~${proposal.estimatedCompletions} actions. Note: "${proposal.adminReviewNotes.trim()}"`,
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_PROPOSAL_SENT',
      targetType: 'CAMPAIGN',
      targetId: proposal.campaignId,
      newValue: `${proposal.proposedRewardCoins} Coins / ${proposal.estimatedCompletions} actions`,
      reason: proposal.adminReviewNotes.trim(),
    });

    return updated;
  }

  public requestIncentivizedChanges(
    campaignId: string,
    reviewMessage: string,
    adminId: string
  ): Campaign {
    const admin = this.assertAdmin(adminId);
    if (!reviewMessage.trim()) throw new Error('Review message is required.');

    const campaign = advertiserService.getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    const updated = advertiserService.resubmitCampaign(campaignId, {
      status: 'IN_REVIEW',
      review: {
        reviewMessage: reviewMessage.trim(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      },
    });
    if (!updated) throw new Error('Failed to update campaign state.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CHANGES_REQUESTED',
      message: reviewMessage.trim(),
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_CHANGES_REQUESTED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      reason: reviewMessage.trim(),
    });

    return updated;
  }

  public rejectCampaign(campaignId: string, rejectionReason: string, adminId: string): Campaign {
    const admin = this.assertAdmin(adminId);
    if (!rejectionReason.trim()) throw new Error('Rejection reason is required.');

    const campaign = advertiserService.getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    const updated = advertiserService.resubmitCampaign(campaignId, {
      status: 'REJECTED',
      review: {
        rejectionReason: rejectionReason.trim(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      },
    });
    if (!updated) throw new Error('Failed to reject campaign.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CAMPAIGN_REJECTED',
      message: rejectionReason.trim(),
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_REJECTED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      reason: rejectionReason.trim(),
    });

    return updated;
  }

  /**
   * Section 12: PROMOTIONAL CAMPAIGN REVIEW
   */
  public approvePromotionalCampaign(campaignId: string, adminId: string): Campaign {
    const admin = this.assertAdmin(adminId);
    const campaign = advertiserService.getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    // Deduct ad costs from balance
    const costCoins = campaign.currency === 'XAF'
      ? Math.round((campaign.budget / 600) * 1000)
      : Math.round(campaign.budget * 1000);
    storageService.deductAdCost(costCoins, campaign.title, campaign.id);

    const updated = advertiserService.resubmitCampaign(campaignId, {
      status: 'PUBLISHED',
      review: {
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      },
    });
    if (!updated) throw new Error('Failed to approve promotional campaign.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CAMPAIGN_PUBLISHED',
      message: 'Promotional offer approved and published to active feed.',
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'PROMOTIONAL_CAMPAIGN_APPROVED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      newValue: 'PUBLISHED',
    });

    return updated;
  }

  public requestPromotionalResubmission(
    campaignId: string,
    message: string,
    adminId: string
  ): Campaign {
    const admin = this.assertAdmin(adminId);
    if (!message.trim()) throw new Error('Resubmission message is required.');

    const campaign = advertiserService.getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    const updated = advertiserService.resubmitCampaign(campaignId, {
      status: 'RESUBMIT',
      review: {
        reviewMessage: message.trim(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      },
    });
    if (!updated) throw new Error('Failed to update campaign state.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'RESUBMISSION_REQUESTED',
      message: message.trim(),
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'PROMOTIONAL_RESUBMISSION_REQUESTED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      newValue: 'RESUBMIT',
      reason: message.trim(),
    });

    return updated;
  }

  // ==========================================
  // LIVE CAMPAIGN CONTROL CENTER
  // ==========================================

  public pauseCampaign(campaignId: string, adminId: string): Campaign {
    const admin = this.assertAdmin(adminId);
    const updated = advertiserService.resubmitCampaign(campaignId, { status: 'PAUSED' });
    if (!updated) throw new Error('Failed to pause campaign.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CAMPAIGN_PAUSED',
      message: 'Campaign execution paused by administrator.',
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_PAUSED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      newValue: 'PAUSED',
    });

    return updated;
  }

  public resumeCampaign(campaignId: string, adminId: string): Campaign {
    const admin = this.assertAdmin(adminId);
    const updated = advertiserService.resubmitCampaign(campaignId, { status: 'PUBLISHED' });
    if (!updated) throw new Error('Failed to resume campaign.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CAMPAIGN_RESUMED',
      message: 'Campaign execution resumed into active inventory.',
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_RESUMED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      newValue: 'PUBLISHED',
    });

    return updated;
  }

  public completeCampaign(campaignId: string, adminId: string): Campaign {
    const admin = this.assertAdmin(adminId);
    const updated = advertiserService.resubmitCampaign(campaignId, { status: 'COMPLETED' });
    if (!updated) throw new Error('Failed to complete campaign.');

    this.appendCampaignActivity(campaignId, {
      actor: `${admin.name || 'Admin'} (${admin.email})`,
      actorRole: 'ADMIN',
      action: 'CAMPAIGN_COMPLETED',
      message: 'Campaign marked as completed and closed.',
    });

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'CAMPAIGN_COMPLETED',
      targetType: 'CAMPAIGN',
      targetId: campaignId,
      newValue: 'COMPLETED',
    });

    return updated;
  }

  // ==========================================
  // TASKS MANAGEMENT
  // ==========================================

  public getTasks(): (Task & { calculatedCoins: number })[] {
    this.assertAdmin();
    const tasks = storageService.getTasks();
    return tasks.map((t) => ({
      ...t,
      // AUTHORITATIVE reward calculation from MicroWorkers payout
      calculatedCoins: t.taskPayoutUsd ? calculateHoneyCoins(t.taskPayoutUsd) : t.rewardCoins,
    }));
  }

  // ==========================================
  // WATCH ADS & AD PROVIDERS
  // ==========================================

  public getAdNetworks(): AdNetworkItem[] {
    this.assertAdmin();
    return [...this.adNetworks];
  }

  // ==========================================
  // SPECIAL OFFERS MANAGEMENT
  // ==========================================

  public getSpecialOffers(): SpecialOfferItem[] {
    this.assertAdmin();
    return [...this.specialOffers];
  }

  public updateSpecialOfferStatus(
    offerId: string,
    status: SpecialOfferItem['status'],
    adminId: string
  ): SpecialOfferItem {
    const admin = this.assertAdmin(adminId);
    const idx = this.specialOffers.findIndex((o) => o.id === offerId);
    if (idx === -1) throw new Error('Special offer not found.');

    const prev = this.specialOffers[idx].status;
    this.specialOffers[idx].status = status;
    this.save(STORAGE_KEY_SPECIAL_OFFERS, this.specialOffers);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'SPECIAL_OFFER_STATUS_CHANGED',
      targetType: 'CAMPAIGN',
      targetId: offerId,
      previousValue: prev,
      newValue: status,
    });

    return this.specialOffers[idx];
  }

  // ==========================================
  // WITHDRAWALS MANAGEMENT
  // ==========================================

  public getWithdrawals(filter?: {
    status?: PayoutTransaction['status'];
    search?: string;
  }): PayoutTransaction[] {
    this.assertAdmin();
    let payouts = storageService.getPayouts();
    if (filter?.status) {
      payouts = payouts.filter((p) => p.status === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      payouts = payouts.filter(
        (p) =>
          p.id.toLowerCase().includes(q) ||
          p.methodDetail.toLowerCase().includes(q) ||
          (p.userName && p.userName.toLowerCase().includes(q))
      );
    }
    return payouts;
  }

  public processWithdrawal(id: string, adminId: string): PayoutTransaction {
    const admin = this.assertAdmin(adminId);
    const payouts = storageService.getPayouts();
    const idx = payouts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Withdrawal transaction not found.');

    const txn = payouts[idx];
    const updated: PayoutTransaction = {
      ...txn,
      status: 'completed',
      withdrawalState: 'PAID',
      processedAt: Date.now(),
      paymentReference: 'REF-' + Date.now().toString(36).toUpperCase(),
    };

    payouts[idx] = updated;
    try {
      localStorage.setItem('bear_payouts', JSON.stringify(payouts));
    } catch {}

    // Add WITHDRAWAL_PAYMENT ledger item
    const currentLedger = storageService.getLedger();
    const ledgerItem: ActivityLedgerItem = {
      id: 'ledg-pay-' + Date.now().toString(36),
      timestamp: Date.now(),
      type: 'WITHDRAWAL_PAYMENT',
      title: `Disbursement Sent via ${txn.method.toUpperCase()} (${txn.methodDetail})`,
      coinsDelta: 0,
      cashDelta: -txn.netUsd,
      referenceId: txn.id,
      status: 'confirmed',
      rewardRuleVersion: this.settings.rewardRuleVersion,
    };
    try {
      localStorage.setItem('bear_ledger', JSON.stringify([ledgerItem, ...currentLedger]));
    } catch {}

    syncWithdrawalToFirestore(updated);
    syncLedgerToFirestore(ledgerItem);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'WITHDRAWAL_PROCESSED',
      targetType: 'WITHDRAWAL',
      targetId: id,
      previousValue: txn.withdrawalState,
      newValue: 'PAID',
      reason: `Disbursed $${txn.netUsd.toFixed(2)} (${txn.netCoins} Coins) to ${txn.methodDetail}`,
    });

    return updated;
  }

  public failWithdrawal(id: string, reason: string, adminId: string): PayoutTransaction {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) throw new Error('Failure reason is mandatory.');

    const payouts = storageService.getPayouts();
    const idx = payouts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Withdrawal transaction not found.');

    const txn = payouts[idx];
    const updated: PayoutTransaction = {
      ...txn,
      status: 'failed',
      withdrawalState: 'FAILED',
      failureReason: reason.trim(),
    };

    payouts[idx] = updated;
    try {
      localStorage.setItem('bear_payouts', JSON.stringify(payouts));
    } catch {}

    syncWithdrawalToFirestore(updated);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'WITHDRAWAL_FAILED',
      targetType: 'WITHDRAWAL',
      targetId: id,
      previousValue: txn.withdrawalState,
      newValue: 'FAILED',
      reason: reason.trim(),
    });

    return updated;
  }

  public refundWithdrawal(id: string, reason: string, adminId: string): PayoutTransaction {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) throw new Error('Refund justification is mandatory.');

    const payouts = storageService.getPayouts();
    const idx = payouts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Withdrawal transaction not found.');

    const txn = payouts[idx];
    if (txn.withdrawalState === 'REFUNDED') {
      throw new Error('This transaction has already been refunded.');
    }

    const updated: PayoutTransaction = {
      ...txn,
      status: 'failed',
      withdrawalState: 'REFUNDED',
      failureReason: `Refunded: ${reason.trim()}`,
    };

    payouts[idx] = updated;
    try {
      localStorage.setItem('bear_payouts', JSON.stringify(payouts));
    } catch {}

    // Refund grossCoins back to user profile
    const profile = storageService.getProfile();
    const refundedCoins = txn.grossCoins || 2000;
    profile.coinsBalance += refundedCoins;
    try {
      localStorage.setItem('bear_profile', JSON.stringify(profile));
    } catch {}

    // Add WITHDRAWAL_REFUND to Honey Coin ledger
    const currentLedger = storageService.getLedger();
    const ledgerItem: ActivityLedgerItem = {
      id: 'ledg-ref-' + Date.now().toString(36),
      timestamp: Date.now(),
      type: 'WITHDRAWAL_REFUND',
      title: `Refund: ${refundedCoins} Honey Coins restored (${reason.trim()})`,
      coinsDelta: refundedCoins,
      cashDelta: refundedCoins / this.settings.coinUsdRate,
      referenceId: txn.id,
      status: 'confirmed',
      rewardRuleVersion: this.settings.rewardRuleVersion,
    };
    try {
      localStorage.setItem('bear_ledger', JSON.stringify([ledgerItem, ...currentLedger]));
    } catch {}

    syncWithdrawalToFirestore(updated);
    syncUserToFirestore(profile);
    syncLedgerToFirestore(ledgerItem);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'WITHDRAWAL_REFUNDED',
      targetType: 'WITHDRAWAL',
      targetId: id,
      previousValue: txn.withdrawalState,
      newValue: 'REFUNDED',
      reason: reason.trim(),
    });

    return updated;
  }

  // ==========================================
  // HONEY COIN LEDGER
  // ==========================================

  public getLedger(filter?: {
    type?: string;
    search?: string;
  }): ActivityLedgerItem[] {
    this.assertAdmin();
    let ledger = storageService.getLedger();
    if (filter?.type && filter.type !== 'all') {
      ledger = ledger.filter((l) => l.type === filter.type);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      ledger = ledger.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          (l.referenceId && l.referenceId.toLowerCase().includes(q))
      );
    }
    return ledger;
  }

  // ==========================================
  // FINANCES
  // ==========================================

  public getFinancialSummary(): FinancialMetrics {
    this.assertAdmin();
    const campaigns = advertiserService.getCampaigns();
    const payouts = storageService.getPayouts();

    let campaignRevenueUsd = 0;
    let promotionalRevenueUsd = 0;
    campaigns.forEach((c) => {
      const val = c.currency === 'XAF' ? (c.payment?.amountPaid || 0) / 600 : c.payment?.amountPaid || 0;
      if (c.type === 'INCENTIVIZED') {
        campaignRevenueUsd += val;
      } else {
        promotionalRevenueUsd += val;
      }
    });

    const platformFeesUsd = payouts
      .filter((p) => p.withdrawalState === 'PAID')
      .reduce((acc, p) => acc + (p.feeUsd || 0), 0);

    const grossRevenueUsd = campaignRevenueUsd + promotionalRevenueUsd + platformFeesUsd;

    const outstandingUserCoins = this.users.reduce((acc, u) => acc + u.coinsBalance, 0);
    const outstandingUserLiabilitiesUsd = outstandingUserCoins / this.settings.coinUsdRate;

    const pendingWithdrawalsCoins = payouts
      .filter((p) => p.withdrawalState === 'WITHDRAWAL_REQUESTED' || p.withdrawalState === 'PROCESSING')
      .reduce((acc, p) => acc + (p.grossCoins || 0), 0);
    const pendingWithdrawalsUsd = pendingWithdrawalsCoins / this.settings.coinUsdRate;

    const userRewardsCostUsd = storageService
      .getLedger()
      .filter((l) => l.type === 'TASK_REWARD' || l.type === 'task_completed')
      .reduce((acc, l) => acc + (l.coinsDelta / this.settings.coinUsdRate), 0);
    const paymentProcessingCostsUsd = payouts.filter((p) => p.withdrawalState === 'PAID').length * 0.15;
    const adNetworkCostsUsd = 0;
    const refundsUsd = payouts.filter((p) => p.withdrawalState === 'REFUNDED').reduce((acc, p) => acc + (p.netUsd || 0), 0);

    const totalCostsUsd = userRewardsCostUsd + paymentProcessingCostsUsd + adNetworkCostsUsd + refundsUsd;
    const netPlatformMarginUsd = Math.max(0, grossRevenueUsd - totalCostsUsd);
    const netMarginPercentage = grossRevenueUsd > 0 ? (netPlatformMarginUsd / grossRevenueUsd) * 100 : 0;

    return {
      campaignRevenueUsd: Math.round(campaignRevenueUsd * 100) / 100,
      promotionalRevenueUsd: Math.round(promotionalRevenueUsd * 100) / 100,
      platformFeesUsd: Math.round(platformFeesUsd * 100) / 100,
      grossRevenueUsd: Math.round(grossRevenueUsd * 100) / 100,
      outstandingUserCoins,
      outstandingUserLiabilitiesUsd: Math.round(outstandingUserLiabilitiesUsd * 100) / 100,
      pendingWithdrawalsCoins,
      pendingWithdrawalsUsd: Math.round(pendingWithdrawalsUsd * 100) / 100,
      userRewardsCostUsd: Math.round(userRewardsCostUsd * 100) / 100,
      paymentProcessingCostsUsd: Math.round(paymentProcessingCostsUsd * 100) / 100,
      adNetworkCostsUsd,
      refundsUsd: Math.round(refundsUsd * 100) / 100,
      totalCostsUsd: Math.round(totalCostsUsd * 100) / 100,
      netPlatformMarginUsd: Math.round(netPlatformMarginUsd * 100) / 100,
      netMarginPercentage: Math.round(netMarginPercentage * 10) / 10,
    };
  }

  // ==========================================
  // REPORTS
  // ==========================================

  public getReports(period: 'daily' | 'weekly' | 'monthly'): ReportSummaryItem[] {
    this.assertAdmin();
    const ledger = storageService.getLedger();
    const payouts = storageService.getPayouts();
    const campaigns = advertiserService.getCampaigns();
    const users = this.users;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayTasks = ledger.filter(
      (l) => (l.type === 'TASK_REWARD' || l.type === 'task_completed') && l.timestamp >= todayStart.getTime()
    );
    const todayCoins = todayTasks.reduce((acc, l) => acc + (l.coinsDelta || 0), 0);
    const todayPayoutsUsd = payouts
      .filter((p) => p.timestamp >= todayStart.getTime())
      .reduce((acc, p) => acc + (p.netUsd || 0), 0);
    let todayCampRevUsd = 0;
    campaigns
      .filter((c) => new Date(c.createdAt).getTime() >= todayStart.getTime())
      .forEach((c) => {
        todayCampRevUsd += c.currency === 'XAF' ? (c.payment?.amountPaid || 0) / 600 : c.payment?.amountPaid || 0;
      });
    const todayNewUsers = users.filter((u) => u.joinedAt >= todayStart.getTime()).length;

    const label = period === 'daily' ? 'Today' : period === 'weekly' ? 'This Week' : 'This Month';
    return [
      {
        period: label,
        newUsersCount: todayNewUsers,
        tasksCompletedCount: todayTasks.length,
        honeyCoinsIssued: todayCoins,
        withdrawalsVolumeUsd: Math.round(todayPayoutsUsd * 100) / 100,
        campaignRevenueUsd: Math.round(todayCampRevUsd * 100) / 100,
        netMarginUsd: Math.round((todayCampRevUsd - todayPayoutsUsd) * 100) / 100,
      },
    ];
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  public getSettings(): AdminSettings {
    this.assertAdmin();
    return { ...this.settings };
  }

  public updateSettings(
    updates: Partial<AdminSettings>,
    reason: string,
    adminId: string
  ): AdminSettings {
    const admin = this.assertAdmin(adminId);
    if (!reason.trim()) {
      throw new Error('Mandatory justification reason required to update system settings.');
    }

    const prev = { ...this.settings };
    this.settings = {
      ...this.settings,
      ...updates,
    };
    this.save(STORAGE_KEY_ADMIN_SETTINGS, this.settings);

    this.logAuditEvent({
      adminId: admin.id,
      adminEmail: admin.email,
      action: 'ADMIN_SETTINGS_UPDATED',
      targetType: 'SETTINGS',
      targetId: 'system_config',
      previousValue: JSON.stringify(prev),
      newValue: JSON.stringify(this.settings),
      reason: reason.trim(),
    });

    return { ...this.settings };
  }
}

export const adminService = new AdminService();
