export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'admin' | 'member' | 'guest';
  teamId: string;
  createdAt: Date;
}

export interface Team {
  id: string;
  name: string;
  ownerId: string;
  createdAt: Date;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  teamId: string;
  createdAt: Date;
}

export interface Comment {
  id: string;
  text: string;
  authorId: string;
  reactions: { emoji: string; userId: string }[];
  createdAt: Date;
}

export interface Annotation {
  id: string;
  text: string;
  selectedText: string;
  url: string;
  xpath: string;
  projectId: string;
  authorId: string;
  assigneeId?: string;
  comments: Comment[];
  reactions: { emoji: string; userId: string }[];
  resolved: boolean;
  screenshotLinks: string[];
  createdAt: Date;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Date;
  projectId: string;
  authorId: string;
  assigneeId?: string;
  tags: string[];
  order: number;
  comments: Comment[];
  screenshotLinks: string[];
  createdAt: Date;
}

export type AnnotationElementType = 'arrow' | 'highlight' | 'text' | 'rectangle' | 'freehand';

export interface AnnotationElement {
  id: string;
  type: AnnotationElementType;
  x: number;
  y: number;
  endX?: number;
  endY?: number;
  width?: number;
  height?: number;
  color: string;
  text?: string;
  strokeWidth?: number;
  points?: { x: number; y: number }[];
}

export interface Screenshot {
  id: string;
  imageData: string;
  url: string;
  title: string;
  annotations: AnnotationElement[];
  projectId: string;
  authorId: string;
  links: ScreenshotLink[];
  createdAt: Date;
}

export interface KeyPoint {
  id: string;
  content: string;
  timestamp: Date;
  authorId: string;
}

export interface Meeting {
  id: string;
  title: string;
  summary: string;
  keyPoints: KeyPoint[];
  todoItems: Task[];
  startTime: Date;
  endTime?: Date;
  projectId: string;
  hostId: string;
  attendeeIds: string[];
  createdAt: Date;
}

export interface Favorite {
  id: string;
  url: string;
  title: string;
  favicon: string;
  tags: string[];
  userId: string;
  createdAt: Date;
}

export type NotificationType = 'mention' | 'reply' | 'assignment' | 'due_date' | 'task_update' | 'meeting' | 'screenshot_annotation' | 'favorite_update';

export interface Notification {
  id: string;
  type: NotificationType;
  content: string;
  referenceId: string;
  referenceType: 'annotation' | 'task' | 'screenshot' | 'meeting';
  read: boolean;
  userId: string;
  createdAt: Date;
}

export type PageType = 'annotations' | 'tasks' | 'screenshots' | 'meetings' | 'favorites' | 'notifications' | 'activities' | 'settings';

export interface SelectionData {
  text: string;
  xpath: string;
  rect: DOMRect;
  url: string;
}

export type ActivityType = 'annotation' | 'task' | 'screenshot' | 'favorite' | 'meeting';

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  url: string;
  projectId: string;
  authorId: string;
  assigneeId?: string;
  referenceId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActivityFilters {
  projectId: string | null;
  memberId: string | null;
  types: ActivityType[];
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  search: string;
}

export interface NotificationSettings {
  mention: boolean;
  reply: boolean;
  assignment: boolean;
  due_date: boolean;
  task_update: boolean;
  meeting: boolean;
  screenshot_annotation: boolean;
  favorite_update: boolean;
}

export interface ScreenshotLink {
  id: string;
  screenshotId: string;
  referenceId: string;
  referenceType: 'task' | 'annotation';
  createdAt: Date;
  createdBy: string;
}
