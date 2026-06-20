import { useState, useEffect } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { adminAPI } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Avatar, Badge, Spinner, EmptyState, ErrorMessage } from '../../components/ui/index';
import { formatDate, formatRelativeTime } from '../../lib/utils';
import {
  ShieldCheck, Users, FolderKanban, TrendingUp, Lock, Unlock, Trash2,
  Megaphone, Search, Crown
} from 'lucide-react';

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-rose-500/20 flex items-center justify-center">
          <ShieldCheck size={18} className="text-rose-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-text-primary">Quản trị hệ thống</h1>
          <p className="text-sm text-text-muted">Toàn quyền kiểm soát CampusForge</p>
        </div>
      </div>

      <Tabs.Root defaultValue="stats">
        <Tabs.List className="flex border-b border-border gap-0 mb-6">
          {[
            { value: 'stats', label: 'Thống kê', icon: TrendingUp },
            { value: 'users', label: 'Người dùng', icon: Users },
            { value: 'projects', label: 'Dự án', icon: FolderKanban },
            { value: 'broadcast', label: 'Thông báo hệ thống', icon: Megaphone },
          ].map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger key={value} value={value}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-text-muted border-b-2 border-transparent hover:text-text-primary transition-colors data-[state=active]:text-rose-400 data-[state=active]:border-rose-400">
              <Icon size={15} />{label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="stats"><AdminStats /></Tabs.Content>
        <Tabs.Content value="users"><AdminUsers /></Tabs.Content>
        <Tabs.Content value="projects"><AdminProjects /></Tabs.Content>
        <Tabs.Content value="broadcast"><AdminBroadcast /></Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

function AdminStats() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.stats().then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;

  const stats = [
    { label: 'Tổng người dùng', value: data.stats.totalUsers, icon: Users, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Tổng dự án', value: data.stats.totalProjects, icon: FolderKanban, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Dự án đang hoạt động', value: data.stats.activeProjects, icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-400/10' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-background-secondary border border-border rounded-xl p-4 flex items-center gap-4">
            <div className={`h-10 w-10 rounded-lg ${bg} flex items-center justify-center ${color}`}><Icon size={20} /></div>
            <div><p className="text-2xl font-bold text-text-primary">{value}</p><p className="text-xs text-text-muted">{label}</p></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-background-secondary border border-border rounded-xl p-4">
          <h3 className="font-semibold text-text-primary mb-3 text-sm">Người dùng mới nhất</h3>
          <div className="space-y-2">
            {data.recentUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-2">
                <Avatar name={u.username} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-text-primary truncate">{u.username}</p>
                  <p className="text-[10px] text-text-muted">{formatRelativeTime(u.createdAt)}</p>
                </div>
                {u.systemRole === 'admin' && <Crown size={12} className="text-amber-400" />}
                {u.isLocked && <Lock size={12} className="text-danger" />}
              </div>
            ))}
          </div>
        </div>
        <div className="bg-background-secondary border border-border rounded-xl p-4">
          <h3 className="font-semibold text-text-primary mb-3 text-sm">Dự án mới nhất</h3>
          <div className="space-y-2">
            {data.recentProjects.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <div className="h-6 w-6 rounded bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <FolderKanban size={12} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-text-primary truncate">{p.name}</p>
                  <p className="text-[10px] text-text-muted">{p.owner.username} · {p._count.members} TV</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const res = await adminAPI.users({ search });
    setUsers(res.data.users);
    setTotal(res.data.total);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, [search]);

  const handleLock = async (id) => {
    await adminAPI.toggleLock(id);
    fetch();
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Xoá tài khoản "${name}"?`)) return;
    await adminAPI.deleteUser(id);
    fetch();
  };

  const handleRoleToggle = async (id, role) => {
    const newRole = role === 'admin' ? 'user' : 'admin';
    if (!confirm(`Đổi role của user này sang ${newRole}?`)) return;
    await adminAPI.updateRole(id, newRole);
    fetch();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">Tổng: {total} người dùng</p>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface pl-8 pr-3 text-sm focus:outline-none focus:border-primary w-48" />
        </div>
      </div>

      <div className="bg-background-secondary border border-border rounded-xl overflow-hidden">
        {loading ? <div className="flex justify-center py-8"><Spinner /></div> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-text-muted">
                <th className="text-left px-4 py-2.5 font-medium">Người dùng</th>
                <th className="text-left px-4 py-2.5 font-medium">Role</th>
                <th className="text-left px-4 py-2.5 font-medium">Dự án</th>
                <th className="text-left px-4 py-2.5 font-medium">Ngày tạo</th>
                <th className="text-right px-4 py-2.5 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-surface-hover/50 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar name={u.username} size="sm" />
                      <div>
                        <p className="font-medium text-text-primary">{u.username}</p>
                        <p className="text-xs text-text-muted">{u.email}</p>
                      </div>
                      {u.isLocked && <Lock size={12} className="text-danger" />}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded border ${u.systemRole === 'admin' ? 'text-rose-400 bg-rose-400/10 border-rose-400/20' : 'text-text-muted bg-surface border-border'}`}>
                      {u.systemRole === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-text-muted">{u._count.projectMembers}</td>
                  <td className="px-4 py-2.5 text-text-muted text-xs">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <Button size="icon-sm" variant="ghost" title={u.isLocked ? 'Mở khoá' : 'Khoá'} onClick={() => handleLock(u.id)}>
                        {u.isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                      </Button>
                      <Button size="icon-sm" variant="ghost" title={u.systemRole === 'admin' ? 'Hạ quyền Admin' : 'Cấp quyền Admin'}
                        onClick={() => handleRoleToggle(u.id, u.systemRole)}>
                        <Crown size={13} className={u.systemRole === 'admin' ? 'text-amber-400' : ''} />
                      </Button>
                      <Button size="icon-sm" variant="ghost" className="hover:text-danger" title="Xoá" onClick={() => handleDelete(u.id, u.username)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function AdminProjects() {
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const res = await adminAPI.projects({ search });
    setProjects(res.data.projects);
    setTotal(res.data.total);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, [search]);

  const handleDelete = async (id, name) => {
    if (!confirm(`Xoá dự án "${name}"?`)) return;
    await adminAPI.deleteProject(id);
    fetch();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">Tổng: {total} dự án</p>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-8 rounded-md border border-border bg-surface pl-8 pr-3 text-sm focus:outline-none focus:border-primary w-48" />
        </div>
      </div>
      <div className="bg-background-secondary border border-border rounded-xl overflow-hidden">
        {loading ? <div className="flex justify-center py-8"><Spinner /></div> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-text-muted">
                <th className="text-left px-4 py-2.5 font-medium">Dự án</th>
                <th className="text-left px-4 py-2.5 font-medium">Chủ sở hữu</th>
                <th className="text-left px-4 py-2.5 font-medium">Thành viên</th>
                <th className="text-left px-4 py-2.5 font-medium">Trạng thái</th>
                <th className="text-right px-4 py-2.5 font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-surface-hover/50 transition-colors">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-text-primary">{p.name}</p>
                    <p className="text-xs text-text-muted font-mono">{p.projectCode}</p>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">{p.owner.username}</td>
                  <td className="px-4 py-2.5 text-text-muted">{p._count.members}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded border ${p.status === 'active' ? 'text-green-400 bg-green-400/10 border-green-400/20' : 'text-text-muted bg-surface border-border'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end">
                      <Button size="icon-sm" variant="ghost" className="hover:text-danger" onClick={() => handleDelete(p.id, p.name)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function AdminBroadcast() {
  const [form, setForm] = useState({ title: '', body: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Tiêu đề không được để trống'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await adminAPI.broadcast(form);
      setSuccess(res.data.message);
      setForm({ title: '', body: '' });
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.error || 'Gửi thất bại');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-lg">
      <div className="bg-background-secondary border border-border rounded-xl p-5">
        <h3 className="font-semibold text-text-primary mb-4">Gửi thông báo toàn hệ thống</h3>
        <form onSubmit={handleSend} className="space-y-4">
          <ErrorMessage error={error} />
          {success && <div className="rounded-md bg-success/10 border border-success/20 p-3 text-sm text-success">{success}</div>}
          <Input label="Tiêu đề" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Thông báo quan trọng từ CampusForge" required />
          <Textarea label="Nội dung" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Nội dung chi tiết..." />
          <Button type="submit" loading={loading}>
            <Megaphone size={14} /> Gửi cho tất cả người dùng
          </Button>
        </form>
      </div>
    </div>
  );
}
