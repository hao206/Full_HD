import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FolderKanban, Bell, Settings,
  ChevronLeft, ChevronRight, LogOut, ShieldCheck, Menu, X,
  Plus
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { Avatar } from '../ui/index';
import { cn } from '../../lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Tổng quan' },
  { to: '/projects', icon: FolderKanban, label: 'Dự án của tôi' },
  { to: '/notifications', icon: Bell, label: 'Thông báo' },
];

export function Sidebar({ collapsed, onToggle }) {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 h-full bg-background-secondary border-r border-border',
        'flex flex-col transition-all duration-300 z-30',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-14 border-b border-border px-4', collapsed && 'justify-center px-0')}>
        {!collapsed && (
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-xs">CF</div>
            <span className="font-bold text-text-primary text-base tracking-tight">CampusForge</span>
          </Link>
        )}
        {collapsed && (
          <Link to="/dashboard">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-xs">CF</div>
          </Link>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors group relative',
                collapsed ? 'justify-center' : '',
                isActive
                  ? 'bg-primary/15 text-primary'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
            {to === '/notifications' && unreadCount > 0 && (
              <span className={cn(
                'flex items-center justify-center rounded-full bg-primary text-white text-xs font-bold',
                collapsed ? 'absolute -top-1 -right-1 h-4 w-4 text-[10px]' : 'ml-auto h-5 min-w-[20px] px-1'
              )}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}

        {/* Admin section */}
        {user?.systemRole === 'admin' && (
          <>
            <div className={cn('pt-4 pb-1 px-2.5', collapsed && 'hidden')}>
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">Quản trị</p>
            </div>
            {collapsed && <div className="border-t border-border my-2" />}
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                  collapsed ? 'justify-center' : '',
                  isActive
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                )
              }
              title={collapsed ? 'Admin' : undefined}
            >
              <ShieldCheck size={18} className="flex-shrink-0" />
              {!collapsed && <span>Quản trị hệ thống</span>}
            </NavLink>
          </>
        )}
      </nav>

      {/* User footer */}
      <div className={cn('border-t border-border p-3', collapsed ? 'flex justify-center' : '')}>
        {collapsed ? (
          <Avatar src={user?.avatarUrl} name={user?.username} size="sm" />
        ) : (
          <div className="flex items-center gap-2.5">
            <Avatar src={user?.avatarUrl} name={user?.username} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{user?.username}</p>
              <p className="text-xs text-text-muted truncate">{user?.email}</p>
            </div>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-background-secondary border border-border flex items-center justify-center text-text-muted hover:text-text-primary hover:border-primary/50 transition-colors"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
