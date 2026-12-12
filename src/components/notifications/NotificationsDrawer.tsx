import React from 'react';
import { AppNotification, notificationService } from '../../services/notificationService';
import {
  Bell,
  X,
  CheckCheck,
  Flame,
  Coins,
  FileCheck,
  Megaphone,
  Info,
  Clock,
  ArrowRight
} from 'lucide-react';
import { NavTabId } from '../Navbar';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: NavTabId) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
}) => {
  const [notifications, setNotifications] = React.useState<AppNotification[]>(() =>
    notificationService.getNotifications()
  );

  React.useEffect(() => {
    const unsubscribe = notificationService.subscribe((list) => {
      setNotifications(list);
    });
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    notificationService.markAllAsRead();
  };

  const handleClickItem = (n: AppNotification) => {
    if (!n.isRead) {
      notificationService.markAsRead(n.id);
    }
    if (n.actionTab && onNavigateTab) {
      onNavigateTab(n.actionTab as NavTabId);
      onClose();
    }
  };

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / (1000 * 60));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'streak':
        return <Flame className="w-4 h-4 text-[#D9822B]" />;
      case 'reward':
        return <Coins className="w-4 h-4 text-[#D9822B]" />;
      case 'task':
        return <FileCheck className="w-4 h-4 text-[#2D4739]" />;
      case 'campaign':
        return <Megaphone className="w-4 h-4 text-[#2D4739]" />;
      case 'system':
      default:
        return <Info className="w-4 h-4 text-[#70675D]" />;
    }
  };

  return (
    <>
      {/* Backdrop for mobile */}
      <div
        className="fixed inset-0 bg-black/20 backdrop-blur-2xs z-40 sm:hidden"
        onClick={onClose}
      />

      <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-18 sm:top-full mt-2 sm:w-96 bg-white rounded-3xl shadow-2xl border border-[#E8E1D5] overflow-hidden z-50 animate-in fade-in zoom-in-95">
        {/* Header */}
      <div className="px-5 py-4 bg-[#FAF7F2] border-b border-[#EAE3D6] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#FAF0E1] text-[#D9822B] flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-sm text-[#23382D]">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D9822B] text-white">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#7A7167]">Activity & reward alerts</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-2 py-1 text-[11px] font-semibold text-[#8C6D2B] hover:text-[#23382D] hover:bg-[#F0EAE1] rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              title="Mark all as read"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Read all</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#7C746B] hover:text-[#23382D] hover:bg-[#F0EAE1] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="max-h-96 overflow-y-auto divide-y divide-[#F2ECE1]">
        {notifications.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#8C8379] flex items-center justify-center mx-auto">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#23382D]">You're all caught up!</p>
            <p className="text-[11px] text-[#7A7167]">No new alerts or task announcements.</p>
          </div>
        ) : (
          notifications.map((n) => {
            return (
              <div
                key={n.id}
                onClick={() => handleClickItem(n)}
                className={`p-4 transition-colors cursor-pointer flex items-start gap-3 relative ${
                  !n.isRead ? 'bg-[#FFFBF5] hover:bg-[#FFF6E9]' : 'hover:bg-[#FAF7F2]'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-[#FAF0E1] flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>

                <div className="flex-1 space-y-1 pr-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className={`text-xs ${
                        !n.isRead ? 'font-bold text-[#23382D]' : 'font-semibold text-[#4A4239]'
                      }`}
                    >
                      {n.title}
                    </h4>
                    <span className="text-[10px] text-[#8C8379] shrink-0 font-medium">
                      {formatTime(n.timestamp)}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#70675D] leading-relaxed">{n.message}</p>

                  {n.actionTab && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D9822B] hover:underline pt-0.5">
                      <span>View in {n.actionTab.charAt(0).toUpperCase() + n.actionTab.slice(1)}</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                {!n.isRead && (
                  <span className="w-2 h-2 rounded-full bg-[#D9822B] shrink-0 absolute right-3 top-4" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 bg-[#FAF7F2] border-t border-[#EAE3D6] text-center text-[10px] text-[#8C8379]">
        <span>Automated instant activity feed</span>
      </div>
    </div>
    </>
  );
};
