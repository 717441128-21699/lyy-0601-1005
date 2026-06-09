import React from 'react';
import { User } from 'lucide-react';
import clsx from 'clsx';

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallback?: React.ReactNode;
}

const sizeClasses = {
  xs: 'w-5 h-5 text-xs',
  sm: 'w-7 h-7 text-sm',
  md: 'w-9 h-9 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = '',
  size = 'md',
  className,
  fallback,
  style,
  ...props
}) => {
  const [error, setError] = React.useState(false);

  const renderFallback = () => {
    if (fallback) return fallback;
    
    const initials = alt
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    return (
      <div
        className={clsx(
          'flex items-center justify-center bg-gradient-to-br from-primary-500 to-accent-500 text-white font-medium rounded-full',
          sizeClasses[size],
          className
        )}
        style={style}
        {...props}
      >
        {initials || <User size={size === 'xs' ? 12 : size === 'sm' ? 14 : 18} />}
      </div>
    );
  };

  if (!src || error) {
    return renderFallback();
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      className={clsx(
        'rounded-full object-cover bg-dark-700',
        sizeClasses[size],
        className
      )}
      style={style}
      {...props}
    />
  );
};

interface AvatarGroupProps {
  users: Array<{ id: string; name: string; avatar: string }>;
  max?: number;
  size?: AvatarProps['size'];
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  users,
  max = 3,
  size = 'sm',
}) => {
  const visible = users.slice(0, max);
  const remaining = users.length - max;

  return (
    <div className="flex -space-x-2">
      {visible.map((user, index) => (
        <Avatar
          key={user.id}
          src={user.avatar}
          alt={user.name}
          size={size}
          className="ring-2 ring-dark-800"
          style={{ zIndex: visible.length - index }}
        />
      ))}
      {remaining > 0 && (
        <div
          className={clsx(
            'flex items-center justify-center bg-dark-600 text-dark-300 font-medium rounded-full ring-2 ring-dark-800',
            sizeClasses[size]
          )}
          style={{ zIndex: 0 }}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
};
