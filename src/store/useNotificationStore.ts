import { create } from 'zustand';
import type { Notification, NotificationSettings, NotificationType } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useUserStore } from './useUserStore';

const defaultNotificationSettings: NotificationSettings = {
  mention: true,
  reply: true,
  assignment: true,
  due_date: true,
  task_update: true,
  meeting: true,
  screenshot_annotation: true,
  favorite_update: true,
};

interface NotificationState {
  notifications: Notification[];
  isLoading: boolean;
  unreadCount: number;
  notificationsCleared: boolean;
  notificationSettings: NotificationSettings;
  init: () => Promise<void>;
  initNotificationSettings: () => Promise<void>;
  refreshFromStorage: () => Promise<void>;
  addNotification: (data: Omit<Notification, 'id' | 'read' | 'createdAt'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  markNotificationsCleared: () => void;
  clearAll: () => void;
  getUnreadCount: () => number;
  getFilteredNotifications: (type?: string) => Notification[];
  updateNotificationSetting: (key: keyof NotificationSettings, value: boolean) => Promise<void>;
  toggleNotificationType: (key: keyof NotificationSettings) => Promise<void>;
  refreshUnreadCount: () => void;
}

const mockNotifications: Notification[] = [
  {
    id: 'notif-1',
    type: 'mention',
    content: '李华 在批注中 @了 你',
    referenceId: 'ann-1',
    referenceType: 'annotation',
    read: false,
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1800000),
  },
  {
    id: 'notif-2',
    type: 'reply',
    content: '王芳 回复了你的批注',
    referenceId: 'ann-2',
    referenceType: 'annotation',
    read: false,
    userId: 'user-1',
    createdAt: new Date(Date.now() - 3600000),
  },
  {
    id: 'notif-3',
    type: 'assignment',
    content: '张明 指派给你一个新任务：优化首页加载速度',
    referenceId: 'task-1',
    referenceType: 'task',
    read: false,
    userId: 'user-4',
    createdAt: new Date(Date.now() - 7200000),
  },
  {
    id: 'notif-4',
    type: 'due_date',
    content: '任务 "设计新的用户中心页面" 将在明天到期',
    referenceId: 'task-2',
    referenceType: 'task',
    read: false,
    userId: 'user-3',
    createdAt: new Date(Date.now() - 86400000),
  },
  {
    id: 'notif-5',
    type: 'task_update',
    content: '任务 "完成支付流程对接" 已标记为完成',
    referenceId: 'task-4',
    referenceType: 'task',
    read: true,
    userId: 'user-1',
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 'notif-6',
    type: 'meeting',
    content: '会议 "数据后台需求讨论" 将在明天开始',
    referenceId: 'meeting-3',
    referenceType: 'meeting',
    read: true,
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1 * 86400000),
  },
  {
    id: 'notif-7',
    type: 'due_date',
    content: '任务 "618活动页面开发" 将在7天后到期',
    referenceId: 'task-7',
    referenceType: 'task',
    read: true,
    userId: 'user-2',
    createdAt: new Date(Date.now() - 1 * 86400000),
  },
];

