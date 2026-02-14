import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ALLOWED_FROM = ['/', '/expenses', '/incomes', '/categories', '/reports', '/calculators'];

export function Login() {
  const { login, token, isReady } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || '';

  useEffect(() => {
    if (isReady && token) {
      const target = from && ALLOWED_FROM.some((p) => from === p || from.startsWith(p + '?'))
        ? from
        : '/';
      navigate(target, { replace: true });
    }
  }, [isReady, token, navigate, from]);

  const [loginStr, setLoginStr] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(loginStr.trim(), password);
      const target = from && ALLOWED_FROM.some((p) => from === p || from.startsWith(p + '?')) ? from : '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  if (isReady && token) {
    return (
      <div className="app-content">
        <div className="app-content-inner" style={{ padding: 48, textAlign: 'center', color: 'var(--muted-light)' }}>
          Перенаправление...
        </div>
      </div>
    );
  }

  return (
    <div className="app-content">
      <div className="app-content-inner">
    <div style={wrap}>
      <div className="content-card" style={card}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Вход</h1>
        <p style={{ color: 'var(--muted-light)', marginBottom: 24, fontSize: 14 }}>
          Войдите, чтобы видеть расходы и доходы на всех устройствах
        </p>
        <form onSubmit={handleSubmit}>
          {error && (
            <p style={{ color: 'var(--danger)', marginBottom: 16, fontSize: 14 }}>{error}</p>
          )}
          <label style={label}>
            <span style={labelText}>Логин</span>
            <input
              type="text"
              value={loginStr}
              onChange={(e) => setLoginStr(e.target.value)}
              className="input-light"
              placeholder="Ваш логин"
              autoComplete="username"
              required
            />
          </label>
          <label style={label}>
            <span style={labelText}>Пароль</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-light"
              placeholder="Пароль"
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? 'Вход...' : 'Войти'}
          </button>
        </form>
        <p style={{ marginTop: 24, fontSize: 14, color: 'var(--muted-light)' }}>
          Нет аккаунта? <Link to="/register" style={{ color: 'var(--accent)' }}>Зарегистрироваться</Link>
        </p>
      </div>
    </div>
      </div>
    </div>
  );
}

const wrap: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '60vh',
  padding: 24,
};
const card: React.CSSProperties = { maxWidth: 400, width: '100%' };
const label: React.CSSProperties = { display: 'block', marginBottom: 16 };
const labelText: React.CSSProperties = { fontSize: 13, color: 'var(--muted-light)', display: 'block', marginBottom: 4 };
