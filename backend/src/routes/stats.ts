import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const statsRouter = Router();
statsRouter.use(authMiddleware);

statsRouter.get('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { from, to } = req.query;
    const fromStr = from ? String(from) : null;
    const toStr = to ? String(to) : null;

    const joinConditions = ['e.category_id = c.id', 'e.user_id = c.user_id'];
    if (fromStr) joinConditions.push('e.date >= ?');
    if (toStr) joinConditions.push('e.date <= ?');

    const params = [...(fromStr ? [fromStr] : []), ...(toStr ? [toStr] : []), userId];

    const sql = `
      SELECT c.id, c.name, c.color,
        COALESCE(SUM(e.amount), 0) as total
      FROM categories c
      LEFT JOIN expenses e ON ${joinConditions.join(' AND ')}
      WHERE c.user_id = ?
      GROUP BY c.id, c.name, c.color
      ORDER BY total DESC
    `;

    const result = getDb().prepare(sql).all(...params);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

statsRouter.get('/monthly', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const year = req.query.year ? String(req.query.year) : new Date().getFullYear().toString();
    const rows = getDb().prepare(`
      SELECT strftime('%Y-%m', date) as month, SUM(amount) as total
      FROM expenses
      WHERE user_id = ? AND strftime('%Y', date) = ?
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month
    `).all(userId, year) as { month: string; total: number }[];
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
