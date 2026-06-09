import React from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

type TagColor = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'accent';

interface TagBadgeProps {
  children: React.ReactNode;
  color?: TagColor;
  className?: string;
  onRemove?: () => void;
}

const colorClasses: Record<TagColor, string> = {
  default: 'bg-dark-700 text-dark-300',
  primary: 'bg-primary-500/20 text-primary-400',
  success: 'bg-success-500/20 text-success-500',
  warning: 'bg-warning-500/20 text-warning-500',
  danger: 'bg-danger-500/20 text-danger-500',
  accent: 'bg-accent-500/20 text-accent-500',
};

export const TagBadge: React.FC<TagBadgeProps> = ({
  children,
  color = 'default',
  className,
  onRemove,
}) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full',
        colorClasses[color],
        className
      )}
    >
      {children}
      {onRemove && (
        <button
          onClick={onRemove}
          className="hover:bg-white/10 rounded-full p-0.5 transition-colors"
        >
          <X size={12} />
        </button>
      )}
    </span>
  );
};
