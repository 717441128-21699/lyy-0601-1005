import React from 'react';
import {
  FileText,
  Calendar,
  Download,
  Filter,
  Search,
  RotateCcw,
  MessageSquare,
  CheckSquare,
  Camera,
  Star,
  Users,
  ChevronDown,
  X,
} from 'lucide-react';
import type { Activity, ActivityType, ActivityFilters } from '../../types';
import { useActivityStore } from '../../store/useActivityStore';
import { useUserStore } from '../../store/useUserStore';
import { Card, CardBody } from '../../components/Card';
import { Button, IconButton } from '../../components/Button';
import { Avatar } from '../../components/Avatar';

const typeConfig: Record<ActivityType, { label: string; icon: React.ElementType; color: string }> = {
  annotation: { label: '批注', icon: MessageSquare, color: 'text-blue-400 bg-blue-500/10' },
  task: { label: '任务', icon: CheckSquare, color: 'text-purple-400 bg-purple-500/10' },
  screenshot: { label: '截图', icon: Camera, color: 'text-pink-400 bg-pink-500/10' },
  meeting: { label: '会议', icon: Users, color: 'text-green-400 bg-green-500/10' },
  favorite: { label: '收藏', icon: Star, color: 'text-yellow-400 bg-yellow-500/10' },
};

interface ActivityCardProps {
  activity: Activity;
  author: any;
  assignee: any;
  project: any;
}

