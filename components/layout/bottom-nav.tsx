'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, PenLine, Compass, Brain, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/journal', label: 'Journal', icon: PenLine },
  { href: '/discover', label: 'Discover', icon: Compass },
  { href: '/mindmap', label: 'Mind Map', icon: Brain },
  { href: '/twin', label: 'Twin', icon: Sparkles },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className={cn(
        'md:hidden',
        'fixed bottom-0 left-0 right-0 z-50',
        'border-t border-primary-teal/10',
        'px-1 pt-1.5 pb-[env(safe-area-inset-bottom,8px)]',
        'flex items-center justify-around'
      )}
      style={{
        background: 'rgba(13,31,31,0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== '/dashboard' && pathname.startsWith(item.href));
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex-1 flex flex-col items-center"
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
          >
            <motion.div
              className={cn(
                'relative flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl w-full transition-colors'
              )}
              whileTap={{ scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-active"
                  className="absolute inset-0 rounded-xl bg-primary-teal/10"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}

              {/* Active dot at top */}
              {isActive && (
                <motion.div
                  className="absolute -top-px left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-primary-teal"
                  layoutId="bottom-nav-bar"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}

              <Icon
                size={20}
                className={cn(
                  'relative z-10 transition-all duration-200',
                  isActive ? 'text-primary-teal scale-110' : 'text-text-muted'
                )}
                strokeWidth={isActive ? 2 : 1.6}
              />
              <span
                className={cn(
                  'relative z-10 text-[9px] font-medium leading-none transition-colors',
                  isActive ? 'text-primary-teal' : 'text-text-muted'
                )}
              >
                {item.label}
              </span>
            </motion.div>
          </Link>
        );
      })}
    </nav>
  );
}
