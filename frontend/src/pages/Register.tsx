import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Register() {
  const { register, token, isReady } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (isReady && token) navigate('/', { replace: true });
  }, [isReady, token, navigate]);
  const [loginStr, setLoginStr] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Пароли не совпадают');
      return;
    }
    if (password.length < 6) {
      setError('Пароль не менее 6 символов');
      return;
    }
    if (loginStr.trim().length < 3) {
      setError('Логин не менее 3 символов');
      return;
    }
    setLoading(true);
    try {
      await register(loginStr.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-content">
      <div className="app-content-inner">
    <div style={wrap}>
      <div className="content-card" style={card}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Регистрация</h1>
        <p style={{ color: 'var(--muted-light)', marginBottom: 24, fontSize: 14 }}>
          Создайте аккаунт, чтобы хранить расходы и доходы в одном месте на всех устройствах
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
              placeholder="Придумайте логин (от 3 символов)"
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
              placeholder="Не менее 6 символов"
              autoComplete="new-password"
              required
            />
          </label>
          <label style={label}>
            <span style={labelText}>Повторите пароль</span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-light"
              placeholder="Повторите пароль"
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>
        <p style={{ marginTop: 24, fontSize: 14, color: 'var(--muted-light)' }}>
          Уже есть аккаунт? <Link to="/login" style={{ color: 'var(--accent)' }}>Войти</Link>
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
