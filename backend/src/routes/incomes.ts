import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const incomesRouter = Router();
incomesRouter.use(authMiddleware);

incomesRouter.get('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { from, to } = req.query;
    let sql = 'SELECT * FROM incomes WHERE user_id = ?';
    const params: (string | number)[] = [userId];
    if (from) {
      sql += ' AND date >= ?';
      params.push(String(from));
    }
    if (to) {
      sql += ' AND date <= ?';
      params.push(String(to));
    }
    sql += ' ORDER BY date DESC, created_at DESC';
    const incomes = getDb().prepare(sql).all(...params);
    res.json(incomes);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

incomesRouter.get('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const income = getDb().prepare('SELECT * FROM incomes WHERE id = ? AND user_id = ?').get(req.params.id, userId);
    if (!income) return res.status(404).json({ error: 'Income not found' });
    res.json(income);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

incomesRouter.post('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { amount, source, description, date } = req.body;
    if (!amount || !date) {
      return res.status(400).json({ error: 'amount and date are required' });
    }
    const result = getDb()
      .prepare('INSERT INTO incomes (user_id, amount, source, description, date) VALUES (?, ?, ?, ?, ?)')
      .run(userId, amount, source ?? null, description ?? null, date);
    const income = getDb().prepare('SELECT * FROM incomes WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(income);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

incomesRouter.put('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { amount, source, description, date } = req.body;
    const id = req.params.id;
    getDb()
      .prepare('UPDATE incomes SET amount = ?, source = ?, description = ?, date = ? WHERE id = ? AND user_id = ?')
      .run(amount ?? null, source ?? null, description ?? null, date ?? null, id, userId);
    const income = getDb().prepare('SELECT * FROM incomes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!income) return res.status(404).json({ error: 'Income not found' });
    res.json(income);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

incomesRouter.delete('/:id', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const result = getDb().prepare('DELETE FROM incomes WHERE id = ? AND user_id = ?').run(req.params.id, userId);
    if (result.changes === 0) return res.status(404).json({ error: 'Income not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
