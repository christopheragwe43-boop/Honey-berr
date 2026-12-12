import React, { useState } from 'react';
import { UserProfile, ReferralUser } from '../../types';
import { formatCoins, formatCash, coinsToCash, formatCoinsAsCash } from '../../services/storageService';
import { soundService } from '../../services/soundService';
import {
  Users,
  Copy,
  Check,
  Share2,
  Gift,
  Coins,
  ArrowRight,
  TrendingUp,
  Sparkles,
  QrCode
} from 'lucide-react';

interface ReferralViewProps {
  profile: UserProfile;
  referrals: ReferralUser[];
}

export const ReferralView: React.FC<ReferralViewProps> = ({ profile, referrals }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const referralUrl = `https://bearmoney.app/join?ref=${profile.referralCode}`;

  const totalReferralCoins = referrals.reduce(
    (sum, r) => sum + (r.bonusEarnedCoins ?? r.commissionEarnedCoins ?? 100),
    0
  );

  const handleCopyLink = () => {
    soundService.playTap();
    navigator.clipboard?.writeText(referralUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    soundService.playTap();
    navigator.clipboard?.writeText(profile.referralCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleNativeShare = async () => {
    soundService.playTap();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Bear Money and earn cash for micro-tasks',
          text: `Use my invite code ${profile.referralCode} to sign up to Bear Money and start earning cash!`,
          url: referralUrl,
        });
      } catch {
        // Ignored
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#2D4739] to-[#1E3327] rounded-3xl p-6 sm:p-8 text-[#FAF7F2] shadow-sm relative overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E8CD96]">
            <Users className="w-4 h-4" />
            <span>Affiliate Referral Program</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Earn 100 Honey Coins Per Sign-Up
          </h1>

          <p className="text-xs sm:text-sm text-[#D3DFD7] leading-relaxed">
            Invite friends, followers, and colleagues to Bear Money. For every person who successfully signs up using your affiliate link or code, you earn <strong>100 Honey Coins</strong>, that’s it!
          </p>
        </div>
      </div>

      {/* Referral Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E8E1D5] shadow-xs">
          <span className="text-[11px] text-[#7A7167]">Total Friends Invited</span>
          <div className="font-display font-bold text-2xl text-[#23382D] mt-1">
            {referrals.length}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            {referrals.length} successful sign-ups
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E1D5] shadow-xs">
          <span className="text-[11px] text-[#7A7167]">Total Bonus Earned</span>
          <div className="font-display font-bold text-2xl text-[#D9822B] mt-1">
            +{formatCoins(totalReferralCoins)}
          </div>
          <div className="text-[11px] text-[#8A631E] font-medium mt-0.5">
            Honey Coins credited
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E1D5] shadow-xs">
          <span className="text-[11px] text-[#7A7167]">Cash Value Earned</span>
          <div className="font-display font-bold text-2xl text-[#2D4739] mt-1">
            {formatCoinsAsCash(totalReferralCoins)}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            Ready to withdraw
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E1D5] shadow-xs">
          <span className="text-[11px] text-[#7A7167]">Reward Per Friend</span>
          <div className="font-display font-bold text-2xl text-[#23382D] mt-1">
            100 Coins
          </div>
          <div className="text-[11px] text-[#7A7167] mt-0.5">
            Instant credit per sign-up
          </div>
        </div>
      </div>

      {/* Share Box & Link Generator */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] p-6 shadow-xs space-y-5">
        <div>
          <h2 className="font-display font-bold text-lg text-[#23382D]">
            Your Personal Invite Link & Code
          </h2>
          <p className="text-xs text-[#7A7167] mt-0.5">
            Share this link via social media, messenger apps, or forums to start gathering commissions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Direct Link */}
          <div className="md:col-span-2 flex items-center gap-2 bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E2DAD0]">
            <input
              type="text"
              readOnly
              value={referralUrl}
              className="bg-transparent text-xs font-mono text-[#3D3730] flex-1 outline-none truncate"
            />
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-1.5 rounded-lg bg-[#2D4739] text-[#FAF7F2] text-xs font-semibold hover:bg-[#23382D] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>

          {/* Referral Code */}
          <div className="flex items-center gap-2 bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E2DAD0]">
            <div className="flex-1 truncate">
              <span className="text-[10px] text-[#8C8379] block">Your Code:</span>
              <span className="text-xs font-mono font-bold text-[#23382D]">
                {profile.referralCode}
              </span>
            </div>
            <button
              onClick={handleCopyCode}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#D5CBBF] text-[#4A4239] hover:bg-[#F2ECE1] text-xs font-semibold transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Done' : 'Code'}</span>
            </button>
          </div>
        </div>

        {/* Share Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            onClick={handleNativeShare}
            className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] hover:border-[#D5CBBF] text-xs font-semibold text-[#3D3730] flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-[#2D4739]" />
            <span>Share via Device</span>
          </button>

          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
              `Earn real cash watching ads and doing micro-tasks on Bear Money! Join using my invite link: ${referralUrl}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] hover:border-[#D5CBBF] text-xs font-semibold text-[#3D3730] flex items-center gap-2 transition-colors"
          >
            <span>💬 WhatsApp</span>
          </a>

          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(referralUrl)}&text=${encodeURIComponent(
              `Earn real cash with micro-tasks on Bear Money! Join using my invite link: ${referralUrl}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] hover:border-[#D5CBBF] text-xs font-semibold text-[#3D3730] flex items-center gap-2 transition-colors"
          >
            <span>✈️ Telegram</span>
          </a>

          <button
            onClick={() => setShowQr(!showQr)}
            className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] hover:border-[#D5CBBF] text-xs font-semibold text-[#3D3730] flex items-center gap-2 cursor-pointer transition-colors"
          >
            <QrCode className="w-3.5 h-3.5 text-[#8A631E]" />
            <span>{showQr ? 'Hide QR Code' : 'Display QR'}</span>
          </button>
        </div>

        {/* Simulated QR Code Card */}
        {showQr && (
          <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E8E1D5] max-w-xs text-center space-y-2 animate-in fade-in">
            <div className="w-36 h-36 bg-white border border-[#D5CBBF] rounded-xl mx-auto flex items-center justify-center p-3 shadow-xs">
              {/* QR Pattern visual mock */}
              <div className="w-full h-full bg-[#23382D] p-2 flex flex-col justify-between rounded">
                <div className="flex justify-between">
                  <div className="w-7 h-7 bg-white p-1 rounded-sm"><div className="w-full h-full bg-[#23382D]" /></div>
                  <div className="w-7 h-7 bg-white p-1 rounded-sm"><div className="w-full h-full bg-[#23382D]" /></div>
                </div>
                <div className="text-center text-[8px] text-white font-mono font-bold tracking-widest">
                  BEAR MONEY
                </div>
                <div className="flex justify-between">
                  <div className="w-7 h-7 bg-white p-1 rounded-sm"><div className="w-full h-full bg-[#23382D]" /></div>
                  <div className="w-5 h-5 bg-white/70 self-end rounded-xs" />
                </div>
              </div>
            </div>
            <div className="text-[11px] text-[#7A7167]">
              Scan with phone camera to open invite link
            </div>
          </div>
        )}
      </div>

      {/* Referral Ledger / Friends Table */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="font-display font-bold text-base text-[#23382D]">
          Invited Friends & Sign-Up Rewards
        </h3>

        {referrals.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center mx-auto text-xl">
              🎁
            </div>
            <h4 className="font-semibold text-xs text-[#23382D]">No Friends Invited Yet</h4>
            <p className="text-[11px] text-[#7A7167] max-w-sm mx-auto">
              Share your invite link above with friends and colleagues to earn 100 Honey Coins for every successful sign-up!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F2ECE1]">
            {referrals.map((r) => (
              <div
                key={r.id}
                className="py-3.5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold text-xs shrink-0">
                    {r.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="font-bold text-[#2C2825]">{r.name}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#7A7167]">
                      <span>Joined {new Date(r.joinedAt).toLocaleDateString()}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-medium">
                        Verified Sign-Up
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-display font-bold text-emerald-700">
                    +{formatCoins(r.bonusEarnedCoins ?? r.commissionEarnedCoins ?? 100)} coins
                  </div>
                  <div className="text-[11px] text-[#7A7167]">
                    {formatCoinsAsCash(r.bonusEarnedCoins ?? r.commissionEarnedCoins ?? 100)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
