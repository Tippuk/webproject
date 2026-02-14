import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const categoriesRouter = Router();
categoriesRouter.use(authMiddleware);

categoriesRouter.get('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const categories = getDb().prepare('SELECT id, name, color, COALESCE(icon, \'\') as icon FROM categories WHERE user_id = ? ORDER BY name').all(userId);
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

categoriesRouter.post('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { name, color, icon } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'name is required' });
    }
    const iconStr = icon != null ? String(icon).slice(0, 8) : '';
    const result = getDb().prepare(
      'INSERT INTO categories (user_id, name, color, icon) VALUES (?, ?, ?, ?)'
    ).run(userId, name.trim(), color || '#6366f1', iconStr);
    const category = getDb().prepare('SELECT id, name, color, COALESCE(icon, \'\') as icon FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

categoriesRouter.put('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { name, color, icon } = req.body;
    const id = req.params.id;
    const iconStr = icon !== undefined ? String(icon).slice(0, 8) : null;
    getDb().prepare('UPDATE categories SET name = COALESCE(?, name), color = COALESCE(?, color), icon = COALESCE(?, icon) WHERE id = ? AND user_id = ?')
      .run(name?.trim() || null, color || null, iconStr, id, userId);
    const category = getDb().prepare('SELECT id, name, color, COALESCE(icon, \'\') as icon FROM categories WHERE id = ? AND user_id = ?').get(id, userId);
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

categoriesRouter.delete('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const id = req.params.id;
    const used = getDb().prepare('SELECT 1 FROM expenses WHERE category_id = ? AND user_id = ? LIMIT 1').get(id, userId);
    if (used) {
      return res.status(400).json({ error: 'Нельзя удалить категорию, в которой есть расходы' });
    }
    const result = getDb().prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Category not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
