import React from 'react';
import { FraudSecurityReport } from '../../types';
import { fraudDetectionService } from '../../services/fraudDetectionService';
import { soundService } from '../../services/soundService';
import {
  ShieldCheck,
  ShieldAlert,
  Eye,
  Activity,
  Zap,
  Globe,
  CheckCircle2,
  Clock,
  Sparkles,
  Lock,
  Layers
} from 'lucide-react';

interface SecurityViewProps {
  report: FraudSecurityReport;
  onClearAlert: (id: string) => void;
}

export const SecurityView: React.FC<SecurityViewProps> = ({ report, onClearAlert }) => {
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-700';
    if (score >= 70) return 'text-[#D9822B]';
    return 'text-[#C96E56]';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 90) return 'Excellent (Instant Payouts Allowed)';
    if (score >= 70) return 'Good (Standard Verification)';
    return 'Caution (Extra Screening)';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#2D4739] to-[#1E3327] rounded-3xl p-6 sm:p-8 text-[#FAF7F2] shadow-sm relative overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E8CD96]">
            <ShieldCheck className="w-4 h-4" />
            <span>Real-Time Platform Integrity</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Automated Fraud & Abuse Protection
          </h1>

          <p className="text-xs sm:text-sm text-[#D3DFD7] leading-relaxed">
            Bear Money uses automated background telemetry to detect bot networks, headless tab farms, and unnatural click scripts. Because our platform is fraud-protected, advertisers pay top market rates and honest users receive <strong>instant, automatic cashouts</strong>.
          </p>
        </div>
      </div>

      {/* Trust Score & Four Defense Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Trust Meter */}
        <div className="bg-white rounded-3xl p-6 border border-[#E8E1D5] shadow-xs flex flex-col justify-between text-center space-y-4">
          <div>
            <span className="text-xs font-bold text-[#7A7167] uppercase tracking-wider">
              Your Current Standing
            </span>
            <div className="mt-4">
              <div className={`font-display font-bold text-5xl ${getScoreColor(report.overallTrustScore)}`}>
                {report.overallTrustScore}%
              </div>
              <div className="text-xs font-semibold text-[#23382D] mt-1">
                {getScoreBadge(report.overallTrustScore)}
              </div>
              <p className="text-[11px] text-[#7A7167] mt-2 leading-relaxed">
                Calculated dynamically from natural browsing kinematics, tab focus, and verified task completions.
              </p>
            </div>
          </div>

          <div className="p-3 bg-[#FAF7F2] rounded-2xl border border-[#EBE4D8] text-xs text-[#524B43] space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-[#7A7167]">IP Reputation:</span>
              <span className="font-semibold text-emerald-700">{report.ipReputation} (Residential)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Device Fingerprint:</span>
              <span className="font-semibold text-emerald-700">{report.deviceFingerprintStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7A7167]">Velocity Meter:</span>
              <span className="font-semibold text-emerald-700">{report.rateLimitStatus}</span>
            </div>
          </div>
        </div>

        {/* 4 Automated Layers */}
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Layer 1: Tab Visibility */}
          <div className="bg-white rounded-2xl p-5 border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <h3 className="font-display font-bold text-sm text-[#23382D]">
              Tab & Window Focus Guardian
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Detects if a user switches tabs during an ad or site visit and freezes countdowns immediately. Prevents background multi-tab ad farming.
            </p>
            <div className="text-[11px] text-emerald-700 font-semibold pt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Active on all video & web tasks</span>
            </div>
          </div>

          {/* Layer 2: Velocity Anomaly Engine */}
          <div className="bg-white rounded-2xl p-5 border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#E8F0EA] text-[#2D4739] flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <h3 className="font-display font-bold text-sm text-[#23382D]">
              Velocity & Rapid-Fire Throttling
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Validates completion timestamps against biological human speed limits. Intercepts script-based sub-second submissions.
            </p>
            <div className="text-[11px] text-emerald-700 font-semibold pt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Rate limits calibrated to task lengths</span>
            </div>
          </div>

          {/* Layer 3: Interaction Dynamics */}
          <div className="bg-white rounded-2xl p-5 border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <h3 className="font-display font-bold text-sm text-[#23382D]">
              Kinematic Human Dynamics
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Monitors organic pointer curvature, touch pressure, and natural scroll momentum to distinguish real users from headless Chrome bots.
            </p>
            <div className="text-[11px] text-emerald-700 font-semibold pt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Human interaction purity: {report.humanInteractionPurity}%</span>
            </div>
          </div>

          {/* Layer 4: Disbursal Screening & Double-Spend */}
          <div className="bg-white rounded-2xl p-5 border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#F9ECE8] text-[#C96E56] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h3 className="font-display font-bold text-sm text-[#23382D]">
              Automated Payout Risk Engine
            </h3>
            <p className="text-xs text-[#6C645A] leading-relaxed">
              Every withdrawal request passes a multi-point risk model. Trusted accounts with low risk scores receive instant, automated batch releases.
            </p>
            <div className="text-[11px] text-emerald-700 font-semibold pt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Zero-fee instant payouts authorized</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security Audit & Alerts Feed */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[#23382D]">
              Real-Time Security Activity Log
            </h3>
            <p className="text-xs text-[#7A7167]">
              Live status of anti-fraud safeguards and active session events.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Shield Operational</span>
          </span>
        </div>

        {report.alerts.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#FAF7F2] border border-[#E8E1D5] text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <div className="text-xs font-semibold text-[#2C2825]">
              Clean Session Record
            </div>
            <p className="text-[11px] text-[#7A7167]">
              No tab blur flags or velocity violations detected. Your trust score is in optimal standing.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {report.alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3.5 rounded-xl border border-[#EAE3D6] bg-[#FAF7F2] flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded bg-[#D9822B]/10 text-[#D9822B] mt-0.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-[#2C2825]">
                      {alert.message}
                    </span>
                    <div className="text-[10px] text-[#8C8379] mt-0.5">
                      {new Date(alert.timestamp).toLocaleTimeString()} · Severity: {alert.severity}
                    </div>
                  </div>
                </div>

                {!alert.resolved && (
                  <button
                    onClick={() => {
                      soundService.playTap();
                      onClearAlert(alert.id);
                    }}
                    className="text-[11px] text-[#2D4739] hover:underline font-semibold shrink-0 cursor-pointer"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
