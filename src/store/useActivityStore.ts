import { create } from 'zustand';
import type { Activity, ActivityFilters, ActivityType, Annotation, Task, Screenshot, Meeting, Favorite, Project, User } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useAnnotationStore } from './useAnnotationStore';
import { useTaskStore } from './useTaskStore';
import { useScreenshotStore } from './useScreenshotStore';
import { useMeetingStore } from './useMeetingStore';
import { useFavoriteStore } from './useFavoriteStore';
import { useUserStore } from './useUserStore';

interface ActivityState {
  activities: Activity[];
  filters: ActivityFilters;
  isLoading: boolean;
  init: () => Promise<void>;
  loadActivities: () => void;
  setFilters: (filters: Partial<ActivityFilters>) => void;
  resetFilters: () => void;
  saveFilters: () => Promise<void>;
  loadFilters: () => Promise<void>;
  getFilteredActivities: () => Activity[];
  exportActivities: (format: 'json' | 'csv') => string;
}

const defaultFilters: ActivityFilters = {
  projectId: null,
  memberId: null,
  types: ['annotation', 'task', 'screenshot', 'favorite', 'meeting'],
  dateRange: { start: null, end: null },
  search: '',
};

function convertToActivity(item: Annotation | Task | Screenshot | Meeting | Favorite, type: ActivityType, users: User[], projects: Project[]): Activity | null {
  const project = projects.find(p => p.id === (item as any).projectId);
  const author = users.find(u => u.id === (item as any).authorId || (item as any).userId);

  switch (type) {
    case 'annotation': {
      const ann = item as Annotation;
      return {
        id: `act-${ann.id}`,
        type: 'annotation',
        title: ann.selectedText || ann.text.substring(0, 50),
        description: ann.text,
        url: ann.url,
        projectId: ann.projectId,
        authorId: ann.authorId,
        assigneeId: ann.assigneeId,
        referenceId: ann.id,
        createdAt: new Date(ann.createdAt),
        updatedAt: new Date(ann.createdAt),
      };
    }
    case 'task': {
      const task = item as Task;
      return {
        id: `act-${task.id}`,
        type: 'task',
        title: task.title,
        description: task.description,
        url: '',
        projectId: task.projectId,
        authorId: task.authorId,
        assigneeId: task.assigneeId,
        referenceId: task.id,
        createdAt: new Date(task.createdAt),
        updatedAt: new Date(task.createdAt),
      };
    }
    case 'screenshot': {
      const shot = item as Screenshot;
      return {
        id: `act-${shot.id}`,
        type: 'screenshot',
        title: shot.title,
        description: `${shot.annotations.length} 个标注`,
        url: shot.url,
        projectId: shot.projectId,
        authorId: shot.authorId,
        referenceId: shot.id,
        createdAt: new Date(shot.createdAt),
        updatedAt: new Date(shot.createdAt),
      };
    }
    case 'meeting': {
      const meeting = item as Meeting;
      return {
        id: `act-${meeting.id}`,
        type: 'meeting',
        title: meeting.title,
        description: meeting.summary,
        url: '',
        projectId: meeting.projectId,
        authorId: meeting.hostId,
        referenceId: meeting.id,
        createdAt: new Date(meeting.createdAt),
        updatedAt: new Date(meeting.createdAt),
      };
    }
    case 'favorite': {
      const fav = item as Favorite;
      return {
        id: `act-${fav.id}`,
        type: 'favorite',
        title: fav.title,
        description: fav.url,
        url: fav.url,
        projectId: '',
        authorId: fav.userId,
        referenceId: fav.id,
        createdAt: new Date(fav.createdAt),
        updatedAt: new Date(fav.createdAt),
      };
    }
    default:
      return null;
  }
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  activities: [],
  filters: defaultFilters,
  isLoading: false,

  init: async () => {
    set({ isLoading: true });
    await get().loadFilters();
    get().loadActivities();
    set({ isLoading: false });
  },

  loadActivities: () => {
    const { annotations } = useAnnotationStore.getState();
    const { tasks } = useTaskStore.getState();
    const { screenshots } = useScreenshotStore.getState();
    const { meetings } = useMeetingStore.getState();
    const { favorites } = useFavoriteStore.getState();
    const { members } = useUserStore.getState();
    const { projects } = useUserStore.getState();

    const allActivities: Activity[] = [];

    annotations.forEach(a => {
      const activity = convertToActivity(a, 'annotation', members, projects);
      if (activity) allActivities.push(activity);
    });

    tasks.forEach(t => {
      const activity = convertToActivity(t, 'task', members, projects);
      if (activity) allActivities.push(activity);
    });

    screenshots.forEach(s => {
      const activity = convertToActivity(s, 'screenshot', members, projects);
      if (activity) allActivities.push(activity);
    });

    meetings.forEach(m => {
      const activity = convertToActivity(m, 'meeting', members, projects);
      if (activity) allActivities.push(activity);
    });

    favorites.forEach(f => {
      const activity = convertToActivity(f, 'favorite', members, projects);
      if (activity) allActivities.push(activity);
    });

    allActivities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    set({ activities: allActivities });
  },

  setFilters: (newFilters) => {
    set(state => ({
      filters: { ...state.filters, ...newFilters },
    }));
    get().saveFilters();
  },

  resetFilters: () => {
    set({ filters: defaultFilters });
    get().saveFilters();
  },

  saveFilters: async () => {
    await setStorage(STORAGE_KEYS.ACTIVITY_FILTERS, get().filters);
  },

  loadFilters: async () => {
    const saved = await getStorage<ActivityFilters>(STORAGE_KEYS.ACTIVITY_FILTERS, defaultFilters);
    set({ filters: saved });
  },

  getFilteredActivities: () => {
    const { activities, filters } = get();
    const { currentUser } = useUserStore.getState();

    return activities.filter(activity => {
      if (filters.projectId && activity.projectId !== filters.projectId) return false;
      if (filters.memberId) {
        if (activity.authorId !== filters.memberId && activity.assigneeId !== filters.memberId) return false;
      }
      if (filters.types.length > 0 && !filters.types.includes(activity.type)) return false;
      if (filters.dateRange.start) {
        if (new Date(activity.createdAt) < new Date(filters.dateRange.start)) return false;
      }
      if (filters.dateRange.end) {
        const endDate = new Date(filters.dateRange.end);
        endDate.setHours(23, 59, 59, 999);
        if (new Date(activity.createdAt) > endDate) return false;
      }
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const matchTitle = activity.title.toLowerCase().includes(search);
        const matchDesc = activity.description.toLowerCase().includes(search);
        const matchUrl = activity.url.toLowerCase().includes(search);
        if (!matchTitle && !matchDesc && !matchUrl) return false;
      }
      return true;
    });
  },

  exportActivities: (format) => {
    const { getFilteredActivities } = get();
    const filtered = getFilteredActivities();
    const { members, projects } = useUserStore.getState();

    if (format === 'json') {
      const exportData = filtered.map(a => ({
        id: a.id,
        type: a.type,
        title: a.title,
        description: a.description,
        sourceUrl: a.url,
        project: projects.find(p => p.id === a.projectId)?.name || '',
        author: members.find(u => u.id === a.authorId)?.name || '',
        assignee: a.assigneeId ? members.find(u => u.id === a.assigneeId)?.name || '' : '',
        createdAt: new Date(a.createdAt).toLocaleString('zh-CN'),
        operationTime: new Date(a.updatedAt).toLocaleString('zh-CN'),
      }));

      const jsonStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `协作记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return jsonStr;
    } else {
      const headers = ['类型', '标题', '描述', '来源页面', '项目', '创建人', '负责人', '创建时间', '操作时间'];
      const typeMap: Record<string, string> = {
        annotation: '批注',
        task: '任务',
        screenshot: '截图',
        meeting: '会议',
        favorite: '收藏',
      };

      const rows = filtered.map(a => {
        return [
          typeMap[a.type] || a.type,
          `"${a.title.replace(/"/g, '""')}"`,
          `"${a.description.replace(/"/g, '""')}"`,
          `"${a.url.replace(/"/g, '""')}"`,
          projects.find(p => p.id === a.projectId)?.name || '',
          members.find(u => u.id === a.authorId)?.name || '',
          a.assigneeId ? members.find(u => u.id === a.assigneeId)?.name || '' : '',
          new Date(a.createdAt).toLocaleString('zh-CN'),
          new Date(a.updatedAt).toLocaleString('zh-CN'),
        ].join(',');
      });

      const csvStr = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\ufeff' + csvStr], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `协作记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return csvStr;
    }
  },
}));
