import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, Users, Clock, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { projectAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Badge, Spinner, EmptyState } from '../../components/ui/index';
import { getStatusBadge, getRoleBadge, formatDate } from '../../lib/utils';
import CreateProjectModal from '../../components/project/CreateProjectModal';
import JoinProjectModal from '../../components/project/JoinProjectModal';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    projectAPI.list().then((res) => {
      setProjects(res.data.projects);
    }).finally(() => setLoading(false));
  }, []);

  const activeProjects = projects.filter((p) => p.status === 'active');
  const completedProjects = projects.filter((p) => p.status === 'completed');

  const stats = [
    { label: 'Tổng dự án', value: projects.length, icon: FolderKanban, color: 'text-primary' },
    { label: 'Đang hoạt động', value: activeProjects.length, icon: TrendingUp, color: 'text-green-400' },
    { label: 'Hoàn thành', value: completedProjects.length, icon: Clock, color: 'text-blue-400' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            Xin chào, {user?.username} 👋
          </h1>
          <p className="text-text-muted text-sm mt-0.5">Đây là tổng quan dự án của bạn</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowJoin(true)}>
            Tham gia nhóm
          </Button>
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} />
            Tạo dự án
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-background-secondary border border-border rounded-xl p-4 flex items-center gap-4">
            <div className={`h-10 w-10 rounded-lg bg-surface flex items-center justify-center ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{value}</p>
              <p className="text-xs text-text-muted">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent projects */}
      <div className="bg-background-secondary border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-text-primary">Dự án gần đây</h2>
          <button
            onClick={() => navigate('/projects')}
            className="text-xs text-primary hover:underline flex items-center gap-1"
          >
            Xem tất cả <ArrowRight size={12} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="Chưa có dự án nào"
            description="Tạo dự án mới hoặc tham gia nhóm bằng mã code"
            action={
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setShowJoin(true)}>Tham gia nhóm</Button>
                <Button size="sm" onClick={() => setShowCreate(true)}>Tạo dự án</Button>
              </div>
            }
          />
        ) : (
          <div className="divide-y divide-border">
            {projects.slice(0, 5).map((project) => {
              const status = getStatusBadge(project.status);
              const role = getRoleBadge(project.myRole, project.customRoleName);
              return (
                <button
                  key={project.id}
                  onClick={() => navigate(`/projects/${project.id}`)}
                  className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-surface-hover transition-colors text-left group"
                >
                  <div className="h-9 w-9 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                    <FolderKanban size={16} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-text-primary text-sm group-hover:text-primary transition-colors truncate">
                        {project.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded border ${role.color}`}>{role.label}</span>
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <Users size={11} /> {project.memberCount} thành viên
                      </span>
                      {project.overallDeadline && (
                        <span className="text-xs text-text-muted">
                          Deadline: {formatDate(project.overallDeadline)}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded border flex-shrink-0 ${status.color}`}>
                    {status.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateProjectModal open={showCreate} onOpenChange={setShowCreate}
        onCreated={(p) => { setProjects((prev) => [p, ...prev]); navigate(`/projects/${p.id}`); }}
      />
      <JoinProjectModal open={showJoin} onOpenChange={setShowJoin} />
    </div>
  );
}
