import React, { useState } from 'react';
import { Campaign, CampaignType, PromotionalSubType } from '../../types/advertiser';
import { advertiserService } from '../../services/advertiserService';
import { storageService, formatCoins, formatCash, coinsToCash, COIN_USD_RATE } from '../../services/storageService';
import { geoService } from '../../services/geoService';
import { fapshiService } from '../../services/fapshiService';
import { soundService } from '../../services/soundService';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  FileCheck,
  Megaphone,
  Tag,
  Video,
  Globe,
  PlusCircle,
  Clock,
  Sparkles,
  Info,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Coins,
  Calculator,
  Loader2,
  Wallet,
  ShieldCheck,
  Upload,
} from 'lucide-react';

interface CreateCampaignViewProps {
  onBack: () => void;
  onCampaignCreated: (campaign: Campaign) => void;
}

export const CreateCampaignView: React.FC<CreateCampaignViewProps> = ({
  onBack,
  onCampaignCreated,
}) => {
  const profile = storageService.getProfile();
  const geo = geoService.getGeoInfo();
  const categories = advertiserService.getCategories();
  const countryOptions = advertiserService.getTargetCountries();

  // Wizard Step:
  // Step 1: Type Selection (Incentivized vs Promotional: Special Offer vs Video Ad)
  // Step 2: Content Details
  //   - Incentivized: Title, Category, URL, Required Action, Duration
  //   - Special Offer: Offer Title, App Name, URL, User Benefit, Description, Countries
  //   - Video Ad: Brand Name, Destination URL, Video Upload/URL (max 25s)
  // Step 3: Ad Cost Calculator & Payment
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // 1. Campaign Type
  const [campaignType, setCampaignType] = useState<CampaignType>('INCENTIVIZED');
  const [promotionalSubType, setPromotionalSubType] = useState<PromotionalSubType>('SPECIAL_OFFER');

  // Common Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'mobile_apps');
  const [targetCountries, setTargetCountries] = useState<string[]>(['CM', 'NG']);
  const [durationDays, setDurationDays] = useState<number>(14);

  // Incentivized Fields
  const [requiredAction, setRequiredAction] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [targetQuantity, setTargetQuantity] = useState<number | undefined>(undefined);
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // Promotional: Special Offer Fields
  const [offerTitle, setOfferTitle] = useState('');
  const [appName, setAppName] = useState('');
  const [offerUrl, setOfferUrl] = useState('');
  const [userBenefit, setUserBenefit] = useState('');
  const [offerDescription, setOfferDescription] = useState('');
  const [promotionalImageUrl, setPromotionalImageUrl] = useState('');

  // Promotional: Video Ad Fields (Max 25s)
  const [brandName, setBrandName] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDestinationUrl, setVideoDestinationUrl] = useState('');
  const [videoDurationSeconds, setVideoDurationSeconds] = useState<number>(15);
  const [videoDurationError, setVideoDurationError] = useState<string | null>(null);

  // Budget & Calculator State
  // For Incentivized: default 50,000 XAF (~83,333 coins)
  const [incentivizedBudgetXaf, setIncentivizedBudgetXaf] = useState<number>(60000); // 100,000 coins / $100

  // For Promotional (Special Offer & Video Ad): $3 per 1,000 valid impressions
  // Minimum: $3.00 USD (1,000 impressions)
  const [promotionalImpressions, setPromotionalImpressions] = useState<number>(5000);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessingFapshi, setIsProcessingFapshi] = useState(false);

  // Calculations for Incentivized Ads:
  // 1,000 coins = $1.00 USD / 600 XAF
  const incentivizedCoins = Math.round((incentivizedBudgetXaf / 600) * 1000);
  const platformFeeCoins = Math.round(incentivizedCoins * 0.20); // 20% Bear Money Platform Fee
  const completersPoolCoins = incentivizedCoins - platformFeeCoins; // 80% to Task Completers
  const completersPoolXaf = Math.round(incentivizedBudgetXaf * 0.80);
  const platformFeeXaf = incentivizedBudgetXaf - completersPoolXaf;

  // Calculations for Promotional Ads:
  // $3.00 per 1,000 impressions
  const promotionalCostUsd = Math.max(3, (promotionalImpressions / 1000) * 3);
  const promotionalCostCoins = Math.round(promotionalCostUsd * COIN_USD_RATE);
  const promotionalCostXaf = Math.round(promotionalCostUsd * 600);

  // Total required for active campaign
  const totalRequiredCoins = campaignType === 'INCENTIVIZED' ? incentivizedCoins : promotionalCostCoins;
  const totalRequiredXaf = campaignType === 'INCENTIVIZED' ? incentivizedBudgetXaf : promotionalCostXaf;

  // Balance Check
  const currentBalanceCoins = profile.coinsBalance || 0;
  const currentBalanceXaf = coinsToCash(currentBalanceCoins);
  const hasSufficientBalance = currentBalanceCoins >= totalRequiredCoins;
  const balanceShortageCoins = Math.max(0, totalRequiredCoins - currentBalanceCoins);
  const balanceShortageXaf = Math.max(0, totalRequiredXaf - currentBalanceXaf);

  const toggleCountry = (code: string) => {
    if (code === 'ALL') {
      setTargetCountries(['ALL']);
      return;
    }
    const filtered = targetCountries.filter((c) => c !== 'ALL');
    if (filtered.includes(code)) {
      const next = filtered.filter((c) => c !== code);
      setTargetCountries(next.length === 0 ? ['CM'] : next);
    } else {
      setTargetCountries([...filtered, code]);
    }
  };

  const handleVideoMetadataLoaded = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const video = e.currentTarget;
    const dur = Math.round(video.duration);
    setVideoDurationSeconds(dur);
    if (dur > 25) {
      setVideoDurationError(`Video length is ${dur}s. Maximum allowed video ad duration is 25 seconds.`);
    } else {
      setVideoDurationError(null);
    }
  };

  const handleNextFromStep1 = () => {
    setErrorMessage(null);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setErrorMessage(null);

    if (campaignType === 'INCENTIVIZED') {
      if (!title.trim()) {
        setErrorMessage('Please enter a campaign title.');
        return;
      }
      if (!requiredAction.trim()) {
        setErrorMessage('Please describe the required user action.');
        return;
      }
      if (!destinationUrl.trim() || !destinationUrl.startsWith('http')) {
        setErrorMessage('Please enter a valid destination URL (starts with https://).');
        return;
      }
    } else if (promotionalSubType === 'SPECIAL_OFFER') {
      if (!offerTitle.trim()) {
        setErrorMessage('Please enter an Offer Title.');
        return;
      }
      if (!userBenefit.trim()) {
        setErrorMessage('Please enter the User Benefit (e.g. 50% discount, Free trial).');
        return;
      }
      if (!offerUrl.trim() || !offerUrl.startsWith('http')) {
        setErrorMessage('Please enter a valid Offer URL.');
        return;
      }
      if (!offerDescription.trim()) {
        setErrorMessage('Please enter the Offer Description.');
        return;
      }
    } else if (promotionalSubType === 'VIDEO_AD') {
      if (!brandName.trim()) {
        setErrorMessage('Please enter your Brand Name.');
        return;
      }
      if (!videoUrl.trim() || !videoUrl.startsWith('http')) {
        setErrorMessage('Please enter a valid Video URL.');
        return;
      }
      if (videoDurationError) {
        setErrorMessage(videoDurationError);
        return;
      }
      if (!videoDestinationUrl.trim() || !videoDestinationUrl.startsWith('http')) {
        setErrorMessage('Please enter a valid click destination URL.');
        return;
      }
    }

    setStep(3);
  };

  const buildCampaignPayload = (): any => {
    const effectiveTitle =
      campaignType === 'INCENTIVIZED'
        ? title
        : promotionalSubType === 'SPECIAL_OFFER'
        ? offerTitle
        : `${brandName} Video Ad`;

    const effectiveDesc =
      campaignType === 'INCENTIVIZED'
        ? description || requiredAction
        : promotionalSubType === 'SPECIAL_OFFER'
        ? offerDescription
        : `Watch 15-25s video ad for ${brandName}`;

    return {
      type: campaignType,
      subType: campaignType === 'PROMOTIONAL' ? promotionalSubType : undefined,
      title: effectiveTitle,
      description: effectiveDesc,
      category,
      targetCountries,
      budget: totalRequiredXaf,
      currency: 'XAF',
      durationDays,
      incentivizedDetails:
        campaignType === 'INCENTIVIZED'
          ? {
              requiredAction,
              destinationUrl,
              targetQuantity,
              durationDays,
              additionalInstructions: additionalInstructions || undefined,
              platformFeePercent: 20,
              platformFeeCoins,
              completersPoolCoins,
            }
          : undefined,
      specialOfferDetails:
        campaignType === 'PROMOTIONAL' && promotionalSubType === 'SPECIAL_OFFER'
          ? {
              offerTitle,
              appName: appName || 'Special Offer',
              offerUrl,
              userBenefit,
              offerDescription,
              promotionalImageUrl: promotionalImageUrl || undefined,
              impressionsBooked: promotionalImpressions,
              cpmRateUsd: 3.0,
            }
          : undefined,
      videoAdDetails:
        campaignType === 'PROMOTIONAL' && promotionalSubType === 'VIDEO_AD'
          ? {
              brandName,
              videoUrl,
              destinationUrl: videoDestinationUrl,
              videoDurationSeconds,
              impressionsBooked: promotionalImpressions,
              cpmRateUsd: 3.0,
            }
          : undefined,
    };
  };

  // Pay directly from Honey Coins account balance
  const handlePayFromBalance = () => {
    setErrorMessage(null);

    const deduction = storageService.deductAdCost(
      totalRequiredCoins,
      campaignType === 'INCENTIVIZED' ? title : brandName || offerTitle,
      `camp_${Date.now()}`
    );

    if (!deduction.success) {
      setErrorMessage(deduction.error || 'Insufficient balance to publish campaign.');
      return;
    }

    const payload = buildCampaignPayload();
    const created = advertiserService.createCampaign({
      ...payload,
      status: 'PUBLISHED',
    });

    soundService.playSuccess();
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#D9822B', '#2D4739', '#FAF7F2', '#F4A261'],
    });

    storageService.addXp(15);
    onCampaignCreated(created);
  };

  // Instant In-Place Fapshi Checkout when balance is insufficient or user prefers direct checkout
  const handlePayOnFapshi = async () => {
    setErrorMessage(null);
    setIsProcessingFapshi(true);
    soundService.playTap();

    try {
      const payload = buildCampaignPayload();
      // Store pending campaign creation in sessionStorage
      const externalId = `bm_camp_${Date.now()}`;
      const amountToChargeXaf = totalRequiredXaf;

      const res = await fapshiService.initiateHostedPay({
        amount: amountToChargeXaf,
        userId: profile.id,
        email: profile.email || undefined,
        purpose: 'campaign',
        customMessage: `Bear Money Ad: ${payload.title} (${amountToChargeXaf.toLocaleString()} XAF)`,
        customExternalId: externalId,
      });

      if (!res.success || !res.link) {
        setIsProcessingFapshi(false);
        setErrorMessage(res.error || 'Failed to initialize Fapshi payment gateway.');
        return;
      }

      // Save pending campaign state to activate upon return
      sessionStorage.setItem(
        'pending_fapshi_campaign',
        JSON.stringify({
          transId: res.transId,
          campaignData: payload,
          coinsRequired: totalRequiredCoins,
          amountXaf: amountToChargeXaf,
          timestamp: Date.now(),
        })
      );

      // Redirect straight to Fapshi
      window.location.href = res.link;
    } catch (err: any) {
      setIsProcessingFapshi(false);
      setErrorMessage(err?.message || 'Network error initiating Fapshi checkout.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in pb-16">
      {/* Top Bar with Balance Info */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#D5CBBF] bg-white text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Campaigns</span>
        </button>

        {/* Account balance indicator matching the platform header */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E6DFD3] text-xs">
          <span className="text-[#7A7167]">Your Balance:</span>
          <span className="font-display font-bold text-[#23382D]">
            {formatCoins(currentBalanceCoins)} coins
          </span>
          <span className="text-[11px] font-semibold text-[#8B6E32]">
            (≈ {formatCash(currentBalanceXaf)})
          </span>
        </div>

        <div className="text-xs font-semibold text-[#7A7167]">
          Step {step} of 3
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: CAMPAIGN TYPE SELECTION */}
      {step === 1 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E1D5] shadow-xs space-y-6">
          <div className="text-center max-w-lg mx-auto space-y-1">
            <h2 className="font-display font-bold text-2xl text-[#1E362A]">
              Choose Your Campaign Type
            </h2>
            <p className="text-xs text-[#70675D]">
              Choose between rewarding members for verified micro-tasks or promoting your video ad / special offer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* INCENTIVIZED (MICRO TASKS) */}
            <div
              onClick={() => setCampaignType('INCENTIVIZED')}
              className={`p-6 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                campaignType === 'INCENTIVIZED'
                  ? 'border-[#2D4739] bg-[#F4F8F5] shadow-md ring-1 ring-[#2D4739]'
                  : 'border-[#EAE3D6] bg-white hover:border-[#C5BCB0]'
              }`}
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#E8F0EA] text-[#2D4739] flex items-center justify-center font-bold">
                  <FileCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-[#1E362A]">
                    Incentivized Advertising
                  </h3>
                  <span className="inline-block mt-1 text-[11px] font-semibold text-[#2D4739] bg-[#E8F0EA] px-2 py-0.5 rounded-md">
                    Micro-Tasks & Actions
                  </span>
                  <p className="text-xs text-[#70675D] mt-2 leading-relaxed">
                    Reward members for verified human actions: sign-ups, website surveys, app downloads, and content audits.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white border border-emerald-100 text-[11px] text-[#2D4739] space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Fair Economics Split:</span>
                  </div>
                  <div>• <strong>80%</strong> distributed directly to Task Completers</div>
                  <div>• <strong>20%</strong> Bear Money verification & platform fee</div>
                </div>
              </div>

              <div className="text-xs font-semibold text-[#2D4739] flex items-center gap-1 pt-2">
                <span>Select Micro-Tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* PROMOTIONAL (SPECIAL OFFERS & VIDEO ADS) */}
            <div
              onClick={() => setCampaignType('PROMOTIONAL')}
              className={`p-6 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                campaignType === 'PROMOTIONAL'
                  ? 'border-[#D9822B] bg-[#FFFBF5] shadow-md ring-1 ring-[#D9822B]'
                  : 'border-[#EAE3D6] bg-white hover:border-[#C5BCB0]'
              }`}
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold">
                  <Megaphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-[#1E362A]">
                    Promotional Advertising
                  </h3>
                  <span className="inline-block mt-1 text-[11px] font-semibold text-[#D9822B] bg-[#FAF0E1] px-2 py-0.5 rounded-md">
                    $3 per 1,000 Views / Impressions
                  </span>
                  <p className="text-xs text-[#70675D] mt-2 leading-relaxed">
                    Display high-impact video ads or special promo offers to engaged members. Billed per 1,000 valid impressions.
                  </p>
                </div>

                {/* Sub-Type Selector */}
                {campaignType === 'PROMOTIONAL' && (
                  <div className="pt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPromotionalSubType('SPECIAL_OFFER');
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        promotionalSubType === 'SPECIAL_OFFER'
                          ? 'border-[#D9822B] bg-[#FAF0E1] text-[#2C2825]'
                          : 'border-[#EAE3D6] bg-white text-[#70675D]'
                      }`}
                    >
                      <Tag className="w-4 h-4 text-[#D9822B] mb-1" />
                      <div className="font-bold text-xs">Special Offer</div>
                      <div className="text-[10px] opacity-80">Discount, trial, or coupon</div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPromotionalSubType('VIDEO_AD');
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        promotionalSubType === 'VIDEO_AD'
                          ? 'border-[#D9822B] bg-[#FAF0E1] text-[#2C2825]'
                          : 'border-[#EAE3D6] bg-white text-[#70675D]'
                      }`}
                    >
                      <Video className="w-4 h-4 text-[#D9822B] mb-1" />
                      <div className="font-bold text-xs">Video Ad</div>
                      <div className="text-[10px] opacity-80">Max 25s video showcase</div>
                    </button>
                  </div>
                )}
              </div>

              <div className="text-xs font-semibold text-[#D9822B] flex items-center gap-1 pt-2">
                <span>Select Promotional Ads</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#F2ECE1]">
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="px-6 py-2.5 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <span>Continue to Content Details</span>
              <ArrowRight className="w-4 h-4 text-[#F4A261]" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: CONTENT DETAILS ACCORDING TO TYPE */}
      {step === 2 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E1D5] shadow-xs space-y-6">
          <div>
            <h2 className="font-display font-bold text-xl text-[#1E362A]">
              {campaignType === 'INCENTIVIZED'
                ? 'Micro-Task Configuration'
                : promotionalSubType === 'SPECIAL_OFFER'
                ? 'Special Offer Details'
                : 'Upload Video Ad (Max 25s)'}
            </h2>
            <p className="text-xs text-[#70675D] mt-0.5">
              {campaignType === 'INCENTIVIZED'
                ? 'Specify the required action, target link, and duration for your micro-task.'
                : promotionalSubType === 'SPECIAL_OFFER'
                ? 'Fill out your offer specifics, destination URL, and member benefits.'
                : 'Enter your brand name, destination link, and video URL (up to 25 seconds).'}
            </p>
          </div>

          {/* 2A. INCENTIVIZED FORM */}
          {campaignType === 'INCENTIVIZED' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Test EcoRoast Coffee Mobile Signup"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF] focus:ring-2 focus:ring-[#2D4739] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Required User Action *
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe clearly what the member must do (e.g. Visit website, spend 30 seconds browsing, and verify prompt)..."
                  value={requiredAction}
                  onChange={(e) => setRequiredAction(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF] focus:ring-2 focus:ring-[#2D4739] focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Destination URL *
                  </label>
                  <input
                    type="url"
                    placeholder="https://yourbrand.com/signup"
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF] focus:ring-2 focus:ring-[#2D4739] focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Campaign Duration (Days) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF] focus:ring-2 focus:ring-[#2D4739] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Target Countries
                </label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {countryOptions.slice(0, 6).map((c) => {
                    const isSelected = targetCountries.includes(c.code) || targetCountries.includes('ALL');
                    return (
                      <button
                        type="button"
                        key={c.code}
                        onClick={() => toggleCountry(c.code)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#2D4739] text-white shadow-2xs'
                            : 'bg-[#FAF7F2] text-[#554E46] border border-[#EAE3D6] hover:bg-[#F2ECE1]'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2B. SPECIAL OFFER FORM */}
          {campaignType === 'PROMOTIONAL' && promotionalSubType === 'SPECIAL_OFFER' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Offer Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50% Off First Month Subscription"
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    App or Brand Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. NomadVault Cloud"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  User Benefit (Highlight for Members) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Free 30-Day Pro Trial + 100GB Storage without credit card"
                  value={userBenefit}
                  onChange={(e) => setUserBenefit(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF] font-semibold text-[#D9822B]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Offer Landing URL *
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/promo"
                    value={offerUrl}
                    onChange={(e) => setOfferUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Promotional Banner Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or image link"
                    value={promotionalImageUrl}
                    onChange={(e) => setPromotionalImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Offer Description & Terms *
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide promotional terms, coupon code, and redemption steps..."
                  value={offerDescription}
                  onChange={(e) => setOfferDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                  required
                />
              </div>
            </div>
          )}

          {/* 2C. VIDEO AD FORM (MAX 25s) */}
          {campaignType === 'PROMOTIONAL' && promotionalSubType === 'VIDEO_AD' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EcoBoutique"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                    Click Destination URL *
                  </label>
                  <input
                    type="url"
                    placeholder="https://ecoboutique.com/shop"
                    value={videoDestinationUrl}
                    onChange={(e) => setVideoDestinationUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#4A4239]">
                    Video URL or Direct MP4 Link *
                  </label>
                  <span className="text-[11px] font-bold text-[#D9822B] bg-[#FAF0E1] px-2 py-0.5 rounded-md">
                    Max Length: 25 Seconds
                  </span>
                </div>
                <input
                  type="url"
                  placeholder="https://assets.mixkit.co/videos/...mp4"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    setVideoDurationError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#D5CBBF]"
                  required
                />
              </div>

              {/* Video Preview with 25s Duration Inspector */}
              {videoUrl && (
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#1E362A]">Video Preview & Verification:</span>
                    <span className="text-[11px] font-semibold text-[#554E46]">
                      Detected Duration: <strong>{videoDurationSeconds}s</strong> / 25s
                    </span>
                  </div>

                  <div className="aspect-video max-w-sm mx-auto bg-black rounded-xl overflow-hidden shadow-inner">
                    <video
                      src={videoUrl}
                      controls
                      onLoadedMetadata={handleVideoMetadataLoaded}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {videoDurationError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>{videoDurationError}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[#F2ECE1]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 rounded-xl border border-[#D5CBBF] text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleNextFromStep2}
              className="px-6 py-2.5 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <span>Continue to Ad Cost Calculator</span>
              <ArrowRight className="w-4 h-4 text-[#F4A261]" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: AD COST CALCULATOR & PAYMENT / BALANCE DEDUCTION */}
      {step === 3 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E1D5] shadow-xs space-y-6">
          <div>
            <h2 className="font-display font-bold text-xl text-[#1E362A] flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#D9822B]" />
              <span>
                {campaignType === 'INCENTIVIZED'
                  ? 'Micro-Task Budget & Economics'
                  : 'Promotional Ad Cost Calculator'}
              </span>
            </h2>
            <p className="text-xs text-[#70675D] mt-0.5">
              {campaignType === 'INCENTIVIZED'
                ? 'Allocate your campaign budget. Bear Money takes a 20% platform fee, and 80% is awarded directly to completers.'
                : 'Priced at $3.00 USD per 1,000 valid impressions (views & clicks). Minimum payment is $3.00 USD.'}
            </p>
          </div>

          {/* CALCULATOR INTERFACE */}
          {campaignType === 'INCENTIVIZED' ? (
            /* Incentivized Budget Slider / Input */
            <div className="space-y-4 p-5 rounded-2xl bg-[#F4F8F5] border border-emerald-200">
              <div>
                <label className="block text-xs font-bold text-[#1E362A] mb-1">
                  Total Ad Campaign Budget (XAF)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="5000"
                    min="10000"
                    value={incentivizedBudgetXaf}
                    onChange={(e) => setIncentivizedBudgetXaf(Math.max(5000, Number(e.target.value)))}
                    className="w-full px-4 py-3 rounded-xl border border-emerald-300 bg-white font-mono font-bold text-base text-[#1E362A] focus:ring-2 focus:ring-[#2D4739]"
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-[#2D4739]">
                    XAF
                  </span>
                </div>
              </div>

              {/* Honey Coin Conversion & 20/80 Split Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] text-[#7A7167] font-bold uppercase block">
                    Total Campaign Value
                  </span>
                  <div className="font-display font-bold text-base text-[#23382D] mt-0.5">
                    {formatCoins(incentivizedCoins)} coins
                  </div>
                  <span className="text-[10px] text-[#8C8379]">
                    ≈ {formatCash(incentivizedBudgetXaf)}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] text-emerald-800 font-bold uppercase block">
                    Task Completers Pool (80%)
                  </span>
                  <div className="font-display font-bold text-base text-emerald-700 mt-0.5">
                    {formatCoins(completersPoolCoins)} coins
                  </div>
                  <span className="text-[10px] text-[#2D4739]">
                    ≈ {formatCash(completersPoolXaf)} awarded
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] text-[#8C8379] font-bold uppercase block">
                    Bear Money Fee (20%)
                  </span>
                  <div className="font-display font-bold text-base text-[#D9822B] mt-0.5">
                    {formatCoins(platformFeeCoins)} coins
                  </div>
                  <span className="text-[10px] text-[#7A7167]">
                    ≈ {formatCash(platformFeeXaf)} verification
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Promotional Rate Calculator: $3 per 1,000 valid impressions */
            <div className="space-y-4 p-5 rounded-2xl bg-[#FFFBF5] border border-[#E8CD96]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#6D3D0E]">
                  Rate: $3.00 USD / 1,000 Valid Impressions (Views & Clicks)
                </span>
                <span className="font-semibold text-[11px] text-[#D9822B] bg-white px-2 py-0.5 rounded-md border border-[#E8CD96]">
                  Minimum: $3.00 (1,000 impressions)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2C2825] mb-1">
                  Select Target Impressions
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                  {[1000, 5000, 10000, 25000].map((imp) => (
                    <button
                      type="button"
                      key={imp}
                      onClick={() => setPromotionalImpressions(imp)}
                      className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        promotionalImpressions === imp
                          ? 'bg-[#D9822B] text-white shadow-xs ring-2 ring-[#D9822B]'
                          : 'bg-white text-[#4A4239] border border-[#EAE3D6] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div>{imp.toLocaleString()}</div>
                      <div className="text-[9px] font-normal opacity-85">Impressions</div>
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  min="1000"
                  step="500"
                  value={promotionalImpressions}
                  onChange={(e) => setPromotionalImpressions(Math.max(1000, Number(e.target.value)))}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D5CBBF] bg-white font-mono font-bold text-sm text-[#2C2825]"
                />
              </div>

              {/* Cost Output Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div className="p-3.5 rounded-xl bg-white border border-[#E8CD96]">
                  <span className="text-[10px] text-[#8C8379] font-bold uppercase block">
                    Calculated Ad Cost
                  </span>
                  <div className="font-display font-bold text-base text-[#D9822B] mt-0.5">
                    ${promotionalCostUsd.toFixed(2)} USD
                  </div>
                  <span className="text-[10px] text-[#7A7167]">
                    ≈ {formatCash(promotionalCostXaf)}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#E8CD96]">
                  <span className="text-[10px] text-[#8C8379] font-bold uppercase block">
                    Honey Coins Equivalent
                  </span>
                  <div className="font-display font-bold text-base text-[#23382D] mt-0.5">
                    {formatCoins(promotionalCostCoins)} coins
                  </div>
                  <span className="text-[10px] text-[#7A7167]">
                    Deducted from balance
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#E8CD96]">
                  <span className="text-[10px] text-[#8C8379] font-bold uppercase block">
                    Valid Impressions
                  </span>
                  <div className="font-display font-bold text-base text-[#1E362A] mt-0.5">
                    {promotionalImpressions.toLocaleString()} views
                  </div>
                  <span className="text-[10px] text-emerald-800">
                    Human-verified attention
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* PAYMENT SECTION & BALANCE CHECK */}
          <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E8E1D5] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3DBD0] text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#8C8379] block">
                  Campaign Payment Summary
                </span>
                <span className="font-display font-bold text-lg text-[#1E362A]">
                  {formatCoins(totalRequiredCoins)} Honey Coins
                </span>
                <span className="text-xs text-[#8B6E32] ml-1">
                  (≈ {formatCash(totalRequiredXaf)})
                </span>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-[#8C8379] block">
                  Current Account Balance
                </span>
                <span className={`font-display font-bold text-base ${hasSufficientBalance ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {formatCoins(currentBalanceCoins)} coins
                </span>
                <div className="text-[10px] text-[#7A7167]">
                  ≈ {formatCash(currentBalanceXaf)}
                </div>
              </div>
            </div>

            {hasSufficientBalance ? (
              /* SUFFICIENT BALANCE: Direct deduction */
              <div className="p-4 rounded-xl bg-[#E8F0EA] border border-emerald-200 text-xs text-[#2D4739] flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Your balance is sufficient!</span>
                    <p className="text-[11px] text-[#3D5A49] mt-0.5">
                      {formatCoins(totalRequiredCoins)} Honey Coins will be deducted from your account. Your remaining balance will be <strong>{formatCoins(currentBalanceCoins - totalRequiredCoins)} coins</strong> (≈ {formatCash(currentBalanceXaf - totalRequiredXaf)}).
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePayFromBalance}
                  className="px-6 py-2.5 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-all shadow-xs cursor-pointer shrink-0"
                >
                  Pay & Publish Campaign
                </button>
              </div>
            ) : (
              /* INSUFFICIENT BALANCE: In-place Fapshi payment */
              <div className="p-4 rounded-xl bg-[#FFF9EE] border border-[#E8CD96] text-xs text-[#8A631E] space-y-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#D9822B] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Account balance is insufficient:</span>
                    <p className="text-[11px] text-[#6D3D0E] mt-0.5">
                      You have <strong>{formatCoins(currentBalanceCoins)} coins</strong>, but this campaign requires <strong>{formatCoins(totalRequiredCoins)} coins</strong>.
                      Shortage: <strong>{formatCoins(balanceShortageCoins)} coins</strong> (≈ {formatCash(balanceShortageXaf)}).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8CD96]/50">
                  <span className="text-[11px] text-[#5D554C]">
                    Pay on the spot directly via Fapshi checkout — your campaign will be published automatically:
                  </span>

                  <button
                    type="button"
                    onClick={handlePayOnFapshi}
                    disabled={isProcessingFapshi}
                    className="px-6 py-2.5 rounded-xl bg-[#D9822B] text-white font-bold text-xs hover:bg-[#C27324] transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-98 disabled:opacity-50"
                  >
                    {isProcessingFapshi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Redirecting to Fapshi...</span>
                      </>
                    ) : (
                      <>
                        <span>Pay {totalRequiredXaf.toLocaleString()} XAF on Fapshi</span>
                        <ExternalLink className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-xl border border-[#D5CBBF] text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2]"
            >
              Back to Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
