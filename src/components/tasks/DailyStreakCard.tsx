import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { soundService } from '../../services/soundService';
import { formatCoins, coinsToCash, formatCash } from '../../services/storageService';
import { Flame, CheckCircle2, Clock, Sparkles, Gift } from 'lucide-react';

interface DailyStreakCardProps {
  streakDays: number;
  lastClaimTimestamp: number;
  onClaim: (coins: number) => void;
}

export const DailyStreakCard: React.FC<DailyStreakCardProps> = ({
  streakDays,
  lastClaimTimestamp,
  onClaim,
}) => {
  // Ladder of 7 days rewards: Day 1=5, Day 2=10, Day 3=15, Day 4=20, Day 5=25, Day 6=30, Day 7=Win Prize
  const baseStreakRewards = [5, 10, 15, 20, 25, 30, 35];
  const currentDayIndex = Math.min(Math.max(0, streakDays % 7), 6);
  const isDay7 = currentDayIndex === 6;

  const [prizeNotice, setPrizeNotice] = useState<string | null>(null);

  // Check if 20 hours have passed since last claim
  const hoursSinceLastClaim = (Date.now() - lastClaimTimestamp) / (1000 * 3600);
  const canClaim = hoursSinceLastClaim >= 20;

  const handleClaim = () => {
    if (!canClaim) return;
    soundService.playSuccess();

    let rewardCoins = baseStreakRewards[currentDayIndex];
    if (isDay7) {
      // Day 7: Win Prize (rare mystery jackpot: ~4% chance to win +500 coins)
      const wonGrandPrize = Math.random() < 0.04;
      if (wonGrandPrize) {
        rewardCoins = 500;
        setPrizeNotice('🎉 JACKPOT! You are one of the rare winners to win the Day 7 Grand Prize (+500 Coins)!');
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#D9822B', '#E09F3E', '#2D4739', '#F4A261'],
        });
      } else {
        rewardCoins = 35;
        setPrizeNotice('Day 7 completed: +35 Coins. (Only very few win the mystery grand prize — try again next week!)');
        confetti({
          particleCount: 40,
          spread: 50,
          origin: { y: 0.6 },
          colors: ['#D9822B', '#E09F3E', '#2D4739'],
        });
      }
    } else {
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.6 },
        colors: ['#D9822B', '#E09F3E', '#2D4739'],
      });
    }

    onClaim(rewardCoins);
  };

  const todayDisplayReward = isDay7 ? 'Win Prize' : `+${baseStreakRewards[currentDayIndex]} Coins`;

  return (
    <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 shadow-xs relative overflow-hidden">
      {/* Subtle organic background glow */}
      <div className="absolute -right-8 -top-8 w-32 h-32 bg-[#FAF0E1] rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
              <Flame className="w-4 h-4 fill-current" />
            </span>
            <span className="font-display font-bold text-base text-[#23382D]">
              Daily Streak Rewards
            </span>
            <span className="text-xs font-semibold text-[#8A631E] bg-[#FEF6E9] px-2 py-0.5 rounded-md">
              Day {streakDays} Streak
            </span>
          </div>
          <p className="text-xs text-[#70675D] mt-1">
            Day 1: +5, Day 2: +10, Day 3: +15 ... Day 7: Win Prize (rare mystery jackpot).
          </p>
        </div>

        <div>
          {canClaim ? (
            <button
              onClick={handleClaim}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-97"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
              <span>Claim {todayDisplayReward}</span>
              {!isDay7 && (
                <span className="text-[10px] text-[#C2D6C8]">
                  ({formatCash(coinsToCash(baseStreakRewards[currentDayIndex]))})
                </span>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-[#8C8379] bg-[#F7F3EC] px-3.5 py-2 rounded-xl border border-[#E9E3D8]">
              <Clock className="w-3.5 h-3.5" />
              <span>Next reward in {Math.max(1, Math.round(24 - hoursSinceLastClaim))}h</span>
            </div>
          )}
        </div>
      </div>

      {prizeNotice && (
        <div className="mt-3 p-2.5 rounded-xl bg-[#FAF0E1] border border-[#E8CD96] text-xs text-[#8A631E] font-medium flex items-center gap-2 animate-in fade-in">
          <Gift className="w-4 h-4 shrink-0 text-[#D9822B]" />
          <span>{prizeNotice}</span>
        </div>
      )}

      {/* 7 Days Visual Progress Tracker */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mt-4 pt-4 border-t border-[#F2ECE2]">
        {[
          { label: 'Day 1', reward: '+5' },
          { label: 'Day 2', reward: '+10' },
          { label: 'Day 3', reward: '+15' },
          { label: 'Day 4', reward: '+20' },
          { label: 'Day 5', reward: '+25' },
          { label: 'Day 6', reward: '+30' },
          { label: 'Day 7', reward: 'Win Prize', isJackpot: true },
        ].map((item, idx) => {
          const isDone = idx < currentDayIndex;
          const isToday = idx === currentDayIndex;
          return (
            <div
              key={idx}
              className={`p-2 rounded-xl border text-center transition-all ${
                isDone
                  ? 'bg-[#F2F7F4] border-[#C8DFD2] text-[#23382D]'
                  : isToday
                  ? 'bg-[#FFF9EE] border-[#E8CD96] text-[#8A631E] ring-1 ring-[#D9822B]/20'
                  : 'bg-[#FAF7F2] border-[#EAE3D6] text-[#9E958A]'
              }`}
            >
              <div className="text-[10px] font-semibold">{item.label}</div>
              <div className={`font-display font-bold text-xs mt-0.5 ${item.isJackpot ? 'text-[#D9822B] text-[11px]' : ''}`}>
                {item.reward}
              </div>
              <div className="mt-1 flex justify-center">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4739]" />
                ) : (
                  <span className="text-xs">{item.isJackpot ? '🎁' : '🍯'}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
