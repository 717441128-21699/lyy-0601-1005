import { create } from 'zustand';
import type { Task, TaskStatus, TaskPriority, Comment } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useUserStore } from './useUserStore';
import { useNotificationStore } from './useNotificationStore';

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  init: () => Promise<void>;
  addTask: (data: Partial<Task>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  updateTaskOrder: (tasks: Task[]) => void;
  addComment: (taskId: string, text: string) => void;
  toggleReaction: (taskId: string, emoji: string) => void;
  getTasksByStatus: (status: TaskStatus, projectId: string | null) => Task[];
  getFilteredTasks: (projectId: string | null, search: string) => Task[];
}

const mockTasks: Task[] = [
  {
    id: 'task-1',
    title: '优化首页加载速度',
    description: '首屏加载时间需要控制在2秒以内，当前是4.5秒',
    status: 'in_progress',
    priority: 'urgent',
    dueDate: new Date(Date.now() + 1 * 86400000),
    projectId: 'proj-1',
    authorId: 'user-1',
    assigneeId: 'user-4',
    tags: ['性能优化', 'P0'],
    order: 0,
    comments: [
      {
        id: 'tcmt-1',
        text: '已完成图片懒加载和代码分割，还在优化字体加载',
        authorId: 'user-4',
        reactions: [{ emoji: '👍', userId: 'user-1' }],
        createdAt: new Date(Date.now() - 3600000),
      },
    ],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 'task-2',
    title: '设计新的用户中心页面',
    description: '需要包含个人信息、安全设置、通知偏好等模块',
    status: 'todo',
    priority: 'high',
    dueDate: new Date(Date.now() + 5 * 86400000),
    projectId: 'proj-1',
    authorId: 'user-1',
    assigneeId: 'user-3',
    tags: ['UI设计', '新功能'],
    order: 1,
    comments: [],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 3 * 86400000),
  },
  {
    id: 'task-3',
    title: '修复登录页面在iOS上的显示问题',
    description: 'iOS Safari浏览器下密码输入框被键盘遮挡',
    status: 'review',
    priority: 'high',
    dueDate: new Date(Date.now() + 2 * 86400000),
    projectId: 'proj-2',
    authorId: 'user-2',
    assigneeId: 'user-4',
    tags: ['Bug', '移动端'],
    order: 0,
    comments: [],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 4 * 86400000),
  },
  {
    id: 'task-4',
    title: '完成支付流程对接',
    description: '对接支付宝和微信支付，完成整个支付链路测试',
    status: 'done',
    priority: 'urgent',
    dueDate: new Date(Date.now() - 1 * 86400000),
    projectId: 'proj-2',
    authorId: 'user-1',
    assigneeId: 'user-2',
    tags: ['支付', '核心功能'],
    order: 0,
    comments: [
      {
        id: 'tcmt-2',
        text: '已完成联调，测试通过',
        authorId: 'user-2',
        reactions: [{ emoji: '🎉', userId: 'user-1' }, { emoji: '🚀', userId: 'user-3' }],
        createdAt: new Date(Date.now() - 1 * 86400000),
      },
    ],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 7 * 86400000),
  },
  {
    id: 'task-5',
    title: '数据导出功能开发',
    description: '支持导出Excel、CSV、PDF格式的数据报表',
    status: 'todo',
    priority: 'medium',
    dueDate: new Date(Date.now() + 10 * 86400000),
    projectId: 'proj-3',
    authorId: 'user-3',
    assigneeId: 'user-1',
    tags: ['功能开发', '数据'],
    order: 2,
    comments: [],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 'task-6',
    title: '优化图表渲染性能',
    description: '大数据量时图表渲染卡顿，需要优化',
    status: 'in_progress',
    priority: 'high',
    dueDate: new Date(Date.now() + 3 * 86400000),
    projectId: 'proj-3',
    authorId: 'user-4',
    assigneeId: 'user-4',
    tags: ['性能优化', '可视化'],
    order: 1,
    comments: [],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 6 * 86400000),
  },
  {
    id: 'task-7',
    title: '618活动页面开发',
    description: '配合营销团队完成618大促活动页面',
    status: 'todo',
    priority: 'urgent',
    dueDate: new Date(Date.now() + 7 * 86400000),
    projectId: 'proj-4',
    authorId: 'user-1',
    assigneeId: 'user-2',
    tags: ['活动', '高优先级'],
    order: 0,
    comments: [
      {
        id: 'tcmt-3',
        text: '设计稿已出，可以开始开发',
        authorId: 'user-3',
        reactions: [],
        createdAt: new Date(Date.now() - 2 * 3600000),
      },
    ],
    screenshotLinks: [],
    createdAt: new Date(Date.now() - 1 * 86400000),
  },
];

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoading: true,

  init: async () => {
    const stored = await getStorage<Task[]>(STORAGE_KEYS.TASKS, []);
    if (stored.length > 0) {
      set({ tasks: stored, isLoading: false });
    } else {
      await setStorage(STORAGE_KEYS.TASKS, mockTasks);
      set({ tasks: mockTasks, isLoading: false });
    }
  },

  addTask: (data) => {
    const { currentUser, currentProjectId } = useUserStore.getState();
    if (!currentUser || !currentProjectId) return;

    const maxOrder = Math.max(
      ...get().tasks
        .filter(t => t.status === (data.status || 'todo') && t.projectId === currentProjectId)
        .map(t => t.order),
      -1
    );

    const newTask: Task = {
      id: generateId(),
      title: data.title || '',
      description: data.description || '',
      status: data.status || 'todo',
      priority: data.priority || 'medium',
      dueDate: data.dueDate,
      projectId: currentProjectId,
      authorId: currentUser.id,
      assigneeId: data.assigneeId,
      tags: data.tags || [],
      order: maxOrder + 1,
      comments: [],
      screenshotLinks: [],
      createdAt: new Date(),
    };

    const updated = [newTask, ...get().tasks];
    set({ tasks: updated });
    setStorage(STORAGE_KEYS.TASKS, updated);

    if (newTask.dueDate && new Date(newTask.dueDate) > new Date()) {
      const dueDate = new Date(newTask.dueDate);
      const reminderDate = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
      
      if (reminderDate > new Date()) {
        const { addNotification } = useNotificationStore.getState();
        addNotification({
          type: 'due_date',
          content: `任务「${newTask.title}」将于明天到期`,
          referenceId: newTask.id,
          referenceType: 'task',
          userId: newTask.assigneeId || newTask.authorId,
        });
      }

      if (typeof chrome !== 'undefined' && chrome.alarms) {
        chrome.alarms.create(`task-due-${newTask.id}`, {
          when: dueDate.getTime() - 24 * 60 * 60 * 1000,
        });
      }
    }
  },

  updateTask: (id, updates) => {
    const oldTask = get().tasks.find(t => t.id === id);
    const updated = get().tasks.map(t =>
      t.id === id ? { ...t, ...updates } : t
    );
    set({ tasks: updated });
    setStorage(STORAGE_KEYS.TASKS, updated);

    if (updates.dueDate && oldTask && new Date(updates.dueDate).getTime() !== new Date(oldTask.dueDate || 0).getTime()) {
      const dueDate = new Date(updates.dueDate);
      if (dueDate > new Date()) {
        const reminderDate = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
        
        if (reminderDate > new Date()) {
          const newTask = updated.find(t => t.id === id);
          if (newTask) {
            const { addNotification } = useNotificationStore.getState();
            addNotification({
              type: 'due_date',
              content: `任务「${newTask.title}」将于明天到期`,
              referenceId: newTask.id,
              referenceType: 'task',
              userId: newTask.assigneeId || newTask.authorId,
            });
          }
        }

        if (typeof chrome !== 'undefined' && chrome.alarms) {
          chrome.alarms.clear(`task-due-${id}`);
          chrome.alarms.create(`task-due-${id}`, {
            when: dueDate.getTime() - 24 * 60 * 60 * 1000,
          });
        }
      }
    }
  },

  deleteTask: (id) => {
    const updated = get().tasks.filter(t => t.id !== id);
    set({ tasks: updated });
    setStorage(STORAGE_KEYS.TASKS, updated);
  },

  updateTaskStatus: (id, status) => {
    get().updateTask(id, { status });
  },

  updateTaskOrder: (reorderedTasks) => {
    set({ tasks: reorderedTasks });
    setStorage(STORAGE_KEYS.TASKS, reorderedTasks);
  },

  addComment: (taskId, text) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const newComment: Comment = {
      id: generateId(),
      text,
      authorId: currentUser.id,
      reactions: [],
      createdAt: new Date(),
    };

    const updated = get().tasks.map(t =>
      t.id === taskId
        ? { ...t, comments: [...t.comments, newComment] }
        : t
    );
    set({ tasks: updated });
    setStorage(STORAGE_KEYS.TASKS, updated);
  },

  toggleReaction: (taskId, emoji) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const updated = get().tasks.map(t => {
      if (t.id !== taskId) return t;
      
      const existingIndex = t.comments[0]?.reactions?.findIndex?.(
        r => r.emoji === emoji && r.userId === currentUser.id
      ) ?? -1;
      
      return t;
    });
    set({ tasks: updated });
    setStorage(STORAGE_KEYS.TASKS, updated);
  },

  getTasksByStatus: (status, projectId) => {
    return get().tasks
      .filter(t => t.status === status && (!projectId || t.projectId === projectId))
      .sort((a, b) => a.order - b.order);
  },

  getFilteredTasks: (projectId, search) => {
    return get().tasks.filter(t => {
      const matchesProject = !projectId || t.projectId === projectId;
      const matchesSearch = !search || 
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase());
      return matchesProject && matchesSearch;
    });
  },
}));
