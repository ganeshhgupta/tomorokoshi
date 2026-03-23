'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  PenLine,
  Compass,
  Brain,
  Sparkles,
  Flame,
  LogOut,
} from 'lucide-react';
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

interface SidebarProps {
  displayName?: string | null;
  email?: string;
  streakDays?: number;
  avatarUrl?: string | null;
}

export function Sidebar({
  displayName,
  email,
  streakDays = 0,
  avatarUrl,
}: SidebarProps) {
  const pathname = usePathname();

  const initials = displayName
    ? displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : email?.[0]?.toUpperCase() ?? 'T';

  return (
    <aside className="hidden md:flex flex-col w-60 h-screen sticky top-0 border-r border-primary-teal/10 bg-surface/50 backdrop-blur-md flex-shrink-0">

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-7">
        <div className="w-7 h-7 rounded-xl bg-primary-teal/15 border border-primary-teal/25 flex items-center justify-center flex-shrink-0">
          {/* Mirror/node SVG */}
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="2.5" fill="#2D9B9B" />
            <circle cx="2" cy="3" r="1.2" fill="#2D9B9B" opacity="0.5" />
            <circle cx="12" cy="3" r="1.2" fill="#2D9B9B" opacity="0.5" />
            <circle cx="2" cy="11" r="1.2" fill="#2D9B9B" opacity="0.5" />
            <circle cx="12" cy="11" r="1.2" fill="#2D9B9B" opacity="0.5" />
            <line x1="7" y1="7" x2="2" y2="3" stroke="#2D9B9B" strokeWidth="0.7" strokeOpacity="0.4" />
            <line x1="7" y1="7" x2="12" y2="3" stroke="#2D9B9B" strokeWidth="0.7" strokeOpacity="0.4" />
            <line x1="7" y1="7" x2="2" y2="11" stroke="#2D9B9B" strokeWidth="0.7" strokeOpacity="0.4" />
            <line x1="7" y1="7" x2="12" y2="11" stroke="#2D9B9B" strokeWidth="0.7" strokeOpacity="0.4" />
          </svg>
        </div>
        <span className="font-serif text-xl font-medium text-text-primary tracking-wide">
          Tomorokoshi
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                className={cn(
                  'relative flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'text-text-primary'
                    : 'text-text-muted hover:text-text-secondary hover:bg-surface-elevated/40'
                )}
                whileHover={{ x: 2 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-xl bg-primary-teal/10 border border-primary-teal/18"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon
                  size={17}
                  className={cn(
                    'relative z-10 flex-shrink-0 transition-colors',
                    isActive ? 'text-primary-teal' : 'text-current'
                  )}
                  strokeWidth={isActive ? 2 : 1.6}
                />
                <span className="relative z-10 tracking-normal">{item.label}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-teal relative z-10" />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="px-3 pb-6 space-y-2">
        {/* Streak counter */}
        {streakDays > 0 && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-gold/[0.07] border border-accent-gold/15">
            <Flame size={14} className="text-accent-gold flex-shrink-0" />
            <span className="text-sm text-text-secondary">
              <span className="text-accent-gold font-semibold">{streakDays}</span>
              {' '}day{streakDays !== 1 ? 's' : ''} streak
            </span>
          </div>
        )}

        {/* User info */}
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-elevated/30 border border-primary-teal/8">
          <div className="w-8 h-8 rounded-full bg-primary-teal/15 border border-primary-teal/25 flex items-center justify-center flex-shrink-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName ?? 'User avatar'}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold text-primary-teal">
                {initials}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text-primary truncate">
              {displayName ?? 'You'}
            </p>
            {email && (
              <p className="text-xs text-text-muted truncate">{email}</p>
            )}
          </div>
          <button
            onClick={() => void signOut({ callbackUrl: '/' })}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-surface transition-colors text-text-muted hover:text-text-secondary"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
