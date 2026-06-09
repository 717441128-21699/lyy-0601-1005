import React from 'react';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-gradient-to-r from-primary-600 to-primary-700 text-white hover:from-primary-500 hover:to-primary-600 hover:shadow-glow',
  secondary: 'bg-dark-700 text-dark-100 hover:bg-dark-600 border border-dark-600 hover:border-dark-500',
  accent: 'bg-gradient-to-r from-accent-500 to-accent-600 text-white hover:from-accent-400 hover:to-accent-500 hover:shadow-glow-orange',
  ghost: 'text-dark-300 hover:text-white hover:bg-dark-700/50',
  danger: 'bg-gradient-to-r from-danger-500 to-danger-600 text-white hover:from-danger-400 hover:to-danger-500',
  outline: 'border border-dark-600 text-dark-200 hover:bg-dark-700 hover:border-dark-500',
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1.5 text-xs',
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  ...props
}) => {
  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200',
        'hover:-translate-y-0.5 active:translate-y-0',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {!loading && leftIcon}
      {children}
      {rightIcon}
    </button>
  );
};

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ghost' | 'primary' | 'secondary' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  as?: string | React.ElementType;
  href?: string;
  target?: string;
}

const iconButtonVariants: Record<NonNullable<IconButtonProps['variant']>, string> = {
  ghost: 'text-dark-400 hover:text-white hover:bg-dark-700/50',
  primary: 'text-primary-400 hover:text-white hover:bg-primary-500/20',
  secondary: 'bg-dark-700 text-dark-300 hover:text-white hover:bg-dark-600',
  danger: 'text-danger-400 hover:text-white hover:bg-danger-500/20',
};

const iconButtonSizes: Record<NonNullable<IconButtonProps['size']>, string> = {
  xs: 'p-1.5',
  sm: 'p-2',
  md: 'p-2.5',
  lg: 'p-3',
};

export const IconButton: React.FC<IconButtonProps> = ({
  variant = 'ghost',
  size = 'md',
  active = false,
  className,
  children,
  as,
  href,
  target,
  ...props
}) => {
  const Component = as || 'button';
  const linkProps = as === 'a' || href ? { href, target, rel: target === '_blank' ? 'noopener noreferrer' : undefined } : {};

  return (
    <Component
      className={clsx(
        'inline-flex items-center justify-center rounded-lg transition-all duration-200',
        iconButtonVariants[variant],
        iconButtonSizes[size],
        active && 'bg-primary-500/20 text-primary-400',
        className
      )}
      {...linkProps}
      {...props}
    >
      {children}
    </Component>
  );
};
