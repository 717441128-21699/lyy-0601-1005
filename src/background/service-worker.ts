chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'collabnote-annotate',
    title: 'CollabNote: 添加批注',
    contexts: ['selection'],
  });

  chrome.contextMenus.create({
    id: 'collabnote-screenshot',
    title: 'CollabNote: 区域截图',
    contexts: ['page'],
  });

  chrome.contextMenus.create({
    id: 'collabnote-favorite',
    title: 'CollabNote: 收藏此页面',
    contexts: ['page'],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;

  if (info.menuItemId === 'collabnote-annotate' && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'CREATE_ANNOTATION',
      payload: { text: info.selectionText },
    });
    chrome.sidePanel.open({ windowId: tab.windowId });
  }

  if (info.menuItemId === 'collabnote-screenshot') {
    chrome.tabs.sendMessage(tab.id, { type: 'START_SCREENSHOT' });
    chrome.sidePanel.open({ windowId: tab.windowId });
  }

  if (info.menuItemId === 'collabnote-favorite') {
    chrome.tabs.sendMessage(tab.id, { type: 'ADD_FAVORITE' });
  }
});

const getNotificationSettings = (callback: (settings: any) => void) => {
  chrome.storage.sync.get(['collabnote_notification_settings'], (result) => {
    const defaultSettings = {
      mention: true,
      reply: true,
      assignment: true,
      due_date: true,
      task_update: true,
      meeting: true,
      screenshot_annotation: true,
      favorite_update: true,
    };
    const stored = result['collabnote_notification_settings'] 
      ? JSON.parse(result['collabnote_notification_settings']) 
      : {};
    callback({ ...defaultSettings, ...stored });
  });
};

const calculateUnreadCount = (notifications: any[], currentUser: any, settings: any, cleared: boolean) => {
  if (cleared) return 0;
  return notifications.filter(
    (n: any) => !n.read && n.userId === (currentUser?.id || 'user-1') && settings[n.type]
  ).length;
};

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.startsWith('task-due-')) {
    const taskId = alarm.name.replace('task-due-', '');
    const storageKey = 'collabnote_notifications';
    const taskKey = 'collabnote_tasks';
    const clearedKey = 'collabnote_notifications_cleared';
    
    chrome.storage.sync.get([storageKey, taskKey, 'collabnote_user', clearedKey], (result) => {
      const cleared = result[clearedKey] ? JSON.parse(result[clearedKey]) : false;
      
      if (cleared) {
        return;
      }
      
      getNotificationSettings((settings) => {
        if (!settings.due_date) {
          return;
        }
        
        const notifications = result[storageKey] ? JSON.parse(result[storageKey]) : [];
        const tasks = result[taskKey] ? JSON.parse(result[taskKey]) : [];
        const currentUser = result['collabnote_user'] ? JSON.parse(result['collabnote_user']) : null;
        const task = tasks.find((t: any) => t.id === taskId);
        
        const newNotification = {
          id: `notif-${Date.now()}`,
          type: 'due_date',
          content: task ? `任务「${task.title}」明天到期` : '有任务即将到期',
          referenceId: taskId,
          referenceType: 'task',
          read: false,
          userId: task?.assigneeId || task?.authorId || currentUser?.id || 'user-1',
          createdAt: new Date().toISOString(),
        };
        
        const updated = [newNotification, ...notifications];
        chrome.storage.sync.set({ [storageKey]: JSON.stringify(updated) });
        
        const unreadCount = calculateUnreadCount(updated, currentUser, settings, cleared);
        chrome.action.setBadgeText({ text: unreadCount > 0 ? String(unreadCount) : '' });
        chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
      });
    });
  }
});

const updateBadgeCount = () => {
  chrome.storage.sync.get([
    'collabnote_notifications', 
    'collabnote_user', 
    'collabnote_notifications_cleared',
    'collabnote_notification_settings'
  ], (result) => {
    const cleared = result['collabnote_notifications_cleared'] 
      ? JSON.parse(result['collabnote_notifications_cleared']) 
      : false;
    
    if (cleared) {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
      return;
    }
    
    getNotificationSettings((settings) => {
      const notifications = result['collabnote_notifications'] 
        ? JSON.parse(result['collabnote_notifications']) 
        : [];
      const currentUser = result['collabnote_user'] ? JSON.parse(result['collabnote_user']) : null;
      const unreadCount = calculateUnreadCount(notifications, currentUser, settings, cleared);
      
      chrome.action.setBadgeText({ text: unreadCount > 0 ? String(unreadCount) : '' });
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
    });
  });
};

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes['collabnote_notifications_cleared']) {
    const cleared = changes['collabnote_notifications_cleared'].newValue 
      ? JSON.parse(changes['collabnote_notifications_cleared'].newValue) 
      : false;
    
    if (cleared) {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
    } else {
      updateBadgeCount();
    }
  }

  if (area === 'sync' && changes['collabnote_notifications']) {
    updateBadgeCount();
  }

  if (area === 'sync' && changes['collabnote_notification_settings']) {
    updateBadgeCount();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'OPEN_SIDEPANEL') {
    chrome.sidePanel.open({ windowId: sender.tab?.windowId });
  }
  if (message.type === 'CAPTURE_VISIBLE_TAB' && sender.tab?.id) {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }, (dataUrl) => {
      sendResponse(dataUrl);
    });
    return true;
  }
  return true;
});

export {};
