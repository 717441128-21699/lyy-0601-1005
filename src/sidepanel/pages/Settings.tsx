import React from 'react';
import {
  Settings as SettingsIcon,
  Users,
  FolderKanban,
  Download,
  Shield,
  UserPlus,
  Trash2,
  MoreHorizontal,
  Plus,
  X,
  Check,
  ChevronDown,
  Bell,
} from 'lucide-react';
import type { User, Project, NotificationSettings } from '../../types';
import { useUserStore } from '../../store/useUserStore';
import { useAnnotationStore } from '../../store/useAnnotationStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useScreenshotStore } from '../../store/useScreenshotStore';
import { useMeetingStore } from '../../store/useMeetingStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { Card, CardBody } from '../../components/Card';
import { Button, IconButton } from '../../components/Button';
import { TagBadge } from '../../components/TagBadge';
import { Avatar } from '../../components/Avatar';
import { exportToJSON, exportTasksToCSV } from '../../utils/export';
import clsx from 'clsx';

type TabType = 'team' | 'projects' | 'permissions' | 'export' | 'sync';

const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
  { id: 'team', label: '成员管理', icon: Users },
  { id: 'projects', label: '项目管理', icon: FolderKanban },
  { id: 'permissions', label: '权限设置', icon: Shield },
  { id: 'export', label: '数据导出', icon: Download },
  { id: 'sync', label: '同步设置', icon: SettingsIcon },
];

const roleLabels: Record<string, string> = {
  admin: '管理员',
  member: '成员',
  guest: '访客',
};

const roleColors: Record<string, 'primary' | 'default' | 'accent'> = {
  admin: 'primary',
  member: 'default',
  guest: 'accent',
};

