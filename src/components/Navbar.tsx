import React, { useState, useEffect, useRef } from 'react';
import { BearLogo } from './common/BearLogo';
import { formatCoins, formatCash, coinsToCash } from '../services/storageService';
import { subscriptionService } from '../services/subscriptionService';
import { geoService } from '../services/geoService';
import { notificationService } from '../services/notificationService';
import { NotificationsDrawer } from './notifications/NotificationsDrawer';
import {
  Sparkles,
  Trophy,
  Users,
  CreditCard,
  Crown,
  Zap,
  Bell,
  Menu,
  X,
  CheckCircle2,
  LogIn,
  LogOut,
  Globe,
  ArrowRight,
  Megaphone,
  PlusCircle,
  Layers,
  LayoutDashboard
} from 'lucide-react';

export type NavTabId =
  | 'landing'
  | 'tasks'
  | 'campaigns'
  | 'create_campaign'
  | 'payouts'
  | 'referrals'
  | 'leaderboard'
  | 'security';

interface NavbarProps {
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  coinsBalance: number;
  xp?: number;
  trustScore?: number;
  onResetDemo: () => void;
  onOpenSubscription?: () => void;
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
  isAuthenticated?: boolean;
  onSignOut?: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  coinsBalance,
  xp,
  trustScore,
  onResetDemo,
  onOpenSubscription,
  onOpenAuth,
  isAuthenticated = true,
  onSignOut,
  isAdmin = false,
  onOpenAdmin,
}) => {
  const isLanding = activeTab === 'landing';
  const currentPlan = subscriptionService.getUserSubscriptionPlan();
  const [geo, setGeo] = useState(() => geoService.getGeoInfo());
  const [balanceBump, setBalanceBump] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState<number>(() =>
    notificationService.getUnreadCount()
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = geoService.subscribe(setGeo);
    return unsub;
  }, []);

  // Sync unread notification count real-time
  useEffect(() => {
    const unsubscribe = notificationService.subscribe(() => {
      setUnreadNotifsCount(notificationService.getUnreadCount());
    });
    return () => unsubscribe();
  }, []);

  // Trigger brief bounce animation whenever balance changes
  useEffect(() => {
    setBalanceBump(true);
    const timer = setTimeout(() => setBalanceBump(false), 800);
    return () => clearTimeout(timer);
  }, [coinsBalance]);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Authenticated navigation items — NO "Welcome Page"
  const dashboardNavItems: { id: NavTabId; label: string; icon: any; hasDot?: boolean }[] = [
    { id: 'tasks', label: 'Tasks', icon: Sparkles },
    { id: 'campaigns', label: 'My Campaigns', icon: Megaphone },
    { id: 'payouts', label: 'Payouts', icon: CreditCard },
    { id: 'referrals', label: 'Referrals', icon: Users },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  const handleNavClick = (tabId: NavTabId) => {
    setActiveTab(tabId);
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#EBE3D5] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between relative">
        {/* Brand */}
        <div
          onClick={() => setActiveTab(isLanding ? 'landing' : 'tasks')}
          className="flex items-center gap-3 cursor-pointer select-none group"
        >
          <div className="transition-transform group-hover:scale-105 duration-200">
            <BearLogo size={36} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-lg tracking-tight text-[#23382D]">
                bear money
              </span>
              <span className="hidden sm:inline text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#2D4739]/10 text-[#2D4739]">
                Live
              </span>
            </div>
            <p className="text-[11px] text-[#786F66] hidden md:block">
              calm micro-tasks · real-time cash
            </p>
          </div>
        </div>

        {/* Center Navigation */}
        {isLanding ? (
          <nav className="hidden md:flex items-center gap-2">
            <button
              onClick={() => handleNavClick('tasks')}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-xl text-[#554E46] hover:text-[#23382D] hover:bg-white/80 transition-all flex items-center gap-1.5 cursor-pointer border border-transparent hover:border-[#E8E1D5]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D9822B]" />
              <span>Explore Tasks Demo</span>
            </button>
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-1 bg-[#F0EAE1] p-1 rounded-xl border border-[#E3DBD0]">
            {dashboardNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#23382D] shadow-xs'
                      : 'text-[#6C635B] hover:text-[#23382D] hover:bg-white/50'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#2D4739]' : 'text-[#8C8379]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right Side Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isLanding ? (
            /* Public Landing Mode Controls: Sign In & Get Started actions */
            <>
              {onOpenAuth && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenAuth('signin')}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4A4239] hover:text-[#23382D] hover:bg-white/80 transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => onOpenAuth('signup')}
                    className="px-4 py-2 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-semibold hover:bg-[#23382D] active:scale-97 transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F4A261]" />
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Authenticated App Dashboard Controls: Create Campaign, Plan Pill & Coins Balance Pill */
            <>
              {/* Quick Create Campaign Button in desktop nav */}
              <button
                onClick={() => setActiveTab('create_campaign')}
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D4739] text-white text-xs font-semibold hover:bg-[#23382D] transition-all cursor-pointer shadow-2xs active:scale-98"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#F4A261]" />
                <span>Create Campaign</span>
              </button>

              {/* Admin Panel Entry (Only visible to authenticated ADMIN) */}
              {isAuthenticated && isAdmin && onOpenAdmin && (
                <button
                  onClick={onOpenAdmin}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#2D4739] text-[#2D4739] text-xs font-bold hover:bg-[#FAF7F2] transition-all cursor-pointer shadow-2xs"
                  title="Switch to Bear Money Admin Workspace"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#D9822B]" />
                  <span>Admin Panel</span>
                </button>
              )}

              {/* In-App Notifications Bell (Navigation) */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setIsNotificationsOpen(!isNotificationsOpen);
                    setIsMenuOpen(false);
                  }}
                  className={`relative p-2 rounded-xl border transition-all cursor-pointer shadow-2xs flex items-center justify-center ${
                    isNotificationsOpen
                      ? 'bg-[#FAF0E1] border-[#E8CD96] text-[#D9822B]'
                      : 'border-[#E6DFD3] bg-white hover:bg-[#FAF7F2] text-[#4A4239]'
                  }`}
                  aria-label="View notifications"
                  title="Notifications"
                >
                  <Bell className="w-4.5 h-4.5 text-[#4A4239]" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D9822B] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                      {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                    </span>
                  )}
                </button>

                {/* Notifications Drawer */}
                <NotificationsDrawer
                  isOpen={isNotificationsOpen}
                  onClose={() => setIsNotificationsOpen(false)}
                  onNavigateTab={(tab) => {
                    setActiveTab(tab);
                    setIsNotificationsOpen(false);
                  }}
                />
              </div>

              {/* Earnings / Balance Indicator */}
              <div
                onClick={() => setActiveTab('payouts')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-white cursor-pointer transition-all duration-300 shadow-xs ${
                  balanceBump
                    ? 'border-[#D9822B] bg-[#FFF8EB] scale-102 ring-2 ring-[#D9822B]/20'
                    : 'border-[#E6DFD3] hover:border-[#D5CBBF]'
                }`}
                title="Click to open Payout Dashboard"
              >
                <div className="w-6 h-6 rounded-lg bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold text-xs shrink-0">
                  🍯
                </div>
                <div className="text-left">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display font-bold text-sm text-[#23382D]">
                      {formatCoins(coinsBalance)}
                    </span>
                    <span className="text-[10px] text-[#7A7167]">coins</span>
                  </div>
                  <div className="text-[10px] font-semibold text-[#8B6E32]">
                    ≈ {formatCash(coinsToCash(coinsBalance))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Hamburger Menu Trigger */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-xl border border-[#D5CBBF] bg-white hover:bg-[#FAF7F2] text-[#4A4239] transition-colors cursor-pointer shadow-xs"
              aria-label="Toggle navigation menu"
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Dropdown Menu Drawer */}
            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-[#EAE3D6] p-3 space-y-3 z-50 animate-in fade-in zoom-in-95">
                {/* Account Header */}
                {!isLanding && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D6] space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#23382D]">Current Plan</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          currentPlan === 'PREMIUM'
                            ? 'bg-[#FAF0E1] text-[#D9822B] border border-[#E8CD96]'
                            : currentPlan === 'PLUS'
                            ? 'bg-[#E8F0EA] text-[#2D4739] border border-emerald-300'
                            : 'bg-[#EFE9DF] text-[#6E665D]'
                        }`}>
                          {currentPlan}
                        </span>
                      </div>
                      {typeof xp === 'number' && (
                        <span className="text-[11px] font-bold text-[#D9822B] flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#F4A261]" />
                          <span>{xp.toLocaleString()} XP</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#70675D] pt-1">
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#8B6E32]" />
                        <span>Currency:</span>
                      </div>
                      <span className="font-semibold text-[#2C2825] bg-white border border-[#D5CBBF] rounded-md px-2 py-0.5 text-[10px]">
                        {geo.currency} ({geo.currencySymbol})
                      </span>
                    </div>
                  </div>
                )}

                {/* Navigation Items (Authenticated App Mode: NO "Welcome Page") */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379] px-2 py-1">
                    Navigation
                  </div>

                  {dashboardNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#FAF0E1] text-[#D9822B]'
                            : 'text-[#4A4239] hover:bg-[#FAF7F2] hover:text-[#23382D]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </div>
                      </button>
                    );
                  })}

                  {/* Create Campaign inside Hamburger Drawer */}
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      setActiveTab('create_campaign');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer mt-1 ${
                      activeTab === 'create_campaign'
                        ? 'bg-[#D9822B] text-white'
                        : 'text-[#2D4739] bg-[#E8F0EA] hover:bg-[#D9E7DC]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <PlusCircle className="w-4 h-4" />
                      <span>Create Campaign</span>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/90 text-[#2D4739] px-2 py-0.5 rounded-full border border-[#C6D8CC]">
                      New
                    </span>
                  </button>

                  {/* Notifications inside Hamburger Drawer */}
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      setIsNotificationsOpen(true);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2] hover:text-[#23382D] transition-colors cursor-pointer mt-1"
                  >
                    <div className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-[#8C8379]" />
                      <span>Notifications</span>
                    </div>
                    {unreadNotifsCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D9822B] text-white">
                        {unreadNotifsCount} new
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#8C8379]">All caught up</span>
                    )}
                  </button>

                  {/* Admin Panel Link (Only visible to authenticated ADMIN) */}
                  {!isLanding && isAuthenticated && isAdmin && onOpenAdmin && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onOpenAdmin();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-white bg-[#2D4739] hover:bg-[#23382D] transition-colors cursor-pointer mt-1 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <LayoutDashboard className="w-4 h-4 text-[#F4A261]" />
                        <span>Admin Panel</span>
                      </div>
                      <span className="text-[9px] uppercase font-bold tracking-wider bg-white/20 px-1.5 py-0.5 rounded">
                        Workspace
                      </span>
                    </button>
                  )}
                </div>

                {/* Subscriptions & Auth Actions */}
                <div className="pt-2 border-t border-[#EAE3D6] space-y-2">
                  {!isLanding && onOpenSubscription && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onOpenSubscription();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Crown className="w-3.5 h-3.5 text-[#F4A261]" />
                        <span>Manage Subscription</span>
                      </div>
                      <span className="text-[10px] text-[#E8CD96]">
                        {geo.isCfaZone ? '550 XAF' : '$2.00 USD'}
                      </span>
                    </button>
                  )}

                  {!isAuthenticated && onOpenAuth && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onOpenAuth('signin');
                        }}
                        className="py-2 px-3 rounded-xl border border-[#D5CBBF] text-xs font-semibold text-[#4A4239] hover:bg-[#FAF7F2] transition-colors cursor-pointer text-center"
                      >
                        Sign In
                      </button>
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onOpenAuth('signup');
                        }}
                        className="py-2 px-3 rounded-xl bg-[#D9822B] text-white text-xs font-semibold hover:bg-[#C27324] transition-colors cursor-pointer text-center shadow-xs"
                      >
                        Sign Up
                      </button>
                    </div>
                  )}

                  {isAuthenticated && onSignOut && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full py-2 px-3 rounded-xl border border-[#E8E1D5] hover:bg-[#FAF7F2] text-xs font-semibold text-[#7A7167] hover:text-[#C96E56] transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
