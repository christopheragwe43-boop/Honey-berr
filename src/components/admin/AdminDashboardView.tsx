import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { AdminTabId } from '../../types/admin';
import { formatCoins, formatCash } from '../../services/storageService';
import {
  AlertTriangle,
  ArrowRight,
  Users,
  Megaphone,
  CheckSquare,
  CreditCard,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Layers,
  ArrowUpRight,
  Crown,
  Wallet,
  Trophy,
  Coins,
  Calendar
} from 'lucide-react';

interface AdminDashboardViewProps {
  onNavigateTab: (tab: AdminTabId, filter?: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigateTab }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    try {
      const data = adminService.getDashboardStats();
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-[#2D4739] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-[#786F66]">Loading administrative operations data...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-2">
        <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
        <h3 className="font-bold text-sm text-[#23382D]">Failed to load operational statistics</h3>
        <p className="text-xs text-[#7A7167]">Administrative authorization check failed or backend unavailable.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* SECTION 1: REQUIRES ATTENTION (PROMINENT OPERATIONAL BANNER) */}
      {stats.attentionItems.length > 0 ? (
        <div className="bg-white rounded-3xl border border-[#E4DDD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-[#23382D]">
                  Requires Attention
                </h2>
                <p className="text-xs text-[#7A7167]">
                  Operational items awaiting administrative evaluation and fulfillment.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FAF0E1] text-[#D9822B] border border-[#E8CD96]">
              {stats.attentionItems.length} Action{stats.attentionItems.length > 1 ? 's' : ''} Needed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {stats.attentionItems.map((item: any) => (
              <div
                key={item.id}
                onClick={() => onNavigateTab(item.actionTab, item.targetFilter)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 group ${
                  item.severity === 'high'
                    ? 'bg-[#FFF8F6] border-[#F2C2B8] hover:border-red-400'
                    : 'bg-[#FFFBF5] border-[#F0E4D2] hover:border-[#D9822B]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold ${
                        item.severity === 'high' ? 'text-red-800' : 'text-[#8B5E14]'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white border border-[#EADFCF]">
                      {item.count}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#70675D] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-white text-[#2D4739] group-hover:bg-[#2D4739] group-hover:text-white transition-all shadow-2xs shrink-0 mt-0.5">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-emerald-200 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-[#23382D]">All clear! No items require immediate attention.</h3>
              <p className="text-xs text-[#7A7167]">All campaigns reviewed and withdrawal queues cleared.</p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: USER EARNINGS HEADLINE (WEEKLY EARNINGS AS MAIN PROTAGONIST & SEPARATED BALANCES) */}
      <div className="bg-white rounded-3xl border border-[#E4DDD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F2ECE1] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <Crown className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-base sm:text-lg text-[#23382D]">
                  Platform User Earnings
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Weekly Protagonist
                </span>
              </div>
              <p className="text-xs text-[#7A7167]">
                Track member earnings across time horizons. Weekly earnings represent the core active engine.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('users')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D4739] hover:bg-[#23382D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <span>View All Individual Users</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hero Row: Weekly (Protagonist) + Monthly + Yearly */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* Main Protagonist: Weekly Earnings (Spans 6 cols on desktop) */}
          <div
            onClick={() => onNavigateTab('users')}
            className="lg:col-span-6 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1C3327] via-[#233F30] to-[#2D4739] text-white p-5 sm:p-6 shadow-md border border-emerald-900 cursor-pointer group hover:scale-[1.01] transition-all"
          >
            <div className="absolute top-0 right-0 w-44 h-44 bg-emerald-500/10 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  <Crown className="w-4 h-4" />
                </span>
                <span className="text-xs font-extrabold tracking-wider uppercase text-emerald-300">
                  👑 Main Protagonist · This Week's Earnings
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-200 bg-emerald-800/60 px-2 py-0.5 rounded-full border border-emerald-600/40">
                Mon - Fri Active
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-display font-black text-3xl sm:text-4xl text-white tracking-tight">
                  {(stats.userEarnings?.weekly?.xaf || 0).toLocaleString()} FCFA
                </span>
                <span className="text-sm font-bold text-amber-300">
                  ({(stats.userEarnings?.weekly?.coins || 0).toLocaleString()} HC)
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-emerald-200/90 mt-1.5">
                <span>≈ ${(stats.userEarnings?.weekly?.usd || 0).toFixed(2)} USD value</span>
                <span>•</span>
                <span className="font-semibold text-white">
                  {stats.userEarnings?.weekly?.activeEarnersCount || 0} active users earned this week
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-emerald-800/60 flex items-center justify-between text-xs text-emerald-300 font-semibold">
              <span>View user-by-user weekly breakdown</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* This Month's Earnings */}
          <div
            onClick={() => onNavigateTab('users')}
            className="lg:col-span-3 bg-white rounded-2xl border border-[#E4DDD2] p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">This Month</span>
                <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
                  <Calendar className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-bold text-xl sm:text-2xl text-[#23382D]">
                  {(stats.userEarnings?.monthly?.xaf || 0).toLocaleString()} FCFA
                </div>
                <div className="text-xs font-bold text-[#D9822B] mt-0.5">
                  {(stats.userEarnings?.monthly?.coins || 0).toLocaleString()} Honey Coins
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#8C8379] mt-3 pt-2 border-t border-[#F2ECE1]">
              ≈ ${(stats.userEarnings?.monthly?.usd || 0).toFixed(2)} USD accrued this month
            </p>
          </div>

          {/* This Year's Earnings */}
          <div
            onClick={() => onNavigateTab('users')}
            className="lg:col-span-3 bg-white rounded-2xl border border-[#E4DDD2] p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">This Year</span>
                <span className="p-1.5 rounded-lg bg-[#E8F0EA] text-[#2D4739]">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-bold text-xl sm:text-2xl text-[#23382D]">
                  {(stats.userEarnings?.yearly?.xaf || 0).toLocaleString()} FCFA
                </div>
                <div className="text-xs font-bold text-[#2D4739] mt-0.5">
                  {(stats.userEarnings?.yearly?.coins || 0).toLocaleString()} Honey Coins
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#8C8379] mt-3 pt-2 border-t border-[#F2ECE1]">
              ≈ ${(stats.userEarnings?.yearly?.usd || 0).toFixed(2)} USD cumulative YTD
            </p>
          </div>
        </div>

        {/* Segregated Lifetime Earnings vs Current Active Balances (Explicitly Kept Separate) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* Total Amount Earned by Users (Lifetime) */}
          <div
            onClick={() => onNavigateTab('users')}
            className="p-4 rounded-2xl bg-[#FFFBF5] border border-[#E8CD96] hover:border-[#D9822B] transition-all cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
                  <Trophy className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-[#704612] uppercase tracking-wide">
                  Total Amount Earned by Users
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#D9822B] border border-[#E8CD96]">
                Lifetime Accrued
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display font-bold text-2xl text-[#23382D]">
                {(stats.userEarnings?.lifetimeTotalEarned?.xaf || 0).toLocaleString()} FCFA
              </span>
              <span className="text-xs font-semibold text-[#8C8379]">
                ({(stats.userEarnings?.lifetimeTotalEarned?.coins || 0).toLocaleString()} HC)
              </span>
            </div>
            <p className="text-[11px] text-[#7A7167]">
              Cumulative lifetime earnings accrued across all tasks, ads, microtasks & referrals.
            </p>
          </div>

          {/* Total in Users Current Balance */}
          <div
            onClick={() => onNavigateTab('users')}
            className="p-4 rounded-2xl bg-[#F4F9F6] border border-emerald-200 hover:border-emerald-500 transition-all cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <Wallet className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                  Total in Users' Current Balance
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-emerald-800 border border-emerald-300">
                Active Unspent
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display font-bold text-2xl text-emerald-900">
                {(stats.userEarnings?.currentBalance?.xaf || 0).toLocaleString()} FCFA
              </span>
              <span className="text-xs font-semibold text-emerald-700">
                ({(stats.userEarnings?.currentBalance?.coins || 0).toLocaleString()} HC)
              </span>
            </div>
            <p className="text-[11px] text-[#7A7167]">
              Total liquid unspent balance currently held in users' wallets ready for Sunday cashouts.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 3: TOP OPERATIONAL METRICS OVERVIEW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Users */}
        <div
          onClick={() => onNavigateTab('users')}
          className="bg-white rounded-2xl border border-[#E8DFD2] p-4 sm:p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">Users</span>
            <span className="p-2 rounded-xl bg-[#FAF7F2] text-[#2D4739] group-hover:bg-[#2D4739] group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-bold text-2xl text-[#23382D]">
              {stats.users.total}
            </span>
            <span className="text-[11px] text-emerald-700 font-semibold">
              {stats.users.active} active
            </span>
          </div>
          <p className="text-[11px] text-[#8C8379] mt-1">
            {stats.users.newCount} joined this week
          </p>
        </div>

        {/* Campaigns Review */}
        <div
          onClick={() => onNavigateTab('campaigns')}
          className="bg-white rounded-2xl border border-[#E8DFD2] p-4 sm:p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">Campaigns</span>
            <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B] group-hover:bg-[#D9822B] group-hover:text-white transition-colors">
              <Megaphone className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-bold text-2xl text-[#23382D]">
              {stats.campaigns.published}
            </span>
            <span className="text-[11px] text-[#D9822B] font-bold">
              {stats.campaigns.pendingReview} in review
            </span>
          </div>
          <p className="text-[11px] text-[#8C8379] mt-1">
            {stats.campaigns.waitingResponse} waiting advertiser response
          </p>
        </div>

        {/* Withdrawals */}
        <div
          onClick={() => onNavigateTab('withdrawals')}
          className="bg-white rounded-2xl border border-[#E8DFD2] p-4 sm:p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">Withdrawals</span>
            <span className="p-2 rounded-xl bg-[#FAF7F2] text-[#2D4739] group-hover:bg-[#2D4739] group-hover:text-white transition-colors">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-bold text-2xl text-[#23382D]">
              {stats.withdrawals.pending}
            </span>
            <span className="text-[11px] text-[#8C8379] font-medium">pending</span>
          </div>
          <p className="text-[11px] text-[#8C8379] mt-1">
            {stats.withdrawals.paidToday} paid today · {stats.withdrawals.failed} failed
          </p>
        </div>

        {/* Net Platform Margin */}
        <div
          onClick={() => onNavigateTab('finances')}
          className="bg-white rounded-2xl border border-[#E8DFD2] p-4 sm:p-5 shadow-xs cursor-pointer hover:border-[#2D4739] transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C8379]">Net Margin</span>
            <span className="p-2 rounded-xl bg-[#E8F0EA] text-[#2D4739] group-hover:bg-[#2D4739] group-hover:text-white transition-colors">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-bold text-2xl text-[#23382D]">
              ${stats.finances.netPlatformMarginUsd.toFixed(2)}
            </span>
            <span className="text-[11px] text-emerald-700 font-bold">USD</span>
          </div>
          <p className="text-[11px] text-[#8C8379] mt-1">
            From ${stats.finances.campaignRevenueUsd.toFixed(2)} total rev
          </p>
        </div>
      </div>

      {/* SECTION 3: OPERATIONAL BREAKDOWNS (USERS & CAMPAIGNS & TASKS) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campaigns Pipeline Status */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
                <Megaphone className="w-4 h-4" />
              </span>
              <h3 className="font-display font-bold text-base text-[#23382D]">
                Campaigns Pipeline
              </h3>
            </div>
            <button
              onClick={() => onNavigateTab('campaigns')}
              className="text-xs font-bold text-[#D9822B] hover:text-[#23382D] flex items-center gap-1 cursor-pointer"
            >
              <span>Manage</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#F2EAE0]">
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#5C534A]">Pending Review (New Submissions)</span>
              <span className="font-bold text-[#D9822B] bg-[#FAF0E1] px-2 py-0.5 rounded-full">
                {stats.campaigns.pendingReview}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#5C534A]">Waiting for Advertiser Response</span>
              <span className="font-semibold text-[#8C8379] bg-[#FAF7F2] px-2 py-0.5 rounded-full">
                {stats.campaigns.waitingResponse}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#5C534A]">Published & Live</span>
              <span className="font-bold text-emerald-800 bg-[#E8F0EA] px-2 py-0.5 rounded-full">
                {stats.campaigns.published}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#5C534A]">Paused by Admin / Owner</span>
              <span className="font-semibold text-[#8C8379]">{stats.campaigns.paused}</span>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#5C534A]">Completed</span>
              <span className="font-semibold text-[#8C8379]">{stats.campaigns.completed}</span>
            </div>
          </div>
        </div>

        {/* Financial Overview (Clean Separation) */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#E8F0EA] text-[#2D4739]">
                <DollarSign className="w-4 h-4" />
              </span>
              <h3 className="font-display font-bold text-base text-[#23382D]">
                Financial Overview
              </h3>
            </div>
            <button
              onClick={() => onNavigateTab('finances')}
              className="text-xs font-bold text-[#2D4739] hover:text-[#D9822B] flex items-center gap-1 cursor-pointer"
            >
              <span>Full Ledger</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D5] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#786F66]">Gross Campaign Revenue</span>
                <span className="text-[#23382D] font-bold">${stats.finances.campaignRevenueUsd.toFixed(2)} USD</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#786F66]">Platform Withdrawal Fees (2%)</span>
                <span className="text-[#23382D] font-bold">+${stats.finances.platformFeesUsd.toFixed(2)} USD</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#786F66]">User Reward Costs</span>
                <span className="text-red-700 font-bold">-${stats.finances.userRewardsCostUsd.toFixed(2)} USD</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#786F66]">Payment Gateway & MoMo Costs</span>
                <span className="text-red-700 font-bold">-${stats.finances.paymentCostsUsd.toFixed(2)} USD</span>
              </div>
              <div className="pt-2 border-t border-[#E2D9CC] flex items-center justify-between text-xs">
                <span className="font-bold text-[#23382D]">Net Operating Margin</span>
                <span className="font-display font-bold text-sm text-emerald-800">
                  ${stats.finances.netPlatformMarginUsd.toFixed(2)} USD
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#FFF8EB] border border-[#F0DFBD] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-[#8B6017]">
                <Clock className="w-4 h-4" />
                <span>Pending User Withdrawals</span>
              </div>
              <span className="font-bold text-[#8B6017]">
                ${stats.finances.pendingWithdrawalsUsd.toFixed(2)} USD
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
