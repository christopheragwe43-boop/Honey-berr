import React from 'react';
import { AlertCircle, ShieldAlert, X } from 'lucide-react';
import { FraudSecurityReport } from '../types';

interface FraudAlertBannerProps {
  report: FraudSecurityReport;
  onDismiss: (id: string) => void;
  onOpenSecurityHub: () => void;
}

export const FraudAlertBanner: React.FC<FraudAlertBannerProps> = ({
  report,
  onDismiss,
  onOpenSecurityHub,
}) => {
  const unresolvedAlerts = report.alerts.filter((a) => !a.resolved);

  if (unresolvedAlerts.length === 0) return null;

  const currentAlert = unresolvedAlerts[0];

  return (
    <div className="fixed top-18 right-4 left-4 md:left-auto md:w-96 z-50 animate-in fade-in slide-in-from-top-3 duration-300">
      <div className="bg-[#2C2825] text-[#FAF7F2] p-3.5 rounded-xl shadow-xl border border-[#443E38] flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[#D9822B]/20 text-[#F4A261] shrink-0 mt-0.5">
          {currentAlert.severity === 'high' ? (
            <ShieldAlert className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide uppercase text-[#F4A261]">
              Automated Fraud Shield
            </span>
            <button
              onClick={() => onDismiss(currentAlert.id)}
              className="text-[#A89F91] hover:text-[#FAF7F2] transition-colors p-0.5 rounded"
              title="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#E5DDD0] mt-1 leading-relaxed line-clamp-3">
            {currentAlert.message}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#B8AF9F]">
            <span>Tab switches: {report.tabSwitchCount}</span>
            <button
              onClick={onOpenSecurityHub}
              className="text-[#F4A261] hover:underline font-medium cursor-pointer"
            >
              View Security Hub →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
