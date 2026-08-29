import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', icon, error, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-content-subtle">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={`flex h-10 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-50
            ${icon ? 'pl-10' : ''}
            ${error 
              ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' 
              : 'border-border hover:border-border-strong focus-visible:border-brand-500'
            }
            ${className}`}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs font-medium text-red-500">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