const ActivityCard: React.FC<ActivityCardProps> = ({ activity, author, assignee, project }) => {
  const config = typeConfig[activity.type];
  const Icon = config.icon;

  return (
    <Card className="hover:bg-dark-700/30 transition-colors cursor-pointer">
      <CardBody className="p-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg ${config.color}`}>
            <Icon size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs px-2 py-0.5 rounded-full ${config.color}`}>
                {config.label}
              </span>
              {project && (
                <span className="text-xs text-dark-400">
                  {project.name}
                </span>
              )}
            </div>
            <h4 className="font-medium text-sm text-dark-100 mb-1 line-clamp-1">
              {activity.title}
            </h4>
            <p className="text-xs text-dark-400 mb-2 line-clamp-2">
              {activity.description}
            </p>
            {activity.url && (
              <p className="text-xs text-blue-400 mb-2 truncate">
                {activity.url}
              </p>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {author && (
                  <div className="flex items-center gap-1">
                    <Avatar src={author.avatar} size="xs" />
                    <span className="text-xs text-dark-400">{author.name}</span>
                  </div>
                )}
                {assignee && (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-dark-500">→</span>
                    <Avatar src={assignee.avatar} size="xs" />
                    <span className="text-xs text-dark-400">{assignee.name}</span>
                  </div>
                )}
              </div>
              <span className="text-xs text-dark-500">
                {new Date(activity.createdAt).toLocaleString('zh-CN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export const Activities: React.FC = () => {
  const { activities, filters, setFilters, resetFilters, init, loadActivities, getFilteredActivities, exportActivities } = useActivityStore();
  const { members, projects, currentUser } = useUserStore();

  const [showFilters, setShowFilters] = React.useState(false);
  const [showExportMenu, setShowExportMenu] = React.useState(false);

  React.useEffect(() => {
    init();
  }, [init]);

  React.useEffect(() => {
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync') {
        if (changes['collabnote_annotations'] || changes['collabnote_tasks'] || 
            changes['collabnote_screenshots'] || changes['collabnote_meetings'] || 
            changes['collabnote_favorites']) {
          loadActivities();
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [loadActivities]);

  const filteredActivities = React.useMemo(() => {
    return getFilteredActivities();
  }, [getFilteredActivities, activities, filters]);

  const toggleType = (type: ActivityType) => {
    const currentTypes = [...filters.types];
    const index = currentTypes.indexOf(type);
    if (index > -1) {
      currentTypes.splice(index, 1);
    } else {
      currentTypes.push(type);
    }
    setFilters({ types: currentTypes });
  };

  const exportRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="h-full flex flex-col bg-dark-800">
      <div className="p-4 border-b border-dark-700/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-lg font-semibold text-dark-100">协作记录</h1>
            <p className="text-xs text-dark-400 mt-1">
              共 {filteredActivities.length} 条记录
            </p>
          </div>
          <div className="flex items-center gap-2">
            <IconButton
              variant="ghost"
              onClick={() => setShowFilters(!showFilters)}
              active={showFilters}
            >
              <Filter size={18} />
            </IconButton>
            <div className="relative" ref={exportRef}>
              <IconButton
                variant="ghost"
                onClick={() => setShowExportMenu(!showExportMenu)}
              >
                <Download size={18} />
              </IconButton>
              {showExportMenu && (
                <div className="absolute right-0 top-full mt-2 bg-dark-700 rounded-lg shadow-xl border border-dark-600 py-2 z-50 min-w-[140px]">
                  <button
                    className="w-full px-4 py-2 text-left text-sm text-dark-200 hover:bg-dark-600 flex items-center gap-2"
                    onClick={() => {
                      exportActivities('json');
                      setShowExportMenu(false);
                    }}
                  >
                    <FileText size={16} />
                    导出 JSON
                  </button>
                  <button
                    className="w-full px-4 py-2 text-left text-sm text-dark-200 hover:bg-dark-600 flex items-center gap-2"
                    onClick={() => {
                      exportActivities('csv');
                      setShowExportMenu(false);
                    }}
                  >
                    <FileText size={16} />
                    导出 CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" size={18} />
          <input
            type="text"
            placeholder="搜索记录..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="w-full pl-10 pr-4 py-2 bg-dark-700/50 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder:text-dark-500 focus:outline-none focus:border-blue-500"
          />
          {filters.search && (
            <IconButton
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => setFilters({ search: '' })}
            >
              <X size={16} />
            </IconButton>
          )}
        </div>

        {showFilters && (
          <div className="mt-4 space-y-4 p-4 bg-dark-700/30 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-dark-200">筛选条件</span>
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw size={14} className="mr-1" />
                重置
              </Button>
            </div>

            <div>
              <label className="text-xs text-dark-400 mb-2 block">项目</label>
              <select
                value={filters.projectId || ''}
                onChange={(e) => setFilters({ projectId: e.target.value || null })}
                className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">全部项目</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-dark-400 mb-2 block">成员</label>
              <select
                value={filters.memberId || ''}
                onChange={(e) => setFilters({ memberId: e.target.value || null })}
                className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">全部成员</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-dark-400 mb-2 block">类型</label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(typeConfig) as ActivityType[]).map(type => {
                  const config = typeConfig[type];
                  const TypeIcon = config.icon;
                  const isActive = filters.types.includes(type);
                  return (
                    <button
                      key={type}
                      onClick={() => toggleType(type)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors ${
                        isActive
                          ? `${config.color} border border-current`
                          : 'bg-dark-600/50 text-dark-400 border border-transparent hover:bg-dark-600'
                      }`}
                    >
                      <TypeIcon size={14} />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-dark-400 mb-2 block">开始日期</label>
                <input
                  type="date"
                  value={filters.dateRange.start ? new Date(filters.dateRange.start).toISOString().split('T')[0] : ''}
                  onChange={(e) => setFilters({
                    dateRange: {
                      ...filters.dateRange,
                      start: e.target.value ? new Date(e.target.value) : null,
                    },
                  })}
                  className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-2 block">结束日期</label>
                <input
                  type="date"
                  value={filters.dateRange.end ? new Date(filters.dateRange.end).toISOString().split('T')[0] : ''}
                  onChange={(e) => setFilters({
                    dateRange: {
                      ...filters.dateRange,
                      end: e.target.value ? new Date(e.target.value) : null,
                    },
                  })}
                  className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredActivities.length > 0 ? (
          filteredActivities.map(activity => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              author={members.find(m => m.id === activity.authorId)}
              assignee={activity.assigneeId ? members.find(m => m.id === activity.assigneeId) : null}
              project={projects.find(p => p.id === activity.projectId)}
            />
          ))
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <div className="w-16 h-16 rounded-full bg-dark-700/50 flex items-center justify-center mb-4">
              <FileText size={32} className="text-dark-500" />
            </div>
            <p className="text-sm text-dark-400 mb-1">暂无协作记录</p>
            <p className="text-xs text-dark-500">调整筛选条件或开始创建内容</p>
          </div>
        )}
      </div>
    </div>
  );
};
