import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api, Expense, Category } from '../api';
import { formatDate, formatMoney, getDatePresetRange, type DatePreset } from '../utils';
import { ConfirmModal } from '../components/ConfirmModal';

const PRESETS: DatePreset[] = ['Сегодня', 'Неделя', 'Месяц', 'Квартал', 'Год'];

export function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState({ amount: '', category_id: 1, description: '', date: '' });
  const [deleteTarget, setDeleteTarget] = useState<{ id: number } | null>(null);

  const params = {
    from: from || undefined,
    to: to || undefined,
    category_id: categoryFilter || undefined,
  };

  const load = () => {
    setLoading(true);
    Promise.all([api.expenses.list(params), api.categories.list()])
      .then(([ex, cat]) => {
        setExpenses(ex);
        setCategories(cat);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [from, to, categoryFilter]);

  const setPreset = (preset: DatePreset) => {
    const { from: f, to: t } = getDatePresetRange(preset);
    setFrom(f);
    setTo(t);
  };

  const filtered = search.trim()
    ? expenses.filter(
        (e) =>
          e.category_name.toLowerCase().includes(search.toLowerCase()) ||
          (e.description?.toLowerCase().includes(search.toLowerCase()) ?? false)
      )
    : expenses;

  const openAdd = () => {
    setForm({
      amount: '',
      category_id: categories[0]?.id ?? 1,
      description: '',
      date: new Date().toISOString().slice(0, 10),
    });
    setEditing(null);
    setModal('add');
  };

  const openEdit = (e: Expense) => {
    setForm({
      amount: String(e.amount),
      category_id: e.category_id,
      description: e.description || '',
      date: e.date.slice(0, 10),
    });
    setEditing(e);
    setModal('edit');
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0 || !form.date) {
      toast.error('Укажите сумму больше нуля и дату');
      return;
    }
    try {
      if (editing) {
        await api.expenses.update(editing.id, {
          amount,
          category_id: form.category_id,
          description: form.description || undefined,
          date: form.date,
        });
        toast.success('Расход сохранён');
      } else {
        await api.expenses.create({
          amount,
          category_id: form.category_id,
          description: form.description || undefined,
          date: form.date,
        });
        toast.success('Расход добавлен');
      }
      setModal(null);
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  const remove = async (id: number) => {
    try {
      await api.expenses.delete(id);
      toast.success('Расход удалён');
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 4vw, 1.5rem)' }}>Расходы</h1>
        <button onClick={openAdd} className="btn-primary">+ Добавить расход</button>
      </div>

      <section className="content-card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {PRESETS.map((p) => (
            <button key={p} onClick={() => setPreset(p)} className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13 }}>
              {p}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <label style={{ flex: '1 1 120px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>С</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-light" />
          </label>
          <label style={{ flex: '1 1 120px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>По</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-light" />
          </label>
          <label style={{ flex: '1 1 140px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Категория</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value ? Number(e.target.value) : '')}
              className="input-light"
            >
              <option value="">Все</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ${c.name}` : c.name}</option>
              ))}
            </select>
          </label>
          <label style={{ flex: '1 1 160px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Поиск</span>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="По описанию или категории" className="input-light" />
          </label>
        </div>
      </section>

      {loading ? (
        <p style={{ color: 'var(--muted-light)' }}>Загрузка...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: 'var(--muted-light)', fontStyle: 'italic' }}>Нет расходов</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {filtered.map((ex) => (
            <li key={ex.id} className="list-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, color: '#fff', backgroundColor: ex.category_color }}>
                  {ex.category_icon && <span style={{ marginRight: 4 }}>{ex.category_icon}</span>}
                  {ex.category_name}
                </span>
                <span style={{ color: 'var(--muted-light)', fontSize: 13 }}>{formatDate(ex.date)}</span>
                {ex.description && <span style={{ fontSize: 14 }}>{ex.description}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600 }}>{formatMoney(ex.amount)}</span>
                <button type="button" onClick={() => openEdit(ex)} style={iconBtn} title="Редактировать" aria-label="Редактировать расход">✏️</button>
                <button type="button" onClick={() => setDeleteTarget({ id: ex.id })} style={iconBtn} title="Удалить" aria-label="Удалить расход">🗑️</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        title="Удалить расход?"
        message="Запись будет удалена без возможности восстановления."
        confirmLabel="Удалить"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && remove(deleteTarget.id)}
      />

      {modal && (
        <div style={overlay} onClick={() => setModal(null)}>
          <div className="content-card" style={{ minWidth: 320, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>{editing ? 'Редактировать' : 'Новый расход'}</h2>
            <form onSubmit={submit}>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Сумма</span>
                <input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input-light" />
              </label>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Категория</span>
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })} className="input-light">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ${c.name}` : c.name}</option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Дата</span>
                <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input-light" />
              </label>
              <label style={{ display: 'block', marginBottom: 16 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Описание</span>
                <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-light" placeholder="Необязательно" />
              </label>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setModal(null)} className="btn-secondary">Отмена</button>
                <button type="submit" className="btn-primary">{editing ? 'Сохранить' : 'Добавить'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

const iconBtn: React.CSSProperties = { background: 'none', border: 'none', padding: 4, cursor: 'pointer', fontSize: 16 };
const overlay: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 100,
  padding: 16,
};
