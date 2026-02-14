import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db/database.js';
import { authRouter } from './routes/auth.js';
import { expensesRouter } from './routes/expenses.js';
import { categoriesRouter } from './routes/categories.js';
import { statsRouter } from './routes/stats.js';
import { incomesRouter } from './routes/incomes.js';
import { summaryRouter } from './routes/summary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT ?? 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(cors({ origin: isProduction ? false : '*' }));
app.use(express.json());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Слишком много попыток входа. Попробуйте через 15 минут.' },
});

// API routes (auth public with rate limit, rest require token)
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/stats', statsRouter);
app.use('/api/incomes', incomesRouter);
app.use('/api/summary', summaryRouter);

// Production: serve frontend static files
if (isProduction) {
  const staticPath = path.join(__dirname, '../public');
  app.use(express.static(staticPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(staticPath, 'index.html'));
  });
}

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}).catch((err) => {
  console.error('Failed to init database:', err);
  process.exit(1);
});
