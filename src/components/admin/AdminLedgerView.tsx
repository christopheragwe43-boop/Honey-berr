import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { ActivityLedgerItem } from '../../types';
import { formatCoins } from '../../services/storageService';
import { BookOpen, Search, Filter, ShieldCheck, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export const AdminLedgerView: React.FC = () => {
  const [ledger, setLedger] = useState<ActivityLedgerItem[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const loadLedger = () => {
    try {
      const list = adminService.getLedger({
        type: typeFilter,
        search: search.trim() || undefined,
      });
      setLedger(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [search, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Honey Coin Accounting Ledger</h2>
            <p className="text-xs text-[#7A7167]">
              Immutable, append-oriented financial record of all minted, reserved, paid, and administratively adjusted Honey Coins.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8C8379] px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8DFD2] self-start sm:self-auto">
            {ledger.length} Ledger Entries
          </span>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search title, reference ID, ledger ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Transaction Types</option>
            <option value="TASK_REWARD">TASK_REWARD (Task Earnings)</option>
            <option value="WITHDRAWAL_HOLD">WITHDRAWAL_HOLD (Pending Hold)</option>
            <option value="WITHDRAWAL_FEE">WITHDRAWAL_FEE (2% Platform Fee)</option>
            <option value="WITHDRAWAL_PAYMENT">WITHDRAWAL_PAYMENT (Disbursements)</option>
            <option value="WITHDRAWAL_REFUND">WITHDRAWAL_REFUND (Reversed Coins)</option>
            <option value="ADMIN_ADJUSTMENT">ADMIN_ADJUSTMENT (Manual Adjustments)</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Ledger Entry</th>
                <th className="py-3.5 px-3">Type</th>
                <th className="py-3.5 px-3 text-right">Coins Delta</th>
                <th className="py-3.5 px-3">Reference</th>
                <th className="py-3.5 px-3">Rule Version</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#8C8379]">
                    No ledger transactions match query.
                  </td>
                </tr>
              ) : (
                ledger.map((item) => {
                  const isPositive = item.coinsDelta > 0;
                  return (
                    <tr key={item.id} className="hover:bg-[#FFFDF9] transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-bold text-[#23382D] text-xs">{item.title}</div>
                        <div className="text-[11px] text-[#7A7167]">ID: {item.id}</div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.type === 'ADMIN_ADJUSTMENT'
                            ? 'bg-purple-100 text-purple-800'
                            : item.type === 'WITHDRAWAL_REFUND'
                            ? 'bg-blue-100 text-blue-800'
                            : item.type === 'WITHDRAWAL_PAYMENT'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.type}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right font-display font-bold text-sm">
                        <span className={isPositive ? 'text-emerald-700' : 'text-red-700'}>
                          {isPositive ? `+${formatCoins(item.coinsDelta)}` : formatCoins(item.coinsDelta)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-[#554E46] font-mono text-[11px]">
                        {item.referenceId || 'N/A'}
                      </td>

                      <td className="py-3.5 px-3 text-[#7A7167]">
                        {item.rewardRuleVersion || 'v1.4'}
                      </td>

                      <td className="py-3.5 px-4 sm:px-6 text-right text-[#8C8379]">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
