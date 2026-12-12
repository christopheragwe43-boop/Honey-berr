import React, { useState } from 'react';
import {
  formatCoins,
  formatCash,
  coinsToCash,
  COIN_USD_RATE,
  storageService,
} from '../../services/storageService';
import { geoService } from '../../services/geoService';
import { fapshiService } from '../../services/fapshiService';
import { soundService } from '../../services/soundService';
import {
  X,
  ArrowDownLeft,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Coins,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface DepositFundsModalProps {
  onClose: () => void;
  onDepositSuccess?: (coinsCredited: number) => void;
}

export const DepositFundsModal: React.FC<DepositFundsModalProps> = ({
  onClose,
  onDepositSuccess,
}) => {
  const geo = geoService.getGeoInfo();
  const profile = storageService.getProfile();

  // User input mode: can input amount in XAF or in Honey Coins
  const [inputUnit, setInputUnit] = useState<'XAF' | 'COINS'>('XAF');
  const [inputValue, setInputValue] = useState<string>('3000'); // default 3,000 XAF = 5,000 coins
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Compute both values consistently (1,000 coins = 600 XAF = $1.00 USD)
  const numValue = parseInt(inputValue.replace(/[^0-9]/g, ''), 10) || 0;
  const parsedCoins = inputUnit === 'COINS' ? numValue : Math.round((numValue / 600) * 1000);
  const amountXaf = inputUnit === 'XAF' ? numValue : Math.round((parsedCoins / 1000) * 600);
  const equivalentUsd = parsedCoins / COIN_USD_RATE;

  const handleProceedToFapshi = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amountXaf < 600 || parsedCoins < 1000) {
      setError('Minimum deposit is 600 XAF (1,000 Honey Coins / $1.00 USD).');
      return;
    }

    setIsProcessing(true);
    soundService.playTap();

    try {
      const res = await fapshiService.initiateHostedPay({
        amount: amountXaf,
        userId: profile.id,
        email: profile.email || undefined,
        purpose: 'deposit',
        customMessage: `Bear Money Deposit (${parsedCoins.toLocaleString()} Coins / ${amountXaf.toLocaleString()} XAF)`,
        customExternalId: `bm_dep_${Date.now()}`,
      });

      if (!res.success || !res.link) {
        setIsProcessing(false);
        setError(res.error || 'Failed to initiate Fapshi checkout. Please try again.');
        return;
      }

      // Store pending deposit transaction in sessionStorage for automatic balance credit upon return
      if (res.transId) {
        try {
          sessionStorage.setItem(
            'pending_fapshi_deposit',
            JSON.stringify({
              transId: res.transId,
              coins: parsedCoins,
              amountXaf,
              userId: profile.id,
              timestamp: Date.now(),
            })
          );
        } catch {
          // ignore
        }
      }

      // Direct user straight to Fapshi payment gateway!
      window.location.href = res.link;
    } catch (err: any) {
      setIsProcessing(false);
      setError(err?.message || 'Network error redirecting to Fapshi.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-[#FAF7F2] max-w-lg w-full my-auto rounded-3xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
              <ArrowDownLeft className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-lg text-[#23382D]">
                Deposit Funds to Balance
              </h2>
              <p className="text-xs text-[#7A7167]">
                Add funds securely via Fapshi (MTN Mobile Money & Orange Money).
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

        {/* Modal Form */}
        <form onSubmit={handleProceedToFapshi} className="p-6 space-y-5 bg-white">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Amount Input with Conversions */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#23382D]">
                Enter Deposit Amount (Local Currency: FCFA):
              </label>
              <span className="text-[11px] text-[#7A7167]">
                Min: 600 FCFA (1,000 Honey Coins)
              </span>
            </div>

            {/* Quick Presets in Local Currency (FCFA) */}
            <div className="grid grid-cols-5 gap-1.5 mb-2">
              {[1200, 3000, 6000, 15000, 30000].map((val) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => {
                    setInputUnit('XAF');
                    setInputValue(val.toString());
                    setError(null);
                  }}
                  className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    numValue === val && inputUnit === 'XAF'
                      ? 'bg-[#2D4739] text-white shadow-xs ring-2 ring-[#2D4739]'
                      : 'bg-[#FAF7F2] text-[#4A4239] border border-[#EAE3D6] hover:bg-[#F2ECE1]'
                  }`}
                >
                  <div>{val.toLocaleString()}</div>
                  <div className="text-[9px] font-normal opacity-85">FCFA</div>
                </button>
              ))}
            </div>

            <div className="relative mt-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setInputValue(val);
                  setError(null);
                }}
                placeholder="e.g. 3000 FCFA"
                className="w-full px-4 py-3 rounded-xl border border-[#D5CBBF] text-sm font-bold font-mono focus:ring-2 focus:ring-[#2D4739] focus:outline-none"
              />
              <span className="absolute right-3.5 top-3 text-xs font-extrabold text-[#2D4739]">
                FCFA
              </span>
            </div>

            {/* Conversion reference under local currency input */}
            <div className="flex items-center justify-between text-[11px] text-[#7A7167] mt-1.5 px-0.5">
              <span>Conversion: 600 FCFA = 1,000 Honey Coins ($1.00 USD)</span>
              <span className="font-bold text-[#8A5016]">
                ≈ {parsedCoins.toLocaleString()} Honey Coins
              </span>
            </div>
          </div>

          {/* Dynamic Conversion Box — Exactly matching the platform balance display format */}
          <div className="p-4 rounded-2xl bg-[#FAF0E1]/60 border border-[#E8CD96] space-y-2">
            <div className="flex items-center justify-between text-xs text-[#6D3D0E]">
              <span className="font-semibold flex items-center gap-1.5">
                <span>🍯</span>
                <span>You will receive into your balance:</span>
              </span>
              <strong className="font-mono text-sm font-bold text-[#23382D]">
                {formatCoins(parsedCoins)} coins
              </strong>
            </div>

            <div className="flex items-center justify-between text-xs text-[#8A5016] pt-1 border-t border-[#E8CD96]/60">
              <span>Conversion to local currency:</span>
              <span className="font-bold text-emerald-800">
                ≈ {amountXaf.toLocaleString()} XAF (${equivalentUsd.toFixed(2)} USD)
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[#6D3D0E] pt-1">
              <span>Payable on Fapshi checkout:</span>
              <span className="font-mono font-bold text-sm text-[#D9822B]">
                {amountXaf.toLocaleString()} XAF
              </span>
            </div>
          </div>

          {/* Fapshi Security badge */}
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6] text-xs text-[#5D554C] flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[#D9822B] shrink-0" />
            <span className="text-[11px] leading-relaxed">
              Processed directly on Fapshi checkout. Supports Cameroon <strong>MTN Mobile Money</strong> & <strong>Orange Money</strong> with instant automated confirmation.
            </span>
          </div>

          {/* CTA Actions */}
          <div className="pt-2 border-t border-[#F2ECE1] flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2.5 rounded-xl border border-[#D5CBBF] text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isProcessing || parsedCoins < 1000}
              className="px-6 py-2.5 rounded-xl bg-[#D9822B] text-white font-bold text-xs hover:bg-[#C27324] transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-98 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Redirecting to Fapshi...</span>
                </>
              ) : (
                <>
                  <span>Pay {amountXaf.toLocaleString()} XAF on Fapshi</span>
                  <ExternalLink className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
