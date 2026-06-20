import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Input, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/index';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', bio: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Mật khẩu tối thiểu 6 ký tự');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary mb-4 shadow-glow">
            <span className="text-white font-bold text-xl">CF</span>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Tạo tài khoản</h1>
          <p className="text-text-muted text-sm mt-1">Bắt đầu hành trình cộng tác dự án</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-background-secondary border border-border rounded-xl p-6 space-y-4 shadow-card">
          <ErrorMessage error={error} />

          <Input
            id="username"
            label="Tên người dùng"
            placeholder="username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
            hint="Chỉ chứa chữ, số và dấu gạch dưới"
          />

          <Input
            id="email"
            type="email"
            label="Email"
            placeholder="ban@email.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />

          <Input
            id="password"
            type="password"
            label="Mật khẩu"
            placeholder="Tối thiểu 6 ký tự"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />

          <Textarea
            id="bio"
            label="Giới thiệu bản thân"
            placeholder="Bạn đang học gì? Có kỹ năng gì?"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="resize-none"
          />

          <Button type="submit" loading={loading} className="w-full">
            Tạo tài khoản
          </Button>
        </form>

        <p className="text-center text-sm text-text-muted mt-4">
          Đã có tài khoản?{' '}
          <Link to="/auth/login" className="text-primary hover:underline font-medium">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
