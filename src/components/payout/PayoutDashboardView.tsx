import React, { useState } from 'react';
import { UserProfile, PayoutTransaction, ActivityLedgerItem, PaymentMethodType } from '../../types';
import {
  storageService,
  getAvailablePaymentMethods,
  formatCoins,
  formatCoinsAsCash,
  formatUsdAsCash,
} from '../../services/storageService';
import { geoService } from '../../services/geoService';
import { PayoutRequestModal } from './PayoutRequestModal';
import { ReceiptModal } from './ReceiptModal';
import { XpExchangeModal } from './XpExchangeModal';
import { AdminWithdrawalQueueModal } from '../admin/AdminWithdrawalQueueModal';
import { DepositFundsModal } from './DepositFundsModal';
import { soundService } from '../../services/soundService';
import {
  isWithdrawalDay,
  isSaturdayClosed,
  isEarningDay,
  getNextWithdrawalDate,
  WITHDRAWAL_FEE_PERCENT,
  MIN_WITHDRAWAL_COINS,
} from '../../config/rewardConfig';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  CreditCard,
  Coins,
  Gift,
  Landmark,
  Smartphone,
  Clock,
  CheckCircle2,
  FileText,
  Filter,
  RefreshCw,
  Calculator,
  Calendar,
  FileSpreadsheet,
  ExternalLink,
  Sparkles
} from 'lucide-react';

interface PayoutDashboardViewProps {
  profile: UserProfile;
  payouts: PayoutTransaction[];
  ledger: ActivityLedgerItem[];
  onRequestPayout: (
    method: PaymentMethodType,
    methodDetail: string,
    coins: number,
    riskScore: number
  ) => void;
  onRefreshData?: () => void;
}

