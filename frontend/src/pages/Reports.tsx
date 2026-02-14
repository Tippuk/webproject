import { useState, useEffect, useMemo } from 'react';
import { api, Expense, Income } from '../api';
import { formatMoney, getMonthName } from '../utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const BAR_COLORS = ['#a78bfa', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95'];
const BAR_COLORS_INCOME = ['#22c55e', '#16a34a', '#15803d', '#166534', '#14532d'];

type ReportTab = 'expenses' | 'incomes';

export function Reports() {
  const [tab, setTab] = useState<ReportTab>('expenses');
  const [monthly, setMonthly] = useState<{ month: string; total: number }[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setLoading(true);
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;
    Promise.all([
      api.stats.monthly(year),
      api.expenses.list({ from, to }),
      api.incomes.list({ from, to }),
    ])
      .then(([m, ex, inc]) => {
        const byMonth: Record<string, number> = {};
        for (let i = 1; i <= 12; i++) {
          byMonth[`${year}-${String(i).padStart(2, '0')}`] = 0;
        }
        m.forEach((r) => {
          byMonth[r.month] = r.total;
        });
        setMonthly(Object.entries(byMonth).map(([month, total]) => ({ month, total })));
        setExpenses(ex);
        setIncomes(inc);
      })
      .finally(() => setLoading(false));
  }, [year]);

  const monthlyIncomes = useMemo(() => {
    const byMonth: Record<string, number> = {};
    for (let i = 1; i <= 12; i++) {
      byMonth[`${year}-${String(i).padStart(2, '0')}`] = 0;
    }
    incomes.forEach((i) => {
      const ym = i.date.slice(0, 7);
      byMonth[ym] = (byMonth[ym] ?? 0) + i.amount;
    });
    return Object.entries(byMonth).map(([month, total]) => ({ month, total }));
  }, [incomes, year]);

  const chartData = (tab === 'expenses' ? monthly : monthlyIncomes).map((m) => ({
    ...m,
    name: getMonthName(m.month),
  }));

  const yearTotal = chartData.reduce((s, m) => s + m.total, 0);

  const expensesByCategory = useMemo(() => {
    const byCat: Record<number, { name: string; color: string; total: number }> = {};
    expenses.forEach((e) => {
      if (!byCat[e.category_id]) {
        byCat[e.category_id] = { name: e.category_name, color: e.category_color, total: 0 };
      }
      byCat[e.category_id].total += e.amount;
    });
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    return Object.entries(byCat)
      .map(([id, v]) => ({ id: Number(id), ...v, percent: total > 0 ? Math.round((v.total / total) * 100) : 0 }))
      .sort((a, b) => b.total - a.total);
  }, [expenses]);

  const exportCsv = () => {
    if (tab === 'expenses') {
      const headers = ['Дата', 'Категория', 'Сумма', 'Описание'];
      const rows = expenses.map((e) => [e.date, e.category_name, e.amount, e.description || '']);
      const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses_${year}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['Дата', 'Источник', 'Сумма', 'Описание'];
      const rows = incomes.map((i) => [i.date, i.source || '', i.amount, i.description || '']);
      const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `incomes_${year}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 4vw, 1.5rem)' }}>Отчёты</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={tab === 'expenses' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '8px 14px', fontSize: 13 }}
              onClick={() => setTab('expenses')}
            >
              Расходы
            </button>
            <button
              type="button"
              className={tab === 'incomes' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '8px 14px', fontSize: 13 }}
              onClick={() => setTab('incomes')}
            >
              Доходы
            </button>
          </div>
          <label>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Год</span>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="input-light" style={{ minWidth: 100 }}>
              {[year - 2, year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <button onClick={exportCsv} className="btn-secondary" style={{ marginTop: 22 }}>📥 Экспорт CSV</button>
        </div>
      </div>

      <section className="content-card">
        <p style={{ fontSize: 13, color: 'var(--muted-light)', margin: '0 0 4px 0' }}>
          {tab === 'expenses' ? 'Расход' : 'Доход'} за {year} год
        </p>
        <p style={{ fontSize: 24, fontWeight: 700, margin: 0, color: tab === 'incomes' ? 'var(--success)' : undefined }}>
          {formatMoney(yearTotal)}
        </p>
      </section>

      <section className="content-card">
        <h2 style={{ marginTop: 0 }}>{tab === 'expenses' ? 'Расходы' : 'Доходы'} по месяцам</h2>
        {loading ? (
          <p style={{ color: 'var(--muted-light)' }}>Загрузка...</p>
        ) : (
          <div style={{ padding: '8px 0' }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 16, right: 16, left: 16, bottom: 16 }}>
                <XAxis dataKey="name" tick={{ fill: 'var(--muted-light)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--muted-light)', fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatMoney(v)} />
                <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={(tab === 'expenses' ? BAR_COLORS : BAR_COLORS_INCOME)[i % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {tab === 'expenses' && !loading && expensesByCategory.length > 0 && (
        <section className="content-card">
          <h2 style={{ marginTop: 0 }}>Расходы по категориям за {year} год</h2>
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
                {expensesByCategory.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
        </section>
      )}
    </>
  );
}

