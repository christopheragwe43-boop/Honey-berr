import React, { useState } from 'react';
import { Campaign } from '../../types/advertiser';
import { StatusBadge } from './StatusBadge';
import { advertiserService } from '../../services/advertiserService';
import { storageService } from '../../services/storageService';
import { soundService } from '../../services/soundService';
import confetti from 'canvas-confetti';
import {
  PlusCircle,
  FileCheck,
  Megaphone,
  Tag,
  Video,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  ArrowRight,
  X,
  ExternalLink,
  MessageSquare,
  Send,
  Eye,
  Activity,
  Layers
} from 'lucide-react';

interface CampaignsViewProps {
  onCreateCampaign: () => void;
}

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  onCreateCampaign,
}) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>(advertiserService.getCampaigns());
  const [activeModalCampaign, setActiveModalCampaign] = useState<Campaign | null>(null);

  // Proposal modal state
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [changeRequestText, setChangeRequestText] = useState('');

  // Resubmit modal state
  const [resubmitTitle, setResubmitTitle] = useState('');
  const [resubmitBenefit, setResubmitBenefit] = useState('');
  const [resubmitDescription, setResubmitDescription] = useState('');

  const refreshList = () => {
    setCampaigns(advertiserService.getCampaigns());
  };

  const handleOpenDetails = (c: Campaign) => {
    setActiveModalCampaign(c);
    setResubmitTitle(c.title);
    setResubmitBenefit(c.specialOfferDetails?.userBenefit || '');
    setResubmitDescription(c.description);
  };

  // Approve Proposal
  const handleApproveProposal = (id: string) => {
    const target = advertiserService.getCampaignById(id);
    if (target) {
      // Calculate cost in Honey Coins (1,000 coins = $1.00 USD / ~600 XAF)
      const costCoins = target.currency === 'XAF' 
        ? Math.round((target.budget / 600) * 1000)
        : Math.round(target.budget * 1000);
      
      const deduction = storageService.deductAdCost(costCoins, target.title, target.id);
      if (!deduction.success) {
        alert(deduction.error || 'Insufficient balance to fund campaign ad costs. Please deposit funds into your account.');
        return;
      }
    }

    const updated = advertiserService.approveProposal(id);
    if (updated) {
      soundService.playSuccess();
      confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#2D4739', '#D9822B', '#E8CD96'],
      });
      refreshList();
      setActiveModalCampaign(updated);
    }
  };

  // Request Changes
  const handleRequestChanges = (id: string) => {
    if (!changeRequestText.trim()) return;
    const updated = advertiserService.requestProposalChanges(id, changeRequestText);
    if (updated) {
      soundService.playSuccess();
      setShowChangeRequestModal(false);
      setChangeRequestText('');
      refreshList();
      setActiveModalCampaign(updated);
    }
  };

  // Resubmit Promotional Campaign
  const handleResubmitChanges = (id: string) => {
    const updated = advertiserService.resubmitCampaign(id, {
      title: resubmitTitle,
      description: resubmitDescription,
      specialOfferDetails: activeModalCampaign?.specialOfferDetails ? {
        ...activeModalCampaign.specialOfferDetails,
        userBenefit: resubmitBenefit,
      } : undefined,
    });

    if (updated) {
      soundService.playSuccess();
      refreshList();
      setActiveModalCampaign(updated);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-16">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E1D5] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF0E1] text-[#8A631E] text-xs font-bold uppercase tracking-wider mb-2">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Campaign Center</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#1E362A]">
            My Campaigns
          </h1>
          <p className="text-xs sm:text-sm text-[#70675D] mt-0.5">
            Create, track, and manage your sponsored microtasks, special offers, and video ads.
          </p>
        </div>

        <button
          onClick={onCreateCampaign}
          className="px-6 py-3 rounded-2xl bg-[#D9822B] text-white font-bold text-xs sm:text-sm hover:bg-[#C27324] hover:shadow-lg active:scale-97 transition-all flex items-center gap-2 cursor-pointer shadow-md self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Campaign</span>
        </button>
      </div>

      {/* Campaigns Table & Cards */}
      <div className="bg-white rounded-3xl border border-[#E8E1D5] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#F2ECE1]">
          <h2 className="font-display font-bold text-base text-[#1E362A]">
            All Created Campaigns ({campaigns.length})
          </h2>
          <span className="text-xs text-[#7A7167]">
            Click any campaign for full progress & details
          </span>
        </div>

        {campaigns.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center mx-auto">
              <Megaphone className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-base text-[#2C2825]">
              No campaigns created yet
            </h3>
            <p className="text-xs text-[#70675D] max-w-sm mx-auto">
              Every Bear Money member can create campaigns to promote products, websites, or reward user microtasks.
            </p>
            <button
              onClick={onCreateCampaign}
              className="px-5 py-2.5 rounded-xl bg-[#2D4739] text-white font-bold text-xs hover:bg-[#23382D] transition-colors"
            >
              Launch Your First Campaign
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EAE3D6] text-[#8C8379] font-semibold text-[11px] uppercase tracking-wider">
                  <th className="pb-3 px-3">Campaign Name</th>
                  <th className="pb-3 px-3">Type</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3">Budget</th>
                  <th className="pb-3 px-3">Created / Updated</th>
                  <th className="pb-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]">
                {campaigns.map((c) => {
                  return (
                    <tr
                      key={c.id}
                      onClick={() => handleOpenDetails(c)}
                      className="hover:bg-[#FAF7F2] transition-colors cursor-pointer group"
                    >
                      <td className="py-4 px-3 font-semibold text-[#1E362A]">
                        <div className="max-w-xs truncate" title={c.title}>
                          {c.title}
                        </div>
                      </td>

                      <td className="py-4 px-3 text-[#5A5247]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          {c.type === 'INCENTIVIZED' ? (
                            <>
                              <FileCheck className="w-3.5 h-3.5 text-[#2D4739]" />
                              <span>Microtask</span>
                            </>
                          ) : c.subType === 'SPECIAL_OFFER' ? (
                            <>
                              <Tag className="w-3.5 h-3.5 text-[#D9822B]" />
                              <span>Special Offer</span>
                            </>
                          ) : (
                            <>
                              <Video className="w-3.5 h-3.5 text-[#D9822B]" />
                              <span>Video Ad</span>
                            </>
                          )}
                        </span>
                      </td>

                      <td className="py-4 px-3">
                        <StatusBadge status={c.status} size="sm" />
                      </td>

                      <td className="py-4 px-3 font-mono font-medium text-[#2C2825]">
                        {c.budget.toLocaleString()} {c.currency}
                      </td>

                      <td className="py-4 px-3 text-[#7A7167]">
                        <div>{new Date(c.createdAt).toLocaleDateString()}</div>
                        <div className="text-[10px] text-[#A69E93]">Upd: {new Date(c.updatedAt).toLocaleDateString()}</div>
                      </td>

                      <td className="py-4 px-3 text-right">
                        {c.status === 'PUBLISHED' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                            <Activity className="w-3 h-3 text-emerald-600" />
                            <span>View Progress</span>
                          </span>
                        ) : c.status === 'WAITING_FOR_RESPONSE' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-purple-800 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                            <Sparkles className="w-3 h-3 text-purple-600" />
                            <span>View Campaign</span>
                          </span>
                        ) : c.status === 'RESUBMIT' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>Review Changes</span>
                          </span>
                        ) : c.status === 'REJECTED' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-800 bg-red-50 px-2.5 py-1 rounded-lg border border-red-200">
                            <XCircle className="w-3 h-3 text-red-600" />
                            <span>View Reason</span>
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                            <span>Details</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Campaign Details & Action Modal */}
      {activeModalCampaign && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl border border-[#EAE3D6] space-y-5 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3DBD0]">
              <div className="flex items-center gap-2">
                <StatusBadge status={activeModalCampaign.status} size="md" />
                <span className="text-xs text-[#7A7167]">
                  {activeModalCampaign.type === 'INCENTIVIZED' ? 'Microtask' : 'Promotional'}
                </span>
              </div>
              <button
                onClick={() => setActiveModalCampaign(null)}
                className="p-1 rounded-lg text-[#7A7167] hover:bg-[#EFE9DF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-bold text-xl text-[#1E362A]">
                {activeModalCampaign.title}
              </h3>
              <p className="text-xs text-[#6C645A] leading-relaxed">
                {activeModalCampaign.description}
              </p>
            </div>

            {/* WAITING FOR RESPONSE Proposal View */}
            {activeModalCampaign.status === 'WAITING_FOR_RESPONSE' && activeModalCampaign.incentivizedDetails && (
              <div className="p-5 rounded-2xl bg-purple-50 border-2 border-purple-200 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-sm text-purple-950">
                      Bear Money Economic Proposal
                    </h4>
                    <p className="text-xs text-purple-900 mt-0.5">
                      "Bear Money has reviewed your campaign and proposed the campaign economics. Review and approve the proposal to begin publishing."
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-white rounded-xl border border-purple-100 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-purple-800 block">Proposed Reward</span>
                    <strong className="text-base text-purple-900 font-display">
                      {activeModalCampaign.incentivizedDetails.proposedRewardCoins} Honey Coins
                    </strong>
                    <span className="text-[10px] text-purple-700 block">per completion</span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-purple-800 block">Estimated Completions</span>
                    <strong className="text-base text-purple-900 font-display">
                      ≈ {activeModalCampaign.incentivizedDetails.estimatedCompletions?.toLocaleString()}
                    </strong>
                    <span className="text-[10px] text-purple-700 block">actions</span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-purple-800 block">Duration</span>
                    <strong className="text-base text-purple-900 font-display">
                      {activeModalCampaign.durationDays} Days
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowChangeRequestModal(true)}
                    className="px-4 py-2 rounded-xl border border-purple-300 text-xs font-semibold text-purple-900 hover:bg-purple-100"
                  >
                    Request Changes
                  </button>
                  <button
                    onClick={() => handleApproveProposal(activeModalCampaign.id)}
                    className="px-5 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 shadow-xs"
                  >
                    Approve Campaign
                  </button>
                </div>
              </div>
            )}

            {/* RESUBMIT Review View */}
            {activeModalCampaign.status === 'RESUBMIT' && (
              <div className="p-5 rounded-2xl bg-rose-50 border-2 border-rose-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-rose-950">
                      Changes Requested by Review Team
                    </h4>
                    <p className="text-xs text-rose-900 mt-1">
                      "{activeModalCampaign.review?.reviewMessage || 'Please update your campaign details.'}"
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4A4239] mb-1">
                      Edit Campaign Title
                    </label>
                    <input
                      type="text"
                      value={resubmitTitle}
                      onChange={(e) => setResubmitTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#D5CBBF] bg-white"
                    />
                  </div>

                  {activeModalCampaign.specialOfferDetails && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A4239] mb-1">
                        Edit User Benefit (Required)
                      </label>
                      <input
                        type="text"
                        value={resubmitBenefit}
                        onChange={(e) => setResubmitBenefit(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#D5CBBF] bg-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-[#4A4239] mb-1">
                      Edit Description
                    </label>
                    <textarea
                      rows={2}
                      value={resubmitDescription}
                      onChange={(e) => setResubmitDescription(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#D5CBBF] bg-white"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() => handleResubmitChanges(activeModalCampaign.id)}
                      className="px-5 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 shadow-xs"
                    >
                      Submit Changes
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* REJECTED Reason View */}
            {activeModalCampaign.status === 'REJECTED' && (
              <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-200 space-y-2">
                <div className="flex items-center gap-2 text-red-900 font-bold text-sm">
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span>Reason for Rejection</span>
                </div>
                <p className="text-xs text-red-900 p-3 bg-white rounded-xl border border-red-200">
                  "{activeModalCampaign.review?.rejectionReason || 'Campaign does not meet platform compliance.'}"
                </p>
              </div>
            )}

            {/* SECTION 9: VIEW PROGRESS (PUBLISHED OR ACTIVE) */}
            <div className="p-5 rounded-2xl bg-white border border-[#E8E1D5] space-y-3">
              <span className="text-xs font-bold text-[#1E362A] block uppercase tracking-wider">
                Campaign Progress & Economics
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6]">
                  <span className="text-[10px] text-[#8C8379] font-semibold block">Budget</span>
                  <span className="font-display font-bold text-base text-[#1E362A]">
                    {activeModalCampaign.budget.toLocaleString()} {activeModalCampaign.currency}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6]">
                  <span className="text-[10px] text-[#8C8379] font-semibold block">Spent</span>
                  <span className="font-display font-bold text-base text-[#7A7167]">
                    {activeModalCampaign.payment?.amountSpent?.toLocaleString() ?? '0'} {activeModalCampaign.currency}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6]">
                  <span className="text-[10px] text-[#8C8379] font-semibold block">Remaining</span>
                  <span className="font-display font-bold text-base text-[#D9822B]">
                    {activeModalCampaign.payment?.remainingBudget?.toLocaleString() ?? activeModalCampaign.budget.toLocaleString()} {activeModalCampaign.currency}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6]">
                  <span className="text-[10px] text-[#8C8379] font-semibold block">Target Countries</span>
                  <span className="font-semibold text-xs text-[#2C2825]">
                    {activeModalCampaign.targetCountries.join(', ')}
                  </span>
                </div>
              </div>

              {activeModalCampaign.incentivizedDetails && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
                  {activeModalCampaign.incentivizedDetails.proposedRewardCoins && (
                    <div className="p-3 rounded-xl bg-[#E8F0EA] border border-emerald-200">
                      <span className="text-[10px] text-emerald-800 font-semibold block">Approved Reward</span>
                      <strong className="text-sm text-[#2D4739]">
                        {activeModalCampaign.incentivizedDetails.proposedRewardCoins} Coins
                      </strong>
                    </div>
                  )}

                  {activeModalCampaign.incentivizedDetails.estimatedCompletions && (
                    <div className="p-3 rounded-xl bg-[#E8F0EA] border border-emerald-200">
                      <span className="text-[10px] text-emerald-800 font-semibold block">Estimated Volume</span>
                      <strong className="text-sm text-[#2D4739]">
                        {activeModalCampaign.incentivizedDetails.estimatedCompletions.toLocaleString()} actions
                      </strong>
                    </div>
                  )}

                  {activeModalCampaign.incentivizedDetails.actualCompletions !== undefined && (
                    <div className="p-3 rounded-xl bg-[#E8F0EA] border border-emerald-200">
                      <span className="text-[10px] text-emerald-800 font-semibold block">Completed Actions</span>
                      <strong className="text-sm text-[#2D4739]">
                        {activeModalCampaign.incentivizedDetails.actualCompletions.toLocaleString()} actions
                      </strong>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActiveModalCampaign(null)}
                className="px-5 py-2 rounded-xl bg-[#2D4739] text-white text-xs font-semibold hover:bg-[#23382D]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Request Note Modal */}
      {showChangeRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full p-6 rounded-3xl shadow-xl border border-[#EAE3D6] space-y-4">
            <h4 className="font-display font-bold text-base text-[#1E362A] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-700" />
              <span>Request Changes to Proposal</span>
            </h4>
            <textarea
              rows={4}
              placeholder="e.g. Could we adjust the completion duration or test volume?"
              value={changeRequestText}
              onChange={(e) => setChangeRequestText(e.target.value)}
              className="w-full p-3 text-xs rounded-xl border border-[#D5CBBF] bg-white"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowChangeRequestModal(false)}
                className="px-4 py-2 text-xs font-semibold text-[#7A7167]"
              >
                Cancel
              </button>
              <button
                onClick={() => activeModalCampaign && handleRequestChanges(activeModalCampaign.id)}
                className="px-5 py-2 text-xs font-bold bg-purple-700 text-white rounded-xl"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
