import React from 'react';
import {
  Bell,
  AtSign,
  MessageSquare,
  UserPlus,
  Clock,
  CheckCircle,
  Video,
  Check,
  Trash2,
  MoreHorizontal,
  Settings,
  X,
  ImagePlus,
  Star,
} from 'lucide-react';
import type { Notification, NotificationType, NotificationSettings } from '../../types';
import { useNotificationStore } from '../../store/useNotificationStore';
import { useUserStore } from '../../store/useUserStore';
import { Card, CardBody } from '../../components/Card';
import { Button, IconButton } from '../../components/Button';
import { formatDate } from '../../utils/date';
import clsx from 'clsx';

const notificationTypes: { value: NotificationType | 'all'; label: string; icon: React.ElementType }[] = [
  { value: 'all', label: '全部', icon: Bell },
  { value: 'mention', label: '@提及', icon: AtSign },
  { value: 'reply', label: '回复', icon: MessageSquare },
  { value: 'assignment', label: '指派', icon: UserPlus },
  { value: 'due_date', label: '到期', icon: Clock },
  { value: 'task_update', label: '任务更新', icon: CheckCircle },
  { value: 'meeting', label: '会议', icon: Video },
  { value: 'screenshot_annotation', label: '截图', icon: ImagePlus },
  { value: 'favorite_update', label: '收藏', icon: Star },
];

const getNotificationIcon = (type: NotificationType) => {
  const config: Record<NotificationType, { icon: React.ElementType; color: string }> = {
    mention: { icon: AtSign, color: 'text-accent-500' },
    reply: { icon: MessageSquare, color: 'text-primary-400' },
    assignment: { icon: UserPlus, color: 'text-primary-500' },
    due_date: { icon: Clock, color: 'text-warning-500' },
    task_update: { icon: CheckCircle, color: 'text-success-500' },
    meeting: { icon: Video, color: 'text-accent-400' },
    screenshot_annotation: { icon: ImagePlus, color: 'text-purple-400' },
    favorite_update: { icon: Star, color: 'text-yellow-400' },
  };
  return config[type];
};

const notificationSettingItems: { key: keyof NotificationSettings; label: string; description: string; icon: React.ElementType; color: string }[] = [
  { key: 'mention', label: '@提及', description: '当有人在批注中@你时收到提醒', icon: AtSign, color: 'text-accent-500' },
  { key: 'reply', label: '回复', description: '当有人回复你的批注时收到提醒', icon: MessageSquare, color: 'text-primary-400' },
  { key: 'assignment', label: '任务指派', description: '当有人给你指派任务时收到提醒', icon: UserPlus, color: 'text-primary-500' },
  { key: 'due_date', label: '到期提醒', description: '当任务即将到期时收到提醒', icon: Clock, color: 'text-warning-500' },
  { key: 'task_update', label: '任务更新', description: '当你关注的任务状态更新时收到提醒', icon: CheckCircle, color: 'text-success-500' },
  { key: 'meeting', label: '会议提醒', description: '当会议即将开始时收到提醒', icon: Video, color: 'text-accent-400' },
  { key: 'screenshot_annotation', label: '截图标注', description: '当有人在你的截图上添加标注时收到提醒', icon: ImagePlus, color: 'text-purple-400' },
  { key: 'favorite_update', label: '收藏更新', description: '当你收藏的内容有更新时收到提醒', icon: Star, color: 'text-yellow-400' },
];

