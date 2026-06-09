import { create } from 'zustand';
import type { Annotation, Comment, SelectionData } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useUserStore } from './useUserStore';

interface PendingAnnotation {
  text: string;
  url: string;
  xpath: string;
  rect: { top: number; left: number; width: number; height: number } | null;
  timestamp: number;
}

interface AnnotationState {
  annotations: Annotation[];
  isLoading: boolean;
  pendingAnnotation: PendingAnnotation | null;
  init: () => Promise<void>;
  addAnnotation: (data: SelectionData, text: string) => void;
  addAnnotationFromPending: (pending: PendingAnnotation, comment?: string) => void;
  clearPendingAnnotation: () => void;
  checkPendingAnnotation: () => Promise<PendingAnnotation | null>;
  updateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  deleteAnnotation: (id: string) => void;
  addComment: (annotationId: string, text: string) => void;
  toggleReaction: (annotationId: string, emoji: string) => void;
  toggleCommentReaction: (annotationId: string, commentId: string, emoji: string) => void;
  assignTo: (annotationId: string, userId: string | null) => void;
  toggleResolved: (annotationId: string) => void;
  getFilteredAnnotations: (projectId: string | null, search: string) => Annotation[];
}

const mockAnnotations: Annotation[] = [
  {
    id: 'ann-1',
    text: '这个按钮的颜色需要调整，对比度不够明显',
    selectedText: '立即注册',
    url: 'https://example.com/signup',
    xpath: '//*[@id="signup-btn"]',
    projectId: 'proj-1',
    authorId: 'user-2',
    assigneeId: 'user-1',
    comments: [
      {
        id: 'cmt-1',
        text: '同意，建议使用主色调蓝色',
        authorId: 'user-1',
        reactions: [{ emoji: '👍', userId: 'user-2' }],
        createdAt: new Date('2024-06-01T10:30:00'),
      },
      {
        id: 'cmt-2',
        text: '我来调整一下颜色值',
        authorId: 'user-3',
        reactions: [],
        createdAt: new Date('2024-06-01T11:00:00'),
      },
    ],
    reactions: [
      { emoji: '👍', userId: 'user-1' },
      { emoji: '💡', userId: 'user-3' },
    ],
    resolved: false,
    screenshotLinks: [],
    createdAt: new Date('2024-06-01T10:00:00'),
  },
  {
    id: 'ann-2',
    text: '这里的文案描述不够清晰，用户可能会误解',
    selectedText: '您的数据将被安全存储',
    url: 'https://example.com/privacy',
    xpath: '//*[@id="privacy-desc"]',
    projectId: 'proj-1',
    authorId: 'user-3',
    assigneeId: 'user-2',
    comments: [
      {
        id: 'cmt-3',
        text: '建议修改为："您的数据将通过银行级加密技术安全存储"',
        authorId: 'user-2',
        reactions: [{ emoji: '✅', userId: 'user-3' }],
        createdAt: new Date('2024-06-02T14:30:00'),
      },
    ],
    reactions: [{ emoji: '👀', userId: 'user-1' }],
    resolved: true,
    screenshotLinks: [],
    createdAt: new Date('2024-06-02T14:00:00'),
  },
  {
    id: 'ann-3',
    text: '导航栏在移动端显示有问题，被遮挡了',
    selectedText: '',
    url: 'https://example.com/mobile',
    xpath: '//*[@id="mobile-nav"]',
    projectId: 'proj-2',
    authorId: 'user-4',
    assigneeId: 'user-1',
    comments: [],
    reactions: [{ emoji: '🔥', userId: 'user-1' }, { emoji: '🚀', userId: 'user-2' }],
    resolved: false,
    screenshotLinks: [],
    createdAt: new Date('2024-06-03T09:00:00'),
  },
  {
    id: 'ann-4',
    text: '这个图表的数据展示方式需要优化，建议用折线图',
    selectedText: '数据统计',
    url: 'https://example.com/dashboard',
    xpath: '//*[@id="data-chart"]',
    projectId: 'proj-3',
    authorId: 'user-1',
    assigneeId: 'user-4',
    comments: [
      {
        id: 'cmt-4',
        text: '好的，我来重构这个图表组件',
        authorId: 'user-4',
        reactions: [],
        createdAt: new Date('2024-06-03T16:30:00'),
      },
    ],
    reactions: [],
    resolved: false,
    screenshotLinks: [],
    createdAt: new Date('2024-06-03T16:00:00'),
  },
];

