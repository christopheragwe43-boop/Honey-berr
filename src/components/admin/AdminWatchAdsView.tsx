import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { AdNetworkItem } from '../../types/admin';
import { Video, ShieldCheck, Eye, MousePointer, Gift, Sparkles, Activity } from 'lucide-react';

export const AdminWatchAdsView: React.FC = () => {
  const [networks, setNetworks] = useState<AdNetworkItem[]>([]);

  useEffect(() => {
    try {
      const list = adminService.getAdNetworks();
      setNetworks(list);
    } catch (e) {
      console.error(e);
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
            <Video className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Watch Ads Inventory & Networks</h2>
            <p className="text-xs text-[#7A7167]">
              AdProvider abstraction supporting HilltopAds integration, Direct Advertisers, and fallback exchanges.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {networks.map((net) => (
          <div
            key={net.id}
            className="bg-white rounded-3xl border border-[#E8DFD2] p-5 shadow-xs space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379]">
                  {net.providerType}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    net.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {net.status}
                </span>
              </div>

              <h3 className="font-display font-bold text-base text-[#23382D]">{net.name}</h3>
              {net.notes && <p className="text-[11px] text-[#70675D]">{net.notes}</p>}
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D5] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#8C8379] flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#2D4739]" />
                  <span>Impressions:</span>
                </span>
                <strong className="text-[#23382D]">{net.totalImpressions.toLocaleString()}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8C8379] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#D9822B]" />
                  <span>Completed Views:</span>
                </span>
                <strong className="text-[#23382D]">{net.completedViews.toLocaleString()}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8C8379] flex items-center gap-1.5">
                  <MousePointer className="w-3.5 h-3.5 text-blue-700" />
                  <span>Ad Clicks:</span>
                </span>
                <strong className="text-[#23382D]">{net.clicks.toLocaleString()}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8C8379] flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Reward Events:</span>
                </span>
                <strong className="text-emerald-800">{net.rewardEventsCount.toLocaleString()}</strong>
              </div>
            </div>

            <div className="text-[11px] text-[#8C8379] font-medium pt-1">
              Targeted regions: {net.targetCountries.join(', ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
