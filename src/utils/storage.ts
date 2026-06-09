const STORAGE_KEYS = {
  USER: 'collabnote_user',
  TEAM: 'collabnote_team',
  PROJECTS: 'collabnote_projects',
  ANNOTATIONS: 'collabnote_annotations',
  TASKS: 'collabnote_tasks',
  SCREENSHOTS: 'collabnote_screenshots',
  MEETINGS: 'collabnote_meetings',
  FAVORITES: 'collabnote_favorites',
  NOTIFICATIONS: 'collabnote_notifications',
  MEMBERS: 'collabnote_members',
  CURRENT_PROJECT: 'collabnote_current_project',
  ACTIVITY_FILTERS: 'collabnote_activity_filters',
  NOTIFICATION_SETTINGS: 'collabnote_notification_settings',
  SCREENSHOT_LINKS: 'collabnote_screenshot_links',
  NOTIFICATIONS_CLEARED: 'collabnote_notifications_cleared',
} as const;

type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];

export async function getStorage<T>(key: StorageKey, defaultValue: T): Promise<T> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const result = await chrome.storage.sync.get(key);
      return result[key] !== undefined ? JSON.parse(result[key]) : defaultValue;
    }
    const result = localStorage.getItem(key);
    return result !== null ? JSON.parse(result) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export async function setStorage<T>(key: StorageKey, value: T): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.sync.set({ [key]: serialized });
    } else {
      localStorage.setItem(key, serialized);
    }
  } catch (error) {
    console.error('Storage error:', error);
  }
}

export async function getLocalStorage<T>(key: string, defaultValue: T): Promise<T> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const result = await chrome.storage.local.get(key);
      return result[key] !== undefined ? JSON.parse(result[key]) : defaultValue;
    }
    const result = localStorage.getItem(key);
    return result !== null ? JSON.parse(result) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export async function setLocalStorage<T>(key: string, value: T): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ [key]: serialized });
    } else {
      localStorage.setItem(key, serialized);
    }
  } catch (error) {
    console.error('Local storage error:', error);
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export { STORAGE_KEYS };
