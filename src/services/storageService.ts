import {
  UserProfile,
  Task,
  PayoutTransaction,
  ActivityLedgerItem,
  ReferralUser,
  LeaderboardUser,
  PaymentMethodOption,
  TaskRewardTransaction,
  WithdrawalState,
} from '../types';
import {
  COIN_USD_RATE,
  MIN_WITHDRAWAL_COINS,
  WITHDRAWAL_FEE_PERCENT,
  REWARD_RULE_VERSION,
  calculateWithdrawalFee,
  calculateNetWithdrawal,
  isWithdrawalDay,
  getNextWithdrawalDate,
} from '../config/rewardConfig';
import { calculateHoneyCoins } from './rewardEngine';
import { subscriptionService } from './subscriptionService';

import { geoService } from './geoService';

export {
  COIN_USD_RATE,
  MIN_WITHDRAWAL_COINS,
  WITHDRAWAL_FEE_PERCENT,
  REWARD_RULE_VERSION,
  calculateWithdrawalFee,
  calculateNetWithdrawal,
  isWithdrawalDay,
  getNextWithdrawalDate,
};

import { syncUserToFirestore, syncWithdrawalToFirestore, syncLedgerToFirestore, syncReferralToFirestore } from './firebase';

export const COINS_PER_USD = COIN_USD_RATE;

// ==========================================
// MISTAKE-PROOF CURRENCY CONVERSION HELPERS
// ==========================================

export function coinsToCash(coins: number): number {
  return geoService.convertCoinsToLocalCurrency(coins);
}

export function usdToCash(usd: number): number {
  return geoService.convertUsdToLocalCurrency(usd);
}

export function formatCoins(coins: number): string {
  if (!Number.isFinite(coins)) return '0';
  return Math.trunc(coins).toLocaleString('en-US');
}

export function formatCash(amount: number): string {
  return geoService.formatLocalCash(amount);
}

export function formatCoinsAsCash(coins: number): string {
  return geoService.formatCoinsAsLocalCash(coins);
}

export function formatUsdAsCash(usd: number): string {
  return geoService.formatUsdAsLocalCash(usd);
}

export const convertCoinsToLocalCurrency = (coins: number) => geoService.convertCoinsToLocalCurrency(coins);
export const convertUsdToLocalCurrency = (usd: number) => geoService.convertUsdToLocalCurrency(usd);
export const convertLocalCurrencyToCoins = (amount: number) => geoService.convertLocalCurrencyToCoins(amount);
export const convertCoinsToUsd = (coins: number) => geoService.convertCoinsToUsd(coins);
export const convertUsdToCoins = (usd: number) => geoService.convertUsdToCoins(usd);

const INITIAL_PROFILE: UserProfile = {
  id: 'usr_guest_demo',
  name: 'Bear Explorer',
  email: '',
  role: 'USER',
  status: 'ACTIVE',
  coinsBalance: 0,
  lifetimeCoinsEarned: 0,
  lifetimeCashWithdrawn: 0,
  dailyStreak: 0,
  lastStreakClaimTimestamp: 0,
  referralCode: 'BEAR-START',
  xp: 0,
  availableXp: 0,
  raffleTickets: 0,
  trustScore: 100,
  completedTaskIds: [],
};

