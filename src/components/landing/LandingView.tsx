import React, { useState } from 'react';
import { geoService } from '../../services/geoService';
import {
  ArrowRight,
  CheckCircle2,
  Video,
  FileCheck,
  Gift,
  Coins,
  Clock,
  Play,
  Sparkles,
  ChevronDown,
  HelpCircle
} from 'lucide-react';

interface LandingViewProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onExploreDemo: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onGetStarted,
  onSignIn,
  onExploreDemo,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const geo = geoService.getGeoInfo();

  // Localized rates based on user's detected country/region
  const rate1000 = geoService.formatLocalCash(geoService.convertCoinsToLocalCurrency(1000));
  const rate2000 = geoService.formatLocalCash(geoService.convertCoinsToLocalCurrency(2000));

  const faqs = [
    {
      q: 'What types of tasks can I complete on Bear Money?',
      a: 'Bear Money offers three main types of quick online activities: Microtasks (brief 30–60 second tasks like data categorization, image checks, and sentiment audits), Watch Ads (short 15-second sponsor video clips with single-tap completion), and Special Offers (exploring verified products and apps from selected partners).',
    },
    {
      q: 'How are my earnings calculated?',
      a: `Earnings are measured in Honey Coins with a transparent exchange standard: 1,000 Honey Coins = ${rate1000}. Every task shows its exact Coin reward and time requirement upfront before you begin, so there are no hidden calculations or sudden disqualifications.`,
    },
    {
      q: 'When and how can I withdraw my earnings?',
      a: `You can request a cashout as soon as your balance reaches 2,000 Honey Coins (${rate2000}). Withdrawals are processed on a predictable twice-weekly schedule every Wednesday and Saturday, sent directly to your preferred payment method including Mobile Money (MTN MoMo, Orange Money), PayPal, crypto, or direct bank transfer.`,
    },
    {
      q: 'Is there any fee to start earning?',
      a: 'None at all. Creating your Bear Money account is 100% free and you will never be asked to pay to start earning. New members receive a 50 Honey Coins welcome bonus upon registration to kickstart their balance.',
    },
  ];

  return (
    <div className="space-y-24 py-4 animate-in fade-in duration-500 max-w-5xl mx-auto">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1E362A] via-[#172B21] to-[#101E17] rounded-3xl p-8 sm:p-14 lg:p-16 text-[#FAF7F2] shadow-xl border border-[#2D4739]/40 text-center">
        {/* Soft calming ambient glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#D9822B]/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

        <div className="max-w-3xl mx-auto space-y-6 relative z-10">
          {/* Subtle sign up bonus announcement badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs text-[#E8CD96] font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
            <span>50 Honey Coins Sign-Up Bonus For New Members</span>
          </div>

          {/* Headline */}
          <h1 className="font-display font-bold text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.18]">
            Earn money online, easy. 🐻
          </h1>

          {/* Subheadline */}
          <p className="font-display font-semibold text-lg sm:text-2xl text-[#F4A261] tracking-tight">
            Complete simple tasks, earn Coins, and convert them to real cash
          </p>

          {/* Description */}
          <p className="text-sm sm:text-base text-[#D4E0D9] leading-relaxed max-w-2xl mx-auto font-normal">
            With bear money, you can earn extra income by doing simple online tasks - you don't have to pay anything to start earning with us.
          </p>

          {/* Call to Action Buttons */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={onGetStarted}
              className="px-8 py-4 rounded-2xl bg-[#D9822B] text-white font-bold text-sm sm:text-base hover:bg-[#C27324] hover:shadow-lg hover:shadow-[#D9822B]/25 active:scale-97 transition-all duration-200 flex items-center gap-2.5 cursor-pointer shadow-md group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={onExploreDemo}
              className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/15 text-[#FAF7F2] font-semibold text-sm border border-white/20 transition-all duration-200 flex items-center gap-2 cursor-pointer backdrop-blur-xs"
            >
              <span>Explore Demo</span>
            </button>

            <button
              onClick={onSignIn}
              className="px-4 py-4 text-xs text-[#E8CD96] hover:text-white hover:underline transition-colors cursor-pointer"
            >
              Already have an account? Sign In
            </button>
          </div>

          {/* Reassurance points */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#C6D5CC]">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>100% Free · No payment required</span>
            </div>
            <span aria-hidden="true" className="text-white/25 hidden sm:inline">·</span>
            <div className="flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-[#F4A261] shrink-0" />
              <span>50 Coins Welcome Bonus</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SECTION: EARN. SAVE. WITHDRAW. */}
      <section className="space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF0E1] text-[#8A631E] text-xs font-bold uppercase tracking-wider border border-[#E8CD96]/50">
            <span>Multiple Opportunities</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#1E362A] tracking-tight">
            Earn. Save. Withdraw.
          </h2>
          <p className="text-sm text-[#6C645A]">
            Discover straightforward ways to earn rewards at your own pace.
          </p>
        </div>

        {/* 3 Activity Stream Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Microtasks */}
          <div className="bg-white rounded-3xl border border-[#E8E1D5] p-7 shadow-xs hover:border-[#D5CBBF] hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#E8F0EA] text-[#2D4739] flex items-center justify-center font-bold shadow-xs">
                <FileCheck className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-[#1E362A]">
                  Microtasks
                </h3>
                <p className="text-xs sm:text-sm text-[#6C645A] leading-relaxed">
                  Complete available tasks and earn Honey Coins for your work.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F2ECE1] flex items-center justify-between text-xs text-[#7A7167]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2D4739]" />
                <span>30–60 seconds</span>
              </span>
              <span className="font-semibold text-[#2D4739] bg-[#E8F0EA] px-2.5 py-0.5 rounded-full">
                Instant Credit
              </span>
            </div>
          </div>

          {/* Watch Ads */}
          <div className="bg-white rounded-3xl border border-[#E8E1D5] p-7 shadow-xs hover:border-[#D5CBBF] hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold shadow-xs">
                <Video className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-[#1E362A]">
                  Watch Ads
                </h3>
                <p className="text-xs sm:text-sm text-[#6C645A] leading-relaxed">
                  Watch eligible ads and earn rewards when you complete them.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F2ECE1] flex items-center justify-between text-xs text-[#7A7167]">
              <span className="flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-[#D9822B]" />
                <span>Short 15s clips</span>
              </span>
              <span className="font-semibold text-[#8A631E] bg-[#FAF0E1] px-2.5 py-0.5 rounded-full">
                Single Tap
              </span>
            </div>
          </div>

          {/* Special Offers */}
          <div className="bg-white rounded-3xl border border-[#E8E1D5] p-7 shadow-xs hover:border-[#D5CBBF] hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#F9ECE8] text-[#C96E56] flex items-center justify-center font-bold shadow-xs">
                <Gift className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display font-bold text-xl text-[#1E362A]">
                  Special Offers
                </h3>
                <p className="text-xs sm:text-sm text-[#6C645A] leading-relaxed">
                  Discover useful products, apps, and promotions from selected partners.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F2ECE1] flex items-center justify-between text-xs text-[#7A7167]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C96E56]" />
                <span>Selected partners</span>
              </span>
              <span className="font-semibold text-[#B55F48] bg-[#F9ECE8] px-2.5 py-0.5 rounded-full">
                Curated
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SECTION: YOUR REWARDS, MADE SIMPLE */}
      <section className="bg-white rounded-3xl border border-[#E8E1D5] p-8 sm:p-14 shadow-xs space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-bold text-[#8A631E] uppercase tracking-wider bg-[#FAF0E1] px-3 py-1 rounded-full border border-[#E8CD96]/50">
            Transparent Routine
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#1E362A]">
            Your Rewards, Made Simple
          </h2>
          <p className="text-xs sm:text-sm text-[#6C645A]">
            A clean, predictable path from activity to real cash.
          </p>
        </div>

        {/* 4 Steps Journey */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Step 1 */}
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-3 relative group hover:border-[#D5CBBF] transition-all">
            <div className="w-10 h-10 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold text-sm">
              01
            </div>
            <h3 className="font-display font-bold text-base text-[#1E362A]">
              Complete activities.
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Browse and complete microtasks, watch ads, and participate in available activities.
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-3 relative group hover:border-[#D5CBBF] transition-all">
            <div className="w-10 h-10 rounded-xl bg-[#E8F0EA] text-[#2D4739] flex items-center justify-center font-bold text-sm">
              02
            </div>
            <h3 className="font-display font-bold text-base text-[#1E362A]">
              Earn Honey Coins.
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Get credited verified Honey Coins immediately after finishing each task.
            </p>
          </div>

          {/* Step 3 */}
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-3 relative group hover:border-[#D5CBBF] transition-all">
            <div className="w-10 h-10 rounded-xl bg-[#F9ECE8] text-[#C96E56] flex items-center justify-center font-bold text-sm">
              03
            </div>
            <h3 className="font-display font-bold text-base text-[#1E362A]">
              Build your balance.
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Accumulate your earnings with daily streak rewards and activity completions.
            </p>
          </div>

          {/* Step 4 */}
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-3 relative group hover:border-[#D5CBBF] transition-all">
            <div className="w-10 h-10 rounded-xl bg-[#E8F0EA] text-emerald-700 flex items-center justify-center font-bold text-sm">
              04
            </div>
            <h3 className="font-display font-bold text-base text-[#1E362A]">
              Withdraw your earnings.
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Request real cash payouts on regular disbursement windows straight to your account.
            </p>
          </div>
        </div>

        {/* 1,000 Honey Coins = Local Currency Medallion */}
        <div className="max-w-md mx-auto p-6 rounded-2xl bg-gradient-to-r from-[#FFF9F0] via-[#FAF0E1] to-[#FFF9F0] border border-[#E8CD96] text-center shadow-xs space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#D9822B] text-white shadow-md mx-auto mb-1 animate-float-slow">
            <Coins className="w-6 h-6" />
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#1E362A] tracking-tight">
            1,000 Honey Coins = {rate1000}
          </div>
          <p className="text-xs text-[#7A6953]">
            Simple, honest conversion. What you earn is exactly what you get.
          </p>
        </div>
      </section>

      {/* 4. SECTION: READY TO EARN? */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1E362A] via-[#172B21] to-[#101E17] rounded-3xl p-8 sm:p-14 text-center text-[#FAF7F2] shadow-xl border border-[#2D4739]/40 space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-[#D9822B] text-white text-3xl flex items-center justify-center mx-auto shadow-lg">
          🍯
        </div>

        <div className="max-w-xl mx-auto space-y-2 relative z-10">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
            Ready to Earn?
          </h2>
          <p className="text-sm sm:text-base text-[#D4E0D9] leading-relaxed">
            Create your Bear Money account and start exploring available opportunities.
          </p>
        </div>

        <div className="pt-2 flex justify-center relative z-10">
          <button
            onClick={onGetStarted}
            className="px-9 py-4 rounded-2xl bg-[#D9822B] text-white font-bold text-sm sm:text-base hover:bg-[#C27324] hover:shadow-xl hover:shadow-[#D9822B]/25 active:scale-97 transition-all duration-200 flex items-center gap-2.5 shadow-lg cursor-pointer group"
          >
            <span>Start Earning</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* 5. FREQUENTLY ASKED QUESTIONS SECTION */}
      <section className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF0E1] text-[#8A631E] text-xs font-bold uppercase tracking-wider border border-[#E8CD96]/50">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Common Questions</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E362A]">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-[#6C645A]">
            Quick answers about task types, withdrawal timelines, and how earnings are calculated.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl border border-[#E8E1D5] overflow-hidden transition-all shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-[#1E362A] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8C8379] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#2D4739]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs text-[#6A6258] leading-relaxed border-t border-[#F2ECE1]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. CLOSER & TAGLINE */}
      <div className="text-center py-6 space-y-1 text-[#6C645A]">
        <h3 className="font-display font-bold text-lg text-[#1E362A]">
          Bear Money
        </h3>
        <p className="text-xs sm:text-sm text-[#8C8379]">
          Simple ways to make your time worth more.
        </p>
      </div>
    </div>
  );
};
