import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { PayoutTransaction } from '../../types';
import { formatCoins } from '../../services/storageService';
import {
  CreditCard,
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Clock,
  X,
  FileCheck,
  Send
} from 'lucide-react';

interface AdminWithdrawalsViewProps {
  initialFilter?: string;
}

export const AdminWithdrawalsView: React.FC<AdminWithdrawalsViewProps> = ({ initialFilter }) => {
  const [withdrawals, setWithdrawals] = useState<PayoutTransaction[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialFilter || 'all');
  const [notification, setNotification] = useState<string | null>(null);

  // Modal states for action confirmations
  const [activeTxn, setActiveTxn] = useState<PayoutTransaction | null>(null);
  const [modalType, setModalType] = useState<'FAIL' | 'REFUND' | null>(null);
  const [reasonInput, setReasonInput] = useState('');

  const loadWithdrawals = () => {
    try {
      let list = adminService.getWithdrawals();
      if (statusFilter === 'pending') {
        list = list.filter((w) => w.status === 'pending' || w.withdrawalState === 'WITHDRAWAL_REQUESTED');
      } else if (statusFilter === 'failed') {
        list = list.filter((w) => w.status === 'failed' || w.withdrawalState === 'FAILED');
      } else if (statusFilter === 'completed') {
        list = list.filter((w) => w.status === 'completed' || w.withdrawalState === 'PAID');
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        list = list.filter(
          (w) =>
            w.id.toLowerCase().includes(q) ||
            w.methodDetail.toLowerCase().includes(q) ||
            (w.userName && w.userName.toLowerCase().includes(q))
        );
      }
      setWithdrawals(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadWithdrawals();
  }, [search, statusFilter]);

  const handleProcessPayout = (txn: PayoutTransaction) => {
    if (!confirm(`Confirm disbursement of $${txn.netUsd.toFixed(2)} (${txn.netCoins} Coins) to ${txn.methodDetail}?`)) {
      return;
    }
    try {
      adminService.processWithdrawal(txn.id, 'admin');
      setNotification(`Withdrawal ${txn.id} marked PAID and disbursement logged.`);
      loadWithdrawals();
    } catch (e: any) {
      alert(e.message || 'Processing failed');
    }
  };

  const handleOpenFailModal = (txn: PayoutTransaction) => {
    setActiveTxn(txn);
    setModalType('FAIL');
    setReasonInput('');
  };

  const handleOpenRefundModal = (txn: PayoutTransaction) => {
    setActiveTxn(txn);
    setModalType('REFUND');
    setReasonInput('');
  };

  const handleConfirmFail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTxn || !reasonInput.trim()) return;
    try {
      adminService.failWithdrawal(activeTxn.id, reasonInput.trim(), 'admin');
      setNotification(`Withdrawal ${activeTxn.id} marked as FAILED.`);
      setModalType(null);
      loadWithdrawals();
    } catch (e: any) {
      alert(e.message || 'Action failed');
    }
  };

  const handleConfirmRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTxn || !reasonInput.trim()) return;
    try {
      adminService.refundWithdrawal(activeTxn.id, reasonInput.trim(), 'admin');
      setNotification(`Withdrawal ${activeTxn.id} REFUNDED. Restored ${activeTxn.grossCoins} Coins to user.`);
      setModalType(null);
      loadWithdrawals();
    } catch (e: any) {
      alert(e.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header and Filter Controls */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Withdrawals Processing Queue</h2>
            <p className="text-xs text-[#7A7167]">
              Bi-weekly disbursement pipeline (Wednesday & Saturday). Review payment accounts, execute disbursements, or refund failed transactions.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8C8379] px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8DFD2] self-start sm:self-auto">
            {withdrawals.length} Records
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search user, destination, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Withdrawals</option>
            <option value="pending">Pending Queue (Requested)</option>
            <option value="completed">Paid / Completed</option>
            <option value="failed">Failed / Flagged</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Recipient & Method</th>
                <th className="py-3.5 px-3">Gross Coins</th>
                <th className="py-3.5 px-3">2% Fee</th>
                <th className="py-3.5 px-3">Net USD</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3">Date</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#8C8379]">
                    No withdrawals match the selected queue.
                  </td>
                </tr>
              ) : (
                withdrawals.map((w) => {
                  const isPending =
                    w.status === 'pending' || w.withdrawalState === 'WITHDRAWAL_REQUESTED';
                  const isRefundable =
                    w.status === 'failed' || w.withdrawalState === 'FAILED';

                  return (
                    <tr key={w.id} className="hover:bg-[#FFFDF9] transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div>
                          <div className="font-bold text-[#23382D] text-xs flex items-center gap-1.5">
                            <span className="uppercase text-[10px] px-1 py-0.2 rounded bg-[#FAF0E1] text-[#D9822B]">
                              {w.method}
                            </span>
                            <span>{w.methodDetail}</span>
                          </div>
                          <div className="text-[11px] text-[#7A7167]">ID: {w.id}</div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-semibold text-[#23382D]">
                        {formatCoins(w.grossCoins || w.coinsAmount)}
                      </td>

                      <td className="py-3.5 px-3 text-[#8C8379]">
                        ${(w.feeUsd || 0).toFixed(2)} ({w.feeCoins || 0}c)
                      </td>

                      <td className="py-3.5 px-3 font-display font-bold text-sm text-[#23382D]">
                        ${(w.netUsd || w.cashAmount || 0).toFixed(2)}
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            w.withdrawalState === 'PAID' || w.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : w.withdrawalState === 'FAILED'
                              ? 'bg-red-100 text-red-800'
                              : w.withdrawalState === 'REFUNDED'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {w.withdrawalState || w.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-[#8C8379]">
                        {new Date(w.requestedAt || w.timestamp).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 sm:px-6 text-right space-x-1">
                        {isPending && (
                          <>
                            <button
                              onClick={() => handleProcessPayout(w)}
                              className="px-2.5 py-1 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer shadow-2xs"
                            >
                              Process Paid
                            </button>
                            <button
                              onClick={() => handleOpenFailModal(w)}
                              className="px-2.5 py-1 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Fail
                            </button>
                          </>
                        )}

                        {isRefundable && (
                          <button
                            onClick={() => handleOpenRefundModal(w)}
                            className="px-2.5 py-1 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-bold hover:bg-[#23382D] transition-colors cursor-pointer shadow-2xs flex items-center gap-1 inline-flex"
                          >
                            <RotateCcw className="w-3 h-3 text-[#F4A261]" />
                            <span>Refund Coins</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAIL OR REFUND MODAL */}
      {modalType && activeTxn && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-[#E2D9CC] space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#23382D]">
                {modalType === 'FAIL' ? 'Mark Withdrawal as Failed' : 'Refund Honey Coins to User'}
              </h3>
              <button onClick={() => setModalType(null)} className="p-1 rounded text-[#8C8379]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#70675D]">
              Transaction: <strong>{activeTxn.id}</strong> ({activeTxn.methodDetail} · {activeTxn.grossCoins} Coins).
            </p>

            <form onSubmit={modalType === 'FAIL' ? handleConfirmFail : handleConfirmRefund} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-1">
                  Mandatory Justification Reason
                </label>
                <textarea
                  placeholder="e.g. Invalid MoMo account number, recipient network rejected transfer, user requested reversal..."
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] h-20"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#7A7167]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-bold rounded-xl text-white shadow-xs cursor-pointer ${
                    modalType === 'FAIL' ? 'bg-red-700 hover:bg-red-800' : 'bg-[#2D4739] hover:bg-[#23382D]'
                  }`}
                >
                  Confirm Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
