import React from 'react';
import { CampaignStatus } from '../../types/advertiser';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PauseCircle,
  FileEdit,
  Send,
  Eye,
  Sparkles
} from 'lucide-react';

interface StatusBadgeProps {
  status: CampaignStatus;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  showIcon = true,
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  switch (status) {
    case 'DRAFT':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-gray-100 text-gray-700 border border-gray-200 ${sizeClasses}`}>
          {showIcon && <FileEdit className="w-3 h-3" />}
          <span>Draft</span>
        </span>
      );

    case 'SUBMITTED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-sky-50 text-sky-800 border border-sky-200 ${sizeClasses}`}>
          {showIcon && <Send className="w-3 h-3 text-sky-600" />}
          <span>Submitted</span>
        </span>
      );

    case 'UNDER_REVIEW':
    case 'IN_REVIEW':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-amber-50 text-amber-800 border border-amber-200 ${sizeClasses}`}>
          {showIcon && <Clock className="w-3 h-3 text-amber-600 animate-pulse" />}
          <span>Under Review</span>
        </span>
      );

    case 'WAITING_FOR_RESPONSE':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-purple-50 text-purple-800 border border-purple-200 shadow-2xs ${sizeClasses}`}>
          {showIcon && <Sparkles className="w-3 h-3 text-purple-600" />}
          <span>Waiting for Response</span>
        </span>
      );

    case 'RESUBMIT':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-rose-50 text-rose-800 border border-rose-200 ${sizeClasses}`}>
          {showIcon && <AlertTriangle className="w-3 h-3 text-rose-600" />}
          <span>Changes Requested</span>
        </span>
      );

    case 'APPROVED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 ${sizeClasses}`}>
          {showIcon && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
          <span>Approved</span>
        </span>
      );

    case 'PUBLISHED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300 ${sizeClasses}`}>
          {showIcon && <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />}
          <span>Published</span>
        </span>
      );

    case 'REJECTED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-red-50 text-red-800 border border-red-200 ${sizeClasses}`}>
          {showIcon && <XCircle className="w-3 h-3 text-red-600" />}
          <span>Rejected</span>
        </span>
      );

    case 'PAUSED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-orange-50 text-orange-800 border border-orange-200 ${sizeClasses}`}>
          {showIcon && <PauseCircle className="w-3 h-3 text-orange-600" />}
          <span>Paused</span>
        </span>
      );

    case 'COMPLETED':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses}`}>
          {showIcon && <CheckCircle2 className="w-3 h-3 text-slate-500" />}
          <span>Completed</span>
        </span>
      );

    default:
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-gray-100 text-gray-700 border border-gray-200 ${sizeClasses}`}>
          <span>{status}</span>
        </span>
      );
  }
};
