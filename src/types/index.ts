export type TaskType = 'ad' | 'website' | 'micro_task' | 'daily_streak';

export interface Task {
  id: string;
  type: TaskType;
  title: string;
  company: string;
  category: string;
  rewardCoins: number;
  durationSeconds: number;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Quick';
  completed?: boolean;
  cooldownUntil?: number;
  tags: string[];
  // Authoritative MicroWorkers task payout in USD
  taskPayoutUsd?: number;
  source?: 'microworkers' | 'direct';
  // For ads
  adVideoUrl?: string;
  adThumbnail?: string;
  adBrandColor?: string;
  // For website visits
  siteUrl?: string;
  siteSnippet?: string;
  minScrollRequired?: boolean;
  // For micro tasks
  microTaskType?: 'categorization' | 'sentiment' | 'transcription' | 'receipt';
  microTaskPrompt?: string;
  microTaskOptions?: string[];
  correctOptionIndex?: number;
}

export type PaymentMethodType =
  | 'mtn_momo'
  | 'orange_money'
  | 'airtm'
  | 'paypal'
  | 'crypto'
  | 'bank'
  | 'giftcard'
  | 'mobilemoney';

export interface PaymentMethodOption {
  id: PaymentMethodType;
  name: string;
  iconName: string;
  category: string;
  region: 'CM' | 'GLOBAL' | 'ALL';
  minCoins: number; // e.g. 2000 coins = $2.00 / 1,200 XAF
  processingTime: string;
  feePercentage: number;
  placeholder: string;
  fieldLabel: string;
  description: string;
  searchAppName?: string;
  appStoreUrl?: string;
  playStoreUrl?: string;
  webUrl?: string;
  transferHighlight?: string;
  cryptoNetworks?: { label: string; symbol: string; minCoins: number; networkFee: string }[];
  giftCardBrands?: { name: string; denominations: number[]; icon: string }[];
}

export type WithdrawalState =
  | 'AVAILABLE'
  | 'WITHDRAWAL_REQUESTED'
  | 'PROCESSING'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED';

export type PayoutStatus = 'pending' | 'security_review' | 'processing' | 'completed' | 'flagged' | 'failed';

export interface PayoutTransaction {
  id: string;
  timestamp: number;
  requestedAt: number;
  processedAt?: number;
  method: PaymentMethodType;
  methodDetail: string; // e.g. "alex@example.com" or "0x7a...bc"
  
  // Financial breakdown
  grossCoins: number;
  feeCoins: number;
  netCoins: number;
  grossUsd: number;
  feeUsd: number;
  netUsd: number;

  // Compatibility fields
  coinsAmount: number; // same as grossCoins
  cashAmount: number; // same as netUsd or grossUsd

  status: PayoutStatus;
  withdrawalState: WithdrawalState;
  txHash?: string;
  paymentReference?: string;
  fraudRiskScore: number; // 0 - 100 (lower is safer)
  completedAt?: number;
  note?: string;
  failureReason?: string;
  userName?: string;
}

export type LedgerTransactionType =
  | 'TASK_REWARD'
  | 'DEPOSIT'
  | 'CAMPAIGN_AD_COST'
  | 'WITHDRAWAL_HOLD'
  | 'WITHDRAWAL_FEE'
  | 'WITHDRAWAL_PAYMENT'
  | 'WITHDRAWAL_REFUND'
  | 'ADMIN_ADJUSTMENT'
  | 'task_completed'
  | 'ad_watched'
  | 'website_visited'
  | 'referral_bonus'
  | 'streak_reward'
  | 'payout';

export interface ActivityLedgerItem {
  id: string;
  timestamp: number;
  type: LedgerTransactionType;
  title: string;
  coinsDelta: number; // positive for earn/refund, negative for hold/fee/payout
  cashDelta: number;
  referenceId?: string;
  status: 'confirmed' | 'pending';
  rewardRuleVersion?: string;
}

export interface TaskRewardTransaction {
  id: string;
  userId: string;
  taskId: string;
  source: 'microworkers' | 'direct';
  taskPayoutUsd: number;
  honeyCoinsAwarded: number;
  rewardRuleVersion: string;
  status: 'credited' | 'duplicate_prevented';
  createdAt: number;
}

export interface ReferralUser {
  id: string;
  name: string;
  joinedAt: number;
  bonusEarnedCoins: number; // 100 Honey Coins per successful sign-up
  commissionEarnedCoins?: number; // legacy backward compatibility
  tier?: 1 | 2;
  tasksCompleted?: number;
  status: 'active' | 'idle';
}

export interface LeaderboardUser {
  rank: number;
  id: string;
  username: string;
  avatarSeed: string;
  coinsEarned: number;
  cashEarned: number;
  badgeTitle: string;
  isCurrentUser?: boolean;
  tasksDone: number;
  streakDays: number;
}

export interface FraudSecurityReport {
  overallTrustScore: number; // 0 to 100
  tabSwitchCount: number;
  botScore: number;
  humanInteractionPurity: number; // %
  lastAuditTimestamp: number;
  ipReputation: 'Clean' | 'Moderate' | 'Flagged';
  deviceFingerprintStatus: 'Verified' | 'Unrecognized';
  rateLimitStatus: 'Optimal' | 'Caution' | 'Blocked';
  alerts: {
    id: string;
    timestamp: number;
    severity: 'low' | 'medium' | 'high';
    message: string;
    resolved: boolean;
  }[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: 'USER' | 'ADMIN' | 'SUPER_ADMIN' | 'SUPPORT' | 'FINANCE';
  status?: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  coinsBalance: number;
  lifetimeCoinsEarned: number;
  lifetimeCashWithdrawn: number;
  dailyStreak: number;
  lastStreakClaimTimestamp: number;
  referralCode: string;
  referredBy?: string;
  xp: number; // Experience Points earned from using the platform
  availableXp: number; // XP available to exchange (every 1,000 XP -> Ticket or 100 Coins)
  raffleTickets: number; // Tickets accumulated for gift card giveaways
  trustScore?: number; // legacy compatibility
  completedTaskIds: string[];
  country?: string;
}
