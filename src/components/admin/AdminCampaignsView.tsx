import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { Campaign, CampaignStatus, CampaignType } from '../../types/advertiser';
import { CampaignActivityItem } from '../../types/admin';
import { formatCoins, formatCash } from '../../services/storageService';
import {
  Megaphone,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Play,
  Pause,
  Check,
  X,
  ExternalLink,
  Coins,
  Send,
  MessageSquare,
  History,
  FileCheck,
  Video,
  Gift,
  ArrowRight
} from 'lucide-react';

interface AdminCampaignsViewProps {
  initialFilter?: string;
}

export const AdminCampaignsView: React.FC<AdminCampaignsViewProps> = ({ initialFilter }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | CampaignType>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>(initialFilter || 'ALL');

  // Selected Campaign for Review or Control
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [activeModal, setActiveModal] = useState<'REVIEW' | 'CONTROL' | null>(null);
  const [activityList, setActivityList] = useState<CampaignActivityItem[]>([]);

  // Review Form States (Incentivized)
  const [proposalRewardCoins, setProposalRewardCoins] = useState<string>('70');
  const [proposalCompletions, setProposalCompletions] = useState<string>('1000');
  const [proposalDuration, setProposalDuration] = useState<string>('14');
  const [proposalNotes, setProposalNotes] = useState<string>('');

  // Review Form States (Promotional / Rejection / Changes)
  const [reviewMessage, setReviewMessage] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadCampaigns = () => {
    try {
      let st: CampaignStatus | undefined = undefined;
      if (statusFilter === 'pending_review') {
        // Will handle in filter below
      } else if (statusFilter !== 'ALL') {
        st = statusFilter as CampaignStatus;
      }

      let list = adminService.getCampaigns({
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        status: st,
        search: search.trim() || undefined,
      });

      if (statusFilter === 'pending_review') {
        list = list.filter(
          (c) => c.status === 'SUBMITTED' || c.status === 'IN_REVIEW' || c.status === 'UNDER_REVIEW'
        );
      } else if (statusFilter === 'waiting_response') {
        list = list.filter((c) => c.status === 'WAITING_FOR_RESPONSE');
      }

      setCampaigns(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, [search, typeFilter, statusFilter]);

  const handleOpenReview = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setActiveModal('REVIEW');
    setActionError(null);
    setActionSuccess(null);
    setReviewMessage('');

    if (campaign.type === 'INCENTIVIZED') {
      const existingProposal = campaign.incentivizedDetails;
      setProposalRewardCoins(existingProposal?.proposedRewardCoins ? existingProposal.proposedRewardCoins.toString() : '70');
      setProposalCompletions(existingProposal?.estimatedCompletions ? existingProposal.estimatedCompletions.toString() : '800');
      setProposalDuration(campaign.durationDays ? campaign.durationDays.toString() : '14');
      setProposalNotes(existingProposal?.proposalNote || 'Bear Money evaluated requirements and calibrated optimal community engagement rate.');
    }

    try {
      const act = adminService.getCampaignActivity(campaign.id);
      setActivityList(act);
    } catch {
      setActivityList([]);
    }
  };

  const handleOpenControl = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setActiveModal('CONTROL');
    setActionError(null);
    setActionSuccess(null);

    try {
      const act = adminService.getCampaignActivity(campaign.id);
      setActivityList(act);
    } catch {
      setActivityList([]);
    }
  };

  // Action handlers
  const handleSendIncentivizedProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign) return;
    setActionError(null);

    const coins = parseInt(proposalRewardCoins, 10);
    const comps = parseInt(proposalCompletions, 10);
    const dur = parseInt(proposalDuration, 10);

    if (isNaN(coins) || coins <= 0 || isNaN(comps) || comps <= 0) {
      setActionError('Please specify valid numbers for Honey Coin reward and completion targets.');
      return;
    }

    try {
      const updated = adminService.sendIncentivizedProposal(
        {
          campaignId: selectedCampaign.id,
          proposedRewardCoins: coins,
          estimatedCompletions: comps,
          durationDays: dur,
          adminReviewNotes: proposalNotes.trim() || 'Economics calibrated by Bear Money.',
        },
        'admin'
      );
      setSelectedCampaign(updated);
      setActionSuccess('Proposal sent to advertiser! Status is now WAITING_FOR_RESPONSE.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Failed to send proposal');
    }
  };

  const handleRequestChanges = () => {
    if (!selectedCampaign) return;
    if (!reviewMessage.trim()) {
      setActionError('Please specify the revision instructions.');
      return;
    }
    try {
      const updated = adminService.requestIncentivizedChanges(
        selectedCampaign.id,
        reviewMessage.trim(),
        'admin'
      );
      setSelectedCampaign(updated);
      setActionSuccess('Revision notice dispatched to advertiser.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Action failed');
    }
  };

  const handleRejectCampaign = () => {
    if (!selectedCampaign) return;
    if (!reviewMessage.trim()) {
      setActionError('Please specify the rejection rationale.');
      return;
    }
    if (!confirm('Are you sure you want to REJECT this campaign?')) return;

    try {
      const updated = adminService.rejectCampaign(selectedCampaign.id, reviewMessage.trim(), 'admin');
      setSelectedCampaign(updated);
      setActionSuccess('Campaign has been formally rejected.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Rejection failed');
    }
  };

  const handleApprovePromotional = () => {
    if (!selectedCampaign) return;
    try {
      const updated = adminService.approvePromotionalCampaign(selectedCampaign.id, 'admin');
      setSelectedCampaign(updated);
      setActionSuccess('Promotional campaign approved and published to active feed!');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Approval failed');
    }
  };

  const handleRequestPromoResubmit = () => {
    if (!selectedCampaign) return;
    if (!reviewMessage.trim()) {
      setActionError('Please provide a message explaining required adjustments.');
      return;
    }
    try {
      const updated = adminService.requestPromotionalResubmission(
        selectedCampaign.id,
        reviewMessage.trim(),
        'admin'
      );
      setSelectedCampaign(updated);
      setActionSuccess('Resubmission request sent. Campaign marked RESUBMIT.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Failed to request resubmission');
    }
  };

  const handlePause = () => {
    if (!selectedCampaign) return;
    try {
      const updated = adminService.pauseCampaign(selectedCampaign.id, 'admin');
      setSelectedCampaign(updated);
      setActionSuccess('Campaign execution is now PAUSED.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Pause failed');
    }
  };

  const handleResume = () => {
    if (!selectedCampaign) return;
    try {
      const updated = adminService.resumeCampaign(selectedCampaign.id, 'admin');
      setSelectedCampaign(updated);
      setActionSuccess('Campaign resumed to active inventory.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Resume failed');
    }
  };

  const handleComplete = () => {
    if (!selectedCampaign) return;
    if (!confirm('Mark this campaign as COMPLETED and conclude delivery?')) return;
    try {
      const updated = adminService.completeCampaign(selectedCampaign.id, 'admin');
      setSelectedCampaign(updated);
      setActionSuccess('Campaign marked as COMPLETED.');
      loadCampaigns();
    } catch (err: any) {
      setActionError(err.message || 'Completion failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Campaign Management</h2>
            <p className="text-xs text-[#7A7167]">
              Authoritative review for Incentivized Microtasks and Promotional Offers. Calibrate Honey Coin rewards and audit campaign deliverables.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8C8379] px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8DFD2] self-start sm:self-auto">
            {campaigns.length} Campaigns
          </span>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search title, advertiser, URL..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="ALL">All Campaign Types</option>
            <option value="INCENTIVIZED">Incentivized (Microtasks)</option>
            <option value="PROMOTIONAL">Promotional (Special Offers & Video)</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="pending_review">Pending Review (New Submissions)</option>
            <option value="waiting_response">Waiting for Response</option>
            <option value="PUBLISHED">Published & Live</option>
            <option value="PAUSED">Paused</option>
            <option value="RESUBMIT">Resubmit Requested</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Campaign</th>
                <th className="py-3.5 px-3">Owner</th>
                <th className="py-3.5 px-3">Type</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3">Budget</th>
                <th className="py-3.5 px-3">Created</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#8C8379]">
                    No campaigns match the specified filters.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => {
                  const isReviewNeeded =
                    c.status === 'SUBMITTED' || c.status === 'IN_REVIEW' || c.status === 'UNDER_REVIEW';

                  return (
                    <tr key={c.id} className="hover:bg-[#FFFDF9] transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div>
                          <div className="font-bold text-[#23382D] text-xs">{c.title}</div>
                          <div className="text-[11px] text-[#7A7167] truncate max-w-xs">{c.description}</div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-semibold text-[#554E46]">
                        {c.advertiserName}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.type === 'INCENTIVIZED'
                            ? 'bg-[#E8F0EA] text-[#2D4739]'
                            : 'bg-[#FAF0E1] text-[#D9822B]'
                        }`}>
                          {c.type}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'WAITING_FOR_RESPONSE'
                            ? 'bg-amber-100 text-amber-800'
                            : c.status === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {c.status.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-semibold text-[#23382D]">
                        {c.budget.toLocaleString()} {c.currency}
                      </td>

                      <td className="py-3.5 px-3 text-[#8C8379]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        {isReviewNeeded ? (
                          <button
                            onClick={() => handleOpenReview(c)}
                            className="px-3 py-1.5 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-bold hover:bg-[#23382D] transition-colors cursor-pointer shadow-2xs"
                          >
                            Review & Propose
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenControl(c)}
                            className="px-3 py-1.5 rounded-xl bg-white border border-[#DDD5C7] text-xs font-semibold text-[#2D4739] hover:bg-[#FAF7F2] transition-colors cursor-pointer shadow-2xs"
                          >
                            Control
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CAMPAIGN REVIEW MODAL (INCENTIVIZED & PROMOTIONAL) */}
      {activeModal === 'REVIEW' && selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#FAF7F2] max-w-2xl w-full rounded-3xl p-5 sm:p-7 shadow-2xl border border-[#E2D9CC] space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-[#EAE2D5] pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D9822B]">
                  Admin Campaign Review
                </span>
                <h3 className="font-display font-bold text-lg text-[#23382D]">
                  {selectedCampaign.title}
                </h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="p-1 rounded-lg text-[#8C8379]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs font-semibold">
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {actionSuccess}
              </div>
            )}

            {/* Campaign Specs Preview */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8DFD2] space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[#8C8379]">Advertiser:</span>{' '}
                  <strong className="text-[#23382D]">{selectedCampaign.advertiserName}</strong>
                </div>
                <div>
                  <span className="text-[#8C8379]">Budget:</span>{' '}
                  <strong className="text-[#23382D]">{selectedCampaign.budget.toLocaleString()} {selectedCampaign.currency}</strong>
                </div>
                <div>
                  <span className="text-[#8C8379]">Type:</span>{' '}
                  <strong>{selectedCampaign.type}</strong>
                </div>
                <div>
                  <span className="text-[#8C8379]">Target Countries:</span>{' '}
                  <strong>{selectedCampaign.targetCountries.join(', ')}</strong>
                </div>
              </div>

              {selectedCampaign.incentivizedDetails && (
                <div className="pt-2 border-t border-[#F2EAE0] space-y-1">
                  <div>
                    <span className="text-[#8C8379]">Required Action:</span>{' '}
                    <p className="font-medium text-[#23382D]">{selectedCampaign.incentivizedDetails.requiredAction}</p>
                  </div>
                  <div>
                    <span className="text-[#8C8379]">Destination URL:</span>{' '}
                    <a
                      href={selectedCampaign.incentivizedDetails.destinationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#D9822B] underline inline-flex items-center gap-1 font-semibold"
                    >
                      {selectedCampaign.incentivizedDetails.destinationUrl}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* WORKFLOW A: INCENTIVIZED ECONOMICS PROPOSAL */}
            {selectedCampaign.type === 'INCENTIVIZED' && (
              <div className="p-5 rounded-2xl bg-[#FFFBF5] border border-[#EFE3D1] space-y-4">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-[#FAF0E1] text-[#D9822B]">
                    <Coins className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="font-display font-bold text-sm text-[#23382D]">
                      Bear Money Economics Proposal
                    </h4>
                    <p className="text-[11px] text-[#7A7167]">
                      The advertiser does NOT directly determine the Honey Coin reward. You set the economics calibrated against the budget.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSendIncentivizedProposal} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#23382D] mb-1">
                        Reward per Task (Coins)
                      </label>
                      <input
                        type="number"
                        value={proposalRewardCoins}
                        onChange={(e) => setProposalRewardCoins(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#23382D] mb-1">
                        Estimated Completions
                      </label>
                      <input
                        type="number"
                        value={proposalCompletions}
                        onChange={(e) => setProposalCompletions(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#23382D] mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        value={proposalDuration}
                        onChange={(e) => setProposalDuration(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#23382D] mb-1">
                      Admin Economics Notes / Instructions for Advertiser
                    </label>
                    <textarea
                      value={proposalNotes}
                      onChange={(e) => setProposalNotes(e.target.value)}
                      placeholder="Explain calculation (e.g. Based on 60,000 XAF budget, allocated 75 Coins per 45s app test unit)..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] h-16"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE2D5]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRejectCampaign}
                        className="px-3 py-2 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestChanges}
                        className="px-3 py-2 rounded-xl border border-[#DDD5C7] text-[#4A4239] hover:bg-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer"
                      >
                        Request Changes
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-bold hover:bg-[#23382D] transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5 text-[#F4A261]" />
                      <span>Send Proposal</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* WORKFLOW B: PROMOTIONAL APPROVAL */}
            {selectedCampaign.type === 'PROMOTIONAL' && (
              <div className="p-5 rounded-2xl bg-white border border-[#E8DFD2] space-y-4">
                <div className="text-xs space-y-2">
                  <div className="font-bold text-[#23382D]">Promotion Format: {selectedCampaign.subType}</div>
                  {selectedCampaign.specialOfferDetails && (
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE2D5]">
                      <span className="font-semibold text-[#8C8379]">Customer Benefit:</span>
                      <p className="font-bold text-emerald-800">{selectedCampaign.specialOfferDetails.userBenefit}</p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#23382D] mb-1">
                    Review / Revision Feedback (if requesting resubmission or rejecting)
                  </label>
                  <textarea
                    value={reviewMessage}
                    onChange={(e) => setReviewMessage(e.target.value)}
                    placeholder="e.g. Please clarify user terms and discount expiry date..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] h-16"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-[#EAE2D5]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleRejectCampaign}
                      className="px-3 py-2 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      onClick={handleRequestPromoResubmit}
                      className="px-3 py-2 rounded-xl border border-[#DDD5C7] text-[#4A4239] hover:bg-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer"
                    >
                      Request Resubmission
                    </button>
                  </div>

                  <button
                    onClick={handleApprovePromotional}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve & Publish</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CAMPAIGN CONTROL CENTER MODAL */}
      {activeModal === 'CONTROL' && selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#FAF7F2] max-w-xl w-full rounded-3xl p-6 shadow-2xl border border-[#E2D9CC] space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-[#EAE2D5] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D4739]">
                  Campaign Control Center
                </span>
                <h3 className="font-display font-bold text-base text-[#23382D]">
                  {selectedCampaign.title}
                </h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="p-1 rounded text-[#8C8379]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {actionSuccess}
              </div>
            )}

            {/* Performance Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-white border border-[#E8DFD2]">
                <div className="text-[10px] text-[#8C8379] font-bold uppercase">Budget</div>
                <div className="font-bold text-sm text-[#23382D]">
                  {selectedCampaign.budget} {selectedCampaign.currency}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-[#E8DFD2]">
                <div className="text-[10px] text-[#8C8379] font-bold uppercase">Status</div>
                <div className="font-bold text-sm text-emerald-700">{selectedCampaign.status}</div>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-[#E8DFD2]">
                <div className="text-[10px] text-[#8C8379] font-bold uppercase">Completions</div>
                <div className="font-bold text-sm text-[#23382D]">
                  {selectedCampaign.incentivizedDetails?.actualCompletions || 0} /{' '}
                  {selectedCampaign.incentivizedDetails?.estimatedCompletions || 'N/A'}
                </div>
              </div>
            </div>

            {/* Live Controls */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8DFD2] space-y-3">
              <h4 className="font-bold text-xs text-[#23382D]">Live Operational Controls</h4>
              <div className="flex flex-wrap items-center gap-2">
                {selectedCampaign.status === 'PUBLISHED' ? (
                  <button
                    onClick={handlePause}
                    className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Campaign</span>
                  </button>
                ) : selectedCampaign.status === 'PAUSED' ? (
                  <button
                    onClick={handleResume}
                    className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume Campaign</span>
                  </button>
                ) : null}

                {selectedCampaign.status !== 'COMPLETED' && (
                  <button
                    onClick={handleComplete}
                    className="px-3 py-2 rounded-xl border border-[#DDD5C7] text-[#23382D] hover:bg-[#FAF7F2] text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Completed</span>
                  </button>
                )}
              </div>
            </div>

            {/* Activity History */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#23382D] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#D9822B]" />
                <span>Campaign Event History</span>
              </h4>
              <div className="max-h-40 overflow-y-auto divide-y divide-[#F0E8DD] bg-white rounded-2xl border border-[#E8DFD2] p-3 text-xs">
                {activityList.length === 0 ? (
                  <p className="text-[#8C8379] italic py-2">No historical events logged yet.</p>
                ) : (
                  activityList.map((a) => (
                    <div key={a.id} className="py-2 space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#23382D]">{a.action}</span>
                        <span className="text-[#8C8379]">{new Date(a.timestamp).toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-[#70675D]">
                        Actor: {a.actor} ({a.actorRole})
                      </div>
                      {a.message && <div className="text-[11px] text-[#4A4239] italic">"{a.message}"</div>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
