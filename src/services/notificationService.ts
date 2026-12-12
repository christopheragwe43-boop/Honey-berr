/**
 * Bear Money — In-App Notifications Service
 * Manages user alerts, task updates, streak bonuses, and campaign notifications.
 */

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  isRead: boolean;
  type: 'reward' | 'streak' | 'task' | 'system' | 'campaign';
  actionTab?: string;
}

const STORAGE_KEY_NOTIFICATIONS = 'bear_notifications';

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-system-schedule',
    title: 'Bi-Weekly Cashouts Schedule',
    message: 'Direct disbursements are processed every Wednesday and Saturday via Mobile Money, PayPal & crypto.',
    timestamp: Date.now(),
    isRead: false,
    type: 'system',
    actionTab: 'payouts',
  },
];

class NotificationService {
  private notifications: AppNotification[];
  private listeners: ((notifications: AppNotification[]) => void)[] = [];

  constructor() {
    this.notifications = this.load();
  }

  private load(): AppNotification[] {
    if (typeof window === 'undefined') return INITIAL_NOTIFICATIONS;
    try {
      const data = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
      if (data) {
        const list: AppNotification[] = JSON.parse(data);
        return list.filter((n) => !n.id.startsWith('notif-1') && !n.id.startsWith('notif-2') && !n.id.startsWith('notif-3'));
      }
      return INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(this.notifications));
    } catch {}
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l([...this.notifications]));
  }

  public getNotifications(): AppNotification[] {
    return [...this.notifications];
  }

  public getUnreadCount(): number {
    return this.notifications.filter((n) => !n.isRead).length;
  }

  public markAsRead(id: string) {
    this.notifications = this.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    this.save();
  }

  public markAllAsRead() {
    this.notifications = this.notifications.map((n) => ({ ...n, isRead: true }));
    this.save();
  }

  public addNotification(notification: Omit<AppNotification, 'id' | 'timestamp' | 'isRead'>) {
    const newItem: AppNotification = {
      ...notification,
      id: 'notif-' + Date.now(),
      timestamp: Date.now(),
      isRead: false,
    };
    this.notifications = [newItem, ...this.notifications];
    this.save();
  }

  public clearNotification(id: string) {
    this.notifications = this.notifications.filter((n) => n.id !== id);
    this.save();
  }

  public subscribe(listener: (notifications: AppNotification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }
}

export const notificationService = new NotificationService();