export const Settings: React.FC = () => {
  const { members, projects, currentUser, team, addMember, updateMemberRole, removeMember, addProject } = useUserStore();
  const { annotations } = useAnnotationStore();
  const { tasks } = useTaskStore();
  const { screenshots } = useScreenshotStore();
  const { meetings } = useMeetingStore();
  const { notificationSettings, toggleNotificationType } = useNotificationStore();

  const [activeTab, setActiveTab] = React.useState<TabType>('team');
  const [showAddMember, setShowAddMember] = React.useState(false);
  const [showAddProject, setShowAddProject] = React.useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = React.useState(false);
  const [newMemberName, setNewMemberName] = React.useState('');
  const [newMemberEmail, setNewMemberEmail] = React.useState('');
  const [newMemberRole, setNewMemberRole] = React.useState<'admin' | 'member' | 'guest'>('member');
  const [newProjectName, setNewProjectName] = React.useState('');
  const [newProjectColor, setNewProjectColor] = React.useState('#3B82F6');

  const projectColors = [
    '#3B82F6', '#8B5CF6', '#EC4899', '#F43F5E',
    '#F59E0B', '#10B981', '#06B6D4', '#6366F1',
  ];

  const handleAddMember = () => {
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    addMember(newMemberName.trim(), newMemberEmail.trim(), newMemberRole);
    setNewMemberName('');
    setNewMemberEmail('');
    setShowAddMember(false);
  };

  const handleAddProject = () => {
    if (!newProjectName.trim()) return;
    addProject(newProjectName.trim(), newProjectColor);
    setNewProjectName('');
    setShowAddProject(false);
  };

  const handleExportAll = () => {
    const data = {
      team,
      members,
      projects,
      annotations,
      tasks,
      screenshots,
      meetings,
      exportedAt: new Date(),
    };
    exportToJSON(data, `collabnote-export-${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportTasks = () => {
    const csv = exportTasksToCSV(tasks, members, projects);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `collabnote-tasks-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleNotificationSetting = async (key: keyof NotificationSettings) => {
    await toggleNotificationType(key);
  };

  const notificationSettingItems = [
    { key: 'mention' as const, label: '@提及', icon: Bell, color: 'text-accent-500' },
    { key: 'reply' as const, label: '回复', icon: Bell, color: 'text-primary-400' },
    { key: 'assignment' as const, label: '任务指派', icon: Bell, color: 'text-primary-500' },
    { key: 'due_date' as const, label: '到期提醒', icon: Bell, color: 'text-warning-500' },
    { key: 'task_update' as const, label: '任务更新', icon: Bell, color: 'text-success-500' },
    { key: 'meeting' as const, label: '会议提醒', icon: Bell, color: 'text-accent-400' },
    { key: 'screenshot_annotation' as const, label: '截图标注', icon: Bell, color: 'text-purple-400' },
    { key: 'favorite_update' as const, label: '收藏更新', icon: Bell, color: 'text-yellow-400' },
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-dark-700/50">
        <h2 className="font-display text-xl font-bold text-white">团队设置</h2>
      </div>

      <div className="flex border-b border-dark-700/50 px-2 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-400'
                  : 'border-transparent text-dark-400 hover:text-dark-300'
              )}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'team' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-white">团队成员 ({members.length})</h3>
              <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowAddMember(true)}>
                添加成员
              </Button>
            </div>

            <div className="space-y-2">
              {members.map((member, index) => (
                <MemberItem
                  key={member.id}
                  member={member}
                  isCurrentUser={member.id === currentUser?.id}
                  canEdit={currentUser?.role === 'admin'}
                  style={{ animationDelay: `${index * 30}ms` }}
                  onUpdateRole={(role) => updateMemberRole(member.id, role)}
                  onRemove={() => removeMember(member.id)}
                />
              ))}
            </div>

            {showAddMember && (
              <AddMemberModal
                name={newMemberName}
                email={newMemberEmail}
                role={newMemberRole}
                onNameChange={setNewMemberName}
                onEmailChange={setNewMemberEmail}
                onRoleChange={setNewMemberRole}
                onSubmit={handleAddMember}
                onClose={() => setShowAddMember(false)}
              />
            )}
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-white">项目列表 ({projects.length})</h3>
              <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowAddProject(true)}>
                新建项目
              </Button>
            </div>

            <div className="space-y-2">
              {projects.map((project, index) => (
                <ProjectItem
                  key={project.id}
                  project={project}
                  memberCount={members.length}
                  taskCount={tasks.filter(t => t.projectId === project.id).length}
                  style={{ animationDelay: `${index * 30}ms` }}
                />
              ))}
            </div>

            {showAddProject && (
              <AddProjectModal
                name={newProjectName}
                color={newProjectColor}
                colors={projectColors}
                onNameChange={setNewProjectName}
                onColorChange={setNewProjectColor}
                onSubmit={handleAddProject}
                onClose={() => setShowAddProject(false)}
              />
            )}
          </div>
        )}

        {activeTab === 'permissions' && (
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-white">权限说明</h3>
            <div className="space-y-3">
              <Card>
                <CardBody className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                      <Shield size={16} className="text-primary-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">管理员 (Admin)</h4>
                      <p className="text-xs text-dark-400 mt-1">拥有所有权限，包括成员管理、项目管理、数据导出等</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <TagBadge color="primary">成员管理</TagBadge>
                        <TagBadge color="primary">项目管理</TagBadge>
                        <TagBadge color="primary">数据导出</TagBadge>
                        <TagBadge color="primary">权限设置</TagBadge>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center">
                      <Users size={16} className="text-dark-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">成员 (Member)</h4>
                      <p className="text-xs text-dark-400 mt-1">可以创建和编辑批注、任务、截图，参与会议</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <TagBadge color="default">创建批注</TagBadge>
                        <TagBadge color="default">管理任务</TagBadge>
                        <TagBadge color="default">截图标注</TagBadge>
                        <TagBadge color="default">会议记录</TagBadge>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent-500/20 flex items-center justify-center">
                      <Users size={16} className="text-accent-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">访客 (Guest)</h4>
                      <p className="text-xs text-dark-400 mt-1">仅可查看内容，无法进行编辑操作</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <TagBadge color="accent">查看批注</TagBadge>
                        <TagBadge color="accent">查看任务</TagBadge>
                        <TagBadge color="accent">查看会议</TagBadge>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-white">导出协作记录</h3>

            <div className="space-y-3">
              <Card hover className="cursor-pointer" onClick={handleExportAll}>
                <CardBody className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                        <Download size={18} className="text-primary-500" />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-white">导出全部数据</h4>
                        <p className="text-xs text-dark-400 mt-0.5">
                          包含所有批注、任务、截图、会议记录 (JSON格式)
                        </p>
                        <p className="text-xs text-dark-500 mt-1">
                          {annotations.length} 条批注 · {tasks.length} 个任务 · {screenshots.length} 张截图 · {meetings.length} 次会议
                        </p>
                      </div>
                    </div>
                    <ChevronDown size={18} className="text-dark-500 rotate-[-90deg]" />
                  </div>
                </CardBody>
              </Card>

              <Card hover className="cursor-pointer" onClick={handleExportTasks}>
                <CardBody className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-success-500/20 flex items-center justify-center">
                        <Download size={18} className="text-success-500" />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-white">导出任务列表</h4>
                        <p className="text-xs text-dark-400 mt-0.5">
                          仅导出任务数据 (CSV格式)
                        </p>
                        <p className="text-xs text-dark-500 mt-1">
                          {tasks.length} 个任务
                        </p>
                      </div>
                    </div>
                    <ChevronDown size={18} className="text-dark-500 rotate-[-90deg]" />
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'sync' && (
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-white">同步设置</h3>

            <Card hover className="cursor-pointer" onClick={() => setShowNotificationSettings(true)}>
              <CardBody className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                      <Bell size={18} className="text-primary-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">提醒规则设置</h4>
                      <p className="text-xs text-dark-400 mt-0.5">
                        自定义哪些类型的提醒需要通知
                      </p>
                    </div>
                  </div>
                  <ChevronDown size={18} className="text-dark-500 rotate-[-90deg]" />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-white">跨设备同步</h4>
                      <p className="text-xs text-dark-400 mt-0.5">使用Chrome账户同步数据到其他设备</p>
                    </div>
                    <button className="w-11 h-6 bg-primary-500 rounded-full relative transition-colors">
                      <div className="absolute right-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all" />
                    </button>
                  </div>

                  <div className="p-3 bg-dark-800/50 rounded-lg">
                    <p className="text-xs text-dark-400">
                      数据会通过Chrome Sync API进行同步，需要在Chrome设置中启用同步功能。
                      同步内容包括批注、任务、截图元数据、会议记录等。
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-white">存储位置</h4>
                      <p className="text-xs text-dark-400 mt-0.5">当前存储：Chrome Local Storage + Sync</p>
                    </div>
                    <Check size={16} className="text-success-500" />
                  </div>

                  <div className="pt-2 border-t border-dark-700/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-dark-400">已使用存储空间</span>
                      <span className="text-dark-300">约 {Math.round((annotations.length + tasks.length + screenshots.length + meetings.length) * 0.5)} KB / 5MB</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all"
                        style={{ width: `${Math.min(100, ((annotations.length + tasks.length + screenshots.length + meetings.length) * 0.5 / 5120) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        )}
      </div>

      {showNotificationSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-dark-800 rounded-2xl w-full max-w-md shadow-2xl animate-slide-up max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
              <h3 className="font-display text-lg font-bold text-white">提醒规则设置</h3>
              <IconButton size="sm" onClick={() => setShowNotificationSettings(false)}>
                <X size={16} />
              </IconButton>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {notificationSettingItems.map((item) => {
                const Icon = item.icon;
                const isEnabled = notificationSettings[item.key];
                return (
                  <Card key={item.key}>
                    <CardBody className="p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={clsx(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            isEnabled ? 'bg-primary-500/20' : 'bg-dark-700'
                          )}>
                            <Icon size={18} className={isEnabled ? item.color : 'text-dark-500'} />
                          </div>
                          <p className={clsx(
                            'text-sm font-medium',
                            isEnabled ? 'text-white' : 'text-dark-500'
                          )}>
                            {item.label}
                          </p>
                        </div>
                        <button
                          onClick={() => handleToggleNotificationSetting(item.key)}
                          className={clsx(
                            'w-11 h-6 rounded-full relative transition-colors flex-shrink-0',
                            isEnabled ? 'bg-primary-500' : 'bg-dark-600'
                          )}
                        >
                          <div className={clsx(
                            'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all',
                            isEnabled ? 'right-0.5' : 'left-0.5'
                          )} />
                        </button>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>

            <div className="p-4 border-t border-dark-700/50">
              <Button className="w-full" onClick={() => setShowNotificationSettings(false)}>
                完成
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface MemberItemProps {
  member: User;
  isCurrentUser: boolean;
  canEdit: boolean;
  style?: React.CSSProperties;
  onUpdateRole: (role: 'admin' | 'member' | 'guest') => void;
  onRemove: () => void;
}

const MemberItem: React.FC<MemberItemProps> = ({
  member,
  isCurrentUser,
  canEdit,
  style,
  onUpdateRole,
  onRemove,
}) => {
  const [showRoleMenu, setShowRoleMenu] = React.useState(false);

  return (
    <Card className="animate-fade-in animate-stagger" style={style}>
      <CardBody className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar src={member.avatar} alt={member.name} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm text-white truncate">
                  {member.name}
                  {isCurrentUser && <span className="text-xs text-dark-500 ml-1">(你)</span>}
                </p>
              </div>
              <p className="text-xs text-dark-500 truncate">{member.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && !isCurrentUser ? (
              <div className="relative">
                <button
                  onClick={() => setShowRoleMenu(!showRoleMenu)}
                  className="flex items-center gap-1"
                >
                  <TagBadge color={roleColors[member.role]}>
                    {roleLabels[member.role]}
                    <ChevronDown size={10} className="ml-1" />
                  </TagBadge>
                </button>
                {showRoleMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowRoleMenu(false)} />
                    <div className="absolute right-0 top-full mt-1 bg-dark-800 border border-dark-700 rounded-lg shadow-xl z-20 py-1 min-w-[120px]">
                      {(['admin', 'member', 'guest'] as const).map(role => (
                        <button
                          key={role}
                          onClick={() => {
                            onUpdateRole(role);
                            setShowRoleMenu(false);
                          }}
                          className={clsx(
                            'w-full px-3 py-1.5 text-xs text-left transition-colors',
                            member.role === role
                              ? 'text-primary-400 bg-primary-500/10'
                              : 'text-dark-300 hover:bg-dark-700/50'
                          )}
                        >
                          {member.role === role && <Check size={12} className="inline mr-1.5" />}
                          {roleLabels[role]}
                        </button>
                      ))}
                      <div className="border-t border-dark-700/50 my-1" />
                      <button
                        onClick={() => {
                          onRemove();
                          setShowRoleMenu(false);
                        }}
                        className="w-full px-3 py-1.5 text-xs text-left text-danger-500 hover:bg-danger-500/10 transition-colors"
                      >
                        移除成员
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <TagBadge color={roleColors[member.role]}>
                {roleLabels[member.role]}
              </TagBadge>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

interface ProjectItemProps {
  project: Project;
  memberCount: number;
  taskCount: number;
  style?: React.CSSProperties;
}

const ProjectItem: React.FC<ProjectItemProps> = ({
  project,
  memberCount,
  taskCount,
  style,
}) => {
  return (
    <Card className="animate-fade-in animate-stagger" style={style}>
      <CardBody className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${project.color}20` }}
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: project.color }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{project.name}</p>
              <p className="text-xs text-dark-500">
                {memberCount} 成员 · {taskCount} 任务
              </p>
            </div>
          </div>
          <IconButton size="xs">
            <MoreHorizontal size={14} />
          </IconButton>
        </div>
      </CardBody>
    </Card>
  );
};