export const PayoutDashboardView: React.FC<PayoutDashboardViewProps> = ({
  profile,
  payouts,
  ledger,
  onRequestPayout,
  onRefreshData,
}) => {
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showXpModal, setShowXpModal] = useState(false);
  const [selectedReceiptTxn, setSelectedReceiptTxn] = useState<PayoutTransaction | null>(null);
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'payouts' | 'tasks' | 'referrals'>('all');

  const geo = geoService.getGeoInfo();
  const availableMethods = getAvailablePaymentMethods(geo.countryCode, geo.currency);
  const isCameroon = geo.countryCode === 'CM' || profile.country?.toUpperCase() === 'CM' || profile.country?.toUpperCase() === 'CAMEROON';

  // Interactive Live Converter State (Primary Input in Local Currency: FCFA)
  const initialLocal = Math.round(((profile.coinsBalance || 3000) / 1000) * 600);
  const [converterLocal, setConverterLocal] = useState<number>(initialLocal || 1800);
  const converterCoins = Math.round((converterLocal / 600) * 1000);

  const isTodayProcessing = isWithdrawalDay();
  const nextDateInfo = getNextWithdrawalDate();

  const filteredLedger = ledger.filter((item) => {
    if (ledgerFilter === 'all') return true;
    if (ledgerFilter === 'payouts') return ['payout', 'WITHDRAWAL_HOLD', 'WITHDRAWAL_FEE', 'WITHDRAWAL_PAYMENT', 'WITHDRAWAL_REFUND'].includes(item.type);
    if (ledgerFilter === 'tasks') return ['TASK_REWARD', 'ad_watched', 'website_visited', 'task_completed', 'streak_reward'].includes(item.type);
    if (ledgerFilter === 'referrals') return item.type === 'referral_bonus';
    return true;
  });

  const getMethodIcon = (id: PaymentMethodType) => {
    switch (id) {
      case 'mtn_momo':
        return <Smartphone className="w-4 h-4 text-amber-500" />;
      case 'orange_money':
        return <Smartphone className="w-4 h-4 text-orange-500" />;
      case 'airtm':
        return <Wallet className="w-4 h-4 text-blue-600" />;
      case 'paypal':
        return <Wallet className="w-4 h-4 text-[#D9822B]" />;
      case 'crypto':
        return <Coins className="w-4 h-4 text-emerald-700" />;
      case 'giftcard':
        return <Gift className="w-4 h-4 text-[#C96E56]" />;
      case 'bank':
        return <Landmark className="w-4 h-4 text-[#2D4739]" />;
      case 'mobilemoney':
      default:
        return <Smartphone className="w-4 h-4 text-[#8A631E]" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Weekly Earnings & Cashout Schedule Banner */}
      {isWithdrawalDay() ? (
        <div className="p-4 rounded-3xl bg-[#E8F0EA] border border-emerald-300 text-xs text-[#1E362A] flex flex-col sm:flex-row items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <Gift className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-[#1E362A] block">
                Today is Sunday: Official Cashout Day!
              </span>
              <p className="text-[11px] text-[#345945] mt-0.5 leading-relaxed">
                Cashout processing is active today! Transfer your Honey Coins directly to your 
                <strong> MTN Mobile Money</strong>, <strong>Orange Money</strong>, or <strong>Fapshi</strong> account with automatic checkout redirect.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundService.playTap();
              setShowPayoutModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-all shrink-0 cursor-pointer flex items-center gap-1.5 self-end sm:self-center"
          >
            <span>Withdraw Now</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#F4A261]" />
          </button>
        </div>
      ) : isSaturdayClosed() ? (
        <div className="p-4 rounded-3xl bg-[#FFF9EE] border border-[#E8CD96] text-xs text-[#8A631E] flex flex-col sm:flex-row items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#D9822B] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-[#6D3D0E] block">
                Saturday Notice: Earnings Closed · Sunday Cashout Tomorrow
              </span>
              <p className="text-[11px] text-[#7A501A] mt-0.5 leading-relaxed">
                Task earnings operate Monday through Friday. Today is platform accounting & ledger reconciliation. 
                <strong> Tomorrow (Sunday) is Cashout Day</strong> — all eligible members can withdraw via Fapshi!
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundService.playTap();
              setShowPayoutModal(true);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#D9822B] text-white font-bold text-xs hover:bg-[#C27324] transition-all shrink-0 cursor-pointer self-end sm:self-center"
          >
            Queue Cashout
          </button>
        </div>
      ) : (
        <div className="p-3.5 rounded-3xl bg-[#FAF7F2] border border-[#EAE3D6] text-xs text-[#6E665D] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D9822B] shrink-0" />
            <span>
              Earning period active (Monday–Friday). <strong>Sunday</strong> is our designated Cashout Day via Fapshi Mobile Money.
            </span>
          </div>
          <span className="text-[11px] text-[#8C8379] font-medium">
            Next settlement batch: {nextDateInfo.formatted}
          </span>
        </div>
      )}

      {/* Top Banner / Balances Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Main Available Balance */}
        <div className="md:col-span-2 bg-gradient-to-br from-[#2D4739] to-[#1E3327] rounded-3xl p-6 sm:p-7 text-[#FAF7F2] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-[#E8CD96]">
                Available Withdrawable Balance
              </span>
              <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-white/10 px-2.5 py-1 rounded-full backdrop-blur-xs">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {isTodayProcessing ? 'Batch Processing Active Today' : `Next Batch: ${nextDateInfo.formatted}`}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-display font-bold text-4xl sm:text-5xl text-white tracking-tight">
                {formatCoinsAsCash(profile.coinsBalance)}
              </span>
              <span className="font-display font-medium text-lg text-[#E8CD96]">
                ({formatCoins(profile.coinsBalance)} Honey Coins)
              </span>
            </div>

            <p className="text-xs text-[#CFDACF] max-w-md">
              1,000 Honey Coins convert directly to $1.00 USD. Designated cashout day: Sunday ({WITHDRAWAL_FEE_PERCENT}% Bear Money fee applied on cashout). Earn Monday–Friday!
            </p>
          </div>

          <div className="pt-6 mt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#E3ECE6]">
              <span>Lifetime Withdrawn: </span>
              <strong className="text-white font-semibold">
                {formatUsdAsCash(profile.lifetimeCashWithdrawn)}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  soundService.playTap();
                  setShowDepositModal(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-97 border border-white/20"
              >
                <ArrowDownLeft className="w-4 h-4 text-[#F4A261]" />
                <span>Deposit</span>
              </button>

              <button
                onClick={() => {
                  soundService.playTap();
                  setShowPayoutModal(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#D9822B] text-white font-semibold text-xs hover:bg-[#C27324] transition-all flex items-center gap-2 shadow-md cursor-pointer active:scale-97"
              >
                <span>Request Payout</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* XP Progress & Account Standing Card */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8E1D5] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs text-[#7A7167]">
              <span className="font-bold text-[#23382D]">Account XP</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
                <span>
                  {(profile.raffleTickets || 0) > 0
                    ? `${profile.raffleTickets} Raffle Ticket${profile.raffleTickets > 1 ? 's' : ''}`
                    : 'Activity Points'}
                </span>
              </span>
            </div>

            <div className="mt-4 text-center p-4 bg-[#FAF7F2] rounded-2xl border border-[#ECE5D8] space-y-2">
              <div className="text-3xl font-display font-bold text-[#23382D]">
                {(profile.xp || 0).toLocaleString()} <span className="text-sm font-semibold text-[#D9822B]">XP</span>
              </div>
              <div className="text-xs font-semibold text-[#8B6E32]">
                Platform Experience Points
              </div>

              {/* Progress towards next 1,000 XP milestone */}
              <div className="space-y-1 pt-1">
                <div className="w-full bg-[#E8E1D5] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#2D4739] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (((profile.availableXp || 0) % 1000) / 1000) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#7A7167]">
                  <span>{((profile.availableXp || 0) % 1000).toLocaleString()} / 1,000 XP</span>
                  <span>{Math.max(0, 1000 - ((profile.availableXp || 0) % 1000))} to next reward</span>
                </div>
              </div>

              {(profile.availableXp || 0) >= 1000 ? (
                <button
                  onClick={() => {
                    soundService.playTap();
                    setShowXpModal(true);
                  }}
                  className="mt-2 w-full py-2 px-3 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer animate-pulse"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
                  <span>Redeem 1,000 XP (Ticket or 100 Coins)</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundService.playTap();
                    setShowXpModal(true);
                  }}
                  className="mt-2 w-full py-1.5 px-3 rounded-xl bg-white border border-[#E0D7C8] text-[#5C5348] hover:bg-[#FAF7F2] transition-colors text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[#D9822B]" />
                  <span>View XP Exchange (Ticket or 100 Coins)</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-[#5E574F]">
            <div className="flex items-center justify-between">
              <span>Minimum Payout:</span>
              <span className="font-semibold text-[#2C2825]">
                {formatCoinsAsCash(MIN_WITHDRAWAL_COINS)} ({MIN_WITHDRAWAL_COINS.toLocaleString()} coins)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Settlement Day:</span>
              <span className="font-semibold text-emerald-700">Sunday</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Bear Money Fee:</span>
              <span className="font-semibold text-[#8B6E32]">{WITHDRAWAL_FEE_PERCENT}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Coins-to-Cash Calculator & Supported Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Converter Tool */}
        <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#23382D]">
            <Calculator className="w-4 h-4 text-[#D9822B]" />
            <span>Real-Time Coins Converter</span>
          </div>

          <p className="text-xs text-[#7A7167]">
            Calculate your cash earnings value in real time based on our 1,000 Coins = $1.00 USD formula.
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-[#23382D] block mb-1">
                Enter Amount in Local Currency (FCFA):
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="500"
                  min="0"
                  value={converterLocal}
                  onChange={(e) => setConverterLocal(Math.max(0, Math.trunc(Number(e.target.value))))}
                  className="w-full pl-3 pr-16 py-2 text-sm font-bold font-mono border border-[#D5CBBF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                />
                <span className="absolute right-3 top-2 text-xs font-extrabold text-[#2D4739]">
                  FCFA
                </span>
              </div>
              <div className="text-[10px] text-[#7A7167] mt-1 flex items-center justify-between">
                <span>Rate: 600 FCFA = 1,000 HC</span>
                <span className="font-bold text-[#8A5016]">
                  ≈ {converterCoins.toLocaleString()} Honey Coins
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EBE4D8] space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6A6258]">
                <span>Gross Value:</span>
                <span className="font-bold text-[#2C2825]">
                  {converterLocal.toLocaleString()} FCFA ({formatCoins(converterCoins)})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#8B6E32]">
                <span>Est. Net (after 2% fee):</span>
                <span className="font-display font-bold text-base text-[#2D4739]">
                  {Math.round(converterLocal * 0.98).toLocaleString()} FCFA
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Supported Payment Channels */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8E1D5] p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-[#23382D]">
                Supported Payout Methods
              </h3>
              <p className="text-xs text-[#7A7167]">
                {isCameroon
                  ? 'Available in Cameroon: MTN MoMo, Orange Money, and Airtm'
                  : 'Available Worldwide: Airtm (Transfer to PayPal, Skrill, Revolut, bank, & 500+ methods)'}
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full self-start sm:self-auto">
              Every Sunday
            </span>
          </div>

          <div className={`grid gap-3.5 ${availableMethods.length === 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {availableMethods.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-xl border border-[#EAE3D6] bg-[#FAF7F2] hover:bg-white hover:border-[#D5CBBF] transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getMethodIcon(m.id)}
                      <span className="font-bold text-xs text-[#2C2825]">{m.name}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-[#8B6E32] bg-[#FEF6E9] px-2 py-0.5 rounded-full">
                      2% Fee
                    </span>
                  </div>

                  <p className="text-[11px] text-[#6E665D] leading-relaxed">
                    {m.description}
                  </p>

                  {m.transferHighlight && (
                    <div className="p-2 rounded-lg bg-emerald-50/90 border border-emerald-200 text-[10px] text-emerald-800 font-medium">
                      💡 {m.transferHighlight}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#ECE5D8] flex items-center justify-between text-[11px] gap-2">
                  <span className="text-[#7A7167]">
                    Min {formatCoinsAsCash(Math.max(m.minCoins, MIN_WITHDRAWAL_COINS))}
                  </span>

                  {m.id === 'airtm' ? (
                    <a
                      href="https://app.airtm.com/ivt/chrisan5y0oyisy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2D4739] text-[#FAF7F2] hover:bg-[#23382D] text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                    >
                      <span>Visit Airtm Site</span>
                      <ExternalLink className="w-3 h-3 text-[#F4A261]" />
                    </a>
                  ) : (
                    <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      Direct Mobile Money
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payout History & Activity Ledger */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#23382D]">
              Activity & Payout Ledger
            </h3>
            <p className="text-xs text-[#7A7167]">
              Immutable record of micro-tasks, bonuses, and real-time cash withdrawals.
            </p>
          </div>

          {/* Ledger filters & Admin button */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#EFE9DF] rounded-xl border border-[#E3DCD0] text-xs font-semibold">
              <button
                onClick={() => {
                  soundService.playTap();
                  setLedgerFilter('all');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  ledgerFilter === 'all'
                    ? 'bg-white text-[#23382D] shadow-xs'
                    : 'text-[#6D655C] hover:text-[#23382D]'
                }`}
              >
                All Records
              </button>
              <button
                onClick={() => {
                  soundService.playTap();
                  setLedgerFilter('payouts');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  ledgerFilter === 'payouts'
                    ? 'bg-white text-[#23382D] shadow-xs'
                    : 'text-[#6D655C] hover:text-[#23382D]'
                }`}
              >
                Payouts Only
              </button>
              <button
                onClick={() => {
                  soundService.playTap();
                  setLedgerFilter('tasks');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  ledgerFilter === 'tasks'
                    ? 'bg-white text-[#23382D] shadow-xs'
                    : 'text-[#6D655C] hover:text-[#23382D]'
                }`}
              >
                Tasks & Ads
              </button>
              <button
                onClick={() => {
                  soundService.playTap();
                  setLedgerFilter('referrals');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  ledgerFilter === 'referrals'
                    ? 'bg-white text-[#23382D] shadow-xs'
                    : 'text-[#6D655C] hover:text-[#23382D]'
                }`}
              >
                Referrals
              </button>
            </div>
          </div>
        </div>

        {/* Ledger items list */}
        {filteredLedger.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center mx-auto text-lg">
              🍯
            </div>
            <p className="text-xs font-semibold text-[#2C2825]">No transactions recorded yet</p>
            <p className="text-[11px] text-[#7A7167]">Complete microtasks, watch ads, or invite friends to begin earning!</p>
          </div>
        ) : (
          <div className="divide-y divide-[#F2ECE1]">
            {filteredLedger.map((item) => {
              const isCredit = item.coinsDelta > 0;
              const matchingPayout = payouts.find((p) => p.id === item.referenceId);

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-[#FAF0E1] text-[#D9822B]'
                          : 'bg-[#F9ECE8] text-[#C96E56]'
                      }`}
                    >
                      {isCredit ? '🍯' : <CreditCard className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="font-semibold text-[#2C2825] truncate">
                        {item.title}
                      </div>
                      {/* Clean unboxed metadata with typographic separators */}
                      <div className="flex items-center gap-1.5 text-[11px] text-[#7A7167]">
                        <span>
                          {new Date(item.timestamp).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{item.type.replace(/_/g, ' ')}</span>
                        {item.rewardRuleVersion && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[10px]">Rule: {item.rewardRuleVersion}</span>
                          </>
                        )}
                        {matchingPayout && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              onClick={() => setSelectedReceiptTxn(matchingPayout)}
                              className="text-[#D9822B] hover:underline font-medium cursor-pointer"
                            >
                              View Receipt
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`font-display font-bold ${
                        isCredit ? 'text-emerald-700' : 'text-[#2C2825]'
                      }`}
                    >
                      {isCredit ? '+' : ''}
                      {formatCoins(item.coinsDelta)} coins
                    </div>
                    <div className="text-[11px] text-[#7A7167]">
                      {isCredit ? '+' : '-'}
                      {formatCoinsAsCash(Math.abs(item.coinsDelta))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payout Request Modal */}
      {showPayoutModal && (
        <PayoutRequestModal
          userCoins={profile.coinsBalance}
          onClose={() => setShowPayoutModal(false)}
          onSubmitPayout={(method, detail, coins, riskScore) => {
            onRequestPayout(method, detail, coins, riskScore);
            setShowPayoutModal(false);
          }}
        />
      )}

      {/* Deposit Funds Modal */}
      {showDepositModal && (
        <DepositFundsModal
          onClose={() => setShowDepositModal(false)}
          onDepositSuccess={(coinsCredited) => {
            storageService.depositFunds(coinsCredited, 'mtn_momo', profile.phone || profile.email || 'Direct Wallet');
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Official Receipt Modal */}
      {selectedReceiptTxn && (
        <ReceiptModal
          transaction={selectedReceiptTxn}
          onClose={() => setSelectedReceiptTxn(null)}
        />
      )}

      {/* XP Milestone Reward Modal */}
      {showXpModal && (
        <XpExchangeModal
          profile={profile}
          onClose={() => setShowXpModal(false)}
          onSuccess={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Admin Queue Modal */}
      {showAdminModal && (
        <AdminWithdrawalQueueModal
          payouts={payouts}
          onClose={() => setShowAdminModal(false)}
          onUpdate={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}
    </div>
  );
};

