import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Task } from '../../types';
import { VideoAdItem, adServingService } from '../../services/adProvider';
import { soundService } from '../../services/soundService';
import { fraudDetectionService } from '../../services/fraudDetectionService';
import { formatCoins, formatCash, coinsToCash } from '../../services/storageService';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Eye
} from 'lucide-react';

interface AdViewerModalProps {
  task?: Task;
  adItem?: VideoAdItem;
  onClose: () => void;
  onReward: (rewardCoins: number, title?: string) => void;
}

export const AdViewerModal: React.FC<AdViewerModalProps> = ({ task, adItem, onClose, onReward }) => {
  const durationSeconds = adItem?.durationSeconds ?? task?.durationSeconds ?? 15;
  const rewardCoins = adItem?.rewardCoins ?? task?.rewardCoins ?? 40;
  const title = adItem?.title ?? task?.title ?? 'Partner Video Ad';
  const company = adItem?.advertiserName ?? task?.company ?? 'Sponsored Partner';
  const description = adItem?.description ?? task?.description ?? 'Watch this sponsored showcase to earn Honey Coins.';
  const brandColor = adItem?.brandColor ?? task?.adBrandColor ?? '#2D4739';
  const category = adItem?.category ?? task?.category ?? 'Eco Living';

  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isTabBlurred, setIsTabBlurred] = useState(false);
  const [isAdFinished, setIsAdFinished] = useState(false);
  const [muted, setMuted] = useState(true);
  const [selectedVerification, setSelectedVerification] = useState<number | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Challenge options for attention verification
  const verificationOptions = [
    { id: 0, label: 'Pine Tree', icon: '🌲' },
    { id: 1, label: 'Honey Jar', icon: '🍯' },
    { id: 2, label: 'River Pebble', icon: '🪨' },
  ];
  const correctChoice = 1; // Honey Jar

  useEffect(() => {
    // Start monitoring with fraud detection service
    fraudDetectionService.startTaskMonitor(() => {
      setIsTabBlurred(true);
      setIsPlaying(false);
    });

    const handleFocus = () => {
      setIsTabBlurred(false);
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      fraudDetectionService.stopTaskMonitor();
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (!isPlaying || isTabBlurred || isAdFinished) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsAdFinished(true);
          soundService.playSuccess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, isTabBlurred, isAdFinished]);

  const handleVerifyAndClaim = async () => {
    if (selectedVerification === null) {
      setErrorMsg('Please tap an item to verify human attention.');
      return;
    }

    if (selectedVerification !== correctChoice) {
      setErrorMsg('Incorrect selection. Please select the Honey Jar to claim reward.');
      soundService.playWarning();
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);

    // Run automated velocity & bot evaluation
    const evaluation = fraudDetectionService.evaluateTaskCompletion(durationSeconds);

    if (!evaluation.approved) {
      setErrorMsg(evaluation.reason || 'Verification flagged by Automated Fraud Shield.');
      setIsVerifying(false);
      return;
    }

    // Section 11: Reward Security - verified completion before reward
    if (adItem) {
      const adCheck = await adServingService.verifyAndClaimAdReward(
        adItem,
        durationSeconds - secondsLeft,
        selectedVerification === correctChoice
      );
      if (!adCheck.approved) {
        setErrorMsg(adCheck.reason || 'Ad verification incomplete.');
        setIsVerifying(false);
        return;
      }
    }

    setTimeout(() => {
      soundService.playCoinEarned();
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#D9822B', '#E09F3E', '#2D4739', '#FAF7F2'],
      });
      onReward(rewardCoins, title);
    }, 400);
  };

  const progressPercent = Math.round(
    ((durationSeconds - secondsLeft) / durationSeconds) * 100
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-xl w-full rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <div className="text-left">
              <span className="font-display font-bold text-sm text-[#23382D]">
                {title}
              </span>
              <div className="flex items-center gap-2 text-[11px] text-[#70675D]">
                <span>Sponsored by {company}</span>
                <span>·</span>
                <span className="text-[#8B6E32] font-semibold">
                  +{formatCoins(rewardCoins)} coins ({formatCash(coinsToCash(rewardCoins))})
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
            title="Cancel ad and close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video simulation canvas */}
        <div className="relative aspect-video bg-[#1C1A18] overflow-hidden flex items-center justify-center select-none">
          {/* Simulated ad content graphics */}
          <div
            className="absolute inset-0 transition-all duration-700 flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: `radial-gradient(circle at 50% 40%, ${brandColor || '#2D4739'} 0%, #151413 85%)`,
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-3xl shadow-lg mb-3">
              {category === 'Eco Living' ? '🌱' : category === 'Outdoors' ? '🌲' : category === 'Productivity' ? '✍️' : '🐾'}
            </div>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight drop-shadow-md">
              {company}
            </h3>
            <p className="text-xs sm:text-sm text-[#E2DFD9] max-w-sm mt-2 line-clamp-2">
              {description}
            </p>

            {/* Simulated interactive brand spotlight button */}
            <div className="mt-4 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-[11px] text-white/90 border border-white/30">
              Official Partner Showcase · High Quality Audio/Video
            </div>
          </div>

          {/* Active Tab Blur Warning Overlay */}
          {isTabBlurred && !isAdFinished && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20 animate-in fade-in">
              <div className="p-3 rounded-full bg-amber-500/20 text-amber-400 mb-2">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="font-display font-bold text-lg text-white">
                Ad Countdown Paused
              </h4>
              <p className="text-xs text-[#D8D2C7] max-w-xs mt-1 leading-relaxed">
                Automated fraud detection paused the timer because this tab lost focus. Please keep this window active to earn your Honey Coins.
              </p>
              <button
                onClick={() => {
                  setIsTabBlurred(false);
                  setIsPlaying(true);
                }}
                className="mt-4 px-4 py-2 bg-[#D9822B] text-white text-xs font-semibold rounded-xl hover:bg-[#C27324] transition-colors cursor-pointer"
              >
                Resume Ad Playing
              </button>
            </div>
          )}

          {/* Video bottom controls overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between text-white text-xs z-10">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-1 rounded hover:bg-white/20 transition-colors"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setMuted(!muted)}
                className="p-1 rounded hover:bg-white/20 transition-colors"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4 text-white/70" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="text-[11px] font-mono text-white/90">
                0:{secondsLeft.toString().padStart(2, '0')} / 0:{durationSeconds.toString().padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-white/80">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Anti-Skip Protected</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-[#D9822B] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Modal Footer / Claim State */}
        <div className="p-5 bg-white border-t border-[#EAE3D6] space-y-4">
          {!isAdFinished ? (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#2C2825]">
                  Watching advertisement...
                </span>
                <p className="text-[11px] text-[#786F66]">
                  Do not switch tabs or minimize browser window.
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-bold text-[#D9822B]">
                  {secondsLeft}s remaining
                </span>
                <div className="text-[10px] text-[#8C8379]">
                  {progressPercent}% completed
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold">
                  Ad finished! Complete quick attention verification below:
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C2825] mb-1.5">
                  Anti-Bot Check: Tap the <strong className="text-[#8B6E32]">Honey Jar</strong> to collect your coins:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {verificationOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        soundService.playTap();
                        setSelectedVerification(opt.id);
                        setErrorMsg(null);
                      }}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        selectedVerification === opt.id
                          ? 'bg-[#FAF0E1] border-[#D9822B] ring-2 ring-[#D9822B]/20 text-[#2C2825]'
                          : 'bg-[#FAF7F2] border-[#E8E1D5] hover:border-[#D5CBBF] text-[#4A4239]'
                      }`}
                    >
                      <div className="text-2xl mb-1">{opt.icon}</div>
                      <div className="text-xs font-semibold">{opt.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-[#C96E56] font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                onClick={handleVerifyAndClaim}
                disabled={isVerifying || selectedVerification === null}
                className="w-full py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-98"
              >
                <Sparkles className="w-4 h-4 text-[#F4A261]" />
                <span>
                  {isVerifying ? 'Screening & Crediting...' : `Collect +${formatCoins(rewardCoins)} Honey Coins`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

