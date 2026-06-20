import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectAPI } from '../../services/api';
import { Modal, ModalContent, ModalFooter } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/index';

export default function CreateProjectModal({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', overallDeadline: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Tên dự án không được để trống'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await projectAPI.create({
        name: form.name.trim(),
        description: form.description || null,
        overallDeadline: form.overallDeadline || null,
      });
      onCreated?.(res.data.project);
      onOpenChange(false);
      setForm({ name: '', description: '', overallDeadline: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Tạo dự án thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent title="Tạo dự án mới" description="Điền thông tin cơ bản cho dự án của bạn">
        <form onSubmit={handleSubmit} className="space-y-4">
          <ErrorMessage error={error} />
          <Input
            label="Tên dự án"
            placeholder="Ví dụ: Website thương mại điện tử"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Textarea
            label="Mô tả"
            placeholder="Mô tả ngắn về mục tiêu dự án..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Input
            type="date"
            label="Deadline tổng thể"
            value={form.overallDeadline}
            onChange={(e) => setForm({ ...form, overallDeadline: e.target.value })}
          />
          <ModalFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit" loading={loading}>Tạo dự án</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
