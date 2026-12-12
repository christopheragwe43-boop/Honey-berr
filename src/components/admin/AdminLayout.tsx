import React, { useState } from 'react';
import { BearLogo } from '../common/BearLogo';
import { AdminTabId, UserRole } from '../../types/admin';
import {
  LayoutDashboard,
  Users,
  Megaphone,
  CheckSquare,
  Video,
  Gift,
  CreditCard,
  BookOpen,
  DollarSign,
  BarChart3,
  Settings,
  ShieldAlert,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Bell,
  Clock,
  Sparkles,
  ExternalLink
} from 'lucide-react';

interface AdminLayoutProps {
  activeTab: AdminTabId;
  setActiveTab: (tab: AdminTabId) => void;
  adminRole: UserRole;
  adminEmail: string;
  onBackToApp: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  setActiveTab,
  adminRole,
  adminEmail,
  onBackToApp,
  onSignOut,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AdminTabId; label: string; icon: any; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'watch_ads', label: 'Watch Ads', icon: Video },
    { id: 'special_offers', label: 'Special Offers', icon: Gift },
    { id: 'withdrawals', label: 'Withdrawals', icon: CreditCard },
    { id: 'ledger', label: 'Honey Coin Ledger', icon: BookOpen },
    { id: 'finances', label: 'Finances', icon: DollarSign },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'audit_log', label: 'Audit Log', icon: ShieldAlert },
  ];

  const handleNavSelect = (id: AdminTabId) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#2C2825] flex flex-col lg:flex-row font-sans selection:bg-[#E09F3E]/20">
      {/* Mobile Top Header */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#FAF7F2] border-b border-[#E2D9CC] px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <BearLogo size={28} />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-base text-[#23382D]">bear money</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#2D4739] text-[#FAF7F2] tracking-wider uppercase">
                Admin
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onBackToApp}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#DDD5C7] text-[#4A4239] flex items-center gap-1 cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>App</span>
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl border border-[#DDD5C7] bg-white text-[#4A4239] cursor-pointer shadow-2xs"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex">
          <div className="w-72 bg-[#FAF7F2] h-full flex flex-col p-4 shadow-2xl border-r border-[#E2D9CC] animate-in slide-in-from-left">
            <div className="flex items-center justify-between pb-4 border-b border-[#EBE3D6]">
              <div className="flex items-center gap-2">
                <BearLogo size={28} />
                <span className="font-display font-bold text-base text-[#23382D]">Admin Panel</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#23382D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-2.5 flex items-center gap-2 text-xs text-[#70675D]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Role: <strong className="text-[#23382D]">{adminRole}</strong></span>
            </div>

            <nav className="flex-1 overflow-y-auto space-y-1 py-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavSelect(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#2D4739] text-[#FAF7F2] shadow-2xs font-bold'
                        : 'text-[#5C534A] hover:bg-white hover:text-[#23382D]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#EBE3D6] space-y-2">
              <button
                onClick={onBackToApp}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white border border-[#DDD5C7] text-xs font-semibold text-[#23382D] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Bear Money</span>
              </button>
              <button
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#FAF7F2] border-r border-[#E2D9CC] flex-col shrink-0 min-h-screen sticky top-0 h-screen">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#EAE2D5]">
          <div className="flex items-center gap-3">
            <BearLogo size={32} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg text-[#23382D] tracking-tight">
                  bear money
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#2D4739] text-[#FAF7F2]">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-[#7A7167]">Operations & Economics Hub</p>
            </div>
          </div>

          <div className="mt-4 p-2.5 rounded-xl bg-white border border-[#E8DFD2] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <div className="leading-tight">
                <div className="font-bold text-[#23382D] text-[11px] truncate max-w-[120px]">{adminEmail}</div>
                <div className="text-[10px] text-[#8C8379] font-medium">{adminRole}</div>
              </div>
            </div>
            <ShieldCheck className="w-4 h-4 text-[#2D4739]" />
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#9C9287] px-3 py-1">
            Administration
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#2D4739] text-[#FAF7F2] shadow-2xs font-bold'
                    : 'text-[#5C534A] hover:bg-white hover:text-[#23382D]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#F4A261]' : 'text-[#8C8379]'}`} />
                  <span>{item.label}</span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-[#EAE2D5] space-y-2 bg-[#F6F2EB]">
          <button
            onClick={onBackToApp}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold text-[#23382D] hover:bg-[#FAF7F2] transition-all cursor-pointer shadow-2xs hover:border-[#2D4739]"
          >
            <div className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4 text-[#2D4739]" />
              <span>Back to Bear Money</span>
            </div>
            <span className="text-[10px] text-[#786F66]">User App</span>
          </button>

          <button
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#8C8379] hover:text-red-700 hover:bg-red-50/80 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto">
        {/* Top Operational Bar */}
        <header className="sticky top-0 z-30 bg-[#F5F2EB]/95 backdrop-blur-md border-b border-[#E2D9CC] px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-[#23382D] capitalize">
              {activeTab.replace('_', ' ')}
            </h1>
            <p className="text-[11px] text-[#7A7167]">
              Authoritative Bear Money Administrative Workspace
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onBackToApp}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#DDD5C7] text-xs font-semibold text-[#23382D] hover:bg-[#FAF7F2] transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#2D4739]" />
              <span>Back to Bear Money</span>
            </button>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
};
