import React from 'react';
import { SidebarNav } from './components/SidebarNav';
import { Annotations } from './pages/Annotations';
import { Tasks } from './pages/Tasks';
import { Screenshots } from './pages/Screenshots';
import { Meetings } from './pages/Meetings';
import { Favorites } from './pages/Favorites';
import { Notifications } from './pages/Notifications';
import { Settings } from './pages/Settings';
import { Activities } from './pages/Activities';
import { useUserStore } from '../store/useUserStore';
import { useAnnotationStore } from '../store/useAnnotationStore';
import { useTaskStore } from '../store/useTaskStore';
import { useScreenshotStore } from '../store/useScreenshotStore';
import { useMeetingStore } from '../store/useMeetingStore';
import { useFavoriteStore } from '../store/useFavoriteStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { useActivityStore } from '../store/useActivityStore';
import type { PageType } from '../types';

const SidepanelApp: React.FC = () => {
  const [activePage, setActivePage] = React.useState<PageType>('annotations');
  const [isInitialized, setIsInitialized] = React.useState(false);

  const initUser = useUserStore(state => state.init);
  const initAnnotations = useAnnotationStore(state => state.init);
  const initTasks = useTaskStore(state => state.init);
  const initScreenshots = useScreenshotStore(state => state.init);
  const checkPendingScreenshot = useScreenshotStore(state => state.checkPendingScreenshot);
  const initMeetings = useMeetingStore(state => state.init);
  const initFavorites = useFavoriteStore(state => state.init);
  const refreshFavorites = useFavoriteStore(state => state.refreshFromStorage);
  const initNotifications = useNotificationStore(state => state.init);
  const refreshNotifications = useNotificationStore(state => state.refreshFromStorage);
  const initActivities = useActivityStore(state => state.init);

  React.useEffect(() => {
    const initializeStores = async () => {
      await Promise.all([
        initUser(),
        initAnnotations(),
        initTasks(),
        initScreenshots(),
        initMeetings(),
        initFavorites(),
        initNotifications(),
        initActivities(),
      ]);
      setIsInitialized(true);
    };
    initializeStores();
  }, [initUser, initAnnotations, initTasks, initScreenshots, initMeetings, initFavorites, initNotifications, initActivities]);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'local' && changes.pendingScreenshot) {
        checkPendingScreenshot();
      }
      if (areaName === 'sync' && changes['collabnote_favorites']) {
        refreshFavorites();
      }
      if (areaName === 'sync' && changes['collabnote_notifications']) {
        refreshNotifications();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [checkPendingScreenshot, refreshFavorites, refreshNotifications]);

  React.useEffect(() => {
    if (activePage === 'screenshots' && isInitialized) {
      checkPendingScreenshot();
    }
    if (activePage === 'favorites' && isInitialized) {
      refreshFavorites();
    }
    if (activePage === 'notifications' && isInitialized) {
      refreshNotifications();
    }
  }, [activePage, isInitialized, checkPendingScreenshot, refreshFavorites, refreshNotifications]);

  const handleQuickAction = (action: 'annotation' | 'task' | 'screenshot' | 'meeting') => {
    switch (action) {
      case 'annotation':
        setActivePage('annotations');
        break;
      case 'task':
        setActivePage('tasks');
        break;
      case 'screenshot':
        setActivePage('screenshots');
        break;
      case 'meeting':
        setActivePage('meetings');
        break;
    }
  };

  const renderPage = () => {
    if (!isInitialized) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-dark-400">加载中...</p>
          </div>
        </div>
      );
    }

    switch (activePage) {
      case 'annotations':
        return <Annotations />;
      case 'tasks':
        return <Tasks />;
      case 'screenshots':
        return <Screenshots />;
      case 'meetings':
        return <Meetings />;
      case 'favorites':
        return <Favorites />;
      case 'notifications':
        return <Notifications />;
      case 'activities':
        return <Activities />;
      case 'settings':
        return <Settings />;
      default:
        return <Annotations />;
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-dark-900 text-white font-sans">
      <div className="w-56 flex-shrink-0">
        <SidebarNav
          activePage={activePage}
          onPageChange={setActivePage}
          onQuickAction={handleQuickAction}
        />
      </div>
      <div className="flex-1 min-w-0 overflow-hidden">
        {renderPage()}
      </div>
    </div>
  );
};

export default SidepanelApp;
