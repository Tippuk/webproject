import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatMoney } from '../utils';

type CapType = 'monthly' | 'yearly' | 'none';

function DepositCalc() {
  const [sum, setSum] = useState(100000);
  const [months, setMonths] = useState(12);
  const [rate, setRate] = useState(16);
  const [cap, setCap] = useState<CapType>('monthly');

  let total = sum;
  if (cap === 'monthly') {
    total = sum * Math.pow(1 + rate / 100 / 12, months);
  } else if (cap === 'yearly') {
    total = sum * Math.pow(1 + rate / 100, months / 12);
  } else {
    total = sum * (1 + (rate / 100) * (months / 12));
  }
  const profit = total - sum;

  return (
    <section style={blockStyle}>
      <h2 style={blockTitle}>💰 Вклад</h2>
      <div style={formRow}>
        <label style={labelStyle}>
          Сумма (₽)
          <input type="number" min={0} value={sum} onChange={(e) => setSum(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Срок (мес.)
          <input type="number" min={1} value={months} onChange={(e) => setMonths(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Ставка (% годовых)
          <input type="number" step={0.1} min={0} value={rate} onChange={(e) => setRate(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Капитализация
          <select value={cap} onChange={(e) => setCap(e.target.value as CapType)} style={inputStyle}>
            <option value="monthly">Ежемесячная</option>
            <option value="yearly">Ежегодная</option>
            <option value="none">Без капитализации</option>
          </select>
        </label>
      </div>
      <div style={resultStyle}>
        <p><strong>Итого к получению:</strong> {formatMoney(total)}</p>
        <p style={{ color: 'var(--success)' }}><strong>Доход:</strong> {formatMoney(profit)}</p>
      </div>
    </section>
  );
}

function LoanCalc() {
  const [sum, setSum] = useState(500000);
  const [months, setMonths] = useState(24);
  const [rate, setRate] = useState(18);

  const r = rate / 100 / 12;
  const monthly = r > 0 ? sum * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1) : sum / months;
  const totalPaid = monthly * months;
  const overpay = totalPaid - sum;

  return (
    <section style={blockStyle}>
      <h2 style={blockTitle}>📋 Кредит</h2>
      <div style={formRow}>
        <label style={labelStyle}>
          Сумма кредита (₽)
          <input type="number" min={0} value={sum} onChange={(e) => setSum(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Срок (мес.)
          <input type="number" min={1} value={months} onChange={(e) => setMonths(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Ставка (% годовых)
          <input type="number" step={0.1} min={0} value={rate} onChange={(e) => setRate(Number(e.target.value))} style={inputStyle} />
        </label>
      </div>
      <div style={resultStyle}>
        <p><strong>Ежемесячный платёж:</strong> {formatMoney(monthly)}</p>
        <p><strong>Общая сумма выплат:</strong> {formatMoney(totalPaid)}</p>
        <p style={{ color: 'var(--danger)' }}><strong>Переплата:</strong> {formatMoney(overpay)}</p>
      </div>
    </section>
  );
}

function MortgageCalc() {
  const [totalPrice, setTotalPrice] = useState(5000000);
  const [downPercent, setDownPercent] = useState(20);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(20);

  const down = (totalPrice * downPercent) / 100;
  const loanSum = totalPrice - down;
  const months = years * 12;
  const r = rate / 100 / 12;
  const monthly = r > 0 ? loanSum * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1) : loanSum / months;
  const totalPaid = monthly * months;
  const overpay = totalPaid - loanSum;

  return (
    <section style={blockStyle}>
      <h2 style={blockTitle}>🏠 Ипотека</h2>
      <div style={formRow}>
        <label style={labelStyle}>
          Стоимость недвижимости (₽)
          <input type="number" min={0} value={totalPrice} onChange={(e) => setTotalPrice(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Первоначальный взнос (%)
          <input type="number" min={0} max={100} value={downPercent} onChange={(e) => setDownPercent(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Срок (лет)
          <input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Ставка (% годовых)
          <input type="number" step={0.1} min={0} value={rate} onChange={(e) => setRate(Number(e.target.value))} style={inputStyle} />
        </label>
      </div>
      <div style={resultStyle}>
        <p><strong>Сумма кредита:</strong> {formatMoney(loanSum)} (взнос {formatMoney(down)})</p>
        <p><strong>Ежемесячный платёж:</strong> {formatMoney(monthly)}</p>
        <p><strong>Общая сумма выплат:</strong> {formatMoney(totalPaid)}</p>
        <p style={{ color: 'var(--danger)' }}><strong>Переплата:</strong> {formatMoney(overpay)}</p>
      </div>
    </section>
  );
}

function InflationCalc() {
  const [sum, setSum] = useState(100000);
  const [years, setYears] = useState(5);
  const [yieldPct, setYieldPct] = useState(12);
  const [inflationPct, setInflationPct] = useState(7);

  const nominal = sum * Math.pow(1 + yieldPct / 100, years);
  const realValue = sum * Math.pow((1 + yieldPct / 100) / (1 + inflationPct / 100), years);
  const realYieldPct = years > 0 ? (Math.pow(realValue / sum, 1 / years) - 1) * 100 : 0;

  return (
    <section style={blockStyle}>
      <h2 style={blockTitle}>📈 Инфляция и реальная доходность</h2>
      <div style={formRow}>
        <label style={labelStyle}>
          Начальная сумма (₽)
          <input type="number" min={0} value={sum} onChange={(e) => setSum(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Срок (лет)
          <input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Доходность (% годовых)
          <input type="number" step={0.1} value={yieldPct} onChange={(e) => setYieldPct(Number(e.target.value))} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Инфляция (% в год)
          <input type="number" step={0.1} value={inflationPct} onChange={(e) => setInflationPct(Number(e.target.value))} style={inputStyle} />
        </label>
      </div>
      <div style={resultStyle}>
        <p><strong>Номинальная сумма через {years} лет:</strong> {formatMoney(nominal)}</p>
        <p><strong>Реальная стоимость (в сегодняшних деньгах):</strong> {formatMoney(realValue)}</p>
        <p style={{ color: 'var(--accent)' }}><strong>Реальная доходность:</strong> {realYieldPct.toFixed(2)}% годовых</p>
      </div>
    </section>
  );
}

const blockStyle: React.CSSProperties = {
  background: 'var(--surface-light)',
  border: '1px solid var(--border-light)',
  borderRadius: 'var(--radius)',
  padding: 24,
  marginBottom: 24,
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
};
const blockTitle: React.CSSProperties = { marginTop: 0, marginBottom: 20, fontSize: 20 };
const formRow: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 20 };
const labelStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4 };
const inputStyle: React.CSSProperties = {
  padding: '10px 14px',
  background: 'var(--surface-light)',
  border: '1px solid var(--border-light)',
  borderRadius: 'var(--radius-sm)',
  color: 'var(--text-dark)',
  fontSize: 14,
  minWidth: 120,
};
const resultStyle: React.CSSProperties = {
  paddingTop: 16,
  borderTop: '1px solid var(--border-light)',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const CALC_ITEMS = [
  { id: 'deposit' as const, label: 'Вкладов' },
  { id: 'loan' as const, label: 'Кредитный' },
  { id: 'mortgage' as const, label: 'Ипотечный' },
  { id: 'inflation' as const, label: 'Инфляции и доходности' },
];

const CALC_IDS = CALC_ITEMS.map((c) => c.id);
type CalcId = (typeof CALC_ITEMS)[number]['id'];

export function Calculators() {
  const [searchParams, setSearchParams] = useSearchParams();
  const calcFromUrl = searchParams.get('calc');
  const [open, setOpen] = useState(false);
  const selected: CalcId | null =
    calcFromUrl && (CALC_IDS as readonly string[]).includes(calcFromUrl) ? (calcFromUrl as CalcId) : null;

  const handleSelect = (id: CalcId) => {
    setSearchParams({ calc: id });
    setOpen(false);
  };

  return (
    <>
      <div style={dropdownWrap}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={headerBtn}
          aria-expanded={open}
        >
          <span>
            {selected ? CALC_ITEMS.find((c) => c.id === selected)?.label ?? 'Калькуляторы' : 'Калькуляторы'}
          </span>
          <span style={{ ...chevronStyle, transform: open ? 'rotate(180deg)' : 'none' }}>▼</span>
        </button>
        {open && (
          <div style={listBox}>
            {CALC_ITEMS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                style={{ ...listItem, borderBottom: i === CALC_ITEMS.length - 1 ? 'none' : listItem.borderBottom }}
                onClick={() => handleSelect(item.id as CalcId)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div style={contentWrap}>
          {selected === 'deposit' && <DepositCalc />}
          {selected === 'loan' && <LoanCalc />}
          {selected === 'mortgage' && <MortgageCalc />}
          {selected === 'inflation' && <InflationCalc />}
        </div>
      )}
    </>
  );
}

const dropdownWrap: React.CSSProperties = {
  marginBottom: 24,
  maxWidth: 400,
};
const headerBtn: React.CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '14px 18px',
  background: 'var(--bg)',
  border: '2px solid #d4a853',
  borderRadius: '12px 12px 0 0',
  color: 'var(--text)',
  fontSize: 16,
  fontWeight: 700,
  cursor: 'pointer',
  textAlign: 'left',
};
const chevronStyle: React.CSSProperties = {
  fontSize: 12,
  opacity: 0.9,
  transition: 'transform 0.2s',
};
const listBox: React.CSSProperties = {
  background: '#fff',
  color: '#1a1a1a',
  border: '2px solid #d4a853',
  borderTop: 'none',
  borderRadius: '0 0 12px 12px',
  overflow: 'hidden',
  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
};
const listItem: React.CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '12px 18px',
  background: 'none',
  border: 'none',
  borderBottom: '1px solid #eee',
  color: '#1a1a1a',
  fontSize: 15,
  textAlign: 'left',
  cursor: 'pointer',
};
const contentWrap: React.CSSProperties = {
  marginTop: 8,
};
