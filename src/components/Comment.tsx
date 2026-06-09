import React from 'react';
import { MoreHorizontal, Smile, MessageSquare } from 'lucide-react';
import type { Comment as CommentType } from '../types';
import { useUserStore } from '../store/useUserStore';
import { Avatar } from './Avatar';
import { IconButton } from './Button';
import { formatDate } from '../utils/date';
import clsx from 'clsx';

interface CommentProps {
  comment: CommentType;
  onReaction?: (emoji: string) => void;
  onReply?: () => void;
  showReplyButton?: boolean;
}

const EMOJI_OPTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👀', '✅'];

export const Comment: React.FC<CommentProps> = ({
  comment,
  onReaction,
  onReply,
  showReplyButton = false,
}) => {
  const { members } = useUserStore();
  const author = members.find(m => m.id === comment.authorId);
  const [showEmoji, setShowEmoji] = React.useState(false);

  const reactionCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    comment.reactions.forEach(r => {
      counts[r.emoji] = (counts[r.emoji] || 0) + 1;
    });
    return counts;
  }, [comment.reactions]);

  return (
    <div className="flex gap-3 group">
      <Avatar src={author?.avatar} alt={author?.name} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-sm text-white">
            {author?.name || '未知用户'}
          </span>
          <span className="text-xs text-dark-500">
            {formatDate(comment.createdAt)}
          </span>
        </div>
        <div className="bg-dark-700/50 rounded-2xl rounded-tl-none px-4 py-2.5">
          <p className="text-sm text-dark-200 leading-relaxed">
            {comment.text}
          </p>
        </div>
        
        <div className="flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-0.5">
            {Object.entries(reactionCounts).map(([emoji, count]) => (
              <button
                key={emoji}
                onClick={() => onReaction?.(emoji)}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-dark-700/50 hover:bg-dark-600 rounded-full transition-colors"
              >
                <span>{emoji}</span>
                <span className="text-dark-300">{count}</span>
              </button>
            ))}
          </div>
          
          <div className="relative">
            <IconButton
              size="xs"
              onClick={() => setShowEmoji(!showEmoji)}
            >
              <Smile size={14} />
            </IconButton>
            {showEmoji && (
              <div className="absolute bottom-full left-0 mb-1 p-1.5 bg-dark-800 rounded-xl border border-dark-700 shadow-lg flex gap-0.5 z-10">
                {EMOJI_OPTIONS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => {
                      onReaction?.(emoji);
                      setShowEmoji(false);
                    }}
                    className="w-7 h-7 flex items-center justify-center hover:bg-dark-700 rounded-lg transition-colors text-base"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {showReplyButton && (
            <IconButton size="xs" onClick={onReply}>
              <MessageSquare size={14} />
            </IconButton>
          )}
          
          <IconButton size="xs">
            <MoreHorizontal size={14} />
          </IconButton>
        </div>
      </div>
    </div>
  );
};

interface CommentInputProps {
  onSubmit: (text: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export const CommentInput: React.FC<CommentInputProps> = ({
  onSubmit,
  placeholder = '写下你的评论...',
  autoFocus = false,
}) => {
  const [text, setText] = React.useState('');
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (text.trim()) {
      onSubmit(text.trim());
      setText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  React.useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  return (
    <div className="flex gap-3">
      <Avatar size="sm" />
      <div className="flex-1">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={clsx(
            'w-full px-4 py-2.5 bg-dark-700/50 border border-dark-600 rounded-2xl',
            'text-sm text-dark-100 placeholder-dark-500',
            'focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500',
            'transition-all duration-200 resize-none'
          )}
          rows={2}
        />
        <div className="flex justify-end mt-2">
          <button
            onClick={handleSubmit}
            disabled={!text.trim()}
            className={clsx(
              'px-4 py-1.5 text-sm font-medium rounded-xl transition-all duration-200',
              text.trim()
                ? 'bg-primary-600 text-white hover:bg-primary-500'
                : 'bg-dark-700 text-dark-500 cursor-not-allowed'
            )}
          >
            发送
          </button>
        </div>
      </div>
    </div>
  );
};
