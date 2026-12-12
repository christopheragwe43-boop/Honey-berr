import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { AdminAuditLogEntry } from '../../types/admin';
import { ShieldAlert, Search, Filter, ShieldCheck, Lock } from 'lucide-react';

export const AdminAuditLogView: React.FC = () => {
  const [logs, setLogs] = useState<AdminAuditLogEntry[]>([]);
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState('all');

  const loadLogs = () => {
    try {
      const list = adminService.getAuditLogs({
        targetType: targetFilter !== 'all' ? targetFilter : undefined,
        search: search.trim() || undefined,
      });
      setLogs(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [search, targetFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Immutable Administrative Audit Log</h2>
            <p className="text-xs text-[#7A7167]">
              Non-editable historical ledger tracking all financial balance adjustments, campaign decisions, user suspensions, and setting changes.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            <Lock className="w-3.5 h-3.5" />
            <span>Tamper-Resistant</span>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search action, admin email, target ID, reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <select
            value={targetFilter}
            onChange={(e) => setTargetFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Target Entities</option>
            <option value="USER">User Accounts (Suspensions & Balances)</option>
            <option value="CAMPAIGN">Campaign Reviews & Proposals</option>
            <option value="WITHDRAWAL">Withdrawal Disbursements & Refunds</option>
            <option value="SETTINGS">Platform Settings & Config</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Action & Admin</th>
                <th className="py-3.5 px-3">Target</th>
                <th className="py-3.5 px-3">Previous State</th>
                <th className="py-3.5 px-3">New State</th>
                <th className="py-3.5 px-3">Reason / Justification</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#8C8379]">
                    No audit records found matching query.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FFFDF9] transition-colors">
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="font-bold text-[#23382D] text-xs flex items-center gap-1.5">
                        <span className="p-1 rounded bg-[#FAF0E1] text-[#D9822B]">
                          <ShieldAlert className="w-3 h-3" />
                        </span>
                        <span>{log.action}</span>
                      </div>
                      <div className="text-[11px] text-[#7A7167]">
                        Admin: {log.adminEmail}
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#554E46]">{log.targetType}</div>
                      <div className="text-[11px] text-[#8C8379] font-mono">{log.targetId}</div>
                    </td>

                    <td className="py-3.5 px-3 text-[#7A7167] truncate max-w-[140px]">
                      {log.previousValue || '—'}
                    </td>

                    <td className="py-3.5 px-3 font-semibold text-[#23382D] truncate max-w-[140px]">
                      {log.newValue || '—'}
                    </td>

                    <td className="py-3.5 px-3 text-[#554E46] italic">
                      "{log.reason || 'Administrative action executed.'}"
                    </td>

                    <td className="py-3.5 px-4 sm:px-6 text-right text-[#8C8379]">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
