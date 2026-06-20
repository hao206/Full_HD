import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(date) {
  if (!date) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date) {
  if (!date) return '';
  const now = new Date();
  const d = new Date(date);
  const diff = Math.floor((now - d) / 1000);

  if (diff < 60) return 'vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
  return formatDate(date);
}

export function getRoleBadge(role, customRoleName) {
  const map = {
    leader: { label: 'Nhóm trưởng', color: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
    vice: { label: 'Nhóm phó', color: 'text-blue-400 bg-blue-400/10 border-blue-400/20' },
    member: { label: 'Thành viên', color: 'text-slate-400 bg-slate-400/10 border-slate-400/20' },
    custom: { label: customRoleName || 'Tuỳ chỉnh', color: 'text-violet-400 bg-violet-400/10 border-violet-400/20' },
    admin: { label: 'Admin', color: 'text-rose-400 bg-rose-400/10 border-rose-400/20' },
  };
  return map[role] || map.member;
}

export function getStatusBadge(status) {
  const map = {
    active: { label: 'Đang hoạt động', color: 'text-green-400 bg-green-400/10 border-green-400/20' },
    completed: { label: 'Hoàn thành', color: 'text-blue-400 bg-blue-400/10 border-blue-400/20' },
    archived: { label: 'Đã lưu trữ', color: 'text-slate-500 bg-slate-500/10 border-slate-500/20' },
  };
  return map[status] || map.active;
}

export function getNotificationIcon(type) {
  const icons = {
    join_request: '👋',
    submission: '📎',
    deadline_warn: '⏰',
    kicked: '🚪',
    broadcast: '📢',
  };
  return icons[type] || '🔔';
}

export function copyToClipboard(text) {
  return navigator.clipboard.writeText(text);
}

export function getTtlLabel(seconds) {
  if (seconds <= 3600) return '1 giờ';
  if (seconds <= 21600) return '6 giờ';
  if (seconds <= 86400) return '24 giờ';
  if (seconds <= 604800) return '7 ngày';
  return `${seconds}s`;
}
