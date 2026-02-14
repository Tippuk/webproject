export function formatDate(s: string) {
  return new Date(s).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatMoney(n: number) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
  }).format(n);
}

export function getMonthName(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' });
}

const PRESET_NAMES = ['Сегодня', 'Неделя', 'Месяц', 'Квартал', 'Год'] as const;
export type DatePreset = (typeof PRESET_NAMES)[number];

export function getDatePresetRange(preset: DatePreset): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  let from: string;
  switch (preset) {
    case 'Сегодня':
      from = to;
      break;
    case 'Неделя': {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      from = d.toISOString().slice(0, 10);
      break;
    }
    case 'Месяц': {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      from = d.toISOString().slice(0, 10);
      break;
    }
    case 'Квартал': {
      const q = Math.floor(now.getMonth() / 3) + 1;
      const d = new Date(now.getFullYear(), (q - 1) * 3, 1);
      from = d.toISOString().slice(0, 10);
      break;
    }
    case 'Год': {
      from = `${now.getFullYear()}-01-01`;
      break;
    }
    default:
      from = to;
  }
  return { from, to };
}
