import { useEffect, useMemo, useState } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  Calendar,
  Building2,
} from 'lucide-react';
import {
  fetchExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from './expensesApi';

const CATEGORIES = [
  { value: 'AGENCY_PAYMENT', label: 'Agency Payment' },
  { value: 'RENT', label: 'Shop Rent' },
  { value: 'ELECTRICITY', label: 'Electricity / Utilities' },
  { value: 'SALARY', label: 'Staff Salary' },
  { value: 'MAINTENANCE', label: 'Maintenance / Supplies' },
  { value: 'OTHER', label: 'Other' },
];

const PAYMENT_MODES = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
];

function getTodayInputDate() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getEmptyForm() {
  return {
    title: '',
    category: 'AGENCY_PAYMENT',
    amount: '',
    paymentMode: 'CASH',
    vendorName: '',
    expenseDate: getTodayInputDate(),
    notes: '',
  };
}

function formatDate(dateStr) {
  const [year, month, day] = String(dateStr)
    .slice(0, 10)
    .split('-')
    .map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function isSameLocalDay(dateStr) {
  const [year, month, day] = String(dateStr)
    .slice(0, 10)
    .split('-')
    .map(Number);
  const now = new Date();
  return (
    year === now.getFullYear() &&
    month === now.getMonth() + 1 &&
    day === now.getDate()
  );
}

function isSameLocalMonth(dateStr) {
  const [year, month] = String(dateStr).slice(0, 10).split('-').map(Number);
  const now = new Date();
  return year === now.getFullYear() && month === now.getMonth() + 1;
}

function getCategoryLabel(value) {
  return CATEGORIES.find((c) => c.value === value)?.label || value;
}

function getPaymentLabel(value) {
  return PAYMENT_MODES.find((p) => p.value === value)?.label || value;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(getEmptyForm);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterMode, setFilterMode] = useState('');

  useEffect(() => {
    loadExpenses();
  }, []);

  async function loadExpenses() {
    setLoading(true);
    setError('');
    try {
      const res = await fetchExpenses();
      setExpenses(res.expenses);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openAddForm() {
    setEditingId(null);
    setForm(getEmptyForm());
    setError('');
    setShowForm(true);
  }

  function openEditForm(expense) {
    setEditingId(expense.id);
    setForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      paymentMode: expense.paymentMode,
      vendorName: expense.vendorName || '',
      expenseDate: String(expense.expenseDate).slice(0, 10),
      notes: expense.notes || '',
    });
    setError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(getEmptyForm());
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (editingId) {
        const res = await updateExpense(editingId, form);
        setExpenses((prev) =>
          prev
            .map((item) => (item.id === editingId ? res.expense : item))
            .sort(
              (a, b) => new Date(b.expenseDate) - new Date(a.expenseDate)
            )
        );
      } else {
        const res = await createExpense(form);
        setExpenses((prev) =>
          [res.expense, ...prev].sort(
            (a, b) => new Date(b.expenseDate) - new Date(a.expenseDate)
          )
        );
      }
      closeForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(expense) {
    const confirmed = window.confirm(
      `Delete expense "${expense.title}" (₹${Number(expense.amount).toFixed(2)})?`
    );
    if (!confirmed) return;

    setError('');
    try {
      await deleteExpense(expense.id);
      setExpenses((prev) => prev.filter((item) => item.id !== expense.id));
    } catch (err) {
      setError(err.message);
    }
  }

  const stats = useMemo(() => {
    return expenses.reduce(
      (acc, exp) => {
        const amt = Number(exp.amount);
        if (isSameLocalDay(exp.expenseDate)) {
          acc.today += amt;
        }
        if (isSameLocalMonth(exp.expenseDate)) {
          acc.thisMonth += amt;
          if (exp.category === 'AGENCY_PAYMENT') {
            acc.agencyThisMonth += amt;
          }
        }
        return acc;
      },
      { today: 0, thisMonth: 0, agencyThisMonth: 0 }
    );
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();

    return expenses.filter((exp) => {
      if (filterCategory && exp.category !== filterCategory) return false;
      if (filterMode && exp.paymentMode !== filterMode) return false;

      if (q) {
        const haystack = [
          exp.title,
          exp.vendorName || '',
          exp.notes || '',
          getCategoryLabel(exp.category),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [expenses, search, filterCategory, filterMode]);

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Today&apos;s Expenses</p>
            <p className="text-lg font-bold text-slate-900">
              ₹{stats.today.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">This Month&apos;s Total</p>
            <p className="text-lg font-bold text-slate-900">
              ₹{stats.thisMonth.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Agency Payments (Month)</p>
            <p className="text-lg font-bold text-slate-900">
              ₹{stats.agencyThisMonth.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Expense Records ({expenses.length})
          </h2>
          <p className="text-xs text-slate-500">
            Log agency stock bills, rent, utilities, and miscellaneous shop costs.
          </p>
        </div>

        <button
          type="button"
          onClick={showForm ? closeForm : openAddForm}
          className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'Close Form' : 'Add Expense'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add / Edit Expense Form */}
      {showForm && (
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            {editingId ? 'Edit Expense' : 'Add New Expense'}
          </h3>

          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expense Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                placeholder="e.g. Agency Bill #402 or Electricity"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => handleFieldChange('amount', e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expense Date *
              </label>
              <input
                type="date"
                required
                value={form.expenseDate}
                onChange={(e) => handleFieldChange('expenseDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Mode
              </label>
              <select
                value={form.paymentMode}
                onChange={(e) => handleFieldChange('paymentMode', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Agency / Paid To (Optional)
              </label>
              <input
                type="text"
                value={form.vendorName}
                onChange={(e) => handleFieldChange('vendorName', e.target.value)}
                placeholder="e.g. Shreeji Pharma Agency"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => handleFieldChange('notes', e.target.value)}
                placeholder="e.g. Invoice number, UPI ref, or partial payment note"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {submitting
                  ? 'Saving...'
                  : editingId
                  ? 'Update Expense'
                  : 'Save Expense'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expense title, agency, or notes..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Payment Modes</option>
          {PAYMENT_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {/* Expense List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading expenses...
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {expenses.length === 0
              ? 'No expenses recorded yet'
              : 'No expenses match your filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {expenses.length === 0
              ? 'Click "Add Expense" above to log agency payments or shop bills.'
              : 'Try clearing your search or category filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title &amp; Notes</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Paid To / Mode</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(exp.expenseDate)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{exp.title}</p>
                      {exp.notes && (
                        <p className="text-xs text-slate-500">{exp.notes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-0.5 rounded-full">
                        {getCategoryLabel(exp.category)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-800 text-xs">
                        {exp.vendorName || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {getPaymentLabel(exp.paymentMode)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-red-600 whitespace-nowrap">
                      ₹{Number(exp.amount).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditForm(exp)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(exp)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer ml-1"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredExpenses.map((exp) => (
              <div
                key={exp.id}
                className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{exp.title}</h3>
                    <p className="text-xs text-slate-500">
                      {formatDate(exp.expenseDate)} •{' '}
                      {getCategoryLabel(exp.category)}
                    </p>
                  </div>
                  <p className="font-bold text-red-600 whitespace-nowrap">
                    ₹{Number(exp.amount).toFixed(2)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Paid to:</span>{' '}
                    {exp.vendorName || '—'}
                  </div>
                  <div>
                    <span className="text-slate-400">Mode:</span>{' '}
                    {getPaymentLabel(exp.paymentMode)}
                  </div>
                  {exp.notes && (
                    <div className="col-span-2 text-slate-500">{exp.notes}</div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(exp)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-emerald-700 px-2.5 py-1 rounded hover:bg-slate-100"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600 px-2.5 py-1 rounded hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}