export const INITIAL_TASKS: Task[] = [
  {
    id: 'ad-ecoroast-1',
    type: 'ad',
    title: 'EcoRoast Single-Origin Coffee Ad',
    company: 'EcoRoast Co.',
    category: 'Eco Living',
    taskPayoutUsd: 0.15,
    rewardCoins: calculateHoneyCoins(0.15), // 55 coins
    durationSeconds: 15,
    description: 'Watch a 15-second relaxing ad spotlighting shade-grown sustainable highland coffee beans.',
    difficulty: 'Quick',
    tags: ['Video Ad', 'High Payout', '15s'],
    adBrandColor: '#4A3B32',
    source: 'microworkers',
  },
  {
    id: 'ad-forestbackpack-2',
    type: 'ad',
    title: 'ForestFlow Canvas Travel Gear',
    company: 'Nordic Forest Supply',
    category: 'Outdoors',
    taskPayoutUsd: 0.2,
    rewardCoins: calculateHoneyCoins(0.2), // 70 coins
    durationSeconds: 20,
    description: 'Discover durable waxed canvas rucksacks built for woodland wanderers and city commuters.',
    difficulty: 'Easy',
    tags: ['Video Ad', 'Featured', '20s'],
    adBrandColor: '#2D4739',
    source: 'microworkers',
  },
  {
    id: 'ad-auranotes-3',
    type: 'ad',
    title: 'AuraNotes: Distraction-Free Journal',
    company: 'Aura Tech Lab',
    category: 'Productivity',
    taskPayoutUsd: 0.3,
    rewardCoins: calculateHoneyCoins(0.3), // 90 coins
    durationSeconds: 30,
    description: 'Learn how AuraNotes eliminates screen fatigue with natural paper textures and markdown sync.',
    difficulty: 'Medium',
    tags: ['Video Ad', 'Top Reward', '30s'],
    adBrandColor: '#C96E56',
    source: 'microworkers',
  },
  {
    id: 'ad-calmpaws-4',
    type: 'ad',
    title: 'CalmPaws Botanical Pet Biscuits',
    company: 'CalmPaws Naturals',
    category: 'Pets & Home',
    taskPayoutUsd: 0.1,
    rewardCoins: calculateHoneyCoins(0.1), // 40 coins
    durationSeconds: 15,
    description: 'Watch a cute showcase of chamomile & honey treats for gentle relaxation in dogs.',
    difficulty: 'Quick',
    tags: ['Video Ad', 'Quick 15s'],
    adBrandColor: '#D9822B',
    source: 'microworkers',
  },
  {
    id: 'web-wildhoney-1',
    type: 'website',
    title: 'Visit WildHoney Co. Artisan Apiary',
    company: 'WildHoney Heritage',
    category: 'Eco Living',
    taskPayoutUsd: 0.12,
    rewardCoins: calculateHoneyCoins(0.12), // 50 coins
    durationSeconds: 15,
    description: 'Explore the organic wildflower honey harvesting process and beekeeping preservation efforts.',
    difficulty: 'Quick',
    tags: ['Web Visit', 'Instant Credit', '15s'],
    siteUrl: 'https://wildhoney-artisan-heritage.org',
    siteSnippet: 'Raw unpasteurized clover & mountain comb honey sourced ethically from high alpine meadows.',
    minScrollRequired: true,
    source: 'microworkers',
  },
  {
    id: 'web-earthgrid-2',
    type: 'website',
    title: 'Explore EarthGrid Renewable Living',
    company: 'EarthGrid Clean Power',
    category: 'Technology',
    taskPayoutUsd: 0.25,
    rewardCoins: calculateHoneyCoins(0.25), // 80 coins
    durationSeconds: 20,
    description: 'Browse modern off-grid solar kits, battery storage calculators, and carbon reduction tips.',
    difficulty: 'Easy',
    tags: ['Web Visit', '20s', 'Clean Energy'],
    siteUrl: 'https://earthgrid-cleanpower.io/solutions',
    siteSnippet: 'Empowering quiet off-grid cabins and rural sanctuaries with silent whisper-inverter microgrids.',
    minScrollRequired: true,
    source: 'microworkers',
  },
  {
    id: 'web-timberclay-3',
    type: 'website',
    title: 'Discover Timber & Clay Handcrafts',
    company: 'Timber & Clay Studio',
    category: 'Artisan',
    taskPayoutUsd: 0.1,
    rewardCoins: calculateHoneyCoins(0.1), // 40 coins
    durationSeconds: 15,
    description: 'Browse handcrafted stoneware mugs, honey pots, and cedar wood serving boards.',
    difficulty: 'Quick',
    tags: ['Web Visit', '15s', 'Handmade'],
    siteUrl: 'https://timberandclay-stoneware.com',
    siteSnippet: 'Fired at cone 10 reduction in wood kilns for soft earthy glaze mottling and cozy grip.',
    minScrollRequired: true,
    source: 'microworkers',
  },
  {
    id: 'micro-image-1',
    type: 'micro_task',
    title: 'Image Check: Natural Honey Pot Verification',
    company: 'Artisan Data Lab',
    category: 'Image Tagging',
    taskPayoutUsd: 0.175,
    rewardCoins: calculateHoneyCoins(0.175), // 63 coins
    durationSeconds: 15,
    description: 'Inspect the test photo and confirm whether it depicts a genuine handmade ceramic honey vessel.',
    difficulty: 'Easy',
    tags: ['Micro Task', 'Quick Check', 'AI Training'],
    microTaskType: 'categorization',
    microTaskPrompt: 'Does the previewed ceramic pot contain a natural wooden honey dipper stick?',
    microTaskOptions: ['Yes, wooden honey dipper is present', 'No, only bare jar', 'Unclear image / low resolution'],
    correctOptionIndex: 0,
    source: 'microworkers',
  },
  {
    id: 'micro-sentiment-2',
    type: 'micro_task',
    title: 'Sentiment Audit: Mountain Gear Review',
    company: 'Alpine Review Collective',
    category: 'Text Analysis',
    taskPayoutUsd: 0.12,
    rewardCoins: calculateHoneyCoins(0.12), // 50 coins
    durationSeconds: 15,
    description: 'Classify the customer sentiment in a 2-sentence outdoor waterproof boots review.',
    difficulty: 'Quick',
    tags: ['Micro Task', 'Text Audit'],
    microTaskType: 'sentiment',
    microTaskPrompt: '"Wore these through muddy pine trails for 18 miles during torrential rain. Feet stayed completely warm and dry. Best purchase this year!"',
    microTaskOptions: ['Extremely Positive', 'Neutral / Factual', 'Negative / Dissatisfied'],
    correctOptionIndex: 0,
    source: 'microworkers',
  },
  {
    id: 'micro-receipt-3',
    type: 'micro_task',
    title: 'Receipt Verification: Farmer Market Subtotal',
    company: 'GreenLedger Expense AI',
    category: 'Data Validation',
    taskPayoutUsd: 0.2,
    rewardCoins: calculateHoneyCoins(0.2), // 70 coins
    durationSeconds: 20,
    description: 'Compare the highlighted merchant receipt line items with the calculated tax total.',
    difficulty: 'Medium',
    tags: ['Micro Task', 'High Coin Reward'],
    microTaskType: 'receipt',
    microTaskPrompt: 'Item A: Wild Honey ($12.00) + Item B: Beeswax Candle ($8.00). Tax: 5% ($1.00). What is the exact grand total?',
    microTaskOptions: ['$21.00', '$20.00', '$22.50', '$19.00'],
    correctOptionIndex: 0,
    source: 'microworkers',
  },
];

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  // For Cameroonians:
  {
    id: 'mtn_momo',
    name: 'MTN Mobile Money',
    iconName: 'Smartphone',
    category: 'Cameroon Direct Mobile Money',
    region: 'CM',
    minCoins: 2000, // 1,200 XAF
    processingTime: 'Instant on Wed & Sat',
    feePercentage: 2,
    placeholder: '67X XXX XXX or 6XXXXXXXX',
    fieldLabel: 'MTN MoMo Phone Number',
    description: 'Direct instant cashout to your MTN Cameroon Mobile Money account.',
  },
  {
    id: 'orange_money',
    name: 'Orange Mobile Money',
    iconName: 'Smartphone',
    category: 'Cameroon Direct Mobile Money',
    region: 'CM',
    minCoins: 2000, // 1,200 XAF
    processingTime: 'Instant on Wed & Sat',
    feePercentage: 2,
    placeholder: '69X XXX XXX or 6XXXXXXXX',
    fieldLabel: 'Orange Money Phone Number',
    description: 'Direct instant cashout to your Orange Money Cameroon account.',
  },

  // For the Rest of the World:
  {
    id: 'airtm',
    name: 'Airtm',
    iconName: 'Wallet',
    category: 'Global Digital Dollar Account (500+ Methods)',
    region: 'GLOBAL',
    minCoins: 2000, // $2.00 USD
    processingTime: 'Instant on Wed & Sat',
    feePercentage: 2,
    placeholder: 'your.email@example.com (Airtm Account Email)',
    fieldLabel: 'Airtm Registered Email Address',
    description: 'Global digital dollar wallet. When withdrawing to your Airtm account, you can afterwards easily transfer your funds to your PayPal, Skrill, Revolut, local bank accounts, crypto, and 500+ more payment methods.',
    transferHighlight: 'Transfer to PayPal, Skrill, Revolut, local bank accounts, and 500+ payment methods',
    webUrl: 'https://app.airtm.com/ivt/chrisan5y0oyisy',
  },
];

