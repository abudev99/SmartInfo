import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', glass, children, ...props }, ref) => {
    const baseStyle = 'rounded-xl overflow-hidden transition-all duration-300';
    const variantStyle = glass 
      ? 'bg-panel/70 backdrop-blur-md border border-border shadow-sm'
      : 'bg-panel border border-border shadow-sm hover:shadow-md';
      
    return (
      <div
        ref={ref}
        className={`${baseStyle} ${variantStyle} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';
