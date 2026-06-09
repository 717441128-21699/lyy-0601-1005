import type { Annotation, Task, Screenshot, Meeting, Project, User } from '../types';

interface ExportData {
  annotations: Annotation[];
  tasks: Task[];
  screenshots: Screenshot[];
  meetings: Meeting[];
  projects: Project[];
  users: User[];
  exportedAt: Date;
  version: string;
}

export function exportToJSON(data: Partial<ExportData>, filename?: string): string {
  const jsonStr = JSON.stringify(data, null, 2);
  if (filename) {
    downloadFile(jsonStr, `${filename}.json`, 'application/json');
  }
  return jsonStr;
}

export function exportTasksToCSV(tasks: Task[], users?: User[], projects?: Project[]): string {
  const headers = ['ID', '标题', '描述', '状态', '优先级', '截止日期', '项目', '负责人', '标签', '创建时间'];
  
  const rows = tasks.map(task => {
    const project = projects.find(p => p.id === task.projectId);
    const assignee = users.find(u => u.id === task.assigneeId);
    return [
      task.id,
      `"${task.title.replace(/"/g, '""')}"`,
      `"${task.description.replace(/"/g, '""')}"`,
      getStatusText(task.status),
      getPriorityText(task.priority),
      task.dueDate ? new Date(task.dueDate).toLocaleDateString('zh-CN') : '',
      project?.name || '',
      assignee?.name || '',
      task.tags.join('; '),
      new Date(task.createdAt).toLocaleString('zh-CN'),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function exportMeetingToMarkdown(meeting: Meeting & { hostName?: string; attendeeNames?: string[] }, users?: User[]): string {
  const actualUsers = users || [];
  const host = actualUsers.find(u => u.id === meeting.hostId);
  const attendees = meeting.attendeeIds.map(id => actualUsers.find(u => u.id === id)?.name).filter(Boolean);

  let md = `# ${meeting.title}\n\n`;
  md += `**时间**: ${new Date(meeting.startTime).toLocaleString('zh-CN')}`;
  if (meeting.endTime) {
    md += ` - ${formatTime(meeting.endTime)}`;
  }
  md += '\n\n';
  md += `**主持人**: ${host?.name || '未知'}\n\n`;
  md += `**参与者**: ${attendees.join(', ')}\n\n`;

  if (meeting.summary) {
    md += `## 会议摘要\n\n${meeting.summary}\n\n`;
  }

  if (meeting.keyPoints.length > 0) {
    md += `## 会议要点\n\n`;
    meeting.keyPoints.forEach((point, index) => {
      const author = actualUsers.find(u => u.id === point.authorId);
      md += `${index + 1}. ${point.content} - ${author?.name || '未知'} (${formatTime(point.timestamp)})\n`;
    });
    md += '\n';
  }

  if (meeting.todoItems.length > 0) {
    md += `## 待办事项\n\n`;
    meeting.todoItems.forEach(item => {
      const assignee = actualUsers.find(u => u.id === item.assigneeId);
      const due = item.dueDate ? ` (截止: ${new Date(item.dueDate).toLocaleDateString('zh-CN')})` : '';
      const assign = assignee ? ` @${assignee.name}` : '';
      md += `- [ ] ${item.title}${assign}${due}\n`;
    });
  }

  return md;
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getStatusText(status: string): string {
  const map: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    review: '审核中',
    done: '已完成',
  };
  return map[status] || status;
}

function getPriorityText(priority: string): string {
  const map: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急',
  };
  return map[priority] || priority;
}

function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}
