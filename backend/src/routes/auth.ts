import { Router } from 'express';
import { getDb } from '../db/database.js';
import { createDefaultCategoriesForUser } from '../db/database.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { authMiddleware, signToken } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login?.trim() || !password) {
      return res.status(400).json({ error: 'Логин и пароль обязательны' });
    }
    const loginStr = String(login).trim().toLowerCase();
    if (loginStr.length < 3) {
      return res.status(400).json({ error: 'Логин не менее 3 символов' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Пароль не менее 6 символов' });
    }
    const existing = getDb().prepare('SELECT id FROM users WHERE login = ?').get(loginStr);
    if (existing) {
      return res.status(400).json({ error: 'Такой логин уже занят' });
    }
    const hash = hashPassword(String(password));
    const result = getDb().prepare('INSERT INTO users (login, password_hash) VALUES (?, ?)').run(loginStr, hash);
    const userId = result.lastInsertRowid as number;
    createDefaultCategoriesForUser(userId);
    const token = signToken({ userId, login: loginStr });
    res.status(201).json({ token, user: { id: userId, login: loginStr } });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

authRouter.post('/login', (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login?.trim() || !password) {
      return res.status(400).json({ error: 'Логин и пароль обязательны' });
    }
    const loginStr = String(login).trim().toLowerCase();
    const user = getDb().prepare('SELECT id, login, password_hash FROM users WHERE login = ?').get(loginStr) as
      | { id: number; login: string; password_hash: string }
      | undefined;
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    const token = signToken({ userId: user.id, login: user.login });
    res.json({ token, user: { id: user.id, login: user.login } });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

authRouter.post('/change-password', authMiddleware, (req, res) => {
  try {
    const userId = (req as unknown as { userId: number }).userId;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Текущий и новый пароль обязательны' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Новый пароль не менее 6 символов' });
    }
    const user = getDb().prepare('SELECT id, password_hash FROM users WHERE id = ?').get(userId) as
      | { id: number; password_hash: string }
      | undefined;
    if (!user || !verifyPassword(String(currentPassword), user.password_hash)) {
      return res.status(401).json({ error: 'Неверный текущий пароль' });
    }
    const hash = hashPassword(String(newPassword));
    getDb().prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
