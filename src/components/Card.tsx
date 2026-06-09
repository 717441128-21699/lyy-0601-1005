import React from 'react';
import clsx from 'clsx';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  clickable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  hover = false,
  clickable = false,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={clsx(
        'bg-dark-800/80 backdrop-blur-sm rounded-2xl border border-dark-700/50 shadow-card',
        'transition-all duration-300',
        hover && 'hover:shadow-card-hover hover:-translate-y-1 hover:border-dark-600',
        clickable && 'cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardHeader: React.FC<CardHeaderProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={clsx('p-4 border-b border-dark-700/50', className)}
      {...props}
    >
      {children}
    </div>
  );
};

interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardBody: React.FC<CardBodyProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div className={clsx('p-4', className)} {...props}>
      {children}
    </div>
  );
};

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardFooter: React.FC<CardFooterProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={clsx('p-4 border-t border-dark-700/50', className)}
      {...props}
    >
      {children}
    </div>
  );
};
