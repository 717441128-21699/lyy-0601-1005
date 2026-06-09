import React from 'react';
import { ChevronDown, UserPlus, X } from 'lucide-react';
import type { User } from '../types';
import { Avatar } from './Avatar';
import clsx from 'clsx';

interface MemberSelectProps {
  members: User[];
  value: string | null;
  onChange: (userId: string | null) => void;
  placeholder?: string;
  className?: string;
  showRole?: boolean;
}

const roleLabels: Record<User['role'], { label: string; className: string }> = {
  admin: { label: '管理员', className: 'text-accent-500' },
  member: { label: '成员', className: 'text-primary-400' },
  guest: { label: '访客', className: 'text-dark-400' },
};

export const MemberSelect: React.FC<MemberSelectProps> = ({
  members,
  value,
  onChange,
  placeholder = '选择成员',
  className,
  showRole = false,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedMember = members.find(m => m.id === value);

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'w-full flex items-center justify-between gap-2 px-3 py-2',
          'bg-dark-700/50 border border-dark-600 rounded-xl',
          'hover:border-dark-500 transition-colors',
          isOpen && 'ring-2 ring-primary-500/50 border-primary-500'
        )}
      >
        {selectedMember ? (
          <div className="flex items-center gap-2">
            <Avatar src={selectedMember.avatar} alt={selectedMember.name} size="xs" />
            <span className="text-sm text-white">{selectedMember.name}</span>
          </div>
        ) : (
          <span className="text-sm text-dark-500">{placeholder}</span>
        )}
        <div className="flex items-center gap-1">
          {selectedMember && (
            <button
              onClick={e => {
                e.stopPropagation();
                onChange(null);
              }}
              className="p-0.5 hover:bg-dark-600 rounded transition-colors"
            >
              <X size={12} className="text-dark-400" />
            </button>
          )}
          <ChevronDown
            size={16}
            className={clsx('text-dark-400 transition-transform', isOpen && 'rotate-180')}
          />
        </div>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-dark-800 border border-dark-700 rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in">
          <div className="p-2 border-b border-dark-700">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索成员..."
              className="w-full px-3 py-1.5 bg-dark-700/50 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {filteredMembers.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-dark-500">
                未找到成员
              </div>
            ) : (
              filteredMembers.map(member => (
                <button
                  key={member.id}
                  onClick={() => {
                    onChange(member.id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
                    'hover:bg-dark-700/50 text-left',
                    value === member.id && 'bg-primary-500/10'
                  )}
                >
                  <Avatar src={member.avatar} alt={member.name} size="xs" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white truncate">{member.name}</span>
                      {showRole && (
                        <span className={clsx('text-xs', roleLabels[member.role].className)}>
                          {roleLabels[member.role].label}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-dark-500 truncate">{member.email}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface MultiMemberSelectProps {
  members: User[];
  value: string[];
  onChange: (userIds: string[]) => void;
  placeholder?: string;
  className?: string;
}

export const MultiMemberSelect: React.FC<MultiMemberSelectProps> = ({
  members,
  value,
  onChange,
  placeholder = '选择成员',
  className,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedMembers = members.filter(m => value.includes(m.id));

  const filteredMembers = members.filter(m =>
    !value.includes(m.id) && (
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase())
    )
  );

  const toggleMember = (memberId: string) => {
    if (value.includes(memberId)) {
      onChange(value.filter(id => id !== memberId));
    } else {
      onChange([...value, memberId]);
    }
  };

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'min-h-[42px] flex flex-wrap items-center gap-1.5 px-3 py-1.5',
          'bg-dark-700/50 border border-dark-600 rounded-xl',
          'hover:border-dark-500 transition-colors cursor-pointer',
          isOpen && 'ring-2 ring-primary-500/50 border-primary-500'
        )}
      >
        {selectedMembers.length > 0 ? (
          <>
            {selectedMembers.map(member => (
              <div
                key={member.id}
                className="flex items-center gap-1 px-2 py-0.5 bg-dark-600 rounded-full"
              >
                <Avatar src={member.avatar} alt={member.name} size="xs" />
                <span className="text-xs text-white">{member.name}</span>
                <button
                  onClick={e => {
                    e.stopPropagation();
                    toggleMember(member.id);
                  }}
                  className="p-0.5 hover:bg-dark-500 rounded-full transition-colors"
                >
                  <X size={10} className="text-dark-400" />
                </button>
              </div>
            ))}
          </>
        ) : (
          <span className="text-sm text-dark-500 flex items-center gap-2">
            <UserPlus size={14} />
            {placeholder}
          </span>
        )}
        <ChevronDown
          size={16}
          className={clsx('ml-auto text-dark-400 transition-transform', isOpen && 'rotate-180')}
        />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-dark-800 border border-dark-700 rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in">
          <div className="p-2 border-b border-dark-700">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索成员..."
              className="w-full px-3 py-1.5 bg-dark-700/50 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {filteredMembers.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-dark-500">
                {value.length > 0 ? '已选择所有成员' : '未找到成员'}
              </div>
            ) : (
              filteredMembers.map(member => (
                <button
                  key={member.id}
                  onClick={() => toggleMember(member.id)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-700/50 transition-colors text-left"
                >
                  <Avatar src={member.avatar} alt={member.name} size="xs" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-white truncate">{member.name}</span>
                    <span className="text-xs text-dark-500 truncate block">{member.email}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
