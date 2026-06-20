import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectAPI } from '../../services/api';
import { Modal, ModalContent, ModalFooter } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/index';

export default function JoinProjectModal({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) { setError('Vui lòng nhập mã dự án'); return; }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await projectAPI.join(code.trim().toUpperCase());
      setSuccess(res.data.message);
      setCode('');
      setTimeout(() => { onOpenChange(false); setSuccess(''); }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Mã dự án không hợp lệ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent title="Tham gia dự án" description="Nhập mã dự án (CF-XXXX-XXXX) để gửi yêu cầu tham gia">
        <form onSubmit={handleSubmit} className="space-y-4">
          <ErrorMessage error={error} />
          {success && (
            <div className="rounded-md bg-success/10 border border-success/20 p-3 text-sm text-success">
              {success}
            </div>
          )}
          <Input
            label="Mã dự án"
            placeholder="CF-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            className="uppercase font-mono tracking-widest"
          />
          <ModalFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit" loading={loading}>Gửi yêu cầu</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
