import { useState, useEffect } from 'react';
import { memberAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar, Badge, Spinner, EmptyState } from '../ui/index';
import { Button } from '../ui/Button';
import { Modal, ModalContent, ModalFooter } from '../ui/Modal';
import { Input, Textarea, Select } from '../ui/Input';
import { getRoleBadge, formatDate } from '../../lib/utils';
import { Users, Star, Trash2, Shield, UserCheck } from 'lucide-react';

export default function MemberList({ project, myRole, isLeaderOrVice, isLeader, onRefresh }) {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scoreModal, setScoreModal] = useState(null); // { userId, username }
  const [roleModal, setRoleModal] = useState(null);

  useEffect(() => {
    const approvedMembers = project.members.filter((m) => m.status === 'approved');
    const pendingMembers = project.members.filter((m) => m.status === 'pending');
    setMembers(approvedMembers);
    setPending(pendingMembers);
    setLoading(false);
  }, [project.members]);

  const handleApprove = async (userId) => {
    await memberAPI; // using projectAPI
    const { projectAPI } = await import('../../services/api');
    await projectAPI.approve(project.id, userId);
    onRefresh();
  };

  const handleReject = async (userId) => {
    const { projectAPI } = await import('../../services/api');
    await projectAPI.reject(project.id, userId);
    onRefresh();
  };

  const handleRemove = async (userId, username) => {
    if (!confirm(`Xoá ${username} khỏi dự án?`)) return;
    await memberAPI.remove(project.id, userId);
    onRefresh();
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;

  return (
    <div className="space-y-5">
      {/* Pending requests */}
      {isLeaderOrVice && pending.length > 0 && (
        <div className="bg-background-secondary border border-warning/20 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <span className="text-sm font-semibold text-warning">Yêu cầu tham gia ({pending.length})</span>
          </div>
          <div className="divide-y divide-border">
            {pending.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={m.user.username} src={m.user.avatarUrl} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary">{m.user.username}</p>
                  <p className="text-xs text-text-muted">{m.user.email}</p>
                  {m.user.bio && <p className="text-xs text-text-muted mt-0.5 line-clamp-1">{m.user.bio}</p>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="success" onClick={() => handleApprove(m.userId)}>
                    <UserCheck size={13} /> Chấp nhận
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleReject(m.userId)}>
                    Từ chối
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Member list */}
      <div className="bg-background-secondary border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <span className="text-sm font-semibold text-text-primary">Thành viên ({members.length})</span>
        </div>
        {members.length === 0 ? (
          <EmptyState icon={Users} title="Chưa có thành viên" description="Chia sẻ mã dự án để mời người tham gia" />
        ) : (
          <div className="divide-y divide-border">
            {members.map((m) => {
              const role = getRoleBadge(m.projectRole, m.customRoleName);
              const isMe = m.userId === user.id;
              const canManage = isLeaderOrVice && !isMe && m.projectRole !== 'leader';

              return (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-hover/50 transition-colors">
                  <Avatar name={m.user.username} src={m.user.avatarUrl} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-text-primary">{m.user.username}</p>
                      {isMe && <span className="text-xs text-text-muted">(bạn)</span>}
                      <span className={`text-xs px-1.5 py-0.5 rounded border ${role.color}`}>{role.label}</span>
                    </div>
                    <p className="text-xs text-text-muted">{m.user.email}</p>
                    {m.joinedAt && <p className="text-xs text-text-muted">Tham gia: {formatDate(m.joinedAt)}</p>}
                  </div>

                  {/* Score */}
                  {m.score !== null && m.score !== undefined && (
                    <div className="text-center">
                      <p className="text-lg font-bold text-primary">{parseFloat(m.score).toFixed(1)}</p>
                      <p className="text-xs text-text-muted">điểm</p>
                    </div>
                  )}

                  {/* Actions */}
                  {canManage && (
                    <div className="flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Chấm điểm"
                        onClick={() => setScoreModal({ userId: m.userId, username: m.user.username, currentScore: m.score, currentNote: m.scoreNote })}
                      >
                        <Star size={13} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Đổi vai trò"
                        onClick={() => setRoleModal({ userId: m.userId, username: m.user.username, currentRole: m.projectRole })}
                      >
                        <Shield size={13} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Xoá thành viên"
                        onClick={() => handleRemove(m.userId, m.user.username)}
                        className="hover:text-danger"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Score Modal */}
      {scoreModal && (
        <ScoreModal
          open={!!scoreModal}
          onOpenChange={() => setScoreModal(null)}
          projectId={project.id}
          userId={scoreModal.userId}
          username={scoreModal.username}
          currentScore={scoreModal.currentScore}
          currentNote={scoreModal.currentNote}
          onSaved={onRefresh}
        />
      )}

      {/* Role Modal */}
      {roleModal && (
        <RoleModal
          open={!!roleModal}
          onOpenChange={() => setRoleModal(null)}
          projectId={project.id}
          userId={roleModal.userId}
          username={roleModal.username}
          currentRole={roleModal.currentRole}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}

function ScoreModal({ open, onOpenChange, projectId, userId, username, currentScore, currentNote, onSaved }) {
  const [score, setScore] = useState(currentScore ?? '');
  const [note, setNote] = useState(currentNote ?? '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await memberAPI.score(projectId, userId, { score: parseFloat(score), scoreNote: note });
      onSaved();
      onOpenChange(false);
    } catch {} finally { setLoading(false); }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent title={`Chấm điểm: ${username}`} description="Điểm từ 0 đến 10">
        <div className="space-y-4">
          <Input
            type="number"
            label="Điểm"
            min={0} max={10} step={0.1}
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="0–10"
          />
          <Textarea label="Nhận xét" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhận xét về thành viên này..." />
          <ModalFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button loading={loading} onClick={handleSave}>Lưu điểm</Button>
          </ModalFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}

function RoleModal({ open, onOpenChange, projectId, userId, username, currentRole, onSaved }) {
  const [role, setRole] = useState(currentRole);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await memberAPI.updateRole(projectId, userId, { role });
      onSaved();
      onOpenChange(false);
    } catch {} finally { setLoading(false); }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent title={`Đổi vai trò: ${username}`}>
        <div className="space-y-4">
          <Select label="Vai trò mới" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="vice">Nhóm phó</option>
            <option value="member">Thành viên</option>
            <option value="custom">Vai trò tuỳ chỉnh</option>
          </Select>
          <ModalFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button loading={loading} onClick={handleSave}>Cập nhật</Button>
          </ModalFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}
