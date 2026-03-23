'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'gold' | 'flat';
  hover?: boolean;
  as?: 'div' | 'article' | 'section';
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant = 'default',
      hover = true,
      children,
      ...props
    },
    ref
  ) => {
    const variantStyles = {
      default: [
        'bg-surface/70',
        'border border-primary-teal/10',
        'backdrop-blur-md',
        'shadow-card',
      ],
      elevated: [
        'bg-surface-elevated/80',
        'border border-primary-teal/15',
        'backdrop-blur-xl',
        'shadow-card',
      ],
      gold: [
        'bg-accent-gold/[0.06]',
        'border border-accent-gold/20',
        'backdrop-blur-md',
        'shadow-glow-gold/10',
      ],
      flat: [
        'bg-surface',
        'border border-primary-teal/8',
      ],
    };

    return (
      <motion.div
        ref={ref}
        className={cn(
          'rounded-2xl overflow-hidden',
          ...variantStyles[variant],
          className
        )}
        whileHover={
          hover
            ? {
                y: -2,
                boxShadow:
                  '0 8px 40px rgba(0,0,0,0.45), 0 0 20px rgba(45,155,155,0.12)',
                borderColor: 'rgba(45,155,155,0.22)',
              }
            : undefined
        }
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        {...(props as React.ComponentProps<typeof motion.div>)}
      >
        {children}
      </motion.div>
    );
  }
);

Card.displayName = 'Card';

// ─── Card Sub-components ───────────────────────────────────────────────────────

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6 pb-4', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'font-serif text-xl font-medium text-text-primary leading-tight',
      className
    )}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-text-secondary leading-relaxed', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('p-6 pt-0', className)}
    {...props}
  />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
export type { CardProps };
