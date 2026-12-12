import React, { useState } from 'react';
import { PayoutTransaction } from '../../types';
import { formatCoins, formatCoinsAsCash, storageService } from '../../services/storageService';
import { runAllRewardEngineTests, TestResult } from '../../tests/rewardEngine.test';
import { soundService } from '../../services/soundService';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Clock,
  Play,
  Check,
  Ban,
  FileSpreadsheet,
  TestTube
} from 'lucide-react';

interface AdminWithdrawalQueueModalProps {
  payouts: PayoutTransaction[];
  onClose: () => void;
  onUpdate: () => void;
}

export const AdminWithdrawalQueueModal: React.FC<AdminWithdrawalQueueModalProps> = ({
  payouts,
  onClose,
  onUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<'queue' | 'tests'>('queue');
  const [testResults, setTestResults] = useState<{
    total: number;
    passed: number;
    failed: number;
    results: TestResult[];
  } | null>(null);
  const [selectedTxnForFailure, setSelectedTxnForFailure] = useState<string | null>(null);
  const [failureReason, setFailureReason] = useState('Payment provider returned error');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const handleMarkProcessing = (txnId: string) => {
    soundService.playTap();
    const txn = payouts.find((p) => p.id === txnId);
    if (!txn) return;
    txn.withdrawalState = 'PROCESSING';
    txn.status = 'processing';
    txn.processedAt = Date.now();
    txn.note = 'Processing in batch with payment provider';
    onUpdate();
    setActionNotice(`Marked ${txnId} as PROCESSING`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleMarkPaid = (txnId: string) => {
    soundService.playSuccess();
    storageService.processWithdrawal(txnId);
    onUpdate();
    setActionNotice(`Marked ${txnId} as PAID & Settled`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleConfirmFailedRefund = (txnId: string) => {
    soundService.playWarning();
    const res = storageService.refundFailedWithdrawal(txnId, failureReason);
    if (res.success) {
      onUpdate();
      setSelectedTxnForFailure(null);
      setActionNotice(`Withdrawal ${txnId} marked FAILED. ${res.refundedCoins.toLocaleString()} Honey Coins refunded to user.`);
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handleRunTests = () => {
    soundService.playTap();
    const res = runAllRewardEngineTests();
    setTestResults(res);
    if (res.failed === 0) {
      soundService.playSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-[#FAF7F2] max-w-5xl w-full h-[90vh] max-h-[800px] rounded-2xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#2D4739] text-[#FAF7F2]">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-base text-[#23382D]">
                  Admin Accounting & Withdrawal Queue
                </h2>
                <span className="text-[10px] font-bold bg-[#E8F0EA] text-[#2D4739] px-2 py-0.5 rounded-full uppercase">
                  Section 17 System
                </span>
              </div>
              <p className="text-[11px] text-[#7A7167]">
                Deterministic financial ledger management, 2% Bear Money fee tracking, and state controls.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 bg-[#EFE9DF] rounded-xl border border-[#E3DCD0] text-xs font-semibold">
              <button
                onClick={() => setActiveTab('queue')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'queue' ? 'bg-white text-[#23382D] shadow-xs' : 'text-[#6D655C]'
                }`}
              >
                Queue ({payouts.length})
              </button>
              <button
                onClick={() => {
                  setActiveTab('tests');
                  if (!testResults) handleRunTests();
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  activeTab === 'tests' ? 'bg-white text-[#23382D] shadow-xs' : 'text-[#6D655C]'
                }`}
              >
                <TestTube className="w-3.5 h-3.5" />
                <span>Section 24 Tests</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Notice Toast */}
        {actionNotice && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-4">
          {activeTab === 'queue' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#7A7167]">
                <span>
                  Showing all withdrawal requests with 2% fee accounting breakdown (Section 17).
                </span>
                <span>Designated Settlement Days: Wednesday & Saturday</span>
              </div>

              {/* Table Container */}
              <div className="border border-[#E8E1D5] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF7F2] text-[#4A4239] border-b border-[#E8E1D5] font-semibold text-[11px] whitespace-nowrap">
                      <th className="py-2.5 px-3">User</th>
                      <th className="py-2.5 px-3">Gross Coins</th>
                      <th className="py-2.5 px-3">Gross Cash</th>
                      <th className="py-2.5 px-3 text-[#8B6E32]">Fee Coins (2%)</th>
                      <th className="py-2.5 px-3 text-[#8B6E32]">Fee Cash</th>
                      <th className="py-2.5 px-3 text-emerald-800">Net Coins</th>
                      <th className="py-2.5 px-3 text-emerald-800">Net Cash</th>
                      <th className="py-2.5 px-3">Method</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Requested At</th>
                      <th className="py-2.5 px-3">Transaction ID</th>
                      <th className="py-2.5 px-3 text-right">Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE1] text-[#2C2825]">
                    {payouts.map((txn) => {
                      const grossCoins = txn.grossCoins ?? txn.coinsAmount;
                      const feeCoins = txn.feeCoins ?? Math.ceil(grossCoins * 0.02);
                      const netCoins = txn.netCoins ?? (grossCoins - feeCoins);
                      const grossUsd = txn.grossUsd ?? (grossCoins / 1000);
                      const feeUsd = txn.feeUsd ?? (feeCoins / 1000);
                      const netUsd = txn.netUsd ?? (netCoins / 1000);

                      const isPaid = txn.withdrawalState === 'PAID' || txn.status === 'completed';
                      const isFailed = txn.withdrawalState === 'REFUNDED' || txn.status === 'failed';
                      const isProcessing = txn.withdrawalState === 'PROCESSING' || txn.status === 'processing';
                      const isPending = !isPaid && !isFailed && !isProcessing;

                      return (
                        <tr key={txn.id} className="hover:bg-[#FAF7F2] transition-colors whitespace-nowrap">
                          <td className="py-3 px-3 font-semibold text-[#23382D]">
                            {txn.userName || 'User'}
                          </td>
                          <td className="py-3 px-3 font-mono font-medium">
                            {formatCoins(grossCoins)}
                          </td>
                          <td className="py-3 px-3 font-medium">
                            {formatCoinsAsCash(grossCoins)}
                          </td>
                          <td className="py-3 px-3 font-mono text-[#8B6E32]">
                            {formatCoins(feeCoins)}
                          </td>
                          <td className="py-3 px-3 text-[#8B6E32]">
                            {formatCoinsAsCash(feeCoins)}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                            {formatCoins(netCoins)}
                          </td>
                          <td className="py-3 px-3 font-bold text-emerald-700">
                            {formatCoinsAsCash(netCoins)}
                          </td>
                          <td className="py-3 px-3 text-[11px] font-semibold text-[#5A534B]">
                            {txn.method === 'mtn_momo'
                              ? 'MTN MoMo'
                              : txn.method === 'orange_money'
                              ? 'Orange Money'
                              : txn.method === 'airtm'
                              ? 'Airtm'
                              : txn.method.toUpperCase()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                isPaid
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isFailed
                                  ? 'bg-rose-100 text-rose-800'
                                  : isProcessing
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {txn.withdrawalState || txn.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-[#7A7167]">
                            {new Date(txn.timestamp).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-3 font-mono text-[10px] text-[#7A7167]">
                            {txn.id}
                          </td>
                          <td className="py-3 px-3 text-right space-x-1.5">
                            {!isPaid && !isFailed && (
                              <>
                                {isPending && (
                                  <button
                                    onClick={() => handleMarkProcessing(txn.id)}
                                    className="px-2 py-1 text-[10px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded border border-blue-200 cursor-pointer"
                                    title="Mark state as PROCESSING"
                                  >
                                    Processing
                                  </button>
                                )}
                                <button
                                  onClick={() => handleMarkPaid(txn.id)}
                                  className="px-2 py-1 text-[10px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded cursor-pointer"
                                  title="Mark state as PAID"
                                >
                                  Mark Paid
                                </button>
                                <button
                                  onClick={() => setSelectedTxnForFailure(txn.id)}
                                  className="px-2 py-1 text-[10px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 rounded border border-rose-200 cursor-pointer"
                                  title="Mark FAILED and trigger WITHDRAWAL_REFUND"
                                >
                                  Fail & Refund
                                </button>
                              </>
                            )}
                            {isPaid && (
                              <span className="text-[10px] text-emerald-700 font-semibold">
                                ✓ Settled
                              </span>
                            )}
                            {isFailed && (
                              <span className="text-[10px] text-rose-700 font-semibold">
                                ↺ Refunded to User
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Failure Confirmation Dialog */}
              {selectedTxnForFailure && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Confirm Failed Withdrawal & Automatic Refund (Section 14 & 17)</span>
                  </div>
                  <p className="text-xs text-rose-800">
                    Marking this withdrawal failed will immediately return the held Honey Coins to the user's available balance via a <strong>WITHDRAWAL_REFUND</strong> ledger transaction.
                  </p>
                  <div>
                    <label className="text-[11px] font-semibold text-rose-900 block mb-1">
                      Failure Reason:
                    </label>
                    <input
                      type="text"
                      value={failureReason}
                      onChange={(e) => setFailureReason(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-rose-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setSelectedTxnForFailure(null)}
                      className="px-3 py-1 text-xs text-rose-800 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleConfirmFailedRefund(selectedTxnForFailure)}
                      className="px-3 py-1 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded-lg cursor-pointer"
                    >
                      Confirm Failure & Refund Coins
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 24 Tests View */}
          {activeTab === 'tests' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#23382D]">
                    Section 24 Deterministic Engine Test Results
                  </h3>
                  <p className="text-xs text-[#7A7167]">
                    Runs all mandatory anchor evaluations, interpolation points, edge validations, and 2% fee calculations.
                  </p>
                </div>
                <button
                  onClick={handleRunTests}
                  className="px-3.5 py-1.5 bg-[#2D4739] text-[#FAF7F2] text-xs font-semibold rounded-xl hover:bg-[#23382D] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-run Tests</span>
                </button>
              </div>

              {testResults && (
                <div className="space-y-3">
                  <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E1D5] flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#2C2825]">
                      Total Tests: {testResults.total}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      Passed: {testResults.passed}
                    </span>
                    <span className="font-semibold text-rose-700">
                      Failed: {testResults.failed}
                    </span>
                  </div>

                  <div className="divide-y divide-[#F2ECE1] border border-[#E8E1D5] rounded-xl overflow-hidden max-h-96 overflow-y-auto">
                    {testResults.results.map((r, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 px-3 flex items-center justify-between text-xs hover:bg-[#FAF7F2]"
                      >
                        <div className="flex items-center gap-2">
                          {r.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span className="font-medium text-[#2C2825]">{r.name}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#7A7167]">
                          {r.passed ? '✓ PASSED' : `FAIL: ${r.error}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