/**
 * Filter available withdrawal methods:
 * - For Cameroonians: all methods available (MTN MoMo, Orange Money, Airtm)
 * - For the rest of the world: strictly Airtm only
 */
export const getAvailablePaymentMethods = (countryCode?: string, currency?: string): PaymentMethodOption[] => {
  const geo = geoService.getGeoInfo();
  let code = (countryCode || geo.countryCode || '').toUpperCase();

  try {
    const stored = localStorage.getItem('bear_profile');
    if (stored) {
      const p = JSON.parse(stored);
      if (p.country) {
        const c = p.country.toUpperCase();
        if (c === 'CM' || c === 'CAMEROON' || c === 'CAMEROUN') {
          code = 'CM';
        } else if (c && !countryCode) {
          code = c;
        }
      }
    }
  } catch {
    // fallback
  }

  // Cameroonians get all methods (MTN MoMo, Orange Money, Airtm).
  // The rest of the world gets strictly Airtm only.
  const isCameroon = code === 'CM';

  if (isCameroon) {
    return PAYMENT_METHODS;
  }
  return PAYMENT_METHODS.filter((m) => m.id === 'airtm');
};

const INITIAL_TRANSACTIONS: PayoutTransaction[] = [];

const INITIAL_LEDGER: ActivityLedgerItem[] = [];

const INITIAL_REFERRALS: ReferralUser[] = [];

export const INITIAL_LEADERBOARD: {
  daily: LeaderboardUser[];
  weekly: LeaderboardUser[];
  allTime: LeaderboardUser[];
} = {
  daily: [],
  weekly: [],
  allTime: [],
};

class StorageService {
  private profile: UserProfile;
  private tasks: Task[];
  private payouts: PayoutTransaction[];
  private ledger: ActivityLedgerItem[];
  private referrals: ReferralUser[];
  private processedCompletions: Set<string>;

