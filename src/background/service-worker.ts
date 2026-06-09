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

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.startsWith('task-due-')) {
    const taskId = alarm.name.replace('task-due-', '');
    chrome.storage.local.get(['notifications'], (result) => {
      const notifications = result.notifications || [];
      const newNotification = {
        id: `notif-${Date.now()}`,
        type: 'due_date',
        taskId,
        read: false,
        createdAt: new Date().toISOString(),
      };
      notifications.unshift(newNotification);
      chrome.storage.local.set({ notifications });
      chrome.action.setBadgeText({ text: String(notifications.filter((n: any) => !n.read).length) });
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
    });
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.notifications) {
    const notifications = changes.notifications.newValue || [];
    const unreadCount = notifications.filter((n: any) => !n.read).length;
    chrome.action.setBadgeText({ text: unreadCount > 0 ? String(unreadCount) : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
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
