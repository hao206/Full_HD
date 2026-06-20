import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Settings, Users, Map, Kanban, MessageCircle, Copy, RefreshCw,
  Check, Trash2, UserPlus, ArrowLeft, Clock, Code2
} from 'lucide-react';
import { projectAPI, memberAPI, phaseAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Badge, Avatar, Spinner, EmptyState, ErrorMessage } from '../../components/ui/index';
import { getRoleBadge, getStatusBadge, formatDate, copyToClipboard } from '../../lib/utils';
import MemberList from '../../components/project/MemberList';
import PhaseTimeline from '../../components/project/PhaseTimeline';
import WorkspacePage from '../workspace/WorkspacePage';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [codeCopied, setCodeCopied] = useState(false);
  const [tab, setTab] = useState('workspace');

  const fetchProject = useCallback(async () => {
    try {
      const res = await projectAPI.get(id);
      setProject(res.data.project);
    } catch { navigate('/projects'); }
    finally { setLoading(false); }
  }, [id, navigate]);

  useEffect(() => { fetchProject(); }, [fetchProject]);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (!project) return null;

  const myMember = project.members.find((m) => m.userId === user.id);
  const myRole = myMember?.projectRole || 'member';
  const isLeader = myRole === 'leader';
  const isLeaderOrVice = ['leader', 'vice'].includes(myRole) || user.systemRole === 'admin';
  const roleInfo = getRoleBadge(myRole, myMember?.customRoleName);
  const statusInfo = getStatusBadge(project.status);

  const handleCopyCode = async () => {
    await copyToClipboard(project.projectCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleRegenerateCode = async () => {
    if (!confirm('Tạo mã mới sẽ làm mất hiệu lực mã cũ. Tiếp tục?')) return;
    const res = await projectAPI.regenerateCode(id);
    setProject((p) => ({ ...p, projectCode: res.data.projectCode }));
  };

  const pendingCount = project.members.filter((m) => m.status === 'pending').length;

  return (
    <div className="max-w-6xl mx-auto space-y-0 animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <button onClick={() => navigate('/projects')} className="mt-1 text-text-muted hover:text-text-primary transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-text-primary">{project.name}</h1>
            <span className={`text-xs px-2 py-0.5 rounded border ${statusInfo.color}`}>{statusInfo.label}</span>
            <span className={`text-xs px-2 py-0.5 rounded border ${roleInfo.color}`}>{roleInfo.label}</span>
          </div>
          {project.description && (
            <p className="text-sm text-text-muted mt-1">{project.description}</p>
          )}
          <div className="flex items-center gap-4 mt-2 flex-wrap">
            {/* Project code */}
            <div className="flex items-center gap-2 bg-surface border border-border rounded-md px-3 py-1.5">
              <Code2 size={13} className="text-text-muted" />
              <code className="text-sm font-mono text-text-secondary tracking-wider">{project.projectCode}</code>
              <button onClick={handleCopyCode} className="text-text-muted hover:text-primary transition-colors" title="Copy mã">
                {codeCopied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              </button>
              {isLeader && (
                <button onClick={handleRegenerateCode} className="text-text-muted hover:text-warning transition-colors" title="Tạo mã mới">
                  <RefreshCw size={13} />
                </button>
              )}
            </div>
            {project.overallDeadline && (
              <span className="text-xs text-text-muted flex items-center gap-1">
                <Clock size={12} /> Deadline: {formatDate(project.overallDeadline)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List className="flex border-b border-border gap-0 mb-6">
          {[
            { value: 'workspace', label: 'Bảng Công Việc', icon: Kanban },
            { value: 'members', label: `Thành viên${pendingCount > 0 && isLeaderOrVice ? ` (${pendingCount} chờ)` : ''}`, icon: Users },
            { value: 'roadmap', label: 'Lộ trình', icon: Map },
            { value: 'chat', label: 'Chat Nhóm', icon: MessageCircle },
            ...(isLeaderOrVice ? [{ value: 'settings', label: 'Cài đặt', icon: Settings }] : []),
          ].map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-text-muted border-b-2 border-transparent hover:text-text-primary transition-colors data-[state=active]:text-primary data-[state=active]:border-primary"
            >
              <Icon size={15} />
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="workspace">
          <WorkspacePage project={project} />
        </Tabs.Content>

        <Tabs.Content value="members">
          <MemberList
            project={project}
            myRole={myRole}
            isLeaderOrVice={isLeaderOrVice}
            isLeader={isLeader}
            onRefresh={fetchProject}
          />
        </Tabs.Content>

        <Tabs.Content value="roadmap">
          <PhaseTimeline
            projectId={project.id}
            isLeaderOrVice={isLeaderOrVice}
          />
        </Tabs.Content>

        <Tabs.Content value="chat">
          <WorkspacePage project={project} activeTab="chat" />
        </Tabs.Content>

        {isLeaderOrVice && (
          <Tabs.Content value="settings">
            <ProjectSettings project={project} onUpdate={fetchProject} isLeader={isLeader} />
          </Tabs.Content>
        )}
      </Tabs.Root>
    </div>
  );
}

// ─── Settings sub-component ─────────────────────────────────
function ProjectSettings({ project, onUpdate, isLeader }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: project.name,
    description: project.description || '',
    overallDeadline: project.overallDeadline ? project.overallDeadline.split('T')[0] : '',
    status: project.status,
    deadlineReminderDays: project.deadlineReminderDays,
  });
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await projectAPI.update(project.id, form);
      setSuccess('Đã lưu thay đổi');
      onUpdate();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Lưu thất bại');
    } finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (!confirm(`Xoá dự án "${project.name}"? Hành động này không thể hoàn tác.`)) return;
    setDeleteLoading(true);
    try {
      await projectAPI.delete(project.id);
      navigate('/projects');
    } catch (err) {
      setError(err.response?.data?.error || 'Xoá dự án thất bại');
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <div className="bg-background-secondary border border-border rounded-xl p-5">
        <h3 className="font-semibold text-text-primary mb-4">Thông tin dự án</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <ErrorMessage error={error} />
          {success && <div className="rounded-md bg-success/10 border border-success/20 p-3 text-sm text-success">{success}</div>}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">Tên dự án</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">Mô tả</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-[80px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary resize-none focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">Deadline tổng thể</label>
            <input type="date" value={form.overallDeadline} onChange={(e) => setForm({ ...form, overallDeadline: e.target.value })}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">Trạng thái</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
              <option value="active">Đang hoạt động</option>
              <option value="completed">Hoàn thành</option>
              <option value="archived">Lưu trữ</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">Nhắc deadline (ngày trước)</label>
            <input type="number" min={1} max={30} value={form.deadlineReminderDays}
              onChange={(e) => setForm({ ...form, deadlineReminderDays: parseInt(e.target.value) })}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <Button type="submit" loading={loading}>Lưu thay đổi</Button>
        </form>
      </div>

      {isLeader && (
        <div className="bg-background-secondary border border-danger/20 rounded-xl p-5">
          <h3 className="font-semibold text-danger mb-2">Vùng nguy hiểm</h3>
          <p className="text-sm text-text-muted mb-4">Xoá dự án sẽ xoá toàn bộ dữ liệu và không thể khôi phục.</p>
          <Button variant="danger" loading={deleteLoading} onClick={handleDelete}>
            <Trash2 size={14} /> Xoá dự án
          </Button>
        </div>
      )}
    </div>
  );
}
