import { create } from 'zustand';
import type { User, Team, Project } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';

interface UserState {
  currentUser: User | null;
  team: Team | null;
  members: User[];
  projects: Project[];
  currentProjectId: string | null;
  isLoading: boolean;
  init: () => Promise<void>;
  setCurrentProject: (projectId: string | null) => void;
  addProject: (name: string, color: string) => void;
  addMember: (name: string, email: string, role: User['role']) => void;
  updateMemberRole: (memberId: string, role: User['role']) => void;
  removeMember: (memberId: string) => void;
}

const mockUser: User = {
  id: 'user-1',
  name: '张明',
  email: 'zhangming@example.com',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhang',
  role: 'admin',
  teamId: 'team-1',
  createdAt: new Date('2024-01-01'),
};

const mockTeam: Team = {
  id: 'team-1',
  name: '产品研发团队',
  ownerId: 'user-1',
  createdAt: new Date('2024-01-01'),
};

const mockMembers: User[] = [
  mockUser,
  {
    id: 'user-2',
    name: '李华',
    email: 'lihua@example.com',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=li',
    role: 'member',
    teamId: 'team-1',
    createdAt: new Date('2024-01-15'),
  },
  {
    id: 'user-3',
    name: '王芳',
    email: 'wangfang@example.com',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=wang',
    role: 'member',
    teamId: 'team-1',
    createdAt: new Date('2024-02-01'),
  },
  {
    id: 'user-4',
    name: '赵强',
    email: 'zhaoqiang@example.com',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhao',
    role: 'member',
    teamId: 'team-1',
    createdAt: new Date('2024-02-15'),
  },
  {
    id: 'user-5',
    name: '陈静',
    email: 'chenjing@example.com',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=chen',
    role: 'guest',
    teamId: 'team-1',
    createdAt: new Date('2024-03-01'),
  },
];

const mockProjects: Project[] = [
  {
    id: 'proj-1',
    name: '官网改版',
    color: '#3B82F6',
    teamId: 'team-1',
    createdAt: new Date('2024-03-01'),
  },
  {
    id: 'proj-2',
    name: '移动端App',
    color: '#F97316',
    teamId: 'team-1',
    createdAt: new Date('2024-03-10'),
  },
  {
    id: 'proj-3',
    name: '数据后台',
    color: '#10B981',
    teamId: 'team-1',
    createdAt: new Date('2024-03-20'),
  },
  {
    id: 'proj-4',
    name: '营销活动',
    color: '#8B5CF6',
    teamId: 'team-1',
    createdAt: new Date('2024-04-01'),
  },
];

export const useUserStore = create<UserState>((set, get) => ({
  currentUser: null,
  team: null,
  members: [],
  projects: [],
  currentProjectId: null,
  isLoading: true,

  init: async () => {
    const [user, team, members, projects, currentProjectId] = await Promise.all([
      getStorage<User | null>(STORAGE_KEYS.USER, null),
      getStorage<Team | null>(STORAGE_KEYS.TEAM, null),
      getStorage<User[]>(STORAGE_KEYS.MEMBERS, []),
      getStorage<Project[]>(STORAGE_KEYS.PROJECTS, []),
      getStorage<string | null>(STORAGE_KEYS.CURRENT_PROJECT, null),
    ]);

    if (user && team && members.length > 0 && projects.length > 0) {
      set({
        currentUser: user,
        team,
        members,
        projects,
        currentProjectId: currentProjectId || projects[0]?.id || null,
        isLoading: false,
      });
    } else {
      await Promise.all([
        setStorage(STORAGE_KEYS.USER, mockUser),
        setStorage(STORAGE_KEYS.TEAM, mockTeam),
        setStorage(STORAGE_KEYS.MEMBERS, mockMembers),
        setStorage(STORAGE_KEYS.PROJECTS, mockProjects),
        setStorage(STORAGE_KEYS.CURRENT_PROJECT, mockProjects[0].id),
      ]);
      set({
        currentUser: mockUser,
        team: mockTeam,
        members: mockMembers,
        projects: mockProjects,
        currentProjectId: mockProjects[0].id,
        isLoading: false,
      });
    }
  },

  setCurrentProject: (projectId) => {
    set({ currentProjectId: projectId });
    setStorage(STORAGE_KEYS.CURRENT_PROJECT, projectId);
  },

  addProject: (name, color) => {
    const { projects, team } = get();
    if (!team) return;
    
    const newProject: Project = {
      id: generateId(),
      name,
      color,
      teamId: team.id,
      createdAt: new Date(),
    };
    
    const updated = [...projects, newProject];
    set({ projects: updated });
    setStorage(STORAGE_KEYS.PROJECTS, updated);
  },

  addMember: (name, email, role) => {
    const { members, team } = get();
    if (!team) return;
    
    const newMember: User = {
      id: generateId(),
      name,
      email,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      role,
      teamId: team.id,
      createdAt: new Date(),
    };
    
    const updated = [...members, newMember];
    set({ members: updated });
    setStorage(STORAGE_KEYS.MEMBERS, updated);
  },

  updateMemberRole: (memberId, role) => {
    const { members } = get();
    const updated = members.map(m => 
      m.id === memberId ? { ...m, role } : m
    );
    set({ members: updated });
    setStorage(STORAGE_KEYS.MEMBERS, updated);
  },

  removeMember: (memberId) => {
    const { members } = get();
    const updated = members.filter(m => m.id !== memberId);
    set({ members: updated });
    setStorage(STORAGE_KEYS.MEMBERS, updated);
  },
}));
