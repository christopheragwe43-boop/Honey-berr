import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { FinancialMetrics } from '../../types/admin';
import { formatCoins } from '../../services/storageService';
import { DollarSign, TrendingUp, AlertCircle, ShieldCheck, ArrowDownRight, ArrowUpRight } from 'lucide-react';

export const AdminFinancesView: React.FC = () => {
  const [finances, setFinances] = useState<FinancialMetrics | null>(null);

  useEffect(() => {
    try {
      const data = adminService.getFinancialSummary();
      setFinances(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  if (!finances) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#E8F0EA] text-[#2D4739]">
            <DollarSign className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Financial Accounting & Platform Margin</h2>
            <p className="text-xs text-[#7A7167]">
              Authoritative financial ledger breakdown separating Gross Revenues, User Liabilities, Operating Costs, and Net Platform Economics.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* BLOCK 1: REVENUE STREAMS */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2EAE0] pb-3">
            <h3 className="font-display font-bold text-base text-[#23382D]">1. Revenue Streams</h3>
            <span className="font-display font-bold text-base text-emerald-800">
              ${finances.grossRevenueUsd.toFixed(2)} USD
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Incentivized Microtask Campaign Inflows</span>
              <strong className="text-[#23382D]">${finances.campaignRevenueUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Promotional Campaigns & Special Offers</span>
              <strong className="text-[#23382D]">${finances.promotionalRevenueUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Platform Withdrawal Processing Fees (2%)</span>
              <strong className="text-[#23382D]">${finances.platformFeesUsd.toFixed(2)} USD</strong>
            </div>
          </div>
        </div>

        {/* BLOCK 2: USER LIABILITIES & RESERVES */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2EAE0] pb-3">
            <h3 className="font-display font-bold text-base text-[#23382D]">2. User Liabilities & Coin Balances</h3>
            <span className="font-display font-bold text-base text-[#D9822B]">
              ${finances.outstandingUserLiabilitiesUsd.toFixed(2)} USD
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Circulating Honey Coins in User Accounts</span>
              <strong className="text-[#23382D]">{formatCoins(finances.outstandingUserCoins)} Coins</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Total User Liability at 1,000 Coins = $1.00 Rate</span>
              <strong className="text-[#D9822B]">${finances.outstandingUserLiabilitiesUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Pending Withdrawal Queue Obligations</span>
              <strong className="text-[#23382D]">${finances.pendingWithdrawalsUsd.toFixed(2)} USD</strong>
            </div>
          </div>
        </div>

        {/* BLOCK 3: COSTS */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2EAE0] pb-3">
            <h3 className="font-display font-bold text-base text-[#23382D]">3. Operational Costs</h3>
            <span className="font-display font-bold text-base text-red-700">
              -${finances.totalCostsUsd.toFixed(2)} USD
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Distributed Task Rewards Expense</span>
              <strong className="text-red-700">-${finances.userRewardsCostUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Payment Gateway & MoMo Partner Processing Fees</span>
              <strong className="text-red-700">-${finances.paymentProcessingCostsUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Ad-Network Infrastructure & Hosting Costs</span>
              <strong className="text-red-700">-${finances.adNetworkCostsUsd.toFixed(2)} USD</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]">
              <span className="text-[#554E46]">Issued Payment Refunds</span>
              <strong className="text-[#7A7167]">${finances.refundsUsd.toFixed(2)} USD</strong>
            </div>
          </div>
        </div>

        {/* BLOCK 4: PLATFORM ECONOMICS */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2EAE0] pb-3">
            <h3 className="font-display font-bold text-base text-[#23382D]">4. Net Platform Margin</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {finances.netMarginPercentage.toFixed(1)}% Margin
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#E8F0EA] border border-emerald-200 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold text-emerald-900 text-sm">
              <span>Net Platform Operating Profit:</span>
              <span className="font-display text-lg text-[#23382D]">${finances.netPlatformMarginUsd.toFixed(2)} USD</span>
            </div>
            <p className="text-[11px] text-[#2D4739] leading-relaxed">
              Calculated as Gross Inflows minus authoritative user reward liabilities and payment provider disbursement costs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
