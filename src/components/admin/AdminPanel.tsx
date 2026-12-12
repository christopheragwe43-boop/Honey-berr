import React, { useState, useEffect } from 'react';
import { AdminTabId, UserRole } from '../../types/admin';
import { adminService } from '../../services/adminService';
import { AdminLayout } from './AdminLayout';
import { AdminDashboardView } from './AdminDashboardView';
import { AdminUsersView } from './AdminUsersView';
import { AdminCampaignsView } from './AdminCampaignsView';
import { AdminTasksView } from './AdminTasksView';
import { AdminWatchAdsView } from './AdminWatchAdsView';
import { AdminSpecialOffersView } from './AdminSpecialOffersView';
import { AdminWithdrawalsView } from './AdminWithdrawalsView';
import { AdminLedgerView } from './AdminLedgerView';
import { AdminFinancesView } from './AdminFinancesView';
import { AdminReportsView } from './AdminReportsView';
import { AdminSettingsView } from './AdminSettingsView';
import { AdminAuditLogView } from './AdminAuditLogView';

interface AdminPanelProps {
  adminRole: UserRole;
  adminEmail: string;
  onBackToApp: () => void;
  onSignOut: () => void;
  initialTab?: AdminTabId;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminRole,
  adminEmail,
  onBackToApp,
  onSignOut,
  initialTab = 'dashboard',
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab);
  const [campaignFilter, setCampaignFilter] = useState<string | undefined>(undefined);
  const [withdrawalFilter, setWithdrawalFilter] = useState<string | undefined>(undefined);

  // Synchronize authenticated admin identity with service layer immediately and on change
  if (adminEmail) {
    adminService.setActiveAdminEmail(adminEmail);
  }

  useEffect(() => {
    if (adminEmail) {
      adminService.setActiveAdminEmail(adminEmail);
    }
  }, [adminEmail]);

  const handleNavigateTab = (tab: AdminTabId, filter?: string) => {
    if (tab === 'campaigns' && filter) {
      setCampaignFilter(filter);
    }
    if (tab === 'withdrawals' && filter) {
      setWithdrawalFilter(filter);
    }
    setActiveTab(tab);
  };

  return (
    <AdminLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      adminRole={adminRole}
      adminEmail={adminEmail}
      onBackToApp={onBackToApp}
      onSignOut={onSignOut}
    >
      {activeTab === 'dashboard' && (
        <AdminDashboardView onNavigateTab={handleNavigateTab} />
      )}
      {activeTab === 'users' && <AdminUsersView />}
      {activeTab === 'campaigns' && (
        <AdminCampaignsView initialFilter={campaignFilter} />
      )}
      {activeTab === 'tasks' && <AdminTasksView />}
      {activeTab === 'watch_ads' && <AdminWatchAdsView />}
      {activeTab === 'special_offers' && <AdminSpecialOffersView />}
      {activeTab === 'withdrawals' && (
        <AdminWithdrawalsView initialFilter={withdrawalFilter} />
      )}
      {activeTab === 'ledger' && <AdminLedgerView />}
      {activeTab === 'finances' && <AdminFinancesView />}
      {activeTab === 'reports' && <AdminReportsView />}
      {activeTab === 'settings' && <AdminSettingsView />}
      {activeTab === 'audit_log' && <AdminAuditLogView />}
    </AdminLayout>
  );
};
