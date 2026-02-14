import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const expensesRouter = Router();
expensesRouter.use(authMiddleware);

expensesRouter.get('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { category_id, from, to } = req.query;
    let sql = `
      SELECT e.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM expenses e
      JOIN categories c ON e.category_id = c.id AND c.user_id = e.user_id
      WHERE e.user_id = ?
    `;
    const params: (string | number)[] = [userId];

    if (category_id) {
      sql += ' AND e.category_id = ?';
      params.push(Number(category_id));
    }
    if (from) {
      sql += ' AND e.date >= ?';
      params.push(String(from));
    }
    if (to) {
      sql += ' AND e.date <= ?';
      params.push(String(to));
    }

    sql += ' ORDER BY e.date DESC, e.created_at DESC';
    const expenses = getDb().prepare(sql).all(...params);
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

expensesRouter.get('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const expense = getDb().prepare(`
      SELECT e.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM expenses e
      JOIN categories c ON e.category_id = c.id AND c.user_id = e.user_id
      WHERE e.id = ? AND e.user_id = ?
    `).get(req.params.id, userId);

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

expensesRouter.post('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { amount, category_id, description, date } = req.body;
    if (!amount || !category_id || !date) {
      return res.status(400).json({ error: 'amount, category_id and date are required' });
    }

    const result = getDb().prepare(`
      INSERT INTO expenses (user_id, amount, category_id, description, date)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, amount, category_id, description ?? null, date);

    const expense = getDb().prepare(`
      SELECT e.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM expenses e
      JOIN categories c ON e.category_id = c.id AND c.user_id = e.user_id
      WHERE e.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

expensesRouter.put('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { amount, category_id, description, date } = req.body;
    const id = req.params.id;

    getDb().prepare(`
      UPDATE expenses
      SET amount = ?, category_id = ?, description = ?, date = ?
      WHERE id = ? AND user_id = ?
    `).run(
      amount ?? null,
      category_id ?? null,
      description ?? null,
      date ?? null,
      id,
      userId
    );

    const expense = getDb().prepare(`
      SELECT e.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM expenses e
      JOIN categories c ON e.category_id = c.id AND c.user_id = e.user_id
      WHERE e.id = ? AND e.user_id = ?
    `).get(id, userId);

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

expensesRouter.delete('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const result = getDb().prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(req.params.id, userId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
