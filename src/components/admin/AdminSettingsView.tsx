import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { AdminSettings } from '../../types/admin';
import { Settings, ShieldCheck, CheckCircle2, AlertTriangle, Save, RefreshCw } from 'lucide-react';

export const AdminSettingsView: React.FC = () => {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [minWithdrawal, setMinWithdrawal] = useState<number>(2000);
  const [withdrawalFee, setWithdrawalFee] = useState<number>(2);
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(false);
  const [reason, setReason] = useState<string>('');
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    try {
      const s = adminService.getSettings();
      setSettings(s);
      setMinWithdrawal(s.minWithdrawalCoins);
      setWithdrawalFee(s.withdrawalFeePercent);
      setMaintenanceMode(s.maintenanceMode);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      alert('A justification reason is mandatory to modify platform parameters.');
      return;
    }
    try {
      const updated = adminService.updateSettings(
        {
          minWithdrawalCoins: Number(minWithdrawal),
          withdrawalFeePercent: Number(withdrawalFee),
          maintenanceMode,
        },
        reason.trim(),
        'admin'
      );
      setSettings(updated);
      setNotification('Platform settings successfully saved and written to immutable audit log.');
      setReason('');
    } catch (err: any) {
      alert(err.message || 'Save failed');
    }
  };

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {notification && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{notification}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
            <Settings className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">System Configurations & Policy Rules</h2>
            <p className="text-xs text-[#7A7167]">
              Critical financial parameters and operational guardrails. All updates require mandatory justification reasons and write to the audit log.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* REWARD SETTINGS */}
          <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-base text-[#23382D] border-b border-[#F2EAE0] pb-2">
              Reward Engine Rules (Versioned)
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#8C8379] font-semibold mb-1">Coin USD Rate</label>
                <input
                  type="text"
                  disabled
                  value="1,000 Honey Coins = $1.00 USD"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD5C7] text-xs font-bold text-[#23382D]"
                />
              </div>

              <div>
                <label className="block text-[#8C8379] font-semibold mb-1">Reward Rule Version</label>
                <input
                  type="text"
                  disabled
                  value={settings.rewardRuleVersion}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD5C7] text-xs font-bold text-[#23382D]"
                />
              </div>

              <div>
                <label className="block text-[#8C8379] font-semibold mb-1">Max Daily Tasks Limit (Free Plan)</label>
                <input
                  type="text"
                  disabled
                  value={`${settings.dailyTaskLimitFree} tasks / day`}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD5C7] text-xs font-bold text-[#23382D]"
                />
              </div>
            </div>
          </div>

          {/* WITHDRAWAL SETTINGS */}
          <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-base text-[#23382D] border-b border-[#F2EAE0] pb-2">
              Withdrawal & Payment Settings
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#23382D] font-bold mb-1">
                  Minimum Withdrawal Threshold (Coins)
                </label>
                <input
                  type="number"
                  value={minWithdrawal}
                  onChange={(e) => setMinWithdrawal(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label className="block text-[#23382D] font-bold mb-1">
                  Platform Withdrawal Fee (%)
                </label>
                <input
                  type="number"
                  value={withdrawalFee}
                  onChange={(e) => setWithdrawalFee(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label className="block text-[#8C8379] font-semibold mb-1">Disbursement Schedule</label>
                <input
                  type="text"
                  disabled
                  value={settings.withdrawalDays.join(' and ')}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DDD5C7] text-xs font-bold text-[#23382D]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* JUSTIFICATION & SUBMISSION */}
        <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="font-display font-bold text-base text-[#23382D]">Audit Authorization Reason</h3>
          <div>
            <textarea
              placeholder="State clear operational reason for updating settings (e.g. Updating withdrawal threshold to reflect network gas adjustments)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] h-20"
              required
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-bold hover:bg-[#23382D] transition-colors cursor-pointer flex items-center gap-2 shadow-xs"
            >
              <Save className="w-4 h-4 text-[#F4A261]" />
              <span>Apply Changes & Log Audit</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
