import { useState, useEffect } from 'react';
import { phaseAPI } from '../../services/api';
import { Button } from '../ui/Button';
import { Spinner, EmptyState } from '../ui/index';
import { Modal, ModalContent, ModalFooter } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Map, Plus, Pencil, Trash2, Calendar } from 'lucide-react';
import { formatDate } from '../../lib/utils';

export default function PhaseTimeline({ projectId, isLeaderOrVice }) {
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | phase object (edit)

  const fetch = async () => {
    try {
      const res = await phaseAPI.list(projectId);
      setPhases(res.data.phases);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [projectId]);

  const handleDelete = async (phaseId) => {
    if (!confirm('Xoá giai đoạn này?')) return;
    await phaseAPI.delete(projectId, phaseId);
    fetch();
  };

  const handleSave = async (data) => {
    if (modal === 'create') {
      await phaseAPI.create(projectId, data);
    } else {
      await phaseAPI.update(projectId, modal.id, data);
    }
    setModal(null);
    fetch();
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;

  return (
    <div className="space-y-4">
      {isLeaderOrVice && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setModal('create')}>
            <Plus size={14} /> Thêm giai đoạn
          </Button>
        </div>
      )}

      {phases.length === 0 ? (
        <EmptyState
          icon={Map}
          title="Chưa có lộ trình"
          description={isLeaderOrVice ? 'Thêm các giai đoạn để lập kế hoạch dự án' : 'Nhóm trưởng chưa tạo lộ trình'}
          action={isLeaderOrVice && (
            <Button size="sm" onClick={() => setModal('create')}><Plus size={14} /> Thêm giai đoạn</Button>
          )}
        />
      ) : (
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-border" />

          <div className="space-y-4">
            {phases.map((phase, i) => {
              const now = new Date();
              const start = phase.startDate ? new Date(phase.startDate) : null;
              const end = phase.endDate ? new Date(phase.endDate) : null;
              const isActive = start && end && now >= start && now <= end;
              const isDone = end && now > end;

              return (
                <div key={phase.id} className="flex gap-4 relative">
                  {/* Dot */}
                  <div className={`flex-shrink-0 h-10 w-10 rounded-full border-2 flex items-center justify-center z-10 text-sm font-bold
                    ${isDone ? 'bg-success/20 border-success text-success'
                    : isActive ? 'bg-primary/20 border-primary text-primary'
                    : 'bg-surface border-border text-text-muted'}`}>
                    {i + 1}
                  </div>

                  {/* Content */}
                  <div className="flex-1 bg-background-secondary border border-border rounded-xl p-4 hover:border-primary/30 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-text-primary text-sm">{phase.title}</h3>
                        {phase.description && <p className="text-xs text-text-muted mt-1">{phase.description}</p>}
                        {(start || end) && (
                          <p className="text-xs text-text-muted mt-2 flex items-center gap-1">
                            <Calendar size={11} />
                            {start ? formatDate(start) : '?'} → {end ? formatDate(end) : '?'}
                          </p>
                        )}
                      </div>
                      {isLeaderOrVice && (
                        <div className="flex gap-1">
                          <Button size="icon-sm" variant="ghost" onClick={() => setModal(phase)}>
                            <Pencil size={12} />
                          </Button>
                          <Button size="icon-sm" variant="ghost" className="hover:text-danger" onClick={() => handleDelete(phase.id)}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Phase form modal */}
      {modal !== null && (
        <PhaseFormModal
          open={modal !== null}
          onOpenChange={() => setModal(null)}
          phase={modal === 'create' ? null : modal}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function PhaseFormModal({ open, onOpenChange, phase, onSave }) {
  const [form, setForm] = useState({
    title: phase?.title || '',
    description: phase?.description || '',
    startDate: phase?.startDate ? phase.startDate.split('T')[0] : '',
    endDate: phase?.endDate ? phase.endDate.split('T')[0] : '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(form);
    setLoading(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent title={phase ? 'Sửa giai đoạn' : 'Thêm giai đoạn mới'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Tên giai đoạn" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="Giai đoạn 1: Nghiên cứu" />
          <Textarea label="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Mục tiêu của giai đoạn..." />
          <div className="grid grid-cols-2 gap-3">
            <Input type="date" label="Ngày bắt đầu" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <Input type="date" label="Ngày kết thúc" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <ModalFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit" loading={loading}>{phase ? 'Lưu thay đổi' : 'Thêm giai đoạn'}</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