export const useAnnotationStore = create<AnnotationState>((set, get) => ({
  annotations: [],
  isLoading: true,
  pendingAnnotation: null,

  init: async () => {
    const stored = await getStorage<Annotation[]>(STORAGE_KEYS.ANNOTATIONS, []);
    if (stored.length > 0) {
      set({ annotations: stored, isLoading: false });
    } else {
      await setStorage(STORAGE_KEYS.ANNOTATIONS, mockAnnotations);
      set({ annotations: mockAnnotations, isLoading: false });
    }
  },

  checkPendingAnnotation: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get(['pendingAnnotation'], (result) => {
        const pending = result.pendingAnnotation;
        if (pending && Date.now() - pending.timestamp < 5 * 60 * 1000) {
          set({ pendingAnnotation: pending });
          resolve(pending);
        } else {
          chrome.storage.local.remove(['pendingAnnotation']);
          set({ pendingAnnotation: null });
          resolve(null);
        }
      });
    });
  },

  clearPendingAnnotation: () => {
    chrome.storage.local.remove(['pendingAnnotation']);
    set({ pendingAnnotation: null });
  },

  addAnnotationFromPending: (pending, comment = '') => {
    const { currentUser, currentProjectId } = useUserStore.getState();
    if (!currentUser || !currentProjectId) return;

    const newAnnotation: Annotation = {
      id: generateId(),
      text: comment || `关于"${pending.text}"的批注`,
      selectedText: pending.text,
      url: pending.url,
      xpath: pending.xpath,
      projectId: currentProjectId,
      authorId: currentUser.id,
      comments: comment ? [{
        id: generateId(),
        text: comment,
        authorId: currentUser.id,
        reactions: [],
        createdAt: new Date(),
      }] : [],
      reactions: [],
      resolved: false,
      screenshotLinks: [],
      createdAt: new Date(),
    };

    const updated = [newAnnotation, ...get().annotations];
    set({ annotations: updated, pendingAnnotation: null });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
    chrome.storage.local.remove(['pendingAnnotation']);
  },

  addAnnotation: (data, text) => {
    const { currentUser, currentProjectId } = useUserStore.getState();
    if (!currentUser || !currentProjectId) return;

    const newAnnotation: Annotation = {
      id: generateId(),
      text,
      selectedText: data.text,
      url: data.url,
      xpath: data.xpath,
      projectId: currentProjectId,
      authorId: currentUser.id,
      comments: [],
      reactions: [],
      resolved: false,
      screenshotLinks: [],
      createdAt: new Date(),
    };

    const updated = [newAnnotation, ...get().annotations];
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  updateAnnotation: (id, updates) => {
    const updated = get().annotations.map(a =>
      a.id === id ? { ...a, ...updates } : a
    );
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  deleteAnnotation: (id) => {
    const updated = get().annotations.filter(a => a.id !== id);
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  addComment: (annotationId, text) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const newComment: Comment = {
      id: generateId(),
      text,
      authorId: currentUser.id,
      reactions: [],
      createdAt: new Date(),
    };

    const updated = get().annotations.map(a =>
      a.id === annotationId
        ? { ...a, comments: [...a.comments, newComment] }
        : a
    );
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  toggleReaction: (annotationId, emoji) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const updated = get().annotations.map(a => {
      if (a.id !== annotationId) return a;
      
      const existingIndex = a.reactions.findIndex(
        r => r.emoji === emoji && r.userId === currentUser.id
      );
      
      if (existingIndex >= 0) {
        return {
          ...a,
          reactions: a.reactions.filter((_, i) => i !== existingIndex),
        };
      } else {
        return {
          ...a,
          reactions: [...a.reactions, { emoji, userId: currentUser.id }],
        };
      }
    });
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  toggleCommentReaction: (annotationId, commentId, emoji) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const updated = get().annotations.map(a => {
      if (a.id !== annotationId) return a;
      
      return {
        ...a,
        comments: a.comments.map(c => {
          if (c.id !== commentId) return c;
          
          const existingIndex = c.reactions.findIndex(
            r => r.emoji === emoji && r.userId === currentUser.id
          );
          
          if (existingIndex >= 0) {
            return {
              ...c,
              reactions: c.reactions.filter((_, i) => i !== existingIndex),
            };
          } else {
            return {
              ...c,
              reactions: [...c.reactions, { emoji, userId: currentUser.id }],
            };
          }
        }),
      };
    });
    set({ annotations: updated });
    setStorage(STORAGE_KEYS.ANNOTATIONS, updated);
  },

  assignTo: (annotationId, userId) => {
    get().updateAnnotation(annotationId, { assigneeId: userId || undefined });
  },

  toggleResolved: (annotationId) => {
    const annotation = get().annotations.find(a => a.id === annotationId);
    if (annotation) {
      get().updateAnnotation(annotationId, { resolved: !annotation.resolved });
    }
  },

  getFilteredAnnotations: (projectId, search) => {
    return get().annotations.filter(a => {
      const matchesProject = !projectId || a.projectId === projectId;
      const matchesSearch = !search || 
        a.text.toLowerCase().includes(search.toLowerCase()) ||
        a.selectedText.toLowerCase().includes(search.toLowerCase());
      return matchesProject && matchesSearch;
    });
  },
}));
