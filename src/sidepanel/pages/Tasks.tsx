import React from 'react';
import {
  Plus,
  Calendar,
  MessageSquare,
  MoreHorizontal,
  GripVertical,
  LayoutGrid,
  List,
  X,
  Camera,
  ExternalLink,
  ChevronLeft,
  CheckSquare,
} from 'lucide-react';
import { formatDate } from '../../utils/date';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  pointerWithin,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task, TaskStatus, TaskPriority } from '../../types';
import { useTaskStore } from '../../store/useTaskStore';
import { useUserStore } from '../../store/useUserStore';
import { useScreenshotStore } from '../../store/useScreenshotStore';
import { Card, CardBody } from '../../components/Card';
import { Avatar } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { TagBadge } from '../../components/TagBadge';
import { SearchBar, ProjectFilter } from '../../components/SearchBar';
import { MemberSelect } from '../../components/MemberSelect';
import { formatDueDate, getDateColor, isOverdue } from '../../utils/date';
import { generateId } from '../../utils/storage';
import clsx from 'clsx';

const statuses: { id: TaskStatus; title: string; color: string }[] = [
  { id: 'todo', title: '待办', color: 'bg-dark-500' },
  { id: 'in_progress', title: '进行中', color: 'bg-primary-500' },
  { id: 'review', title: '审核中', color: 'bg-accent-500' },
  { id: 'done', title: '已完成', color: 'bg-success-500' },
];

const priorities: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
  { value: 'urgent', label: '紧急' },
];

