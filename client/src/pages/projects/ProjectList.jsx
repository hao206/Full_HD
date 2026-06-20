import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, Plus, Search, Filter } from 'lucide-react';
import { projectAPI } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Spinner, EmptyState } from '../../components/ui/index';
import { getStatusBadge, getRoleBadge, formatDate } from '../../lib/utils';
import CreateProjectModal from '../../components/project/CreateProjectModal';
import JoinProjectModal from '../../components/project/JoinProjectModal';
import { Users, Clock } from 'lucide-react';

export default function ProjectList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    projectAPI.list().then((res) => {
      setProjects(res.data.projects);
      setFiltered(res.data.projects);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = projects;
    if (search) result = result.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (statusFilter !== 'all') result = result.filter((p) => p.status === statusFilter);
    setFiltered(result);
  }, [search, statusFilter, projects]);

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-text-primary">Dự án của tôi</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowJoin(true)}>Tham gia nhóm</Button>
          <Button onClick={() => setShowCreate(true)}><Plus size={15} />Tạo dự án</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            placeholder="Tìm kiếm dự án..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 rounded-md border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="completed">Hoàn thành</option>
          <option value="archived">Lưu trữ</option>
        </select>
      </div>

      {/* Project grid */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={search || statusFilter !== 'all' ? 'Không tìm thấy dự án nào' : 'Chưa có dự án nào'}
          description="Tạo dự án mới hoặc tham gia nhóm bằng mã code"
          action={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowJoin(true)}>Tham gia nhóm</Button>
              <Button size="sm" onClick={() => setShowCreate(true)}>Tạo dự án</Button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const status = getStatusBadge(project.status);
            const role = getRoleBadge(project.myRole, project.customRoleName);
            return (
              <button
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}
                className="bg-background-secondary border border-border rounded-xl p-4 text-left hover:border-primary/40 hover:shadow-glow/50 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center">
                    <FolderKanban size={18} className="text-primary" />
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded border ${status.color}`}>{status.label}</span>
                </div>

                <h3 className="font-semibold text-text-primary text-sm group-hover:text-primary transition-colors line-clamp-1">
                  {project.name}
                </h3>
                {project.description && (
                  <p className="text-xs text-text-muted mt-1 line-clamp-2">{project.description}</p>
                )}

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                  <span className={`text-xs px-1.5 py-0.5 rounded border ${role.color}`}>{role.label}</span>
                  <div className="flex items-center gap-3 text-xs text-text-muted">
                    <span className="flex items-center gap-1"><Users size={11} />{project.memberCount}</span>
                    {project.overallDeadline && (
                      <span className="flex items-center gap-1"><Clock size={11} />{formatDate(project.overallDeadline)}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CreateProjectModal open={showCreate} onOpenChange={setShowCreate}
        onCreated={(p) => { setProjects((prev) => [p, ...prev]); navigate(`/projects/${p.id}`); }} />
      <JoinProjectModal open={showJoin} onOpenChange={setShowJoin} />
    </div>
  );
}
