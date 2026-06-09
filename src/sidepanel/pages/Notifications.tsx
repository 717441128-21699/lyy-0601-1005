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
} from 'lucide-react';
import type { Notification, NotificationType } from '../../types';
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
];

const getNotificationIcon = (type: NotificationType) => {
  const config: Record<NotificationType, { icon: React.ElementType; color: string }> = {
    mention: { icon: AtSign, color: 'text-accent-500' },
    reply: { icon: MessageSquare, color: 'text-primary-400' },
    assignment: { icon: UserPlus, color: 'text-primary-500' },
    due_date: { icon: Clock, color: 'text-warning-500' },
    task_update: { icon: CheckCircle, color: 'text-success-500' },
    meeting: { icon: Video, color: 'text-accent-400' },
  };
  return config[type];
};

export const Notifications: React.FC = () => {
  const { notifications, getFilteredNotifications, markAsRead, markAllAsRead, clearAll, getUnreadCount, init, unreadCount } = useNotificationStore();
  const { currentUser } = useUserStore();

  const [filterType, setFilterType] = React.useState<NotificationType | 'all'>('all');
  const [showAll, setShowAll] = React.useState(false);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && changes['collabnote_notifications']) {
        init();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [init]);

  const filtered = React.useMemo(() => {
    const type = filterType === 'all' ? undefined : filterType;
    return getFilteredNotifications(type);
  }, [notifications, filterType, getFilteredNotifications]);

  const displayNotifications = showAll ? filtered : filtered.slice(0, 10);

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
