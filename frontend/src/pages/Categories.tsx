import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api, Category } from '../api';
import { ConfirmModal } from '../components/ConfirmModal';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6', '#ec4899', '#6366f1'];

export function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', color: '#6366f1', icon: '' });
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    api.categories
      .list()
      .then(setCategories)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setForm({ name: '', color: COLORS[Math.floor(Math.random() * COLORS.length)], icon: '' });
    setEditing(null);
    setModal('add');
  };

  const openEdit = (c: Category) => {
    setForm({ name: c.name, color: c.color, icon: c.icon ?? '' });
    setEditing(c);
    setModal('edit');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Введите название категории');
      return;
    }
    try {
      if (editing) {
        await api.categories.update(editing.id, { name: form.name.trim(), color: form.color, icon: form.icon || undefined });
      } else {
        await api.categories.create({ name: form.name.trim(), color: form.color, icon: form.icon || undefined });
      }
      toast.success(editing ? 'Категория сохранена' : 'Категория добавлена');
      setModal(null);
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  const remove = async (id: number) => {
    try {
      await api.categories.delete(id);
      toast.success('Категория удалена');
      load();
    } catch {
      /* error shown via api:error toast */
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 4vw, 1.5rem)' }}>Категории</h1>
        <button onClick={openAdd} className="btn-primary">+ Добавить категорию</button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted-light)' }}>Загрузка...</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {categories.map((c) => (
            <li key={c.id} className="list-item">
              {c.icon ? <span style={{ fontSize: 18, lineHeight: 1 }}>{c.icon}</span> : <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: c.color, flexShrink: 0 }} />}
              <span style={{ fontWeight: 500 }}>{c.name}</span>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => openEdit(c)} style={iconBtn} title="Редактировать" aria-label="Редактировать категорию">✏️</button>
                <button type="button" onClick={() => setDeleteTarget(c.id)} style={iconBtn} title="Удалить" aria-label="Удалить категорию">🗑️</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        title="Удалить категорию?"
        message="Расходы в этой категории не удалятся, но останутся без категории. Удалить?"
        confirmLabel="Удалить"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget !== null && remove(deleteTarget)}
      />

      {modal && (
        <div style={overlay} onClick={() => setModal(null)}>
          <div className="content-card" style={{ minWidth: 320, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>{editing ? 'Редактировать категорию' : 'Новая категория'}</h2>
            <form onSubmit={submit}>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Иконка (эмодзи)</span>
                <input type="text" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="input-light" placeholder="Например 🍕 или оставьте пустым" maxLength={4} />
              </label>
              <label style={{ display: 'block', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Название</span>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-light" />
              </label>
              <label style={{ display: 'block', marginBottom: 16 }}>
                <span style={{ fontSize: 13, color: 'var(--muted-light)' }}>Цвет</span>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        backgroundColor: color,
                        border: form.color === color ? '3px solid var(--text-dark)' : 'none',
                        cursor: 'pointer',
                      }}
                      onClick={() => setForm({ ...form, color })}
                    />
                  ))}
                </div>
                <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ marginTop: 8, width: '100%', height: 40, cursor: 'pointer' }} />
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
