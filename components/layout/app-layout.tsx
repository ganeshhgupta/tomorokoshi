import React from 'react';
import { Sidebar } from './sidebar';
import { BottomNav } from './bottom-nav';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  displayName?: string | null;
  email?: string;
  streakDays?: number;
  avatarUrl?: string | null;
  /** If true, the main content area will not have default padding */
  noPadding?: boolean;
  /** Additional class names for the main content area */
  mainClassName?: string;
  /** Additional class names for the inner content wrapper */
  className?: string;
}

export function AppLayout({
  children,
  rightPanel,
  displayName,
  email,
  streakDays,
  avatarUrl,
  noPadding = false,
  mainClassName,
  className,
}: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">

      {/* Desktop Sidebar */}
      <Sidebar
        displayName={displayName}
        email={email}
        streakDays={streakDays}
        avatarUrl={avatarUrl}
      />

      {/* Main content */}
      <main
        className={cn(
          'flex-1 flex flex-col min-w-0',
          // Mobile: add bottom padding for nav bar
          'pb-[76px] md:pb-0',
          mainClassName
        )}
      >
        <div
          className={cn(
            'flex-1',
            !noPadding && 'px-4 py-6 md:px-8 md:py-8',
            className
          )}
        >
          {children}
        </div>
      </main>

      {/* Optional Right Panel — desktop only (xl+) */}
      {rightPanel && (
        <aside
          className={cn(
            'hidden xl:flex flex-col w-[280px] flex-shrink-0',
            'border-l border-primary-teal/8',
            'bg-surface/20 backdrop-blur-sm',
            'sticky top-0 h-screen overflow-y-auto',
            'px-5 py-8'
          )}
        >
          {rightPanel}
        </aside>
      )}

      {/* Mobile Bottom Nav */}
      <BottomNav />
    </div>
  );
}
