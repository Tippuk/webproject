import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const summaryRouter = Router();
summaryRouter.use(authMiddleware);

summaryRouter.get('/', (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { from, to } = req.query;
    let expensesSql = 'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ?';
    let incomesSql = 'SELECT COALESCE(SUM(amount), 0) as total FROM incomes WHERE user_id = ?';
    const expParams: (string | number)[] = [userId];
    const incParams: (string | number)[] = [userId];
    if (from) {
      expensesSql += ' AND date >= ?';
      incomesSql += ' AND date >= ?';
      expParams.push(String(from));
      incParams.push(String(from));
    }
    if (to) {
      expensesSql += ' AND date <= ?';
      incomesSql += ' AND date <= ?';
      expParams.push(String(to));
      incParams.push(String(to));
    }
    const expensesRow = getDb().prepare(expensesSql).get(...expParams) as { total: number };
    const incomesRow = getDb().prepare(incomesSql).get(...incParams) as { total: number };
    const expensesTotal = expensesRow?.total ?? 0;
    const incomesTotal = incomesRow?.total ?? 0;
    res.json({
      expensesTotal,
      incomesTotal,
      balance: incomesTotal - expensesTotal,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
