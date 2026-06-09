import React from 'react';
import {
  Video,
  Plus,
  Clock,
  Users,
  CheckSquare,
  ListTodo,
  MoreHorizontal,
  Play,
  Square,
  Trash2,
  X,
  ChevronLeft,
  Send,
  Download,
  Copy,
  UserPlus,
} from 'lucide-react';
import type { Meeting, KeyPoint } from '../../types';
import { useMeetingStore } from '../../store/useMeetingStore';
import { useUserStore } from '../../store/useUserStore';
import { Card, CardBody } from '../../components/Card';
import { Avatar, AvatarGroup } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { SearchBar, ProjectFilter } from '../../components/SearchBar';
import { TagBadge } from '../../components/TagBadge';
import { MemberSelect } from '../../components/MemberSelect';
import { formatDate, formatTime, formatDateTime } from '../../utils/date';
import { exportMeetingToMarkdown } from '../../utils/export';
import clsx from 'clsx';

export const Meetings: React.FC = () => {
  const { meetings, getFilteredMeetings, addMeeting, deleteMeeting } = useMeetingStore();
  const { members, projects, currentProjectId, setCurrentProject, currentUser } = useUserStore();

  const [search, setSearch] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [showModal, setShowModal] = React.useState(false);

  const filtered = React.useMemo(() => {
    return getFilteredMeetings(currentProjectId, search)
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [meetings, currentProjectId, search, getFilteredMeetings]);

  const host = (userId: string) => members.find(m => m.id === userId);
  const attendee = (userId: string) => members.find(m => m.id === userId);
  const project = (projectId: string) => projects.find(p => p.id === projectId);
  const selected = meetings.find(m => m.id === selectedId);

  const handleCreateMeeting = (title: string, attendeeIds: string[]) => {
    addMeeting(title, attendeeIds);
    setShowModal(false);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-dark-700/50 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">会议摘要</h2>
          <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowModal(true)}>
            新建会议
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="搜索会议..."
            className="flex-1"
          />
          <ProjectFilter
            projects={projects}
            value={currentProjectId}
            onChange={setCurrentProject}
          />
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {selected ? (
          <MeetingDetail
            meeting={selected}
            host={host(selected.hostId)}
            attendees={selected.attendeeIds.map(id => attendee(id)).filter(Boolean)}
            project={project(selected.projectId)}
            members={members}
            onBack={() => setSelectedId(null)}
            onDelete={() => {
              deleteMeeting(selected.id);
              setSelectedId(null);
            }}
          />
        ) : (
          <div className="h-full overflow-y-auto p-4 space-y-3">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Video size={48} className="text-dark-600 mb-3" />
                <p className="text-dark-400 text-sm">暂无会议</p>
                <p className="text-dark-500 text-xs mt-1">点击"新建会议"开始记录</p>
              </div>
            ) : (
              filtered.map((meeting, index) => (
                <MeetingCard
                  key={meeting.id}
                  meeting={meeting}
                  host={host(meeting.hostId)}
                  attendees={meeting.attendeeIds.map(id => attendee(id)).filter(Boolean)}
                  project={project(meeting.projectId)}
                  style={{ animationDelay: `${index * 30}ms` }}
                  onClick={() => setSelectedId(meeting.id)}
                />
              ))
            )}
          </div>
        )}
      </div>

      {showModal && (
        <NewMeetingModal
          members={members}
          currentUserId={currentUser?.id}
          onSubmit={handleCreateMeeting}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

interface MeetingCardProps {
  meeting: Meeting;
  host?: { id: string; name: string; avatar: string };
  attendees: Array<{ id: string; name: string; avatar: string }>;
  project?: { id: string; name: string; color: string };
  style?: React.CSSProperties;
  onClick: () => void;
}

const MeetingCard: React.FC<MeetingCardProps> = ({
  meeting,
  host,
  attendees,
  project,
  style,
  onClick,
}) => {
  const isOngoing = !meeting.endTime;
  const isUpcoming = new Date(meeting.startTime) > new Date();

  return (
    <Card hover className="animate-fade-in animate-stagger" style={style} onClick={onClick}>
      <CardBody className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className={clsx(
              'w-10 h-10 rounded-xl flex items-center justify-center',
              isOngoing ? 'bg-danger-500/20' : isUpcoming ? 'bg-primary-500/20' : 'bg-dark-700'
            )}>
              <Video size={18} className={clsx(
                isOngoing ? 'text-danger-500' : isUpcoming ? 'text-primary-400' : 'text-dark-400'
              )} />
            </div>
            <div>
              <h4 className="font-medium text-sm text-white">{meeting.title}</h4>
              <div className="flex items-center gap-1.5 text-xs text-dark-500 mt-0.5">
                <Clock size={11} />
                <span>{formatDate(meeting.startTime)}</span>
                <span>·</span>
                <span>{formatTime(meeting.startTime)}</span>
                {meeting.endTime && (
                  <>
                    <span>-</span>
                    <span>{formatTime(meeting.endTime)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <IconButton size="xs">
            <MoreHorizontal size={14} />
          </IconButton>
        </div>

        {isOngoing && (
          <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 bg-danger-500/10 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-danger-500 animate-pulse" />
            <span className="text-xs text-danger-500 font-medium">进行中</span>
          </div>
        )}

        {isUpcoming && (
          <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 bg-primary-500/10 rounded-lg">
            <Clock size={12} className="text-primary-400" />
            <span className="text-xs text-primary-400 font-medium">即将开始</span>
          </div>
        )}

        {meeting.summary && (
          <p className="text-xs text-dark-400 line-clamp-2 mb-3">{meeting.summary}</p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <ListTodo size={12} className="text-dark-500" />
              <span className="text-xs text-dark-500">{meeting.keyPoints.length} 要点</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckSquare size={12} className="text-dark-500" />
              <span className="text-xs text-dark-500">{meeting.todoItems.length} 待办</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users size={12} className="text-dark-500" />
              <span className="text-xs text-dark-500">{meeting.attendeeIds.length}</span>
            </div>
          </div>
          <AvatarGroup users={attendees.filter(Boolean) as any} size="xs" />
        </div>

        {project && (
          <div className="mt-3 pt-3 border-t border-dark-700/50">
            <TagBadge color="default">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              {project.name}
            </TagBadge>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

interface MeetingDetailProps {
  meeting: Meeting;
  host?: { id: string; name: string; avatar: string };
  attendees: Array<{ id: string; name: string; avatar: string }>;
  project?: { id: string; name: string; color: string };
  members: any[];
  onBack: () => void;
  onDelete: () => void;
}

const MeetingDetail: React.FC<MeetingDetailProps> = ({
  meeting,
  host,
  attendees,
  project,
  members,
  onBack,
  onDelete,
}) => {
  const { addKeyPoint, removeKeyPoint, generateTodoFromKeyPoint, endMeeting, updateMeeting } = useMeetingStore();
  const { currentUser } = useUserStore();

  const [keyPointInput, setKeyPointInput] = React.useState('');
  const [summaryInput, setSummaryInput] = React.useState(meeting.summary);
  const [isEditingSummary, setIsEditingSummary] = React.useState(false);
  const [showAddAttendees, setShowAddAttendees] = React.useState(false);

  const isOngoing = !meeting.endTime;

  const handleAddKeyPoint = () => {
    if (!keyPointInput.trim()) return;
    addKeyPoint(meeting.id, keyPointInput.trim());
    setKeyPointInput('');
  };

  const handleSaveSummary = () => {
    updateMeeting(meeting.id, { summary: summaryInput });
    setIsEditingSummary(false);
  };

  const handleExport = () => {
    const markdown = exportMeetingToMarkdown({
      ...meeting,
      hostName: host?.name || '',
      attendeeNames: attendees.map(a => a?.name).filter(Boolean),
    }, members);
    navigator.clipboard.writeText(markdown);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 p-3 border-b border-dark-700/50">
        <IconButton size="sm" onClick={onBack}>
          <ChevronLeft size={16} />
        </IconButton>
        <h3 className="font-medium text-sm text-white flex-1 truncate">{meeting.title}</h3>
        <IconButton size="sm" onClick={handleExport}>
          <Download size={16} />
        </IconButton>
        <IconButton size="sm" onClick={onDelete}>
          <Trash2 size={16} className="text-danger-500" />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between p-3 bg-dark-800/50 rounded-xl">
            <div className="flex items-center gap-2">
              <div className={clsx(
                'w-8 h-8 rounded-lg flex items-center justify-center',
                isOngoing ? 'bg-danger-500/20' : 'bg-success-500/20'
              )}>
                {isOngoing ? (
                  <Play size={14} className="text-danger-500" />
                ) : (
                  <Square size={14} className="text-success-500" />
                )}
              </div>
              <div>
                <p className="text-xs text-dark-400">
                  {formatDate(meeting.startTime)} {formatTime(meeting.startTime)}
                  {meeting.endTime && ` - ${formatTime(meeting.endTime)}`}
                </p>
                <p className="text-xs text-dark-500 mt-0.5">
                  主持人: {host?.name}
                </p>
              </div>
            </div>
            {isOngoing && currentUser?.id === meeting.hostId && (
              <Button size="xs" variant="secondary" onClick={() => endMeeting(meeting.id)}>
                结束会议
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-white">参与人员 ({attendees.length})</h4>
              {currentUser?.id === meeting.hostId && (
                <IconButton size="xs" onClick={() => setShowAddAttendees(!showAddAttendees)}>
                  <UserPlus size={14} />
                </IconButton>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {attendees.map((a, i) => (
                <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-dark-700/50 rounded-full">
                  <Avatar src={a?.avatar} alt={a?.name} size="xs" />
                  <span className="text-xs text-dark-300">{a?.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-white">会议摘要</h4>
              {!isEditingSummary && (
                <IconButton size="xs" onClick={() => setIsEditingSummary(true)}>
                  <Copy size={14} />
                </IconButton>
              )}
            </div>
            {isEditingSummary ? (
              <div className="space-y-2">
                <textarea
                  value={summaryInput}
                  onChange={e => setSummaryInput(e.target.value)}
                  placeholder="记录会议摘要..."
                  rows={3}
                  className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors resize-none"
                />
                <div className="flex gap-2 justify-end">
                  <Button size="xs" variant="secondary" onClick={() => setIsEditingSummary(false)}>
                    取消
                  </Button>
                  <Button size="xs" onClick={handleSaveSummary}>
                    保存
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-dark-300 bg-dark-800/30 rounded-lg p-3 min-h-[60px]">
                {meeting.summary || '暂无摘要，点击编辑添加'}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-white">
                会议要点 ({meeting.keyPoints.length})
              </h4>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={keyPointInput}
                onChange={e => setKeyPointInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddKeyPoint())}
                placeholder="添加会议要点..."
                className="flex-1 bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              />
              <Button size="sm" onClick={handleAddKeyPoint} leftIcon={<Send size={14} />}>
                添加
              </Button>
            </div>

            <div className="space-y-2">
              {meeting.keyPoints.length === 0 ? (
                <p className="text-xs text-dark-500 text-center py-4">暂无要点记录</p>
              ) : (
                meeting.keyPoints.map((keyPoint, index) => (
                  <KeyPointItem
                    key={keyPoint.id}
                    keyPoint={keyPoint}
                    index={index}
                    author={host}
                    onGenerateTodo={() => generateTodoFromKeyPoint(meeting.id, keyPoint.id)}
                    onRemove={() => removeKeyPoint(meeting.id, keyPoint.id)}
                  />
                ))
              )}
            </div>
          </div>

          {meeting.todoItems.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-white">
                生成的待办 ({meeting.todoItems.length})
              </h4>
              <div className="space-y-2">
                {meeting.todoItems.map(todo => (
                  <Card key={todo.id}>
                    <CardBody className="p-3">
                      <div className="flex items-start gap-2">
                        <CheckSquare size={16} className="text-primary-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white">{todo.title}</p>
                          {todo.description && (
                            <p className="text-xs text-dark-500 mt-1">{todo.description}</p>
                          )}
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface KeyPointItemProps {
  keyPoint: KeyPoint;
  index: number;
  author?: { id: string; name: string; avatar: string };
  onGenerateTodo: () => void;
  onRemove: () => void;
}

const KeyPointItem: React.FC<KeyPointItemProps> = ({
  keyPoint,
  index,
  author,
  onGenerateTodo,
  onRemove,
}) => {
  return (
    <Card className="group">
      <CardBody className="p-3">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-medium text-primary-400">{index + 1}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-dark-200">{keyPoint.content}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-dark-500">
                {formatTime(keyPoint.timestamp)}
              </span>
              <span className="text-xs text-dark-600">·</span>
              <span className="text-xs text-dark-500">
                {author?.name}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <IconButton size="xs" onClick={onGenerateTodo} title="生成待办">
              <ListTodo size={12} className="text-primary-400" />
            </IconButton>
            <IconButton size="xs" onClick={onRemove} title="删除">
              <Trash2 size={12} className="text-danger-500" />
            </IconButton>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

interface NewMeetingModalProps {
  members: Array<{ id: string; name: string; avatar: string; email: string }>;
  currentUserId?: string;
  onSubmit: (title: string, attendeeIds: string[]) => void;
  onClose: () => void;
}

const NewMeetingModal: React.FC<NewMeetingModalProps> = ({
  members,
  currentUserId,
  onSubmit,
  onClose,
}) => {
  const [title, setTitle] = React.useState('');
  const [selectedAttendees, setSelectedAttendees] = React.useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit(title.trim(), selectedAttendees);
  };

  const toggleAttendee = (id: string) => {
    if (id === currentUserId) return;
    setSelectedAttendees(prev =>
      prev.includes(id)
        ? prev.filter(a => a !== id)
        : [...prev, id]
    );
  };

  const availableMembers = members.filter(m => m.id !== currentUserId);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-dark-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
          <h3 className="font-display text-lg font-bold text-white">新建会议</h3>
          <IconButton size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">会议标题 *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="输入会议标题..."
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">
              参会人员 ({selectedAttendees.length})
            </label>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {availableMembers.map(member => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => toggleAttendee(member.id)}
                  className={clsx(
                    'w-full flex items-center gap-3 p-2 rounded-lg transition-colors',
                    selectedAttendees.includes(member.id)
                      ? 'bg-primary-500/20 border border-primary-500/30'
                      : 'bg-dark-700/30 hover:bg-dark-700/50 border border-transparent'
                  )}
                >
                  <Avatar src={member.avatar} alt={member.name} size="sm" />
                  <div className="flex-1 text-left">
                    <p className="text-sm text-white">{member.name}</p>
                    <p className="text-xs text-dark-500">{member.email}</p>
                  </div>
                  {selectedAttendees.includes(member.id) && (
                    <CheckSquare size={16} className="text-primary-500" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button type="submit" className="flex-1" disabled={!title.trim()}>
              创建会议
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
