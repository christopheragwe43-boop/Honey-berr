import React from 'react';
import {
  MessageSquare,
  Globe,
  Clock,
  X,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { SubscriptionPlan } from '../../types/subscription';
import { soundService } from '../../services/soundService';

interface InternationalContactSalesModalProps {
  plan: SubscriptionPlan;
  amount: number;
  onClose: () => void;
}

export const InternationalContactSalesModal: React.FC<InternationalContactSalesModalProps> = ({
  plan,
  amount,
  onClose,
}) => {
  const whatsappNumber = '+237673101882';
  const cleanNumber = '237673101882';
  const prefilledMessage = `Hello Bear Money, I want to subscribe to the ${plan} Plan ($${amount}/month).`;
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(prefilledMessage)}`;

  const handleOpenWhatsApp = () => {
    soundService.playTap();
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#FAF7F2] max-w-md w-full my-auto rounded-3xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
              <Globe className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-lg text-[#23382D]">
                International Subscription
              </h2>
              <p className="text-xs text-[#7A7167]">
                Bear Money {plan} Plan
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pricing Summary */}
        <div className="bg-[#2D4739] text-[#FAF7F2] px-6 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#A3B899] block font-medium">Selected Tier</span>
            <span className="font-bold text-sm tracking-wide">Bear Money {plan}</span>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-[#A3B899] block font-medium">International Price</span>
            <span className="font-display font-extrabold text-xl text-[#F4D06F]">
              ${amount.toFixed(2)} USD
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5 bg-white">
          {/* Status badge */}
          <div className="p-4 rounded-2xl bg-[#FEFBF5] border border-[#E8CD96] text-xs text-[#6C645A] space-y-2">
            <div className="flex items-center gap-2 text-[#D9822B] font-bold">
              <Clock className="w-4 h-4" />
              <span>Online Gateway: Coming Soon</span>
            </div>
            <p className="leading-relaxed">
              Automated international card checkout for your region is coming soon. In the meantime, you can activate your subscription immediately by contacting our sales team directly.
            </p>
          </div>

          {/* Contact Sales Action */}
          <div className="space-y-3">
            <button
              onClick={handleOpenWhatsApp}
              className="w-full py-3.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98"
            >
              <MessageSquare className="w-4 h-4 fill-white" />
              <span>Contact Sales on WhatsApp ({whatsappNumber})</span>
              <ExternalLink className="w-3.5 h-3.5 ml-1 opacity-80" />
            </button>

            <p className="text-[11px] text-center text-[#7A7167]">
              Our sales representative will assist you with activating your {plan} plan right away.
            </p>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2 p-3 bg-[#FAF7F2] rounded-xl text-[11px] text-[#70675D]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D9822B] shrink-0 mt-0.5" />
            <span>
              Your account benefits will be applied to your user profile upon payment confirmation.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
