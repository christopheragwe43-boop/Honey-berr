import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { getAvailablePaymentMethods, formatCoins, formatCoinsAsCash } from '../../services/storageService';
import { geoService } from '../../services/geoService';
import {
  calculateNetWithdrawal,
  isWithdrawalDay,
  getNextWithdrawalDate,
  MIN_WITHDRAWAL_COINS,
  WITHDRAWAL_FEE_PERCENT,
  COIN_USD_RATE,
} from '../../config/rewardConfig';
import { PaymentMethodOption, PaymentMethodType } from '../../types';
import { fraudDetectionService } from '../../services/fraudDetectionService';
import { soundService } from '../../services/soundService';
import { fapshiService } from '../../services/fapshiService';
import {
  X,
  Wallet,
  Coins,
  Gift,
  Landmark,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Lock,
  Calendar,
  Info,
  ExternalLink
} from 'lucide-react';

interface PayoutRequestModalProps {
  userCoins: number;
  onClose: () => void;
  onSubmitPayout: (
    method: PaymentMethodType,
    methodDetail: string,
    coins: number,
    riskScore: number
  ) => void;
}

export const PayoutRequestModal: React.FC<PayoutRequestModalProps> = ({
  userCoins,
  onClose,
  onSubmitPayout,
}) => {
  const geo = geoService.getGeoInfo();
  const availableMethods = getAvailablePaymentMethods(geo.countryCode, geo.currency);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodOption>(availableMethods[0] || getAvailablePaymentMethods()[0]);
  const [methodDetail, setMethodDetail] = useState('');
  
  // Primary input is Local Currency (FCFA / XAF)
  const maxLocalCash = Math.round((userCoins / 1000) * 600);
  const minRequiredThreshold = 2000; // 2,000 Honey Coins = 1,200 FCFA
  const minRequiredLocalCash = 1200; // 1,200 FCFA

  const [amountInputLocal, setAmountInputLocal] = useState<string>(() => {
    // Default to 1,200 FCFA (2,000 coins) if user has enough, else current balance in FCFA
    const initialCoins = userCoins >= 2000 ? 2000 : userCoins;
    return Math.round((initialCoins / 1000) * 600).toString();
  });

  const numericLocal = Number(amountInputLocal) || 0;
  // Conversion: 600 FCFA = 1,000 Honey Coins (1 FCFA = 1.66667 Coins)
  const coinsAmount = Math.max(0, Math.round((numericLocal / 600) * 1000));

  const [step, setStep] = useState<'details' | 'fraud_check' | 'complete'>('details');
  const [screeningLogs, setScreeningLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const breakdown = calculateNetWithdrawal(coinsAmount);
  const isTodayWithdrawalDay = isWithdrawalDay();
  const nextDateInfo = getNextWithdrawalDate();

  // Strict Validation Rules in Local Currency & Coins:
  const hasMinimumBalance = userCoins >= minRequiredThreshold;
  const isAmountValid = numericLocal >= minRequiredLocalCash && coinsAmount <= userCoins;

  const cleanDetail = methodDetail.trim();
  let isAccountDetailValid = false;
  let validationErrorReason = '';

  if (!hasMinimumBalance) {
    validationErrorReason = `Your balance (${maxLocalCash.toLocaleString()} FCFA / ${formatCoins(userCoins)} coins) is below the 1,200 FCFA (2,000 Honey Coins) minimum threshold.`;
  } else if (coinsAmount > userCoins) {
    validationErrorReason = `Inserted amount (${numericLocal.toLocaleString()} FCFA) exceeds your available balance (${maxLocalCash.toLocaleString()} FCFA / ${formatCoins(userCoins)} coins).`;
  } else if (numericLocal < minRequiredLocalCash) {
    validationErrorReason = `Minimum withdrawal amount is 1,200 FCFA (${minRequiredThreshold.toLocaleString()} Honey Coins). You inserted ${numericLocal.toLocaleString()} FCFA.`;
  } else if (!cleanDetail) {
    validationErrorReason = `Please enter your ${selectedMethod.fieldLabel}.`;
  } else if (selectedMethod.id === 'airtm') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    isAccountDetailValid = emailRegex.test(cleanDetail);
    if (!isAccountDetailValid) {
      validationErrorReason = 'Please enter a valid Airtm account email address (e.g. name@domain.com) matching your registered account.';
    }
  } else if (selectedMethod.id === 'mtn_momo' || selectedMethod.id === 'orange_money') {
    const digits = cleanDetail.replace(/[\s\-\+\(\)]/g, '');
    const cmPhoneRegex = /^(237)?6[0-9]{8}$/;
    isAccountDetailValid = cmPhoneRegex.test(digits);
    if (!isAccountDetailValid) {
      validationErrorReason = `Please enter a valid 9-digit Cameroon phone number (e.g. 67X XXX XXX or 69X XXX XXX) for ${selectedMethod.name}.`;
    }
  } else {
    isAccountDetailValid = cleanDetail.length >= 3;
  }

  const canAuthorizeWithdrawal = hasMinimumBalance && isAmountValid && isAccountDetailValid;

  const handleMethodSelect = (m: PaymentMethodOption) => {
    soundService.playTap();
    setSelectedMethod(m);
    setErrorMsg(null);
  };

  const handlePresetCoins = (pct: number) => {
    soundService.playTap();
    if (userCoins <= 0) return;
    const calculatedCoins = Math.floor(userCoins * pct);
    const clampedCoins = Math.min(userCoins, Math.max(minRequiredThreshold, calculatedCoins));
    const calculatedLocal = Math.round((clampedCoins / 1000) * 600);
    setAmountInputLocal(calculatedLocal.toString());
    setErrorMsg(null);
  };

  const handleStartScreening = async () => {
    if (!methodDetail.trim()) {
      setErrorMsg(`Please provide your ${selectedMethod.fieldLabel.toLowerCase()}.`);
      return;
    }

    const minRequiredCoins = Math.max(selectedMethod.minCoins, MIN_WITHDRAWAL_COINS);
    const minRequiredLocal = Math.round((minRequiredCoins / 1000) * 600);
    if (numericLocal < minRequiredLocal || coinsAmount < minRequiredCoins) {
      setErrorMsg(`Minimum withdrawal for ${selectedMethod.name} is ${minRequiredLocal.toLocaleString()} FCFA (${formatCoins(minRequiredCoins)} Honey Coins).`);
      return;
    }

    if (coinsAmount > userCoins) {
      setErrorMsg(`You only have ${formatCoins(userCoins)} Honey Coins (${maxLocalCash.toLocaleString()} FCFA) available.`);
      return;
    }

    setErrorMsg(null);
    setStep('fraud_check');
    setScreeningLogs(['Connecting to Fapshi Withdrawal Checkout Gateway...']);

    const screening = fraudDetectionService.screenPayoutRequest(coinsAmount, userCoins);
    const detailString = methodDetail.trim();
    const netXaf = Math.round((breakdown.netCoins / 1000) * 600);

    // If Cameroon mobile money payout, initiate Fapshi checkout and redirect immediately
    if (selectedMethod.id === 'mtn_momo' || selectedMethod.id === 'orange_money' || selectedMethod.id === 'mobilemoney') {
      try {
        setScreeningLogs((prev) => [
          ...prev,
          '✓ Creating secure withdrawal checkout session...',
        ]);

        const res = await fapshiService.initiateWithdrawalCheckout({
          amount: netXaf,
          userId: `usr_${Date.now()}`,
          email: detailString.includes('@') ? detailString : undefined,
          customMessage: `Bear Money Cashout: ${breakdown.netCoins.toLocaleString()} Coins (${netXaf.toLocaleString()} XAF)`,
          customExternalId: `bm_wth_${Date.now()}`,
        });

        if (res.success && res.link) {
          // Record withdrawal in user ledger & balance
          onSubmitPayout(
            selectedMethod.id,
            detailString,
            coinsAmount,
            screening.riskScore
          );

          // Store in session storage so returning from Fapshi checkout reconciles
          sessionStorage.setItem(
            'pending_fapshi_withdrawal',
            JSON.stringify({
              transId: res.transId,
              coins: coinsAmount,
              amountXaf: netXaf,
              timestamp: Date.now(),
            })
          );

          setScreeningLogs((prev) => [
            ...prev,
            '✓ Redirecting to Fapshi checkout gateway...',
          ]);

          // Redirect user directly to the Fapshi checkout!
          window.location.href = res.link;
          return;
        } else {
          console.warn('[Fapshi Withdrawal Checkout notice, fallback]', res.error);
        }
      } catch (e) {
        console.warn('[Fapshi Withdrawal error, fallback]', e);
      }
    }

    // Fallback for non-Fapshi or offline tests
    soundService.playSuccess();
    confetti({
      particleCount: 80,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#D9822B', '#E09F3E', '#2D4739', '#FAF7F2'],
    });

    onSubmitPayout(
      selectedMethod.id,
      detailString,
      coinsAmount,
      screening.riskScore
    );

    setStep('complete');
  };

  const getMethodIcon = (id: PaymentMethodType) => {
    switch (id) {
      case 'mtn_momo':
        return <Smartphone className="w-4 h-4 text-amber-500" />;
      case 'orange_money':
        return <Smartphone className="w-4 h-4 text-orange-500" />;
      case 'airtm':
        return <Wallet className="w-4 h-4 text-blue-600" />;
      case 'paypal':
        return <Wallet className="w-4 h-4 text-[#D9822B]" />;
      case 'crypto':
        return <Coins className="w-4 h-4 text-emerald-700" />;
      case 'giftcard':
        return <Gift className="w-4 h-4 text-[#C96E56]" />;
      case 'bank':
        return <Landmark className="w-4 h-4 text-[#2D4739]" />;
      case 'mobilemoney':
      default:
        return <Smartphone className="w-4 h-4 text-[#8A631E]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-xl w-full rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
              <Wallet className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display font-bold text-sm text-[#23382D]">
                Request Secure Cash Payout
              </h3>
              <p className="text-[11px] text-[#7A7167]">
                Available: {formatCoins(userCoins)} Honey Coins ({formatCoinsAsCash(userCoins)})
              </p>
            </div>
          </div>
          {step !== 'fraud_check' && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 bg-white space-y-5 overflow-y-auto max-h-[75vh]">
          {step === 'details' && (
            <div className="space-y-5">
              {/* Withdrawal Days Schedule Notice */}
              <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                isTodayWithdrawalDay
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-[#FAF0E1] border-[#E8CD96] text-[#7A4B13]'
              }`}>
                <Calendar className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">
                    {isTodayWithdrawalDay ? 'Today is Sunday: Official Cashout Day!' : 'Designated Cashout Day: Sunday'}
                  </span>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    {isTodayWithdrawalDay
                      ? 'Withdrawal processing is active today! Disbursements are sent directly to your Mobile Money / Fapshi wallet.'
                      : `Earnings take place Monday through Friday (Saturday accounting close). Withdrawals requested now will be processed on ${nextDateInfo.formatted}. Your Honey Coins remain safely locked.`}
                  </p>
                </div>
              </div>

              {/* Payment Method Selector Grid */}
              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-2">
                  1. Choose Payout Destination:
                </label>
                <div className={`grid gap-2 ${availableMethods.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'}`}>
                  {availableMethods.map((method) => {
                    const isSelected = selectedMethod.id === method.id;
                    const minReq = Math.max(method.minCoins, MIN_WITHDRAWAL_COINS);
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => handleMethodSelect(method)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#FAF0E1] border-[#D9822B] ring-2 ring-[#D9822B]/20 text-[#2C2825]'
                            : 'bg-[#FAF7F2] border-[#E8E1D5] hover:border-[#D5CBBF] text-[#4A4239]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          {getMethodIcon(method.id)}
                          <span className="text-[10px] font-medium text-[#7A7167]">
                            Min {formatCoinsAsCash(minReq)}
                          </span>
                        </div>
                        <div className="font-semibold text-xs text-[#23382D]">
                          {method.name}
                        </div>
                        <div className="text-[10px] text-[#7A7167] mt-0.5">
                          {method.processingTime}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Method info banner */}
                <div className="mt-2.5 p-3.5 rounded-xl bg-white border border-[#E8E1D5] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-[#23382D]">
                      {selectedMethod.name} Payout
                    </span>
                    <span className="text-[10px] text-[#8B6E32] bg-[#FAF0E1] px-2 py-0.5 rounded font-medium">
                      2% Fee Applied
                    </span>
                  </div>

                  <p className="text-[11px] text-[#6E665D] leading-relaxed">
                    {selectedMethod.description}
                  </p>

                  {selectedMethod.transferHighlight && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium leading-relaxed">
                      💡 <strong>Transfer flexibility:</strong> {selectedMethod.transferHighlight}
                    </div>
                  )}

                  {/* For Airtm only: Visit site link */}
                  {selectedMethod.id === 'airtm' && (
                    <div className="pt-2 border-t border-[#F2ECE1] flex items-center justify-between text-xs">
                      <span className="text-[#6E665D] text-[11px]">
                        Need an Airtm account?
                      </span>
                      <a
                        href="https://app.airtm.com/ivt/chrisan5y0oyisy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] hover:bg-[#23382D] text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                      >
                        <span>Visit Airtm Site</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#F4A261]" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Recipient Input */}
              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-1.5">
                  2. {selectedMethod.fieldLabel}:
                </label>
                <input
                  type="text"
                  value={methodDetail}
                  onChange={(e) => {
                    setMethodDetail(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder={selectedMethod.placeholder}
                  className="w-full px-3 py-2.5 text-xs border border-[#D5CBBF] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                />
              </div>

              {/* Amount to withdraw (Inserted in Local Currency: FCFA / XAF) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[#23382D]">
                    3. Enter Amount to Withdraw (Local Currency: FCFA):
                  </label>
                  <span className="text-[11px] text-[#7A7167]">
                    Min: 1,200 FCFA (2,000 HC) · Max: {maxLocalCash.toLocaleString()} FCFA
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="number"
                    step="100"
                    min={minRequiredLocalCash}
                    max={maxLocalCash}
                    value={amountInputLocal}
                    onChange={(e) => {
                      setAmountInputLocal(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="e.g. 3000"
                    className={`w-full pl-3 pr-20 py-2.5 text-sm font-bold font-mono border rounded-xl bg-white focus:outline-none focus:ring-2 ${
                      numericLocal < minRequiredLocalCash || coinsAmount > userCoins
                        ? 'border-amber-400 focus:ring-amber-400'
                        : 'border-[#D5CBBF] focus:ring-[#2D4739]'
                    }`}
                  />
                  <div className="absolute right-3 top-2.5 text-xs font-extrabold text-[#2D4739]">
                    FCFA
                  </div>
                </div>

                {/* Conversion reference under local currency input */}
                <div className="flex items-center justify-between text-[11px] text-[#7A7167] mt-1.5 px-0.5">
                  <span>Conversion: 600 FCFA = 1,000 Honey Coins ($1.00 USD)</span>
                  <span className="font-bold text-[#8A5016]">
                    ≈ {coinsAmount.toLocaleString()} Honey Coins
                  </span>
                </div>

                {/* Percentage preset buttons in FCFA */}
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[0.25, 0.5, 0.75, 1.0].map((pct, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={userCoins <= 0}
                      onClick={() => handlePresetCoins(pct)}
                      className="py-1 text-[11px] font-semibold rounded-lg bg-[#F4EFE7] hover:bg-[#EAE2D5] text-[#554E46] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {pct === 1.0 ? 'MAX' : `${pct * 100}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Official 3-Line Financial Breakdown in Local Currency (FCFA) */}
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-[#5C554E]">
                  <span>Gross Withdrawal:</span>
                  <span className="font-semibold text-[#2C2825]">
                    {numericLocal.toLocaleString()} FCFA ({formatCoins(breakdown.grossCoins)} Honey Coins)
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#5C554E]">
                  <span className="flex items-center gap-1">
                    <span>Bear Money Fee ({WITHDRAWAL_FEE_PERCENT}%):</span>
                    <span className="text-[10px] text-[#8C8379]">(Platform maintenance)</span>
                  </span>
                  <span className="font-semibold text-[#8B6E32]">
                    - {Math.round((breakdown.feeCoins / 1000) * 600).toLocaleString()} FCFA ({formatCoins(breakdown.feeCoins)} HC)
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[#EAE3D6] text-sm">
                  <div>
                    <span className="font-bold text-[#23382D] block">You Receive (Net Cashout):</span>
                    <span className="text-[11px] text-[#7A7167]">Redirects to Fapshi Checkout</span>
                  </div>
                  <div className="text-right">
                    <span className="font-display font-bold text-lg text-[#2D4739] block">
                      {Math.round((breakdown.netCoins / 1000) * 600).toLocaleString()} FCFA
                    </span>
                    <span className="text-[11px] text-[#7A7167] font-medium">
                      ({formatCoins(breakdown.netCoins)} HC / {formatCoinsAsCash(breakdown.netCoins)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Validation Warning when button is disabled */}
              {!canAuthorizeWithdrawal && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-bold block text-amber-950">Withdrawal Locked:</span>
                    <span>{validationErrorReason || 'Please complete all required fields.'}</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#C96E56] font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              {/* Submit CTA — Redirects user to Fapshi Checkout */}
              <button
                type="button"
                disabled={!canAuthorizeWithdrawal}
                onClick={handleStartScreening}
                className={`w-full py-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all ${
                  canAuthorizeWithdrawal
                    ? 'bg-[#2D4739] text-[#FAF7F2] hover:bg-[#23382D] cursor-pointer active:scale-98 shadow-xs'
                    : 'bg-[#E5DFD4] text-[#8C8379] cursor-not-allowed border border-[#D5CBBF]/40 shadow-none'
                }`}
              >
                <ShieldCheck className={`w-4 h-4 ${canAuthorizeWithdrawal ? 'text-emerald-400' : 'text-[#8C8379]'}`} />
                <span>
                  {canAuthorizeWithdrawal
                    ? (selectedMethod.id === 'mtn_momo' || selectedMethod.id === 'orange_money' || selectedMethod.id === 'mobilemoney')
                      ? `Proceed to Fapshi Checkout to Withdraw (${Math.round((breakdown.netCoins / 1000) * 600).toLocaleString()} FCFA)`
                      : `Authorize Withdrawal of ${Math.round((breakdown.netCoins / 1000) * 600).toLocaleString()} FCFA`
                    : !hasMinimumBalance
                    ? 'Withdrawal Disabled (Balance Under 1,200 FCFA / 2,000 Coins)'
                    : coinsAmount > userCoins
                    ? 'Withdrawal Disabled (Exceeds Available Balance)'
                    : numericLocal < minRequiredLocalCash
                    ? 'Withdrawal Disabled (Below 1,200 FCFA Minimum)'
                    : !cleanDetail
                    ? 'Withdrawal Disabled (Enter Account Details)'
                    : !isAccountDetailValid
                    ? 'Withdrawal Disabled (Invalid Account Identifier)'
                    : 'Withdrawal Button Disabled'}
                </span>
              </button>
            </div>
          )}

          {/* Step 2: Automated Fraud Screening In Progress */}
          {step === 'fraud_check' && (
            <div className="py-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-[#E8F0EA] text-[#2D4739] flex items-center justify-center mx-auto animate-pulse">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-display font-bold text-base text-[#23382D]">
                  Automated Security & Risk Screening
                </h4>
                <p className="text-xs text-[#7A7167] max-w-sm mx-auto mt-1">
                  Verifying account authenticity, bot prevention metrics, and network integrity.
                </p>
              </div>

              {/* Dynamic live screening log terminal */}
              <div className="bg-[#2C2825] text-left p-4 rounded-xl text-[11px] font-mono text-[#D8CFBF] space-y-1.5 max-w-md mx-auto shadow-inner">
                {screeningLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <span className="text-[#8B6E32]">{'>'}</span>
                    <span className={log.startsWith('✓') ? 'text-emerald-400 font-semibold' : ''}>
                      {log}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Complete State */}
          {step === 'complete' && (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl">
                ✓
              </div>
              <div>
                <h4 className="font-display font-bold text-lg text-[#23382D]">
                  Withdrawal Successfully Created!
                </h4>
                <p className="text-xs text-[#7A7167] max-w-sm mx-auto mt-1 leading-relaxed">
                  Your withdrawal of <strong>{formatCoinsAsCash(breakdown.netCoins)}</strong> has been recorded in the ledger and locked.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] text-xs text-[#524B43] max-w-md mx-auto space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-[#7A7167]">Gross Withdrawal:</span>
                  <span className="font-semibold">{formatCoins(breakdown.grossCoins)} Honey Coins ({formatCoinsAsCash(breakdown.grossCoins)})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7167]">Bear Money Fee (2%):</span>
                  <span className="font-semibold">{formatCoins(breakdown.feeCoins)} Honey Coins ({formatCoinsAsCash(breakdown.feeCoins)})</span>
                </div>
                <div className="flex justify-between font-bold text-[#23382D] pt-1 border-t border-[#EAE3D6]">
                  <span>Net Payout:</span>
                  <span className="text-emerald-700">{formatCoinsAsCash(breakdown.netCoins)} ({formatCoins(breakdown.netCoins)} coins)</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#EAE3D6]">
                  <span className="text-[#7A7167]">Processing Day:</span>
                  <span className="font-semibold text-[#8B6E32]">
                    {isTodayWithdrawalDay ? 'Today (Active Batch)' : nextDateInfo.formatted}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-semibold hover:bg-[#23382D] transition-colors cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

