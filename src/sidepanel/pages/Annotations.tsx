import React from 'react';
import {
  MessageSquarePlus,
  CheckCircle2,
  Circle,
  Link2,
  MoreHorizontal,
  User,
  Filter,
  X,
  UserPlus,
  Camera,
  ExternalLink,
  ChevronLeft,
  CheckSquare,
} from 'lucide-react';
import type { Annotation } from '../../types';
import { useAnnotationStore } from '../../store/useAnnotationStore';
import { useUserStore } from '../../store/useUserStore';
import { useScreenshotStore } from '../../store/useScreenshotStore';
import { useTaskStore } from '../../store/useTaskStore';
import { Card, CardBody } from '../../components/Card';
import { Avatar, AvatarGroup } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { Comment, CommentInput } from '../../components/Comment';
import { ReactionBar } from '../../components/EmojiPicker';
import { MemberSelect } from '../../components/MemberSelect';
import { SearchBar, ProjectFilter } from '../../components/SearchBar';
import { TagBadge } from '../../components/TagBadge';
import { formatDate } from '../../utils/date';
import clsx from 'clsx';

interface AnnotationsProps {
  onQuickCreate?: () => void;
}

export const Annotations: React.FC<AnnotationsProps> = () => {
  const { 
    annotations, 
    getFilteredAnnotations, 
    toggleReaction, 
    addComment, 
    toggleCommentReaction, 
    assignTo, 
    toggleResolved,
    pendingAnnotation,
    checkPendingAnnotation,
    addAnnotationFromPending,
    clearPendingAnnotation,
  } = useAnnotationStore();
  const { members, projects, currentProjectId, setCurrentProject } = useUserStore();
  const currentUser = useUserStore(state => state.currentUser);
  const { screenshots } = useScreenshotStore();
  const { tasks } = useTaskStore();

  const [search, setSearch] = React.useState('');
  const [filterResolved, setFilterResolved] = React.useState<'all' | 'active' | 'resolved'>('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [assigningId, setAssigningId] = React.useState<string | null>(null);
  const [pendingComment, setPendingComment] = React.useState('');
  const [selectedScreenshotId, setSelectedScreenshotId] = React.useState<string | null>(null);

  const handleNavigateToScreenshot = (screenshotId: string) => {
    setSelectedScreenshotId(screenshotId);
  };

  const author = (userId: string) => members.find(m => m.id === userId);
  const assignee = (userId?: string) => userId ? members.find(m => m.id === userId) : undefined;
  const project = (projectId: string) => projects.find(p => p.id === projectId);

  const selectedScreenshot = screenshots.find(s => s && s.id === selectedScreenshotId);

  React.useEffect(() => {
    checkPendingAnnotation();
  }, [checkPendingAnnotation]);

  const filtered = React.useMemo(() => {
    let result = getFilteredAnnotations(currentProjectId, search);
    if (filterResolved === 'active') {
      result = result.filter(a => !a.resolved);
    } else if (filterResolved === 'resolved') {
      result = result.filter(a => a.resolved);
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [annotations, currentProjectId, search, filterResolved, getFilteredAnnotations]);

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
                  关联内容 ({selectedScreenshot.links.filter((l: any) => l).length})
                </p>
                <div className="space-y-2">
                  {selectedScreenshot.links.filter((l: any) => l).map((link: any) => {
                    if (link.referenceType === 'task') {
                      const linkedTask = tasks.find(t => t && t.id === link.referenceId);
                      if (!linkedTask) return null;
                      return (
                        <div key={link.id} className="flex items-center gap-2 px-2 py-1.5 bg-dark-700/30 rounded-lg">
                          <CheckSquare size={14} className="text-purple-400" />
                          <span className="text-xs text-dark-200 truncate">{linkedTask.title || '未命名任务'}</span>
                        </div>
                      );
                    }
                    if (link.referenceType === 'annotation') {
                      const linkedAnnotation = annotations.find(a => a && a.id === link.referenceId);
                      if (!linkedAnnotation) return null;
                      return (
                        <div key={link.id} className="flex items-center gap-2 px-2 py-1.5 bg-dark-700/30 rounded-lg">
                          <MessageSquarePlus size={14} className="text-blue-400" />
                          <span className="text-xs text-dark-200 truncate">{linkedAnnotation.text || '未命名批注'}</span>
                        </div>
                      );
                    }
                    return null;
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
          <h2 className="font-display text-xl font-bold text-white">侧边批注</h2>
          <Button size="sm" leftIcon={<MessageSquarePlus size={14} />}>
            新建
          </Button>
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="搜索批注..."
        />

        <div className="flex items-center gap-2">
          <ProjectFilter
            projects={projects}
            value={currentProjectId}
            onChange={setCurrentProject}
          />
          <div className="flex items-center gap-1 ml-auto">
            <IconButton size="sm" active={filterResolved === 'all'} onClick={() => setFilterResolved('all')}>
              <Filter size={16} />
            </IconButton>
            <IconButton size="sm" active={filterResolved === 'active'} onClick={() => setFilterResolved('active')}>
              <Circle size={16} />
            </IconButton>
            <IconButton size="sm" active={filterResolved === 'resolved'} onClick={() => setFilterResolved('resolved')}>
              <CheckCircle2 size={16} />
            </IconButton>
          </div>
        </div>
      </div>

      {pendingAnnotation && (
        <div className="mx-4 mt-4 p-4 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30 animate-pulse">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-500/30 flex items-center justify-center">
                <MessageSquarePlus size={16} className="text-primary-400" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-white">新批注</h4>
                <p className="text-xs text-dark-400">
                  来自: {pendingAnnotation.url.length > 30 ? pendingAnnotation.url.slice(0, 30) + '...' : pendingAnnotation.url}
                </p>
              </div>
            </div>
            <IconButton size="xs" onClick={clearPendingAnnotation}>
              <X size={14} />
            </IconButton>
          </div>
          
          <div className="p-3 bg-dark-800/50 rounded-lg mb-3">
            <p className="text-sm text-white font-medium mb-1">选中的文字:</p>
            <p className="text-xs text-dark-300 bg-dark-900/50 p-2 rounded">
              "{pendingAnnotation.text}"
            </p>
          </div>
          
          <div className="mb-3">
            <label className="block text-xs font-medium text-dark-300 mb-1.5">添加评论 (可选)</label>
            <textarea
              value={pendingComment}
              onChange={e => setPendingComment(e.target.value)}
              placeholder="输入你的评论..."
              className="w-full px-3 py-2 bg-dark-800/50 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
              rows={2}
            />
          </div>
          
          <div className="flex gap-2">
            <Button 
              size="sm" 
              className="flex-1"
              onClick={() => {
                addAnnotationFromPending(pendingAnnotation, pendingComment);
                setPendingComment('');
              }}
            >
              保存批注
            </Button>
            <Button 
              size="sm" 
              variant="secondary"
              onClick={() => {
                addAnnotationFromPending(pendingAnnotation, pendingComment);
                setPendingComment('');
              }}
              leftIcon={<UserPlus size={14} />}
            >
              指派
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquarePlus size={48} className="text-dark-600 mb-3" />
            <p className="text-dark-400 text-sm">暂无批注</p>
            <p className="text-dark-500 text-xs mt-1">选中网页文字即可快速创建批注</p>
          </div>
        ) : (
          filtered.map((annotation, index) => (
            <AnnotationCard
              key={annotation.id}
              annotation={annotation}
              author={author(annotation.authorId)}
              assignee={assignee(annotation.assigneeId)}
              project={project(annotation.projectId)}
              currentUserId={currentUser?.id || ''}
              expanded={expandedId === annotation.id}
              assigning={assigningId === annotation.id}
              screenshots={screenshots}
              style={{ animationDelay: `${index * 30}ms` }}
              onToggleExpand={() => setExpandedId(expandedId === annotation.id ? null : annotation.id)}
              onToggleResolved={() => toggleResolved(annotation.id)}
              onReaction={emoji => toggleReaction(annotation.id, emoji)}
              onAssign={userId => {
                assignTo(annotation.id, userId);
                setAssigningId(null);
              }}
              onStartAssign={() => setAssigningId(assigningId === annotation.id ? null : annotation.id)}
              onAddComment={text => addComment(annotation.id, text)}
              onCommentReaction={(commentId, emoji) => toggleCommentReaction(annotation.id, commentId, emoji)}
              onNavigateToScreenshot={handleNavigateToScreenshot}
              members={members}
            />
          ))
        )}
      </div>
        </>
      )}
    </div>
  );
};

interface AnnotationCardProps {
  annotation: Annotation;
  author?: { id: string; name: string; avatar: string };
  assignee?: { id: string; name: string; avatar: string };
  project?: { id: string; name: string; color: string };
  currentUserId: string;
  expanded: boolean;
  assigning: boolean;
  screenshots: any[];
  style?: React.CSSProperties;
  onToggleExpand: () => void;
  onToggleResolved: () => void;
  onReaction: (emoji: string) => void;
  onAssign: (userId: string | null) => void;
  onStartAssign: () => void;
  onAddComment: (text: string) => void;
  onCommentReaction: (commentId: string, emoji: string) => void;
  onNavigateToScreenshot: (screenshotId: string) => void;
  members: Array<{ id: string; name: string; avatar: string; email: string }>;
}

const AnnotationCard: React.FC<AnnotationCardProps> = ({
  annotation,
  author,
  assignee,
  project,
  currentUserId,
  expanded,
  assigning,
  screenshots = [],
  style,
  onToggleExpand,
  onToggleResolved,
  onReaction,
  onAssign,
  onStartAssign,
  onAddComment,
  onCommentReaction,
  onNavigateToScreenshot,
  members,
}) => {
  const linkedScreenshots = screenshots.filter(s =>
    s && s.links && s.links.some((l: any) => 
      l && l.referenceId === annotation.id && l.referenceType === 'annotation'
    )
  );
  return (
    <Card
      hover
      className={clsx(
        'animate-fade-in animate-stagger',
        annotation.resolved && 'opacity-70'
      )}
      style={style}
    >
      <CardBody className="p-4">
        <div className="flex items-start gap-3">
          <Avatar src={author?.avatar} alt={author?.name} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-sm text-white">{author?.name}</span>
                <span className="text-xs text-dark-500">{formatDate(annotation.createdAt)}</span>
                {project && (
                  <TagBadge color="default">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    {project.name}
                  </TagBadge>
                )}
              </div>
              <div className="flex items-center gap-1">
                <IconButton size="xs" onClick={onToggleResolved}>
                  {annotation.resolved ? (
                    <CheckCircle2 size={14} className="text-success-500" />
                  ) : (
                    <Circle size={14} />
                  )}
                </IconButton>
                <IconButton size="xs">
                  <MoreHorizontal size={14} />
                </IconButton>
              </div>
            </div>

            {annotation.selectedText && (
              <blockquote className="mb-2 pl-3 border-l-2 border-primary-500/50 bg-dark-700/30 py-1.5 pr-3 rounded-r-lg">
                <p className="text-xs text-dark-300 italic line-clamp-2">
                  "{annotation.selectedText}"
                </p>
              </blockquote>
            )}

            <p className="text-sm text-dark-200 mb-3">{annotation.text}</p>

            <div className="flex items-center gap-3 mb-3">
              <ReactionBar
                reactions={annotation.reactions}
                currentUserId={currentUserId}
                onToggle={onReaction}
              />

              {assignee ? (
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-xs text-dark-500">指派给</span>
                  <button
                    onClick={onStartAssign}
                    className="flex items-center gap-1 px-2 py-0.5 bg-dark-700/50 hover:bg-dark-600 rounded-full transition-colors"
                  >
                    <Avatar src={assignee.avatar} alt={assignee.name} size="xs" />
                    <span className="text-xs text-dark-300">{assignee.name}</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={onStartAssign}
                  className="ml-auto flex items-center gap-1 px-2 py-1 text-xs text-dark-400 hover:text-primary-400 hover:bg-primary-500/10 rounded-lg transition-colors"
                >
                  <User size={12} />
                  指派
                </button>
              )}
            </div>

            {assigning && (
              <div className="mb-3">
                <MemberSelect
                  members={members as any}
                  value={annotation.assigneeId || null}
                  onChange={onAssign}
                  placeholder="选择成员..."
                />
              </div>
            )}

            <div className="flex items-center gap-4 text-xs text-dark-500 flex-wrap">
              <a
                href={annotation.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 hover:text-primary-400 transition-colors"
                onClick={e => e.stopPropagation()}
              >
                <Link2 size={12} />
                查看原页面
              </a>
              <button
                onClick={onToggleExpand}
                className="flex items-center gap-1 hover:text-primary-400 transition-colors"
              >
                {annotation.comments.length} 条评论
              </button>
              {linkedScreenshots.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigateToScreenshot(linkedScreenshots[0].id);
                  }}
                  className="flex items-center gap-1 text-pink-400 hover:text-pink-300 transition-colors"
                >
                  <Camera size={12} />
                  {linkedScreenshots.length} 张截图
                  <ExternalLink size={10} />
                </button>
              )}
            </div>

            {expanded && linkedScreenshots.length > 0 && (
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

            {expanded && (
              <div className="mt-4 pt-4 border-t border-dark-700/50 space-y-4">
                <div className="space-y-4">
                  {annotation.comments.map(comment => (
                    <Comment
                      key={comment.id}
                      comment={comment}
                      onReaction={emoji => onCommentReaction(comment.id, emoji)}
                    />
                  ))}
                </div>
                <CommentInput onSubmit={onAddComment} />
              </div>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
};
