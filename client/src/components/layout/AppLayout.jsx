import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { cn } from '../../lib/utils';
import { useSocket } from '../../hooks/useSocket';

export function AppLayout({ title, actions }) {
  const [collapsed, setCollapsed] = useState(false);

  // Khởi tạo socket connection cho toàn app
  useSocket();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div
        className={cn(
          'transition-all duration-300',
          collapsed ? 'pl-16' : 'pl-60'
        )}
      >
        <Topbar title={title} actions={actions} />

        <main className="pt-14 min-h-screen">
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
