import { create } from 'zustand';
import type { Favorite } from '../types';
import { getStorage, setStorage, STORAGE_KEYS, generateId } from '../utils/storage';
import { useUserStore } from './useUserStore';

interface FavoriteState {
  favorites: Favorite[];
  isLoading: boolean;
  init: () => Promise<void>;
  refreshFromStorage: () => Promise<void>;
  addFavorite: (url: string, title: string, favicon: string, tags?: string[]) => void;
  removeFavorite: (id: string) => void;
  updateTags: (id: string, tags: string[]) => void;
  getFilteredFavorites: (search: string, tag?: string) => Favorite[];
  getAllTags: () => string[];
}

const mockFavorites: Favorite[] = [
  {
    id: 'fav-1',
    url: 'https://github.com',
    title: 'GitHub',
    favicon: 'https://github.com/favicon.ico',
    tags: ['开发工具', '常用'],
    userId: 'user-1',
    createdAt: new Date('2024-01-15'),
  },
  {
    id: 'fav-2',
    url: 'https://www.figma.com',
    title: 'Figma',
    favicon: 'https://static.figma.com/app/icon/1/favicon.png',
    tags: ['设计', '协作'],
    userId: 'user-1',
    createdAt: new Date('2024-02-01'),
  },
  {
    id: 'fav-3',
    url: 'https://developer.mozilla.org',
    title: 'MDN Web Docs',
    favicon: 'https://developer.mozilla.org/favicon-48x48.png',
    tags: ['开发文档', '参考'],
    userId: 'user-1',
    createdAt: new Date('2024-02-10'),
  },
  {
    id: 'fav-4',
    url: 'https://mail.google.com',
    title: 'Gmail',
    favicon: 'https://mail.google.com/favicon.ico',
    tags: ['工作', '通信'],
    userId: 'user-1',
    createdAt: new Date('2024-03-01'),
  },
  {
    id: 'fav-5',
    url: 'https://www.notion.so',
    title: 'Notion',
    favicon: 'https://www.notion.so/images/favicon.ico',
    tags: ['文档', '协作', '常用'],
    userId: 'user-1',
    createdAt: new Date('2024-03-15'),
  },
  {
    id: 'fav-6',
    url: 'https://stackoverflow.com',
    title: 'Stack Overflow',
    favicon: 'https://cdn.sstatic.net/Sites/stackoverflow/Img/favicon.ico',
    tags: ['开发工具', '问答'],
    userId: 'user-1',
    createdAt: new Date('2024-04-01'),
  },
];

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  favorites: [],
  isLoading: true,

  init: async () => {
    const stored = await getStorage<Favorite[]>(STORAGE_KEYS.FAVORITES, []);
    if (stored.length > 0) {
      set({ favorites: stored, isLoading: false });
    } else {
      await setStorage(STORAGE_KEYS.FAVORITES, mockFavorites);
      set({ favorites: mockFavorites, isLoading: false });
    }
  },

  refreshFromStorage: async () => {
    const stored = await getStorage<Favorite[]>(STORAGE_KEYS.FAVORITES, []);
    set({ favorites: stored, isLoading: false });
  },

  addFavorite: (url, title, favicon, tags = []) => {
    const { currentUser } = useUserStore.getState();
    if (!currentUser) return;

    const existing = get().favorites.find(f => f.url === url && f.userId === currentUser.id);
    if (existing) return;

    const newFavorite: Favorite = {
      id: generateId(),
      url,
      title,
      favicon,
      tags,
      userId: currentUser.id,
      createdAt: new Date(),
    };

    const updated = [newFavorite, ...get().favorites];
    set({ favorites: updated });
    setStorage(STORAGE_KEYS.FAVORITES, updated);
  },

  removeFavorite: (id) => {
    const updated = get().favorites.filter(f => f.id !== id);
    set({ favorites: updated });
    setStorage(STORAGE_KEYS.FAVORITES, updated);
  },

  updateTags: (id, tags) => {
    const updated = get().favorites.map(f =>
      f.id === id ? { ...f, tags } : f
    );
    set({ favorites: updated });
    setStorage(STORAGE_KEYS.FAVORITES, updated);
  },

  getFilteredFavorites: (search, tag) => {
    const { currentUser } = useUserStore.getState();
    return get().favorites.filter(f => {
      const matchesUser = f.userId === currentUser?.id;
      const matchesSearch = !search || 
        f.title.toLowerCase().includes(search.toLowerCase()) ||
        f.url.toLowerCase().includes(search.toLowerCase());
      const matchesTag = !tag || f.tags.includes(tag);
      return matchesUser && matchesSearch && matchesTag;
    });
  },

  getAllTags: () => {
    const { currentUser } = useUserStore.getState();
    const tags = new Set<string>();
    get().favorites
      .filter(f => f.userId === currentUser?.id)
      .forEach(f => f.tags.forEach(t => tags.add(t)));
    return Array.from(tags);
  },
}));
