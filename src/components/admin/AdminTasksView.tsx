import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { Task } from '../../types';
import { calculateHoneyCoins } from '../../services/rewardEngine';
import { formatCoins } from '../../services/storageService';
import { CheckSquare, Search, Sparkles, ExternalLink, ShieldCheck, Zap } from 'lucide-react';

export const AdminTasksView: React.FC = () => {
  const [tasks, setTasks] = useState<(Task & { calculatedCoins: number })[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  useEffect(() => {
    try {
      const list = adminService.getTasks();
      setTasks(list);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const filtered = tasks.filter((t) => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.company.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Task Inventory & Economics</h2>
            <p className="text-xs text-[#7A7167]">
              Authoritative MicroWorkers USD payout rates converted to Honey Coins through centralized reward formulas.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8C8379] px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8DFD2] self-start sm:self-auto">
            {filtered.length} Tasks
          </span>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search task title, sponsor, ID..."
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
            <option value="all">All Task Categories</option>
            <option value="ad">Video Ads</option>
            <option value="website">Website Testing & Visits</option>
            <option value="micro_task">Micro Tasks & Verification</option>
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Task</th>
                <th className="py-3.5 px-3">Type</th>
                <th className="py-3.5 px-3">Source</th>
                <th className="py-3.5 px-3 text-right">Authoritative Payout (USD)</th>
                <th className="py-3.5 px-3 text-right">Calculated Honey Coins</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-[#FFFDF9] transition-colors">
                  <td className="py-3.5 px-4 sm:px-6">
                    <div>
                      <div className="font-bold text-[#23382D] text-xs">{t.title}</div>
                      <div className="text-[11px] text-[#7A7167]">
                        {t.company} · ID: {t.id}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <span className="capitalize px-2 py-0.5 rounded-full bg-[#FAF7F2] font-semibold text-[#554E46]">
                      {t.type.replace('_', ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-[#554E46] font-medium">
                    {t.source || 'microworkers'}
                  </td>

                  <td className="py-3.5 px-3 text-right font-bold text-[#23382D]">
                    ${t.taskPayoutUsd ? t.taskPayoutUsd.toFixed(3) : '0.100'} USD
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    <span className="font-display font-bold text-[#D9822B] text-sm">
                      {formatCoins(t.calculatedCoins)}
                    </span>
                    <span className="text-[10px] text-[#8C8379] ml-1">Coins</span>
                  </td>

                  <td className="py-3.5 px-4 sm:px-6 text-right">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Active In Feed
                    </span>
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
