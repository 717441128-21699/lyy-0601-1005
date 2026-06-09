import React from 'react';
import {
  Star,
  Plus,
  ExternalLink,
  Tag,
  Trash2,
  MoreHorizontal,
  Search,
  X,
} from 'lucide-react';
import type { Favorite } from '../../types';
import { useFavoriteStore } from '../../store/useFavoriteStore';
import { useUserStore } from '../../store/useUserStore';
import { Card, CardBody } from '../../components/Card';
import { Button, IconButton } from '../../components/Button';
import { TagBadge } from '../../components/TagBadge';
import { formatDate } from '../../utils/date';
import clsx from 'clsx';

export const Favorites: React.FC = () => {
  const { favorites, getFilteredFavorites, getAllTags, removeFavorite, addFavorite, updateTags, init } = useFavoriteStore();
  const { currentUser } = useUserStore();

  const [search, setSearch] = React.useState('');
  const [selectedTag, setSelectedTag] = React.useState<string | undefined>(undefined);
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const allTags = React.useMemo(() => getAllTags(), [favorites, getAllTags]);

  const filtered = React.useMemo(() => {
    return getFilteredFavorites(search, selectedTag)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [favorites, search, selectedTag, getFilteredFavorites]);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && changes['collabnote_favorites']) {
        init();
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [init]);

  const handleAddCurrentPage = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs[0];
        if (tab && tab.url && tab.title) {
          const favicon = tab.favIconUrl || '';
          const existing = favorites.find(f => f.url === tab.url && f.userId === currentUser?.id);
          if (!existing) {
            addFavorite(tab.url, tab.title, favicon);
          }
        }
      });
    } else {
      const testUrl = 'https://example.com';
      const existing = favorites.find(f => f.url === testUrl && f.userId === currentUser?.id);
      if (!existing) {
        addFavorite(testUrl, '示例网站', '', ['常用']);
      }
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-dark-700/50 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">收藏夹</h2>
          <Button size="sm" leftIcon={<Plus size={14} />} onClick={handleAddCurrentPage}>
            收藏当前页
          </Button>
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="搜索收藏..."
            className="w-full bg-dark-700/50 border border-dark-600 rounded-lg pl-10 pr-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
          />
          {search && (
            <IconButton
              size="xs"
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => setSearch('')}
            >
              <X size={14} />
            </IconButton>
          )}
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setSelectedTag(undefined)}
              className={clsx(
                'px-2.5 py-1 text-xs rounded-full transition-colors',
                !selectedTag
                  ? 'bg-primary-500 text-white'
                  : 'bg-dark-700/50 text-dark-400 hover:bg-dark-700'
              )}
            >
              全部
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? undefined : tag)}
                className={clsx(
                  'px-2.5 py-1 text-xs rounded-full transition-colors',
                  selectedTag === tag
                    ? 'bg-primary-500 text-white'
                    : 'bg-dark-700/50 text-dark-400 hover:bg-dark-700'
                )}
              >
                <Tag size={10} className="inline mr-1" />
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Star size={48} className="text-dark-600 mb-3" />
            <p className="text-dark-400 text-sm">暂无收藏</p>
            <p className="text-dark-500 text-xs mt-1">点击"收藏当前页"添加收藏</p>
          </div>
        ) : (
          filtered.map((favorite, index) => (
            <FavoriteCard
              key={favorite.id}
              favorite={favorite}
              style={{ animationDelay: `${index * 30}ms` }}
              isEditing={editingId === favorite.id}
              allTags={allTags}
              onEdit={() => setEditingId(editingId === favorite.id ? null : favorite.id)}
              onRemove={() => removeFavorite(favorite.id)}
              onUpdateTags={(tags) => {
                updateTags(favorite.id, tags);
                setEditingId(null);
              }}
            />
          ))
        )}
      </div>
    </div>
  );
};

interface FavoriteCardProps {
  favorite: Favorite;
  style?: React.CSSProperties;
  isEditing: boolean;
  allTags: string[];
  onEdit: () => void;
  onRemove: () => void;
  onUpdateTags: (tags: string[]) => void;
}

const FavoriteCard: React.FC<FavoriteCardProps> = ({
  favorite,
  style,
  isEditing,
  allTags,
  onEdit,
  onRemove,
  onUpdateTags,
}) => {
  const [newTag, setNewTag] = React.useState('');
  const [selectedTags, setSelectedTags] = React.useState<string[]>(favorite.tags);

  React.useEffect(() => {
    setSelectedTags(favorite.tags);
  }, [favorite.id, favorite.tags]);

  const handleAddTag = () => {
    if (!newTag.trim()) return;
    if (!selectedTags.includes(newTag.trim())) {
      setSelectedTags([...selectedTags, newTag.trim()]);
    }
    setNewTag('');
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleSave = () => {
    onUpdateTags(selectedTags);
  };

  return (
    <Card hover className="animate-fade-in animate-stagger" style={style}>
      <CardBody className="p-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {favorite.favicon ? (
              <img src={favorite.favicon} alt="" className="w-5 h-5" onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }} />
            ) : (
              <Star size={18} className="text-dark-500" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm text-white line-clamp-1">
                  {favorite.title}
                </h4>
                <p className="text-xs text-dark-500 line-clamp-1 mt-0.5">
                  {favorite.url}
                </p>
              </div>
              <div className="flex items-center gap-0.5">
                <IconButton size="xs" as="a" href={favorite.url} target="_blank">
                  <ExternalLink size={12} />
                </IconButton>
                <IconButton size="xs" onClick={onEdit}>
                  <Tag size={12} />
                </IconButton>
                <IconButton size="xs" onClick={onRemove}>
                  <Trash2 size={12} className="text-danger-500" />
                </IconButton>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-dark-600">{formatDate(favorite.createdAt)}</span>
            </div>

            {isEditing ? (
              <div className="mt-3 pt-3 border-t border-dark-700/50 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {allTags.filter(t => !selectedTags.includes(t)).map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleToggleTag(tag)}
                      className="px-2 py-0.5 text-xs bg-dark-700/50 text-dark-400 rounded-full hover:bg-dark-700 transition-colors"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTags.map(tag => (
                    <TagBadge key={tag} color="primary" onRemove={() => handleToggleTag(tag)}>
                      {tag}
                    </TagBadge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    placeholder="添加新标签..."
                    className="flex-1 bg-dark-700/50 border border-dark-600 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 transition-colors"
                  />
                  <Button size="xs" onClick={handleAddTag}>添加</Button>
                  <Button size="xs" variant="primary" onClick={handleSave}>保存</Button>
                </div>
              </div>
            ) : (
              favorite.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {favorite.tags.slice(0, 3).map((tag, i) => (
                    <TagBadge key={i} color="default">
                      {tag}
                    </TagBadge>
                  ))}
                  {favorite.tags.length > 3 && (
                    <TagBadge color="default">+{favorite.tags.length - 3}</TagBadge>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
};