interface AddMemberModalProps {
  name: string;
  email: string;
  role: 'admin' | 'member' | 'guest';
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onRoleChange: (v: 'admin' | 'member' | 'guest') => void;
  onSubmit: () => void;
  onClose: () => void;
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({
  name,
  email,
  role,
  onNameChange,
  onEmailChange,
  onRoleChange,
  onSubmit,
  onClose,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-dark-800 rounded-2xl w-full max-w-md shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
          <h3 className="font-display text-lg font-bold text-white">添加成员</h3>
          <IconButton size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">姓名 *</label>
            <input
              type="text"
              value={name}
              onChange={e => onNameChange(e.target.value)}
              placeholder="输入成员姓名"
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">邮箱 *</label>
            <input
              type="email"
              value={email}
              onChange={e => onEmailChange(e.target.value)}
              placeholder="输入邮箱地址"
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">角色</label>
            <div className="flex gap-2">
              {(['admin', 'member', 'guest'] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onRoleChange(r)}
                  className={clsx(
                    'flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    role === r
                      ? 'bg-primary-500 text-white'
                      : 'bg-dark-700/50 text-dark-400 hover:bg-dark-700'
                  )}
                >
                  {roleLabels[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button type="submit" className="flex-1" disabled={!name.trim() || !email.trim()}>
              添加
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddProjectModalProps {
  name: string;
  color: string;
  colors: string[];
  onNameChange: (v: string) => void;
  onColorChange: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

const AddProjectModal: React.FC<AddProjectModalProps> = ({
  name,
  color,
  colors,
  onNameChange,
  onColorChange,
  onSubmit,
  onClose,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-dark-800 rounded-2xl w-full max-w-md shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
          <h3 className="font-display text-lg font-bold text-white">新建项目</h3>
          <IconButton size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">项目名称 *</label>
            <input
              type="text"
              value={name}
              onChange={e => onNameChange(e.target.value)}
              placeholder="输入项目名称"
              className="w-full bg-dark-700/50 border border-dark-600 rounded-lg px-3 py-2 text-sm text-white placeholder-dark-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">项目颜色</label>
            <div className="flex flex-wrap gap-2">
              {colors.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onColorChange(c)}
                  className={clsx(
                    'w-8 h-8 rounded-full transition-all',
                    color === c && 'ring-2 ring-white scale-110'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button type="submit" className="flex-1" disabled={!name.trim()}>
              创建
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
