import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { SubscriptionPlan, UserSubscription } from '../../types/subscription';
import { subscriptionService } from '../../services/subscriptionService';
import { PricingService } from '../../services/pricingService';
import { storageService } from '../../services/storageService';
import { SUBSCRIPTION_BENEFITS } from '../../config/subscriptionConfig';
import { soundService } from '../../services/soundService';
import { geoService, GeoLocationInfo } from '../../services/geoService';
import { fapshiService } from '../../services/fapshiService';
import { InternationalContactSalesModal } from './InternationalContactSalesModal';
import {
  X,
  Check,
  Sparkles,
  ShieldCheck,
  CreditCard,
  Globe,
  AlertCircle,
  Crown,
  Zap,
  Leaf,
  CheckCircle2,
  Calendar,
  Lock,
  MessageSquare,
  Smartphone,
  ExternalLink,
  Loader2,
} from 'lucide-react';

interface SubscriptionModalProps {
  onClose: () => void;
  onSubscriptionUpdated?: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  onClose,
  onSubscriptionUpdated,
}) => {
  const currentPlan = subscriptionService.getUserSubscriptionPlan();
  const currentSub = subscriptionService.getUserSubscription();
  const profile = storageService.getProfile();
  const [geoInfo, setGeoInfo] = useState<GeoLocationInfo>(() => geoService.getGeoInfo());
  const [selectedRegion, setSelectedRegion] = useState<string>(() => {
    const info = geoService.getGeoInfo();
    return info.countryCode === 'CM' ? 'CM' : 'INTERNATIONAL';
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingPlan, setProcessingPlan] = useState<SubscriptionPlan | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal triggers
  const [internationalModalPlan, setInternationalModalPlan] = useState<SubscriptionPlan | null>(null);

  const isCameroon = selectedRegion === 'CM' || geoInfo.countryCode === 'CM';

  useEffect(() => {
    geoService.detectCountryFromIp().then((info) => {
      setGeoInfo(info);
      const autoRegion = info.countryCode === 'CM' ? 'CM' : 'INTERNATIONAL';
      setSelectedRegion(autoRegion);
      subscriptionService.setBillingRegion(autoRegion);
    });
  }, []);

  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    soundService.playTap();
    if (plan === currentPlan) return;

    if (plan === 'FREE') {
      subscriptionService.cancelSubscription('User downgraded to Free');
      setFeedback({ type: 'success', message: 'Switched to Free plan.' });
      if (onSubscriptionUpdated) onSubscriptionUpdated();
      return;
    }

    // Cameroon users: Go straight to Fapshi payment gateway!
    if (isCameroon) {
      const amount = PricingService.getPrice(plan, 'CM');
      setIsProcessing(true);
      setProcessingPlan(plan);
      setFeedback(null);

      try {
        const res = await fapshiService.initiateHostedPay({
          amount,
          userId: profile.id,
          email: profile.email,
          plan,
        });

        if (!res.success || !res.link) {
          setFeedback({
            type: 'error',
            message: res.error || 'Payment gateway currently initializing. Please try again or contact support.',
          });
          setIsProcessing(false);
          setProcessingPlan(null);
          return;
        }

        // Save pending transaction for auto-activation upon return
        if (res.transId) {
          try {
            sessionStorage.setItem('pending_fapshi_trans', JSON.stringify({
              transId: res.transId,
              plan,
              timestamp: Date.now(),
            }));
          } catch {}
        }

        // Direct user straight to Fapshi's payment gateway!
        window.location.href = res.link;
      } catch (err: any) {
        setIsProcessing(false);
        setProcessingPlan(null);
        setFeedback({
          type: 'error',
          message: err?.message || 'Failed to redirect to Fapshi. Please try again.',
        });
      }
      return;
    }

    // Rest of world users: Redirected to Contact Sales on WhatsApp
    setInternationalModalPlan(plan);
  };

  const handleCancelSubscription = () => {
    soundService.playTap();
    subscriptionService.cancelSubscription('Cancelled by user in settings');
    setFeedback({
      type: 'success',
      message: 'Subscription cancelled. Your benefits remain active until the end of your billing cycle.',
    });
    if (onSubscriptionUpdated) onSubscriptionUpdated();
  };

  const plans: {
    id: SubscriptionPlan;
    name: string;
    tagline: string;
    icon: typeof Leaf;
    badge?: string;
  }[] = [
    {
      id: 'FREE',
      name: 'Free',
      tagline: 'Standard access for casual earners',
      icon: Leaf,
    },
    {
      id: 'PLUS',
      name: 'Plus',
      tagline: '70–80% fewer intrusive ads + 30 tasks/day',
      icon: Zap,
      badge: 'Popular',
    },
    {
      id: 'PREMIUM',
      name: 'Premium',
      tagline: 'No intrusive ads + 100 tasks/day capacity',
      icon: Crown,
      badge: 'Best Value',
    },
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <div className="bg-[#FAF7F2] max-w-4xl w-full my-auto rounded-3xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display font-bold text-lg text-[#23382D]">
                  Bear Money Subscription Plans
                </h2>
                <p className="text-xs text-[#7A7167]">
                  Higher daily task limits, fewer intrusive ads, and Special Offers access.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Plan Header Notice */}
          <div className="bg-[#FAF7F2] px-6 py-2.5 border-b border-[#EAE3D6] flex items-center justify-between text-xs text-[#70675D]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium text-[#23382D]">Membership Plans</span>
              {isCameroon && (
                <span className="text-[10px] bg-[#E8F0EA] text-[#2D4739] px-2 py-0.5 rounded-full font-bold">
                  MTN & Orange Money Supported
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#8C8379] font-medium">Cancel anytime</span>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`px-6 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-b border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-b border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Current Active Plan Notice (if paid) */}
          {currentSub && currentSub.status === 'ACTIVE' && (
            <div className="px-6 py-3 bg-[#E8F0EA] border-b border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Active <strong>{currentSub.plan} Plan</strong> ({PricingService.formatSubscriptionPrice(currentSub.plan, currentSub.billingRegion)}) · Renews/expires on {new Date(currentSub.expiresAt).toLocaleDateString()}
                </span>
              </div>
              <button
                onClick={handleCancelSubscription}
                className="text-xs text-rose-700 hover:text-rose-900 font-semibold underline cursor-pointer"
              >
                Cancel Subscription
              </button>
            </div>
          )}

          {/* Pricing Cards Grid (Section 15: FREE, PLUS, PREMIUM) */}
          <div className="p-6 bg-white overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {plans.map((p) => {
                const isCurrent = currentPlan === p.id;
                const formattedPrice = PricingService.formatSubscriptionPrice(p.id, selectedRegion);
                const benefits = SUBSCRIPTION_BENEFITS[p.id];
                const Icon = p.icon;

                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between transition-all relative ${
                      isCurrent
                        ? 'border-[#2D4739] ring-2 ring-[#2D4739]/20 bg-[#FAF7F2]'
                        : p.id === 'PREMIUM'
                        ? 'border-[#E8CD96] bg-gradient-to-b from-[#FEFBF5] to-white hover:border-[#D9822B]'
                        : 'border-[#E8E1D5] bg-white hover:border-[#D5CBBF]'
                    }`}
                  >
                    {p.badge && (
                      <div className="absolute -top-3 right-4 bg-[#D9822B] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                        {p.badge}
                      </div>
                    )}

                    <div className="space-y-4">
                      {/* Title & Tagline */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`p-1.5 rounded-lg ${
                            p.id === 'PREMIUM' ? 'bg-[#FAF0E1] text-[#D9822B]' : p.id === 'PLUS' ? 'bg-[#E8F0EA] text-[#2D4739]' : 'bg-[#EFE9DF] text-[#6E665D]'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <h3 className="font-display font-bold text-lg text-[#23382D]">
                            {p.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#7A7167] mt-1">
                          {p.tagline}
                        </p>
                      </div>

                      {/* Price Block */}
                      <div className="py-2 border-y border-[#F0EAE1]">
                        <div className="font-display font-bold text-2xl text-[#23382D]">
                          {formattedPrice}
                        </div>
                        <span className="text-[11px] text-[#8C8379]">
                          {p.id === 'FREE' ? 'Always free access' : 'Billed monthly · Cancel anytime'}
                        </span>
                      </div>

                      {/* Benefits List */}
                      <ul className="space-y-2.5 text-xs text-[#4A4239]">
                        {benefits.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="leading-snug">{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action CTA */}
                    <div className="pt-6 mt-4 border-t border-[#F2ECE1]">
                      {isCurrent ? (
                        <div className="py-2.5 rounded-xl bg-[#E8F0EA] text-[#2D4739] text-xs font-bold text-center flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4 text-emerald-700" />
                          <span>Current Active Plan</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSelectPlan(p.id)}
                          disabled={isProcessing}
                          className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 ${
                            p.id === 'PREMIUM'
                              ? 'bg-[#D9822B] text-white hover:bg-[#C27324] shadow-xs'
                              : p.id === 'PLUS'
                              ? 'bg-[#2D4739] text-[#FAF7F2] hover:bg-[#23382D] shadow-xs'
                              : 'bg-[#F2ECE1] text-[#4A4239] hover:bg-[#EAE2D5]'
                          }`}
                        >
                          {p.id === 'FREE' ? (
                            'Switch to Free'
                          ) : isCameroon ? (
                            isProcessing && processingPlan === p.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Directing to Fapshi...</span>
                              </>
                            ) : (
                              <>
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Upgrade on Fapshi ({formattedPrice})</span>
                              </>
                            )
                          ) : (
                            <>
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Contact Sales / Upgrade</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cameroon Payment Methods Notice */}
            {isCameroon && (
              <div className="mt-5 p-3 rounded-xl bg-[#FAF0E1] border border-[#E8CD96] text-xs text-[#8A5016] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#D9822B] shrink-0" />
                  <span>Cameroon MTN Mobile Money & Orange Money processed securely.</span>
                </div>
              </div>
            )}

            {/* Important Rule Notice (Section 1 & 7) */}
            <div className="mt-6 p-4 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] text-xs text-[#6C645A] leading-relaxed">
              <span className="font-bold text-[#23382D] block mb-1">
                Important Fair Reward Policy (Section 1 & 7):
              </span>
              Subscription tiers control daily task capacity (10, 30, or 100 tasks/day) and reduce intrusive ads. Subscriptions do <strong>not</strong> multiply or alter Honey Coin rewards. Every task pays the identical, verified Honey Coin amount according to Bear Money's deterministic payout formula regardless of plan tier.
            </div>
          </div>
        </div>
      </div>

      {/* International Contact Sales WhatsApp Modal */}
      {internationalModalPlan && (
        <InternationalContactSalesModal
          plan={internationalModalPlan}
          amount={PricingService.getPrice(internationalModalPlan, 'INTERNATIONAL')}
          onClose={() => setInternationalModalPlan(null)}
        />
      )}
    </>
  );
};

