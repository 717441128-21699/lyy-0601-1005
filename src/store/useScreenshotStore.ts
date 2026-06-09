import { create } from 'zustand';
import type { Screenshot, AnnotationElement, ScreenshotLink } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { getLocalStorage, setLocalStorage } from '../utils/storage';
import { useUserStore } from './useUserStore';
import { useTaskStore } from './useTaskStore';
import { useAnnotationStore } from './useAnnotationStore';

interface PendingScreenshot {
  imageData: string;
  url: string;
  title: string;
  timestamp: number;
}

interface ScreenshotState {
  screenshots: Screenshot[];
  isLoading: boolean;
  pendingScreenshot: PendingScreenshot | null;
  init: () => Promise<void>;
  checkPendingScreenshot: () => Promise<void>;
  addScreenshot: (imageData: string, title: string, url: string) => void;
  updateScreenshot: (id: string, updates: Partial<Screenshot>) => void;
  deleteScreenshot: (id: string) => void;
  addAnnotation: (screenshotId: string, annotation: Omit<AnnotationElement, 'id'>) => void;
  removeAnnotation: (screenshotId: string, annotationId: string) => void;
  updateAnnotation: (screenshotId: string, annotationId: string, updates: Partial<AnnotationElement>) => void;
  addLink: (screenshotId: string, referenceId: string, referenceType: 'task' | 'annotation') => void;
  removeLink: (screenshotId: string, linkId: string) => void;
  getScreenshotsByTask: (taskId: string) => Screenshot[];
  getFilteredScreenshots: (projectId: string | null, search: string) => Screenshot[];
}

const mockScreenshots: Screenshot[] = [
  {
    id: 'shot-1',
    imageData: 'https://picsum.photos/seed/screenshot1/800/450',
    url: 'https://example.com/home',
    title: '首页设计稿',
    annotations: [
      {
        id: 'ann-elem-1',
        type: 'arrow',
        x: 100,
        y: 100,
        endX: 200,
        endY: 150,
        color: '#F43F5E',
        strokeWidth: 3,
      },
      {
        id: 'ann-elem-2',
        type: 'highlight',
        x: 300,
        y: 200,
        width: 200,
        height: 50,
        color: '#F59E0B',
      },
    ],
    links: [
      {
        id: 'link-1',
        screenshotId: 'shot-1',
        referenceId: 'task-1',
        referenceType: 'task',
        createdAt: new Date(Date.now() - 1 * 86400000),
        createdBy: 'user-1',
      },
    ],
    projectId: 'proj-1',
    authorId: 'user-3',
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 'shot-2',
    imageData: 'https://picsum.photos/seed/screenshot2/800/450',
    url: 'https://example.com/dashboard',
    title: '数据面板截图',
    annotations: [
      {
        id: 'ann-elem-3',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 300,
        height: 200,
        color: '#3B82F6',
        strokeWidth: 3,
      },
      {
        id: 'ann-elem-4',
        type: 'text',
        x: 400,
        y: 150,
        color: '#10B981',
        text: '这里需要优化',
        strokeWidth: 3,
      },
    ],
    links: [],
    projectId: 'proj-3',
    authorId: 'user-4',
    createdAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 'shot-3',
    imageData: 'https://picsum.photos/seed/screenshot3/800/450',
    url: 'https://example.com/checkout',
    title: '支付流程Bug',
    annotations: [
      {
        id: 'ann-elem-5',
        type: 'arrow',
        x: 500,
        y: 100,
        endX: 600,
        endY: 250,
        color: '#F43F5E',
        strokeWidth: 4,
      },
    ],
    links: [],
    projectId: 'proj-2',
    authorId: 'user-2',
    createdAt: new Date(Date.now() - 1 * 86400000),
  },
];

