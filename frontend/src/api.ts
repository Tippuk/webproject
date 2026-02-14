const API_BASE = '/api';
const TOKEN_KEY = 'expense_tracker_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options?.headers,
  };
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    const msg = err.error || res.statusText;
    if (res.status === 401) {
      setStoredToken(null);
      window.dispatchEvent(new Event('auth:logout'));
      const from = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?from=${from}`);
    } else {
      window.dispatchEvent(new CustomEvent('api:error', { detail: msg }));
    }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface Expense {
  id: number;
  amount: number;
  category_id: number;
  category_name: string;
  category_color: string;
  category_icon?: string;
  description: string | null;
  date: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  icon?: string;
}

export interface StatItem {
  id: number;
  name: string;
  color: string;
  total: number;
}

export interface Income {
  id: number;
  amount: number;
  source: string | null;
  description: string | null;
  date: string;
  created_at: string;
}

export interface Summary {
  expensesTotal: number;
  incomesTotal: number;
  balance: number;
}

export const api = {
  auth: {
    login: (login: string, password: string) =>
      request<{ token: string; user: { id: number; login: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      }),
    register: (login: string, password: string) =>
      request<{ token: string; user: { id: number; login: string } }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      }),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<void>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
  },
  expenses: {
    list: (params?: { category_id?: number; from?: string; to?: string }) => {
      const sp = new URLSearchParams();
      if (params?.category_id) sp.set('category_id', String(params.category_id));
      if (params?.from) sp.set('from', params.from);
      if (params?.to) sp.set('to', params.to);
      const q = sp.toString();
      return request<Expense[]>(`/expenses${q ? '?' + q : ''}`);
    },
    get: (id: number) => request<Expense>(`/expenses/${id}`),
    create: (data: { amount: number; category_id: number; description?: string; date: string }) =>
      request<Expense>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<{ amount: number; category_id: number; description: string; date: string }>) =>
      request<Expense>(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request<void>(`/expenses/${id}`, { method: 'DELETE' }),
  },
  categories: {
    list: () => request<Category[]>('/categories'),
    create: (data: { name: string; color?: string; icon?: string }) =>
      request<Category>('/categories', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: { name?: string; color?: string; icon?: string }) =>
      request<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request<void>(`/categories/${id}`, { method: 'DELETE' }),
  },
  stats: {
    get: (params?: { from?: string; to?: string }) => {
      const sp = new URLSearchParams();
      if (params?.from) sp.set('from', params.from);
      if (params?.to) sp.set('to', params.to);
      const q = sp.toString();
      return request<StatItem[]>(`/stats${q ? '?' + q : ''}`);
    },
    monthly: (year?: number) => {
      const y = year ?? new Date().getFullYear();
      return request<{ month: string; total: number }[]>(`/stats/monthly?year=${y}`);
    },
  },
  incomes: {
    list: (params?: { from?: string; to?: string }) => {
      const sp = new URLSearchParams();
      if (params?.from) sp.set('from', params.from);
      if (params?.to) sp.set('to', params.to);
      const q = sp.toString();
      return request<Income[]>(`/incomes${q ? '?' + q : ''}`);
    },
    get: (id: number) => request<Income>(`/incomes/${id}`),
    create: (data: { amount: number; source?: string; description?: string; date: string }) =>
      request<Income>('/incomes', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<{ amount: number; source: string; description: string; date: string }>) =>
      request<Income>(`/incomes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request<void>(`/incomes/${id}`, { method: 'DELETE' }),
  },
  summary: {
    get: (params?: { from?: string; to?: string }) => {
      const sp = new URLSearchParams();
      if (params?.from) sp.set('from', params.from);
      if (params?.to) sp.set('to', params.to);
      const q = sp.toString();
      return request<Summary>(`/summary${q ? '?' + q : ''}`);
    },
  },
};
