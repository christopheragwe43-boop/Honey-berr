import React, { useState, useEffect } from 'react';
import { Task, UserProfile } from '../../types';
import { DailyStreakCard } from './DailyStreakCard';
import { AdViewerModal } from './AdViewerModal';
import { WebsiteSurferModal } from './WebsiteSurferModal';
import { MicroTaskModal } from './MicroTaskModal';
import { soundService } from '../../services/soundService';
import { formatCoins, formatCash, coinsToCash } from '../../services/storageService';
import { adServingService, VideoAdItem, WATCH_AD_CONFIG } from '../../services/adProvider';
import {
  isEarningDay,
  isSaturdayClosed,
  isWithdrawalDay,
  getNextWithdrawalDate,
} from '../../config/rewardConfig';
import {
  Sparkles,
  Video,
  Globe,
  FileCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Play,
  Gift,
  Tag,
  AlertCircle,
  Loader2,
  Layers,
  Sparkle
} from 'lucide-react';

interface TasksViewProps {
  tasks: Task[];
  profile: UserProfile;
  onCompleteTask: (taskId: string, rewardCoins: number, taskTitle: string, taskType: Task['type']) => void;
  onClaimDailyStreak: (coins: number) => void;
  onOpenPayouts: () => void;
}

export type TaskCategoryTab = 'all' | 'microtasks' | 'watch_ads' | 'special_offers';

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  profile,
  onCompleteTask,
  onClaimDailyStreak,
  onOpenPayouts,
}) => {
  const [filterType, setFilterType] = useState<TaskCategoryTab>('all');
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [currentVideoAd, setCurrentVideoAd] = useState<VideoAdItem | null>(null);
  const [isLoadingAd, setIsLoadingAd] = useState(false);
  const [adError, setAdError] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  const completedIds = profile.completedTaskIds || [];

  // Microtasks include both micro_task and website visit tasks (Section 3)
  const microtasksList = tasks.filter((t) => t.type === 'micro_task' || t.type === 'website');

  const availableMicrotasks = microtasksList.filter((t) => !completedIds.includes(t.id));
  const finishedMicrotasks = microtasksList.filter((t) => completedIds.includes(t.id));

  const totalAvailableCoins = availableMicrotasks.reduce((sum, t) => sum + t.rewardCoins, 0) + WATCH_AD_CONFIG.rewardCoins;

  const handleStartTask = (task: Task) => {
    soundService.playTap();
    if (isSaturdayClosed()) {
      setScheduleNotice('Saturday Accounting Close: Task earnings are paused today for platform weekly audit and reconciliation. Tomorrow (Sunday) is Cashout Day!');
      soundService.playWarning();
      return;
    }
    setActiveTask(task);
  };

  const handleTaskRewarded = (coins: number) => {
    if (!activeTask) return;
    onCompleteTask(activeTask.id, coins, activeTask.title, activeTask.type);
    setActiveTask(null);
  };

  // Section 6: Request Video Ad flow
  const handleRequestVideoAd = async () => {
    soundService.playTap();
    if (isSaturdayClosed()) {
      setAdError('Saturday Earnings Closed: Video ad rewards are paused today for weekly audit. Tomorrow (Sunday) is Cashout Day!');
      soundService.playWarning();
      return;
    }
    setIsLoadingAd(true);
    setAdError(null);

    try {
      const ad = await adServingService.requestVideoAd();
      setIsLoadingAd(false);

      if (ad) {
        setCurrentVideoAd(ad);
      } else {
        setAdError('No ad available right now. Please try again later.');
        soundService.playWarning();
      }
    } catch {
      setIsLoadingAd(false);
      setAdError('No ad available right now. Please try again later.');
    }
  };

  const handleAdRewarded = (coins: number, title?: string) => {
    const adTitle = title || currentVideoAd?.title || 'Watched Video Ad';
    onCompleteTask(`ad_${Date.now()}`, coins, adTitle, 'ad');
    setCurrentVideoAd(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Welcome & Earnings Bar */}
      <div className="bg-gradient-to-br from-[#2D4739] to-[#1F3328] rounded-3xl p-6 sm:p-8 text-[#FAF7F2] shadow-sm relative overflow-hidden">
        {/* Subtle ambient motif */}
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-8 translate-y-8 pointer-events-none select-none text-9xl">
          🐻
        </div>

        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#E8CD96] uppercase">
            <span>Welcome back, {profile.name}</span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1 text-[#E8CD96]">
              <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" /> {(profile.xp || 0).toLocaleString()} XP
            </span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight leading-snug">
            Simple micro-tasks. Genuine real-time cash payouts.
          </h1>

          <p className="text-xs sm:text-sm text-[#D1DDD5] leading-relaxed">
            Complete quick brand views, explore sustainable websites, or verify short prompts. 
            Every Honey Coin earned is backed by advertiser sponsorships and ready to withdraw.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-[#E3EDE7]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{availableMicrotasks.length + 1} opportunities ready</span>
            </div>
            <span aria-hidden="true" className="text-emerald-700">·</span>
            <div>
              <span>Earn up to </span>
              <strong className="text-white font-semibold">
                +{formatCoins(totalAvailableCoins)} coins ({formatCash(coinsToCash(totalAvailableCoins))})
              </strong>
            </div>
            <span aria-hidden="true" className="text-emerald-700">·</span>
            <button
              onClick={onOpenPayouts}
              className="text-[#F4A261] hover:underline font-semibold cursor-pointer flex items-center gap-1"
            >
              <span>Instant Payouts from $2.00</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Saturday Attempt Warning Notice */}
      {scheduleNotice && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{scheduleNotice}</span>
          </div>
          <button
            onClick={() => setScheduleNotice(null)}
            className="text-amber-800 hover:text-amber-950 font-bold text-xs cursor-pointer px-2 py-0.5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Weekly Earnings & Withdrawal Schedule Banner */}
      {isSaturdayClosed() ? (
        <div className="p-4 rounded-2xl bg-[#FFF9EE] border border-[#E8CD96] text-xs text-[#8A631E] flex flex-col sm:flex-row items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#D9822B] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-[#6D3D0E] block">
                Saturday Notice: Weekly Earnings are Closed
              </span>
              <p className="text-[11px] text-[#7A501A] mt-0.5 leading-relaxed">
                Task earnings run Monday through Friday. Today is our scheduled accounting audit. 
                <strong> Tomorrow (Sunday) is Cashout Day</strong> — all eligible members can request their withdrawals via Fapshi Mobile Money!
              </p>
            </div>
          </div>
          <button
            onClick={onOpenPayouts}
            className="px-3.5 py-1.5 rounded-xl bg-[#D9822B] text-white font-bold text-xs hover:bg-[#C27324] transition-all shrink-0 cursor-pointer self-end sm:self-center"
          >
            Check Balance
          </button>
        </div>
      ) : isWithdrawalDay() ? (
        <div className="p-4 rounded-2xl bg-[#E8F0EA] border border-emerald-300 text-xs text-[#1E362A] flex flex-col sm:flex-row items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <Gift className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-[#1E362A] block">
                Today is Sunday: Official Cashout Day!
              </span>
              <p className="text-[11px] text-[#345945] mt-0.5 leading-relaxed">
                Withdrawal processing is active today! Transfer your Honey Coins directly to your 
                <strong> MTN Mobile Money</strong>, <strong>Orange Money</strong>, or <strong>Fapshi</strong> account.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenPayouts}
            className="px-4 py-2 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-all shrink-0 cursor-pointer flex items-center gap-1.5 self-end sm:self-center"
          >
            <span>Withdraw Now</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#F4A261]" />
          </button>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D6] text-xs text-[#6E665D] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D9822B] shrink-0" />
            <span>
              Earning period active (Monday–Friday). <strong>Sunday</strong> is our designated Cashout Day via Fapshi Mobile Money.
            </span>
          </div>
          <button
            onClick={onOpenPayouts}
            className="text-[11px] font-bold text-[#D9822B] hover:underline shrink-0 cursor-pointer self-end sm:self-auto"
          >
            View Cashout Info →
          </button>
        </div>
      )}

      {/* Daily Streak Honey Pot */}
      <DailyStreakCard
        streakDays={profile.dailyStreak}
        lastClaimTimestamp={profile.lastStreakClaimTimestamp}
        onClaim={onClaimDailyStreak}
      />

      {/* Task Filters - Section 1: Exact category row: All Tasks | Microtasks | Watch Ads | Special Offers */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-[#23382D]">
              {filterType === 'all' && 'All Tasks'}
              {filterType === 'microtasks' && 'Microtasks'}
              {filterType === 'watch_ads' && 'Watch Ads'}
              {filterType === 'special_offers' && 'Special Offers'}
            </h2>
            <p className="text-xs text-[#7A7167]">
              {filterType === 'all' && 'Combined feed of available microtasks, web visits, and video ads.'}
              {filterType === 'microtasks' && 'Task-based opportunities, image labeling, sentiment audits, and website visits.'}
              {filterType === 'watch_ads' && 'Watch short sponsored video ads from external networks & direct advertisers.'}
              {filterType === 'special_offers' && 'Exclusive brand campaigns and partner offers.'}
            </p>
          </div>

          {/* Exact Segmented Tabs Order */}
          <div className="flex items-center gap-1 p-1 bg-[#EFE9DF] rounded-xl border border-[#E3DCD0] self-start sm:self-auto overflow-x-auto max-w-full">
            {/* 1. All Tasks */}
            <button
              onClick={() => {
                soundService.playTap();
                setFilterType('all');
                setAdError(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'all'
                  ? 'bg-white text-[#23382D] shadow-xs'
                  : 'text-[#6D655C] hover:text-[#23382D]'
              }`}
            >
              All Tasks
            </button>

            {/* 2. Microtasks */}
            <button
              onClick={() => {
                soundService.playTap();
                setFilterType('microtasks');
                setAdError(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                filterType === 'microtasks'
                  ? 'bg-white text-[#23382D] shadow-xs'
                  : 'text-[#6D655C] hover:text-[#23382D]'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Microtasks</span>
            </button>

            {/* 3. Watch Ads */}
            <button
              onClick={() => {
                soundService.playTap();
                setFilterType('watch_ads');
                setAdError(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                filterType === 'watch_ads'
                  ? 'bg-white text-[#23382D] shadow-xs'
                  : 'text-[#6D655C] hover:text-[#23382D]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Watch Ads</span>
            </button>

            {/* 4. Special Offers */}
            <button
              onClick={() => {
                soundService.playTap();
                setFilterType('special_offers');
                setAdError(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                filterType === 'special_offers'
                  ? 'bg-white text-[#23382D] shadow-xs'
                  : 'text-[#6D655C] hover:text-[#23382D]'
              }`}
            >
              <Gift className="w-3.5 h-3.5 text-[#C96E56]" />
              <span>Special Offers</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 5, 6, 7: DEDICATED WATCH ADS INTERFACE (When Watch Ads tab is active) */}
        {/* ========================================================================= */}
        {filterType === 'watch_ads' && (
          <div className="bg-white rounded-3xl border border-[#E8E1D5] p-6 sm:p-8 shadow-xs text-center max-w-xl mx-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center mx-auto text-3xl shadow-inner">
              🎬
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-[#8A631E] uppercase tracking-wider bg-[#FEF6E9] px-2.5 py-1 rounded-full">
                Video Ad Engine
              </span>
              <h3 className="font-display font-bold text-2xl text-[#23382D]">
                Watch Video Ads
              </h3>
              <p className="text-xs text-[#6C645A] max-w-md mx-auto leading-relaxed">
                Watch a short 15-second sponsored video advertisement from our verified network or direct brand partners to earn Honey Coins.
              </p>
            </div>

            {/* Ad Reward & Spec Details (Clean unboxed metadata) */}
            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto text-left pt-2">
              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5]">
                <span className="text-[10px] text-[#7A7167] block">Ad Reward</span>
                <span className="font-display font-bold text-sm text-[#D9822B]">
                  +{WATCH_AD_CONFIG.rewardCoins} Honey Coins
                </span>
                <span className="text-[10px] text-[#8A631E] block">
                  ≈ {formatCash(coinsToCash(WATCH_AD_CONFIG.rewardCoins))}
                </span>
              </div>
              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5]">
                <span className="text-[10px] text-[#7A7167] block">Duration</span>
                <span className="font-display font-bold text-sm text-[#23382D]">
                  ~{WATCH_AD_CONFIG.defaultDurationSeconds} Seconds
                </span>
                <span className="text-[10px] text-emerald-700 font-medium block">
                  Anti-Skip Verified
                </span>
              </div>
            </div>

            {/* Error / Availability Message */}
            {adError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-center gap-2 max-w-sm mx-auto">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{adError}</span>
              </div>
            )}

            {/* PRIMARY ACTION BUTTON (Section 5) */}
            <div className="pt-2">
              <button
                onClick={handleRequestVideoAd}
                disabled={isLoadingAd}
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-sm hover:bg-[#23382D] active:scale-97 disabled:opacity-60 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2.5 mx-auto shadow-md cursor-pointer"
              >
                {isLoadingAd ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#F4A261]" />
                    <span>Requesting Available Ad...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current text-[#F4A261]" />
                    <span>WATCH VIDEO AD</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-[#8C8379] max-w-xs mx-auto">
              Ads are served dynamically from external networks and direct advertisers. Tab focus is monitored to ensure verified completion.
            </p>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 4: SPECIAL OFFERS COMING SOON STATE */}
        {/* ========================================================================= */}
        {filterType === 'special_offers' && (
          <div className="bg-white rounded-3xl border border-[#E8E1D5] p-8 sm:p-12 shadow-xs text-center max-w-xl mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F9ECE8] text-[#C96E56] flex items-center justify-center mx-auto text-3xl">
              🎁
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold text-[#C96E56] uppercase tracking-wider bg-[#F9ECE8] px-2.5 py-1 rounded-full">
                COMING SOON
              </span>
              <h3 className="font-display font-bold text-2xl text-[#23382D] pt-2">
                Special Offers
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-[#5E564E] max-w-md mx-auto leading-relaxed">
              Discover exclusive offers and useful products from selected partners.
            </p>

            <div className="pt-2">
              <div className="inline-flex items-center gap-2 text-xs text-[#8C8379] bg-[#FAF7F2] px-4 py-2 rounded-xl border border-[#E8E1D5]">
                <Clock className="w-3.5 h-3.5" />
                <span>Partner integrations in preparation. Check back soon.</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* ALL TASKS (Combined Feed) OR MICROTASKS FEED */}
        {/* ========================================================================= */}
        {(filterType === 'all' || filterType === 'microtasks') && (
          <div className="space-y-6">
            {/* If in "All Tasks", spotlight the Watch Ads primary action button card at the top */}
            {filterType === 'all' && (
              <div className="bg-gradient-to-r from-[#FAF0E1] via-[#FDF8EE] to-[#FAF0E1] border border-[#E8CD96] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-md bg-[#D9822B] text-white">
                      <Video className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-display font-bold text-sm text-[#23382D]">
                      Watch Video Ads
                    </span>
                    <span className="text-[10px] font-bold text-[#8A631E] bg-white px-2 py-0.5 rounded-full border border-[#E8CD96]">
                      Instant +{WATCH_AD_CONFIG.rewardCoins} Coins
                    </span>
                  </div>
                  <p className="text-xs text-[#6C645A]">
                    Watch a 15-second sponsored ad to earn Honey Coins. Dynamic ad serving with verified completion.
                  </p>
                </div>

                <button
                  onClick={handleRequestVideoAd}
                  disabled={isLoadingAd}
                  className="px-6 py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] active:scale-97 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer shrink-0"
                >
                  {isLoadingAd ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F4A261]" />
                      <span>Requesting Ad...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current text-[#F4A261]" />
                      <span>WATCH VIDEO AD</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Error Message if ad was requested from All Tasks feed */}
            {adError && filterType === 'all' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{adError}</span>
              </div>
            )}

            {/* Normal Microtask Cards Grid (includes categorization, sentiment, receipts AND website visits) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableMicrotasks.map((task) => {
                const isWeb = task.type === 'website';
                const isMicro = task.type === 'micro_task';

                return (
                  <div
                    key={task.id}
                    className="bg-white rounded-2xl border border-[#E8E1D5] hover:border-[#D5C9B7] transition-all p-5 shadow-xs flex flex-col justify-between group hover:shadow-md"
                  >
                    <div className="space-y-3">
                      {/* Clean unboxed metadata with typographic separators */}
                      <div className="flex items-center gap-2 text-xs text-[#7A7167]">
                        <span className="font-semibold text-[#2D4739] flex items-center gap-1">
                          {isWeb && <Globe className="w-3.5 h-3.5 text-[#2D4739]" />}
                          {isMicro && <FileCheck className="w-3.5 h-3.5 text-[#C96E56]" />}
                          <span>{isWeb ? 'Website Visit' : task.category}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{task.durationSeconds}s</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{task.difficulty}</span>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h3 className="font-display font-bold text-base text-[#23382D] group-hover:text-[#2D4739] transition-colors">
                          {task.title}
                        </h3>
                        <p className="text-xs text-[#6C645A] mt-1.5 leading-relaxed line-clamp-2">
                          {task.description}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Reward & Start Button */}
                    <div className="pt-5 mt-4 border-t border-[#F2ECE1] flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-base text-[#D9822B] flex items-center gap-1">
                          <span>+{formatCoins(task.rewardCoins)}</span>
                          <span className="text-xs font-normal text-[#8A631E]">coins</span>
                        </div>
                        <div className="text-[11px] text-[#7A7167]">
                          ≈ {formatCash(coinsToCash(task.rewardCoins))}
                        </div>
                      </div>

                      <button
                        onClick={() => handleStartTask(task)}
                        className="px-4 py-2 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] active:scale-97 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <span>Start Task</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#F4A261]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty state for microtasks */}
            {availableMicrotasks.length === 0 && (
              <div className="bg-white rounded-2xl border border-[#E8E1D5] p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#FAF0E1] text-2xl flex items-center justify-center mx-auto">
                  🐻
                </div>
                <h3 className="font-display font-bold text-lg text-[#23382D]">
                  All caught up on Microtasks!
                </h3>
                <p className="text-xs text-[#7A7167] max-w-sm mx-auto">
                  You've completed all active microtasks and website visits. Advertisers add new spots frequently, or you can watch video ads.
                </p>
                <button
                  onClick={() => setFilterType('watch_ads')}
                  className="px-4 py-2 bg-[#2D4739] text-white text-xs font-semibold rounded-xl hover:bg-[#23382D] cursor-pointer"
                >
                  Go to Watch Ads
                </button>
              </div>
            )}

            {/* Completed Microtasks section (quiet unboxed list) */}
            {finishedMicrotasks.length > 0 && (
              <div className="pt-6 border-t border-[#EAE3D6] space-y-3">
                <h3 className="font-display font-bold text-sm text-[#7A7167] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Completed Today ({finishedMicrotasks.length})</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {finishedMicrotasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-[#FAF7F2] rounded-xl border border-[#E8E1D5] p-3 flex items-center justify-between text-xs opacity-75"
                    >
                      <div className="truncate pr-2">
                        <div className="font-medium text-[#2C2825] truncate">
                          {task.title}
                        </div>
                        <div className="text-[11px] text-[#7A7167]">
                          {task.company}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="text-emerald-700 font-semibold">
                          +{formatCoins(task.rewardCoins)}
                        </span>
                        <div className="text-[10px] text-emerald-600">Credited</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Video Ad Viewer Modal */}
      {currentVideoAd && (
        <AdViewerModal
          adItem={currentVideoAd}
          onClose={() => setCurrentVideoAd(null)}
          onReward={handleAdRewarded}
        />
      )}

      {/* Task Execution Modals for regular tasks */}
      {activeTask && activeTask.type === 'ad' && (
        <AdViewerModal
          task={activeTask}
          onClose={() => setActiveTask(null)}
          onReward={handleTaskRewarded}
        />
      )}

      {activeTask && activeTask.type === 'website' && (
        <WebsiteSurferModal
          task={activeTask}
          onClose={() => setActiveTask(null)}
          onReward={handleTaskRewarded}
        />
      )}

      {activeTask && activeTask.type === 'micro_task' && (
        <MicroTaskModal
          task={activeTask}
          onClose={() => setActiveTask(null)}
          onReward={handleTaskRewarded}
        />
      )}
    </div>
  );
};
