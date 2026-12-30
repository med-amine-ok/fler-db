import React from 'react';
import { cn } from './cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'outline';
  className?: string;
}

export const Badge = ({ children, variant = 'default', className }: BadgeProps) => {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide',
        {
          'bg-gray-100 text-gray-600': variant === 'default',
          'bg-secondary/10 text-teal-700': variant === 'success',
          'bg-yellow-50 text-yellow-700': variant === 'warning',
          'bg-red-50 text-red-600': variant === 'error',
          'bg-transparent border border-gray-200 text-gray-500': variant === 'outline',
        },
        className
      )}
    >
      {children}
    </span>
  );
};