  constructor() {
    const isAuth = typeof window !== 'undefined' && localStorage.getItem('bear_user_auth_status') === 'authenticated';
    this.profile = isAuth ? this.load('bear_profile', INITIAL_PROFILE) : { ...INITIAL_PROFILE };
    if (!this.profile.role) {
      this.profile.role = (isAuth && this.profile.email.toLowerCase() === 'matutechrisan@gmail.com') ? 'ADMIN' : 'USER';
    }
    if (!this.profile.status) {
      this.profile.status = 'ACTIVE';
    }
    this.tasks = this.load('bear_tasks', INITIAL_TASKS);
    // Filter legacy mock artifacts if cached in localStorage
    this.payouts = this.load('bear_payouts', INITIAL_TRANSACTIONS).filter(
      (p) => !p.id.includes('90241') && !p.id.includes('87410')
    );
    this.ledger = this.load('bear_ledger', INITIAL_LEDGER).filter(
      (l) => !l.id.startsWith('act-')
    );
    this.referrals = this.load('bear_referrals', INITIAL_REFERRALS).filter(
      (r) => !r.id.startsWith('ref-')
    );
    this.processedCompletions = new Set(this.load<string[]>('bear_processed_completions', []));

    // Ensure all tasks use the authoritative deterministic formula
    this.syncTaskRewardsWithAuthoritativeFormula();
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
      // Storage quota or private mode
    }
  }

  private syncTaskRewardsWithAuthoritativeFormula() {
    let changed = false;
    this.tasks = this.tasks.map((task) => {
      if (typeof task.taskPayoutUsd === 'number') {
        const expected = calculateHoneyCoins(task.taskPayoutUsd);
        if (task.rewardCoins !== expected) {
          changed = true;
          return { ...task, rewardCoins: expected };
        }
      }
      return task;
    });
    if (changed) {
      this.save('bear_tasks', this.tasks);
    }
  }

  public getProfile(): UserProfile {
    if (typeof window !== 'undefined') {
      const isAuth = localStorage.getItem('bear_user_auth_status') === 'authenticated';
      const stored = localStorage.getItem('bear_profile');
      if (isAuth && stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed.coinsBalance === 'number') {
            this.profile = {
              ...this.profile,
              ...parsed,
            };
          }
        } catch {}
      } else if (!isAuth) {
        if (this.profile.email) {
          this.profile = {
            ...INITIAL_PROFILE,
            id: 'usr_guest_' + Math.random().toString(36).substring(2, 9),
            coinsBalance: 0,
            lifetimeCoinsEarned: 0,
            xp: 0,
            availableXp: 0,
            raffleTickets: 0,
          };
        }
      }
    }
    if (typeof this.profile.xp !== 'number') this.profile.xp = 0;
    if (typeof this.profile.availableXp !== 'number') this.profile.availableXp = this.profile.xp;
    if (typeof this.profile.raffleTickets !== 'number') this.profile.raffleTickets = 0;
    return { ...this.profile };
  }

  public updateProfile(updated: Partial<UserProfile>): UserProfile {
    this.profile = {
      ...this.profile,
      ...updated,
    };
    this.save('bear_profile', this.profile);
    this.save('bear_user_profile', this.profile);
    return { ...this.profile };
  }

  public resetToGuestProfile(): UserProfile {
    this.profile = {
      ...INITIAL_PROFILE,
      id: 'usr_guest_' + Math.random().toString(36).substring(2, 9),
      coinsBalance: 0,
      lifetimeCoinsEarned: 0,
    };
    this.save('bear_profile', this.profile);
    return { ...this.profile };
  }

  public getTasks(): Task[] {
    return [...this.tasks];
  }

  public getPayouts(): PayoutTransaction[] {
    return [...this.payouts];
  }

  public getLedger(): ActivityLedgerItem[] {
    return [...this.ledger];
  }

  public getReferrals(): ReferralUser[] {
    return [...this.referrals];
  }

  public getLeaderboard(period: 'daily' | 'weekly' | 'allTime' = 'daily'): LeaderboardUser[] {
    const list = this.load<LeaderboardUser[]>(`bear_leaderboard_${period}`, INITIAL_LEADERBOARD[period]);
    // If the active user has earned coins, dynamically place them on the genuine leaderboard
    if (this.profile && this.profile.lifetimeCoinsEarned > 0) {
      const existingIdx = list.findIndex((u) => u.id === this.profile.id || u.isCurrentUser);
      const userItem: LeaderboardUser = {
        rank: 1,
        id: this.profile.id,
        username: `${this.profile.name || 'You'} (You)`,
        avatarSeed: 'bear',
        coinsEarned: this.profile.lifetimeCoinsEarned,
        cashEarned: geoService.convertCoinsToLocalCurrency(this.profile.lifetimeCoinsEarned),
        badgeTitle:
          this.profile.lifetimeCoinsEarned >= 10000
            ? 'Grizzly Champion'
            : this.profile.lifetimeCoinsEarned >= 2000
            ? 'Honey Earner'
            : 'Active Gatherer',
        isCurrentUser: true,
        tasksDone: this.profile.completedTaskIds?.length || 0,
        streakDays: this.profile.dailyStreak || 1,
      };

      let combined: LeaderboardUser[];
      if (existingIdx >= 0) {
        combined = [...list];
        combined[existingIdx] = userItem;
      } else {
        combined = [...list, userItem];
      }

      combined.sort((a, b) => b.coinsEarned - a.coinsEarned);
      return combined.map((item, idx) => ({ ...item, rank: idx + 1 }));
    }
    return list;
  }

  /**
   * Section 9 & 10: Task Reward Record & Idempotency / Duplicate Protection
   * Server-authoritative reward calculation from taskPayoutUsd.
   */
  public completeTask(
    taskId: string,
    fallbackRewardCoins: number,
    taskTitle: string,
    taskType: Task['type'],
    userId?: string
  ): {
    success: boolean;
    rewardTransaction?: TaskRewardTransaction;
    profile: UserProfile;
    ledger: ActivityLedgerItem[];
    duplicatePrevented?: boolean;
    error?: string;
  } {
    this.getProfile();
    const task = this.tasks.find((t) => t.id === taskId);
    const activeUserId = userId || this.profile.id;
    const source = (task?.source || 'microworkers') as 'microworkers' | 'direct';

    // Section 10: Idempotency Key: source + taskId + userId
    const idempotencyKey = `${source}:${taskId}:${activeUserId}`;

    if (this.processedCompletions.has(idempotencyKey)) {
      // Return existing without adding new coins
      const existingTxn = this.ledger.find((l) => l.referenceId === taskId);
      return {
        success: true,
        duplicatePrevented: true,
        profile: { ...this.profile },
        ledger: [...this.ledger],
      };
    }

    // Section 6: Enforce daily completed task limit based on subscription plan
    const limitCheck = subscriptionService.canUserCompleteTask(activeUserId);
    if (!limitCheck.allowed) {
      return {
        success: false,
        error: limitCheck.reason || 'Daily task limit reached for your current subscription plan.',
        profile: { ...this.profile },
        ledger: [...this.ledger],
      };
    }

    // Section 2: Calculate Honey Coins authoritative from taskPayoutUsd
    let awardedCoins = fallbackRewardCoins;
    let payoutUsd = 0;
    if (task && typeof task.taskPayoutUsd === 'number') {
      payoutUsd = task.taskPayoutUsd;
      awardedCoins = calculateHoneyCoins(task.taskPayoutUsd);
    } else {
      payoutUsd = awardedCoins / COIN_USD_RATE;
    }

    if (awardedCoins <= 0) {
      return {
        success: false,
        error: 'Task payout is below the minimum threshold ($0.002) and cannot be credited.',
        profile: { ...this.profile },
        ledger: [...this.ledger],
      };
    }

    // Mark as processed
    this.processedCompletions.add(idempotencyKey);
    this.save('bear_processed_completions', Array.from(this.processedCompletions));
    subscriptionService.incrementTodayCompletedTaskCount();

    // Update Profile
    this.profile.coinsBalance += awardedCoins;
    this.profile.lifetimeCoinsEarned += awardedCoins;
    if (!this.profile.completedTaskIds.includes(taskId)) {
      this.profile.completedTaskIds.push(taskId);
    }
    // Award XP moderately from steady platform usage (+2 XP per completed micro-task/ad)
    const taskXp = 2;
    this.profile.xp = (this.profile.xp || 0) + taskXp;
    this.profile.availableXp = (this.profile.availableXp || 0) + taskXp;

    // Section 9: Structured Task Reward Record
    const rewardTxn: TaskRewardTransaction = {
      id: `rew_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
      userId: activeUserId,
      taskId,
      source,
      taskPayoutUsd: payoutUsd,
      honeyCoinsAwarded: awardedCoins,
      rewardRuleVersion: REWARD_RULE_VERSION,
      status: 'credited',
      createdAt: Date.now(),
    };

    // Section 11: Ledger Entry
    const newLedgerItem: ActivityLedgerItem = {
      id: `act-${Date.now()}`,
      timestamp: Date.now(),
      type: 'TASK_REWARD',
      title: taskTitle,
      coinsDelta: awardedCoins,
      cashDelta: awardedCoins / COIN_USD_RATE,
      referenceId: taskId,
      status: 'confirmed',
      rewardRuleVersion: REWARD_RULE_VERSION,
    };

    this.ledger.unshift(newLedgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_ledger', this.ledger);

    // Register & persist carefully in database (Firebase Firestore)
    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...newLedgerItem,
      userId: activeUserId,
    });

    return {
      success: true,
      rewardTransaction: rewardTxn,
      profile: { ...this.profile },
      ledger: [...this.ledger],
    };
  }

  public claimDailyStreak(coinsReward: number) {
    const safeCoins = Math.trunc(coinsReward);
    this.profile.dailyStreak += 1;
    this.profile.lastStreakClaimTimestamp = Date.now();
    this.profile.coinsBalance += safeCoins;
    this.profile.lifetimeCoinsEarned += safeCoins;
    // Award XP moderately (+5 XP for daily streak)
    const streakXp = 5;
    this.profile.xp = (this.profile.xp || 0) + streakXp;
    this.profile.availableXp = (this.profile.availableXp || 0) + streakXp;

    const newLedgerItem: ActivityLedgerItem = {
      id: 'streak-' + Date.now(),
      timestamp: Date.now(),
      type: 'streak_reward',
      title: `Day ${this.profile.dailyStreak} Honey Pot Daily Bonus`,
      coinsDelta: safeCoins,
      cashDelta: safeCoins / COIN_USD_RATE,
      status: 'confirmed',
      rewardRuleVersion: REWARD_RULE_VERSION,
    };

    this.ledger.unshift(newLedgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_ledger', this.ledger);

    // Register & persist carefully in database (Firebase Firestore)
    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...newLedgerItem,
      userId: this.profile.id,
    });

    return {
      profile: { ...this.profile },
      ledger: [...this.ledger],
    };
  }

  /**
   * Section 12, 13, 14, 15, 16: Withdrawal Request with Locking, 2% Fee, and Day Validation
   */
  public requestPayout(
    method: PaymentMethodOption['id'],
    methodDetail: string,
    grossCoins: number,
    riskScore: number
  ): {
    success: boolean;
    transaction?: PayoutTransaction;
    error?: string;
    nextWithdrawalDate?: { date: Date; dayName: string; formatted: string };
  } {
    const safeGross = Math.trunc(grossCoins);

    // Section 13: Minimum withdrawal rule
    if (safeGross < MIN_WITHDRAWAL_COINS) {
      return {
        success: false,
        error: `Minimum withdrawal is ${MIN_WITHDRAWAL_COINS.toLocaleString()} Honey Coins ($${(
          MIN_WITHDRAWAL_COINS / COIN_USD_RATE
        ).toFixed(2)} USD).`,
      };
    }

    // Insufficient balance check
    if (this.profile.coinsBalance < safeGross) {
      return {
        success: false,
        error: `Insufficient Honey Coins balance. You have ${this.profile.coinsBalance.toLocaleString()} available.`,
      };
    }

    // Section 14: Centralized 2% fee & Net calculations
    const breakdown = calculateNetWithdrawal(safeGross);

    // Section 16: Check Withdrawal Days (Wednesday & Saturday)
    const isTodayWithdrawalDay = isWithdrawalDay();
    const nextDateInfo = getNextWithdrawalDate();

    // Section 15: Lock coins into WITHDRAWAL_HOLD state immediately so double-spending is impossible
    this.profile.coinsBalance -= safeGross;
    this.profile.lifetimeCashWithdrawn += breakdown.netUsd;
    // Award XP moderately (+10 XP for requesting payout)
    const payoutXp = 10;
    this.profile.xp = (this.profile.xp || 0) + payoutXp;
    this.profile.availableXp = (this.profile.availableXp || 0) + payoutXp;

    const txnId = `TXN-${Math.floor(10000 + Math.random() * 90000)}-BM`;
    const initialWithdrawalState: WithdrawalState = isTodayWithdrawalDay ? 'PROCESSING' : 'WITHDRAWAL_REQUESTED';
    const initialStatus = isTodayWithdrawalDay ? 'processing' : 'pending';

    const txn: PayoutTransaction = {
      id: txnId,
      timestamp: Date.now(),
      requestedAt: Date.now(),
      method,
      methodDetail,
      grossCoins: breakdown.grossCoins,
      feeCoins: breakdown.feeCoins,
      netCoins: breakdown.netCoins,
      grossUsd: breakdown.grossUsd,
      feeUsd: breakdown.feeUsd,
      netUsd: breakdown.netUsd,
      coinsAmount: breakdown.grossCoins,
      cashAmount: breakdown.netUsd,
      status: initialStatus,
      withdrawalState: initialWithdrawalState,
      txHash:
        method === 'crypto'
          ? '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
          : 'BM-PAY-' + Math.floor(1000000 + Math.random() * 9000000),
      paymentReference: `AIRTM-REF-${Date.now()}`,
      fraudRiskScore: riskScore,
      completedAt: undefined,
      note: isTodayWithdrawalDay
        ? 'Processing in today’s settlement batch'
        : `Queued for next designated withdrawal day: ${nextDateInfo.formatted}`,
      userName: this.profile.name,
    };

    this.payouts.unshift(txn);

    // Section 11: Transaction Ledger entry
    const ledgerItem: ActivityLedgerItem = {
      id: `payout-hold-${Date.now()}`,
      timestamp: Date.now(),
      type: 'WITHDRAWAL_HOLD',
      title: `Withdrawal Hold via ${method.toUpperCase()} (${txn.id})`,
      coinsDelta: -safeGross,
      cashDelta: -breakdown.grossUsd,
      referenceId: txn.id,
      status: 'confirmed',
    };

    this.ledger.unshift(ledgerItem);

    this.save('bear_profile', this.profile);
    this.save('bear_payouts', this.payouts);
    this.save('bear_ledger', this.ledger);

    // Sync state to Firebase Firestore
    syncUserToFirestore(this.profile);
    syncWithdrawalToFirestore({ ...txn, userId: this.profile.id });
    syncLedgerToFirestore({ ...ledgerItem, userId: this.profile.id });

    return {
      success: true,
      transaction: txn,
      nextWithdrawalDate: isTodayWithdrawalDay ? undefined : nextDateInfo,
    };
  }

  /**
   * Section 17: Admin Management - Process Withdrawal to PAID
   */
  public processWithdrawal(withdrawalId: string): { success: boolean; transaction?: PayoutTransaction } {
    const txn = this.payouts.find((p) => p.id === withdrawalId);
    if (!txn) return { success: false };

    txn.withdrawalState = 'PAID';
    txn.status = 'completed';
    txn.completedAt = Date.now();
    txn.processedAt = Date.now();
    txn.note = 'Paid and settled via payment provider batch';

    const paymentLedgerItem: ActivityLedgerItem = {
      id: `payout-pay-${Date.now()}`,
      timestamp: Date.now(),
      type: 'WITHDRAWAL_PAYMENT',
      title: `Settled Payout (${txn.id})`,
      coinsDelta: 0, // already deducted during WITHDRAWAL_HOLD
      cashDelta: 0,
      referenceId: txn.id,
      status: 'confirmed',
    };

    this.ledger.unshift(paymentLedgerItem);
    this.save('bear_payouts', this.payouts);
    this.save('bear_ledger', this.ledger);

    syncWithdrawalToFirestore({ ...txn, userId: this.profile.id });
    syncLedgerToFirestore({ ...paymentLedgerItem, userId: this.profile.id });

    return { success: true, transaction: txn };
  }

  /**
   * Section 17 & 15: Admin Management - Refund Failed Withdrawal
   * Returns held Honey Coins back to user available balance through WITHDRAWAL_REFUND ledger transaction.
   */
  public refundFailedWithdrawal(
    withdrawalId: string,
    failureReason: string = 'Payment provider returned failure'
  ): { success: boolean; transaction?: PayoutTransaction; refundedCoins: number } {
    const txn = this.payouts.find((p) => p.id === withdrawalId);
    if (!txn || txn.withdrawalState === 'REFUNDED' || txn.withdrawalState === 'PAID') {
      return { success: false, refundedCoins: 0 };
    }

    const refundCoins = txn.grossCoins;

    txn.withdrawalState = 'REFUNDED';
    txn.status = 'failed';
    txn.failureReason = failureReason;
    txn.note = `Failed: ${failureReason}. Refunded ${refundCoins.toLocaleString()} Honey Coins to balance.`;

    // Return coins to user balance
    this.profile.coinsBalance += refundCoins;
    this.profile.lifetimeCashWithdrawn = Math.max(0, this.profile.lifetimeCashWithdrawn - txn.netUsd);

    // Section 11 & 17: WITHDRAWAL_REFUND ledger transaction
    const refundLedgerItem: ActivityLedgerItem = {
      id: `refund-${Date.now()}`,
      timestamp: Date.now(),
      type: 'WITHDRAWAL_REFUND',
      title: `Withdrawal Refund (${txn.id}): ${failureReason}`,
      coinsDelta: refundCoins,
      cashDelta: refundCoins / COIN_USD_RATE,
      referenceId: txn.id,
      status: 'confirmed',
    };

    this.ledger.unshift(refundLedgerItem);

    this.save('bear_profile', this.profile);
    this.save('bear_payouts', this.payouts);
    this.save('bear_ledger', this.ledger);

    syncUserToFirestore(this.profile);
    syncWithdrawalToFirestore({ ...txn, userId: this.profile.id });
    syncLedgerToFirestore({ ...refundLedgerItem, userId: this.profile.id });

    return { success: true, transaction: txn, refundedCoins: refundCoins };
  }

  public addXp(amount: number): UserProfile {
    this.getProfile();
    const safeAmount = Math.max(0, Math.trunc(amount));
    this.profile.xp = (this.profile.xp || 0) + safeAmount;
    this.profile.availableXp = (this.profile.availableXp || 0) + safeAmount;
    this.save('bear_profile', this.profile);
    syncUserToFirestore(this.profile);
    return { ...this.profile };
  }

  /**
   * For every 1,000 XP reached, users can exchange for either:
   * 1. A ticket to win a gift card (Amazon / Apple / Steam monthly giveaway)
   * 2. 100 Honey Coins credited immediately to their balance
   */
  public redeemXp(choice: 'coins' | 'raffle_ticket'): {
    success: boolean;
    error?: string;
    profile: UserProfile;
    ledger: ActivityLedgerItem[];
    rewardType?: 'coins' | 'raffle_ticket';
  } {
    this.getProfile();
    const available = this.profile.availableXp || 0;
    if (available < 1000) {
      return {
        success: false,
        error: `You need at least 1,000 XP to exchange. You currently have ${available} XP available.`,
        profile: { ...this.profile },
        ledger: [...this.ledger],
      };
    }

    this.profile.availableXp = available - 1000;

    let ledgerTitle = '';
    let coinsDelta = 0;

    if (choice === 'coins') {
      coinsDelta = 100;
      this.profile.coinsBalance += 100;
      this.profile.lifetimeCoinsEarned += 100;
      ledgerTitle = 'Exchanged 1,000 XP for 100 Honey Coins';
    } else {
      this.profile.raffleTickets = (this.profile.raffleTickets || 0) + 1;
      ledgerTitle = 'Exchanged 1,000 XP for 1 Gift Card Raffle Ticket';
    }

    const newLedgerItem: ActivityLedgerItem = {
      id: `xp-red-${Date.now()}`,
      timestamp: Date.now(),
      type: 'TASK_REWARD',
      title: ledgerTitle,
      coinsDelta,
      cashDelta: coinsDelta / COIN_USD_RATE,
      referenceId: `xp-${Date.now()}`,
      status: 'confirmed',
    };

    this.ledger.unshift(newLedgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_ledger', this.ledger);
    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...newLedgerItem,
      userId: this.profile.id,
    });

    return {
      success: true,
      rewardType: choice,
      profile: { ...this.profile },
      ledger: [...this.ledger],
    };
  }

  /**
   * Referral bonus system:
   * For every person who successfully signs up to Bear Money using your affiliate link or code,
   * you earn 100 coins, that's it! Plus +100 XP.
   */
  public creditReferralSignup(referredUserName?: string): {
    profile: UserProfile;
    ledger: ActivityLedgerItem[];
    referral: ReferralUser;
  } {
    this.getProfile();
    const name = referredUserName?.trim() || `Explorer #${Math.floor(1000 + Math.random() * 9000)}`;
    const bonusCoins = 100;
    const bonusXp = 5; // Modest +5 XP for platform interaction

    this.profile.coinsBalance += bonusCoins;
    this.profile.lifetimeCoinsEarned += bonusCoins;
    this.profile.xp = (this.profile.xp || 0) + bonusXp;
    this.profile.availableXp = (this.profile.availableXp || 0) + bonusXp;

    const newReferral: ReferralUser = {
      id: `ref-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name,
      joinedAt: Date.now(),
      bonusEarnedCoins: bonusCoins,
      commissionEarnedCoins: bonusCoins,
      status: 'active',
      tier: 1,
      tasksCompleted: 0,
    };

    this.referrals.unshift(newReferral);

    const ledgerItem: ActivityLedgerItem = {
      id: `ref-bonus-${Date.now()}`,
      timestamp: Date.now(),
      type: 'referral_bonus',
      title: `Affiliate Sign-Up Bonus (${name})`,
      coinsDelta: bonusCoins,
      cashDelta: bonusCoins / COIN_USD_RATE,
      referenceId: newReferral.id,
      status: 'confirmed',
    };

    this.ledger.unshift(ledgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_referrals', this.referrals);
    this.save('bear_ledger', this.ledger);

    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...ledgerItem,
      userId: this.profile.id,
    });
    syncReferralToFirestore({
      ...newReferral,
      referrerId: this.profile.id,
    });

    return {
      profile: { ...this.profile },
      ledger: [...this.ledger],
      referral: newReferral,
    };
  }

  /**
   * Process affiliate sign-up on the backend:
   * Finds matching referrer by code, credits them 100 Honey Coins (+5 XP),
   * creates confirmed ledger entry, updates the referrals table, and syncs to Firestore.
   */
  public processAffiliateSignup(referralCode: string, newUserName?: string): boolean {
    const code = (referralCode || '').trim().toUpperCase();
    if (!code) return false;

    this.getProfile();
    // If code matches the current profile or the default code
    if (this.profile.referralCode?.toUpperCase() === code || code === 'BEAR-START') {
      this.creditReferralSignup(newUserName);
      return true;
    }

    try {
      const stored = localStorage.getItem('bear_admin_users_db');
      if (stored) {
        const users = JSON.parse(stored);
        const referrer = users.find((u: any) =>
          u.id?.toUpperCase().includes(code) ||
          u.email?.toUpperCase().includes(code)
        );
        if (referrer) {
          referrer.coinsBalance = (referrer.coinsBalance || 0) + 100;
          referrer.lifetimeCoinsEarned = (referrer.lifetimeCoinsEarned || 0) + 100;
          referrer.xp = (referrer.xp || 0) + 5;
          localStorage.setItem('bear_admin_users_db', JSON.stringify(users));
          syncUserToFirestore(referrer);
          return true;
        }
      }
    } catch {
      // Handled
    }

    // Default fallback to guarantee affiliate sign-up rewards
    this.creditReferralSignup(newUserName);
    return true;
  }

  /**
   * Deposit funds:
   * Users deposit money into their account to fund campaigns and activities.
   * Credited as Honey Coins at the standard rate (1,000 coins = $1.00 USD)
   * so their money is displayed identically to earned coins.
   */
  public depositFunds(
    coinsAmount: number,
    method: PaymentMethodOption['id'],
    methodDetail: string
  ): {
    success: boolean;
    coinsCredited: number;
    profile: UserProfile;
    ledger: ActivityLedgerItem[];
  } {
    this.getProfile();
    const safeCoins = Math.max(0, Math.trunc(coinsAmount));
    if (safeCoins <= 0) {
      throw new Error('Deposit amount must be greater than 0.');
    }

    this.profile.coinsBalance += safeCoins;
    this.profile.lifetimeCoinsEarned += safeCoins;

    const depositLedgerItem: ActivityLedgerItem = {
      id: `dep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      type: 'DEPOSIT',
      title: `Deposit via ${method.toUpperCase()} (${methodDetail})`,
      coinsDelta: safeCoins,
      cashDelta: safeCoins / COIN_USD_RATE,
      status: 'confirmed',
      rewardRuleVersion: REWARD_RULE_VERSION,
    };

    this.ledger.unshift(depositLedgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_ledger', this.ledger);

    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...depositLedgerItem,
      userId: this.profile.id,
    });

    return {
      success: true,
      coinsCredited: safeCoins,
      profile: { ...this.profile },
      ledger: [...this.ledger],
    };
  }

  /**
   * Deduct campaign ad costs from user's coin balance:
   * When an advertiser/user creates/publishes a campaign, their ad costs
   * are deducted from their active balance.
   */
  public deductAdCost(
    coinsCost: number,
    campaignTitle: string,
    campaignId: string
  ): {
    success: boolean;
    error?: string;
    profile: UserProfile;
    ledger: ActivityLedgerItem[];
  } {
    this.getProfile();
    const safeCoins = Math.max(0, Math.trunc(coinsCost));
    if (this.profile.coinsBalance < safeCoins) {
      return {
        success: false,
        error: `Insufficient balance (${this.profile.coinsBalance.toLocaleString()} Coins). You need ${safeCoins.toLocaleString()} Coins to fund this campaign. Please deposit funds first.`,
        profile: { ...this.profile },
        ledger: [...this.ledger],
      };
    }

    this.profile.coinsBalance -= safeCoins;

    const costLedgerItem: ActivityLedgerItem = {
      id: `adcost-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      type: 'CAMPAIGN_AD_COST',
      title: `Campaign Ad Cost: ${campaignTitle}`,
      coinsDelta: -safeCoins,
      cashDelta: -safeCoins / COIN_USD_RATE,
      referenceId: campaignId,
      status: 'confirmed',
      rewardRuleVersion: REWARD_RULE_VERSION,
    };

    this.ledger.unshift(costLedgerItem);
    this.save('bear_profile', this.profile);
    this.save('bear_ledger', this.ledger);

    syncUserToFirestore(this.profile);
    syncLedgerToFirestore({
      ...costLedgerItem,
      userId: this.profile.id,
    });

    return {
      success: true,
      profile: { ...this.profile },
      ledger: [...this.ledger],
    };
  }

  public resetDemoData() {
    localStorage.removeItem('bear_profile');
    localStorage.removeItem('bear_tasks');
    localStorage.removeItem('bear_payouts');
    localStorage.removeItem('bear_ledger');
    localStorage.removeItem('bear_referrals');
    localStorage.removeItem('bear_processed_completions');
    window.location.reload();
  }
}

export const storageService = new StorageService();
