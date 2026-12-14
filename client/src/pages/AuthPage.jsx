import React, { useState } from 'react';
import { GraduationCap, LogIn, UserPlus } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';

/**
 * Màn hình Đăng nhập / Đăng ký (Giai đoạn 6).
 * Không bắt buộc nhập ngành học khi thiết lập tài khoản.
 */
export function AuthPage({ health, isSubmitting, error, onLogin, onRegister }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register') {
      await onRegister({ fullName, email, password });
    } else {
      await onLogin({ email, password });
    }
  };

  const quickLoginDemo = async (demoEmail) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('123456');
    await onLogin({ email: demoEmail, password: '123456' });
  };

  return (
    <div className="select-uni-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card" style={{ width: '100%', maxWidth: '460px' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <span className="brand-icon" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <GraduationCap size={26} />
          </span>
          <h1 style={{ margin: '12px 0 6px', fontSize: '1.45rem' }}>
            {mode === 'login' ? 'Đăng nhập StudentKit' : 'Đăng ký tài khoản mới'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
            Hỗ trợ nhiều trường đại học • Không bắt buộc nhập ngành học khi tạo tài khoản.
          </p>
          <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            <StatusBadge variant="implemented" label="Auth GĐ6" />
            <StatusBadge
              variant={health?.storageMode === 'supabase' ? 'implemented' : 'demo'}
              label={health?.databaseLabel || 'Đang kiểm tra DB...'}
            />
          </div>
        </div>

        <div className="tabs-bar" style={{ width: '100%', marginBottom: '16px' }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => setMode('login')}
          >
            <LogIn size={15} />
            <span>Đăng nhập</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => setMode('register')}
          >
            <UserPlus size={15} />
            <span>Đăng ký</span>
          </button>
        </div>

        {error && (
          <div
            className="notice-box"
            style={{
              marginBottom: '14px',
              backgroundColor: '#fef2f2',
              borderColor: '#fecaca',
              color: '#991b1b',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-fullname">Họ và tên</label>
              <input
                id="auth-fullname"
                type="text"
                required
                placeholder="VD: Nguyễn Văn An"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Mật khẩu (tối thiểu 6 ký tự)</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ marginTop: 4 }}>
            {isSubmitting
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'}
          </button>
        </form>

        <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
            Đăng nhập nhanh tài khoản kiểm thử (mật khẩu mặc định: <code>123456</code>):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={isSubmitting}
              onClick={() => quickLoginDemo('student1.demo@studentkit.local')}
            >
              Sinh viên Demo 1
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={isSubmitting}
              onClick={() => quickLoginDemo('student2.demo@studentkit.local')}
            >
              Sinh viên Demo 2
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isSubmitting}
              onClick={() => quickLoginDemo('admin.demo@studentkit.local')}
            >
              Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