export const useScreenshotStore = create<ScreenshotState>((set, get) => ({
  screenshots: [],
  isLoading: true,
  pendingScreenshot: null,

  init: async () => {
    const stored = await getStorage<Screenshot[]>(STORAGE_KEYS.SCREENSHOTS, []);
    if (stored.length > 0) {
      const screenshotsWithImages = await Promise.all(
        stored.map(async (s) => {
          if (!s.imageData) {
            const imgData = await getLocalStorage<string>(`screenshot_${s.id}`, '');
            return { ...s, imageData: imgData };
          }
          return s;
        })
      );
      set({ screenshots: screenshotsWithImages, isLoading: false });
    } else {
      await setStorage(STORAGE_KEYS.SCREENSHOTS, mockScreenshots.map(s => ({ ...s, imageData: '' })));
      mockScreenshots.forEach(s => {
        setLocalStorage(`screenshot_${s.id}`, s.imageData);
      });
      set({ screenshots: mockScreenshots, isLoading: false });
    }
  },

  checkPendingScreenshot: async () => {
    return new Promise<void>((resolve) => {
      chrome.storage.local.get(['pendingScreenshot'], (result) => {
        const pending = result.pendingScreenshot;
        if (pending && Date.now() - pending.timestamp < 30000) {
          const { addScreenshot, init } = get();
          addScreenshot(pending.imageData, pending.title, pending.url);
          chrome.storage.local.remove(['pendingScreenshot']);
          init();
        }
        resolve();
      });
    });
  },

  addScreenshot: (imageData, title, url) => {
    const { currentUser, currentProjectId } = useUserStore.getState();
    if (!currentUser || !currentProjectId) return;

    const newScreenshot: Screenshot = {
      id: generateId(),
      imageData,
      url,
      title,
      annotations: [],
      links: [],
      projectId: currentProjectId,
      authorId: currentUser.id,
      createdAt: new Date(),
    };

    setLocalStorage(`screenshot_${newScreenshot.id}`, imageData);

    const updated = [newScreenshot, ...get().screenshots];
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  updateScreenshot: (id, updates) => {
    const updated = get().screenshots.map(s =>
      s.id === id ? { ...s, ...updates } : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  deleteScreenshot: (id) => {
    const updated = get().screenshots.filter(s => s.id !== id);
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  addAnnotation: (screenshotId, annotation) => {
    const newAnnotation: AnnotationElement = {
      ...annotation,
      id: generateId(),
    };

    const updated = get().screenshots.map(s =>
      s.id === screenshotId
        ? { ...s, annotations: [...s.annotations, newAnnotation] }
        : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  removeAnnotation: (screenshotId, annotationId) => {
    const updated = get().screenshots.map(s =>
      s.id === screenshotId
        ? { ...s, annotations: s.annotations.filter(a => a.id !== annotationId) }
        : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  updateAnnotation: (screenshotId, annotationId, updates) => {
    const updated = get().screenshots.map(s =>
      s.id === screenshotId
        ? {
            ...s,
            annotations: s.annotations.map(a =>
              a.id === annotationId ? { ...a, ...updates } : a
            ),
          }
        : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));
  },

  addLink: (screenshotId, referenceId, referenceType) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const newLink: ScreenshotLink = {
      id: generateId(),
      screenshotId,
      referenceId,
      referenceType,
      createdAt: new Date(),
      createdBy: currentUser.id,
    };

    const updated = get().screenshots.map(s =>
      s.id === screenshotId
        ? { ...s, links: [...s.links, newLink] }
        : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));

    if (referenceType === 'task') {
      const { updateTask } = useTaskStore.getState();
      const task = useTaskStore.getState().tasks.find(t => t.id === referenceId);
      if (task) {
        const newScreenshotLinks = [...(task.screenshotLinks || []), screenshotId];
        updateTask(referenceId, { screenshotLinks: newScreenshotLinks });
      }
    }

    if (referenceType === 'annotation') {
      const { updateAnnotation } = useAnnotationStore.getState();
      const annotation = useAnnotationStore.getState().annotations.find(a => a.id === referenceId);
      if (annotation) {
        const newScreenshotLinks = [...(annotation.screenshotLinks || []), screenshotId];
        updateAnnotation(referenceId, { screenshotLinks: newScreenshotLinks });
      }
    }
  },

  removeLink: (screenshotId, linkId) => {
    const screenshot = get().screenshots.find(s => s.id === screenshotId);
    const link = screenshot?.links.find(l => l.id === linkId);

    const updated = get().screenshots.map(s =>
      s.id === screenshotId
        ? { ...s, links: s.links.filter(l => l.id !== linkId) }
        : s
    );
    set({ screenshots: updated });
    setStorage(STORAGE_KEYS.SCREENSHOTS, updated.map(s => ({ ...s, imageData: '' })));

    if (link?.referenceType === 'task') {
      const { updateTask } = useTaskStore.getState();
      const task = useTaskStore.getState().tasks.find(t => t.id === link.referenceId);
      if (task) {
        const newScreenshotLinks = (task.screenshotLinks || []).filter(id => id !== screenshotId);
        updateTask(link.referenceId, { screenshotLinks: newScreenshotLinks });
      }
    }

    if (link?.referenceType === 'annotation') {
      const { updateAnnotation } = useAnnotationStore.getState();
      const annotation = useAnnotationStore.getState().annotations.find(a => a.id === link.referenceId);
      if (annotation) {
        const newScreenshotLinks = (annotation.screenshotLinks || []).filter(id => id !== screenshotId);
        updateAnnotation(link.referenceId, { screenshotLinks: newScreenshotLinks });
      }
    }
  },

  getScreenshotsByTask: (taskId) => {
    return get().screenshots.filter(s =>
      s.links.some(l => l.referenceId === taskId && l.referenceType === 'task')
    );
  },

  getFilteredScreenshots: (projectId, search) => {
    return get().screenshots.filter(s => {
      const matchesProject = !projectId || s.projectId === projectId;
      const matchesSearch = !search || 
        s.title.toLowerCase().includes(search.toLowerCase()) ||
        s.url.toLowerCase().includes(search.toLowerCase());
      return matchesProject && matchesSearch;
    });
  },
}));
