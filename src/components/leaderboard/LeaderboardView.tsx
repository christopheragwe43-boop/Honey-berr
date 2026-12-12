import React, { useState } from 'react';
import { LeaderboardUser } from '../../types';
import { storageService, formatCoins, formatCoinsAsCash } from '../../services/storageService';
import { soundService } from '../../services/soundService';
import { Trophy, Award, Flame, Sparkles, TrendingUp, Crown } from 'lucide-react';

export const LeaderboardView: React.FC = () => {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'allTime'>('daily');

  const currentList = storageService.getLeaderboard(period);
  const currentUser = currentList.find((u) => u.isCurrentUser);

  const topThree = currentList.slice(0, 3);
  const remaining = currentList.slice(3);

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
      case 2:
        return 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]';
      case 3:
        return 'bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]';
      default:
        return 'bg-[#FAF7F2] text-[#786F66] border-[#EBE3D5]';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header & Prize Pool Info */}
      <div className="bg-gradient-to-br from-[#2D4739] to-[#1E3327] rounded-3xl p-6 sm:p-8 text-[#FAF7F2] shadow-sm relative overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E8CD96]">
            <Trophy className="w-4 h-4" />
            <span>Bear Money Community Hall of Fame</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Top Earners Leaderboard
          </h1>

          <p className="text-xs sm:text-sm text-[#D3DFD7] leading-relaxed">
            Every day and week, top earners share in the community Honey Pot bonus pools. Complete tasks attentively and maintain your daily check-in streak to climb the ranks.
          </p>

          <div className="pt-2 flex flex-wrap gap-3 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs flex items-center gap-1.5">
              <span>🥇 1st Place: </span>
              <strong className="text-[#F4A261]">+1,000 Coins ($1.00)</strong>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs flex items-center gap-1.5">
              <span>🥈 2nd Place: </span>
              <strong className="text-white">+500 Coins ($0.50)</strong>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs flex items-center gap-1.5">
              <span>🥉 3rd Place: </span>
              <strong className="text-white">+250 Coins ($0.25)</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Period Tabs & Live Current User Rank Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Current user live status */}
        {currentUser && (
          <div className="flex items-center gap-3 p-3.5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-display font-bold text-sm shrink-0">
              #{currentUser.rank}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs text-[#23382D]">
                  Your Ranking: #{currentUser.rank} Today
                </span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-semibold">
                  Top 10 Earner
                </span>
              </div>
              <p className="text-[11px] text-[#7A7167] mt-0.5">
                Earned {formatCoins(currentUser.coinsEarned)} coins ({formatCoinsAsCash(currentUser.coinsEarned)}). Only 90 coins to reach #{currentUser.rank - 1}!
              </p>
            </div>
          </div>
        )}

        {/* Time Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#EFE9DF] rounded-xl border border-[#E3DCD0] self-start sm:self-auto text-xs font-semibold">
          <button
            onClick={() => {
              soundService.playTap();
              setPeriod('daily');
            }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              period === 'daily'
                ? 'bg-white text-[#23382D] shadow-xs'
                : 'text-[#6D655C] hover:text-[#23382D]'
            }`}
          >
            Daily Sprint
          </button>
          <button
            onClick={() => {
              soundService.playTap();
              setPeriod('weekly');
            }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              period === 'weekly'
                ? 'bg-white text-[#23382D] shadow-xs'
                : 'text-[#6D655C] hover:text-[#23382D]'
            }`}
          >
            Weekly Cup
          </button>
          <button
            onClick={() => {
              soundService.playTap();
              setPeriod('allTime');
            }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              period === 'allTime'
                ? 'bg-white text-[#23382D] shadow-xs'
                : 'text-[#6D655C] hover:text-[#23382D]'
            }`}
          >
            All-Time Legends
          </button>
        </div>
      </div>

      {/* Top 3 Podium Cards or Empty State */}
      {currentList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E1D5] p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center mx-auto text-2xl">
            🏆
          </div>
          <h3 className="font-display font-bold text-lg text-[#23382D]">
            No Earners Ranked Yet ({period.toUpperCase()})
          </h3>
          <p className="text-xs text-[#7A7167] max-w-md mx-auto">
            The leaderboard resets and tracks genuine activity for each period. Complete micro-tasks, watch sponsored ads, and maintain your daily streak to become the #1 Earner!
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((user, idx) => {
              const rank = idx + 1;
              const medals = ['🥇', '🥈', '🥉'];
              return (
                <div
                  key={user.id}
                  className={`rounded-2xl p-5 border shadow-xs relative overflow-hidden flex flex-col justify-between ${
                    rank === 1
                      ? 'bg-gradient-to-b from-[#FFFDF9] to-[#FFF8ED] border-[#F2D7A5] ring-2 ring-[#D9822B]/10'
                      : 'bg-white border-[#E8E1D5]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{medals[idx]}</span>
                        <span className="font-display font-bold text-xs text-[#23382D]">
                          Rank #{rank}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#8B6E32]">
                        {user.badgeTitle}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-base text-[#23382D]">
                        {user.username}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#7A7167] mt-1">
                        <span>{user.tasksDone} tasks completed</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1 text-[#D9822B]">
                          <Flame className="w-3 h-3 fill-current" />
                          <span>{user.streakDays}d streak</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#F2ECE1] flex items-center justify-between">
                    <div>
                      <div className="font-display font-bold text-base text-[#2D4739]">
                        {formatCoins(user.coinsEarned)} coins
                      </div>
                      <div className="text-[11px] text-[#7A7167]">
                        {formatCoinsAsCash(user.coinsEarned)}
                      </div>
                    </div>
                    {rank === 1 && (
                      <span className="text-xs font-semibold text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-md flex items-center gap-1">
                        <Crown className="w-3 h-3" /> Winner
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Clean Rankings Table */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 shadow-xs space-y-3">
            <h3 className="font-display font-bold text-base text-[#23382D]">
              Complete Standings ({period.toUpperCase()})
            </h3>

            <div className="divide-y divide-[#F2ECE1]">
              {currentList.map((user) => (
                <div
                  key={user.id}
                  className={`py-3.5 px-3 rounded-xl flex items-center justify-between text-xs transition-colors ${
                    user.isCurrentUser
                      ? 'bg-[#FAF0E1]/50 border border-[#D9822B]/20 font-semibold'
                      : 'hover:bg-[#FAF7F2]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${getRankBadgeColor(
                        user.rank
                      )}`}
                    >
                      {user.rank}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#2C2825] truncate">
                          {user.username}
                        </span>
                        {user.isCurrentUser && (
                          <span className="text-[10px] bg-[#2D4739] text-white px-1.5 py-0.2 rounded font-medium">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#7A7167]">
                        <span>{user.badgeTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{user.tasksDone} tasks</span>
                        <span aria-hidden="true">·</span>
                        <span>{user.streakDays}d streak</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-display font-bold text-[#2D4739]">
                      {formatCoins(user.coinsEarned)} coins
                    </div>
                    <div className="text-[11px] text-[#7A7167]">
                      {formatCoinsAsCash(user.coinsEarned)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
