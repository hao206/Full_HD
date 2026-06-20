import { useNotifications } from '../../contexts/NotificationContext';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Spinner, EmptyState } from '../../components/ui/index';
import { getNotificationIcon, formatRelativeTime } from '../../lib/utils';
import { cn } from '../../lib/utils';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Thông báo</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-text-muted mt-0.5">{unreadCount} chưa đọc</p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            <CheckCheck size={14} /> Đánh dấu tất cả đã đọc
          </Button>
        )}
      </div>

      <div className="bg-background-secondary border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Không có thông báo"
            description="Bạn sẽ nhận được thông báo về dự án và hoạt động nhóm ở đây"
          />
        ) : (
          <div className="divide-y divide-border">
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => !n.isRead && markRead(n.id)}
                className={cn(
                  'w-full flex items-start gap-3 px-4 py-3.5 text-left transition-colors',
                  'hover:bg-surface-hover',
                  !n.isRead && 'bg-primary/5'
                )}
              >
                {/* Icon */}
                <div className={cn(
                  'h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 text-base',
                  !n.isRead ? 'bg-primary/15' : 'bg-surface'
                )}>
                  {getNotificationIcon(n.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn(
                      'text-sm font-medium leading-tight',
                      n.isRead ? 'text-text-secondary' : 'text-text-primary'
                    )}>
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                    )}
                  </div>
                  {n.body && <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{n.body}</p>}
                  <p className="text-xs text-text-muted mt-1">{formatRelativeTime(n.createdAt)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
