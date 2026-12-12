import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { AdminUserRecord, UserAccountStatus, UserRole } from '../../types/admin';
import { formatCoins, formatCoinsAsCash } from '../../services/storageService';
import {
  Search,
  Filter,
  UserCheck,
  UserX,
  Shield,
  Coins,
  History,
  AlertTriangle,
  X,
  CheckCircle2,
  Calendar,
  Globe,
  Sliders,
  DollarSign,
  ArrowUpRight,
  Sparkles,
  UserPlus,
  Crown,
  Trophy,
  Wallet,
  TrendingUp,
  ArrowDownUp
} from 'lucide-react';

export const AdminUsersView: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'weekly' | 'monthly' | 'yearly' | 'lifetime' | 'balance' | 'name'>('weekly');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);

  // Balance adjustment modal state
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustError, setAdjustError] = useState<string | null>(null);

  // Suspend modal state
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState<string>('');
  const [suspendError, setSuspendError] = useState<string | null>(null);

  // Add User / Admin modal state
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('USER');
  const [newUserCountry, setNewUserCountry] = useState('Cameroon');
  const [addUserError, setAddUserError] = useState<string | null>(null);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadUsers = () => {
    try {
      let list = adminService.getUsers({
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? (statusFilter as UserAccountStatus) : undefined,
        role: roleFilter !== 'all' ? (roleFilter as UserRole) : undefined,
        country: countryFilter !== 'all' ? countryFilter : undefined,
      });

      // Sort users with Weekly Earnings as the default protagonist
      list.sort((a, b) => {
        if (sortBy === 'weekly') {
          return (b.weeklyCoinsEarned || 0) - (a.weeklyCoinsEarned || 0);
        }
        if (sortBy === 'monthly') {
          return (b.monthlyCoinsEarned || 0) - (a.monthlyCoinsEarned || 0);
        }
        if (sortBy === 'yearly') {
          return (b.yearlyCoinsEarned || 0) - (a.yearlyCoinsEarned || 0);
        }
        if (sortBy === 'lifetime') {
          return (b.lifetimeCoinsEarned || 0) - (a.lifetimeCoinsEarned || 0);
        }
        if (sortBy === 'balance') {
          return (b.coinsBalance || 0) - (a.coinsBalance || 0);
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        return 0;
      });

      setUsers(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [search, statusFilter, roleFilter, countryFilter, sortBy]);

  const handleOpenUserDetails = (userId: string) => {
    try {
      const details = adminService.getUserDetails(userId);
      setSelectedUser(details);
    } catch (e: any) {
      setNotification({ type: 'error', message: e.message || 'Failed to load details' });
    }
  };

  const handleAdjustBalance = (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustError(null);

    const delta = parseInt(adjustAmount, 10);
    if (isNaN(delta) || delta === 0) {
      setAdjustError('Please specify a non-zero integer coin amount (+ or -).');
      return;
    }
    if (!adjustReason.trim()) {
      setAdjustError('A mandatory reason is strictly required for financial ledger adjustment.');
      return;
    }

    try {
      const updatedUser = adminService.adjustUserBalance(
        selectedUser.user.id,
        delta,
        adjustReason.trim(),
        'admin'
      );
      setNotification({
        type: 'success',
        message: `Successfully adjusted balance by ${delta > 0 ? '+' : ''}${delta} Honey Coins. Ledger entry & audit log recorded.`,
      });
      setAdjustModalOpen(false);
      setAdjustAmount('');
      setAdjustReason('');
      handleOpenUserDetails(updatedUser.id);
      loadUsers();
    } catch (err: any) {
      setAdjustError(err.message || 'Adjustment failed');
    }
  };

  const handleSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    setSuspendError(null);

    if (!suspendReason.trim()) {
      setSuspendError('Please enter a valid justification reason for suspension.');
      return;
    }

    try {
      const updated = adminService.suspendUser(selectedUser.user.id, suspendReason.trim(), 'admin');
      setNotification({
        type: 'success',
        message: `User ${updated.name} has been suspended. Audit trail recorded.`,
      });
      setSuspendModalOpen(false);
      setSuspendReason('');
      handleOpenUserDetails(updated.id);
      loadUsers();
    } catch (err: any) {
      setSuspendError(err.message || 'Suspension failed');
    }
  };

  const handleUnsuspend = () => {
    if (!confirm(`Reactivate account for ${selectedUser.user.name}?`)) return;
    try {
      const updated = adminService.unsuspendUser(selectedUser.user.id, 'admin');
      setNotification({
        type: 'success',
        message: `User ${updated.name} is now reinstated to Active status.`,
      });
      handleOpenUserDetails(updated.id);
      loadUsers();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Reinstatement failed' });
    }
  };

  const handleToggleRole = (userRecord: AdminUserRecord) => {
    const isCurrentlyAdmin = userRecord.role === 'ADMIN' || userRecord.role === 'SUPER_ADMIN';
    const targetRole: UserRole = isCurrentlyAdmin ? 'USER' : 'ADMIN';

    if (userRecord.email.toLowerCase() === 'matutechrisan@gmail.com' && isCurrentlyAdmin) {
      alert('The primary administrator account cannot be demoted.');
      return;
    }

    if (!confirm(`Change role for ${userRecord.name} (${userRecord.email}) to ${targetRole}?`)) {
      return;
    }

    try {
      const updated = adminService.updateUserRole(
        userRecord.id,
        targetRole,
        `Role adjusted to ${targetRole} by admin`,
        'admin'
      );
      setNotification({
        type: 'success',
        message: `Clearance for ${updated.name} updated to ${targetRole}.`,
      });
      handleOpenUserDetails(updated.id);
      loadUsers();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Role adjustment failed' });
    }
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserError(null);

    if (!newUserName.trim()) {
      setAddUserError('Name is required.');
      return;
    }
    if (!newUserEmail.trim() || !newUserEmail.includes('@')) {
      setAddUserError('Valid email address is required.');
      return;
    }

    try {
      const added = adminService.addAdminUser(
        {
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          role: newUserRole,
          country: newUserCountry,
        },
        'admin'
      );
      setNotification({
        type: 'success',
        message: `Successfully created user "${added.name}" with role ${added.role}.`,
      });
      setAddUserModalOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserRole('USER');
      loadUsers();
    } catch (err: any) {
      setAddUserError(err.message || 'Failed to add user.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between shadow-sm animate-in fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-red-50 border border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-700" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs font-bold p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary KPI Banner: Weekly Protagonist & Separated Balances across all filtered users */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Main Protagonist Card: Weekly Total */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1C3327] via-[#233F30] to-[#2D4739] text-white border border-emerald-900 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>Protagonist · This Week</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-800/80 text-emerald-200 border border-emerald-600/40">
              Active
            </span>
          </div>
          <div className="my-2">
            <div className="font-display font-black text-2xl text-white">
              {users.reduce((acc, u) => acc + Math.round(((u.weeklyCoinsEarned || 0) / 1000) * 600), 0).toLocaleString()} FCFA
            </div>
            <div className="text-xs font-bold text-amber-300">
              {users.reduce((acc, u) => acc + (u.weeklyCoinsEarned || 0), 0).toLocaleString()} Coins
            </div>
          </div>
          <div className="text-[10px] text-emerald-200/80 pt-1 border-t border-emerald-800/60">
            Sum of individual weekly earnings
          </div>
        </div>

        {/* Monthly Total */}
        <div className="p-4 rounded-2xl bg-white border border-[#E8DFD2] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379] flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#D9822B]" />
              <span>This Month</span>
            </span>
          </div>
          <div className="my-2">
            <div className="font-display font-bold text-xl text-[#23382D]">
              {users.reduce((acc, u) => acc + Math.round(((u.monthlyCoinsEarned || 0) / 1000) * 600), 0).toLocaleString()} FCFA
            </div>
            <div className="text-xs font-bold text-[#D9822B]">
              {users.reduce((acc, u) => acc + (u.monthlyCoinsEarned || 0), 0).toLocaleString()} Coins
            </div>
          </div>
          <div className="text-[10px] text-[#8C8379] pt-1 border-t border-[#F2ECE1]">
            Accrued across active month
          </div>
        </div>

        {/* Yearly Total */}
        <div className="p-4 rounded-2xl bg-white border border-[#E8DFD2] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379] flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-[#2D4739]" />
              <span>This Year</span>
            </span>
          </div>
          <div className="my-2">
            <div className="font-display font-bold text-xl text-[#23382D]">
              {users.reduce((acc, u) => acc + Math.round(((u.yearlyCoinsEarned || 0) / 1000) * 600), 0).toLocaleString()} FCFA
            </div>
            <div className="text-xs font-bold text-[#2D4739]">
              {users.reduce((acc, u) => acc + (u.yearlyCoinsEarned || 0), 0).toLocaleString()} Coins
            </div>
          </div>
          <div className="text-[10px] text-[#8C8379] pt-1 border-t border-[#F2ECE1]">
            Accrued YTD
          </div>
        </div>

        {/* Total Lifetime Earned (Separated from Current Balance) */}
        <div className="p-4 rounded-2xl bg-[#FFFBF5] border border-[#E8CD96] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C5D19] flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-[#D9822B]" />
              <span>Total Lifetime Earned</span>
            </span>
          </div>
          <div className="my-2">
            <div className="font-display font-bold text-xl text-[#23382D]">
              {users.reduce((acc, u) => acc + Math.round(((u.lifetimeCoinsEarned || 0) / 1000) * 600), 0).toLocaleString()} FCFA
            </div>
            <div className="text-xs font-bold text-[#8C5D19]">
              {users.reduce((acc, u) => acc + (u.lifetimeCoinsEarned || 0), 0).toLocaleString()} Coins
            </div>
          </div>
          <div className="text-[10px] text-[#8C8379] pt-1 border-t border-[#F2ECE1]">
            Cumulative rewards accrued
          </div>
        </div>

        {/* Total in Current Balance (Separated from Lifetime Earned) */}
        <div className="p-4 rounded-2xl bg-[#F4F9F6] border border-emerald-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Users' Current Balance</span>
            </span>
          </div>
          <div className="my-2">
            <div className="font-display font-bold text-xl text-emerald-900">
              {users.reduce((acc, u) => acc + Math.round(((u.coinsBalance || 0) / 1000) * 600), 0).toLocaleString()} FCFA
            </div>
            <div className="text-xs font-bold text-emerald-700">
              {users.reduce((acc, u) => acc + (u.coinsBalance || 0), 0).toLocaleString()} Coins
            </div>
          </div>
          <div className="text-[10px] text-emerald-800/80 pt-1 border-t border-emerald-200/60">
            Active liquid unspent funds
          </div>
        </div>
      </div>

      {/* Header and Filter Controls */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#23382D]">Individual Users Earnings Directory</h2>
            <p className="text-xs text-[#7A7167]">
              Inspect each member's weekly, monthly, yearly, and lifetime earnings alongside their current balances.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold text-[#8C8379] px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8DFD2]">
              {users.length} Users Found
            </span>
            <button
              onClick={() => {
                setAddUserError(null);
                setAddUserModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D4739] hover:bg-[#23382D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add User / Admin</span>
            </button>
          </div>
        </div>

        {/* Filter & Sort Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search user, email, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          {/* Sort By (Weekly Protagonist Default) */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-amber-300 font-bold text-xs text-[#23382D] focus:outline-none focus:border-[#2D4739] cursor-pointer"
            >
              <option value="weekly">👑 Sort: Weekly Earnings (Protagonist)</option>
              <option value="monthly">📅 Sort: Monthly Earnings</option>
              <option value="yearly">🗓️ Sort: Yearly Earnings</option>
              <option value="lifetime">🏆 Sort: Total Lifetime Earned</option>
              <option value="balance">💳 Sort: Current Wallet Balance</option>
              <option value="name">Sort: Name (A-Z)</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="SUSPENDED">Suspended Accounts</option>
            <option value="DISABLED">Disabled Accounts</option>
          </select>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="USER">User (Standard)</option>
            <option value="ADMIN">Admin</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>

          {/* Country Filter */}
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E0D7C9] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
          >
            <option value="all">All Countries</option>
            <option value="Cameroon">Cameroon</option>
            <option value="Nigeria">Nigeria</option>
            <option value="Ghana">Ghana</option>
            <option value="United States">United States</option>
            <option value="Global">Global</option>
          </select>
        </div>
      </div>

      {/* User Table (Responsive scroll with all earnings columns) */}
      <div className="bg-white rounded-3xl border border-[#E8DFD2] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E8DFD2] text-[11px] font-bold text-[#70675D] uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">User</th>
                <th className="py-3.5 px-3">Country / Role</th>
                <th className="py-3.5 px-3 text-right bg-emerald-50/70 border-x border-emerald-100/80">
                  <span className="inline-flex items-center gap-1 text-emerald-900 font-extrabold">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                    <span>Earned This Week</span>
                  </span>
                </th>
                <th className="py-3.5 px-3 text-right">Earned This Month</th>
                <th className="py-3.5 px-3 text-right">Earned This Year</th>
                <th className="py-3.5 px-3 text-right bg-amber-50/40">Total Lifetime Earned</th>
                <th className="py-3.5 px-3 text-right bg-emerald-50/40 border-l border-emerald-100/50">Current Balance</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-[#8C8379]">
                    No users match the selected query.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const weeklyCoins = u.weeklyCoinsEarned || 0;
                  const weeklyXaf = Math.round((weeklyCoins / 1000) * 600);
                  const monthlyCoins = u.monthlyCoinsEarned || 0;
                  const monthlyXaf = Math.round((monthlyCoins / 1000) * 600);
                  const yearlyCoins = u.yearlyCoinsEarned || 0;
                  const yearlyXaf = Math.round((yearlyCoins / 1000) * 600);
                  const lifetimeCoins = u.lifetimeCoinsEarned || 0;
                  const lifetimeXaf = Math.round((lifetimeCoins / 1000) * 600);
                  const balanceCoins = u.coinsBalance || 0;
                  const balanceXaf = Math.round((balanceCoins / 1000) * 600);

                  return (
                    <tr key={u.id} className="hover:bg-[#FFFDF9] transition-colors">
                      {/* User Info */}
                      <td className="py-3 px-4 sm:px-6">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold text-xs shrink-0">
                            {u.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-[#23382D] text-xs flex items-center gap-1.5">
                              <span>{u.name}</span>
                              {u.role === 'ADMIN' && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-[#2D4739] text-white font-bold">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#7A7167]">
                              {u.email}
                              {u.phone && <span className="ml-1 text-[#8C8379]">· {u.phone}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Country & Role */}
                      <td className="py-3 px-3">
                        <div className="text-[#554E46] flex items-center gap-1 font-medium">
                          <Globe className="w-3 h-3 text-[#8C8379]" />
                          <span>{u.country || 'Global'}</span>
                        </div>
                        <div className="text-[10px] text-[#8C8379]">{u.role}</div>
                      </td>

                      {/* MAIN PROTAGONIST: Earned This Week */}
                      <td className="py-3 px-3 text-right bg-emerald-50/50 border-x border-emerald-100/60">
                        <div className="inline-block px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold text-xs">
                          {weeklyXaf.toLocaleString()} FCFA
                        </div>
                        <div className="text-[10px] font-bold text-emerald-700 mt-0.5">
                          {weeklyCoins.toLocaleString()} HC
                        </div>
                      </td>

                      {/* Earned This Month */}
                      <td className="py-3 px-3 text-right">
                        <div className="font-bold text-[#23382D]">
                          {monthlyXaf.toLocaleString()} FCFA
                        </div>
                        <div className="text-[10px] text-[#8C8379]">
                          {monthlyCoins.toLocaleString()} HC
                        </div>
                      </td>

                      {/* Earned This Year */}
                      <td className="py-3 px-3 text-right">
                        <div className="font-bold text-[#23382D]">
                          {yearlyXaf.toLocaleString()} FCFA
                        </div>
                        <div className="text-[10px] text-[#8C8379]">
                          {yearlyCoins.toLocaleString()} HC
                        </div>
                      </td>

                      {/* Total Lifetime Earned (Separated from Balance) */}
                      <td className="py-3 px-3 text-right bg-amber-50/30">
                        <div className="font-bold text-[#704612]">
                          {lifetimeXaf.toLocaleString()} FCFA
                        </div>
                        <div className="text-[10px] text-[#A6783A] font-medium">
                          {lifetimeCoins.toLocaleString()} HC
                        </div>
                      </td>

                      {/* Current Wallet Balance (Separated from Lifetime Earned) */}
                      <td className="py-3 px-3 text-right bg-emerald-50/30 border-l border-emerald-100/50">
                        <div className="font-bold text-emerald-900">
                          {balanceXaf.toLocaleString()} FCFA
                        </div>
                        <div className="text-[10px] text-emerald-700 font-semibold">
                          {balanceCoins.toLocaleString()} HC
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : u.status === 'SUSPENDED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 sm:px-6 text-right">
                        <button
                          onClick={() => handleOpenUserDetails(u.id)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-[#DDD5C7] text-xs font-semibold text-[#2D4739] hover:bg-[#FAF7F2] transition-colors cursor-pointer shadow-2xs"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* USER DETAILS DRAWER / MODAL */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-2xs flex justify-end animate-in fade-in">
          <div className="w-full max-w-xl bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#E2D9CC] animate-in slide-in-from-right">
            {/* Header */}
            <div className="p-5 border-b border-[#EAE2D5] bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center font-bold text-sm">
                  {selectedUser.user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#23382D]">
                    {selectedUser.user.name}
                  </h3>
                  <p className="text-xs text-[#7A7167]">{selectedUser.user.email} · ID: {selectedUser.user.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-xl text-[#8C8379] hover:text-[#23382D] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Complete Earnings Breakdown & Separated Balance */}
              <div className="space-y-3">
                {/* Hero Protagonist: Weekly Earnings */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1C3327] via-[#233F30] to-[#2D4739] text-white border border-emerald-900 shadow-sm relative overflow-hidden flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                      <Crown className="w-4 h-4 text-amber-300" />
                      <span>👑 Main Protagonist · This Week's Earnings</span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display font-black text-2xl text-white">
                        {Math.round(((selectedUser.user.weeklyCoinsEarned || 0) / 1000) * 600).toLocaleString()} FCFA
                      </span>
                      <span className="text-xs font-bold text-amber-300">
                        ({(selectedUser.user.weeklyCoinsEarned || 0).toLocaleString()} HC)
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-200/80 mt-0.5">
                      Accrued during active weekday earning window (Mon - Fri)
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-800 text-emerald-200 border border-emerald-600/40 shrink-0">
                    Protagonist
                  </span>
                </div>

                {/* 4 Separated Financial Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* This Month */}
                  <div className="p-3 rounded-2xl bg-white border border-[#E8DFD2] space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379] flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#D9822B]" />
                      <span>This Month</span>
                    </div>
                    <div className="font-display font-bold text-base text-[#23382D]">
                      {Math.round(((selectedUser.user.monthlyCoinsEarned || 0) / 1000) * 600).toLocaleString()} FCFA
                    </div>
                    <div className="text-[10px] text-[#D9822B] font-semibold">
                      {(selectedUser.user.monthlyCoinsEarned || 0).toLocaleString()} HC
                    </div>
                  </div>

                  {/* This Year */}
                  <div className="p-3 rounded-2xl bg-white border border-[#E8DFD2] space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8379] flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-[#2D4739]" />
                      <span>This Year</span>
                    </div>
                    <div className="font-display font-bold text-base text-[#23382D]">
                      {Math.round(((selectedUser.user.yearlyCoinsEarned || 0) / 1000) * 600).toLocaleString()} FCFA
                    </div>
                    <div className="text-[10px] text-[#2D4739] font-semibold">
                      {(selectedUser.user.yearlyCoinsEarned || 0).toLocaleString()} HC
                    </div>
                  </div>

                  {/* Total Lifetime Earned (Separated from Current Balance) */}
                  <div className="p-3 rounded-2xl bg-[#FFFBF5] border border-[#E8CD96] space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C5D19] flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-[#D9822B]" />
                      <span>Lifetime Earned</span>
                    </div>
                    <div className="font-display font-bold text-base text-[#23382D]">
                      {Math.round(((selectedUser.user.lifetimeCoinsEarned || 0) / 1000) * 600).toLocaleString()} FCFA
                    </div>
                    <div className="text-[10px] text-[#8C5D19] font-semibold">
                      {(selectedUser.user.lifetimeCoinsEarned || 0).toLocaleString()} HC
                    </div>
                    <div className="text-[9px] text-[#A6783A]">
                      {selectedUser.user.completedTasksCount || 0} tasks done
                    </div>
                  </div>

                  {/* Current Balance (Separated from Lifetime Earned) */}
                  <div className="p-3 rounded-2xl bg-[#F4F9F6] border border-emerald-200 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1">
                      <Wallet className="w-3 h-3 text-emerald-700" />
                      <span>Current Balance</span>
                    </div>
                    <div className="font-display font-bold text-base text-emerald-900">
                      {Math.round(((selectedUser.user.coinsBalance || 0) / 1000) * 600).toLocaleString()} FCFA
                    </div>
                    <div className="text-[10px] text-emerald-700 font-bold">
                      {(selectedUser.user.coinsBalance || 0).toLocaleString()} HC
                    </div>
                    <div className="text-[9px] text-emerald-800/80">
                      Liquid unspent wallet
                    </div>
                  </div>
                </div>
              </div>

              {/* Status and Attributes */}
              <div className="p-4 rounded-2xl bg-white border border-[#E8DFD2] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Account Role</span>
                  <span className="font-bold text-[#23382D]">{selectedUser.user.role}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Account Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedUser.user.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {selectedUser.user.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Detected Country</span>
                  <span className="font-semibold text-[#23382D]">{selectedUser.user.country || 'Global'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Platform XP</span>
                  <span className="font-bold text-[#D9822B]">{(selectedUser.user.xp || 0).toLocaleString()} XP</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Gift Card Raffle Tickets</span>
                  <span className="font-bold text-emerald-700">{selectedUser.user.raffleTickets || 0} Tickets</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7167]">Fraud Screening Standing</span>
                  <span className="font-bold text-emerald-700">{selectedUser.user.trustScore}% Clean</span>
                </div>
                {selectedUser.user.suspendReason && (
                  <div className="pt-2 border-t border-[#F0E8DD] text-red-800 font-medium">
                    Suspension reason: "{selectedUser.user.suspendReason}"
                  </div>
                )}
              </div>

              {/* Administrative Actions */}
              <div className="p-4 rounded-2xl bg-[#FFFBF5] border border-[#EFE3D1] space-y-3">
                <div className="text-xs font-bold text-[#23382D] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#D9822B]" />
                  <span>Administrative Actions</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setAdjustModalOpen(true)}
                    className="py-2.5 px-3 rounded-xl bg-[#2D4739] text-[#FAF7F2] text-xs font-bold hover:bg-[#23382D] transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#F4A261]" />
                    <span>Adjust Balance</span>
                  </button>

                  {selectedUser.user.status === 'SUSPENDED' ? (
                    <button
                      onClick={handleUnsuspend}
                      className="py-2.5 px-3 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Unsuspend User</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setSuspendModalOpen(true)}
                      className="py-2.5 px-3 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Suspend User</span>
                    </button>
                  )}
                </div>

                {/* Role Management (Admin Clearance Grant / Revoke) */}
                <div className="pt-2 border-t border-[#EFE3D1]">
                  <button
                    onClick={() => handleToggleRole(selectedUser.user)}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                      selectedUser.user.role === 'ADMIN' || selectedUser.user.role === 'SUPER_ADMIN'
                        ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>
                      {selectedUser.user.role === 'ADMIN' || selectedUser.user.role === 'SUPER_ADMIN'
                        ? 'Revoke Admin Clearance (Set as USER)'
                        : 'Grant Admin Clearance (Add as ADMIN)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* User Campaigns */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-[#23382D]">Campaigns Created ({selectedUser.campaigns.length})</h4>
                {selectedUser.campaigns.length === 0 ? (
                  <p className="text-xs text-[#8C8379] italic p-3 bg-white rounded-xl border border-[#E8DFD2]">
                    No campaigns created by this user yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.campaigns.map((c: any) => (
                      <div key={c.id} className="p-3 bg-white rounded-xl border border-[#E8DFD2] flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#23382D]">{c.title}</div>
                          <div className="text-[11px] text-[#7A7167]">{c.type} · Budget: {c.budget} {c.currency}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF0E1] text-[#D9822B]">
                          {c.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BALANCE ADJUSTMENT MODAL */}
      {adjustModalOpen && selectedUser && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-[#E2D9CC] space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#D9822B]">
                  <Coins className="w-5 h-5" />
                </span>
                <h3 className="font-display font-bold text-base text-[#23382D]">Adjust Honey Coins</h3>
              </div>
              <button onClick={() => setAdjustModalOpen(false)} className="p-1 rounded text-[#8C8379]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#70675D]">
              Administrative financial adjustment for <strong>{selectedUser.user.name}</strong>.
              All adjustments automatically append an <code>ADMIN_ADJUSTMENT</code> entry to the ledger and write to the immutable audit log.
            </p>

            {adjustError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs font-semibold">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleAdjustBalance} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-1">
                  Coins Delta (+ for credit, - for debit)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="e.g. 500 or -200"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-bold focus:outline-none focus:border-[#2D4739]"
                    required
                  />
                </div>
                <div className="text-[11px] text-[#7A7167] mt-1 flex items-center justify-between">
                  <span>Local Currency Value:</span>
                  <span className="font-bold text-[#8A5016]">
                    ≈ {Math.round((Math.abs(Number(adjustAmount) || 0) / 1000) * 600).toLocaleString()} FCFA
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-1">
                  Mandatory Audit Reason
                </label>
                <textarea
                  placeholder="State clear operational reason for adjustment (e.g. Compensating for verification outage, dispute settlement)..."
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] h-20"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#7A7167] hover:bg-[#EAE2D5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#2D4739] text-white hover:bg-[#23382D] shadow-xs cursor-pointer"
                >
                  Execute Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUSPEND USER MODAL */}
      {suspendModalOpen && selectedUser && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-red-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-red-100 text-red-700">
                  <UserX className="w-5 h-5" />
                </span>
                <h3 className="font-display font-bold text-base text-red-900">Suspend Account</h3>
              </div>
              <button onClick={() => setSuspendModalOpen(false)} className="p-1 rounded text-[#8C8379]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#70675D]">
              Suspending <strong>{selectedUser.user.name}</strong> will prevent them from accessing tasks, creating campaigns, or requesting withdrawals.
            </p>

            {suspendError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs font-semibold">
                {suspendError}
              </div>
            )}

            <form onSubmit={handleSuspend} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#23382D] mb-1">
                  Justification Reason
                </label>
                <textarea
                  placeholder="Provide reason for suspension (e.g. Terms violation, bot detected, suspicious KYC)..."
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-red-600 h-20"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSuspendModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#7A7167]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-red-700 text-white hover:bg-red-800 shadow-xs cursor-pointer"
                >
                  Confirm Suspension
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD USER / ADMIN MODAL */}
      {addUserModalOpen && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-[#E2D9CC] space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#FAF0E1] text-[#2D4739]">
                  <UserPlus className="w-5 h-5" />
                </span>
                <h3 className="font-display font-bold text-base text-[#23382D]">Add User / Admin Account</h3>
              </div>
              <button onClick={() => setAddUserModalOpen(false)} className="p-1 rounded text-[#8C8379] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#70675D]">
              Provision a new Bear Money account or assign administrative clearance. Accounts created as <strong>ADMIN</strong> can access the Admin Panel.
            </p>

            {addUserError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs font-semibold">
                {addUserError}
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#4A4239] mb-1">
                  Full Name / Display Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kwame Mensah"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A4239] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="user@example.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A4239] mb-1">
                    Authorization Role
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-semibold focus:outline-none focus:border-[#2D4739] cursor-pointer"
                  >
                    <option value="USER">USER (Standard Member)</option>
                    <option value="ADMIN">ADMIN (Full Access)</option>
                    <option value="SUPPORT">SUPPORT (Helpdesk)</option>
                    <option value="FINANCE">FINANCE (Payouts)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A4239] mb-1">
                    Country
                  </label>
                  <select
                    value={newUserCountry}
                    onChange={(e) => setNewUserCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#DDD5C7] text-xs font-medium focus:outline-none focus:border-[#2D4739] cursor-pointer"
                  >
                    <option value="Cameroon">Cameroon</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="Ghana">Ghana</option>
                    <option value="Senegal">Senegal</option>
                    <option value="United States">United States</option>
                    <option value="Global">Global</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddUserModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#7A7167]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#2D4739] text-white hover:bg-[#23382D] shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
