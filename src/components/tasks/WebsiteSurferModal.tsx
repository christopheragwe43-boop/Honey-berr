import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Task } from '../../types';
import { soundService } from '../../services/soundService';
import { fraudDetectionService } from '../../services/fraudDetectionService';
import { formatCoins, formatCash, coinsToCash } from '../../services/storageService';
import {
  X,
  Lock,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowDown
} from 'lucide-react';

interface WebsiteSurferModalProps {
  task: Task;
  onClose: () => void;
  onReward: (rewardCoins: number) => void;
}

export const WebsiteSurferModal: React.FC<WebsiteSurferModalProps> = ({
  task,
  onClose,
  onReward,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(task.durationSeconds);
  const [isFinished, setIsFinished] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [botCaptchaAnswer, setBotCaptchaAnswer] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Generate randomized simple math challenge (e.g. 3 + 4 = ?)
  const [mathQuestion] = useState(() => {
    const a = Math.floor(Math.random() * 6) + 2;
    const b = Math.floor(Math.random() * 5) + 1;
    return { a, b, answer: (a + b).toString() };
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fraudDetectionService.startTaskMonitor();

    return () => {
      fraudDetectionService.stopTaskMonitor();
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (isFinished) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsFinished(true);
          soundService.playSuccess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFinished]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollTop > 80 || scrollTop + clientHeight >= scrollHeight - 30) {
      setHasScrolled(true);
    }
  };

  const handleClaim = () => {
    if (task.minScrollRequired && !hasScrolled) {
      setErrorMsg('Please scroll down and preview the website content to verify engagement.');
      soundService.playWarning();
      return;
    }

    if (botCaptchaAnswer.trim() !== mathQuestion.answer) {
      setErrorMsg(`Incorrect answer for ${mathQuestion.a} + ${mathQuestion.b}. Try again.`);
      soundService.playWarning();
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);

    const evaluation = fraudDetectionService.evaluateTaskCompletion(task.durationSeconds);
    if (!evaluation.approved) {
      setErrorMsg(evaluation.reason || 'Flagged by Automated Fraud Shield');
      setIsVerifying(false);
      return;
    }

    setTimeout(() => {
      soundService.playCoinEarned();
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#D9822B', '#E09F3E', '#2D4739', '#FAF7F2'],
      });
      onReward(task.rewardCoins);
    }, 350);
  };

  const progressPercent = Math.round(
    ((task.durationSeconds - secondsLeft) / task.durationSeconds) * 100
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-2xl w-full h-[88vh] max-h-[700px] rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Browser Top Bar */}
        <div className="px-4 py-3 bg-[#EFE9DF] border-b border-[#E2DAD0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#E57A7A]" />
              <span className="w-3 h-3 rounded-full bg-[#E5C158]" />
              <span className="w-3 h-3 rounded-full bg-[#6FCF97]" />
            </div>
          </div>

          {/* Address Bar */}
          <div className="flex-1 max-w-md bg-white px-3 py-1.5 rounded-lg border border-[#DCD5C9] flex items-center justify-between text-xs text-[#524B43]">
            <div className="flex items-center gap-1.5 truncate">
              <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">{task.siteUrl || 'https://partner-portal.org'}</span>
            </div>
            <span className="text-[10px] text-[#8C8379] shrink-0 font-medium">SSL Secure</span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#E5DFD4] transition-colors cursor-pointer"
            title="Close surfer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Surfing Status Banner */}
        <div className="px-4 py-2 bg-[#FAF0E1] border-b border-[#EADFCF] flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#D9822B] animate-pulse" />
            <span className="font-semibold text-[#664614]">
              Web Visit: {task.title}
            </span>
            <span className="text-[#8B6E32] hidden sm:inline">
              (+{formatCoins(task.rewardCoins)} coins)
            </span>
          </div>

          <div className="flex items-center gap-3">
            {!hasScrolled && task.minScrollRequired && (
              <span className="text-[11px] text-[#A6681E] flex items-center gap-1 animate-bounce">
                <ArrowDown className="w-3 h-3" /> Scroll page
              </span>
            )}
            <span className="font-mono font-bold text-[#664614]">
              {isFinished ? '0s' : `${secondsLeft}s left`}
            </span>
          </div>
        </div>

        {/* Progress bar line */}
        <div className="h-1 bg-[#EBE4D8] w-full shrink-0">
          <div
            className="h-full bg-[#2D4739] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Scrollable Website Content Simulation */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white space-y-6 text-[#2C2825]"
        >
          {/* Simulated Partner Hero */}
          <div className="border border-[#F0EAE1] rounded-2xl p-6 bg-[#FCFAF7] space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#2D4739] text-[#FAF7F2] flex items-center justify-center font-bold text-xl">
              🍃
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-[#8C8379]">
                Verified Partner Portal
              </span>
              <h1 className="font-display font-bold text-2xl text-[#23382D] mt-1">
                {task.company}
              </h1>
              <p className="text-sm text-[#5E564E] mt-2 leading-relaxed">
                {task.siteSnippet || task.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <span className="px-2.5 py-1 rounded-md bg-white border border-[#E8E1D5] text-xs font-medium text-[#5E564E]">
                Organic Practices
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-[#E8E1D5] text-xs font-medium text-[#5E564E]">
                Carbon Negative
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white border border-[#E8E1D5] text-xs font-medium text-[#5E564E]">
                Certified 2026
              </span>
            </div>
          </div>

          {/* Educational Content section */}
          <div className="space-y-4 text-xs sm:text-sm text-[#4E473F] leading-relaxed">
            <h2 className="font-display font-bold text-lg text-[#23382D]">
              Ethical Standards & Sustainable Philosophy
            </h2>
            <p>
              We cultivate healthy wild ecosystems with zero synthetic additives. Every harvest is handled gently by artisanal stewards who respect the natural lifecycle of the forest and its resident fauna.
            </p>
            <p>
              By browsing this partner publication through <strong>Bear Money</strong>, you directly support independent creators and sustainable initiatives who reward conscious visitors for their focused time and attention.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EBE4D8]">
                <h3 className="font-bold text-xs text-[#23382D] mb-1">
                  100% Traceable Origin
                </h3>
                <p className="text-xs text-[#6C645A]">
                  Every batch is assigned a unique batch hash directly tied to the regional watershed.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EBE4D8]">
                <h3 className="font-bold text-xs text-[#23382D] mb-1">
                  Low Environmental Impact
                </h3>
                <p className="text-xs text-[#6C645A]">
                  Zero single-use plastics in our entire packaging and shipping lifecycle.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F8F5] border border-[#CDE3D5] text-[#244432] text-xs">
              <div className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Page preview active. Scroll to bottom to complete task engagement.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom / Verification claim */}
        <div className="p-4 bg-white border-t border-[#EAE3D6] shrink-0 space-y-3">
          {!isFinished ? (
            <div className="flex items-center justify-between text-xs text-[#6A635B]">
              <span>Viewing partner page... keep window active.</span>
              <span className="font-semibold text-[#2D4739]">
                Timer in progress ({secondsLeft}s)
              </span>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-[#23382D]">
                    Visit requirement completed! Verify human answer:
                  </span>
                </div>

                {/* Math Captcha */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#4A4239] bg-[#FAF7F2] px-2.5 py-1 rounded-lg border border-[#E0D8CB]">
                    {mathQuestion.a} + {mathQuestion.b} =
                  </span>
                  <input
                    type="number"
                    value={botCaptchaAnswer}
                    onChange={(e) => setBotCaptchaAnswer(e.target.value)}
                    placeholder="?"
                    className="w-16 px-2.5 py-1 text-xs border border-[#D5CBBF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-[#C96E56] font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                onClick={handleClaim}
                disabled={isVerifying || !botCaptchaAnswer}
                className="w-full py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-98"
              >
                <Sparkles className="w-4 h-4 text-[#F4A261]" />
                <span>
                  {isVerifying ? 'Screening...' : `Claim +${formatCoins(task.rewardCoins)} Honey Coins (${formatCash(coinsToCash(task.rewardCoins))})`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
