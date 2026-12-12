import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { ReportSummaryItem } from '../../types/admin';
import { BarChart3, Calendar, TrendingUp } from 'lucide-react';

export const AdminReportsView: React.FC = () => {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [reports, setReports] = useState<ReportSummaryItem[]>([]);

  useEffect(() => {
    try {
      const data = adminService.getReports(period);
      setReports(data);
    } catch (e) {
      console.error(e);
    }
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Operational Reports</h2>
            <p className="text-xs text-[#7A7167]">
              Aggregated backend metrics covering task volume, coin issuance, campaign inflows, and net earnings.
            </p>
          </div>

          {/* Period Toggle */}
          <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-2xl border border-[#E0D7C9]">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                  period === p
                    ? 'bg-[#2D4739] text-[#FAF7F2] shadow-2xs'
                    : 'text-[#6C635B] hover:text-[#23382D]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Reporting Period</th>
                <th className="py-3.5 px-3">New Users</th>
                <th className="py-3.5 px-3">Tasks Completed</th>
                <th className="py-3.5 px-3 text-right">Coins Issued</th>
                <th className="py-3.5 px-3 text-right">Withdrawals Volume</th>
                <th className="py-3.5 px-3 text-right">Campaign Revenue</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Net Operating Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {reports.map((row) => (
                <tr key={row.period} className="hover:bg-[#FFFDF9] transition-colors">
                  <td className="py-3.5 px-4 sm:px-6 font-bold text-[#23382D]">
                    {row.period}
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-[#554E46]">
                    +{row.newUsersCount}
                  </td>
                  <td className="py-3.5 px-3 text-[#554E46]">
                    {row.tasksCompletedCount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3 text-right font-display font-bold text-[#D9822B]">
                    {row.honeyCoinsIssued.toLocaleString()} c
                  </td>
                  <td className="py-3.5 px-3 text-right text-[#554E46]">
                    ${row.withdrawalsVolumeUsd.toFixed(2)} USD
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-[#23382D]">
                    ${row.campaignRevenueUsd.toFixed(2)} USD
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-display font-bold text-emerald-800">
                    +${row.netMarginUsd.toFixed(2)} USD
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
