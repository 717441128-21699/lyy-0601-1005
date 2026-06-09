import React from 'react';
import { Smile } from 'lucide-react';
import { IconButton } from './Button';
import clsx from 'clsx';

const EMOJI_GROUPS = [
  {
    name: '常用',
    emojis: ['👍', '❤️', '😂', '🎉', '🔥', '👀', '✅', '❌', '💡', '🚀', '👏', '🙌'],
  },
  {
    name: '表情',
    emojis: ['😊', '😂', '🥰', '😍', '🤔', '😮', '😢', '😡', '🙄', '😴', '🤯', '😎'],
  },
  {
    name: '手势',
    emojis: ['👋', '👍', '👎', '👌', '✌️', '🤞', '🤝', '🙏', '💪', '🤚', '👆', '👇'],
  },
  {
    name: '符号',
    emojis: ['✅', '❌', '⚠️', '💯', '⭐', '🔥', '💡', '📌', '🎯', '🏆', '💎', '🌟'],
  },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  trigger?: React.ReactNode;
  className?: string;
}

export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  onSelect,
  trigger,
  className,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeGroup, setActiveGroup] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);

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
      {trigger ? (
        <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>
      ) : (
        <IconButton onClick={() => setIsOpen(!isOpen)} size="sm">
          <Smile size={16} />
        </IconButton>
      )}
      
      {isOpen && (
        <div className="absolute bottom-full right-0 mb-2 w-72 bg-dark-800 rounded-2xl border border-dark-700 shadow-xl overflow-hidden animate-fade-in z-50">
          <div className="flex border-b border-dark-700">
            {EMOJI_GROUPS.map((group, index) => (
              <button
                key={group.name}
                onClick={() => setActiveGroup(index)}
                className={clsx(
                  'flex-1 py-2 text-xs font-medium transition-colors',
                  activeGroup === index
                    ? 'text-primary-400 border-b-2 border-primary-500 bg-dark-700/50'
                    : 'text-dark-400 hover:text-white hover:bg-dark-700/30'
                )}
              >
                {group.name}
              </button>
            ))}
          </div>
          
          <div className="p-2 max-h-48 overflow-y-auto">
            <div className="grid grid-cols-6 gap-1">
              {EMOJI_GROUPS[activeGroup].emojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => {
                    onSelect(emoji);
                    setIsOpen(false);
                  }}
                  className="w-9 h-9 flex items-center justify-center text-xl hover:bg-dark-700 rounded-lg transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ReactionBarProps {
  reactions: { emoji: string; userId: string }[];
  currentUserId: string;
  onToggle: (emoji: string) => void;
  className?: string;
}

export const ReactionBar: React.FC<ReactionBarProps> = ({
  reactions,
  currentUserId,
  onToggle,
  className,
}) => {
  const [showPicker, setShowPicker] = React.useState(false);

  const reactionCounts = React.useMemo(() => {
    const counts: Record<string, { count: number; hasReacted: boolean }> = {};
    reactions.forEach(r => {
      if (!counts[r.emoji]) {
        counts[r.emoji] = { count: 0, hasReacted: false };
      }
      counts[r.emoji].count++;
      if (r.userId === currentUserId) {
        counts[r.emoji].hasReacted = true;
      }
    });
    return counts;
  }, [reactions, currentUserId]);

  const quickEmojis = ['👍', '❤️', '😂', '🔥'];

  return (
    <div className={clsx('flex items-center gap-1', className)}>
      {Object.entries(reactionCounts).map(([emoji, { count, hasReacted }]) => (
        <button
          key={emoji}
          onClick={() => onToggle(emoji)}
          className={clsx(
            'flex items-center gap-1 px-2 py-1 text-xs rounded-full transition-all duration-200',
            hasReacted
              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
              : 'bg-dark-700/50 text-dark-300 hover:bg-dark-600 border border-transparent'
          )}
        >
          <span>{emoji}</span>
          <span>{count}</span>
        </button>
      ))}
      
      <div className="relative">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="w-7 h-7 flex items-center justify-center text-dark-400 hover:text-white hover:bg-dark-700/50 rounded-full transition-colors"
        >
          <Smile size={14} />
        </button>
        
        {showPicker && (
          <div className="absolute bottom-full left-0 mb-1 p-1.5 bg-dark-800 rounded-xl border border-dark-700 shadow-lg flex gap-0.5 z-10">
            {quickEmojis.map(emoji => (
              <button
                key={emoji}
                onClick={() => {
                  onToggle(emoji);
                  setShowPicker(false);
                }}
                className="w-7 h-7 flex items-center justify-center hover:bg-dark-700 rounded-lg transition-colors text-base"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
