import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Task } from '../../types';
import { soundService } from '../../services/soundService';
import { fraudDetectionService } from '../../services/fraudDetectionService';
import { formatCoins, formatCash, coinsToCash } from '../../services/storageService';
import {
  X,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Layers,
  HelpCircle
} from 'lucide-react';

interface MicroTaskModalProps {
  task: Task;
  onClose: () => void;
  onReward: (rewardCoins: number) => void;
}

export const MicroTaskModal: React.FC<MicroTaskModalProps> = ({ task, onClose, onReward }) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fraudDetectionService.startTaskMonitor();
    return () => {
      fraudDetectionService.stopTaskMonitor();
    };
  }, []);

  const handleSubmit = () => {
    if (selectedOption === null) {
      setErrorMsg('Please select an answer to submit.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    // Evaluate speed
    const evaluation = fraudDetectionService.evaluateTaskCompletion(task.durationSeconds * 0.4);
    if (!evaluation.approved) {
      setErrorMsg(evaluation.reason || 'Evaluation flagged by Automated Fraud Shield');
      setIsSubmitting(false);
      return;
    }

    const isCorrect = task.correctOptionIndex === undefined || selectedOption === task.correctOptionIndex;

    if (!isCorrect) {
      setErrorMsg('The selected answer did not match verification criteria. Please re-evaluate carefully.');
      soundService.playWarning();
      setIsSubmitting(false);
      return;
    }

    setTimeout(() => {
      soundService.playCoinEarned();
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#D9822B', '#E09F3E', '#2D4739', '#FAF7F2'],
      });
      onReward(task.rewardCoins);
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-lg w-full rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
              <FileCheck className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display font-bold text-sm text-[#23382D]">
                {task.title}
              </h3>
              <p className="text-[11px] text-[#786F66]">
                Client: {task.company} · Reward: +{formatCoins(task.rewardCoins)} coins ({formatCash(coinsToCash(task.rewardCoins))})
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

        {/* Task Body */}
        <div className="p-6 space-y-4 bg-white">
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E9E2D5] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8A631E]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Task Directive</span>
            </div>
            <p className="text-xs sm:text-sm text-[#38332D] leading-relaxed">
              {task.microTaskPrompt || task.description}
            </p>
          </div>

          {/* Interactive visual sample based on task type */}
          {task.microTaskType === 'categorization' && (
            <div className="p-4 rounded-xl border border-[#E8E1D5] bg-[#FCFAF7] flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 rounded-2xl bg-[#FAF0E1] border border-[#E7D6BE] flex items-center justify-center text-4xl shadow-inner mb-2">
                🍯
              </div>
              <span className="text-xs font-semibold text-[#4A4239]">
                Item Preview: Handcrafted Clay Honey Jar with Wooden Dipper
              </span>
              <span className="text-[11px] text-[#8C8379] mt-0.5">
                Resolution: 1080x1080 · Sample ID #982-ART
              </span>
            </div>
          )}

          {task.microTaskType === 'receipt' && (
            <div className="p-4 rounded-xl border border-[#E8E1D5] bg-[#FDFCFB] font-mono text-xs text-[#3E3831] space-y-1.5">
              <div className="text-center font-bold pb-1 border-b border-dashed border-[#DCD5C8]">
                *** MOUNTAIN APICULTURE RECEIPT ***
              </div>
              <div className="flex justify-between">
                <span>1x Wild Raw Honey (16oz)</span>
                <span>$12.00</span>
              </div>
              <div className="flex justify-between">
                <span>1x Pure Beeswax Candle</span>
                <span>$8.00</span>
              </div>
              <div className="flex justify-between text-[#786F66]">
                <span>State Tax (5.00%)</span>
                <span>$1.00</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t border-[#EAE3D6] text-sm">
                <span>Grand Total:</span>
                <span>$21.00</span>
              </div>
            </div>
          )}

          {/* Choices */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#23382D]">
              Select the correct verification answer:
            </label>
            <div className="space-y-2">
              {(task.microTaskOptions || ['Option A', 'Option B']).map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    soundService.playTap();
                    setSelectedOption(idx);
                    setErrorMsg(null);
                  }}
                  className={`w-full p-3 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
                    selectedOption === idx
                      ? 'bg-[#FAF0E1] border-[#D9822B] text-[#2C2825] ring-2 ring-[#D9822B]/20 font-semibold'
                      : 'bg-white border-[#E5DDD0] text-[#554D45] hover:border-[#D0C5B5] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>{opt}</span>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedOption === idx
                        ? 'border-[#D9822B] bg-[#D9822B]'
                        : 'border-[#CCC3B6]'
                    }`}
                  >
                    {selectedOption === idx && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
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
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF7F2] border-t border-[#EAE3D6] flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#665F56] hover:bg-[#EFE9DF] rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || selectedOption === null}
            className="px-5 py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-98"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
            <span>
              {isSubmitting ? 'Evaluating...' : `Submit & Earn +${formatCoins(task.rewardCoins)} Coins`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
