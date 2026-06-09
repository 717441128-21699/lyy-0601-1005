import React from 'react';
import {
  MessageSquare,
  CheckSquare,
  Camera,
  Calendar,
  Star,
  Bell,
  Settings,
  Plus,
  FileText,
} from 'lucide-react';
import type { PageType } from '../../types';
import { useNotificationStore } from '../../store/useNotificationStore';
import clsx from 'clsx';

interface SidebarNavProps {
  activePage: PageType;
  onPageChange: (page: PageType) => void;
  onQuickAction: (action: 'annotation' | 'task' | 'screenshot' | 'meeting') => void;
}

const navItems: { id: PageType; label: string; icon: React.ElementType }[] = [
  { id: 'annotations', label: '侧边批注', icon: MessageSquare },
  { id: 'tasks', label: '任务卡片', icon: CheckSquare },
  { id: 'screenshots', label: '截图标注', icon: Camera },
  { id: 'meetings', label: '会议摘要', icon: Calendar },
  { id: 'favorites', label: '收藏夹', icon: Star },
  { id: 'activities', label: '协作记录', icon: FileText },
  { id: 'notifications', label: '提醒中心', icon: Bell },
  { id: 'settings', label: '团队设置', icon: Settings },
];

const quickActions = [
  { id: 'annotation' as const, label: '新建批注', icon: MessageSquare },
  { id: 'task' as const, label: '新建任务', icon: CheckSquare },
  { id: 'screenshot' as const, label: '截图', icon: Camera },
  { id: 'meeting' as const, label: '开始会议', icon: Calendar },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activePage,
  onPageChange,
  onQuickAction,
}) => {
  const unreadCount = useNotificationStore(state => state.unreadCount);
  const refreshNotifications = useNotificationStore(state => state.refreshFromStorage);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && changes['collabnote_notifications']) {
        refreshNotifications();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [refreshNotifications]);

  return (
    <div className="h-full flex flex-col bg-dark-900/50 border-r border-dark-700/50">
      <div className="p-4 border-b border-dark-700/50">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <div>
            <h1 className="font-display font-bold text-white text-base">CollabNote</h1>
            <p className="text-xs text-dark-500">团队协作</p>
          </div>
        </div>

        <div className="space-y-1">
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => onQuickAction(action.id)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-dark-300 hover:text-white hover:bg-dark-700/40 rounded-lg transition-all duration-200 group"
              >
                <Plus size={14} className="text-primary-400" />
                <Icon size={14} className="group-hover:text-primary-400 transition-colors" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <nav className="flex-1 py-3 px-2 overflow-y-auto">
        <div className="space-y-0.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const showBadge = item.id === 'notifications' && unreadCount > 0;

            return (
              <button
                key={item.id}
                onClick={() => onPageChange(item.id)}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative',
                  isActive
                    ? 'bg-gradient-to-r from-primary-600/20 to-primary-700/10 text-white border-l-2 border-primary-500'
                    : 'text-dark-400 hover:text-white hover:bg-dark-700/40'
                )}
              >
                <Icon size={18} className={isActive ? 'text-primary-400' : ''} />
                <span className="text-sm font-medium">{item.label}</span>
                {showBadge && (
                  <span className="ml-auto w-5 h-5 flex items-center justify-center bg-danger-500 text-white text-xs font-bold rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="p-3 border-t border-dark-700/50">
        <div className="flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-dark-700/30 transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-sm font-bold">
            张
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">张明</p>
            <p className="text-xs text-accent-500 truncate">管理员</p>
          </div>
        </div>
      </div>
    </div>
  );
};
