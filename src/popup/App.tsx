import React from 'react';
import { MessageSquarePlus, LayoutGrid, Camera, Video, Star, Bell, Settings, ChevronRight } from 'lucide-react';
import { useUserStore } from '../store/useUserStore';
import { useAnnotationStore } from '../store/useAnnotationStore';
import { useTaskStore } from '../store/useTaskStore';
import { useScreenshotStore } from '../store/useScreenshotStore';
import { useMeetingStore } from '../store/useMeetingStore';
import { useFavoriteStore } from '../store/useFavoriteStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import clsx from 'clsx';

const PopupApp: React.FC = () => {
  const { currentUser, init: initUser } = useUserStore();
  const { annotations, init: initAnnotations } = useAnnotationStore();
  const { tasks, init: initTasks } = useTaskStore();
  const { screenshots, init: initScreenshots } = useScreenshotStore();
  const { meetings, init: initMeetings } = useMeetingStore();
  const { favorites, init: initFavorites } = useFavoriteStore();
  const { notifications, unreadCount, init: initNotifications } = useNotificationStore();

  const [isInitialized, setIsInitialized] = React.useState(false);

  React.useEffect(() => {
    const init = async () => {
      await Promise.all([
        initUser(),
        initAnnotations(),
        initTasks(),
        initScreenshots(),
        initMeetings(),
        initFavorites(),
        initNotifications(),
      ]);
      setIsInitialized(true);
    };
    init();
  }, []);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && (changes['collabnote_notifications'] || changes['collabnote_notifications_cleared'] || changes['collabnote_notification_settings'])) {
        initNotifications();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [initNotifications]);

  const openSidepanel = () => {
    if (typeof chrome !== 'undefined' && chrome.sidePanel) {
      chrome.sidePanel.open({ windowId: chrome.windows.WINDOW_ID_CURRENT });
      window.close();
    }
  };

  const quickActions = [
    { id: 'annotations', label: '新建批注', icon: MessageSquarePlus, color: 'from-primary-500 to-primary-600', count: annotations.length },
    { id: 'tasks', label: '新建任务', icon: LayoutGrid, color: 'from-accent-500 to-accent-600', count: tasks.filter(t => t.status !== 'done').length },
    { id: 'screenshots', label: '截图', icon: Camera, color: 'from-purple-500 to-purple-600', count: screenshots.length },
    { id: 'meetings', label: '会议', icon: Video, color: 'from-pink-500 to-pink-600', count: meetings.filter(m => !m.endTime).length },
  ];

  const navItems = [
    { id: 'favorites', label: '收藏夹', icon: Star, count: favorites.length },
    { id: 'notifications', label: '提醒中心', icon: Bell, count: unreadCount },
    { id: 'settings', label: '团队设置', icon: Settings, count: 0 },
  ];

  if (!isInitialized || !currentUser) {
    return (
      <div className="w-80 min-h-[400px] bg-dark-900 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="w-80 min-h-[500px] bg-dark-900 text-white">
      <div className="p-4 border-b border-dark-700/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar src={currentUser.avatar} alt={currentUser.name} size="md" />
            <div>
              <h3 className="font-medium text-sm">{currentUser.name}</h3>
              <p className="text-xs text-dark-500">{currentUser.email}</p>
            </div>
          </div>
          <Button size="xs" onClick={openSidepanel}>
            打开面板
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {quickActions.map(action => (
            <button
              key={action.id}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-dark-800 hover:bg-dark-700/50 transition-colors group"
              onClick={openSidepanel}
            >
              <div className={clsx(
                'w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br',
                action.color,
                'group-hover:scale-110 transition-transform'
              )}>
                <action.icon size={18} className="text-white" />
              </div>
              <span className="text-[10px] text-dark-300">{action.label}</span>
              {action.count > 0 && (
                <span className="text-[10px] text-dark-500">{action.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        <h4 className="text-xs font-medium text-dark-400 uppercase tracking-wider mb-3">快速访问</h4>
        <div className="space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-dark-800 transition-colors"
              onClick={openSidepanel}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-dark-800 flex items-center justify-center">
                  <item.icon size={16} className="text-dark-400" />
                </div>
                <span className="text-sm text-dark-200">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {item.count > 0 && (
                  <span className="text-xs px-2 py-0.5 bg-primary-500/20 text-primary-400 rounded-full">
                    {item.count}
                  </span>
                )}
                <ChevronRight size={16} className="text-dark-600" />
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="p-4 rounded-xl bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-500/20">
          <h4 className="text-sm font-medium text-white mb-2">💡 小提示</h4>
          <p className="text-xs text-dark-400">
            在网页上选中文字，右键菜单选择「CollabNote 批注」可以快速添加批注。
          </p>
        </div>
      </div>
    </div>
  );
};

export default PopupApp;
