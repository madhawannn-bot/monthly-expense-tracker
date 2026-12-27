import { useState, useEffect, useCallback, useMemo } from 'react';
import { Wallet, Plus, LogOut, TrendingUp, TrendingDown, PiggyBank, ChevronLeft, ChevronRight, CreditCard, Trash2, Home, History, BarChart3, User as UserIcon, Loader2, Pencil, X, Search, Download, Sun, Moon, Banknote, Landmark, Milk, ShoppingBasket, Utensils, ShoppingCart, Car, Zap, PenTool, Coffee, Package, Tag, Calendar } from 'lucide-react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import api from './api/client';

const EXPENSE_CATEGORIES = [
  'Schemes',
  'Chit Fund',
  'Milk',
  'Weekly Market',
  'Non-Veg',
  'Dmart',
  'Cabs',
  'Rent',
  'EBills',
  'Stationary',
  'Canteen',
  'Ecommerce',
  'Others',
];


const CATEGORY_ICON_MAP = {
  Schemes: { icon: PiggyBank, bg: 'bg-teal-100 dark:bg-teal-900/40', text: 'text-teal-700 dark:text-teal-400' },
  'Chit Fund': { icon: Landmark, bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-700 dark:text-indigo-400' },
  Milk: { icon: Milk, bg: 'bg-sky-100 dark:bg-sky-900/40', text: 'text-sky-700 dark:text-sky-400' },
  'Weekly Market': { icon: ShoppingBasket, bg: 'bg-lime-100 dark:bg-lime-900/40', text: 'text-lime-700 dark:text-lime-400' },
  'Non-Veg': { emoji: '🍗', bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-700 dark:text-orange-400' },
  Dmart: { icon: ShoppingCart, bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-700 dark:text-blue-400' },
  Cabs: { icon: Car, bg: 'bg-yellow-100 dark:bg-yellow-900/40', text: 'text-yellow-700 dark:text-yellow-400' },
  Rent: { icon: Home, bg: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-700 dark:text-rose-400' },
  EBills: { icon: Zap, bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-700 dark:text-amber-400' },
  Stationary: { icon: PenTool, bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-700 dark:text-purple-400' },
  Canteen: { emoji: '🛒', bg: 'bg-stone-200 dark:bg-stone-800', text: 'text-stone-700 dark:text-stone-300' },
  Ecommerce: { icon: Package, bg: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-700 dark:text-cyan-400' },
  Others: { icon: Tag, bg: 'bg-zinc-200 dark:bg-zinc-800', text: 'text-zinc-700 dark:text-zinc-300' },
};

function CategoryIconBadge({ tx }) {
  if (tx.type === 'withdrawal') {
    return (
      <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0" title="ATM Cash Withdrawal">
        <Banknote className="h-5 w-5" />
      </div>
    );
  }
  if (tx.type === 'income') {
    return (
      <div className="h-9 w-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0" title={tx.category}>
        <TrendingUp className="h-5 w-5" />
      </div>
    );
  }
  const entry = CATEGORY_ICON_MAP[tx.category] || {
    icon: Tag,
    bg: 'bg-red-100 dark:bg-red-900/30',
    text: 'text-red-600 dark:text-red-400',
  };
  if (entry.emoji) {
    return (
      <div className={`h-9 w-9 rounded-xl ${entry.bg} ${entry.text} flex items-center justify-center shrink-0 text-lg leading-none`} title={tx.category}>
        <span role="img" aria-label={tx.category}>{entry.emoji}</span>
      </div>
    );
  }
  const Icon = entry.icon;
  return (
    <div className={`h-9 w-9 rounded-xl ${entry.bg} ${entry.text} flex items-center justify-center shrink-0`} title={tx.category}>
      <Icon className="h-5 w-5" />
    </div>
  );
}

const INCOME_CATEGORIES = [
  'Salary', 'Freelancing', 'Business', 'Investments', 'Gifts', 'Other income'
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const CARD_THEMES = {
  forest: 'bg-emerald-900 text-white',
  slate: 'bg-zinc-800 text-white',
  navy: 'bg-slate-900 text-white',
  amber: 'bg-amber-900 text-white',
};

const CHART_COLORS = [
  '#065f46', '#047857', '#059669', '#10b981',
  '#34d399', '#6ee7b7', '#0f766e', '#0d9488',
  '#d97706', '#b45309', '#4b5563', '#6b7280', '#2563eb'
];

const formatINR = (val) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
};


function ExpenseCalendarModal({ isOpen, onClose, transactions, currentYear, currentMonth, onChangeMonth, formatINR }) {
  const [selectedDate, setSelectedDate] = useState(null);

  if (!isOpen) return null;

  const year = currentYear;
  const month = currentMonth; // 1-12
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startWeekday = firstDay.getDay();

  const monthLabel = firstDay.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const dailyTotals = {};
  const dailyTxs = {};
  transactions.forEach((tx) => {
    if (tx.type !== 'expense') return;
    const d = (tx.transaction_date || '').slice(0, 10);
    if (!d) return;
    const amt = Number(tx.amount) || 0;
    dailyTotals[d] = (dailyTotals[d] || 0) + amt;
    if (!dailyTxs[d]) dailyTxs[d] = [];
    dailyTxs[d].push(tx);
  });

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthAmounts = Object.entries(dailyTotals)
    .filter(([dateStr, val]) => dateStr.startsWith(monthPrefix) && val > 0)
    .map(([, val]) => val);
  const maxDaily = monthAmounts.length > 0 ? Math.max(...monthAmounts) : 0;

  const getHeatClass = (amount) => {
    if (!amount || amount <= 0) {
      return 'bg-stone-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-stone-200 dark:border-zinc-800';
    }
    const ratio = maxDaily > 0 ? amount / maxDaily : 0;
    if (ratio <= 0.25) {
      return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800';
    }
    if (ratio <= 0.5) {
      return 'bg-emerald-300 dark:bg-emerald-700/70 text-emerald-950 dark:text-white border-emerald-400 dark:border-emerald-600';
    }
    if (ratio <= 0.75) {
      return 'bg-orange-200 dark:bg-orange-600/70 text-orange-950 dark:text-white border-orange-300 dark:border-orange-500';
    }
    return 'bg-red-200 dark:bg-red-600/80 text-red-950 dark:text-white border-red-300 dark:border-red-500';
  };

  const handlePrev = () => {
    setSelectedDate(null);
    if (month === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month - 1);
  };

  const handleNext = () => {
    setSelectedDate(null);
    if (month === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month + 1);
  };

  const cells = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(<div key={`empty-${i}`} className="h-11 sm:h-12" />);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const total = dailyTotals[dateStr] || 0;
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === selectedDate;
    cells.push(
      <button
        key={dateStr}
        type="button"
        onClick={() => setSelectedDate(dateStr)}
        className={`h-11 sm:h-12 rounded-xl border text-xs font-medium flex flex-col items-center justify-center transition ${getHeatClass(total)} ${
          isToday ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900' : ''
        } ${isSelected ? 'scale-[1.04] border-white dark:border-white' : ''}`}
      >
        <span className="leading-none">{day}</span>
        {total > 0 && (
          <span className="text-[9px] opacity-85 mt-0.5 leading-none">
            ₹{total >= 1000 ? `${(total / 1000).toFixed(1)}k` : Math.round(total)}
          </span>
        )}
      </button>
    );
  }

  const selectedTotal = selectedDate ? (dailyTotals[selectedDate] || 0) : 0;
  const selectedList = selectedDate ? (dailyTxs[selectedDate] || []) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4 sm:p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold">Expense Calendar</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-zinc-500"
            aria-label="Close calendar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between mb-3 px-1">
          <button
            type="button"
            onClick={handlePrev}
            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold">{monthLabel}</span>
          <button
            type="button"
            onClick={handleNext}
            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-zinc-500 mb-1.5">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">{cells}</div>

        <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-4 pt-3 border-t border-stone-200 dark:border-zinc-800">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-stone-100 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700" /> None</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800" /> Low</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-300 dark:bg-emerald-700/70" /> Med</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-orange-200 dark:bg-orange-600/70" /> High</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-200 dark:bg-red-600/80" /> Very High</span>
        </div>

        {selectedDate && (
          <div className="mt-4 p-3 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-zinc-500">{selectedDate}</span>
              <span className="text-sm font-bold text-red-600 dark:text-red-400">
                {formatINR(selectedTotal)}
              </span>
            </div>
            {selectedList.length === 0 ? (
              <p className="text-xs text-zinc-500">No expenses recorded on this date.</p>
            ) : (
              <div className="mt-2 space-y-1.5 max-h-32 overflow-y-auto">
                {selectedList.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2 text-zinc-700 dark:text-zinc-300">
                      {tx.description || tx.category}
                    </span>
                    <span className="font-medium text-red-500 shrink-0">
                      {formatINR(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [showCalendar, setShowCalendar] = useState(false);
  const { user, loading, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);
  const today = new Date();

  const [tab, setTab] = useState('home'); // home | cards | add | analytics | history | profile
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  const [summary, setSummary] = useState({
    base_opening_balance: '0.00',
    opening_balance: '0.00',
    total_income: '0.00',
    total_expenses: '0.00',
    net_savings: '0.00',
    available_balance: '0.00',
    savings_percentage: 0,
  });
  const [editingOpening, setEditingOpening] = useState(false);
  const [openingInput, setOpeningInput] = useState('');
  const [openingSaving, setOpeningSaving] = useState(false);
  const [editingTxId, setEditingTxId] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [cards, setCards] = useState([]);
  const [cardSummary, setCardSummary] = useState({
    total_cards: 0,
    total_budget: '0.00',
    total_spent: '0.00',
    total_remaining: '0.00',
  });
  const [dataLoading, setDataLoading] = useState(false);

  // Add transaction form
  const [txForm, setTxForm] = useState({
    type: 'expense',
    amount: '',
    category: 'Schemes',
    payment_method: 'debit_card',
    card_id: '',
    description: '',
    transaction_date: today.toISOString().split('T')[0],
    transaction_time: '12:00',
  });
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  // Card modal/form state
  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState(null);
  const [cardForm, setCardForm] = useState({
    card_name: '',
    bank_name: '',
    card_type: 'debit',
    last_four_digits: '',
    card_budget: '',
    billing_date: '',
    color_theme: 'forest',
  });
  const [cardSaving, setCardSaving] = useState(false);
  const [cardError, setCardError] = useState('');

  // History search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // all | expense | income
  const [filterMethod, setFilterMethod] = useState('all'); // all | upi | cash | debit_card | credit_card | other

  const fetchData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [sumRes, txRes, cardsRes, cardSumRes] = await Promise.all([
        api.get('/transactions/summary', { params: { year, month } }),
        api.get('/transactions/', { params: { year, month } }),
        api.get('/cards/', { params: { year, month } }),
        api.get('/cards/summary', { params: { year, month } }),
      ]);
      setSummary(sumRes.data);
      setTransactions(txRes.data);
      setCards(cardsRes.data);
      setCardSummary(cardSumRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setDataLoading(false);
    }
  }, [user, year, month]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Analytics derived data
  const categoryData = useMemo(() => {
    const map = {};
    transactions
      .filter((tx) => tx.type === 'expense')
      .forEach((tx) => {
        map[tx.category] = (map[tx.category] || 0) + Number(tx.amount);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const incomeVsExpenseData = useMemo(
    () => [
      { name: 'Income', amount: Number(summary.total_income || 0) },
      { name: 'Expenses', amount: Number(summary.total_expenses || 0) },
    ],
    [summary]
  );

  const totalExpenseSum = Number(summary.total_expenses || 0);

  
  const cashWallet = useMemo(() => {
    let withdrawn = 0;
    let spent = 0;
    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'withdrawal') {
        withdrawn += amt;
      } else if (tx.type === 'expense' && (tx.payment_method || '').toLowerCase() === 'cash') {
        spent += amt;
      }
    });
    const balance = withdrawn - spent;
    const pctLeft = withdrawn > 0 ? Math.max(0, Math.min(100, (balance / withdrawn) * 100)) : 0;
    return { withdrawn, spent, balance, pctLeft };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (filterMethod !== 'all' && tx.payment_method !== filterMethod) return false;
      if (q) {
        const desc = (tx.description || '').toLowerCase();
        const cat = (tx.category || '').toLowerCase();
        if (!desc.includes(q) && !cat.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, searchQuery, filterType, filterMethod]);

  const hasActiveFilters = searchQuery.trim() !== '' || filterType !== 'all' || filterMethod !== 'all';

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) return;
    const headers = ['Date', 'Time', 'Type', 'Category', 'Description', 'Payment Method', 'Card', 'Amount (INR)'];
    const rows = filteredTransactions.map((tx) => {
      const linkedCard = cards.find((c) => c.id === tx.card_id);
      const cardLabel = linkedCard ? `${linkedCard.card_name} (..${linkedCard.last_four_digits})` : '';
      const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      return [
        tx.transaction_date,
        tx.transaction_time || '',
        tx.type,
        escape(tx.category),
        escape(tx.description || ''),
        tx.payment_method.replace('_', ' ').toUpperCase(),
        escape(cardLabel),
        tx.amount,
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses_${year}_${String(month).padStart(2, '0')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setMonth(m);
    setYear(y);
  };

  const handleSaveOpeningBalance = async (e) => {
    e.preventDefault();
    setOpeningSaving(true);
    try {
      const val = parseFloat(openingInput || '0');
      if (isNaN(val) || val < 0) return;
      await api.put('/auth/opening-balance', {
        opening_balance: val.toFixed(2),
      });
      setEditingOpening(false);
      await fetchData();
    } catch (err) {
      console.error('Failed to update opening balance:', err);
    } finally {
      setOpeningSaving(false);
    }
  };

  const startEditTx = (tx) => {
    setEditingTxId(tx.id);
    setTxForm({
      type: tx.type,
      amount: String(tx.amount),
      category: tx.category,
      payment_method: tx.payment_method,
      card_id: tx.card_id ? String(tx.card_id) : '',
      description: tx.description || '',
      transaction_date: tx.transaction_date,
      transaction_time: tx.transaction_time ? tx.transaction_time.slice(0, 5) : '12:00',
    });
    setFormMsg('');
    setTab('add');
  };

  const handleAddTx = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormMsg('');
    try {
      const isCardMethod =
        txForm.payment_method === 'debit_card' || txForm.payment_method === 'credit_card';
      const payload = {
        type: txForm.type,
        amount: parseFloat(txForm.amount).toFixed(2),
        category: txForm.category,
        payment_method: txForm.payment_method,
        card_id: isCardMethod && txForm.card_id ? Number(txForm.card_id) : null,
        description: txForm.description,
        transaction_date: txForm.transaction_date,
        transaction_time: `${txForm.transaction_time}:00`,
      };
      if (editingTxId) {
        await api.put(`/transactions/${editingTxId}`, payload);
      } else {
        await api.post('/transactions/', payload);
      }
      setEditingTxId(null);
      setTxForm((prev) => ({ ...prev, amount: '', description: '', card_id: '' }));
      setFormMsg(editingTxId ? 'Transaction updated!' : 'Transaction saved!');
      await fetchData();
      setTab('home');
    } catch (err) {
      setFormMsg(err.response?.data?.detail || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTx = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      await fetchData();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const openNewCardForm = () => {
    setEditingCardId(null);
    setCardForm({
      card_name: '',
      bank_name: '',
      card_type: 'debit',
      last_four_digits: '',
      card_budget: '',
      billing_date: '',
      color_theme: 'forest',
    });
    setCardError('');
    setShowCardForm(true);
  };

  const openEditCardForm = (card) => {
    setEditingCardId(card.id);
    setCardForm({
      card_name: card.card_name,
      bank_name: card.bank_name,
      card_type: card.card_type,
      last_four_digits: card.last_four_digits,
      card_budget: String(card.card_budget),
      billing_date: card.billing_date ? String(card.billing_date) : '',
      color_theme: card.color_theme || 'forest',
    });
    setCardError('');
    setShowCardForm(true);
  };

  const handleSaveCard = async (e) => {
    e.preventDefault();
    setCardSaving(true);
    setCardError('');
    try {
      const payload = {
        card_name: cardForm.card_name.trim(),
        bank_name: cardForm.bank_name.trim(),
        card_type: cardForm.card_type,
        last_four_digits: cardForm.last_four_digits.trim(),
        card_budget: parseFloat(cardForm.card_budget || '0').toFixed(2),
        billing_date: cardForm.billing_date ? Number(cardForm.billing_date) : null,
        color_theme: cardForm.color_theme,
      };
      if (editingCardId) {
        await api.put(`/cards/${editingCardId}`, payload);
      } else {
        await api.post('/cards/', payload);
      }
      setShowCardForm(false);
      await fetchData();
    } catch (err) {
      setCardError(err.response?.data?.detail || 'Could not save card.');
    } finally {
      setCardSaving(false);
    }
  };

  const handleDeleteCard = async (id) => {
    if (!window.confirm('Are you sure you want to delete this card?')) return;
    try {
      await api.delete(`/cards/${id}`);
      await fetchData();
    } catch (err) {
      console.error('Card delete failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-zinc-950">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-900" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const categories = txForm.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const isCardPayment =
    txForm.payment_method === 'debit_card' || txForm.payment_method === 'credit_card';
  const filteredCardsForTx = cards.filter((c) =>
    txForm.payment_method === 'debit_card' ? c.card_type === 'debit' : c.card_type === 'credit'
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 pb-24">
      {/* Top Header */}
      <header className="sticky top-0 z-10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur border-b border-stone-200 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTab('profile')}
            title="Open Profile"
            className="flex items-center gap-3 text-left rounded-xl p-1 -ml-1 hover:bg-stone-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center transition ${
                tab === 'profile'
                  ? 'bg-emerald-700 text-white ring-2 ring-emerald-400/50'
                  : 'bg-emerald-900 text-white'
              }`}
            >
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Profile</p>
              <h1 className="text-sm font-semibold leading-tight">{user.full_name}</h1>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode((prev) => !prev)}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Month Selector */}
        {(tab === 'home' || tab === 'cards' || tab === 'analytics' || tab === 'history') && (
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 px-4 py-2.5">
            <button onClick={() => changeMonth(-1)} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-sm font-semibold">
              {MONTH_NAMES[month - 1]} {year}
            </div>
            <button onClick={() => changeMonth(1)} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* HOME TAB */}
        {tab === 'home' && (
          <>
            <div className="rounded-2xl bg-emerald-900 text-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-emerald-200 text-xs font-medium uppercase tracking-wide">
                    Available Balance
                  </p>
                  <p className="text-3xl sm:text-4xl font-bold mt-1">
                    {formatINR(
                      cards.length > 0
                        ? cardSummary.total_remaining
                        : (summary.available_balance ?? summary.remaining_balance)
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpeningInput(String(summary.base_opening_balance ?? '0'));
                    setEditingOpening((prev) => !prev);
                  }}
                  className="text-[11px] font-medium bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0"
                >
                  {editingOpening ? 'Cancel' : 'Opening Balance'}
                </button>
              </div>

              {editingOpening ? (
                <form onSubmit={handleSaveOpeningBalance} className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={openingInput}
                    onChange={(e) => setOpeningInput(e.target.value)}
                    placeholder="Starting money (₹)"
                    className="w-full rounded-lg bg-white/10 border border-white/25 px-3 py-1.5 text-sm text-white placeholder:text-emerald-200/70 focus:outline-none focus:ring-2 focus:ring-white/40"
                  />
                  <button
                    type="submit"
                    disabled={openingSaving}
                    className="rounded-lg bg-white text-emerald-950 font-semibold text-xs px-3 py-2 cursor-pointer shrink-0"
                  >
                    {openingSaving ? 'Saving...' : 'Save'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-emerald-200/90 mt-1.5">
                  Carried Opening Balance: {formatINR(summary.opening_balance ?? 0)}
                </p>
              )}

              <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-emerald-800">
                <div>
                  <p className="text-emerald-200 text-xs flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5" /> Total Income
                  </p>
                  <p className="text-sm sm:text-base font-semibold mt-0.5">
                    {formatINR(summary.total_income)}
                  </p>
                </div>
                <div>
                  <p className="text-emerald-200 text-xs flex items-center gap-1">
                    <TrendingDown className="h-3.5 w-3.5" /> Total Expenses
                  </p>
                  <p className="text-sm sm:text-base font-semibold mt-0.5">
                    {formatINR(summary.total_expenses)}
                  </p>
                </div>
                <div>
                  <p className="text-emerald-200 text-xs flex items-center gap-1">
                    <PiggyBank className="h-3.5 w-3.5" /> Savings %
                  </p>
                  <p className="text-sm sm:text-base font-semibold mt-0.5">
                    {summary.savings_percentage}%
                  </p>
                </div>
              </div>
            </div>

            {/* Live My Cards Summary */}
                        {/* Cash in Hand Wallet Card */}
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold">Cash in Hand</span>
                </div>
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-stone-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700">
                  Cash Wallet
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight mb-1">
                {formatINR(cashWallet.balance)}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Withdrawn: {formatINR(cashWallet.withdrawn)} &middot; Spent: {formatINR(cashWallet.spent)}
              </p>
              <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${cashWallet.pctLeft}%` }}
                />
              </div>
            </div>

<div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-900 dark:text-emerald-400" />
                  <h2 className="text-sm font-semibold">My Cards</h2>
                </div>
                <button
                  onClick={() => setTab('cards')}
                  className="text-xs font-medium text-emerald-900 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {cards.length === 0 ? '+ Add Card' : 'Manage Cards'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center py-3 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
                <div>
                  <p className="text-xs text-zinc-500">Cards</p>
                  <p className="text-sm font-semibold mt-0.5">{cardSummary.total_cards}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Balance</p>
                  <p className="text-xs sm:text-sm font-semibold mt-0.5">{formatINR(cardSummary.total_budget)}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Spent</p>
                  <p className="text-xs sm:text-sm font-semibold mt-0.5">{formatINR(cardSummary.total_spent)}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total Left</p>
                  <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">{formatINR(cardSummary.total_remaining)}</p>
                </div>
              </div>
              {cards.length === 0 && (
                <p className="text-xs text-zinc-500 mt-3 text-center">No cards added yet.</p>
              )}
            </div>
          </>
        )}

        {/* CARDS TAB */}
        {tab === 'cards' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">My Cards Wallet</h2>
                <p className="text-xs text-zinc-500">
                  Starting Balance: {formatINR(cardSummary.total_budget)} • Remaining: {formatINR(cardSummary.total_remaining)}
                </p>
              </div>
              <button
                onClick={openNewCardForm}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-medium px-3.5 py-2 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add Card
              </button>
            </div>

            {showCardForm && (
              <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    {editingCardId ? 'Edit Card' : 'Add New Card'}
                  </h3>
                  <button onClick={() => setShowCardForm(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {cardError && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 px-3 py-2 rounded-lg">{cardError}</p>
                )}
                <form onSubmit={handleSaveCard} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Card Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. HDFC Regalia"
                        value={cardForm.card_name}
                        onChange={(e) => setCardForm((p) => ({ ...p, card_name: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Bank Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. HDFC Bank"
                        value={cardForm.bank_name}
                        onChange={(e) => setCardForm((p) => ({ ...p, bank_name: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Type</label>
                      <select
                        value={cardForm.card_type}
                        onChange={(e) => setCardForm((p) => ({ ...p, card_type: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      >
                        <option value="debit">Debit</option>
                        <option value="credit">Credit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Last 4 Digits</label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        pattern="\d{4}"
                        placeholder="4821"
                        value={cardForm.last_four_digits}
                        onChange={(e) => setCardForm((p) => ({ ...p, last_four_digits: e.target.value.replace(/\D/g, '') }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Theme</label>
                      <select
                        value={cardForm.color_theme}
                        onChange={(e) => setCardForm((p) => ({ ...p, color_theme: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      >
                        <option value="forest">Forest</option>
                        <option value="slate">Slate</option>
                        <option value="navy">Navy</option>
                        <option value="amber">Amber</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Starting Balance (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="15000"
                        value={cardForm.card_budget}
                        onChange={(e) => setCardForm((p) => ({ ...p, card_budget: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Billing Day (optional)</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        placeholder="15"
                        value={cardForm.billing_date}
                        onChange={(e) => setCardForm((p) => ({ ...p, billing_date: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={cardSaving}
                    className="w-full rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-medium py-2.5 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {cardSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingCardId ? 'Update Card' : 'Save Card'}
                  </button>
                </form>
              </div>
            )}

            {cards.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-dashed border-stone-300 dark:border-zinc-700 p-10 text-center">
                <CreditCard className="h-8 w-8 mx-auto text-zinc-400 mb-2" />
                <p className="text-sm font-medium">No cards added yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Add your debit or credit cards (last 4 digits only) to track monthly budgets.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {cards.map((card) => {
                  const budget = Number(card.card_budget || 0);
                  const spent = Number(card.spent_this_month || 0);
                  const available = Number(card.remaining_budget || 0);
                  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
                  const cardTxs = transactions
                    .filter((tx) => tx.card_id === card.id)
                    .slice(0, 3);
                  return (
                    <div
                      key={card.id}
                      className={`rounded-2xl p-5 shadow-sm flex flex-col justify-between ${CARD_THEMES[card.color_theme] || CARD_THEMES.forest}`}
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs opacity-75 uppercase tracking-wide">
                              {card.bank_name} • {card.card_type}
                            </p>
                            <h3 className="text-base font-semibold mt-0.5">{card.card_name}</h3>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openEditCardForm(card)}
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                              title="Edit card"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCard(card.id)}
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/80 cursor-pointer"
                              title="Delete card"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="mt-3 font-mono text-xs tracking-widest opacity-80">
                          •••• •••• •••• {card.last_four_digits}
                        </p>

                        {/* Prominent Available Balance */}
                        <div className="mt-4">
                          <p className="text-[11px] uppercase tracking-wide opacity-75">
                            Available Balance
                          </p>
                          <p className="text-2xl font-bold mt-0.5">
                            {formatINR(available)}
                          </p>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <div className="flex justify-between text-xs opacity-90">
                            <span>Spent: {formatINR(spent)}</span>
                            <span>Balance: {formatINR(budget)}</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-red-400' : 'bg-white'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-[11px] opacity-80">{pct}% of budget used</p>
                        </div>
                      </div>

                      {/* Recent Transactions for this card */}
                      <div className="mt-4 pt-3 border-t border-white/15">
                        <p className="text-[11px] uppercase tracking-wide opacity-75 mb-2">
                          Recent Transactions
                        </p>
                        {cardTxs.length === 0 ? (
                          <p className="text-xs opacity-65 italic">
                            No transactions on this card yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {cardTxs.map((tx) => (
                              <div key={tx.id} className="flex items-center justify-between text-xs gap-2">
                                <div className="min-w-0">
                                  <p className="font-medium truncate">
                                    {tx.description || tx.category}
                                  </p>
                                  <p className="text-[10px] opacity-70">{tx.transaction_date}</p>
                                </div>
                                <span className="font-semibold shrink-0">
                                  {tx.type === 'income' ? '+' : '-'}{formatINR(tx.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ANALYTICS TAB */}
        {tab === 'analytics' && (
          <div className="space-y-6">
            {/* Income vs Expenses Bar Chart */}
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5">
              <h2 className="text-sm font-semibold mb-4">
                Income vs. Expenses ({MONTH_NAMES[month - 1]} {year})
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={incomeVsExpenseData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                      <Cell fill="#065f46" />
                      <Cell fill="#dc2626" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Expense by Category Donut Chart */}
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5">
              <h2 className="text-sm font-semibold mb-4">Expenses by Category</h2>
              {categoryData.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-8">
                  No expenses recorded for {MONTH_NAMES[month - 1]} yet.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-6 items-center">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={3}
                        >
                          {categoryData.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => formatINR(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2.5">
                    {categoryData.map((item, idx) => {
                      const pct = totalExpenseSum > 0 ? Math.round((item.value / totalExpenseSum) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            <span>{item.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-semibold">{formatINR(item.value)}</span>
                            <span className="text-xs text-zinc-500 ml-1.5">({pct}%)</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Card Spending Breakdown */}
            {cards.length > 0 && !(txForm.type === 'expense' && txForm.payment_method === 'cash') && (
              <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5">
                <h2 className="text-sm font-semibold mb-4">Card Balance Usage</h2>
                <div className="space-y-4">
                  {cards.map((c) => {
                    const budget = Number(c.card_budget || 0);
                    const spent = Number(c.spent_this_month || 0);
                    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
                    return (
                      <div key={c.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium">
                            {c.card_name} (••{c.last_four_digits})
                          </span>
                          <span className="text-zinc-500">
                            {formatINR(spent)} / {formatINR(budget)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct >= 90 ? 'bg-red-500' : 'bg-emerald-700'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === 'history' && (
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                All Transactions ({MONTH_NAMES[month - 1]} {year})
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-500">
                  {filteredTransactions.length} of {transactions.length}
                </span>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={filteredTransactions.length === 0}
                  className="flex items-center gap-1.5 text-xs font-medium bg-emerald-900 hover:bg-emerald-800 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="space-y-3">
                          <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold">Transaction History</span>
              <button
                type="button"
                onClick={() => setShowCalendar(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 hover:border-emerald-600 text-xs font-medium text-emerald-700 dark:text-emerald-400 transition"
                title="Open Expense Calendar"
              >
                <Calendar className="h-4 w-4" />
                <span>Calendar</span>
              </button>
            </div>
<div className="relative">
                <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by description or category..."
                  className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-900/30"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-medium"
                >
                  <option value="all">All Types</option>
                  <option value="expense">Expenses only</option>
                  <option value="income">Income only</option>
                  <option value="withdrawal">ATM Withdrawals</option>
                </select>
                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-medium"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">Cash</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="credit_card">Credit Card</option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterType('all');
                      setFilterMethod('all');
                    }}
                    className="col-span-2 sm:col-span-1 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 px-3 py-2 cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">
                {transactions.length === 0
                  ? 'No transactions found for this month.'
                  : 'No transactions match your search or filters.'}
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {[...filteredTransactions].sort((a, b) => {
                  const dtA = `${a.transaction_date || ''} ${a.transaction_time || ''}`;
                  const dtB = `${b.transaction_date || ''} ${b.transaction_time || ''}`;
                  if (dtB !== dtA) return dtB.localeCompare(dtA);
                  return (b.id || 0) - (a.id || 0);
                }).map((tx) => {
                  const linkedCard = cards.find((c) => c.id === tx.card_id);
                  return (
                    <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CategoryIconBadge tx={tx} />
                        <div>
                          <p className="text-sm font-medium">{tx.description || (tx.type === 'withdrawal' ? 'ATM Cash Withdrawal' : tx.category)}</p>
                          <p className="text-xs text-zinc-500">
                            {tx.type === 'withdrawal' ? 'Cash Withdrawn' : tx.category} • {tx.payment_method.replace('_', ' ').toUpperCase()}
                            {linkedCard ? ` (••${linkedCard.last_four_digits})` : ''} • {tx.transaction_date}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-sm font-semibold ${
                            tx.type === 'income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : tx.type === 'withdrawal'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'withdrawal' ? '⇄ ' : '-'}{formatINR(tx.amount)}
                        </span>
                        <button
                          onClick={() => startEditTx(tx)}
                          className="text-zinc-400 hover:text-emerald-600 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTx(tx.id)}
                          className="text-zinc-400 hover:text-red-500 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ADD TRANSACTION TAB */}
        {tab === 'add' && (
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6">
            <h2 className="text-base font-semibold mb-4">{editingTxId ? "Edit Transaction" : "Add Transaction"}</h2>
            <form onSubmit={handleAddTx} className="space-y-4">
              <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-stone-100 dark:bg-zinc-800">
                {[
                  { id: 'expense', label: 'Expense' },
                  { id: 'income', label: 'Income' },
                  { id: 'withdrawal', label: 'ATM Withdrawal' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setTxForm((prev) => ({
                        ...prev,
                        type: t.id,
                        category:
                          t.id === 'expense'
                            ? EXPENSE_CATEGORIES[0]
                            : t.id === 'income'
                            ? 'Income'
                            : 'ATM Withdrawal',
                        payment_method: (t.id === 'withdrawal' || t.id === 'income') ? 'debit_card' : prev.payment_method,
                      }))
                    }
                    className={`py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                      txForm.type === t.id
                        ? t.id === 'withdrawal'
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'bg-emerald-900 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={txForm.amount}
                  onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-900/30"
                />
              </div>

              {txForm.type === 'expense' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Category
                  </label>
                  <select
                    value={txForm.category}
                    onChange={(e) => setTxForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm"
                  >
                    {txForm.category && !categories.includes(txForm.category) && txForm.type === 'expense' && (
                      <option value={txForm.category}>{txForm.category} (legacy)</option>
                    )}
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={txForm.payment_method}
                    onChange={(e) => setTxForm((p) => ({ ...p, payment_method: e.target.value, card_id: '' }))}
                    className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm"
                  >
                    <option value="cash">Cash</option>
                    <option value="debit_card">Debit Card</option>
                    <option value="credit_card">Credit Card</option>
                  </select>
                </div>
              </div>
              )}

              {isCardPayment && (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Link to Card (optional)
                  </label>
                  {filteredCardsForTx.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No matching cards in your wallet yet. Add one in the Cards tab.
                    </p>
                  ) : (
                    <select
                      value={txForm.card_id}
                      onChange={(e) => setTxForm((p) => ({ ...p, card_id: e.target.value }))}
                      className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm"
                    >
                      <option value="">— No card selected —</option>
                      {filteredCardsForTx.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.card_name} ({c.bank_name} ••{c.last_four_digits})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={txForm.transaction_date}
                    onChange={(e) => setTxForm((p) => ({ ...p, transaction_date: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Time
                  </label>
                  <input
                    type="time"
                    required
                    value={txForm.transaction_time}
                    onChange={(e) => setTxForm((p) => ({ ...p, transaction_time: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              {txForm.type === 'expense' && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={txForm.description}
                  onChange={(e) => setTxForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="e.g. Lunch, Monthly salary, Rent"
                  className="w-full rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm"
                />
              </div>
              )}

              {formMsg && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{formMsg}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white font-medium text-sm py-2.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingTxId ? "Update Transaction" : "Save Transaction"}
              </button>
            </form>
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && (
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
            <h2 className="text-base font-semibold">Profile</h2>
            <div className="text-sm space-y-2">
              <p><span className="text-zinc-500">Full Name:</span> {user.full_name}</p>
              <p><span className="text-zinc-500">Username:</span> @{user.username}</p>
              <p><span className="text-zinc-500">Email:</span> {user.email}</p>
              <p><span className="text-zinc-500">Currency:</span> {user.currency}</p>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur border-t border-stone-200 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-around">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'cards', label: 'Cards', icon: CreditCard },
            { id: 'add', label: 'Add', icon: Plus },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'history', label: 'History', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-xs font-medium cursor-pointer ${
                  active ? 'text-emerald-900 dark:text-emerald-400' : 'text-zinc-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
      <ExpenseCalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
        transactions={transactions}
        currentYear={year}
        currentMonth={month}
        onChangeMonth={(newYear, newMonth) => {
          setYear(newYear);
          setMonth(newMonth);
        }}
        formatINR={formatINR}
      />
    </div>
  );
}
