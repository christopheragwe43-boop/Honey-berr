import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { storageService, formatCoins, formatCoinsAsCash } from '../../services/storageService';
import { soundService } from '../../services/soundService';
import confetti from 'canvas-confetti';
import { X, Sparkles, Gift, Coins, CheckCircle2, AlertTriangle, ArrowRight, Ticket } from 'lucide-react';

interface XpExchangeModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSuccess: (updatedProfile: UserProfile) => void;
}

export const XpExchangeModal: React.FC<XpExchangeModalProps> = ({
  profile,
  onClose,
  onSuccess,
}) => {
  const [selectedOption, setSelectedOption] = useState<'coins' | 'raffle_ticket'>('coins');
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableXp = profile.availableXp ?? profile.xp ?? 0;
  const canRedeem = availableXp >= 1000;

  const handleExchange = () => {
    if (!canRedeem) {
      setErrorMsg(`You need at least 1,000 XP to redeem. You currently have ${availableXp} XP.`);
      return;
    }

    soundService.playSuccess();
    const res = storageService.redeemXp(selectedOption);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to exchange XP.');
      return;
    }

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#D9822B', '#2D4739', '#F4A261', '#E8CD96'],
    });

    setIsSuccess(true);
    onSuccess(res.profile);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display font-bold text-sm text-[#23382D]">
                XP Milestone Reward
              </h3>
              <p className="text-[10px] text-[#7A7167]">
                Every 1,000 XP unlocks an instant exchange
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

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {isSuccess ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl">
                ✓
              </div>
              <div className="space-y-1">
                <h4 className="font-display font-bold text-lg text-[#23382D]">
                  Exchange Successful!
                </h4>
                <p className="text-xs text-[#5A5248] max-w-xs mx-auto">
                  {selectedOption === 'coins'
                    ? '100 Honey Coins have been credited directly to your withdrawable balance!'
                    : '1 Gift Card Raffle Ticket has been added to your account for the monthly giveaway!'}
                </p>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-[#E8DFD2] text-xs space-y-1 max-w-xs mx-auto">
                <div className="flex justify-between text-[#7A7167]">
                  <span>Remaining Available XP:</span>
                  <span className="font-bold text-[#23382D]">{(availableXp - 1000).toLocaleString()} XP</span>
                </div>
                <div className="flex justify-between text-[#7A7167]">
                  <span>Total Raffle Tickets:</span>
                  <span className="font-bold text-emerald-800">{profile.raffleTickets + (selectedOption === 'raffle_ticket' ? 1 : 0)}</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] transition-colors cursor-pointer shadow-xs"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* XP status card */}
              <div className="p-4 bg-white rounded-2xl border border-[#E8DFD2] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-[#7A7167] block">Available XP Balance</span>
                  <div className="font-display font-bold text-2xl text-[#23382D] mt-0.5">
                    {availableXp.toLocaleString()} <span className="text-xs text-[#D9822B] font-semibold">XP</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#7A7167] block">Required per Exchange</span>
                  <span className="text-xs font-bold text-[#D9822B] bg-[#FAF0E1] px-2 py-0.5 rounded-full inline-block mt-0.5">
                    1,000 XP
                  </span>
                </div>
              </div>

              {/* How XP Builds Up */}
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6] text-[11px] text-[#6E665D] space-y-1">
                <span className="font-bold text-[#23382D] block">How XP Builds Up</span>
                <p className="leading-relaxed">
                  XP grows gradually from constant everyday use of Bear Money — completing micro-tasks (+2 XP), maintaining check-in streaks (+5 XP), and requesting withdrawals (+10 XP). Reaching 1,000 XP reflects steady dedication and unlocks your choice below.
                </p>
              </div>

              {/* Options selection */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-[#23382D] block">
                  Select Your Reward (1,000 XP):
                </label>

                {/* Option 1: 100 Honey Coins */}
                <div
                  onClick={() => {
                    soundService.playTap();
                    setSelectedOption('coins');
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                    selectedOption === 'coins'
                      ? 'bg-white border-[#D9822B] ring-2 ring-[#D9822B]/20 shadow-xs'
                      : 'bg-white/60 border-[#E8DFD2] hover:bg-white'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center shrink-0">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#23382D]">
                        100 Honey Coins
                      </span>
                      <span className="text-[10px] font-bold text-[#2D4739] bg-[#E8F0EA] px-2 py-0.5 rounded-full">
                        ≈ {formatCoinsAsCash(100)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A7167] mt-0.5 leading-relaxed">
                      Instant cashout credit added directly to your available withdrawable coin balance.
                    </p>
                  </div>
                </div>

                {/* Option 2: 1 Gift Card Raffle Ticket */}
                <div
                  onClick={() => {
                    soundService.playTap();
                    setSelectedOption('raffle_ticket');
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                    selectedOption === 'raffle_ticket'
                      ? 'bg-white border-[#D9822B] ring-2 ring-[#D9822B]/20 shadow-xs'
                      : 'bg-white/60 border-[#E8DFD2] hover:bg-white'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F0EBF9] text-[#7E57C2] flex items-center justify-center shrink-0">
                    <Ticket className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#23382D]">
                        1 Gift Card Raffle Ticket
                      </span>
                      <span className="text-[10px] font-bold text-[#7E57C2] bg-[#F5F0FB] px-2 py-0.5 rounded-full">
                        Monthly Draw
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A7167] mt-0.5 leading-relaxed">
                      Entry to win $25 - $100 digital gift cards (Amazon, Apple, Steam, Google Play).
                    </p>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Action Button */}
              <button
                type="button"
                disabled={!canRedeem}
                onClick={handleExchange}
                className={`w-full py-3 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer ${
                  canRedeem
                    ? 'bg-[#2D4739] text-[#FAF7F2] hover:bg-[#23382D] active:scale-98'
                    : 'bg-[#E5DFD4] text-[#8C8379] cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#F4A261]" />
                <span>
                  {canRedeem
                    ? `Exchange 1,000 XP for ${selectedOption === 'coins' ? '100 Coins' : '1 Ticket'}`
                    : `Need ${(1000 - availableXp).toLocaleString()} More XP to Exchange`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
