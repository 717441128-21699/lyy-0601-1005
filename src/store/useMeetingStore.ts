import { create } from 'zustand';
import type { Meeting, KeyPoint } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useUserStore } from './useUserStore';
import { useTaskStore } from './useTaskStore';

interface MeetingState {
  meetings: Meeting[];
  isLoading: boolean;
  init: () => Promise<void>;
  addMeeting: (title: string, attendeeIds: string[]) => void;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  addKeyPoint: (meetingId: string, content: string) => void;
  removeKeyPoint: (meetingId: string, keyPointId: string) => void;
  generateTodoFromKeyPoint: (meetingId: string, keyPointId: string) => void;
  endMeeting: (meetingId: string) => void;
  getFilteredMeetings: (projectId: string | null, search: string) => Meeting[];
}

const mockMeetings: Meeting[] = [
  {
    id: 'meeting-1',
    title: '官网改版周会',
    summary: '讨论了首页设计方案和上线时间安排，确定了优先优化的功能模块。',
    keyPoints: [
      {
        id: 'kp-1',
        content: '首页加载速度需要优化到2秒以内',
        timestamp: new Date(Date.now() - 7 * 86400000 + 1800000),
        authorId: 'user-1',
      },
      {
        id: 'kp-2',
        content: '用户中心页面重新设计，提升用户体验',
        timestamp: new Date(Date.now() - 7 * 86400000 + 3600000),
        authorId: 'user-3',
      },
      {
        id: 'kp-3',
        content: '移动端适配需要优先处理iOS兼容性问题',
        timestamp: new Date(Date.now() - 7 * 86400000 + 5400000),
        authorId: 'user-2',
      },
    ],
    todoItems: [
      {
        id: 'task-from-meeting-1',
        title: '优化首页加载速度',
        description: '首屏加载时间需要控制在2秒以内',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: new Date(Date.now() + 1 * 86400000),
        projectId: 'proj-1',
        authorId: 'user-1',
        assigneeId: 'user-4',
        tags: ['性能优化', 'P0'],
        order: 0,
        comments: [],
        screenshotLinks: [],
        createdAt: new Date(Date.now() - 7 * 86400000),
      },
      {
        id: 'task-from-meeting-2',
        title: '设计新的用户中心页面',
        description: '需要包含个人信息、安全设置等模块',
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
        createdAt: new Date(Date.now() - 7 * 86400000),
      },
    ],
    startTime: new Date(Date.now() - 7 * 86400000),
    endTime: new Date(Date.now() - 7 * 86400000 + 7200000),
    projectId: 'proj-1',
    hostId: 'user-1',
    attendeeIds: ['user-1', 'user-2', 'user-3', 'user-4'],
    createdAt: new Date(Date.now() - 7 * 86400000),
  },
  {
    id: 'meeting-2',
    title: '移动端功能评审',
    summary: '评审了移动端App的新功能设计，包括支付流程和用户中心。',
    keyPoints: [
      {
        id: 'kp-4',
        content: '支付流程需要支持指纹和面容识别',
        timestamp: new Date(Date.now() - 3 * 86400000 + 2400000),
        authorId: 'user-2',
      },
      {
        id: 'kp-5',
        content: '需要修复iOS下密码输入框被键盘遮挡的问题',
        timestamp: new Date(Date.now() - 3 * 86400000 + 4200000),
        authorId: 'user-4',
      },
    ],
    todoItems: [
      {
        id: 'task-from-meeting-3',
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
        createdAt: new Date(Date.now() - 3 * 86400000),
      },
    ],
    startTime: new Date(Date.now() - 3 * 86400000),
    endTime: new Date(Date.now() - 3 * 86400000 + 5400000),
    projectId: 'proj-2',
    hostId: 'user-2',
    attendeeIds: ['user-1', 'user-2', 'user-4'],
    createdAt: new Date(Date.now() - 3 * 86400000),
  },
  {
    id: 'meeting-3',
    title: '数据后台需求讨论',
    summary: '',
    keyPoints: [],
    todoItems: [],
    startTime: new Date(Date.now() + 1 * 86400000),
    projectId: 'proj-3',
    hostId: 'user-1',
    attendeeIds: ['user-1', 'user-3', 'user-4'],
    createdAt: new Date(Date.now()),
  },
];

export const useMeetingStore = create<MeetingState>((set, get) => ({
  meetings: [],
  isLoading: true,

  init: async () => {
    const stored = await getStorage<Meeting[]>(STORAGE_KEYS.MEETINGS, []);
    if (stored.length > 0) {
      set({ meetings: stored, isLoading: false });
    } else {
      await setStorage(STORAGE_KEYS.MEETINGS, mockMeetings);
      set({ meetings: mockMeetings, isLoading: false });
    }
  },

  addMeeting: (title, attendeeIds) => {
    const { currentUser, currentProjectId } = useUserStore.getState();
    if (!currentUser || !currentProjectId) return;

    const newMeeting: Meeting = {
      id: generateId(),
      title,
      summary: '',
      keyPoints: [],
      todoItems: [],
      startTime: new Date(),
      projectId: currentProjectId,
      hostId: currentUser.id,
      attendeeIds: [currentUser.id, ...attendeeIds],
      createdAt: new Date(),
    };

    const updated = [newMeeting, ...get().meetings];
    set({ meetings: updated });
    setStorage(STORAGE_KEYS.MEETINGS, updated);
  },

  updateMeeting: (id, updates) => {
    const updated = get().meetings.map(m =>
      m.id === id ? { ...m, ...updates } : m
    );
    set({ meetings: updated });
    setStorage(STORAGE_KEYS.MEETINGS, updated);
  },

  deleteMeeting: (id) => {
    const updated = get().meetings.filter(m => m.id !== id);
    set({ meetings: updated });
    setStorage(STORAGE_KEYS.MEETINGS, updated);
  },

  addKeyPoint: (meetingId, content) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const newKeyPoint: KeyPoint = {
      id: generateId(),
      content,
      timestamp: new Date(),
      authorId: currentUser.id,
    };

    const updated = get().meetings.map(m =>
      m.id === meetingId
        ? { ...m, keyPoints: [...m.keyPoints, newKeyPoint] }
        : m
    );
    set({ meetings: updated });
    setStorage(STORAGE_KEYS.MEETINGS, updated);
  },

  removeKeyPoint: (meetingId, keyPointId) => {
    const updated = get().meetings.map(m =>
      m.id === meetingId
        ? { ...m, keyPoints: m.keyPoints.filter(kp => kp.id !== keyPointId) }
        : m
    );
    set({ meetings: updated });
    setStorage(STORAGE_KEYS.MEETINGS, updated);
  },

  generateTodoFromKeyPoint: (meetingId, keyPointId) => {
    const meeting = get().meetings.find(m => m.id === meetingId);
    const keyPoint = meeting?.keyPoints.find(kp => kp.id === keyPointId);
    if (!meeting || !keyPoint) return;

    useTaskStore.getState().addTask({
      title: keyPoint.content,
      description: `来自会议：${meeting.title}`,
      projectId: meeting.projectId,
    });
  },

  endMeeting: (meetingId) => {
    get().updateMeeting(meetingId, { endTime: new Date() });
  },

  getFilteredMeetings: (projectId, search) => {
    return get().meetings.filter(m => {
      const matchesProject = !projectId || m.projectId === projectId;
      const matchesSearch = !search || 
        m.title.toLowerCase().includes(search.toLowerCase()) ||
        m.summary.toLowerCase().includes(search.toLowerCase());
      return matchesProject && matchesSearch;
    });
  },
}));
