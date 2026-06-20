import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, ChevronDown, Settings } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { Avatar } from '../ui/index';
import { cn } from '../../lib/utils';

export function Topbar({ title, actions }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  return (
    <header className="fixed top-0 right-0 left-0 h-14 bg-background-secondary/95 backdrop-blur border-b border-border z-20 flex items-center justify-between px-4 gap-4">
      {/* Left: title */}
      <div className="flex items-center gap-2 min-w-0">
        {title && <h1 className="text-base font-semibold text-text-primary truncate">{title}</h1>}
      </div>

      {/* Right: actions + user */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {actions}

        {/* Notification bell */}
        <button
          onClick={() => navigate('/notifications')}
          className="relative h-8 w-8 rounded-md flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
          title="Thông báo"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 flex items-center justify-center rounded-full bg-primary text-white text-[10px] font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* User menu */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-hover transition-colors">
              <Avatar src={user?.avatarUrl} name={user?.username} size="sm" />
              <span className="text-sm font-medium text-text-primary hidden sm:block">{user?.username}</span>
              <ChevronDown size={14} className="text-text-muted" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              className="z-50 min-w-[180px] bg-background-secondary border border-border rounded-lg p-1 shadow-modal animate-slide-up"
              sideOffset={8}
              align="end"
            >
              <div className="px-3 py-2 border-b border-border mb-1">
                <p className="text-sm font-medium text-text-primary">{user?.username}</p>
                <p className="text-xs text-text-muted">{user?.email}</p>
              </div>

              <DropdownMenu.Item
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer outline-none transition-colors"
                onSelect={() => navigate('/settings')}
              >
                <Settings size={14} />
                Cài đặt tài khoản
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 border-border border-t" />

              <DropdownMenu.Item
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-danger hover:bg-danger/10 cursor-pointer outline-none transition-colors"
                onSelect={handleLogout}
              >
                <LogOut size={14} />
                Đăng xuất
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
