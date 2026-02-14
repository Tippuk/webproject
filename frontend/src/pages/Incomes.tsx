import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api, Income } from '../api';
import { formatDate, formatMoney, getDatePresetRange, type DatePreset } from '../utils';
import { ConfirmModal } from '../components/ConfirmModal';

const PRESETS: DatePreset[] = ['Сегодня', 'Неделя', 'Месяц', 'Квартал', 'Год'];
const SOURCES = ['Зарплата', 'Фриланс', 'Дивиденды', 'Подработка', 'Прочее'];

export function Incomes() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<Income | null>(null);
  const [form, setForm] = useState({ amount: '', source: 'Зарплата', description: '', date: '' });
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const params = { from: from || undefined, to: to || undefined };

  const load = () => {
    setLoading(true);
    api.incomes
      .list(params)
      .then(setIncomes)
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

  const filtered = search.trim()
    ? incomes.filter(
        (i) =>
          (i.source?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
          (i.description?.toLowerCase().includes(search.toLowerCase()) ?? false)
      )
    : incomes;

  const openAdd = () => {
    setForm({
      amount: '',
      source: 'Зарплата',
      description: '',
      date: new Date().toISOString().slice(0, 10),
    });
    setEditing(null);
    setModal('add');
  };

  const openEdit = (i: Income) => {
    setForm({
      amount: String(i.amount),
      source: i.source || 'Зарплата',
      description: i.description || '',
      date: i.date.slice(0, 10),
    });
    setEditing(i);
    setModal('edit');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0 || !form.date) {
      toast.error('Укажите сумму больше нуля и дату');
      return;
    }
    try {
      if (editing) {
        await api.incomes.update(editing.id, {
          amount,
          source: form.source || undefined,
          description: form.description || undefined,
          date: form.date,
        });
        toast.success('Доход сохранён');
      } else {
        await api.incomes.create({
          amount,
          source: form.source || undefined,
          description: form.description || undefined,
          date: form.date,
        });
        toast.success('Доход добавлен');
      }
      setModal(null);
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  const remove = async (id: number) => {
    try {
      await api.incomes.delete(id);
      toast.success('Доход удалён');
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 4vw, 1.5rem)' }}>Доходы</h1>
        <button onClick={openAdd} className="btn-primary">+ Добавить доход</button>
      </div>

      <section className="content-card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {PRESETS.map((p) => (
            <button key={p} onClick={() => setPreset(p)} className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13 }}>{p}</button>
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
          <label style={{ flex: '1 1 160px' }}>
            <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Поиск</span>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="По источнику или описанию" className="input-light" />
          </label>
        </div>
      </section>

      {loading ? (
        <p style={{ color: 'var(--muted-light)' }}>Загрузка...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: 'var(--muted-light)', fontStyle: 'italic' }}>Нет доходов</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {filtered.map((i) => (
            <li key={i.id} className="list-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, background: 'var(--accent)', color: '#fff' }}>{i.source || '—'}</span>
                <span style={{ color: 'var(--muted-light)', fontSize: 13 }}>{formatDate(i.date)}</span>
                {i.description && <span style={{ fontSize: 14 }}>{i.description}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatMoney(i.amount)}</span>
                <button type="button" onClick={() => openEdit(i)} style={iconBtn} title="Редактировать" aria-label="Редактировать доход">✏️</button>
                <button type="button" onClick={() => setDeleteTarget(i.id)} style={iconBtn} title="Удалить" aria-label="Удалить доход">🗑️</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        title="Удалить доход?"
        message="Запись будет удалена без возможности восстановления."
        confirmLabel="Удалить"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget !== null && remove(deleteTarget)}
      />

      {modal && (
        <div style={overlay} onClick={() => setModal(null)}>
          <div className="content-card" style={{ minWidth: 320, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>{editing ? 'Редактировать доход' : 'Новый доход'}</h2>
            <form onSubmit={submit}>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Сумма</span>
                <input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input-light" />
              </label>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Источник</span>
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input-light">
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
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
