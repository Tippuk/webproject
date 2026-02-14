import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from './context/AuthContext';
import { useTheme, type ThemeId } from './context/ThemeContext';
import { api } from './api';

const THEME_LABELS: Record<ThemeId, string> = {
  light: 'Светлая',
  dark: 'Тёмная',
  system: 'Системная',
};

const CALC_ITEMS = [
  { id: 'deposit', label: 'Вкладов' },
  { id: 'loan', label: 'Кредитный' },
  { id: 'mortgage', label: 'Ипотечный' },
  { id: 'inflation', label: 'Инфляции и доходности' },
] as const;

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeSubOpen, setThemeSubOpen] = useState(false);
  const [calcMenuOpen, setCalcMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', repeat: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const calcMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setThemeSubOpen(false);
      }
      if (calcMenuRef.current && !calcMenuRef.current.contains(e.target as Node)) {
        setCalcMenuOpen(false);
      }
    };
    if (menuOpen || calcMenuOpen) document.addEventListener('click', onOutside);
    return () => document.removeEventListener('click', onOutside);
  }, [menuOpen, calcMenuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new.length < 6) {
      toast.error('Новый пароль не менее 6 символов');
      return;
    }
    if (passwordForm.new !== passwordForm.repeat) {
      toast.error('Пароли не совпадают');
      return;
    }
    setPasswordLoading(true);
    try {
      await api.auth.changePassword(passwordForm.current, passwordForm.new);
      toast.success('Пароль изменён');
      setPasswordModalOpen(false);
      setPasswordForm({ current: '', new: '', repeat: '' });
    } catch {
      /* error via api:error toast */
    } finally {
      setPasswordLoading(false);
    }
  };

  const initials = user ? user.login.slice(0, 2).toUpperCase() : '';

  return (
    <div className="app-wrap">
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to="/" className="app-logo">
            💰 Трекер расходов
          </NavLink>
          <nav className="app-nav">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
              Главная
            </NavLink>
            <NavLink to="/expenses">Расходы</NavLink>
            <NavLink to="/incomes">Доходы</NavLink>
            <NavLink to="/categories">Категории</NavLink>
            <NavLink to="/reports">Отчёты</NavLink>
            <div ref={calcMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className={`calc-menu-trigger ${location.pathname === '/calculators' ? 'active' : ''}`}
                onClick={() => setCalcMenuOpen((v) => !v)}
                aria-label="Открыть меню калькуляторов"
                aria-expanded={calcMenuOpen}
              >
                Калькуляторы
                <span style={{ fontSize: 10, opacity: 0.8, marginLeft: 4 }}>▼</span>
              </button>
              {calcMenuOpen && (
                <div className="user-menu-dropdown calc-menu-dropdown">
                  {CALC_ITEMS.map((item) => (
                    <NavLink
                      key={item.id}
                      to={`/calculators?calc=${item.id}`}
                      className="menu-item"
                      style={{ textDecoration: 'none', display: 'block' }}
                      onClick={() => setCalcMenuOpen(false)}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
            {user && (
              <div ref={menuRef} style={{ position: 'relative', marginLeft: 8 }}>
                <button
                  type="button"
                  className="user-menu-trigger"
                  onClick={() => setMenuOpen((v) => !v)}
                  title={user.login}
                  aria-label={`Профиль: ${user.login}`}
                  aria-expanded={menuOpen}
                >
                  {initials}
                </button>
                {menuOpen && (
                  <div className="user-menu-dropdown">
                    <div className="user-name">{user.login}</div>
                    <div>
                      <button
                        type="button"
                        className="menu-item"
                        onClick={() => setThemeSubOpen((v) => !v)}
                      >
                        Тема
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {THEME_LABELS[theme]}
                          <span style={{ opacity: 0.7 }}>›</span>
                        </span>
                      </button>
                      {themeSubOpen && (
                        <div className="user-menu-theme-options">
                          {(['light', 'dark', 'system'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              className={theme === t ? 'active' : ''}
                              onClick={() => {
                                setTheme(t);
                                setThemeSubOpen(false);
                              }}
                            >
                              {THEME_LABELS[t]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="menu-item"
                      onClick={() => {
                        setMenuOpen(false);
                        setPasswordModalOpen(true);
                        setPasswordForm({ current: '', new: '', repeat: '' });
                      }}
                    >
                      Сменить пароль
                    </button>
                    <button type="button" className="menu-item logout" onClick={handleLogout}>
                      Выйти
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="app-content">
        <div className="app-content-inner">
          <Outlet />
        </div>
      </main>

      {passwordModalOpen && (
        <div className="modal-overlay" onClick={() => setPasswordModalOpen(false)}>
          <div className="content-card" style={{ minWidth: 320, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, marginBottom: 16 }}>Сменить пароль</h2>
            <form onSubmit={handleChangePassword}>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Текущий пароль</span>
                <input
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
                  className="input-light"
                  autoComplete="current-password"
                  required
                />
              </label>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Новый пароль (не менее 6 символов)</span>
                <input
                  type="password"
                  value={passwordForm.new}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, new: e.target.value }))}
                  className="input-light"
                  autoComplete="new-password"
                  required
                />
              </label>
              <label style={{ display: 'block', marginBottom: 16 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Повторите новый пароль</span>
                <input
                  type="password"
                  value={passwordForm.repeat}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, repeat: e.target.value }))}
                  className="input-light"
                  autoComplete="new-password"
                  required
                />
              </label>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="btn-secondary" onClick={() => setPasswordModalOpen(false)}>
                  Отмена
                </button>
                <button type="submit" className="btn-primary" disabled={passwordLoading}>
                  {passwordLoading ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
