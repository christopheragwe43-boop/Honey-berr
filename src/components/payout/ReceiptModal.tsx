import React from 'react';
import { PayoutTransaction } from '../../types';
import { formatCoins, formatCoinsAsCash } from '../../services/storageService';
import { X, CheckCircle2, ShieldCheck, Printer, Clock, FileText } from 'lucide-react';

interface ReceiptModalProps {
  transaction: PayoutTransaction;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ transaction, onClose }) => {
  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'mtn_momo': return 'MTN Mobile Money (Cameroon)';
      case 'orange_money': return 'Orange Mobile Money (Cameroon)';
      case 'airtm': return 'Airtm (Global Account)';
      default: return method.toUpperCase();
    }
  };

  const formattedDate = new Date(transaction.timestamp).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-md w-full rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <span className="font-display font-bold text-sm text-[#23382D]">
              Official Payout Receipt
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 space-y-5 bg-white font-sans text-xs">
          {/* Brand header */}
          <div className="text-center pb-3 border-b border-dashed border-[#DFD8CC]">
            <div className="text-2xl mb-1">🐻</div>
            <div className="font-display font-bold text-base text-[#23382D]">
              Bear Money Disbursal
            </div>
            <div className="text-[11px] text-[#7A7167]">
              Automated Micro-Earnings Settlement
            </div>
            <div className="font-mono text-[10px] text-[#8C8379] mt-1">
              Ref: {transaction.id}
            </div>
          </div>

          {/* Amount Paid Box */}
          <div className="text-center py-2.5 bg-[#FAF7F2] rounded-xl border border-[#EAE3D6] space-y-0.5">
            <span className="text-[11px] text-[#7A7167]">Net Payout Amount Disbursed</span>
            <div className="font-display font-bold text-2xl text-[#23382D]">
              {formatCoinsAsCash(transaction.netCoins ?? (transaction.coinsAmount - Math.ceil(transaction.coinsAmount * 0.02)))}
            </div>
            <div className="text-[11px] text-[#D9822B] font-medium">
              {formatCoins(transaction.netCoins ?? (transaction.coinsAmount - Math.ceil(transaction.coinsAmount * 0.02)))} Honey Coins credited
            </div>
          </div>

          {/* Detail Line Items */}
          <div className="space-y-2.5 pt-1 text-[#4A4239]">
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Payout Method:</span>
              <span className="font-semibold text-[#23382D]">{getMethodLabel(transaction.method)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Destination Account:</span>
              <span className="font-mono font-medium max-w-[200px] truncate text-right">
                {transaction.methodDetail}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Initiated At:</span>
              <span>{formattedDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Gross Withdrawal:</span>
              <span className="font-medium text-[#2C2825]">
                {formatCoins(transaction.grossCoins ?? transaction.coinsAmount)} Honey Coins ({formatCoinsAsCash(transaction.grossCoins ?? transaction.coinsAmount)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Bear Money Fee (2%):</span>
              <span className="text-[#8B6E32] font-medium">
                - {formatCoins(transaction.feeCoins ?? Math.ceil(transaction.coinsAmount * 0.02))} Honey Coins ({formatCoinsAsCash(transaction.feeCoins ?? Math.ceil(transaction.coinsAmount * 0.02))})
              </span>
            </div>
            <div className="flex justify-between font-bold text-[#23382D] pt-1 border-t border-[#F2ECE1]">
              <span>Net Recipient Payout:</span>
              <span className="text-emerald-700">
                {formatCoinsAsCash(transaction.netCoins ?? (transaction.coinsAmount - Math.ceil(transaction.coinsAmount * 0.02)))} ({formatCoins(transaction.netCoins ?? (transaction.coinsAmount - Math.ceil(transaction.coinsAmount * 0.02)))} coins)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Fraud Screening Score:</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Risk {transaction.fraudRiskScore}/100 (Clean)</span>
              </span>
            </div>
            {transaction.txHash && (
              <div className="flex justify-between pt-1">
                <span className="text-[#7A7167]">Network / Batch Hash:</span>
                <span className="font-mono text-[10px] text-[#6A6258] max-w-[180px] truncate">
                  {transaction.txHash}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#F2ECE1]">
              <span className="text-[#7A7167]">Disbursal Status:</span>
              <span className="font-semibold text-emerald-700 uppercase tracking-wider text-[11px]">
                {transaction.status === 'completed' ? '✓ Completed' : 'In Screening'}
              </span>
            </div>
          </div>

          {/* Note */}
          <div className="p-3 rounded-xl bg-[#F7F3EB] border border-[#E8E1D5] text-[11px] text-[#6A635B] leading-relaxed">
            {transaction.note || 'Disbursed via automated payout gateway with zero recipient deductions.'}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF7F2] border-t border-[#EAE3D6] flex items-center justify-between">
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-semibold text-[#5A534B] hover:text-[#23382D] hover:bg-[#EFE9DF] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Receipt</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#2D4739] text-[#FAF7F2] text-xs font-semibold rounded-xl hover:bg-[#23382D] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
