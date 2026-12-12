import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { SpecialOfferItem } from '../../types/admin';
import { Gift, ExternalLink, Play, Pause, AlertCircle, CheckCircle2 } from 'lucide-react';

export const AdminSpecialOffersView: React.FC = () => {
  const [offers, setOffers] = useState<SpecialOfferItem[]>([]);

  const loadOffers = () => {
    try {
      const list = adminService.getSpecialOffers();
      setOffers(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleToggleStatus = (offer: SpecialOfferItem) => {
    const nextStatus = offer.status === 'PUBLISHED' ? 'PAUSED' : 'PUBLISHED';
    try {
      adminService.updateSpecialOfferStatus(offer.id, nextStatus, 'admin');
      loadOffers();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
            <Gift className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Special Offers Management</h2>
            <p className="text-xs text-[#7A7167]">
              Promotional partner offerings. <strong>Note:</strong> Special Offers do NOT automatically award Honey Coins.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="bg-white rounded-3xl border border-[#E8DFD2] p-5 shadow-xs space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379]">
                  {offer.partnerName}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    offer.status === 'PUBLISHED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {offer.status}
                </span>
              </div>

              <h3 className="font-display font-bold text-sm text-[#23382D] leading-snug">
                {offer.offerName}
              </h3>

              <div className="p-2.5 rounded-xl bg-[#FFFBF5] border border-[#EFE3D1] text-xs">
                <span className="text-[10px] text-[#8C8379] font-bold uppercase">Customer Value:</span>
                <p className="font-bold text-emerald-800 text-[11px] mt-0.5">{offer.userBenefit}</p>
              </div>

              <p className="text-[11px] text-[#70675D]">{offer.description}</p>
            </div>

            <div className="pt-2 border-t border-[#F2EAE0] flex items-center justify-between text-xs">
              <a
                href={offer.destinationUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#D9822B] inline-flex items-center gap-1 font-semibold hover:underline"
              >
                <span>View Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                onClick={() => handleToggleStatus(offer)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  offer.status === 'PUBLISHED'
                    ? 'border border-[#DDD5C7] text-[#4A4239] hover:bg-[#FAF7F2]'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {offer.status === 'PUBLISHED' ? (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Publish</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