export const Notifications: React.FC = () => {
  const { 
    notifications, 
    getFilteredNotifications, 
    markAsRead, 
    markAllAsRead, 
    clearAll, 
    refreshFromStorage, 
    unreadCount,
    notificationSettings,
    toggleNotificationType,
  } = useNotificationStore();

  const [filterType, setFilterType] = React.useState<NotificationType | 'all'>('all');
  const [showAll, setShowAll] = React.useState(false);
  const [showSettings, setShowSettings] = React.useState(false);

  React.useEffect(() => {
    refreshFromStorage();
  }, [refreshFromStorage]);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && (changes['collabnote_notifications'] || changes['collabnote_notifications_cleared'])) {
        refreshFromStorage();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [refreshFromStorage]);

  const filtered = React.useMemo(() => {
    const type = filterType === 'all' ? undefined : filterType;
    return getFilteredNotifications(type);
  }, [notifications, filterType, getFilteredNotifications, notificationSettings]);

  const displayNotifications = showAll ? filtered : filtered.slice(0, 10);

  const handleToggleSetting = async (key: keyof NotificationSettings) => {
    await toggleNotificationType(key);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-dark-700/50 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-white">提醒中心</h2>
            {unreadCount > 0 && (
              <span className="bg-danger-500 text-white text-xs font-medium px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <IconButton size="sm" onClick={() => setShowSettings(true)} title="提醒设置">
              <Settings size={14} className="text-dark-300" />
            </IconButton>
            {unreadCount > 0 && (
              <Button size="xs" variant="secondary" onClick={markAllAsRead}>
                <Check size={12} className="mr-1" />
                全部已读
              </Button>
            )}
            <IconButton size="sm" onClick={clearAll} title="清空全部">
              <Trash2 size={14} className="text-danger-500" />
            </IconButton>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {notificationTypes.map(type => {
            const Icon = type.icon;
            return (
              <button
                key={type.value}
                onClick={() => setFilterType(type.value)}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0',
                  filterType === type.value
                    ? 'bg-primary-500 text-white'
                    : 'bg-dark-700/50 text-dark-400 hover:bg-dark-700'
                )}
              >
                <Icon size={12} />
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Bell size={48} className="text-dark-600 mb-3" />
            <p className="text-dark-400 text-sm">暂无提醒</p>
            <p className="text-dark-500 text-xs mt-1">有新的动态会在这里显示</p>
          </div>
        ) : (
          <>
            {displayNotifications.map((notification, index) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                style={{ animationDelay: `${index * 20}ms` }}
                onMarkAsRead={() => markAsRead(notification.id)}
              />
            ))}
            {filtered.length > 10 && !showAll && (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setShowAll(true)}
              >
                查看更多 ({filtered.length - 10})
              </Button>
            )}
            {showAll && (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setShowAll(false)}
              >
                收起
              </Button>
            )}
          </>
        )}
      </div>

      {showSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-dark-800 rounded-2xl w-full max-w-md shadow-2xl animate-slide-up max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
              <h3 className="font-display text-lg font-bold text-white">提醒规则设置</h3>
              <IconButton size="sm" onClick={() => setShowSettings(false)}>
                <X size={16} />
              </IconButton>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {notificationSettingItems.map((item) => {
                const Icon = item.icon;
                const isEnabled = notificationSettings[item.key];
                return (
                  <Card key={item.key}>
                    <CardBody className="p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={clsx(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            isEnabled ? 'bg-primary-500/20' : 'bg-dark-700'
                          )}>
                            <Icon size={18} className={isEnabled ? item.color : 'text-dark-500'} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={clsx(
                              'text-sm font-medium',
                              isEnabled ? 'text-white' : 'text-dark-500'
                            )}>
                              {item.label}
                            </p>
                            <p className="text-xs text-dark-500 mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleToggleSetting(item.key)}
                          className={clsx(
                            'w-11 h-6 rounded-full relative transition-colors flex-shrink-0',
                            isEnabled ? 'bg-primary-500' : 'bg-dark-600'
                          )}
                        >
                          <div className={clsx(
                            'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all',
                            isEnabled ? 'right-0.5' : 'left-0.5'
                          )} />
                        </button>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>

            <div className="p-4 border-t border-dark-700/50">
              <Button className="w-full" onClick={() => setShowSettings(false)}>
                完成
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface NotificationItemProps {
  notification: Notification;
  style?: React.CSSProperties;
  onMarkAsRead: () => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  style,
  onMarkAsRead,
}) => {
  const { icon: Icon, color } = getNotificationIcon(notification.type);

  return (
    <Card
      className={clsx(
        'animate-fade-in animate-stagger cursor-pointer',
        !notification.read && 'bg-dark-700/30',
        notification.read && 'opacity-70'
      )}
      style={style}
      onClick={() => !notification.read && onMarkAsRead()}
    >
      <CardBody className="p-3">
        <div className="flex items-start gap-3">
          <div className={clsx(
            'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
            !notification.read ? 'bg-primary-500/20' : 'bg-dark-700'
          )}>
            <Icon size={16} className={color} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className={clsx(
                'text-sm',
                !notification.read ? 'text-white font-medium' : 'text-dark-300'
              )}>
                {notification.content}
              </p>
              <div className="flex items-center gap-0.5 flex-shrink-0">
                {!notification.read && (
                  <div className="w-2 h-2 rounded-full bg-primary-500" />
                )}
              </div>
            </div>
            <p className="text-xs text-dark-500 mt-1">
              {formatDate(notification.createdAt)}
            </p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};
