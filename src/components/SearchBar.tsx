import React from 'react';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = '搜索...',
  className,
}) => {
  return (
    <div className={clsx('relative', className)}>
      <Search
        size={16}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-500 pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={clsx(
          'w-full pl-10 pr-10 py-2.5 bg-dark-700/50 border border-dark-600',
          'rounded-xl text-sm text-white placeholder-dark-500',
          'focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500',
          'transition-all duration-200'
        )}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-dark-600 rounded-full transition-colors"
        >
          <X size={14} className="text-dark-400" />
        </button>
      )}
    </div>
  );
};

interface ProjectFilterProps {
  projects: Array<{ id: string; name: string; color: string }>;
  value: string | null;
  onChange: (projectId: string | null) => void;
  className?: string;
}

export const ProjectFilter: React.FC<ProjectFilterProps> = ({
  projects,
  value,
  onChange,
  className,
}) => {
  return (
    <div className={clsx('flex flex-wrap gap-1.5', className)}>
      <button
        onClick={() => onChange(null)}
        className={clsx(
          'px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-200',
          !value
            ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
            : 'bg-dark-700/50 text-dark-400 hover:text-white hover:bg-dark-600 border border-transparent'
        )}
      >
        全部
      </button>
      {projects.map(project => (
        <button
          key={project.id}
          onClick={() => onChange(project.id)}
          className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-200',
            value === project.id
              ? 'border'
              : 'bg-dark-700/50 hover:text-white hover:bg-dark-600 border border-transparent'
          )}
          style={{
            backgroundColor: value === project.id ? `${project.color}20` : undefined,
            color: value === project.id ? project.color : undefined,
            borderColor: value === project.id ? `${project.color}50` : undefined,
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: project.color }}
          />
          {project.name}
        </button>
      ))}
    </div>
  );
};