const calculateUnreadCount = (settings: NotificationSettings) => {
  const { currentUser } = useUserStore.getState();
  const { notificationsCleared } = useNotificationStore.getState();
  if (notificationsCleared) {
    return () => 0;
  }
  return (notifications: Notification[]) => 
    notifications.filter(n => 
      n.userId === currentUser?.id && 
      !n.read && 
      settings[n.type as keyof NotificationSettings]
    ).length;
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  isLoading: true,
  unreadCount: 0,
  notificationsCleared: false,
  notificationSettings: defaultNotificationSettings,

  init: async () => {
    await get().initNotificationSettings();
    
    const cleared = await getStorage<boolean>(STORAGE_KEYS.NOTIFICATIONS_CLEARED, false);
    set({ notificationsCleared: cleared });
    
    if (cleared) {
      set({ notifications: [], isLoading: false, unreadCount: 0 });
      return;
    }
    
    const stored = await getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const { notificationSettings } = get();
    const calcUnread = calculateUnreadCount(notificationSettings);
    if (stored.length > 0) {
      set({ notifications: stored, isLoading: false, unreadCount: calcUnread(stored) });
    } else {
      await setStorage(STORAGE_KEYS.NOTIFICATIONS, mockNotifications);
      set({ notifications: mockNotifications, isLoading: false, unreadCount: calcUnread(mockNotifications) });
    }
  },

  initNotificationSettings: async () => {
    const stored = await getStorage<NotificationSettings>(
      STORAGE_KEYS.NOTIFICATION_SETTINGS,
      defaultNotificationSettings
    );
    const mergedSettings = { ...defaultNotificationSettings, ...stored };
    set({ notificationSettings: mergedSettings });
  },

  addNotification: (data) => {
    const { notificationSettings } = get();
    const typeKey = data.type as keyof NotificationSettings;
    
    if (!notificationSettings[typeKey]) {
      return;
    }

    if (get().notificationsCleared) {
      set({ notificationsCleared: false });
      setStorage(STORAGE_KEYS.NOTIFICATIONS_CLEARED, false);
    }

    const newNotification: Notification = {
      ...data,
      id: generateId(),
      read: false,
      createdAt: new Date(),
    };

    const updated = [newNotification, ...get().notifications];
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ notifications: updated, unreadCount: calcUnread(updated) });
    setStorage(STORAGE_KEYS.NOTIFICATIONS, updated);

    if (typeof chrome !== 'undefined' && chrome.notifications) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '/icons/icon48.svg',
        title: 'CollabNote',
        message: data.content,
      });
    }
  },

  markAsRead: (id) => {
    const updated = get().notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
    const { notificationSettings } = get();
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ notifications: updated, unreadCount: calcUnread(updated) });
    setStorage(STORAGE_KEYS.NOTIFICATIONS, updated);
  },

  markAllAsRead: () => {
    const { currentUser } = useUserStore.getState();
    const updated = get().notifications.map(n =>
      n.userId === currentUser?.id ? { ...n, read: true } : n
    );
    const { notificationSettings } = get();
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ notifications: updated, unreadCount: calcUnread(updated) });
    setStorage(STORAGE_KEYS.NOTIFICATIONS, updated);
  },

  markNotificationsCleared: () => {
    set({ notificationsCleared: true });
    setStorage(STORAGE_KEYS.NOTIFICATIONS_CLEARED, true);
  },

  clearAll: () => {
    const { currentUser } = useUserStore.getState();
    const updated = get().notifications.filter(n => n.userId !== currentUser?.id);
    const { notificationSettings } = get();
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ notifications: updated, unreadCount: calcUnread(updated) });
    setStorage(STORAGE_KEYS.NOTIFICATIONS, updated);
    get().markNotificationsCleared();
  },

  getUnreadCount: () => {
    if (get().notificationsCleared) {
      return 0;
    }
    const { currentUser } = useUserStore.getState();
    const { notificationSettings } = get();
    return get().notifications.filter(n => 
      n.userId === currentUser?.id && 
      !n.read && 
      notificationSettings[n.type as keyof NotificationSettings]
    ).length;
  },

  refreshFromStorage: async () => {
    const cleared = await getStorage<boolean>(STORAGE_KEYS.NOTIFICATIONS_CLEARED, false);
    set({ notificationsCleared: cleared });
    
    if (cleared) {
      set({ notifications: [], unreadCount: 0, isLoading: false });
      return;
    }
    
    const stored = await getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const { notificationSettings } = get();
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ notifications: stored, unreadCount: calcUnread(stored), isLoading: false });
  },

  getFilteredNotifications: (type) => {
    if (get().notificationsCleared) {
      return [];
    }
    const { currentUser } = useUserStore.getState();
    const { notificationSettings } = get();
    return get().notifications
      .filter(n => {
        const matchesUser = n.userId === currentUser?.id;
        const matchesType = !type || n.type === type;
        const matchesSettings = notificationSettings[n.type as keyof NotificationSettings];
        return matchesUser && matchesType && matchesSettings;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  updateNotificationSetting: async (key, value) => {
    const newSettings = { ...get().notificationSettings, [key]: value };
    set({ notificationSettings: newSettings });
    await setStorage(STORAGE_KEYS.NOTIFICATION_SETTINGS, newSettings);
    get().refreshUnreadCount();
  },

  toggleNotificationType: async (key) => {
    const newValue = !get().notificationSettings[key];
    await get().updateNotificationSetting(key, newValue);
  },

  refreshUnreadCount: () => {
    const { notificationSettings, notifications, notificationsCleared } = get();
    if (notificationsCleared) {
      set({ unreadCount: 0 });
      return;
    }
    const calcUnread = calculateUnreadCount(notificationSettings);
    set({ unreadCount: calcUnread(notifications) });
  },
}));
