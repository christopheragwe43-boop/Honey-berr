/**
 * Bear Money - Calm micro-tasks with real-time earnings & automated fraud detection.
 * Built with soft earthy aesthetics, modular architecture, and responsive layouts.
 * ONE platform where every user can complete tasks and manage/create campaigns.
 */

import React, { useState, useEffect } from 'react';
import { Navbar, NavTabId } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { FraudAlertBanner } from './components/FraudAlertBanner';
import { LandingView } from './components/landing/LandingView';
import { TasksView } from './components/tasks/TasksView';
import { PayoutDashboardView } from './components/payout/PayoutDashboardView';
import { ReferralView } from './components/referrals/ReferralView';
import { LeaderboardView } from './components/leaderboard/LeaderboardView';
import { SecurityView } from './components/security/SecurityView';
import { CampaignsView } from './components/campaigns/CampaignsView';
import { CreateCampaignView } from './components/campaigns/CreateCampaignView';
import { SubscriptionModal } from './components/subscription/SubscriptionModal';
import { AuthModal } from './components/auth/AuthModal';
import { AdminPanel } from './components/admin/AdminPanel';
import { storageService, coinsToCash, formatCash, formatCoins } from './services/storageService';
import { fraudDetectionService } from './services/fraudDetectionService';
import { geoService } from './services/geoService';
import { adminService } from './services/adminService';
import { subscribeToUserDoc } from './services/firebase';
import { fapshiService } from './services/fapshiService';
import { subscriptionService } from './services/subscriptionService';
import { soundService } from './services/soundService';
import { advertiserService } from './services/advertiserService';
import confetti from 'canvas-confetti';
import {
  UserProfile,
  Task,
  PayoutTransaction,
  ActivityLedgerItem,
  ReferralUser,
  FraudSecurityReport,
  PaymentMethodType
} from './types';
import { BearLogo } from './components/common/BearLogo';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTabId>('landing');
  const [viewMode, setViewMode] = useState<'user' | 'admin'>('user');
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => storageService.getProfile());
  const [tasks, setTasks] = useState<Task[]>(() => storageService.getTasks());
  const [payouts, setPayouts] = useState<PayoutTransaction[]>(() => storageService.getPayouts());
  const [ledger, setLedger] = useState<ActivityLedgerItem[]>(() => storageService.getLedger());
  const [referrals, setReferrals] = useState<ReferralUser[]>(() => storageService.getReferrals());
  const [securityReport, setSecurityReport] = useState<FraudSecurityReport>(() => fraudDetectionService.getReport());
  const [geoInfo, setGeoInfo] = useState(() => geoService.getGeoInfo());
  
  // Modals state
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('bear_user_auth_status') === 'authenticated';
  });

  // Verify Admin clearance authorization - ONLY authenticated admin can access
  const isDefaultAdmin = isAuthenticated && profile.email?.trim().toLowerCase() === 'matutechrisan@gmail.com';
  const adminAuth = isAuthenticated && profile.email
    ? adminService.verifyAdminAccess(profile.email)
    : { authorized: false, role: 'USER' as const };
  const isAdmin = isAuthenticated && (isDefaultAdmin || (adminAuth.authorized && (adminAuth.role === 'ADMIN' || adminAuth.role === 'SUPER_ADMIN')));

  // On mount: check if visiting /admin URL directly
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      if (isAuthenticated && profile.email) {
        const auth = adminService.verifyAdminAccess(profile.email);
        if (auth.authorized && (auth.role === 'ADMIN' || auth.role === 'SUPER_ADMIN')) {
          setViewMode('admin');
          return;
        }
      }
      setViewMode('user');
      setActiveTab(isAuthenticated ? 'tasks' : 'landing');
      setForbiddenMessage('403 Forbidden: Administrative clearance required. Only authorized administrators can access the Admin Panel.');
      window.history.replaceState(null, '', '/');
    }
  }, [profile.email, isAuthenticated]);

  // Check for return from Fapshi gateway payment (subscriptions, deposits, or campaigns)
  useEffect(() => {
    try {
      // 1. Subscription return
      const pendingRaw = sessionStorage.getItem('pending_fapshi_trans');
      if (pendingRaw) {
        const pending = JSON.parse(pendingRaw);
        if (pending.transId && pending.plan) {
          fapshiService.checkStatus(pending.transId).then((res) => {
            if (res.status === 'SUCCESSFUL') {
              subscriptionService.subscribeToPlan(pending.plan, profile.id, 'CM');
              sessionStorage.removeItem('pending_fapshi_trans');
              soundService.playSuccess();
              confetti({
                particleCount: 90,
                spread: 80,
                origin: { y: 0.6 },
              });
            } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
              sessionStorage.removeItem('pending_fapshi_trans');
            }
          }).catch(() => {});
        }
      }

      // 2. Deposit return
      const pendingDepRaw = sessionStorage.getItem('pending_fapshi_deposit');
      if (pendingDepRaw) {
        const dep = JSON.parse(pendingDepRaw);
        if (dep.transId && dep.coins) {
          fapshiService.checkStatus(dep.transId).then((res) => {
            if (res.status === 'SUCCESSFUL') {
              storageService.depositFunds(dep.coins, 'mtn_momo', 'Fapshi Payment Gateway');
              setProfile(storageService.getProfile());
              setLedger(storageService.getLedger());
              sessionStorage.removeItem('pending_fapshi_deposit');
              soundService.playSuccess();
              confetti({
                particleCount: 100,
                spread: 85,
                origin: { y: 0.6 },
                colors: ['#D9822B', '#2D4739', '#FAF7F2', '#F4A261'],
              });
            } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
              sessionStorage.removeItem('pending_fapshi_deposit');
            }
          }).catch(() => {});
        }
      }

      // 3. Campaign in-place payment return
      const pendingCampRaw = sessionStorage.getItem('pending_fapshi_campaign');
      if (pendingCampRaw) {
        const camp = JSON.parse(pendingCampRaw);
        if (camp.transId && camp.campaignData) {
          fapshiService.checkStatus(camp.transId).then((res) => {
            if (res.status === 'SUCCESSFUL') {
              // Deposit coins to cover the campaign budget
              if (camp.coinsRequired) {
                storageService.depositFunds(camp.coinsRequired, 'mtn_momo', 'Fapshi Campaign Payment');
                storageService.deductAdCost(camp.coinsRequired, camp.campaignData.title, 'fapshi_live_camp');
              }
              advertiserService.createCampaign({
                ...camp.campaignData,
                status: 'PUBLISHED',
              });
              setProfile(storageService.getProfile());
              setLedger(storageService.getLedger());
              sessionStorage.removeItem('pending_fapshi_campaign');
              setActiveTab('campaigns');
              soundService.playSuccess();
              confetti({
                particleCount: 100,
                spread: 85,
                origin: { y: 0.6 },
              });
            } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
              sessionStorage.removeItem('pending_fapshi_campaign');
            }
          }).catch(() => {});
        }
      }

      // 4. Withdrawal checkout return
      const pendingWthRaw = sessionStorage.getItem('pending_fapshi_withdrawal');
      if (pendingWthRaw) {
        const wth = JSON.parse(pendingWthRaw);
        if (wth.transId) {
          fapshiService.checkWithdrawalStatus(wth.transId).then((res) => {
            if (res.status === 'SUCCESSFUL') {
              if (wth.payoutId) {
                storageService.processWithdrawal(wth.payoutId);
              }
              setProfile(storageService.getProfile());
              setLedger(storageService.getLedger());
              setPayouts(storageService.getPayouts());
              sessionStorage.removeItem('pending_fapshi_withdrawal');
              soundService.playSuccess();
              confetti({
                particleCount: 100,
                spread: 85,
                origin: { y: 0.6 },
                colors: ['#2D4739', '#D9822B', '#FAF7F2'],
              });
            } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
              sessionStorage.removeItem('pending_fapshi_withdrawal');
            }
          }).catch(() => {});
        }
      }
    } catch {}
  }, [profile.id]);

  // Detect Country by IP on mount & listen to geo changes
  useEffect(() => {
    geoService.detectCountryFromIp();
    const unsub = geoService.subscribe(setGeoInfo);
    return () => unsub();
  }, []);

  // Listen to live fraud detection events
  useEffect(() => {
    const unsubscribe = fraudDetectionService.subscribe((report) => {
      setSecurityReport(report);
      // Keep profile trust score synced
      setProfile((prev) => ({
        ...prev,
        trustScore: report.overallTrustScore,
      }));
    });
    return () => unsubscribe();
  }, []);

  // Listen to live database sync from Firestore for profile & coins (only for authenticated non-guest users)
  useEffect(() => {
    if (!isAuthenticated || !profile.email || !profile.id || profile.id.startsWith('usr_guest_')) return;
    const unsubscribe = subscribeToUserDoc(profile.id, (firestoreData) => {
      if (firestoreData && typeof firestoreData.coinsBalance === 'number') {
        setProfile((prev) => {
          if (firestoreData.coinsBalance !== prev.coinsBalance) {
            const updated = {
              ...prev,
              coinsBalance: firestoreData.coinsBalance,
              lifetimeCoinsEarned: firestoreData.lifetimeCoinsEarned ?? prev.lifetimeCoinsEarned,
              role: firestoreData.role ?? prev.role,
            };
            try {
              localStorage.setItem('bear_profile', JSON.stringify(updated));
            } catch {}
            storageService.updateProfile(updated);
            return updated;
          }
          return prev;
        });
      }
    });
    return () => unsubscribe();
  }, [isAuthenticated, profile.id, profile.email]);

  const handleCompleteTask = (taskId: string, rewardCoins: number, taskTitle: string, taskType: Task['type']) => {
    const res = storageService.completeTask(taskId, rewardCoins, taskTitle, taskType, profile.id);
    setProfile(res.profile);
    setLedger(res.ledger);
  };

  const handleClaimDailyStreak = (coins: number) => {
    const res = storageService.claimDailyStreak(coins);
    setProfile(res.profile);
    setLedger(res.ledger);
  };

  const handleRequestPayout = (
    method: PaymentMethodType,
    methodDetail: string,
    coins: number,
    riskScore: number
  ) => {
    const res = storageService.requestPayout(method, methodDetail, coins, riskScore);
    if (res.success && res.transaction) {
      setProfile(storageService.getProfile());
      setPayouts(storageService.getPayouts());
      setLedger(storageService.getLedger());
    }
  };

  const handleResetDemo = () => {
    storageService.resetDemoData();
    setProfile(storageService.getProfile());
    setTasks(storageService.getTasks());
    setPayouts(storageService.getPayouts());
    setLedger(storageService.getLedger());
  };

  const handleOpenAuth = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const handleAuthSuccess = (updatedProfile: UserProfile) => {
    storageService.updateProfile(updatedProfile);
    setProfile(updatedProfile);
    setIsAuthenticated(true);
    const auth = adminService.verifyAdminAccess(updatedProfile.email);
    if (auth.authorized && (auth.role === 'ADMIN' || auth.role === 'SUPER_ADMIN')) {
      setViewMode('admin');
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/admin');
      }
    } else {
      setViewMode('user');
      setActiveTab('tasks');
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/');
      }
    }
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setViewMode('user');
    try {
      localStorage.removeItem('bear_user_auth_status');
      localStorage.removeItem('bear_profile');
      localStorage.removeItem('bear_user_profile');
    } catch {}
    adminService.clearActiveAdmin();
    const guest = storageService.resetToGuestProfile();
    setProfile(guest);
    setActiveTab('landing');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
  };

  const handleOpenAdmin = () => {
    if (!isAuthenticated) {
      setAuthMode('signin');
      setShowAuthModal(true);
      return;
    }
    const auth = adminService.verifyAdminAccess(profile.email);
    if (auth.authorized && (auth.role === 'ADMIN' || auth.role === 'SUPER_ADMIN')) {
      setViewMode('admin');
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/admin');
      }
    } else {
      setForbiddenMessage('403 Forbidden: Administrative clearance required. Only authorized administrators can access /admin.');
    }
  };

  // If in Admin mode, render protected AdminPanel with server authorization
  if (viewMode === 'admin') {
    const auth = isAuthenticated && profile.email
      ? adminService.verifyAdminAccess(profile.email)
      : { authorized: false, role: 'USER' as const };

    if (!auth.authorized || (auth.role !== 'ADMIN' && auth.role !== 'SUPER_ADMIN')) {
      setViewMode('user');
      setActiveTab(isAuthenticated ? 'tasks' : 'landing');
      setForbiddenMessage('403 Forbidden: Administrative clearance required. Normal user accounts cannot access /admin.');
      return null;
    }
    return (
      <AdminPanel
        adminRole={auth.role}
        adminEmail={profile.email}
        onBackToApp={() => {
          setViewMode('user');
          if (typeof window !== 'undefined') {
            window.history.pushState(null, '', '/');
          }
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2825] flex flex-col font-sans selection:bg-[#E09F3E]/20 selection:text-[#7A4B13]">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        coinsBalance={profile.coinsBalance}
        xp={profile.xp}
        trustScore={securityReport.overallTrustScore}
        onResetDemo={handleResetDemo}
        onOpenSubscription={() => setShowSubscriptionModal(true)}
        onOpenAuth={handleOpenAuth}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
        isAdmin={isAdmin}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Forbidden Alert Message (for normal users attempting /admin access) */}
      {forbiddenMessage && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 text-xs text-red-900 font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            <span>{forbiddenMessage}</span>
            <button
              onClick={() => setForbiddenMessage(null)}
              className="ml-auto text-xs font-bold px-2 py-0.5 rounded bg-white border border-red-200 hover:bg-red-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Real-time automated fraud detection alerts banner (shown inside authenticated app) */}
      {activeTab !== 'landing' && (
        <FraudAlertBanner
          report={securityReport}
          onDismiss={(id) => fraudDetectionService.clearAlert(id)}
          onOpenSecurityHub={() => setActiveTab('security')}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {/* Public Landing Page View */}
        {activeTab === 'landing' && (
          <LandingView
            onGetStarted={() => handleOpenAuth('signup')}
            onSignIn={() => handleOpenAuth('signin')}
            onExploreDemo={() => setActiveTab('tasks')}
          />
        )}

        {/* Tasks Feed */}
        {activeTab === 'tasks' && (
          <TasksView
            tasks={tasks}
            profile={profile}
            onCompleteTask={handleCompleteTask}
            onClaimDailyStreak={handleClaimDailyStreak}
            onOpenPayouts={() => setActiveTab('payouts')}
          />
        )}

        {/* My Campaigns (Unified Platform) */}
        {activeTab === 'campaigns' && (
          <CampaignsView
            onCreateCampaign={() => setActiveTab('create_campaign')}
          />
        )}

        {/* Create Campaign (Unified Platform) */}
        {activeTab === 'create_campaign' && (
          <CreateCampaignView
            onBack={() => setActiveTab('campaigns')}
            onCampaignCreated={() => setActiveTab('campaigns')}
          />
        )}

        {/* Payouts & Finance */}
        {activeTab === 'payouts' && (
          <PayoutDashboardView
            profile={profile}
            payouts={payouts}
            ledger={ledger}
            onRequestPayout={handleRequestPayout}
            onRefreshData={() => {
              setProfile(storageService.getProfile());
              setPayouts(storageService.getPayouts());
              setLedger(storageService.getLedger());
            }}
          />
        )}

        {/* Referrals Hub */}
        {activeTab === 'referrals' && (
          <ReferralView
            profile={profile}
            referrals={referrals}
          />
        )}

        {/* Leaderboard Rankings */}
        {activeTab === 'leaderboard' && (
          <LeaderboardView />
        )}

        {/* Security & Fraud Protection */}
        {activeTab === 'security' && (
          <SecurityView
            report={securityReport}
            onClearAlert={(id: string) => fraudDetectionService.clearAlert(id)}
          />
        )}
      </main>

      {/* Footer info bar */}
      <footer className="border-t border-[#EBE3D5] bg-[#FAF7F2] py-6 text-xs text-[#8C8379]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BearLogo size={20} />
            <span className="font-semibold text-[#2C2825]">Bear Money</span>
            <span>· Calm Micro-tasks & Honest Cashouts</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <button
              onClick={() => setActiveTab('security')}
              className="hover:text-[#23382D] flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Fraud Protection Active ({securityReport.overallTrustScore}%)</span>
            </button>
            <span aria-hidden="true">·</span>
            <div className="flex items-center gap-1.5">
              <span>Currency:</span>
              <span className="font-semibold text-[#2C2825] bg-white border border-[#D5CBBF] rounded-lg px-2 py-0.5">
                {geoInfo.currency}
              </span>
            </div>
            <span aria-hidden="true">·</span>
            <span>1,000 Coins = {geoService.formatCoinsAsLocalCash(1000)}</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (only shown inside authenticated app) */}
      {activeTab !== 'landing' && (
        <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      )}

      {/* Subscription Plans Modal */}
      {showSubscriptionModal && (
        <SubscriptionModal
          onClose={() => setShowSubscriptionModal(false)}
          onSubscriptionUpdated={() => setProfile(storageService.getProfile())}
        />
      )}

      {/* Sign In / Sign Up Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        initialMode={authMode}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
