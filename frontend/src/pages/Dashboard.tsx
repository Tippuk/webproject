import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, Expense, StatItem } from '../api';
import { formatDate, formatMoney, getDatePresetRange, type DatePreset } from '../utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const PRESETS: DatePreset[] = ['Неделя', 'Месяц', 'Квартал', 'Год'];

export function Dashboard() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [summary, setSummary] = useState<{ expensesTotal: number; incomesTotal: number } | null>(null);

  const load = () => {
    setLoading(true);
    const params = { from: from || undefined, to: to || undefined };
    Promise.all([
      api.expenses.list(params),
      api.stats.get(params),
      api.summary.get(params),
    ])
      .then(([ex, st, sum]) => {
        setExpenses(ex);
        setStats(st);
        setSummary(sum);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [from, to]);

  const setPreset = (preset: DatePreset) => {
    const { from: f, to: t } = getDatePresetRange(preset);
    setFrom(f);
    setTo(t);
  };

  const chartData = stats.filter((s) => s.total > 0);
  const expensesTotal = summary?.expensesTotal ?? 0;
  const statsWithPercent = chartData.map((s) => ({
    ...s,
    percent: expensesTotal > 0 ? Math.round((s.total / expensesTotal) * 100) : 0,
  }));
  const recent = expenses.slice(0, 5);
  const balance = (summary?.incomesTotal ?? 0) - (summary?.expensesTotal ?? 0);

  return (
    <>
      <section className="dashboard-hero-wrap">
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Опираемся на цифры</p>
        <div className="hero-cards">
          <div className="hero-card income">
            <span className="hero-card-label">Доходы</span>
            <span className="hero-card-value">{formatMoney(summary?.incomesTotal ?? 0)}</span>
          </div>
          <div className="hero-card expense">
            <span className="hero-card-label">Расходы</span>
            <span className="hero-card-value">{formatMoney(summary?.expensesTotal ?? 0)}</span>
          </div>
          <div className="hero-card balance">
            <span className="hero-card-label">Разница</span>
            <span className="hero-card-value" style={{ color: balance >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {formatMoney(balance)}
            </span>
          </div>
        </div>
      </section>

      <section className="content-card" style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {PRESETS.map((p) => (
            <button key={p} onClick={() => setPreset(p)} className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13 }}>
              {p}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <label style={{ flex: '1 1 120px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>С</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-light" />
          </label>
          <label style={{ flex: '1 1 120px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>По</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-light" />
          </label>
        </div>
      </section>

      <section className="content-card">
        <h2>Отчёт по категориям</h2>
        {loading ? (
          <div className="skeleton" style={{ height: 260, width: '100%' }} />
        ) : chartData.length > 0 ? (
          <div style={{ padding: '8px 0' }}>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  label={({ name, total }) => `${name}: ${formatMoney(total)}`}
                >
                  {chartData.map((e) => (
                    <Cell key={e.id} fill={e.color} stroke="#fff" strokeWidth={1} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatMoney(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p style={{ color: 'var(--muted-light)', fontStyle: 'italic', margin: 0 }}>Нет данных за период</p>
        )}

        {!loading && statsWithPercent.length > 0 && (
          <>
            <h3 style={{ margin: '24px 0 12px', fontSize: 16, fontWeight: 600, color: 'var(--text-dark)' }}>
              Статистика по категориям
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="stats-by-category-table">
                <thead>
                  <tr>
                    <th>Категория</th>
                    <th style={{ textAlign: 'right' }}>Сумма</th>
                    <th style={{ textAlign: 'right' }}>% от расходов</th>
                  </tr>
                </thead>
                <tbody>
                  {statsWithPercent
                    .sort((a, b) => b.total - a.total)
                    .map((s) => (
                      <tr key={s.id}>
                        <td>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: '50%',
                                backgroundColor: s.color,
                                flexShrink: 0,
                              }}
                            />
                            {s.name}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatMoney(s.total)}</td>
                        <td style={{ textAlign: 'right', color: 'var(--muted-light)' }}>{s.percent}%</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="content-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Последние расходы</h2>
          <Link to="/expenses" style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>
            Все →
          </Link>
        </div>
        {loading ? (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <li key={i} className="list-item" style={{ gap: 12 }}>
                <div className="skeleton skeleton-text" style={{ width: '60%', height: 20, marginBottom: 0 }} />
                <div className="skeleton skeleton-text" style={{ width: 80, height: 20, marginBottom: 0 }} />
              </li>
            ))}
          </ul>
        ) : recent.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--muted-light)', fontStyle: 'italic' }}>Пока нет расходов</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {recent.map((ex) => (
              <li key={ex.id} className="list-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#fff',
                      backgroundColor: ex.category_color,
                    }}
                  >
                    {ex.category_name}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>{formatDate(ex.date)}</span>
                  {ex.description && <span style={{ fontSize: 14 }}>{ex.description}</span>}
                </div>
                <span style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{formatMoney(ex.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
