import React from 'react';
import { subscriptionService } from '../../services/subscriptionService';
import { PricingService } from '../../services/pricingService';
import { Sparkles, Crown, Zap, Leaf, Calendar, Globe, CreditCard, ArrowRight } from 'lucide-react';
import { soundService } from '../../services/soundService';

interface AccountSubscriptionCardProps {
  onOpenPlans: () => void;
}

export const AccountSubscriptionCard: React.FC<AccountSubscriptionCardProps> = ({ onOpenPlans }) => {
  const plan = subscriptionService.getUserSubscriptionPlan();
  const sub = subscriptionService.getUserSubscription();
  const region = subscriptionService.getBillingRegion();
  const regionalPricing = PricingService.getRegionalPricing(region);

  const formattedPrice = PricingService.formatSubscriptionPrice(plan, region);

  const getPlanBadge = () => {
    switch (plan) {
      case 'PREMIUM':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold bg-[#FAF0E1] text-[#D9822B] px-2.5 py-0.5 rounded-full border border-[#E8CD96]">
            <Crown className="w-3 h-3" />
            <span>Premium Plan</span>
          </span>
        );
      case 'PLUS':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold bg-[#E8F0EA] text-[#2D4739] px-2.5 py-0.5 rounded-full border border-emerald-300">
            <Zap className="w-3 h-3" />
            <span>Plus Plan</span>
          </span>
        );
      case 'FREE':
      default:
        return (
          <span className="flex items-center gap-1 text-[11px] font-semibold bg-[#EFE9DF] text-[#6E665D] px-2.5 py-0.5 rounded-full">
            <Leaf className="w-3 h-3" />
            <span>Free Plan</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
            <Sparkles className="w-4 h-4" />
          </span>
          <h3 className="font-display font-bold text-sm text-[#23382D]">
            Subscription & Membership
          </h3>
        </div>
        {getPlanBadge()}
      </div>

      {/* Subscription Details (Section 16) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5]">
          <span className="text-[11px] text-[#7A7167] block">Current Plan</span>
          <span className="font-display font-bold text-sm text-[#23382D]">
            {plan === 'FREE' ? 'Free Plan' : plan === 'PLUS' ? 'Plus' : 'Premium'}
          </span>
          <span className="text-[10px] text-[#8C8379] block mt-0.5">
            {plan === 'FREE' ? 'Standard Access' : formattedPrice}
          </span>
        </div>

        <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5]">
          <span className="text-[11px] text-[#7A7167] block">Status</span>
          <span className="font-semibold text-emerald-700 capitalize">
            {sub?.status ? sub.status.toLowerCase() : 'Active (Free)'}
          </span>
          <span className="text-[10px] text-[#8C8379] block mt-0.5">
            {sub?.expiresAt ? `Active until ${new Date(sub.expiresAt).toLocaleDateString()}` : 'Lifetime Access'}
          </span>
        </div>

        <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5] col-span-2 sm:col-span-1">
          <span className="text-[11px] text-[#7A7167] block">Billing Currency</span>
          <span className="font-medium text-[#2C2825]">
            {regionalPricing.currency}
          </span>
          <span className="text-[10px] text-[#8C8379] block mt-0.5">
            Auto-assigned
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-[#7A7167]">
          {plan === 'FREE'
            ? 'Upgrade to Plus or Premium for fewer ads and up to 100 tasks/day.'
            : 'Enjoy reduced intrusive ads and expanded daily task limits.'}
        </span>
        <button
          onClick={() => {
            soundService.playTap();
            onOpenPlans();
          }}
          className="px-3.5 py-1.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] transition-colors flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>{plan === 'FREE' ? 'Upgrade Plan' : 'Manage Subscription'}</span>
          <ArrowRight className="w-3 h-3 text-[#F4A261]" />
        </button>
      </div>
    </div>
  );
};