export const Tasks: React.FC = () => {
  const { tasks, getTasksByStatus, addTask, updateTaskStatus, updateTask, updateTaskOrder } = useTaskStore();
  const { members, projects, currentProjectId, setCurrentProject, currentUser } = useUserStore();
  const { screenshots } = useScreenshotStore();

  const [search, setSearch] = React.useState('');
  const [viewMode, setViewMode] = React.useState<'board' | 'list'>('board');
  const [showModal, setShowModal] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [selectedScreenshotId, setSelectedScreenshotId] = React.useState<string | null>(null);

  const handleNavigateToScreenshot = (screenshotId: string) => {
    setSelectedScreenshotId(screenshotId);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const getFilteredTasks = React.useCallback((status: TaskStatus) => {
    let result = getTasksByStatus(status, currentProjectId);
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(t =>
        t.title.toLowerCase().includes(s) ||
        t.description.toLowerCase().includes(s)
      );
    }
    return result;
  }, [getTasksByStatus, currentProjectId, search]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = () => {
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveId(null);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) {
      setActiveId(null);
      return;
    }

    const activeTask = tasks.find(t => t.id === activeId);
    if (!activeTask) {
      setActiveId(null);
      return;
    }

    let newStatus: TaskStatus | null = null;

    if (overId.startsWith('column-')) {
      newStatus = overId.replace('column-', '') as TaskStatus;
    } else {
      const overTask = tasks.find(t => t.id === overId);
      if (overTask) {
        newStatus = overTask.status;
      }
    }

    if (!newStatus) {
      setActiveId(null);
      return;
    }

    const updatedTasks = tasks.map(t => 
      t.id === activeId ? { ...t, status: newStatus } : t
    );

    const activeIndex = updatedTasks.findIndex(t => t.id === activeId);
    if (activeIndex === -1) {
      setActiveId(null);
      return;
    }
    
    const newStatusTasks = updatedTasks.filter(t => t.status === newStatus && t.id !== activeId);
    const insertIndex = overId.startsWith('column-') 
      ? newStatusTasks.length 
      : newStatusTasks.findIndex(t => t.id === overId);
    
    const finalInsertIndex = insertIndex < 0 ? newStatusTasks.length : insertIndex;

    const otherTasks = updatedTasks.filter(t => t.id !== activeId);
    const newStatusWithActive = [...newStatusTasks];
    newStatusWithActive.splice(finalInsertIndex, 0, updatedTasks[activeIndex]);

    const finalTasks = [...otherTasks.filter(t => t.status !== newStatus), ...newStatusWithActive];

    statuses.forEach(status => {
      finalTasks.filter(t => t.status === status.id).forEach((t, i) => {
        t.order = i;
      });
    });

    updateTaskOrder(finalTasks);
    setActiveId(null);
  };

  const handleCreateTask = (data: Partial<Task>) => {
    addTask(data);
    setShowModal(false);
  };

  const author = (userId: string) => members.find(m => m.id === userId);
  const assignee = (userId?: string) => userId ? members.find(m => m.id === userId) : undefined;
  const project = (projectId: string) => projects.find(p => p.id === projectId);

  const selectedScreenshot = screenshots.find(s => s && s.id === selectedScreenshotId);

  return (
    <div className="h-full flex flex-col">
      {selectedScreenshot ? (
        <div className="h-full flex flex-col bg-dark-800">
          <div className="flex items-center gap-2 p-3 border-b border-dark-700/50">
            <IconButton size="sm" onClick={() => setSelectedScreenshotId(null)}>
              <ChevronLeft size={16} />
            </IconButton>
            <h3 className="font-medium text-sm text-white flex-1 truncate">{selectedScreenshot.title || '截图详情'}</h3>
            {selectedScreenshot.url && (
              <a
                href={selectedScreenshot.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-dark-400 hover:text-primary-400 transition-colors"
              >
                <ExternalLink size={12} />
                原页面
              </a>
            )}
          </div>
          <div className="flex-1 overflow-auto p-4 bg-dark-900/50">
            {selectedScreenshot.imageData ? (
              <img
                src={selectedScreenshot.imageData}
                alt={selectedScreenshot.title || '截图'}
                className="w-full rounded-lg shadow-2xl"
              />
            ) : (
              <div className="w-full h-64 flex items-center justify-center bg-dark-800 rounded-lg">
                <Camera size={48} className="text-dark-600" />
              </div>
            )}
          </div>
          <div className="p-3 border-t border-dark-700/50 bg-dark-800/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {author(selectedScreenshot.authorId)?.avatar && (
                  <Avatar src={author(selectedScreenshot.authorId)?.avatar} size="sm" />
                )}
                <div>
                  <p className="text-sm text-white">{author(selectedScreenshot.authorId)?.name || '未知用户'}</p>
                  <p className="text-xs text-dark-500">{selectedScreenshot.createdAt ? formatDate(selectedScreenshot.createdAt) : ''}</p>
                </div>
              </div>
              {project(selectedScreenshot.projectId) && (
                <TagBadge color="default">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: project(selectedScreenshot.projectId)?.color }}
                  />
                  {project(selectedScreenshot.projectId)?.name}
                </TagBadge>
              )}
            </div>
            {selectedScreenshot.annotations && selectedScreenshot.annotations.length > 0 && (
              <div className="mt-3 pt-3 border-t border-dark-700/50">
                <p className="text-xs text-dark-400 mb-2">
                  标注列表 ({selectedScreenshot.annotations.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedScreenshot.annotations.filter(a => a).map((ann: any, index: number) => (
                    <span
                      key={ann.id || index}
                      className="px-2 py-1 text-xs rounded-lg bg-dark-700/50 text-dark-400"
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-1"
                        style={{ backgroundColor: ann.color || '#8B5CF6' }}
                      />
                      {ann.type || '标注'} {index + 1}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {selectedScreenshot.links && selectedScreenshot.links.length > 0 && (
              <div className="mt-3 pt-3 border-t border-dark-700/50">
                <p className="text-xs text-dark-400 mb-2">
                  关联任务 ({selectedScreenshot.links.filter((l: any) => l && l.referenceType === 'task').length})
                </p>
                <div className="space-y-2">
                  {selectedScreenshot.links.filter((l: any) => l && l.referenceType === 'task').map((link: any) => {
                    const linkedTask = tasks.find(t => t && t.id === link.referenceId);
                    if (!linkedTask) return null;
                    return (
                      <div key={link.id} className="flex items-center gap-2 px-2 py-1.5 bg-dark-700/30 rounded-lg">
                        <CheckSquare size={14} className="text-purple-400" />
                        <span className="text-xs text-dark-200 truncate">{linkedTask.title || '未命名任务'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="p-4 border-b border-dark-700/50 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">任务看板</h2>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-dark-700/50 rounded-lg p-0.5">
                  <IconButton size="xs" active={viewMode === 'board'} onClick={() => setViewMode('board')}>
                    <LayoutGrid size={14} />
                  </IconButton>
                  <IconButton size="xs" active={viewMode === 'list'} onClick={() => setViewMode('list')}>
                    <List size={14} />
                  </IconButton>
                </div>
                <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowModal(true)}>
                  新建任务
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="搜索任务..."
                className="flex-1"
              />
              <ProjectFilter
                projects={projects}
                value={currentProjectId}
                onChange={setCurrentProject}
              />
            </div>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
        {viewMode === 'board' ? (
          <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
            <div className="flex gap-4 h-full min-w-max">
              {statuses.map(status => (
                <TaskColumn
                  key={status.id}
                  status={status}
                  tasks={getFilteredTasks(status.id)}
                  activeId={activeId}
                  onExpand={setExpandedId}
                  expandedId={expandedId}
                  author={author}
                  assignee={assignee}
                  project={project}
                  screenshots={screenshots}
                  onUpdateTask={updateTask}
                  onNavigateToScreenshot={handleNavigateToScreenshot}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {['todo', 'in_progress', 'review', 'done'].map(status => (
              <React.Fragment key={status}>
                {getFilteredTasks(status as TaskStatus).length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-1 h-4 rounded-full ${statuses.find(s => s.id === status)?.color}`} />
                      <h3 className="font-medium text-sm text-dark-300">
                        {statuses.find(s => s.id === status)?.title}
                      </h3>
                      <span className="text-xs text-dark-500">
                        ({getFilteredTasks(status as TaskStatus).length})
                      </span>
                    </div>
                    <SortableContext
                      items={getFilteredTasks(status as TaskStatus).map(t => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {getFilteredTasks(status as TaskStatus).map((task, index) => (
                          <SortableTaskCard
                            key={task.id}
                            task={task}
                            index={index}
                            isActive={activeId === task.id}
                            isExpanded={expandedId === task.id}
                            author={author}
                            assignee={assignee}
                            project={project}
                            screenshots={screenshots}
                            onToggleExpand={() => setExpandedId(expandedId === task.id ? null : task.id)}
                            onUpdateTask={updateTask}
                            onNavigateToScreenshot={handleNavigateToScreenshot}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </DndContext>
        </>
      )}

      {showModal && (
        <TaskModal
          members={members}
          projects={projects}
          currentProjectId={currentProjectId}
          currentUserId={currentUser?.id}
          onSubmit={handleCreateTask}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

interface TaskColumnProps {
  status: { id: TaskStatus; title: string; color: string };
  tasks: Task[];
  activeId: string | null;
  expandedId: string | null;
  onExpand: (id: string | null) => void;
  author: (userId: string) => any;
  assignee: (userId?: string) => any;
  project: (projectId: string) => any;
  screenshots: any[];
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onNavigateToScreenshot: (screenshotId: string) => void;
}

const TaskColumn: React.FC<TaskColumnProps> = ({
  status,
  tasks,
  activeId,
  expandedId,
  onExpand,
  author,
  assignee,
  project,
  screenshots,
  onUpdateTask,
  onNavigateToScreenshot,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status.id}`,
  });

  return (
    <div
      id={`column-${status.id}`}
      className="w-72 flex-shrink-0 flex flex-col h-full"
    >
      <div className="flex items-center gap-2 mb-3 px-1">
        <div className={`w-2 h-2 rounded-full ${status.color}`} />
        <h3 className="font-medium text-sm text-dark-200">{status.title}</h3>
        <span className="text-xs text-dark-500 bg-dark-700/50 px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={clsx(
          "flex-1 bg-dark-800/50 rounded-xl p-2 min-h-[200px] flex flex-col transition-colors",
          isOver && "bg-dark-700/70 ring-2 ring-primary-500/50"
        )}
        onDragOver={e => e.preventDefault()}
        data-column-id={status.id}
      >
        <SortableContext
          items={tasks.map(t => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2 overflow-y-auto flex-1 min-h-[200px]">
            {tasks.map((task, index) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                index={index}
                isActive={activeId === task.id}
                isExpanded={expandedId === task.id}
                author={author}
                assignee={assignee}
                project={project}
                screenshots={screenshots}
                onToggleExpand={() => onExpand(expandedId === task.id ? null : task.id)}
                onUpdateTask={onUpdateTask}
                onNavigateToScreenshot={onNavigateToScreenshot}
              />
            ))}
            {tasks.length === 0 && (
              <div className="h-full flex items-center justify-center py-8 min-h-[180px]">
                <div className="text-center pointer-events-none">
                  <p className="text-xs text-dark-500">暂无任务</p>
                  <p className="text-xs text-dark-600 mt-1">拖拽任务到此处</p>
                </div>
              </div>
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  );
};

interface SortableTaskCardProps {
  task: Task;
  index: number;
  isActive: boolean;
  isExpanded: boolean;
  author: (userId: string) => any;
  assignee: (userId?: string) => any;
  project: (projectId: string) => any;
  screenshots: any[];
  onToggleExpand: () => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onNavigateToScreenshot: (screenshotId: string) => void;
}

const SortableTaskCard: React.FC<SortableTaskCardProps> = ({
  task,
  index,
  isActive,
  isExpanded,
  author,
  screenshots = [],
  assignee,
  project,
  onNavigateToScreenshot,
  onToggleExpand,
  onUpdateTask,
}) => {
  const linkedScreenshots = screenshots.filter(s =>
    s && s.links && s.links.some((l: any) => 
      l && l.referenceId === task.id && l.referenceType === 'task'
    )
  );
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    animationDelay: `${index * 20}ms`,
  } as React.CSSProperties;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        'animate-fade-in animate-stagger',
        isActive && 'ring-2 ring-primary-500'
      )}
    >
      <Card hover onClick={onToggleExpand}>
        <CardBody className="p-3">
          <div className="flex items-start gap-2">
            <button
              {...attributes}
              {...listeners}
              className="mt-0.5 p-0.5 text-dark-500 hover:text-dark-300 cursor-grab active:cursor-grabbing transition-colors"
            >
              <GripVertical size={14} />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h4 className="font-medium text-sm text-white line-clamp-2 flex-1">
                  {task.title}
                </h4>
                <IconButton size="xs">
                  <MoreHorizontal size={14} />
                </IconButton>
              </div>

              {task.description && isExpanded && (
                <p className="text-xs text-dark-400 mb-3 line-clamp-3">
                  {task.description}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 mb-2">
                <PriorityBadge priority={task.priority} />
                {task.tags.slice(0, 2).map((tag, i) => (
                  <TagBadge key={i} color="default">
                    {tag}
                  </TagBadge>
                ))}
                {task.tags.length > 2 && (
                  <TagBadge color="default">+{task.tags.length - 2}</TagBadge>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  {task.dueDate && (
                    <div className={clsx(
                      'flex items-center gap-1 text-xs',
                      getDateColor(task.dueDate),
                      isOverdue(task.dueDate) && 'animate-pulse'
                    )}>
                      <Calendar size={12} />
                      <span>{formatDueDate(task.dueDate)}</span>
                    </div>
                  )}
                  {task.comments.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-dark-500">
                      <MessageSquare size={12} />
                      <span>{task.comments.length}</span>
                    </div>
                  )}
                  {linkedScreenshots.length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToScreenshot(linkedScreenshots[0].id);
                      }}
                      className="flex items-center gap-1 text-xs text-pink-400 hover:text-pink-300 transition-colors"
                    >
                      <Camera size={12} />
                      <span>{linkedScreenshots.length}</span>
                      <ExternalLink size={10} />
                    </button>
                  )}
                </div>
                {assignee(task.assigneeId) && (
                  <Avatar src={assignee(task.assigneeId)?.avatar} alt={assignee(task.assigneeId)?.name} size="xs" />
                )}
              </div>

              {isExpanded && linkedScreenshots.length > 0 && (
                <div className="mt-3 pt-3 border-t border-dark-700/50">
                  <p className="text-xs text-dark-400 mb-2">
                    关联截图 ({linkedScreenshots.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {linkedScreenshots.map((screenshot: any) => (
                      <button
                        key={screenshot.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateToScreenshot(screenshot.id);
                        }}
                        className="group relative w-20 h-14 rounded-lg overflow-hidden bg-dark-700 hover:ring-2 hover:ring-primary-500 transition-all"
                      >
                        <img
                          src={screenshot.imageData}
                          alt={screenshot.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-dark-900/0 group-hover:bg-dark-900/50 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <ExternalLink size={16} className="text-white" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isExpanded && task.comments.length > 0 && (
                <div className="mt-3 pt-3 border-t border-dark-700/50 space-y-2">
                  {task.comments.slice(0, 2).map(comment => (
                    <div key={comment.id} className="flex gap-2">
                      <Avatar src={author(comment.authorId)?.avatar} size="xs" />
                      <div className="flex-1 bg-dark-700/30 rounded-lg p-2">
                        <p className="text-xs text-dark-300">{comment.text}</p>
                      </div>
                    </div>
                  ))}
                  {task.comments.length > 2 && (
                    <p className="text-xs text-dark-500 text-center">
                      还有 {task.comments.length - 2} 条评论
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

interface TaskModalProps {
  members: Array<{ id: string; name: string; avatar: string; email: string }>;
  projects: Array<{ id: string; name: string; color: string }>;
  currentProjectId: string | null;
  currentUserId?: string;
  onSubmit: (data: Partial<Task>) => void;
  onClose: () => void;
}

const TaskModal: React.FC<TaskModalProps> = ({
  members,
  projects,
  currentProjectId,
  currentUserId,
  onSubmit,
  onClose,
}) => {
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [priority, setPriority] = React.useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = React.useState('');
  const [assigneeId, setAssigneeId] = React.useState<string | null>(null);
  const [projectId, setProjectId] = React.useState(currentProjectId || '');
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [status, setStatus] = React.useState<TaskStatus>('todo');

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      status,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assigneeId: assigneeId || undefined,
      projectId: projectId || undefined,
      tags,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-dark-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
          <h3 className="font-display text-lg font-bold text-white">新建任务</h3>
          <IconButton size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">任务标题 *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="输入任务标题..."
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">任务描述</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="输入任务描述..."
              rows={3}
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">优先级</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              >
                {priorities.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">状态</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              >
                {statuses.map(s => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">截止日期</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">所属项目</label>
              <select
                value={projectId}
                onChange={e => setProjectId(e.target.value)}
                className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              >
                <option value="">选择项目</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">指派成员</label>
            <MemberSelect
              members={members as any}
              value={assigneeId}
              onChange={setAssigneeId}
              placeholder="选择成员..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">标签</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                placeholder="输入标签..."
                className="flex-1 bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              />
              <Button type="button" size="sm" onClick={handleAddTag}>添加</Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map((tag, i) => (
                  <TagBadge key={i} color="primary" onRemove={() => handleRemoveTag(tag)}>
                    {tag}
                  </TagBadge>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button type="submit" className="flex-1" disabled={!title.trim()}>
              创建任务
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
