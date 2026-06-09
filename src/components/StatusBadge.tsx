import React from 'react';
import { CheckCircle2, Circle, Clock, Eye, Loader2 } from 'lucide-react';
import type { TaskStatus, TaskPriority } from '../types';
import clsx from 'clsx';

interface StatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

const statusConfig: Record<TaskStatus, { label: string; icon: React.ElementType; className: string }> = {
  todo: {
    label: '待办',
    icon: Circle,
    className: 'bg-dark-700 text-dark-300',
  },
  in_progress: {
    label: '进行中',
    icon: Loader2,
    className: 'bg-primary-500/20 text-primary-400',
  },
  review: {
    label: '审核中',
    icon: Eye,
    className: 'bg-accent-500/20 text-accent-500',
  },
  done: {
    label: '已完成',
    icon: CheckCircle2,
    className: 'bg-success-500/20 text-success-500',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full',
        config.className,
        className
      )}
    >
      <Icon size={12} className={status === 'in_progress' ? 'animate-spin' : ''} />
      {config.label}
    </span>
  );
};

interface PriorityBadgeProps {
  priority: TaskPriority;
  className?: string;
}

const priorityConfig: Record<TaskPriority, { label: string; className: string }> = {
  low: { label: '低', className: 'bg-dark-700 text-dark-400' },
  medium: { label: '中', className: 'bg-primary-500/20 text-primary-400' },
  high: { label: '高', className: 'bg-warning-500/20 text-warning-500' },
  urgent: { label: '紧急', className: 'bg-danger-500/20 text-danger-500' },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, className }) => {
  const config = priorityConfig[priority];

  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full',
        config.className,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {config.label}
    </span>
  );
};
